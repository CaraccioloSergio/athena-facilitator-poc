from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict

from ..athena.schemas import AthenaMessage
from ..athena.agent import agent
from ..store import update_session_phase

router = APIRouter()

# Very small WS manager for PoC
class WSManager:
    def __init__(self):
        self.connections: Dict[str, set[WebSocket]] = {}

    async def connect(self, session_id: str, ws: WebSocket):
        await ws.accept()
        self.connections.setdefault(session_id, set()).add(ws)

    def disconnect(self, session_id: str, ws: WebSocket):
        self.connections.get(session_id, set()).discard(ws)

    async def broadcast(self, session_id: str, payload: dict):
        for ws in list(self.connections.get(session_id, set())):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(session_id, ws)

manager = WSManager()

@router.websocket("/ws/athena/{session_id}")
async def athena_ws(ws: WebSocket, session_id: str):
    await manager.connect(session_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            msg = AthenaMessage(session_id=session_id, **data)

            reply = await agent.handle(msg)

            # apply action if any (PoC: only phase change)
            if reply.action and reply.action.get("type") == "phase_change":
                update_session_phase(session_id, reply.action.get("to"))

                await manager.broadcast(session_id, {
                    "type": "phase",
                    "phase": reply.action.get("to"),
                    "by": msg.user_id,
                })

            await ws.send_json({"type": "reply", "text": reply.text, "action": reply.action})
    except WebSocketDisconnect:
        manager.disconnect(session_id, ws)
