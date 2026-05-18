from typing import Any


def extract_text_from_blocks(content: Any) -> str:
    if not isinstance(content, list):
        return ""
    parts: list[str] = []
    for block in content:
        if not isinstance(block, dict):
            continue
        inner = block.get("content")
        if isinstance(inner, list):
            for item in inner:
                if isinstance(item, dict) and isinstance(item.get("text"), str):
                    parts.append(item["text"])
        children = block.get("children")
        if isinstance(children, list):
            parts.append(extract_text_from_blocks(children))
    return " ".join(parts)


def estimate_reading_time(content: Any, extra_text: str = "") -> int:
    text = extract_text_from_blocks(content) + " " + extra_text
    words = [w for w in text.split() if w.strip()]
    return max(1, round(len(words) / 200))
