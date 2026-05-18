from pydantic import Field

from app.schemas.base import CamelModel


class TagOut(CamelModel):
    id: str
    name: str
    slug: str
    posts_count: int = Field(default=0)
    color: str
