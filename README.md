AI Risk Assistant

A small prototype that answers governance, risk, and compliance (GRC) questions using a local Chroma vector store and a language model, plus a minimal frontend to interact with it.

This repository contains:
- `retriever.py` - Core retrieval + LLM logic. Provides a CLI REPL and a `query_and_return` function for API use.
- `api/app.py` - FastAPI wrapper exposing POST `/api/query` for the frontend.
- `frontend/` - Minimal static frontend (React via CDN) that posts user queries to the API and displays structured results.
- `chroma_db/` - Chroma DB data (persisted).
- `data/` - Source documents used to build the vector store.


Prerequisites
- Python 3.10+ (3.11 recommended)
- Node/npm only if you want to replace the static CDN frontend with a Vite/React app (optional)
- A Google API key (if you use the Google generative model). Place it in a `.env` file or set `GOOGLE_API_KEY` in your environment.


Setup
1. Create and activate a virtual environment (Windows PowerShell):
```powershell
python -m venv .venv
& .venv\Scripts\Activate.ps1
pip install -r requirements.txt

```
2. Ensure your `.env` contains any required keys (e.g., `GOOGLE_API_KEY`).

Running the backend API
```powershell
uvicorn api.app:app --reload --port 8000
```
This starts a dev server at http://localhost:8000. The endpoint to call is POST `/api/query` with JSON body { "query": "..." }.

Running the frontend (static prototype)
- Option A (quick): open `frontend/index.html` directly in your browser. Some browsers prevent XHR from local files; if that happens use option B.
- Option B (serve via simple static server): from repo root:
```powershell
python -m http.server 5173 -d frontend
```
Open http://localhost:5173

Usage
- Type a free-text question into the textarea and click "Get AI Risk Guidance".
- If the model includes a JSON block in the response (fenced ```json ... ``` or a top-level JSON object), the frontend will render it as a table.
- The frontend will also extract and display: AI Risk Analysis summary, Compliance Checklist (numbered lists), Applicable Regulations (keyword badges), Recommended Next Steps (bullets), and Sources.

Example cURL
```bash
curl -X POST http://localhost:8000/api/query -H "Content-Type: application/json" -d '{"query":"Which regulations apply to using AI for credit scoring?"}'
```

Troubleshooting
- If the frontend shows errors about CORS, ensure the backend is running and that `api/app.py`'s CORS configuration allows the origin you're using (the example allows all origins for local dev).
- If the model returns malformed JSON, the frontend won't render it as a table. Consider prompting the model to return fenced, valid JSON, or enable "JSON repair" logic.
- If LLM calls fail, check your API key and environment. For Google generative model usage, set `GOOGLE_API_KEY` in `.env` or your environment.

Security and production notes
- This prototype is intended for local development. Before deploying:
  - Add authentication and origin restrictions to the API.
  - Do not expose API keys in environment files in public repos.
  - Add rate limiting and logging.


