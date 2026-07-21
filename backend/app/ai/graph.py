"""
LangGraph conversational workflow for Jarvish AI.

Pipeline:
  User Question → Planner → Memory → Knowledge Search → LLM → Final Response
"""

from __future__ import annotations

import logging
import uuid
from typing import Any, Optional, TypedDict

from sqlalchemy.orm import Session

from app.ai.knowledge import knowledge_base
from app.ai.llm import invoke_llm
from app.ai.memory import format_memory_for_prompt, load_conversation_memory, memory_summary
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class GraphState(TypedDict, total=False):
    """Shared state passed between LangGraph nodes."""

    user_id: str
    session_id: str
    question: str
    plan: str
    plan_intent: str
    needs_knowledge: bool
    memory_messages: list[dict[str, str]]
    memory_text: str
    memory_meta: dict[str, Any]
    knowledge_sources: list[dict[str, Any]]
    knowledge_context: str
    final_response: str
    model_used: str
    tokens_used: int
    planner_notes: str
    fallback: bool
    error: Optional[str]


def planner_node(state: GraphState) -> GraphState:
    """
    Analyze the user question and produce a short execution plan.
    """
    question = state["question"].strip()
    lowered = question.lower()

    needs_knowledge = any(
        marker in lowered
        for marker in (
            "from my",
            "according to",
            "in the pdf",
            "in the document",
            "my notes",
            "study material",
            "upload",
            "textbook",
            "chapter",
            "lecture",
            "explain from",
            "based on",
            "what does the document",
            "summarize",
            "summary",
        )
    ) or "?" in question

    # Heuristic intent classification
    if any(w in lowered for w in ("quiz", "test me", "mcq", "practice question")):
        intent = "quiz"
        plan = "Create a short practice question or check understanding of the topic."
    elif any(w in lowered for w in ("summarize", "summary", "tl;dr", "overview")):
        intent = "summarize"
        plan = "Summarize key points, preferably using uploaded knowledge sources."
        needs_knowledge = True
    elif any(w in lowered for w in ("hello", "hi", "hey", "who are you")):
        intent = "greeting"
        plan = "Greet the learner and offer tutoring assistance."
        needs_knowledge = False
    else:
        intent = "explain"
        plan = "Explain clearly with definitions, intuition, and a concrete example."

    notes = f"intent={intent}; knowledge={'yes' if needs_knowledge else 'optional'}; steps=memory→retrieve→answer"
    return {
        **state,
        "plan": plan,
        "plan_intent": intent,
        "needs_knowledge": needs_knowledge,
        "planner_notes": notes,
    }


def memory_node(state: GraphState, *, db: Session) -> GraphState:
    """Load conversation memory from PostgreSQL for this session."""
    user_id = uuid.UUID(state["user_id"])
    session_id = uuid.UUID(state["session_id"])
    messages = load_conversation_memory(db, user_id, session_id, limit=12)
    return {
        **state,
        "memory_messages": messages,
        "memory_text": format_memory_for_prompt(messages),
        "memory_meta": memory_summary(messages),
    }


def knowledge_node(state: GraphState) -> GraphState:
    """Search ChromaDB for relevant document chunks."""
    user_id = uuid.UUID(state["user_id"])
    sources: list[dict[str, Any]] = []

    if state.get("needs_knowledge", True):
        sources = knowledge_base.search(user_id, state["question"], top_k=4)

    return {
        **state,
        "knowledge_sources": sources,
        "knowledge_context": knowledge_base.format_context(sources),
    }


def llm_node(state: GraphState) -> GraphState:
    """Generate the final educational response via the configured LLM."""
    system_prompt = (
        "You are Jarvish AI, a patient and accurate educational assistant. "
        "Teach clearly, encourage learning, and cite knowledge-base sources when used. "
        "If context is insufficient, say what is missing instead of inventing facts."
    )

    user_prompt = f"""Planner goal: {state.get('plan')}
Intent: {state.get('plan_intent')}

Conversation memory:
{state.get('memory_text', 'No prior messages.')}

Knowledge base context:
{state.get('knowledge_context', 'No relevant documents found.')}

Learner question:
{state['question']}

Write a helpful final answer for the learner.
"""

    result = invoke_llm(system_prompt, user_prompt)
    return {
        **state,
        "final_response": result["content"],
        "model_used": result["model"],
        "tokens_used": result.get("tokens_used") or 0,
        "fallback": bool(result.get("fallback")),
        "error": result.get("error"),
    }


def build_graph(db: Session):
    """
    Compile the LangGraph StateGraph.

    Memory node closes over the SQLAlchemy session (PostgreSQL memory).
    """
    from langgraph.graph import END, StateGraph

    graph = StateGraph(GraphState)

    graph.add_node("planner", planner_node)
    graph.add_node("memory", lambda state: memory_node(state, db=db))
    graph.add_node("knowledge", knowledge_node)
    graph.add_node("llm", llm_node)

    graph.set_entry_point("planner")
    graph.add_edge("planner", "memory")
    graph.add_edge("memory", "knowledge")
    graph.add_edge("knowledge", "llm")
    graph.add_edge("llm", END)

    return graph.compile()


def run_chat_graph(
    db: Session,
    *,
    user_id: uuid.UUID,
    session_id: uuid.UUID,
    question: str,
) -> dict[str, Any]:
    """
    Execute the full LangGraph pipeline and return a normalized result dict.
    """
    initial: GraphState = {
        "user_id": str(user_id),
        "session_id": str(session_id),
        "question": question.strip(),
        "plan": "",
        "plan_intent": "explain",
        "needs_knowledge": True,
        "memory_messages": [],
        "memory_text": "",
        "memory_meta": {},
        "knowledge_sources": [],
        "knowledge_context": "",
        "final_response": "",
        "model_used": settings.openai_model,
        "tokens_used": 0,
        "planner_notes": "",
        "fallback": False,
        "error": None,
    }

    try:
        app = build_graph(db)
        final_state = app.invoke(initial)
    except Exception as exc:
        logger.exception("LangGraph execution failed")
        # Deterministic fallback keeps chat usable even if langgraph/LLM breaks
        fallback = invoke_llm(
            "You are Jarvish AI, an educational assistant.",
            question,
        )
        return {
            "reply": fallback["content"],
            "model_used": fallback["model"],
            "tokens_used": fallback.get("tokens_used") or 0,
            "planner_notes": f"graph_error={exc}",
            "context_sources": [],
            "fallback": True,
            "plan_intent": "explain",
            "memory_meta": {},
        }

    return {
        "reply": final_state.get("final_response") or "",
        "model_used": final_state.get("model_used"),
        "tokens_used": final_state.get("tokens_used") or 0,
        "planner_notes": final_state.get("planner_notes"),
        "context_sources": final_state.get("knowledge_sources") or [],
        "fallback": bool(final_state.get("fallback")),
        "plan_intent": final_state.get("plan_intent"),
        "memory_meta": final_state.get("memory_meta") or {},
        "error": final_state.get("error"),
    }
