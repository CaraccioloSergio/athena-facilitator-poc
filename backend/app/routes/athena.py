"""
Athena AI Routes - Chat with AI Assistant
Handles chat interactions for both professors and students
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict

from ..store import get_session, get_course
from ..integrations.athena_client import AthenaClient

router = APIRouter(tags=["athena"])


# ==================== SCHEMAS ====================

class ChatMessage(BaseModel):
    """Single chat message"""
    role: str  # 'user' | 'assistant' | 'system'
    content: str


class AthenaQueryRequest(BaseModel):
    """Request for Athena AI"""
    message: str
    session_id: Optional[str] = None
    user_role: str = "student"  # 'student' | 'facilitator'
    chat_history: Optional[List[ChatMessage]] = None


# ==================== ATHENA CHAT ====================

@router.post("/athena/chat")
async def athena_chat(payload: AthenaQueryRequest):
    """
    Chat with Athena AI assistant
    
    - Students get tutoring based on course content
    - Facilitators get session management assistance
    """
    
    try:
        client = AthenaClient()
        
        # Get session context if provided
        session = None
        course = None
        
        if payload.session_id:
            session = get_session(payload.session_id)
            if session:
                course = get_course(session.course_id)
        
        # Route to appropriate handler
        if payload.user_role == "facilitator":
            # Facilitator assistance
            session_context = ""
            if session:
                session_context = f"""
Título: {session.title}
Agenda: {session.agenda}
Fase actual: {session.phase}
Salas: {len(session.rooms)} salas creadas
"""
            
            response = await client.ask_as_facilitator(
                command=payload.message,
                session_context=session_context
            )
            
        else:
            # Student tutoring
            course_content = ""
            session_content = ""
            
            if course:
                course_content = course.content or "No hay contenido disponible"
            
            if session:
                session_content = session.content or ""
            
            response = await client.ask_as_tutor(
                question=payload.message,
                course_content=course_content,
                session_content=session_content
            )
        
        return {
            "response": response,
            "session_id": payload.session_id,
            "user_role": payload.user_role
        }
        
    except Exception as e:
        print(f"ERROR in Athena chat: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Error processing Athena request: {str(e)}")


@router.get("/athena/health")
async def athena_health():
    """Check if Athena AI is configured and working"""
    try:
        client = AthenaClient()
        return {
            "status": "ok",
            "message": "Athena AI is configured and ready"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }
