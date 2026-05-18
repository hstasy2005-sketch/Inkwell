from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.tag import tag_to_out
from app.crud.user import user_to_out
from app.models import Bookmark, Comment, Post, PostLike, User
from app.schemas import PostOut


async def get_post_likes_count(session: AsyncSession, post_id: str) -> int:
    q = select(func.count()).select_from(PostLike).where(PostLike.post_id == post_id)
    return (await session.execute(q)).scalar_one()


async def get_post_comments_count(session: AsyncSession, post_id: str) -> int:
    q = select(func.count()).select_from(Comment).where(Comment.post_id == post_id)
    return (await session.execute(q)).scalar_one()


async def is_post_liked(session: AsyncSession, user_id: str, post_id: str) -> bool:
    q = select(PostLike).where(PostLike.user_id == user_id, PostLike.post_id == post_id)
    return (await session.execute(q)).scalar_one_or_none() is not None


async def is_post_bookmarked(session: AsyncSession, user_id: str, post_id: str) -> bool:
    q = select(Bookmark).where(Bookmark.user_id == user_id, Bookmark.post_id == post_id)
    return (await session.execute(q)).scalar_one_or_none() is not None


async def post_to_out(session: AsyncSession, post: Post, viewer: Optional[User]) -> PostOut:
    likes = await get_post_likes_count(session, post.id)
    comments_count = await get_post_comments_count(session, post.id)
    is_liked = False
    is_bookmarked = False
    if viewer is not None:
        is_liked = await is_post_liked(session, viewer.id, post.id)
        is_bookmarked = await is_post_bookmarked(session, viewer.id, post.id)
    author_out = await user_to_out(session, post.author)
    tags_out = [await tag_to_out(session, t) for t in post.tags]
    return PostOut(
        id=post.id,
        slug=post.slug,
        title=post.title,
        excerpt=post.excerpt,
        content=post.content,
        cover_image=post.cover_image or "",
        author=author_out,
        tags=tags_out,
        created_at=post.created_at,
        updated_at=post.updated_at,
        reading_time=post.reading_time,
        likes=likes,
        is_liked=is_liked,
        comments_count=comments_count,
        views=post.views,
        is_bookmarked=is_bookmarked,
    )


async def get_post_by_slug(session: AsyncSession, slug: str) -> Optional[Post]:
    result = await session.execute(select(Post).where(Post.slug == slug))
    return result.scalar_one_or_none()
