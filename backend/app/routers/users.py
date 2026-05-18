from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.notification import create_notification
from app.crud.post import post_to_out
from app.crud.user import get_user_by_username, user_to_out
from app.database import get_session
from app.deps import get_current_user, get_current_user_optional
from app.models import Follow, Post, PostLike, User
from app.schemas import Paginated, PostListItem, UserOut, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.patch("/me", response_model=UserOut)
async def update_me(
    payload: UserUpdate,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    if payload.display_name is not None:
        current.display_name = payload.display_name
    if payload.bio is not None:
        current.bio = payload.bio
    if payload.avatar is not None:
        current.avatar = payload.avatar
    await session.commit()
    await session.refresh(current)
    return await user_to_out(session, current)


@router.get("/{username}", response_model=UserOut)
async def get_profile(
    username: str,
    session: AsyncSession = Depends(get_session),
    viewer=Depends(get_current_user_optional),
):
    user = await get_user_by_username(session, username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    return await user_to_out(session, user, viewer)


@router.post("/{username}/follow", status_code=status.HTTP_204_NO_CONTENT)
async def follow_user(
    username: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    user = await get_user_by_username(session, username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    if user.id == current.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Нельзя подписаться на себя")
    exists_q = select(Follow).where(
        Follow.follower_id == current.id, Follow.following_id == user.id
    )
    if not (await session.execute(exists_q)).scalar_one_or_none():
        session.add(Follow(follower_id=current.id, following_id=user.id))
        await create_notification(session, user.id, current.id, "follow", None)
        await session.commit()
    return None


@router.delete("/{username}/follow", status_code=status.HTTP_204_NO_CONTENT)
async def unfollow_user(
    username: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    user = await get_user_by_username(session, username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    await session.execute(
        delete(Follow).where(Follow.follower_id == current.id, Follow.following_id == user.id)
    )
    await session.commit()
    return None


@router.get("/{username}/posts", response_model=Paginated[PostListItem])
async def user_posts(
    username: str,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100, alias="perPage"),
    session: AsyncSession = Depends(get_session),
    viewer=Depends(get_current_user_optional),
):
    user = await get_user_by_username(session, username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    total_q = select(func.count()).select_from(Post).where(Post.author_id == user.id)
    total = (await session.execute(total_q)).scalar_one()
    offset = (page - 1) * per_page
    stmt = (
        select(Post)
        .where(Post.author_id == user.id)
        .order_by(Post.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )
    posts = (await session.execute(stmt)).scalars().unique().all()
    items = [await post_to_out(session, p, viewer) for p in posts]
    pages = (total + per_page - 1) // per_page if per_page else 1
    return Paginated[PostListItem](items=items, total=total, page=page, per_page=per_page, pages=pages)


@router.get("/{username}/liked", response_model=Paginated[PostListItem])
async def user_liked(
    username: str,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100, alias="perPage"),
    session: AsyncSession = Depends(get_session),
    viewer=Depends(get_current_user_optional),
):
    user = await get_user_by_username(session, username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    base = (
        select(Post)
        .join(PostLike, PostLike.post_id == Post.id)
        .where(PostLike.user_id == user.id)
    )
    total_q = select(func.count()).select_from(base.subquery())
    total = (await session.execute(total_q)).scalar_one()
    offset = (page - 1) * per_page
    stmt = base.order_by(PostLike.created_at.desc()).offset(offset).limit(per_page)
    posts = (await session.execute(stmt)).scalars().unique().all()
    items = [await post_to_out(session, p, viewer) for p in posts]
    pages = (total + per_page - 1) // per_page if per_page else 1
    return Paginated[PostListItem](items=items, total=total, page=page, per_page=per_page, pages=pages)
