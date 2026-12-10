from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from xml.etree import ElementTree as ET

from .http import request
from .text import clean_summary, strip_html

log = logging.getLogger(__name__)

_IMAGE_EXT = re.compile(r"\.(jpe?g|png|webp|gif)(\?|$)", re.IGNORECASE)
_IMG_TAG = re.compile(r"<img[^>]+src=[\"']([^\"']+)[\"']", re.IGNORECASE)


@dataclass
class FeedItem:
    title: str
    link: str
    summary: str
    published: datetime | None
    source: str
    category: str
    image: str | None = None


def _local(tag: object) -> str:
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""


def _text(el: ET.Element | None) -> str:
    return "".join(el.itertext()).strip() if el is not None else ""


def _first(fields: dict[str, ET.Element], *names: str) -> ET.Element | None:
    for name in names:
        if name in fields:
            return fields[name]
    return None


def parse_date(value: str) -> datetime | None:
    value = (value or "").strip()
    if not value:
        return None
    try:
        parsed = parsedate_to_datetime(value)
    except (TypeError, ValueError, IndexError):
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def normalize_link(url: str) -> str:
    parts = urlsplit(url.strip())
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if not k.lower().startswith("utm_")]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), ""))


def _entry_link(entry: ET.Element) -> str:
    for child in entry:
        if _local(child.tag) != "link":
            continue
        href = child.get("href")
        if href and child.get("rel", "alternate") == "alternate":
            return href
        if not href and _text(child):
            return _text(child)
    for child in entry:
        if _local(child.tag) in {"guid", "id"} and _text(child).startswith("http"):
            return _text(child)
    return ""


def _entry_image(entry: ET.Element, html_blobs: list[str]) -> str | None:
    for el in entry.iter():
        name = _local(el.tag)
        url = el.get("url") or el.get("href")
        if not url:
            continue
        kind = (el.get("type") or "").lower()
        if name == "thumbnail":
            return url
        if name == "content" and (el.get("medium") == "image" or kind.startswith("image") or _IMAGE_EXT.search(url)):
            return url
        if name == "enclosure" and (kind.startswith("image") or _IMAGE_EXT.search(url)):
            return url
    for blob in html_blobs:
        match = _IMG_TAG.search(blob)
        if match:
            return match.group(1)
    return None


def route_category(feed: dict, text: str) -> str | None:
    lowered = text.lower()
    for route in feed.get("routes", []):
        for keyword in route["keywords"]:
            if re.search(r"\b" + re.escape(keyword.lower()) + r"\b", lowered):
                return route["category"]
    return feed.get("category")


def parse_feed(data: bytes, feed: dict) -> list[FeedItem]:
    root = ET.fromstring(data)
    items = []
    for entry in (el for el in root.iter() if _local(el.tag) in {"item", "entry"}):
        fields: dict[str, ET.Element] = {}
        for child in entry:
            fields.setdefault(_local(child.tag), child)
        title = strip_html(_text(fields.get("title")))
        link = _entry_link(entry)
        if not title or not link.startswith("http"):
            continue
        short_html = _text(_first(fields, "description", "summary"))
        long_html = _text(_first(fields, "encoded", "content"))
        raw = short_html if len(strip_html(short_html)) >= 80 or not long_html else long_html
        source = feed["name"]
        publisher = _text(fields.get("source"))
        if publisher:
            source = publisher
            title = re.sub(r"\s+[-–—|]\s+" + re.escape(publisher) + r"$", "", title)
        summary = clean_summary(strip_html(raw))
        repeated = re.match(re.escape(title) + r"(?:\s*[.:|–—-]\s*|\s*$)", summary, re.IGNORECASE)
        if repeated:
            summary = summary[repeated.end():]
        category = route_category(feed, f"{title} {summary}")
        if not category:
            continue
        items.append(
            FeedItem(
                title=title,
                link=normalize_link(link),
                summary=summary,
                published=parse_date(_text(_first(fields, "pubDate", "published", "updated", "date"))),
                source=source,
                category=category,
                image=_entry_image(entry, [short_html, long_html]),
            )
        )
    return items


def load_feeds(path: Path, categories: set[str] | None = None) -> list[dict]:
    feeds = json.loads(path.read_text(encoding="utf-8"))["feeds"]
    enabled = []
    for feed in feeds:
        if not feed.get("enabled", True):
            continue
        if not feed.get("name") or not str(feed.get("url", "")).startswith("http"):
            raise ValueError(f"Feed entries need a name and an http(s) url: {feed!r}")
        wanted = [feed.get("category")] + [r["category"] for r in feed.get("routes", [])]
        unknown = [c for c in wanted if c and categories is not None and c not in categories]
        if unknown:
            raise ValueError(f"Feed {feed['name']!r} uses unknown categories {unknown}; use names from categories.json")
        enabled.append(feed)
    return enabled


def fetch_feed(feed: dict) -> list[FeedItem]:
    data = request(
        "GET",
        feed["url"],
        headers={"Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8"},
        timeout=25,
    )
    return parse_feed(data, feed)


_OG_IMAGE = re.compile(
    r"<meta[^>]+(?:property|name)=[\"'](?:og:image|twitter:image)(?::src)?[\"'][^>]*content=[\"']([^\"']+)[\"']"
    r"|<meta[^>]+content=[\"']([^\"']+)[\"'][^>]*(?:property|name)=[\"'](?:og:image|twitter:image)[\"']",
    re.IGNORECASE,
)


def fetch_og_image(url: str) -> str | None:
    try:
        page = request("GET", url, headers={"Accept": "text/html"}, timeout=15, retries=0, max_bytes=400_000)
    except Exception as exc:  # noqa: BLE001 - a missing image never blocks a story
        log.debug("Could not read %s for an image: %s", url, exc)
        return None
    match = _OG_IMAGE.search(page.decode("utf-8", "replace"))
    if not match:
        return None
    return (match.group(1) or match.group(2)).replace("&amp;", "&")
