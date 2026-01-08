# Athena Facilitator - PoC

**AI-Powered Educational Session Management Platform**

A proof-of-concept platform that combines real-time video conferencing, intelligent breakout room management, and AI tutoring powered by Google Gemini.

---

## 🎯 Features

### ✅ Fully Functional
- **Video Conferencing** - Powered by Digital Samba
- **Automatic Breakout Rooms** - Round-robin student assignment
- **AI Assistant (Athena)** - Google Gemini integration with course context
  - **Tutor Mode** for students: Answers questions based on course content
  - **Facilitator Mode** for professors: Session management assistance
- **Multi-Role Authentication** - Admin, Professor, Student roles
- **Course Management** - Full CRUD operations
- **Session Management** - Create, manage, and control session phases

### ⚠️ Simulated (Requires Paid Plans)
- **Recordings** - Simulated (requires Digital Samba premium)
- **Transcriptions** - Simulated (requires Digital Samba premium)
- **Data Persistence** - Currently in-memory (resets on restart)

---

## 🏗️ Architecture

```
┌─────────────────┐
│   Frontend      │  Next.js 13 (React 18)
│   Port 3000     │  
└────────┬────────┘
         │ HTTP/REST
         ▼
┌─────────────────┐
│   Backend       │  FastAPI (Python 3.11)
│   Port 8000     │  
└────────┬────────┘
         │
         ├─────► Digital Samba API (Video)
         ├─────► Google Gemini API (AI)
         └─────► In-Memory Store (Data)
```

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local backend development)

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/athena-facilitator-poc.git
cd athena-facilitator-poc
```

### 2. Configure Environment Variables

```bash
# Copy example env file
cp backend/.env.example backend/.env

# Edit backend/.env with your API keys
nano backend/.env
```

Required API keys:
- **Digital Samba Developer Key**: Get from [Digital Samba Dashboard](https://app.digitalsamba.com/)
- **Google Gemini API Key**: Get from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 3. Start the Application

```bash
docker-compose up --build
```

This will start:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### 4. Login with Demo Users

The system initializes with demo data:

**Professor Account:**
- Email: `profesor@yoplabs.com`
- Password: `profe123`

**Student Accounts:**
- Email: `juan@ejemplo.com` / Password: `alumno123`
- Email: `maria@ejemplo.com` / Password: `alumno123`
- Email: `pedro@ejemplo.com` / Password: `alumno123`

**Admin Account:**
- Email: `admin@yoplabs.com`
- Password: `admin123`

---

## 📁 Project Structure

```
athena-facilitator-poc/
│
├── frontend/                    # Next.js React application
│   ├── pages/
│   │   ├── admin/              # Professor/admin interface
│   │   │   ├── dashboard.js    # Main dashboard
│   │   │   ├── users.js        # Student management
│   │   │   ├── sessions.js     # Session history
│   │   │   ├── courses/        # Course management
│   │   │   └── session-new.js  # Create session + auto-assign students
│   │   ├── student/            # Student interface
│   │   │   └── dashboard.js    # Student dashboard
│   │   └── session/
│   │       └── [id].js         # Video room + AI chat
│   ├── styles/
│   │   └── globals.css         # Global styles (Mercado Libre-inspired)
│   ├── package.json
│   └── Dockerfile
│
├── backend/                     # FastAPI Python application
│   ├── app/
│   │   ├── main.py             # FastAPI app entry point
│   │   ├── config.py           # Configuration (env vars)
│   │   ├── store.py            # In-memory data store
│   │   ├── routes/             # API endpoints
│   │   │   ├── auth.py         # Authentication (JWT)
│   │   │   ├── courses.py      # Course CRUD
│   │   │   ├── sessions.py     # Session management + breakouts
│   │   │   └── athena.py       # AI chat
│   │   └── integrations/       # External service clients
│   │       ├── samba_client.py # Digital Samba API wrapper
│   │       └── athena_client.py # Google Gemini client
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 13 (React 18)
- **Styling**: CSS-in-JS + globals.css
- **State Management**: React Hooks
- **Routing**: Next.js file-based routing

### Backend
- **Framework**: FastAPI 0.115
- **Server**: Uvicorn (ASGI)
- **Authentication**: JWT (pyjwt)
- **HTTP Client**: httpx
- **Data Store**: In-memory (Python dictionaries)

### External Services
- **Video**: Digital Samba API
- **AI**: Google Gemini 1.5 Flash

---

## 🎓 Usage Guide

### For Professors

1. **Login** at http://localhost:3000/admin/login
2. **Create a Course**:
   - Click "Crear Curso"
   - Fill in title, description, and course content (for AI context)
3. **Create a Session**:
   - Click on a course → "Nueva Sesión"
   - Enter session details and select students
   - System automatically assigns students to breakout rooms
4. **Manage Session**:
   - Enter the session
   - Use control panel to switch between Plenary ↔ Breakouts
   - Chat with Athena for session management help

### For Students

1. **Login** at http://localhost:3000/admin/login
2. **View Available Sessions** on dashboard
3. **Join a Session** by clicking "Ingresar a la Sesión"
4. **Chat with Athena** to ask questions about course content

---

## 🔧 Development

### Run Frontend Locally (without Docker)

```bash
cd frontend
npm install
npm run dev
# Visit http://localhost:3000
```

### Run Backend Locally (without Docker)

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# Visit http://localhost:8000
# API docs at http://localhost:8000/docs
```

### API Documentation

Interactive API documentation is available at:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## 📊 Key Algorithms

### Automatic Breakout Room Assignment

Students are automatically distributed across breakout rooms using a **round-robin algorithm**:

```python
for idx, participant in enumerate(participants):
    room_idx = idx % num_rooms
    participant.assigned_room_id = breakout_rooms[room_idx].id

# Example with 9 students and 3 rooms:
# Student 0,3,6 → Room A
# Student 1,4,7 → Room B
# Student 2,5,8 → Room C
```

### AI Context Building

Athena uses course and session content as context:

```python
context = f"""
You are Athena, an educational AI assistant.

COURSE CONTENT:
{course.content}

SESSION CONTENT:
{session.content}

STUDENT QUESTION:
{question}
"""
```

---

## 🔐 Security Notes

⚠️ **This is a PoC** - Not production-ready. Security improvements needed:

- [ ] Replace SHA256 with bcrypt for passwords
- [ ] Add rate limiting
- [ ] Implement refresh tokens
- [ ] Add input validation/sanitization
- [ ] Enable HTTPS in production
- [ ] Store secrets in proper vault (AWS Secrets Manager, etc.)

---

## 📝 Environment Variables

### Backend (.env)

```bash
# Required
SAMBA_DEVELOPER_KEY=xxx    # Digital Samba API key
GOOGLE_API_KEY=xxx         # Google Gemini API key

# Optional
JWT_SECRET=xxx             # JWT signing key (default provided)
APP_ENV=development        # development | production
CORS_ORIGINS=http://localhost:3000  # Allowed origins
```

### Frontend

No environment variables required for basic operation.

---

## 🚢 Deployment

### Production Checklist

Before deploying to production:

1. **Database Migration**
   - Replace in-memory store with PostgreSQL
   - Implement SQLAlchemy ORM
   - Set up Alembic for migrations

2. **Security Hardening**
   - Use bcrypt for password hashing
   - Enable HTTPS/TLS
   - Add rate limiting
   - Implement proper secrets management

3. **Infrastructure**
   - Deploy to AWS/GCP/Azure
   - Set up auto-scaling
   - Configure load balancer
   - Implement CI/CD pipeline

4. **Monitoring**
   - Add Sentry for error tracking
   - Set up CloudWatch/DataDog
   - Configure alerts

**Estimated effort:** 5-7 weeks

---

## 📖 API Endpoints

### Authentication
```
POST   /api/auth/login           # Login and get JWT token
POST   /api/auth/register        # Create new user
GET    /api/users                # List users (filtered by role)
POST   /api/users                # Create new user
```

### Courses
```
GET    /api/courses              # List all courses
POST   /api/courses              # Create course
GET    /api/courses/{id}         # Get course details
GET    /api/courses/{id}/students # Get enrolled students
POST   /api/courses/{id}/enroll  # Enroll student in course
```

### Sessions
```
GET    /api/sessions                          # List all sessions
POST   /api/sessions                          # Create session
GET    /api/sessions/{id}                     # Get session details
POST   /api/sessions/{id}/rooms/bootstrap     # Create video rooms
POST   /api/sessions/{id}/participants        # Add participants
POST   /api/sessions/{id}/assign-breakouts    # Auto-assign to rooms
POST   /api/sessions/{id}/phase               # Change phase
POST   /api/sessions/{id}/finalize            # Finalize session
```

### Athena AI
```
POST   /api/athena/chat          # Chat with AI assistant
GET    /api/athena/health        # Check AI status
```

### Video
```
POST   /api/sessions/{id}/rooms/{room_id}/token  # Get video access token
```

---

## 🧪 Testing

### Manual Testing

1. **Create a session** as professor
2. **Open multiple browser tabs** with different student accounts
3. **Test automatic assignment** - Students should be distributed across rooms
4. **Test phase changes** - Switch between Plenary ↔ Breakouts
5. **Test AI chat** - Ask questions as both student and professor

### Test Scenarios

- [ ] Professor can create courses
- [ ] Professor can enroll students
- [ ] Professor can create sessions with auto-assignment
- [ ] Students can view available sessions
- [ ] Students can enter video sessions
- [ ] Students can chat with Athena (tutor mode)
- [ ] Professor can chat with Athena (facilitator mode)
- [ ] Phase changes reflect in session state

---

## 🐛 Known Issues

- **Data persistence**: All data is lost on restart (in-memory storage)
- **Recordings**: Simulated (requires Digital Samba paid plan)
- **Transcriptions**: Simulated (requires Digital Samba paid plan)
- **Room switching**: Students must manually click to join assigned room
- **No pagination**: Lists may be slow with many items

---

## 📦 Dependencies

### Frontend
- next: 13.5.6
- react: 18.2.0
- react-dom: 18.2.0

### Backend
- fastapi: 0.115.0
- uvicorn: 0.30.6
- httpx: 0.27.2
- pyjwt: 2.8.0
- google-generativeai: 0.8.3
- pydantic: 2.8.2

---

## 🤝 Contributing

This is a PoC project. For production deployment, follow the deployment checklist above.

---

## 📄 License

Proprietary - YopLabs

---

## 📞 Support

For questions or issues:
- **Email**: dev@yoplabs.com
- **Documentation**: See `/docs` folder for technical details

---

## 🙏 Acknowledgments

- **Digital Samba** for video conferencing API
- **Google** for Gemini AI
- **FastAPI** for excellent Python framework
- **Next.js** for React framework

---

**Built with ❤️ by YopLabs**

*Last updated: January 2026*
