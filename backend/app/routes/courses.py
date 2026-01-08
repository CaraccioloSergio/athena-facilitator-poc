from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional

from ..store import (
    create_course, get_course, list_courses, update_course,
    get_course_students, User
)
from .auth import get_current_user, require_role

router = APIRouter(tags=["courses"])


class CourseIn(BaseModel):
    title: str
    description: str = ""
    content: str = ""
    created_by: str = ""


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None


@router.get("/courses")
def api_list_courses(current_user: User = Depends(get_current_user)):
    """List courses - filtered by creator for profesores"""
    if current_user.role == "profesor":
        return list_courses(created_by=current_user.id)
    return list_courses()


@router.post("/courses", status_code=201)
def api_create_course(
    payload: CourseIn,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """Create a new course"""
    return create_course(
        title=payload.title,
        description=payload.description,
        content=payload.content,
        created_by=payload.created_by or current_user.id
    )


@router.get("/courses/{course_id}")
def api_get_course(
    course_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get course details"""
    course = get_course(course_id)
    if not course:
        raise HTTPException(404, "Course not found")
    return course


@router.put("/courses/{course_id}")
def api_update_course(
    course_id: str,
    payload: CourseUpdate,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """Update course"""
    course = update_course(
        course_id=course_id,
        title=payload.title,
        description=payload.description,
        content=payload.content
    )
    if not course:
        raise HTTPException(404, "Course not found")
    return course


@router.get("/courses/{course_id}/students")
def api_get_course_students(
    course_id: str,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """Get students enrolled in a course"""
    students = get_course_students(course_id)
    return students


class EnrollRequest(BaseModel):
    user_id: str


@router.post("/courses/{course_id}/enroll", status_code=201)
def api_enroll_student(
    course_id: str,
    payload: EnrollRequest,
    current_user: User = Depends(require_role(["admin", "profesor"]))
):
    """Enroll a student in a course"""
    from ..store import enroll_user, get_user
    
    # Verify course exists
    course = get_course(course_id)
    if not course:
        raise HTTPException(404, "Course not found")
    
    # Verify user exists and is alumno
    user = get_user(payload.user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.role != "alumno":
        raise HTTPException(400, "Only alumnos can be enrolled")
    
    enrollment = enroll_user(payload.user_id, course_id)
    return enrollment
