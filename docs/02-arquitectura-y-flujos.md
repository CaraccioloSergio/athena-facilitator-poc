# Arquitectura y Flujos — PoC Athena Facilitator

Componentes:
- Frontend: Next.js (UI host/participant) + embed Samba
- Backend: FastAPI (API + WS) + Samba Client + Athena Brain stub
- Storage: in-memory (PoC) → Postgres futuro
- Integraciones: Digital Samba REST + Embedded SDK

Flujos:
- Setup: curso → sesión → bootstrap rooms
- Live: usuario pregunta → WS → Athena → respuesta
- Gobernabilidad: host comando → Athena → Samba API/SDK → estado
- Post: recordings list → summary generator
