from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.comment import comment_to_out
from app.crud.notification import create_notification
from app.crud.post import get_post_by_slug
from app.database import get_session
from app.deps import get_current_user, get_current_user_optional
from app.models import Comment, CommentLike, User
from app.schemas import CommentCreate, CommentOut

router = APIRouter(tags=["comments"])


@router.get("/posts/{slug}/comments", response_model=List[CommentOut])
async def list_comments(
    slug: str,
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    top_q = (
        select(Comment)
        .where(Comment.post_id == post.id, Comment.parent_id.is_(None))
        .order_by(Comment.created_at.desc())
    )
    top = (await session.execute(top_q)).scalars().unique().all()
    out: list[CommentOut] = []
    for c in top:
        replies_q = (
            select(Comment).where(Comment.parent_id == c.id).order_by(Comment.created_at.asc())
        )
        replies = (await session.execute(replies_q)).scalars().unique().all()
        out.append(await comment_to_out(session, c, viewer, list(replies)))
    return out


@router.post("/posts/{slug}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
async def add_comment(
    slug: str,
    payload: CommentCreate,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    parent: Optional[Comment] = None
    if payload.parent_id:
        parent = (
            await session.execute(select(Comment).where(Comment.id == payload.parent_id))
        ).scalar_one_or_none()
        if not parent or parent.post_id != post.id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Некорректный parent_id")
    comment = Comment(
        post_id=post.id,
        author_id=current.id,
        parent_id=parent.id if parent else None,
        content=payload.content,
    )
    session.add(comment)
    await session.flush()
    if parent:
        await create_notification(session, parent.author_id, current.id, "reply", post.id)
    else:
        await create_notification(session, post.author_id, current.id, "comment", post.id)
    await session.commit()
    await session.refresh(comment)
    return await comment_to_out(session, comment, current, None)


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    comment = (
        await session.execute(select(Comment).where(Comment.id == comment_id))
    ).scalar_one_or_none()
    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Комментарий не найден")
    if comment.author_id != current.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Только автор может удалить комментарий")
    await session.delete(comment)
    await session.commit()
    return None


@router.post("/comments/{comment_id}/like", status_code=status.HTTP_204_NO_CONTENT)
async def like_comment(
    comment_id: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    comment = (
        await session.execute(select(Comment).where(Comment.id == comment_id))
    ).scalar_one_or_none()
    if not comment:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Комментарий не найден")
    exists_q = select(CommentLike).where(
        CommentLike.user_id == current.id, CommentLike.comment_id == comment.id
    )
    if not (await session.execute(exists_q)).scalar_one_or_none():
        session.add(CommentLike(user_id=current.id, comment_id=comment.id))
        await session.commit()
    return None


@router.delete("/comments/{comment_id}/like", status_code=status.HTTP_204_NO_CONTENT)
async def unlike_comment(
    comment_id: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    await session.execute(
        delete(CommentLike).where(
            CommentLike.user_id == current.id, CommentLike.comment_id == comment_id
        )
    )
    await session.commit()
    return None
