from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.user import user_to_out
from app.models import Comment, CommentLike, User
from app.schemas import CommentOut


async def get_comment_likes_count(session: AsyncSession, comment_id: str) -> int:
    q = select(func.count()).select_from(CommentLike).where(CommentLike.comment_id == comment_id)
    return (await session.execute(q)).scalar_one()


async def is_comment_liked(session: AsyncSession, user_id: str, comment_id: str) -> bool:
    q = select(CommentLike).where(CommentLike.user_id == user_id, CommentLike.comment_id == comment_id)
    return (await session.execute(q)).scalar_one_or_none() is not None


async def comment_to_out(
    session: AsyncSession,
    comment: Comment,
    viewer: Optional[User],
    replies: Optional[list[Comment]] = None,
) -> CommentOut:
    likes = await get_comment_likes_count(session, comment.id)
    is_liked = False
    if viewer is not None:
        is_liked = await is_comment_liked(session, viewer.id, comment.id)
    author_out = await user_to_out(session, comment.author)
    replies_out = None
    if replies is not None:
        replies_out = [await comment_to_out(session, r, viewer, None) for r in replies]
    return CommentOut(
        id=comment.id,
        post_id=comment.post_id,
        author=author_out,
        content=comment.content,
        created_at=comment.created_at,
        likes=likes,
        is_liked=is_liked,
        replies=replies_out,
    )
