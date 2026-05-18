from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.post import post_to_out
from app.crud.tag import tag_to_out
from app.database import get_session
from app.deps import get_current_user_optional
from app.models import Post, PostLike, Tag, User, post_tags
from app.schemas import Paginated, PostListItem, TagOut

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("", response_model=List[TagOut])
async def list_tags(session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(Tag).order_by(Tag.name.asc()))
    tags = result.scalars().all()
    return [await tag_to_out(session, t) for t in tags]


@router.get("/{slug}", response_model=TagOut)
async def get_tag(slug: str, session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(Tag).where(Tag.slug == slug))
    tag = result.scalar_one_or_none()
    if not tag:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тег не найден")
    return await tag_to_out(session, tag)


@router.get("/{slug}/posts", response_model=Paginated[PostListItem])
async def tag_posts(
    slug: str,
    sort: str = Query(default="latest"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100, alias="perPage"),
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    tag_q = await session.execute(select(Tag).where(Tag.slug == slug))
    tag = tag_q.scalar_one_or_none()
    if not tag:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тег не найден")
    base = select(Post).join(post_tags, post_tags.c.post_id == Post.id).where(post_tags.c.tag_id == tag.id)
    if sort == "trending":
        likes_sub = (
            select(PostLike.post_id, func.count().label("c"))
            .group_by(PostLike.post_id)
            .subquery()
        )
        base = base.outerjoin(likes_sub, likes_sub.c.post_id == Post.id).order_by(
            func.coalesce(likes_sub.c.c, 0).desc(), Post.created_at.desc()
        )
    else:
        base = base.order_by(Post.created_at.desc())
    total_q = select(func.count()).select_from(base.subquery())
    total = (await session.execute(total_q)).scalar_one()
    offset = (page - 1) * per_page
    rows = (await session.execute(base.offset(offset).limit(per_page))).scalars().unique().all()
    items = [await post_to_out(session, p, viewer) for p in rows]
    pages = (total + per_page - 1) // per_page if per_page else 1
    return Paginated[PostListItem](items=items, total=total, page=page, per_page=per_page, pages=pages)
