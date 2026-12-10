from __future__ import annotations

import json
import logging
import time
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Callable

from .config import Settings
from .feeds import FeedItem, fetch_feed, fetch_og_image, load_feeds
from .http import status_of
from .posts import AUTHOR_ID, IMAGE_ALIASES, build_post, dump_posts, merge_posts, post_id, validate_post
from .state import State
from .store import Conflict, GitHubStore, LocalStore
from .telegram import Telegram
from .text import headline_key

log = logging.getLogger(__name__)


@dataclass
class RunResult:
    fetched: int = 0
    published: list[dict] = field(default_factory=list)
    announced: int = 0
    pending_announcements: int = 0
    feed_errors: list[str] = field(default_factory=list)


def build_store(settings: Settings) -> GitHubStore | LocalStore:
    if settings.publish_mode == "local":
        assert settings.local_repo_path is not None
        return LocalStore(settings.local_repo_path)
    return GitHubStore(settings.github_token, settings.github_repo, settings.github_branch)


def build_telegram(settings: Settings) -> Telegram | None:
    return Telegram(settings.telegram_bot_token, settings.telegram_chat_id) if settings.telegram_enabled else None


def _interleave(items: list[FeedItem], now: datetime) -> list[FeedItem]:
    """Newest first, alternating between feeds so one busy source cannot crowd out the rest."""
    by_source: dict[str, list[FeedItem]] = defaultdict(list)
    for item in sorted(items, key=lambda i: i.published or now, reverse=True):
        by_source[item.source].append(item)
    queues = sorted(by_source.values(), key=lambda q: q[0].published or now, reverse=True)
    ordered = []
    while any(queues):
        for queue in queues:
            if queue:
                ordered.append(queue.pop(0))
    return ordered


class Pipeline:
    def __init__(
        self,
        settings: Settings,
        store,
        state: State,
        telegram: Telegram | None = None,
        *,
        fetch: Callable[[dict], list[FeedItem]] = fetch_feed,
        og_image: Callable[[str], str | None] = fetch_og_image,
        site_status: Callable[[str], int] = status_of,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
    ):
        self.settings = settings
        self.store = store
        self.state = state
        self.telegram = telegram
        self.fetch = fetch
        self.og_image = og_image
        self.site_status = site_status
        self.sleep = sleep
        self.clock = clock
        self._asset_urls: dict[str, str | None] = {}
        self._failed: set[str] = set()

    def _read_json(self, path: str):
        text, version = self.store.read(path)
        return json.loads(text), version

    def collect(self, feeds: list[dict], now: datetime, result: RunResult) -> list[FeedItem]:
        cutoff = now - timedelta(hours=self.settings.max_item_age_hours)
        items = []
        for feed in feeds:
            try:
                fetched = self.fetch(feed)
            except Exception as exc:  # noqa: BLE001 - one broken feed must not stop the run
                log.warning("Feed %s failed: %s", feed["name"], exc)
                result.feed_errors.append(feed["name"])
                continue
            log.info("Feed %s: %d items", feed["name"], len(fetched))
            result.fetched += len(fetched)
            items.extend(i for i in fetched if (i.published or now) >= cutoff)
        return _interleave(items, now)

    def run(self, *, dry_run: bool = False) -> RunResult:
        result = RunResult()
        now = self.clock()
        settings = self.settings
        categories = {c["name"] for c in self._read_json(settings.categories_path)[0]}
        authors = {a["id"] for a in self._read_json(settings.authors_path)[0]}
        if AUTHOR_ID not in authors:
            raise RuntimeError(f"{settings.authors_path} has no '{AUTHOR_ID}' author; add it before publishing.")
        feeds = load_feeds(settings.feeds_file, categories)
        candidates = self.collect(feeds, now, result)

        posts, version = self._read_json(settings.posts_path)
        new_posts = self._select(candidates, posts, now, categories, authors)

        if new_posts and not dry_run:
            self._commit(posts, version, new_posts)
        result.published = new_posts
        if dry_run:
            return result

        for post in new_posts:
            if self.telegram:
                self.state.telegram_queue.append(
                    {"post": {k: v for k, v in post.items() if k != "content"}, "queued_at": now.isoformat(), "attempts": 0}
                )
        self.state.prune(now)
        self.state.save()  # keep the queue if the phone kills the run while waiting for the site
        result.announced = self.announce(wait=bool(new_posts))
        result.pending_announcements = len(self.state.telegram_queue)
        return result

    def _select(self, candidates: list[FeedItem], posts: list[dict], now: datetime, categories, authors) -> list[dict]:
        known_ids = {p["id"] for p in posts}
        known_links = {p.get("sourceUrl") for p in posts}
        known_headlines = {headline_key(p["title"]) for p in posts}
        slugs = {p["slug"] for p in posts}
        selected: list[dict] = []
        for item in candidates:
            key = post_id(item.link)
            headline = headline_key(item.title)
            if self.state.is_seen(key) or key in known_ids or item.link in known_links or headline in known_headlines:
                self.state.mark_seen(key, now)
                continue
            if len(selected) >= self.settings.max_posts_per_run:
                break
            image = item.image if item.image and item.image.startswith("https://") else None
            if not image and self.settings.fetch_article_images and item.link.startswith("https://"):
                image = self.og_image(item.link)
            post = build_post(item, now=now, taken_slugs=slugs, image_url=image)
            try:
                validate_post(post, categories, authors)
            except ValueError as exc:
                log.warning("Skipping %s: %s", item.link, exc)
                self.state.mark_seen(key, now)
                continue
            selected.append(post)
            slugs.add(post["slug"])
            known_headlines.add(headline)
            known_ids.add(key)
        return selected

    def _commit(self, posts: list[dict], version: str, new_posts: list[dict]) -> None:
        settings = self.settings
        titles = "\n".join(f"- {p['title']}" for p in new_posts)
        message = f"newswire: add {len(new_posts)} {'story' if len(new_posts) == 1 else 'stories'}\n\n{titles}"
        for attempt in range(4):
            merged = merge_posts(posts, new_posts, settings.max_news_posts)
            try:
                self.store.write(settings.posts_path, dump_posts(merged), version, message)
                break
            except Conflict:
                if attempt == 3:
                    raise
                log.info("posts.json changed upstream; re-reading and retrying.")
                posts, version = self._read_json(settings.posts_path)
                taken = {p["slug"] for p in posts} | {p["id"] for p in posts}
                new_posts[:] = [p for p in new_posts if p["slug"] not in taken and p["id"] not in taken]
                if not new_posts:
                    return
        kept = {p["id"] for p in merged}
        new_posts[:] = [p for p in new_posts if p["id"] in kept]  # older than the retention window
        now = self.clock()
        for post in new_posts:
            self.state.mark_seen(post["id"], now)
        log.info("Published %d stories to %s", len(new_posts), settings.posts_path)

    def post_url(self, post: dict) -> str | None:
        return f"{self.settings.site_url}/post/{post['slug']}" if self.settings.site_url else None

    def image_url(self, post: dict) -> str | None:
        image = post.get("imageUrl", "")
        if image.startswith("https://"):
            return image
        if image not in IMAGE_ALIASES or not self.settings.site_url:
            return None
        if image not in self._asset_urls:
            try:
                asset, _ = self._read_json(f"{self.settings.assets_dir}/{image}.asset.json")
                url = asset.get("url", "")
                self._asset_urls[image] = url if url.startswith("https://") else f"{self.settings.site_url}{url}"
            except Exception:  # noqa: BLE001 - fall back to a text post with link preview
                self._asset_urls[image] = None
        return self._asset_urls[image]

    def announce(self, *, wait: bool) -> int:
        """Send queued Telegram posts once their article is live (or the wait limit has passed)."""
        if not self.telegram:
            return 0
        sent = self._announce_ready()
        for _ in range(self.settings.telegram_poll_minutes if wait else 0):
            if not any(e["post"]["id"] not in self._failed for e in self.state.telegram_queue):
                break
            self.sleep(60)
            sent += self._announce_ready()
        return sent

    def _announce_ready(self) -> int:
        settings = self.settings
        now = self.clock()
        remaining, sent = [], 0
        for entry in self.state.telegram_queue:
            post = entry["post"]
            if post["id"] in self._failed:  # retried on the next run, not on every poll
                remaining.append(entry)
                continue
            url = self.post_url(post)
            if url and settings.telegram_wait_for_site and self.site_status(url) != 200:
                waited = now - datetime.fromisoformat(entry["queued_at"])
                if waited < timedelta(minutes=settings.telegram_max_wait_minutes):
                    remaining.append(entry)
                    continue
                log.warning("%s is not live yet; announcing with the source link only.", url)
                url = None
            try:
                self.telegram.send_post(post, post_url=url, image_url=self.image_url(post))
                sent += 1
                self.sleep(1.5)
            except Exception as exc:  # noqa: BLE001 - retry on the next run
                entry["attempts"] = entry.get("attempts", 0) + 1
                self._failed.add(post["id"])
                log.warning("Telegram post for %s failed (attempt %d): %s", post["slug"], entry["attempts"], exc)
                if entry["attempts"] < 5:
                    remaining.append(entry)
        self.state.telegram_queue = remaining
        if sent:
            log.info("Announced %d stories on Telegram", sent)
        return sent
