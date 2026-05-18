from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.notification import notification_to_out
from app.database import get_session
from app.deps import get_current_user
from app.models import Notification, User
from app.schemas import NotificationOut, Paginated

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=Paginated[NotificationOut])
async def list_notifications(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100, alias="perPage"),
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    base = select(Notification).where(Notification.user_id == current.id)
    total_q = select(func.count()).select_from(base.subquery())
    total = (await session.execute(total_q)).scalar_one()
    offset = (page - 1) * per_page
    stmt = base.order_by(Notification.created_at.desc()).offset(offset).limit(per_page)
    rows = (await session.execute(stmt)).scalars().unique().all()
    items = [await notification_to_out(session, n) for n in rows]
    pages = (total + per_page - 1) // per_page if per_page else 1
    return Paginated[NotificationOut](items=items, total=total, page=page, per_page=per_page, pages=pages)


@router.post("/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_read(
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    await session.execute(
        update(Notification).where(Notification.user_id == current.id).values(is_read=True)
    )
    await session.commit()
    return None


@router.post("/{notification_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_read(
    notification_id: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    notif = (
        await session.execute(select(Notification).where(Notification.id == notification_id))
    ).scalar_one_or_none()
    if not notif or notif.user_id != current.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Уведомление не найдено")
    notif.is_read = True
    await session.commit()
    return None
