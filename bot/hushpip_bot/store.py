from __future__ import annotations

import base64
import hashlib
import json
import os
from pathlib import Path
from urllib.parse import quote

from .http import HttpError, request

GITHUB_API = "https://api.github.com"


class Conflict(Exception):
    """The file changed after it was read; re-read and try again."""


class GitHubStore:
    """Reads and commits website files through the GitHub contents API."""

    def __init__(self, token: str, repo: str, branch: str):
        self.token = token
        self.repo = repo
        self.branch = branch

    def _headers(self, accept: str = "application/vnd.github+json") -> dict[str, str]:
        headers = {"Accept": accept, "X-GitHub-Api-Version": "2022-11-28"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def _url(self, path: str) -> str:
        return f"{GITHUB_API}/repos/{self.repo}/contents/{quote(path)}"

    def read(self, path: str) -> tuple[str, str]:
        url = f"{self._url(path)}?ref={quote(self.branch)}"
        meta = json.loads(request("GET", url, headers=self._headers()))
        if meta.get("encoding") == "base64" and meta.get("content"):
            text = base64.b64decode(meta["content"]).decode("utf-8")
        else:  # files over 1 MB come back without inline content
            text = request("GET", url, headers=self._headers("application/vnd.github.raw+json")).decode("utf-8")
        return text, meta["sha"]

    def write(self, path: str, text: str, version: str, message: str) -> None:
        body = {
            "message": message,
            "content": base64.b64encode(text.encode("utf-8")).decode("ascii"),
            "sha": version,
            "branch": self.branch,
        }
        try:
            request("PUT", self._url(path), headers=self._headers(), json_body=body, retries=1, timeout=60)
        except HttpError as exc:
            if exc.status == 409 or (exc.status == 422 and b"sha" in exc.body.lower()):
                raise Conflict(path) from None
            raise


class LocalStore:
    """Writes into a local checkout of the website (useful for testing or self-managed git pushes)."""

    def __init__(self, root: Path):
        self.root = Path(root)

    @staticmethod
    def _version(text: str) -> str:
        return hashlib.sha1(text.encode("utf-8")).hexdigest()

    def read(self, path: str) -> tuple[str, str]:
        text = (self.root / path).read_text(encoding="utf-8")
        return text, self._version(text)

    def write(self, path: str, text: str, version: str, message: str) -> None:
        target = self.root / path
        if self._version(target.read_text(encoding="utf-8")) != version:
            raise Conflict(path)
        temp = target.with_suffix(target.suffix + ".tmp")
        temp.write_text(text, encoding="utf-8", newline="\n")
        os.replace(temp, target)
