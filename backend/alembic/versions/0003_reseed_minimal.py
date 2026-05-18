"""reseed with minimal demo data (3 users, 4 posts, default images)"""
import json
from datetime import datetime, timedelta, timezone
from typing import Sequence, Union

from alembic import op
from passlib.context import CryptContext


revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _days_ago(days: int) -> datetime:
    return _now() - timedelta(days=days)


def _sample_content():
    return [
        {
            "id": "1",
            "type": "paragraph",
            "props": {"textColor": "default", "backgroundColor": "default", "textAlignment": "left"},
            "content": [{"type": "text", "text": "Современная веб-разработка — это постоянное движение вперёд. Каждый год появляются новые инструменты, подходы и паттерны, которые меняют то, как мы строим приложения.", "styles": {}}],
            "children": [],
        },
        {
            "id": "2",
            "type": "heading",
            "props": {"textColor": "default", "backgroundColor": "default", "textAlignment": "left", "level": 2},
            "content": [{"type": "text", "text": "Главные идеи", "styles": {}}],
            "children": [],
        },
        {
            "id": "3",
            "type": "paragraph",
            "props": {"textColor": "default", "backgroundColor": "default", "textAlignment": "left"},
            "content": [{"type": "text", "text": "Компонентный подход стал стандартом отрасли. Сервер-сайд возможности, новые хуки и улучшенные паттерны делают работу разработчика приятнее с каждым годом.", "styles": {}}],
            "children": [],
        },
    ]


def upgrade() -> None:
    bind = op.get_bind()

    # Wipe everything except alembic_version
    for table in (
        "notifications",
        "follows",
        "bookmarks",
        "comment_likes",
        "post_likes",
        "comments",
        "post_tags",
        "posts",
        "tags",
        "users",
    ):
        bind.exec_driver_sql(f"DELETE FROM {table}")

    pwd = _pwd_context.hash("password123")
    now = _now()

    users = [
        ("u1", "alex_writer", "alex@inkwell.dev", "Alex Petrov", "Software engineer & tech writer.", "", _days_ago(700)),
        ("u2", "maria_codes", "maria@inkwell.dev", "Maria Sokolova", "Full-stack developer. React & Node.js enthusiast.", "", _days_ago(900)),
        ("u3", "dmitri_design", "dmitri@inkwell.dev", "Dmitri Volkov", "UI/UX Designer. Creating beautiful digital experiences.", "", _days_ago(1100)),
    ]
    for uid, username, email, display, bio, avatar, joined in users:
        bind.exec_driver_sql(
            "INSERT INTO users (id, username, email, password_hash, display_name, bio, avatar, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (uid, username, email, pwd, display, bio, avatar, joined.isoformat()),
        )

    tags = [
        ("t1", "JavaScript", "javascript", "#f7df1e"),
        ("t2", "React", "react", "#61dafb"),
        ("t3", "TypeScript", "typescript", "#3178c6"),
        ("t4", "Python", "python", "#3776ab"),
        ("t5", "Дизайн", "design", "#ff6b6b"),
        ("t6", "Карьера", "career", "#51cf66"),
    ]
    for tid, name, slug, color in tags:
        bind.exec_driver_sql(
            "INSERT INTO tags (id, name, slug, color) VALUES (?, ?, ?, ?)",
            (tid, name, slug, color),
        )

    content_json = json.dumps(_sample_content(), ensure_ascii=False)

    posts = [
        ("p1", "react-2025-guide", "React в 2025 году: полное руководство по современной разработке", "Разбираемся с Server Components, Suspense, новыми хуками и лучшими практиками, которые должен знать каждый React-разработчик.", "", "u2", 12, 5230, _days_ago(8)),
        ("p2", "ui-ux-principles-2025", "10 принципов UX-дизайна, которые изменят ваш продукт", "Глубокое погружение в психологию пользователей: как микровзаимодействия, цвет и типографика влияют на конверсию и удержание.", "", "u3", 8, 3870, _days_ago(10)),
        ("p3", "python-async-mastery", "Мастерство async/await в Python: от основ до продвинутых паттернов", "Понятный разбор asyncio, aiohttp, TaskGroup и других инструментов асинхронного программирования. С живыми примерами и бенчмарками.", "", "u1", 20, 7890, _days_ago(13)),
        ("p4", "typescript-advanced-patterns", "TypeScript: продвинутые паттерны для написания чистого кода", "Utility types, conditional types, template literal types и другие мощные возможности TypeScript, которые редко используются на практике.", "", "u2", 18, 6780, _days_ago(17)),
    ]
    for pid, slug, title, excerpt, cover, author_id, reading_time, views, created in posts:
        bind.exec_driver_sql(
            "INSERT INTO posts (id, slug, title, excerpt, content, cover_image, author_id, reading_time, views, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (pid, slug, title, excerpt, content_json, cover, author_id, reading_time, views, created.isoformat(), created.isoformat()),
        )

    post_tag_links = [
        ("p1", "t2"), ("p1", "t1"), ("p1", "t3"),
        ("p2", "t5"),
        ("p3", "t4"),
        ("p4", "t3"), ("p4", "t1"),
    ]
    for pid, tid in post_tag_links:
        bind.exec_driver_sql("INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)", (pid, tid))

    comments = [
        ("c1", "p1", "u1", None, "Отличная статья! Server Components действительно меняют игру.", _days_ago(7)),
        ("c1r1", "p1", "u3", "c1", "Согласен! Особенно когда переходишь с CSR-приложения — разница ощутимая.", _days_ago(6)),
        ("c2", "p3", "u2", None, "Async-паттерны в Python всё ещё недооценены. Спасибо за хороший разбор!", _days_ago(11)),
    ]
    for cid, pid, aid, parent, text, created in comments:
        bind.exec_driver_sql(
            "INSERT INTO comments (id, post_id, author_id, parent_id, content, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (cid, pid, aid, parent, text, created.isoformat()),
        )

    post_likes = [
        ("u1", "p1"), ("u3", "p1"),
        ("u2", "p3"), ("u3", "p3"),
        ("u1", "p2"),
        ("u3", "p4"),
    ]
    for uid, pid in post_likes:
        bind.exec_driver_sql(
            "INSERT INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)",
            (uid, pid, now.isoformat()),
        )

    comment_likes = [
        ("u1", "c1"),
    ]
    for uid, cid in comment_likes:
        bind.exec_driver_sql(
            "INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)",
            (uid, cid),
        )

    bookmarks = [
        ("u1", "p2"),
    ]
    for uid, pid in bookmarks:
        bind.exec_driver_sql(
            "INSERT INTO bookmarks (user_id, post_id, created_at) VALUES (?, ?, ?)",
            (uid, pid, now.isoformat()),
        )

    follows = [
        ("u1", "u2"),
        ("u2", "u1"),
        ("u3", "u1"),
    ]
    for follower, following in follows:
        bind.exec_driver_sql(
            "INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)",
            (follower, following, now.isoformat()),
        )

    notifications = [
        ("n1", "u1", "u2", "like", "p3", 0, _days_ago(3)),
        ("n2", "u1", "u3", "follow", None, 1, _days_ago(5)),
    ]
    for nid, uid, actor, ntype, pid, read, created in notifications:
        bind.exec_driver_sql(
            "INSERT INTO notifications (id, user_id, actor_id, type, post_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (nid, uid, actor, ntype, pid, read, created.isoformat()),
        )


def downgrade() -> None:
    # No-op: not restoring previous demo data.
    pass
