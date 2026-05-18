from datetime import datetime
from typing import List, Optional

from pydantic import Field

from app.schemas.base import CamelModel
from app.schemas.user import UserOut


class CommentOut(CamelModel):
    id: str
    post_id: str
    author: UserOut
    content: str
    created_at: datetime
    likes: int = 0
    is_liked: bool = False
    replies: Optional[List["CommentOut"]] = None


class CommentCreate(CamelModel):
    content: str = Field(..., min_length=1, max_length=5000)
    parent_id: Optional[str] = None


CommentOut.model_rebuild()
