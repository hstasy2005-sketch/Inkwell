from datetime import datetime

from pydantic import Field

from app.schemas.base import CamelModel


class UserOut(CamelModel):
    id: str = Field(..., description="Идентификатор пользователя")
    username: str = Field(..., description="Уникальное имя пользователя")
    display_name: str = Field(..., description="Отображаемое имя")
    bio: str = Field(default="", description="Биография")
    avatar: str = Field(default="", description="URL аватара")
    followers_count: int = Field(default=0, description="Подписчиков")
    following_count: int = Field(default=0, description="Подписок")
    posts_count: int = Field(default=0, description="Опубликованных статей")
    joined_at: datetime = Field(..., description="Дата регистрации")
    is_following: bool | None = Field(default=None, description="Подписан ли текущий пользователь на этого автора")


class UserUpdate(CamelModel):
    display_name: str | None = Field(default=None, max_length=100)
    bio: str | None = Field(default=None, max_length=1000)
    avatar: str | None = Field(default=None, max_length=500)
