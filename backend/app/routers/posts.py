from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.notification import create_notification
from app.crud.post import get_post_by_slug, post_to_out
from app.database import get_session
from app.deps import get_current_user, get_current_user_optional
from app.models import Bookmark, Comment, Post, PostLike, Tag, User, post_tags
from app.schemas import Paginated, PostCreate, PostListItem, PostOut, PostUpdate
from app.utils.reading_time import estimate_reading_time
from app.utils.slug import generate_unique_slug

router = APIRouter(prefix="/posts", tags=["posts"])


async def _paginate_posts(
    session: AsyncSession,
    base_query,
    viewer: Optional[User],
    page: int,
    per_page: int,
) -> Paginated:
    total_q = select(func.count()).select_from(base_query.subquery())
    total = (await session.execute(total_q)).scalar_one()
    offset = (page - 1) * per_page
    result = await session.execute(base_query.offset(offset).limit(per_page))
    posts = result.scalars().unique().all()
    items = [await post_to_out(session, p, viewer) for p in posts]
    pages = (total + per_page - 1) // per_page if per_page else 1
    return Paginated[PostListItem](
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.get("", response_model=Paginated[PostListItem])
async def list_posts(
    feed: str = Query(default="latest"),
    tag: Optional[str] = Query(default=None),
    author: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100, alias="perPage"),
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    stmt = select(Post)
    if tag:
        stmt = stmt.join(post_tags, post_tags.c.post_id == Post.id).join(
            Tag, Tag.id == post_tags.c.tag_id
        ).where(Tag.slug == tag)
    if author:
        stmt = stmt.join(User, User.id == Post.author_id).where(User.username == author)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(Post.title).like(like), func.lower(Post.excerpt).like(like)))

    if feed == "bookmarks":
        if not viewer:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Требуется авторизация")
        stmt = stmt.join(Bookmark, Bookmark.post_id == Post.id).where(Bookmark.user_id == viewer.id)
        stmt = stmt.order_by(Bookmark.created_at.desc())
    elif feed == "trending":
        thirty_days = datetime.now(timezone.utc) - timedelta(days=30)
        likes_sub = (
            select(PostLike.post_id, func.count().label("c"))
            .where(PostLike.created_at >= thirty_days)
            .group_by(PostLike.post_id)
            .subquery()
        )
        stmt = stmt.outerjoin(likes_sub, likes_sub.c.post_id == Post.id).order_by(
            func.coalesce(likes_sub.c.c, 0).desc(), Post.created_at.desc()
        )
    else:
        stmt = stmt.order_by(Post.created_at.desc())

    return await _paginate_posts(session, stmt, viewer, page, per_page)


@router.get("/featured", response_model=Optional[PostOut])
async def featured_post(
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    stmt = select(Post).order_by(Post.views.desc()).limit(1)
    post = (await session.execute(stmt)).scalar_one_or_none()
    if not post:
        return None
    return await post_to_out(session, post, viewer)


@router.get("/{slug}", response_model=PostOut)
async def get_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    if not viewer or viewer.id != post.author_id:
        post.views = (post.views or 0) + 1
        await session.commit()
        await session.refresh(post)
    return await post_to_out(session, post, viewer)


@router.get("/{slug}/related", response_model=List[PostOut])
async def related(
    slug: str,
    session: AsyncSession = Depends(get_session),
    viewer: Optional[User] = Depends(get_current_user_optional),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    tag_ids = [t.id for t in post.tags]
    if not tag_ids:
        return []
    stmt = (
        select(Post)
        .join(post_tags, post_tags.c.post_id == Post.id)
        .where(post_tags.c.tag_id.in_(tag_ids), Post.id != post.id)
        .group_by(Post.id)
        .order_by(func.count().desc(), Post.created_at.desc())
        .limit(3)
    )
    rows = (await session.execute(stmt)).scalars().unique().all()
    return [await post_to_out(session, p, viewer) for p in rows]


async def _load_tags(session: AsyncSession, tag_ids: list[str]) -> list[Tag]:
    if not tag_ids:
        return []
    result = await session.execute(select(Tag).where(Tag.id.in_(tag_ids)))
    return list(result.scalars().all())


@router.post("", response_model=PostOut, status_code=status.HTTP_201_CREATED)
async def create_post(
    payload: PostCreate,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    slug = await generate_unique_slug(session, payload.title)
    rt = estimate_reading_time(payload.content, payload.title + " " + payload.excerpt)
    tag_objs = await _load_tags(session, payload.tag_ids)
    post = Post(
        slug=slug,
        title=payload.title,
        excerpt=payload.excerpt,
        content=payload.content,
        cover_image=payload.cover_image or "",
        author_id=current.id,
        reading_time=rt,
    )
    # Assign tags BEFORE adding to session — transient objects don't trigger lazy-load.
    post.tags = tag_objs
    session.add(post)
    await session.commit()
    await session.refresh(post, attribute_names=["tags", "author"])
    return await post_to_out(session, post, current)


@router.patch("/{slug}", response_model=PostOut)
async def update_post(
    slug: str,
    payload: PostUpdate,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    if post.author_id != current.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Только автор может редактировать")
    if payload.title is not None and payload.title != post.title:
        post.title = payload.title
        post.slug = await generate_unique_slug(session, payload.title, exclude_id=post.id)
    if payload.excerpt is not None:
        post.excerpt = payload.excerpt
    if payload.content is not None:
        post.content = payload.content
    if payload.cover_image is not None:
        post.cover_image = payload.cover_image
    post.reading_time = estimate_reading_time(post.content, post.title + " " + post.excerpt)
    if payload.tag_ids is not None:
        # Make sure tags collection is loaded before reassignment to avoid
        # implicit lazy-load in async context.
        await session.refresh(post, attribute_names=["tags"])
        post.tags = await _load_tags(session, payload.tag_ids)
    await session.commit()
    await session.refresh(post, attribute_names=["tags", "author"])
    return await post_to_out(session, post, current)


@router.delete("/{slug}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    if post.author_id != current.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Только автор может удалить")
    await session.delete(post)
    await session.commit()
    return None


@router.post("/{slug}/like", status_code=status.HTTP_204_NO_CONTENT)
async def like_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    exists_q = select(PostLike).where(PostLike.user_id == current.id, PostLike.post_id == post.id)
    if not (await session.execute(exists_q)).scalar_one_or_none():
        session.add(PostLike(user_id=current.id, post_id=post.id))
        await create_notification(session, post.author_id, current.id, "like", post.id)
        await session.commit()
    return None


@router.delete("/{slug}/like", status_code=status.HTTP_204_NO_CONTENT)
async def unlike_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    await session.execute(
        delete(PostLike).where(PostLike.user_id == current.id, PostLike.post_id == post.id)
    )
    await session.commit()
    return None


@router.post("/{slug}/bookmark", status_code=status.HTTP_204_NO_CONTENT)
async def bookmark_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    exists_q = select(Bookmark).where(Bookmark.user_id == current.id, Bookmark.post_id == post.id)
    if not (await session.execute(exists_q)).scalar_one_or_none():
        session.add(Bookmark(user_id=current.id, post_id=post.id))
        await session.commit()
    return None


@router.delete("/{slug}/bookmark", status_code=status.HTTP_204_NO_CONTENT)
async def unbookmark_post(
    slug: str,
    session: AsyncSession = Depends(get_session),
    current: User = Depends(get_current_user),
):
    post = await get_post_by_slug(session, slug)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Статья не найдена")
    await session.execute(
        delete(Bookmark).where(Bookmark.user_id == current.id, Bookmark.post_id == post.id)
    )
    await session.commit()
    return None
