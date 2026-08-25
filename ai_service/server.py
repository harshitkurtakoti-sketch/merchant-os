"""
server.py — Merchant OS AI Inference Service
FastAPI server exposing /health and /chat endpoints.
Loads Qwen2.5-0.5B-Instruct + Merchant OS LoRA adapter ONCE at startup.
"""

from __future__ import annotations

import os
import sys
import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Allow importing model.py from the same directory
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from model import MerchantOSModelManager, BASE_MODEL_NAME, DEFAULT_ADAPTER_PATH

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("merchant_os_api")

_manager = MerchantOSModelManager.get_instance()


# ── Lifespan: load model once at startup ──────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting Merchant OS AI Inference Service...")
    try:
        _manager.load_model()
        logger.info("Model warm and ready.")
    except Exception as exc:
        logger.error(f"Model load failed at startup: {exc}")
    yield
    logger.info("Shutting down Merchant OS AI Inference Service.")


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Merchant OS Fine-Tuned AI Service",
    description="Inference server for Qwen2.5-0.5B-Instruct + Merchant OS LoRA Adapter",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────

class Message(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text")


class ChatRequest(BaseModel):
    message: str = Field(..., description="Current user query")
    conversation_id: str | None = Field(None, description="Conversation session ID")
    business_id: str | None = Field(None, description="Tenant business ID")
    system_prompt: str | None = Field(None, description="Optional system context override")
    history: list[Message] = Field(default_factory=list, description="Previous turns (up to 10)")
    max_tokens: int = Field(512, ge=1, le=2048, description="Max tokens to generate")
    temperature: float = Field(0.7, ge=0.0, le=2.0, description="Sampling temperature")


class ChatResponse(BaseModel):
    response: str
    conversation_id: str | None
    model: str
    adapter: str
    latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health", summary="Health check")
def health_check() -> dict:
    return {
        "status": "ok" if _manager.is_loaded else "degraded",
        "model_loaded": _manager.is_loaded,
        "base_model": BASE_MODEL_NAME,
        "adapter": "merchant-os-lora" if os.path.exists(DEFAULT_ADAPTER_PATH) else "none",
        "device": _manager.device,
        "load_error": _manager.load_error,
    }


@app.post("/chat", response_model=ChatResponse, summary="Run inference")
def chat_endpoint(req: ChatRequest) -> ChatResponse:
    if not _manager.is_loaded:
        detail = (
            f"Model failed to load: {_manager.load_error}"
            if _manager.load_error
            else "Model is loading. Please retry in a moment."
        )
        raise HTTPException(status_code=503, detail=detail)

    # Build message list
    DEFAULT_SYSTEM = (
        "You are MerchantOS Decision Agent, an intelligent business co-pilot for small merchants. "
        "AI recommends. Simulation proves. Human decides. "
        "Be concise, structured, and never invent financial figures."
    )
    system_content = (req.system_prompt or "").strip() or DEFAULT_SYSTEM

    messages: list[dict[str, str]] = [{"role": "system", "content": system_content}]

    # Append history (last 10 turns)
    for turn in req.history[-10:]:
        role = "assistant" if turn.role in ("agent", "assistant") else "user"
        content = turn.content.strip()
        if content:
            messages.append({"role": role, "content": content})

    # Append current user message
    messages.append({"role": "user", "content": req.message.strip()})

    try:
        result = _manager.generate(
            messages=messages,
            max_new_tokens=req.max_tokens,
            temperature=req.temperature,
        )
    except Exception as exc:
        logger.error(f"Inference error: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(exc))

    return ChatResponse(
        response=result["response"],  # type: ignore[arg-type]
        conversation_id=req.conversation_id,
        model="Qwen2.5-0.5B-Instruct",
        adapter="merchant-os-lora",
        latency_ms=result["latency_ms"],  # type: ignore[arg-type]
        prompt_tokens=result["prompt_tokens"],  # type: ignore[arg-type]
        completion_tokens=result["completion_tokens"],  # type: ignore[arg-type]
        total_tokens=result["total_tokens"],  # type: ignore[arg-type]
    )


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False, log_level="info")
