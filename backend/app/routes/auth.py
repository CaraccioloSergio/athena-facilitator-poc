"""
Authentication routes - Login, user management
"""
from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel, EmailStr
from typing import Optional, List
import jwt
from datetime import datetime, timedelta

from ..store import (
    authenticate_user, create_user, get_user, list_users,
    User
)
from ..config import settings

router = APIRouter(tags=["auth"])

# JWT Configuration
SECRET_KEY = settings.jwt_secret or "athena-poc-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours


# ==================== SCHEMAS ====================

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str = "alumno"  # 'admin' | 'profesor' | 'alumno'


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    created_at: str


# ==================== JWT UTILITIES ====================

def create_access_token(data: dict) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> dict:
    """Decode JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


def get_current_user(authorization: Optional[str] = Header(None)) -> User:
    """Get current user from JWT token"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Invalid authentication scheme")
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid authorization header")
    
    payload = decode_access_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user


def require_role(allowed_roles: List[str]):
    """Dependency to require specific roles"""
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail=f"Access denied. Required roles: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker


# ==================== AUTH ENDPOINTS ====================

@router.post("/api/auth/login", response_model=LoginResponse)
def login(credentials: LoginRequest):
    """Login with email and password"""
    user = authenticate_user(credentials.email, credentials.password)
    
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )
    
    # Create JWT token
    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role
        }
    }


@router.get("/api/auth/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        role=current_user.role,
        created_at=current_user.created_at
    )


# ==================== USER MANAGEMENT (Admin only) ====================

@router.post("/api/users", response_model=UserResponse)
def create_new_user(
    user_data: UserCreate,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """Create a new user (admin or profesor can create alumnos)"""
    # Check if email already exists
    from ..store import get_user_by_email
    existing = get_user_by_email(user_data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Profesores can only create alumnos
    if current_user.role == "profesor" and user_data.role != "alumno":
        raise HTTPException(
            status_code=403,
            detail="Profesores can only create alumno users"
        )
    
    user = create_user(
        email=user_data.email,
        name=user_data.name,
        password=user_data.password,
        role=user_data.role
    )
    
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        role=user.role,
        created_at=user.created_at
    )


@router.get("/api/users", response_model=List[UserResponse])
def list_all_users(
    role: Optional[str] = None,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """List all users, optionally filtered by role"""
    users = list_users(role=role)
    
    return [
        UserResponse(
            id=u.id,
            email=u.email,
            name=u.name,
            role=u.role,
            created_at=u.created_at
        )
        for u in users
    ]


@router.get("/api/users/{user_id}", response_model=UserResponse)
def get_user_info(
    user_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get user information by ID"""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Users can only see their own info unless they're admin/profesor
    if current_user.role not in ["admin", "profesor"] and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        role=user.role,
        created_at=user.created_at
    )


@router.get("/api/users/{user_id}/courses")
def get_user_enrolled_courses(
    user_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get courses a user is enrolled in"""
    # Users can only see their own courses unless they're admin/profesor
    if current_user.role not in ["admin", "profesor"] and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    from ..store import get_user_courses
    courses = get_user_courses(user_id)
    
    return [
        {
            "id": c.id,
            "title": c.title,
            "description": c.description,
            "created_at": c.created_at
        }
        for c in courses
    ]
