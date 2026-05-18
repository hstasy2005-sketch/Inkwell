from slugify import slugify
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Post


async def generate_unique_slug(session: AsyncSession, title: str, exclude_id: str | None = None) -> str:
    base = slugify(title) or "post"
    candidate = base
    suffix = 2
    while True:
        stmt = select(Post.id).where(Post.slug == candidate)
        if exclude_id:
            stmt = stmt.where(Post.id != exclude_id)
        result = await session.execute(stmt)
        if result.scalar() is None:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1
