from __future__ import annotations

import json
import logging
import os
import time
from datetime import datetime, timedelta
from pathlib import Path

log = logging.getLogger(__name__)


class State:
    """Remembers stories already handled and Telegram announcements still pending."""

    def __init__(self, path: Path, seen: dict[str, str] | None = None, telegram_queue: list[dict] | None = None):
        self.path = path
        self.seen = seen or {}
        self.telegram_queue = telegram_queue or []

    @classmethod
    def load(cls, path: Path) -> "State":
        if not path.is_file():
            return cls(path)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            backup = path.with_suffix(".corrupt.json")
            os.replace(path, backup)
            log.warning("State file was unreadable; moved it to %s and started fresh.", backup)
            return cls(path)
        return cls(path, data.get("seen", {}), data.get("telegram_queue", []))

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        temp = self.path.with_suffix(".tmp")
        temp.write_text(
            json.dumps({"seen": self.seen, "telegram_queue": self.telegram_queue}, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        os.replace(temp, self.path)

    def is_seen(self, key: str) -> bool:
        return key in self.seen

    def mark_seen(self, key: str, now: datetime) -> None:
        self.seen.setdefault(key, now.isoformat())

    def prune(self, now: datetime, days: int = 30) -> None:
        cutoff = now - timedelta(days=days)
        self.seen = {k: v for k, v in self.seen.items() if datetime.fromisoformat(v) >= cutoff}


class LockBusy(Exception):
    pass


class RunLock:
    """Prevents overlapping runs when cron fires while a previous run is still going."""

    def __init__(self, path: Path, stale_after_seconds: int = 2 * 60 * 60):
        self.path = path
        self.stale_after = stale_after_seconds

    def __enter__(self) -> "RunLock":
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if self.path.exists() and time.time() - self.path.stat().st_mtime > self.stale_after:
            self.path.unlink(missing_ok=True)
        try:
            fd = os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except FileExistsError:
            raise LockBusy(str(self.path)) from None
        with os.fdopen(fd, "w") as handle:
            handle.write(str(os.getpid()))
        return self

    def __exit__(self, *exc) -> None:
        self.path.unlink(missing_ok=True)
