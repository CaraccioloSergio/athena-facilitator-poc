from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routes import courses, sessions, athena_ws, samba, auth, athena

app = FastAPI(title="Athena Facilitator PoC", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(courses.router, prefix="/api")
app.include_router(sessions.router, prefix="/api")
app.include_router(athena.router, prefix="/api")
app.include_router(athena_ws.router)
app.include_router(samba.router)

@app.get("/health")
def health():
    return {"status": "ok", "env": settings.app_env}
