from datetime import datetime
from typing import Any, Generic, List, TypeVar

from pydantic import Field

from app.schemas.base import CamelModel
from app.schemas.tag import TagOut
from app.schemas.user import UserOut

T = TypeVar("T")


class PostBase(CamelModel):
    id: str
    slug: str
    title: str
    excerpt: str
    content: Any
    cover_image: str = ""
    author: UserOut
    tags: List[TagOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
    reading_time: int
    likes: int = 0
    is_liked: bool = False
    comments_count: int = 0
    views: int = 0
    is_bookmarked: bool = False


class PostListItem(PostBase):
    pass


class PostOut(PostBase):
    pass


class PostCreate(CamelModel):
    title: str = Field(..., min_length=1, max_length=300)
    excerpt: str = Field(..., min_length=1, max_length=1000)
    content: Any
    cover_image: str = Field(default="", max_length=1000)
    tag_ids: List[str] = Field(default_factory=list)


class PostUpdate(CamelModel):
    title: str | None = Field(default=None, max_length=300)
    excerpt: str | None = Field(default=None, max_length=1000)
    content: Any | None = None
    cover_image: str | None = Field(default=None, max_length=1000)
    tag_ids: List[str] | None = None


class Paginated(CamelModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    per_page: int
    pages: int
