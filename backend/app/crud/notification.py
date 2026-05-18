from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.user import user_to_out
from app.models import Notification
from app.schemas import NotificationOut


async def create_notification(
    session: AsyncSession,
    user_id: str,
    actor_id: str,
    type_: str,
    post_id: Optional[str] = None,
) -> Notification:
    if user_id == actor_id:
        return None
    notif = Notification(user_id=user_id, actor_id=actor_id, type=type_, post_id=post_id)
    session.add(notif)
    await session.flush()
    return notif


async def notification_to_out(session: AsyncSession, notif: Notification) -> NotificationOut:
    actor_out = await user_to_out(session, notif.actor)
    return NotificationOut(
        id=notif.id,
        type=notif.type,
        actor=actor_out,
        post_title=notif.post.title if notif.post else None,
        post_slug=notif.post.slug if notif.post else None,
        created_at=notif.created_at,
        is_read=notif.is_read,
    )
