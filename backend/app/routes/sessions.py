"""
Session Management Routes - Athena Facilitator PoC
Handles: Session CRUD, Room bootstrapping, Phase management, Breakout rooms
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import httpx

from ..store import (
    create_session, get_session, list_sessions, 
    update_session_phase, Room,
    add_session_participant, get_session_participants_with_users
)
from ..integrations.samba_client import SambaClient

router = APIRouter(tags=["sessions"])


# ==================== SCHEMAS ====================

class SessionIn(BaseModel):
    """Schema for creating a new session"""
    course_id: str
    title: str
    agenda: str = ""
    content: str = ""
    starts_at: Optional[str] = None


class BootstrapRoomsIn(BaseModel):
    """Schema for bootstrapping rooms (plenary + breakouts)"""
    breakout_names: List[str] = Field(
        default=["Grupo A", "Grupo B", "Grupo C"],
        description="List of breakout room names"
    )
    privacy: str = Field(
        default="private",
        description="Room privacy: 'public' or 'private'"
    )
    # Recording settings
    recordings_enabled: bool = Field(
        default=False,
        description="Enable recordings (requires plan)"
    )
    recording_autostart_enabled: bool = Field(
        default=False,
        description="Auto-start recording in plenary"
    )
    recording_breakout_autostart_enabled: bool = Field(
        default=False,
        description="Auto-start recording in breakout rooms"
    )
    # Transcription settings
    transcription_enabled: bool = Field(
        default=False,
        description="Enable transcription (requires plan)"
    )
    transcription_auto_start_enabled: bool = Field(
        default=False,
        description="Auto-start transcription"
    )


class PhaseIn(BaseModel):
    """Schema for changing session phase"""
    phase: str = Field(
        ...,
        description="Phase: 'plenary' | 'breakouts'"
    )


# ==================== SESSION ROUTES ====================

@router.get("/sessions")
def api_list_sessions(course_id: Optional[str] = None):
    """List all sessions, optionally filtered by course_id"""
    return {"sessions": list_sessions(course_id=course_id)}


@router.post("/sessions", status_code=201)
def api_create_session(payload: SessionIn):
    """Create a new session"""
    session = create_session(
        course_id=payload.course_id,
        title=payload.title,
        agenda=payload.agenda,
        content=payload.content,
        starts_at=payload.starts_at
    )
    return session


@router.get("/sessions/{session_id}")
def api_get_session(session_id: str):
    """Get session details by ID"""
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    return s


# ==================== ROOM BOOTSTRAPPING ====================

@router.post("/sessions/{session_id}/rooms/bootstrap")
async def api_bootstrap_rooms(session_id: str, payload: BootstrapRoomsIn):
    """
    Bootstrap rooms for a session: Create plenary + breakout rooms in Digital Samba
    
    This was the endpoint that was failing before!
    """
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")

    client = SambaClient()
    try:
        # Create plenary room
        plenary_data = await client.create_room(
            name=f"{s.title} - Plenario",
            description=f"Sala plenaria para la sesión: {s.title}",
            privacy=payload.privacy,
            recordings_enabled=payload.recordings_enabled,
            recording_autostart_enabled=payload.recording_autostart_enabled,
            recording_logo_enabled=False,  # Requires premium plan
            transcription_enabled=payload.transcription_enabled,
            transcription_auto_start_enabled=payload.transcription_auto_start_enabled,
        )
        
        # Extract room ID
        plenary_id = plenary_data.get("id")
        if not plenary_id:
            raise HTTPException(500, "Could not extract plenary room ID from Samba response")
        
        # Build rooms list
        rooms: List[Room] = [
            Room(
                id=str(plenary_id),
                name="Plenario",
                kind="plenary"
            )
        ]

        # Create breakout rooms
        for bn in payload.breakout_names:
            breakout_data = await client.create_room(
                name=f"{s.title} - {bn}",
                description=f"Sala de grupo: {bn}",
                privacy=payload.privacy,
                recordings_enabled=payload.recordings_enabled,
                recording_autostart_enabled=False,
                recording_logo_enabled=False,  # Requires premium plan
                transcription_enabled=payload.transcription_enabled,
                transcription_auto_start_enabled=False,
            )
            
            breakout_id = breakout_data.get("id")
            if not breakout_id:
                raise HTTPException(500, f"Could not extract breakout room ID for {bn}")
            
            rooms.append(
                Room(
                    id=str(breakout_id),
                    name=bn,
                    kind="breakout"
                )
            )

        # Update session with created rooms
        s.rooms = rooms
        
        return {
            "session_id": session_id,
            "rooms": [{"id": r.id, "name": r.name, "kind": r.kind} for r in rooms],
            "message": f"Created {len(rooms)} rooms: 1 plenary + {len(rooms)-1} breakouts"
        }
        
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=e.response.status_code,
            detail=f"Digital Samba API error: {e.response.text}"
        )
    except Exception as e:
        raise HTTPException(500, f"Error bootstrapping rooms: {str(e)}")
    finally:
        await client.close()


# ==================== PHASE MANAGEMENT ====================

@router.post("/sessions/{session_id}/phase")
def api_set_phase(session_id: str, payload: PhaseIn):
    """
    Change session phase (plenary <-> breakouts)
    
    This triggers Athena to announce the transition
    """
    if payload.phase not in ["plenary", "breakouts"]:
        raise HTTPException(400, "Phase must be 'plenary' or 'breakouts'")
    
    s = update_session_phase(session_id, payload.phase)
    if not s:
        raise HTTPException(404, "Session not found")
    
    return {
        "session_id": s.id,
        "phase": s.phase,
        "message": f"Phase changed to: {s.phase}"
    }


# ==================== TOKEN GENERATION ====================

class RoomTokenRequest(BaseModel):
    """Schema for generating room access token"""
    user_name: Optional[str] = None
    user_external_id: Optional[str] = None
    role: Optional[str] = "participant"


@router.post("/sessions/{session_id}/rooms/{room_id}/token")
async def api_create_room_token(
    session_id: str,
    room_id: str,
    payload: RoomTokenRequest
):
    """
    Generate a JWT token for a participant to join a specific room
    
    Returns:
    - token: JWT token
    - link: Full URL with token to access the room
    """
    try:
        s = get_session(session_id)
        if not s:
            raise HTTPException(404, "Session not found")
        
        # Verify room belongs to session
        room = next((r for r in s.rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(404, f"Room {room_id} not found in session {session_id}")

        client = SambaClient()
        try:
            # Don't send role for participants - let room default handle it
            role_to_send = None if payload.role == "participant" else payload.role
            
            token_data = await client.create_token(
                room_id=room_id,
                user_name=payload.user_name,
                user_external_id=payload.user_external_id,
                role=role_to_send,
            )
            
            return {
                "session_id": session_id,
                "room_id": room_id,
                "room_name": room.name,
                "token": token_data.get("token"),
                "link": token_data.get("link"),
            }
            
        except Exception as e:
            print(f"ERROR generating token: {str(e)}")
            import traceback
            traceback.print_exc()
            raise HTTPException(500, f"Error generating token: {str(e)}")
        finally:
            await client.close()
    except HTTPException:
        raise
    except Exception as e:
        print(f"UNEXPECTED ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Unexpected error: {str(e)}")


# ==================== PARTICIPANT MANAGEMENT ====================

class AddParticipantsRequest(BaseModel):
    """Schema for adding participants to a session"""
    user_ids: List[str] = Field(
        ...,
        description="List of user IDs to add as participants"
    )


@router.post("/sessions/{session_id}/participants")
def api_add_participants(session_id: str, payload: AddParticipantsRequest):
    """
    Add participants to a session
    
    This stores who should be in the session but doesn't assign rooms yet
    """
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    
    added = []
    for user_id in payload.user_ids:
        participant = add_session_participant(
            session_id=session_id,
            user_id=user_id,
            assigned_room_id=None  # Will be assigned when breakouts start
        )
        added.append(participant)
    
    return {
        "session_id": session_id,
        "participants_added": len(added),
        "message": f"Added {len(added)} participants to session"
    }


@router.get("/sessions/{session_id}/participants")
def api_get_participants(session_id: str):
    """Get all participants in a session with their assigned rooms"""
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    
    participants_with_users = get_session_participants_with_users(session_id)
    
    result = []
    for item in participants_with_users:
        p = item["participant"]
        u = item["user"]
        
        # Find assigned room name
        assigned_room_name = None
        if p.assigned_room_id:
            room = next((r for r in s.rooms if r.id == p.assigned_room_id), None)
            if room:
                assigned_room_name = room.name
        
        result.append({
            "user_id": u.id,
            "name": u.name,
            "email": u.email,
            "assigned_room_id": p.assigned_room_id,
            "assigned_room_name": assigned_room_name,
            "joined_at": p.joined_at
        })
    
    return {
        "session_id": session_id,
        "participants": result
    }


@router.post("/sessions/{session_id}/assign-breakouts")
def api_assign_breakouts(session_id: str):
    """
    Automatically assign participants to breakout rooms
    
    Algorithm: Distribute participants evenly across breakout rooms
    """
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    
    # Get breakout rooms only
    breakout_rooms = [r for r in s.rooms if r.kind == "breakout"]
    if not breakout_rooms:
        raise HTTPException(400, "No breakout rooms found in session")
    
    # Get participants
    participants = get_session_participants_with_users(session_id)
    if not participants:
        raise HTTPException(400, "No participants found in session")
    
    # Divide participants evenly
    num_rooms = len(breakout_rooms)
    assignments = {}
    
    for idx, item in enumerate(participants):
        p = item["participant"]
        # Round-robin assignment
        room_idx = idx % num_rooms
        assigned_room = breakout_rooms[room_idx]
        
        # Update participant assignment
        p.assigned_room_id = assigned_room.id
        
        # Track for response
        if assigned_room.id not in assignments:
            assignments[assigned_room.id] = {
                "room_name": assigned_room.name,
                "participants": []
            }
        
        assignments[assigned_room.id]["participants"].append({
            "user_id": p.user_id,
            "name": item["user"].name
        })
    
    return {
        "session_id": session_id,
        "assignments": [
            {
                "room_id": room_id,
                "room_name": data["room_name"],
                "participant_count": len(data["participants"]),
                "participants": data["participants"]
            }
            for room_id, data in assignments.items()
        ],
        "message": f"Assigned {len(participants)} participants to {num_rooms} breakout rooms"
    }


# ==================== SESSION FINALIZATION (SIMULATED) ====================

@router.post("/sessions/{session_id}/finalize")
def api_finalize_session(session_id: str):
    """
    Finalize a session - simulates obtaining recording and generating summary
    
    In production with paid Digital Samba plan, this would:
    1. Get actual recording URL from Digital Samba
    2. Get actual transcript from Digital Samba  
    3. Send transcript to Google AI for summary generation
    
    For PoC (free plan), we simulate these:
    """
    from ..store import create_session_summary, get_session_summary
    
    s = get_session(session_id)
    if not s:
        raise HTTPException(404, "Session not found")
    
    # Check if already finalized
    existing_summary = get_session_summary(session_id)
    if existing_summary:
        return {
            "session_id": session_id,
            "message": "Session already finalized",
            "summary": existing_summary
        }
    
    # SIMULATED: In production, these would come from Digital Samba API
    simulated_recording_url = f"https://recordings.digitalsamba.com/simulated/{session_id}.mp4"
    simulated_transcript_url = f"https://recordings.digitalsamba.com/simulated/{session_id}.txt"
    
    # SIMULATED: Generate summary (in production, use Google AI with actual transcript)
    simulated_summary = f"""Sesión: {s.title}

Resumen:
La sesión cubrió los temas planificados en la agenda. Los participantes trabajaron en grupos
colaborativos durante la fase de breakouts, seguido de una puesta en común en el plenario.

Participación: Alta interacción entre los estudiantes.
Duración estimada: 90 minutos.

NOTA: Esta es una grabación simulada. Para obtener grabaciones y transcripciones reales,
se requiere un plan premium de Digital Samba."""
    
    simulated_decisions = [
        "Se acordó continuar con el tema en la próxima sesión",
        "Los grupos presentarán sus conclusiones la semana siguiente"
    ]
    
    simulated_next_steps = [
        "Revisar material complementario",
        "Preparar presentaciones grupales",
        "Completar ejercicios prácticos"
    ]
    
    # Create summary
    summary = create_session_summary(
        session_id=session_id,
        summary=simulated_summary,
        decisions=simulated_decisions,
        next_steps=simulated_next_steps,
        recording_url=simulated_recording_url,
        transcript_url=simulated_transcript_url
    )
    
    return {
        "session_id": session_id,
        "message": "Session finalized successfully",
        "note": "Recording and transcription are simulated (requires premium plan)",
        "summary": summary
    }
