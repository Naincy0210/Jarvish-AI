# Production-Safe Gemini Quota Handling — Implementation TODO

## Goals
- Return clear structured 503 quota error from chat, not generic failure.
- Add `quota_limited` status field to `/health`.
- Frontend shows proper AI-service quota banner (not "Jarvish broken").
- Reduce 429 retry hang.
- No secrets exposed, no fake responses, no Gemini replacement, no architecture rewrite.

## Steps
- [x] 1. `backend/app/ai/llm.py`: record quota-exhausted state; expose via provider_status()
- [x] 2. `backend/app/ai/graph.py`: catch LLMQuotaError → structured 503 with clear message
- [x] 3. `backend/app/main.py`: add `quota_limited` to /health llm info (via provider_status)
- [x] 4. `frontend/src/pages/ChatPage.jsx`: detect quota error → AI-service banner
- [x] 5. `frontend/src/services/api.js`: reduce sendChatMessage timeout (avoid long freeze)
- [ ] 6. Restart backend, run end-to-end test (register→login→profile→chat→health)
- [ ] 7. Verify no secrets, no fake AI, no hang, quota status reported
