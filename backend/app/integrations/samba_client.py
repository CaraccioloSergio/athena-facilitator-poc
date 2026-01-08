"""
Digital Samba API Client - Complete Integration
Supports: Rooms, Breakouts, Recordings, Transcriptions, Tokens, Sessions
"""
import httpx
from typing import Optional, List, Dict, Any
from app.config import settings


class SambaClient:
    """
    Complete Digital Samba API client for Athena Facilitator PoC.
    
    Implements:
    - Room creation and management
    - Breakout room support
    - Recording control
    - Transcription management
    - Token generation
    - Session monitoring
    """
    
    def __init__(self):
        self.base_url = settings.samba_api_base
        self._client = httpx.AsyncClient(timeout=30)

    def _headers(self) -> Dict[str, str]:
        """Generate authorization headers for Digital Samba API"""
        if not settings.samba_developer_key:
            raise RuntimeError("SAMBA_DEVELOPER_KEY not configured")

        return {
            "Authorization": f"Bearer {settings.samba_developer_key}",
            "Content-Type": "application/json",
        }

    # ==================== ROOM MANAGEMENT ====================
    
    async def create_room(
        self,
        name: str,
        privacy: str = "private",
        description: str = "",
        # Recording settings
        recordings_enabled: bool = True,
        recording_autostart_enabled: bool = False,
        recording_breakout_autostart_enabled: bool = False,
        recording_logo_enabled: bool = True,
        recordings_layout_mode: str = "tiled",  # "tiled" or "auto"
        # Transcription settings
        transcription_enabled: bool = True,
        transcription_auto_start_enabled: bool = False,
        # UI settings
        chat_enabled: bool = True,
        qa_enabled: bool = True,
        screenshare_enabled: bool = True,
        # Permissions
        default_role: str = "moderator",
        # Additional settings
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a new room with comprehensive configuration.
        
        Documentation: https://developer.digitalsamba.com/rest-api/
        
        Args:
            name: Room name
            privacy: 'public' or 'private'
            description: Room description
            recordings_enabled: Allow recordings
            recording_autostart_enabled: Auto-start recording when first participant joins
            recording_breakout_autostart_enabled: Auto-start recording in breakout rooms
            recording_logo_enabled: Show logo in recordings
            recordings_layout_mode: Recording layout ('tiled' or 'auto')
            transcription_enabled: Enable transcription
            transcription_auto_start_enabled: Auto-start transcription
            chat_enabled: Enable chat
            qa_enabled: Enable Q&A panel
            screenshare_enabled: Enable screen sharing
            default_role: Default role for participants
            **kwargs: Additional room configuration
            
        Returns:
            Dict with room data including 'id', 'friendly_url', etc.
        """
        payload = {
            "name": name,
            "privacy": privacy,
            "description": description,
            # Recording configuration
            "recordings_enabled": recordings_enabled,
            "recording_autostart_enabled": recording_autostart_enabled,
            "recording_breakout_autostart_enabled": recording_breakout_autostart_enabled,
            "recording_logo_enabled": recording_logo_enabled,
            "recordings_layout_mode": recordings_layout_mode,
            # Transcription configuration
            "transcription_enabled": transcription_enabled,
            "transcription_auto_start_enabled": transcription_auto_start_enabled,
            # UI features
            "chat_enabled": chat_enabled,
            "qa_enabled": qa_enabled,
            "screenshare_enabled": screenshare_enabled,
            # Permissions
            "default_role": default_role,
        }
        
        # Add any additional configuration
        payload.update(kwargs)

        r = await self._client.post(
            f"{self.base_url}/rooms",
            headers=self._headers(),
            json=payload,
        )
        r.raise_for_status()
        return r.json()

    async def get_room(self, room_id: str) -> Dict[str, Any]:
        """Get room details by ID or friendly_url"""
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def update_room(
        self,
        room_id: str,
        **kwargs
    ) -> Dict[str, Any]:
        """Update room configuration"""
        r = await self._client.patch(
            f"{self.base_url}/rooms/{room_id}",
            headers=self._headers(),
            json=kwargs,
        )
        r.raise_for_status()
        return r.json()

    async def delete_room(self, room_id: str) -> None:
        """Delete a room"""
        r = await self._client.delete(
            f"{self.base_url}/rooms/{room_id}",
            headers=self._headers(),
        )
        r.raise_for_status()

    async def list_rooms(
        self,
        limit: int = 100,
        offset: int = 0,
        order: str = "desc"
    ) -> Dict[str, Any]:
        """List all rooms"""
        params = {
            "limit": limit,
            "offset": offset,
            "order": order,
        }
        r = await self._client.get(
            f"{self.base_url}/rooms",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json()

    # ==================== TOKEN GENERATION ====================
    
    async def create_token(
        self,
        room_id: str,
        user_name: Optional[str] = None,
        user_external_id: Optional[str] = None,
        role: Optional[str] = None,
        breakout_id: Optional[str] = None,
        exp: Optional[int] = None,
    ) -> Dict[str, Any]:
        """
        Create a JWT token for room access.
        
        Args:
            room_id: Room UUID
            user_name: Display name for the user
            user_external_id: External user identifier
            role: Role name or ID
            breakout_id: Breakout room UUID (optional)
            exp: Token expiration (unix timestamp or minutes)
            
        Returns:
            Dict with 'token' and 'link' keys
        """
        payload = {}
        
        # Try both short and long parameter names for compatibility
        if user_name:
            payload["user_name"] = user_name
            payload["u"] = user_name
        if user_external_id:
            payload["user_id"] = user_external_id
            payload["ud"] = user_external_id
        if role:
            payload["role"] = role
        if breakout_id:
            payload["breakout_id"] = breakout_id
            payload["breakoutId"] = breakout_id
        if exp:
            payload["exp"] = exp

        print(f"Creating token for room {room_id} with payload: {payload}")

        r = await self._client.post(
            f"{self.base_url}/rooms/{room_id}/token",
            headers=self._headers(),
            json=payload,
        )
        
        if not r.is_success:
            print(f"Token creation failed. Status: {r.status_code}")
            print(f"Response body: {r.text}")
        
        r.raise_for_status()
        return r.json()

    # ==================== RECORDING CONTROL ====================
    
    async def start_recording(self, room_id: str) -> Dict[str, Any]:
        """Start recording in a room"""
        r = await self._client.post(
            f"{self.base_url}/rooms/{room_id}/recordings/start",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def stop_recording(self, room_id: str) -> Dict[str, Any]:
        """Stop recording in a room"""
        r = await self._client.post(
            f"{self.base_url}/rooms/{room_id}/recordings/stop",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def list_recordings(
        self,
        limit: int = 100,
        offset: int = 0
    ) -> Dict[str, Any]:
        """List all recordings"""
        params = {"limit": limit, "offset": offset}
        r = await self._client.get(
            f"{self.base_url}/recordings",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json()

    async def get_recording(self, recording_id: str) -> Dict[str, Any]:
        """Get recording details"""
        r = await self._client.get(
            f"{self.base_url}/recordings/{recording_id}",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    # ==================== TRANSCRIPTION CONTROL ====================
    
    async def start_transcription(self, room_id: str) -> Dict[str, Any]:
        """Start transcription in a room"""
        r = await self._client.post(
            f"{self.base_url}/rooms/{room_id}/transcription/start",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def stop_transcription(self, room_id: str) -> Dict[str, Any]:
        """Stop transcription in a room"""
        r = await self._client.post(
            f"{self.base_url}/rooms/{room_id}/transcription/stop",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def get_transcripts(
        self,
        room_id: str,
        session_id: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Get transcripts for a room/session"""
        params = {
            "limit": limit,
            "offset": offset,
        }
        if session_id:
            params["session_id"] = session_id
            
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}/transcripts",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json()

    async def export_transcripts(
        self,
        room_id: str,
        session_id: Optional[str] = None,
        format: str = "txt"
    ) -> str:
        """Export transcripts as text or JSON"""
        params = {"format": format}
        if session_id:
            params["session_id"] = session_id
            
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}/transcripts/export",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.text

    # ==================== SESSION MONITORING ====================
    
    async def get_live_rooms(self) -> Dict[str, Any]:
        """Get rooms with live participants"""
        r = await self._client.get(
            f"{self.base_url}/rooms/live",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def get_room_live_participants(self, room_id: str) -> Dict[str, Any]:
        """Get live participants in a room"""
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}/live/participants",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def get_session(self, session_id: str) -> Dict[str, Any]:
        """Get session details"""
        r = await self._client.get(
            f"{self.base_url}/sessions/{session_id}",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    async def end_session(self, session_id: str) -> Dict[str, Any]:
        """End a live session"""
        r = await self._client.post(
            f"{self.base_url}/sessions/{session_id}/end",
            headers=self._headers(),
        )
        r.raise_for_status()
        return r.json()

    # ==================== CHAT & Q&A ====================
    
    async def get_chat_messages(
        self,
        room_id: str,
        session_id: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Get chat messages from a room"""
        params = {
            "limit": limit,
            "offset": offset,
        }
        if session_id:
            params["session_id"] = session_id
            
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}/chat",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json()

    async def get_questions(
        self,
        room_id: str,
        session_id: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Get Q&A questions from a room"""
        params = {
            "limit": limit,
            "offset": offset,
        }
        if session_id:
            params["session_id"] = session_id
            
        r = await self._client.get(
            f"{self.base_url}/rooms/{room_id}/questions",
            headers=self._headers(),
            params=params,
        )
        r.raise_for_status()
        return r.json()

    # ==================== CLEANUP ====================
    
    async def close(self):
        """Close the HTTP client"""
        await self._client.aclose()
