"""AI Chat Assistant routes."""

from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db

router = APIRouter()


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    user_id: Optional[int] = None
    conversation_history: List[ChatMessage] = []
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    recommended_products: List[dict] = []
    intent: str = "general"
    confidence: float = 0.0
    agent_reasoning: str = ""


@router.post("/message", response_model=ChatResponse)
async def chat(request: ChatRequest, db: Session = Depends(get_db)):
    """
    AI Chat Assistant — understands shopping intent and recommends products.
    Example: 'Best laptop for ML under 1 lakh' → analyzes intent → returns ranked products
    """
    from services.chat_service import chat_service

    result = await chat_service.process_message(
        message=request.message,
        user_id=request.user_id,
        history=request.conversation_history,
        db=db,
    )
    return result


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str):
    """Get chat history for a session."""
    return {"session_id": session_id, "messages": []}
