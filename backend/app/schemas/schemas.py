from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Any

class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    is_admin: bool
    class Config:
        from_attributes = True

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class ReportOut(BaseModel):
    id: int
    filename: str
    content_type: str
    report_type: str
    status: str
    created_at: datetime
    class Config:
        from_attributes = True

class AnalysisOut(BaseModel):
    report_id: int
    status: str
    analysis: dict[str, Any] | None
