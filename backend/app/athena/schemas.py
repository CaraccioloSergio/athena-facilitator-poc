from pydantic import BaseModel
from typing import Literal, Optional, Dict, Any

Role = Literal["host", "participant"]

class AthenaMessage(BaseModel):
    session_id: str
    user_id: str
    role: Role
    text: str
    metadata: Dict[str, Any] = {}

class AthenaReply(BaseModel):
    text: str
    action: Optional[Dict[str, Any]] = None  # e.g. {"type":"phase_change","to":"breakouts"}
