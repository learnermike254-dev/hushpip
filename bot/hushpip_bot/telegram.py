from __future__ import annotations

import html
import json
import re

from .http import HttpError, request
from .text import truncate

CAPTION_LIMIT = 1024
MESSAGE_LIMIT = 4096


class TelegramError(Exception):
    pass


def hashtag(category: str) -> str:
    return "#" + re.sub(r"[^A-Za-z0-9]", "", category)


def format_message(post: dict, post_url: str | None, limit: int) -> str:
    esc = html.escape
    links = []
    if post_url:
        links.append(f'<a href="{esc(post_url)}">Read on HushPip</a>')
    links.append(f'<a href="{esc(post["sourceUrl"])}">Source</a>')
    footer = f"{hashtag(post['category'])} · {post.get('sentiment') or 'Neutral'}\n" + " | ".join(links)
    title = f"<b>{esc(post['title'])}</b>"
    room = limit - len(title) - len(footer) - 4
    if room > 40:
        return f"{title}\n\n{esc(truncate(post['summary'], room))}\n\n{footer}"
    return f"{title}\n\n{footer}"[:limit]


class Telegram:
    def __init__(self, token: str, chat_id: str):
        self.token = token
        self.chat_id = chat_id

    def call(self, method: str, payload: dict | None = None) -> dict:
        url = f"https://api.telegram.org/bot{self.token}/{method}"
        try:
            body = request("POST", url, json_body=payload or {}, timeout=30)
        except HttpError as exc:
            # Never surface the URL: it contains the bot token.
            detail = (exc.json() or {}).get("description") or f"network error (status {exc.status})"
            raise TelegramError(f"Telegram {method} failed: {detail}") from None
        data = json.loads(body)
        if not data.get("ok"):
            raise TelegramError(f"Telegram {method} failed: {data.get('description')}")
        return data["result"]

    def send_post(self, post: dict, *, post_url: str | None, image_url: str | None) -> None:
        if image_url:
            try:
                self.call(
                    "sendPhoto",
                    {
                        "chat_id": self.chat_id,
                        "photo": image_url,
                        "caption": format_message(post, post_url, CAPTION_LIMIT),
                        "parse_mode": "HTML",
                    },
                )
                return
            except TelegramError as exc:
                if "photo" not in str(exc).lower() and "image" not in str(exc).lower() and "file" not in str(exc).lower():
                    raise
        self.call(
            "sendMessage",
            {
                "chat_id": self.chat_id,
                "text": format_message(post, post_url, MESSAGE_LIMIT),
                "parse_mode": "HTML",
                "link_preview_options": {"url": post_url or post["sourceUrl"], "prefer_large_media": True},
            },
        )
