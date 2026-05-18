from pydantic import EmailStr, Field

from app.schemas.base import CamelModel
from app.schemas.user import UserOut


class RegisterRequest(CamelModel):
    username: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=200)
    display_name: str = Field(..., min_length=1, max_length=100)


class LoginRequest(CamelModel):
    identifier: str = Field(..., description="Email или имя пользователя", min_length=1)
    password: str = Field(..., min_length=1)


class AuthResponse(CamelModel):
    access_token: str
    refresh_token: str
    user: UserOut


class RefreshRequest(CamelModel):
    refresh_token: str


class RefreshResponse(CamelModel):
    access_token: str
    refresh_token: str
