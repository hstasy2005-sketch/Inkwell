from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.post import post_to_out
from app.crud.tag import tag_to_out
from app.crud.user import user_to_out
from app.database import get_session
from app.deps import get_current_user_optional
from app.models import Post, Tag, User
from app.schemas import PostListItem, TagOut, UserOut
from app.schemas.base import CamelModel

router = APIRouter(tags=["explore"])


class ExploreResponse(CamelModel):
    posts: List[PostListItem]
    tags: List[TagOut]
    users: List[UserOut]


@router.get("/explore", response_model=ExploreResponse)
async def explore(
    q: str = Query(default=""),
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    posts_stmt = select(Post).order_by(Post.created_at.desc()).limit(40)
    tags: list[TagOut] = []
    users: list[UserOut] = []
    if q:
        like = f"%{q.lower()}%"
        posts_stmt = (
            select(Post)
            .where(or_(func.lower(Post.title).like(like), func.lower(Post.excerpt).like(like)))
            .order_by(Post.created_at.desc())
            .limit(40)
        )
        tag_rows = (
            await session.execute(
                select(Tag).where(or_(func.lower(Tag.name).like(like), func.lower(Tag.slug).like(like)))
            )
        ).scalars().all()
        for t in tag_rows:
            tags.append(await tag_to_out(session, t))
        user_rows = (
            await session.execute(
                select(User).where(
                    or_(
                        func.lower(User.display_name).like(like),
                        func.lower(User.username).like(like),
                    )
                )
            )
        ).scalars().all()
        for u in user_rows:
            users.append(await user_to_out(session, u))

    rows = (await session.execute(posts_stmt)).scalars().unique().all()
    posts_out = [await post_to_out(session, p, viewer) for p in rows]
    return ExploreResponse(posts=posts_out, tags=tags, users=users)


@router.get("/health")
async def health():
    return {"status": "ok"}
