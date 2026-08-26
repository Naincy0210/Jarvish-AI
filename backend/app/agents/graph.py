import os
from typing import Dict, Any, List
from langgraph.graph import StateGraph, END
from app.core.config import get_settings
from app.rag.store import rag_store

settings = get_settings()

# Try importing Google Gemini and OpenAI if available
gemini_model = None
openai_client = None

if settings.gemini_api_key:
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.gemini_api_key)
        gemini_model = genai.GenerativeModel(settings.gemini_model)
    except Exception as e:
        print(f"Failed to init Gemini: {e}")

if settings.openai_api_key:
    try:
        from openai import OpenAI
        openai_client = OpenAI(api_key=settings.openai_api_key)
    except Exception as e:
        print(f"Failed to init OpenAI: {e}")

class AgentState(Dict[str, Any]):
    messages: List[Dict[str, str]]
    user_query: str
    context: List[str]
    response: str

def retrieve_knowledge_node(state: AgentState) -> AgentState:
    query = state.get("user_query", "")
    docs = rag_store.query(query, n_results=2)
    state["context"] = docs
    return state

def generate_response_node(state: AgentState) -> AgentState:
    query = state.get("user_query", "")
    context = state.get("context", [])
    history = state.get("messages", [])

    context_str = "\n".join(context) if context else "No specific private knowledge matched."

    system_prompt = (
        "You are Jarvish AI, a highly advanced, intelligent, friendly, and helpful personal AI assistant. "
        "You communicate naturally with users, offering insights, summaries, and assistance. "
        "Here is retrieved knowledge context that might be relevant:\n"
        f"{context_str}\n\n"
        "Maintain a futuristic, courteous, and precise assistant tone."
    )

    # Try Gemini
    if gemini_model:
        try:
            full_prompt = f"{system_prompt}\n\nUser: {query}"
            res = gemini_model.generate_content(full_prompt)
            state["response"] = res.text
            return state
        except Exception as e:
            print(f"Gemini error: {e}")

    # Try OpenAI
    if openai_client:
        try:
            messages = [{"role": "system", "content": system_prompt}]
            for h in history[-6:]:
                messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
            messages.append({"role": "user", "content": query})

            completion = openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=messages
            )
            state["response"] = completion.choices[0].message.content
            return state
        except Exception as e:
            print(f"OpenAI error: {e}")

    # Intelligent fallback simulation if no API key is set or active
    fallback_replies = [
        f"I am Jarvish AI. I received your message: '{query}'. How can I assist you further today?",
        f"Analyzing your request regarding '{query}'... All systems are functioning optimally.",
        f"That is an interesting question! Based on my data and neural models, I am ready to help you execute this task.",
        f"I hear you loud and clear. Let's work together to achieve your objective."
    ]
    import random
    state["response"] = random.choice(fallback_replies) + (f" [Context found: {len(context)} items]" if context else "")
    return state

# Build LangGraph workflow
workflow = StateGraph(AgentState)
workflow.add_node("retrieve", retrieve_knowledge_node)
workflow.add_node("generate", generate_response_node)

workflow.set_entry_point("retrieve")
workflow.add_edge("retrieve", "generate")
workflow.add_edge("generate", END)

jarvish_graph = workflow.compile()

def run_jarvish_agent(user_query: str, history: List[Dict[str, str]] = None) -> str:
    initial_state = {
        "user_query": user_query,
        "messages": history or [],
        "context": [],
        "response": ""
    }
    final_state = jarvish_graph.invoke(initial_state)
    return final_state.get("response", "I'm sorry, I couldn't process that.")

