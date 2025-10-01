from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

import os
import sys
# Ensure project root is importable
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from retriever import query_and_return

app = FastAPI(title="GRC Retriever API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    query: str


@app.post("/api/query")
async def api_query(req: QueryRequest):
    result = query_and_return(req.query)
    if result is None:
        raise HTTPException(status_code=500, detail="No response")
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result
