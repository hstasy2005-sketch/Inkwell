from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Tag, post_tags
from app.schemas import TagOut


async def get_tag_posts_count(session: AsyncSession, tag_id: str) -> int:
    q = select(func.count()).select_from(post_tags).where(post_tags.c.tag_id == tag_id)
    return (await session.execute(q)).scalar_one()


async def tag_to_out(session: AsyncSession, tag: Tag) -> TagOut:
    count = await get_tag_posts_count(session, tag.id)
    return TagOut(id=tag.id, name=tag.name, slug=tag.slug, posts_count=count, color=tag.color)
