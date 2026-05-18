from datetime import datetime
from typing import Optional

from app.schemas.base import CamelModel
from app.schemas.user import UserOut


class NotificationOut(CamelModel):
    id: str
    type: str
    actor: UserOut
    post_title: Optional[str] = None
    post_slug: Optional[str] = None
    created_at: datetime
    is_read: bool
