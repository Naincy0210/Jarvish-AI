"""Attendance check-in / check-out / history routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.attendance import Attendance
from app.models.user import User
from app.schemas.attendance import (
    AttendanceCheckInRequest,
    AttendanceCheckOutRequest,
    AttendanceItem,
    AttendanceListResponse,
    AttendanceSummaryResponse,
)
from app.services.attendance_service import AttendanceService

router = APIRouter(prefix="/attendance", tags=["Attendance"])


def _to_item(row: Attendance) -> AttendanceItem:
    return AttendanceItem(
        id=row.id,
        attendance_date=row.attendance_date,
        check_in_time=row.check_in_time,
        check_out_time=row.check_out_time,
        status=row.status.value,
        source=row.source.value,
        notes=row.notes,
        location=row.location,
        created_at=row.created_at,
    )


@router.post(
    "/check-in",
    response_model=AttendanceItem,
    status_code=status.HTTP_201_CREATED,
    summary="Check in for today",
)
def check_in(
    payload: AttendanceCheckInRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> AttendanceItem:
    record = AttendanceService.check_in(db, current_user, payload)
    return _to_item(record)


@router.post(
    "/check-out",
    response_model=AttendanceItem,
    summary="Check out for today",
)
def check_out(
    payload: AttendanceCheckOutRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> AttendanceItem:
    record = AttendanceService.check_out(db, current_user, notes=payload.notes)
    return _to_item(record)


@router.get(
    "",
    response_model=AttendanceListResponse,
    summary="List attendance records for the current user",
)
def list_attendance(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 30,
) -> AttendanceListResponse:
    return AttendanceService.list_records(
        db, current_user, page=page, page_size=page_size
    )


@router.get(
    "/summary",
    response_model=AttendanceSummaryResponse,
    summary="Attendance summary for dashboard",
)
def attendance_summary(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> AttendanceSummaryResponse:
    return AttendanceService.summary(db, current_user)
