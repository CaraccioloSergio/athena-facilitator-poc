"""Athena Brain (stub)

Acá se conecta Google ADK real. Por ahora implementa:
- intents básicos
- respuestas determinísticas

Intents (PoC):
- host: iniciar grupos / volver / anunciar
- participant: a qué grupo voy / qué hacemos / cuánto falta
- contenido visto: placeholder (requiere transcripción + retrieval)
"""

from __future__ import annotations
from typing import Dict, Any

from .schemas import AthenaMessage, AthenaReply
from ..store import get_session


class AthenaAgent:
    def __init__(self):
        pass

    async def handle(self, msg: AthenaMessage) -> AthenaReply:
        session = get_session(msg.session_id)
        if not session:
            return AthenaReply(text="No encontré esa sesión.")

        t = msg.text.strip().lower()

        # Host intents
        if msg.role == "host":
            if "iniciar" in t and ("grupo" in t or "break" in t or "sal" in t):
                return AthenaReply(
                    text="Listo. Paso a trabajo en grupos y anuncio la transición.",
                    action={"type": "phase_change", "to": "breakouts"},
                )
            if "volver" in t and ("plenario" in t or "principal" in t):
                return AthenaReply(
                    text="Perfecto. Volvemos a la sala principal.",
                    action={"type": "phase_change", "to": "plenary"},
                )
            if "marc" in t and ("decision" in t or "import" in t):
                return AthenaReply(text="Marcado. Lo voy a incluir en el resumen.")
            return AthenaReply(text="OK. ¿Querés que inicie grupos, vuelva a plenario o marque una decisión?")

        # Participant intents
        if "mi sala" in t or "qué grupo" in t or "a qué grupo" in t:
            # PoC: asignación simple por hash del user_id
            idx = (sum(ord(c) for c in msg.user_id) % max(1, len(session.rooms)))
            if session.rooms:
                room = session.rooms[idx]
                return AthenaReply(text=f"Tu grupo es **{room.name}**. Si ya estamos en grupos, entrá a tu sala.")
            return AthenaReply(text="Todavía no hay salas configuradas.")

        if "qué hacemos" in t or "que hacemos" in t or "instrucciones" in t:
            if session.phase == "breakouts":
                return AthenaReply(text="Estamos en trabajo en grupos. Seguí la consigna del facilitador y preparen un output para la puesta en común.")
            return AthenaReply(text="Estamos en plenario. Escuchá la explicación del facilitador y preparate para la actividad.")

        if "cuánto" in t or "cuanto" in t and "falta" in t:
            return AthenaReply(text="En esta PoC el timer es manual. Mirá el header de la sesión para ver el tiempo restante.")

        # Contenido visto (placeholder)
        return AthenaReply(text="Puedo ayudarte con dudas sobre lo que se explicó recién. ¿Qué parte querés que aclare?")


agent = AthenaAgent()
