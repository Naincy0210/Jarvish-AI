"""Attendance service — check-in via face recognition or manual."""

from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from app.models.attendance import Attendance, AttendanceSource, AttendanceStatus
from app.models.user import User


class AttendanceService:
    @staticmethod
    def check_in_today(
        db: Session,
        user: User,
        *,
        source: AttendanceSource = AttendanceSource.FACE_RECOGNITION,
        notes: str | None = None,
    ) -> dict:
        """
        Mark the user present for today.
        Idempotent: if already checked in, returns the existing row.
        """
        today = date.today()
        existing = (
            db.query(Attendance)
            .filter(Attendance.user_id == user.id, Attendance.attendance_date == today)
            .first()
        )
        if existing:
            return {
                "id": str(existing.id),
                "attendance_date": existing.attendance_date.isoformat(),
                "status": existing.status.value,
                "source": existing.source.value,
                "check_in_time": existing.check_in_time.isoformat(),
                "created": False,
                "message": "Already checked in today",
            }

        record = Attendance(
            user_id=user.id,
            attendance_date=today,
            check_in_time=datetime.now(timezone.utc),
            status=AttendanceStatus.PRESENT,
            source=source,
            notes=notes,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        return {
            "id": str(record.id),
            "attendance_date": record.attendance_date.isoformat(),
            "status": record.status.value,
            "source": record.source.value,
            "check_in_time": record.check_in_time.isoformat(),
            "created": True,
            "message": "Attendance check-in recorded",
        }

    @staticmethod
    def recent_for_user(db: Session, user: User, limit: int = 14) -> list[dict]:
        rows = (
            db.query(Attendance)
            .filter(Attendance.user_id == user.id)
            .order_by(Attendance.attendance_date.desc())
            .limit(limit)
            .all()
        )
        return [
            {
                "id": str(r.id),
                "attendance_date": r.attendance_date.isoformat(),
                "status": r.status.value,
                "source": r.source.value,
                "check_in_time": r.check_in_time.isoformat() if r.check_in_time else None,
                "check_out_time": r.check_out_time.isoformat() if r.check_out_time else None,
            }
            for r in rows
        ]
