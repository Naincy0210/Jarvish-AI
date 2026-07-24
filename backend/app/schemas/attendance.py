"""Attendance request/response schemas."""

import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class AttendanceCheckInRequest(BaseModel):
    source: str = Field(default="manual", pattern="^(manual|face_recognition|system)$")
    notes: Optional[str] = Field(None, max_length=500)
    location: Optional[str] = Field(None, max_length=255)
    status: str = Field(default="present", pattern="^(present|absent|late|excused)$")


class AttendanceCheckOutRequest(BaseModel):
    notes: Optional[str] = Field(None, max_length=500)


class AttendanceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    attendance_date: date
    check_in_time: datetime
    check_out_time: Optional[datetime] = None
    status: str
    source: str
    notes: Optional[str] = None
    location: Optional[str] = None
    created_at: datetime


class AttendanceListResponse(BaseModel):
    total: int
    items: list[AttendanceItem]


class AttendanceSummaryResponse(BaseModel):
    present_days: int
    total_records: int
    checked_in_today: bool
    today_status: Optional[str] = None
    today_check_in: Optional[datetime] = None
    today_check_out: Optional[datetime] = None
