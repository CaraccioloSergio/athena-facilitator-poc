"""
Athena AI Client - Google Gemini Integration
Handles AI interactions for both professors and students
"""
import google.generativeai as genai
from typing import Optional, List, Dict
from app.config import settings


class AthenaClient:
    """
    Athena AI assistant powered by Google Gemini
    
    Roles:
    - For Professors: Command assistant + session facilitator
    - For Students: Tutor that answers questions based on course content
    """
    
    def __init__(self):
        if not settings.google_api_key:
            raise RuntimeError("GOOGLE_API_KEY not configured")
        
        genai.configure(api_key=settings.google_api_key)
        self.model = genai.GenerativeModel('gemini-2.0-flash-exp')
    
    async def ask_as_tutor(
        self,
        question: str,
        course_content: str,
        session_content: Optional[str] = None,
        chat_history: Optional[List[Dict]] = None
    ) -> str:
        """
        Student asks Athena a question about the course content
        
        Args:
            question: Student's question
            course_content: Course material
            session_content: Specific session content (optional)
            chat_history: Previous messages for context
            
        Returns:
            Athena's response as a tutor
        """
        
        # Build context
        context = f"""Sos Athena, una asistente educativa inteligente. Tu rol es ayudar a estudiantes 
a comprender el material del curso respondiendo sus preguntas de manera clara y pedagógica.

CONTENIDO DEL CURSO:
{course_content}
"""
        
        if session_content:
            context += f"\n\nCONTENIDO DE ESTA SESIÓN:\n{session_content}"
        
        context += f"""

INSTRUCCIONES:
- Respondé en español de manera clara y concisa
- Basá tus respuestas en el contenido del curso provisto
- Si la pregunta no está relacionada con el curso, redirigí al estudiante amablemente
- Usá ejemplos cuando sea apropiado
- Sé motivador y alentador

PREGUNTA DEL ESTUDIANTE:
{question}
"""
        
        # Generate response
        response = await self.model.generate_content_async(context)
        return response.text
    
    async def ask_as_facilitator(
        self,
        command: str,
        session_context: str,
        participants_info: Optional[str] = None
    ) -> str:
        """
        Professor gives Athena a command or asks for assistance
        
        Args:
            command: Professor's command or question
            session_context: Information about current session
            participants_info: Info about participants and assignments
            
        Returns:
            Athena's response to the facilitator
        """
        
        context = f"""Sos Athena, una asistente para facilitadores de sesiones educativas.
Tu rol es ayudar al profesor a gestionar la sesión de manera efectiva.

CONTEXTO DE LA SESIÓN:
{session_context}
"""
        
        if participants_info:
            context += f"\n\nPARTICIPANTES:\n{participants_info}"
        
        context += f"""

INSTRUCCIONES:
- Respondé en español de manera profesional y concisa
- Si es un comando (ej: "inicia breakouts"), confirmá la acción
- Si es una pregunta, respondé basándote en el contexto de la sesión
- Sugerí acciones cuando sea apropiado

COMANDO/PREGUNTA DEL FACILITADOR:
{command}
"""
        
        response = await self.model.generate_content_async(context)
        return response.text
    
    async def generate_session_summary(
        self,
        session_title: str,
        session_agenda: str,
        simulated_transcript: str
    ) -> Dict[str, any]:
        """
        Generate a comprehensive summary of a session
        
        Args:
            session_title: Title of the session
            session_agenda: Planned agenda
            simulated_transcript: Session transcript (simulated for PoC)
            
        Returns:
            Dict with summary, decisions, and next_steps
        """
        
        prompt = f"""Sos Athena, una asistente que genera resúmenes de sesiones educativas.

SESIÓN: {session_title}

AGENDA PLANIFICADA:
{session_agenda}

TRANSCRIPCIÓN:
{simulated_transcript}

TAREA:
Generá un resumen estructurado de la sesión que incluya:

1. RESUMEN: Un párrafo conciso de lo que se cubrió en la sesión
2. DECISIONES: Lista de decisiones o acuerdos tomados (2-3 items)
3. PRÓXIMOS PASOS: Lista de acciones a realizar después de la sesión (2-3 items)

Respondé en formato JSON con esta estructura:
{{
  "summary": "texto del resumen",
  "decisions": ["decisión 1", "decisión 2"],
  "next_steps": ["paso 1", "paso 2"]
}}
"""
        
        response = await self.model.generate_content_async(prompt)
        
        # Parse JSON response
        import json
        try:
            result = json.loads(response.text)
            return result
        except:
            # Fallback if JSON parsing fails
            return {
                "summary": response.text,
                "decisions": [],
                "next_steps": []
            }
