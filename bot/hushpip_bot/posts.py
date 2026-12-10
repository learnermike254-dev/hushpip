from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit

from .feeds import FeedItem
from .sentiment import sentiment
from .text import sentences, slugify, truncate

AUTHOR_ID = "newswire"
ID_PREFIX = "nw-"
SENTIMENTS = {"Bullish", "Bearish", "Neutral"}
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
FALLBACK_IMAGES = {
    "Crypto": "bitcoin-market.png",
    "Forex": "trading.jpg",
    "Pi Network": "hushpip-logo.png",
    "Monero Mining": "server.jpg",
    "Investing": "city.jpg",
    "Budgeting & Apps": "city.jpg",
}
DEFAULT_IMAGE = "trading.jpg"
IMAGE_ALIASES = {"bitcoin-market.png", "city.jpg", "server.jpg", "trading.jpg", "hushpip-logo.png"}


def post_id(link: str) -> str:
    return ID_PREFIX + hashlib.sha1(link.encode("utf-8")).hexdigest()[:12]


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def is_newswire(post: dict) -> bool:
    return post.get("author") == AUTHOR_ID and str(post.get("id", "")).startswith(ID_PREFIX)


def _md_escape(text: str) -> str:
    return re.sub(r"([\\`*_\[\]<>#|])", r"\\\1", text)


def _md_url(url: str) -> str:
    return url.replace(" ", "%20").replace("(", "%28").replace(")", "%29")


def _source_domain(url: str) -> str:
    host = urlsplit(url).netloc.lower()
    return host.removeprefix("www.") or url


def build_post(item: FeedItem, *, now: datetime, taken_slugs: set[str], image_url: str | None) -> dict:
    pid = post_id(item.link)
    published = min(item.published or now, now)
    summary_text = item.summary.strip()
    summary = truncate(summary_text, 280) if summary_text else item.title

    takeaways: list[str] = []
    for sentence in sentences(summary_text):
        sentence = truncate(sentence, 220)
        if sentence not in takeaways:
            takeaways.append(sentence)
        if len(takeaways) == 3:
            break
    for filler in (
        f"{item.source} reported this on {published:%b} {published.day}, {published.year}.",
        f"Filed under {item.category} on the HushPip Newswire.",
        "Read the linked source for full context before acting on this headline.",
    ):
        if len(takeaways) == 3:
            break
        takeaways.append(filler)

    slug = slugify(item.title)
    if slug in taken_slugs:
        slug = f"{slug}-{pid[-6:]}"

    body = _md_escape(truncate(summary_text, 900) if summary_text else item.title)
    content = (
        f"{body}\n\n"
        "## Source\n\n"
        f"This HushPip Newswire brief summarises reporting by **{_md_escape(item.source)}**. "
        f"Read the full story at [{_source_domain(item.link)}]({_md_url(item.link)}).\n\n"
        "> Automated headline digest for information only. It is not financial advice."
    )
    image = image_url if image_url and image_url.startswith("https://") else None
    return {
        "id": pid,
        "title": truncate(item.title, 160),
        "slug": slug,
        "category": item.category,
        "summary": summary,
        "content": content,
        "author": AUTHOR_ID,
        "publishDate": iso(published),
        "imageUrl": image or FALLBACK_IMAGES.get(item.category, DEFAULT_IMAGE),
        "keyTakeaways": takeaways,
        "sentiment": sentiment(f"{item.title} {summary_text}"),
        "sourceUrl": item.link,
        "featured": False,
    }


def validate_post(post: dict, categories: set[str], authors: set[str]) -> None:
    problems = []
    for field in ("id", "title", "slug", "category", "summary", "content", "author", "publishDate", "imageUrl", "sourceUrl"):
        if not isinstance(post.get(field), str) or not post[field].strip():
            problems.append(f"{field} must be a non-empty string")
    if problems:
        raise ValueError(f"Invalid post {post.get('id')}: {'; '.join(problems)}")
    if not SLUG_RE.match(post["slug"]):
        problems.append("slug is not URL-safe")
    if post["category"] not in categories:
        problems.append(f"unknown category {post['category']!r}")
    if post["author"] not in authors:
        problems.append(f"unknown author {post['author']!r}")
    takeaways = post.get("keyTakeaways")
    if not (isinstance(takeaways, list) and len(takeaways) == 3 and all(isinstance(t, str) and t for t in takeaways)):
        problems.append("keyTakeaways must be exactly three strings")
    elif len(set(takeaways)) != 3:
        problems.append("keyTakeaways must be distinct")
    if post.get("sentiment") is not None and post["sentiment"] not in SENTIMENTS:
        problems.append("sentiment must be Bullish, Bearish or Neutral")
    if not re.match(r"^https?://", post["sourceUrl"]):
        problems.append("sourceUrl must be an http(s) URL")
    if not (post["imageUrl"].startswith("https://") or post["imageUrl"] in IMAGE_ALIASES):
        problems.append("imageUrl must be HTTPS or a known image alias")
    try:
        datetime.fromisoformat(post["publishDate"].replace("Z", "+00:00"))
    except ValueError:
        problems.append("publishDate must be ISO 8601")
    if not isinstance(post.get("featured"), bool):
        problems.append("featured must be a boolean")
    if problems:
        raise ValueError(f"Invalid post {post['id']}: {'; '.join(problems)}")


def merge_posts(existing: list[dict], new_posts: list[dict], max_news: int) -> list[dict]:
    """Append new stories, keeping only the newest `max_news` newswire posts; editorial posts are never pruned."""
    known = {p["id"] for p in existing}
    merged = existing + [p for p in new_posts if p["id"] not in known]
    news = sorted((p for p in merged if is_newswire(p)), key=lambda p: p["publishDate"], reverse=True)
    if len(news) <= max_news:
        return merged
    keep = {p["id"] for p in news[:max_news]}
    return [p for p in merged if not is_newswire(p) or p["id"] in keep]


def dump_posts(posts: list[dict]) -> str:
    # Same format as the existing file, so each commit only shows the added stories.
    return json.dumps(posts, ensure_ascii=True, indent=2)
