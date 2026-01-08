from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import httpx

from app.config import settings

router = APIRouter(prefix="/api/samba", tags=["samba"])


# -----------------------------
# Models
# -----------------------------
class SambaTokenRequest(BaseModel):
    room_id: str
    user_id: str
    role: str  # "host" | "participant"


class SambaTokenResponse(BaseModel):
    token: str


# -----------------------------
# Endpoint
# -----------------------------
@router.post("/token", response_model=SambaTokenResponse)
async def create_samba_token(payload: SambaTokenRequest):
    if not settings.samba_team_id:
        raise HTTPException(status_code=500, detail="SAMBA_TEAM_ID not configured")

    url = f"{settings.samba_api_base}/tokens"

    body = {
        "room_id": payload.room_id,
        "external_id": payload.user_id,
        "role": payload.role,
    }

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            url,
            headers=settings.samba_auth_headers(),
            json=body,
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=resp.status_code,
            detail=resp.text,
        )

    data = resp.json()

    return {"token": data["token"]}
