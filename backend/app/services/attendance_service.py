"""Attendance business logic — check-in, check-out, history, summary."""

from datetime import date, datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.models.attendance import Attendance, AttendanceSource, AttendanceStatus
from app.models.user import User
from app.schemas.attendance import (
    AttendanceCheckInRequest,
    AttendanceItem,
    AttendanceListResponse,
    AttendanceSummaryResponse,
)


class AttendanceService:
    @staticmethod
    def check_in(
        db: Session,
        user: User,
        payload: AttendanceCheckInRequest,
    ) -> Attendance:
        today = date.today()
        existing = (
            db.query(Attendance)
            .filter(
                Attendance.user_id == user.id,
                Attendance.attendance_date == today,
            )
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already checked in for today",
            )

        try:
            source = AttendanceSource(payload.source)
            att_status = AttendanceStatus(payload.status)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid attendance source or status",
            ) from exc

        record = Attendance(
            user_id=user.id,
            attendance_date=today,
            check_in_time=datetime.now(timezone.utc),
            status=att_status,
            source=source,
            notes=payload.notes,
            location=payload.location,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    @staticmethod
    def check_out(db: Session, user: User, notes: Optional[str] = None) -> Attendance:
        today = date.today()
        record = (
            db.query(Attendance)
            .filter(
                Attendance.user_id == user.id,
                Attendance.attendance_date == today,
            )
            .first()
        )
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No check-in found for today",
            )
        if record.check_out_time is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already checked out for today",
            )

        record.check_out_time = datetime.now(timezone.utc)
        if notes:
            record.notes = f"{record.notes}\n{notes}".strip() if record.notes else notes
        db.commit()
        db.refresh(record)
        return record

    @staticmethod
    def list_records(
        db: Session,
        user: User,
        page: int = 1,
        page_size: int = 30,
    ) -> AttendanceListResponse:
        page = max(page, 1)
        page_size = min(max(page_size, 1), 100)

        query = db.query(Attendance).filter(Attendance.user_id == user.id)
        total = query.with_entities(func.count(Attendance.id)).scalar() or 0
        rows = (
            query.order_by(desc(Attendance.attendance_date))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        items = [
            AttendanceItem(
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
            for row in rows
        ]
        return AttendanceListResponse(total=total, items=items)

    @staticmethod
    def summary(db: Session, user: User) -> AttendanceSummaryResponse:
        today = date.today()
        total = (
            db.query(func.count(Attendance.id))
            .filter(Attendance.user_id == user.id)
            .scalar()
            or 0
        )
        present_days = (
            db.query(func.count(Attendance.id))
            .filter(
                Attendance.user_id == user.id,
                Attendance.status == AttendanceStatus.PRESENT,
            )
            .scalar()
            or 0
        )
        today_row = (
            db.query(Attendance)
            .filter(
                Attendance.user_id == user.id,
                Attendance.attendance_date == today,
            )
            .first()
        )

        return AttendanceSummaryResponse(
            present_days=present_days,
            total_records=total,
            checked_in_today=today_row is not None,
            today_status=today_row.status.value if today_row else None,
            today_check_in=today_row.check_in_time if today_row else None,
            today_check_out=today_row.check_out_time if today_row else None,
        )
