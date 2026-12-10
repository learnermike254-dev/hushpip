from __future__ import annotations

import json
import logging
import time
import urllib.error
import urllib.request
from typing import Any

from . import __version__

log = logging.getLogger(__name__)

USER_AGENT = f"Mozilla/5.0 (Linux; Android 14) HushPipNewsBot/{__version__}"
RETRYABLE = {429, 500, 502, 503, 504}


class HttpError(Exception):
    def __init__(self, status: int, url: str, body: bytes = b""):
        self.status = status
        self.url = url
        self.body = body
        super().__init__(f"HTTP {status} for {url}: {body[:300].decode('utf-8', 'replace')}")

    def json(self) -> Any:
        try:
            return json.loads(self.body)
        except ValueError:
            return None


def request(
    method: str,
    url: str,
    *,
    headers: dict[str, str] | None = None,
    json_body: Any = None,
    timeout: float = 20,
    retries: int = 2,
    max_bytes: int = 5_000_000,
) -> bytes:
    """Perform an HTTP request with small retry/backoff, returning the body."""
    data = None
    merged = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    merged.update(headers or {})
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        merged["Content-Type"] = "application/json"
    attempt = 0
    while True:
        req = urllib.request.Request(url, data=data, method=method, headers=merged)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read(max_bytes)
        except urllib.error.HTTPError as exc:
            body = exc.read(65_536) if exc.fp else b""
            if exc.code in RETRYABLE and attempt < retries:
                delay = _retry_after(exc, attempt)
                log.debug("Retrying %s %s after HTTP %s in %ss", method, url, exc.code, delay)
                time.sleep(delay)
                attempt += 1
                continue
            raise HttpError(exc.code, url, body) from None
        except (urllib.error.URLError, TimeoutError, ConnectionError) as exc:
            if attempt < retries:
                time.sleep(2 ** attempt)
                attempt += 1
                continue
            raise HttpError(0, url, str(exc).encode()) from None


def _retry_after(exc: urllib.error.HTTPError, attempt: int) -> float:
    value = exc.headers.get("Retry-After") if exc.headers else None
    try:
        return min(float(value), 60) if value else float(2 ** attempt)
    except ValueError:
        return float(2 ** attempt)


def status_of(url: str, timeout: float = 15) -> int:
    """Return the HTTP status for a GET, or 0 when unreachable."""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status
    except urllib.error.HTTPError as exc:
        return exc.code
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        return 0
