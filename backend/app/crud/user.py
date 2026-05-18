from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Follow, Post, User
from app.schemas import UserOut


async def get_user_counts(session: AsyncSession, user_id: str) -> tuple[int, int, int]:
    followers_q = select(func.count()).select_from(Follow).where(Follow.following_id == user_id)
    following_q = select(func.count()).select_from(Follow).where(Follow.follower_id == user_id)
    posts_q = select(func.count()).select_from(Post).where(Post.author_id == user_id)
    followers = (await session.execute(followers_q)).scalar_one()
    following = (await session.execute(following_q)).scalar_one()
    posts = (await session.execute(posts_q)).scalar_one()
    return followers, following, posts


async def user_to_out(session: AsyncSession, user: User, viewer: Optional[User] = None) -> UserOut:
    followers, following, posts = await get_user_counts(session, user.id)
    following_flag: Optional[bool] = None
    if viewer is not None and viewer.id != user.id:
        following_flag = await is_following(session, viewer.id, user.id)
    return UserOut(
        id=user.id,
        username=user.username,
        display_name=user.display_name,
        bio=user.bio or "",
        avatar=user.avatar or "",
        followers_count=followers,
        following_count=following,
        posts_count=posts,
        joined_at=user.joined_at,
        is_following=following_flag,
    )


async def get_user_by_username(session: AsyncSession, username: str) -> Optional[User]:
    result = await session.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()


async def get_user_by_email(session: AsyncSession, email: str) -> Optional[User]:
    result = await session.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def is_following(session: AsyncSession, follower_id: str, following_id: str) -> bool:
    result = await session.execute(
        select(Follow).where(Follow.follower_id == follower_id, Follow.following_id == following_id)
    )
    return result.scalar_one_or_none() is not None
