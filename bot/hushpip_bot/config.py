from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BOT_DIR = Path(__file__).resolve().parent.parent


def load_env_file(path: Path) -> None:
    """Load KEY=VALUE lines into os.environ without overriding real variables."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip().removeprefix("export ").strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
            value = value[1:-1]
        os.environ.setdefault(key, value)


def _bool(name: str, default: bool) -> bool:
    value = os.environ.get(name)
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _int(name: str, default: int) -> int:
    value = os.environ.get(name, "").strip()
    return int(value) if value else default


def _str(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


@dataclass(frozen=True)
class Settings:
    publish_mode: str
    github_token: str
    github_repo: str
    github_branch: str
    local_repo_path: Path | None
    posts_path: str
    categories_path: str
    authors_path: str
    images_path: str
    site_url: str
    telegram_bot_token: str
    telegram_chat_id: str
    telegram_wait_for_site: bool
    telegram_max_wait_minutes: int
    telegram_poll_minutes: int
    feeds_file: Path
    data_dir: Path
    max_posts_per_run: int
    max_item_age_hours: int
    max_news_posts: int
    fetch_article_images: bool
    run_interval_minutes: int

    @property
    def telegram_enabled(self) -> bool:
        return bool(self.telegram_bot_token and self.telegram_chat_id)

    def validate(self, require_write: bool = True) -> None:
        errors = []
        if self.publish_mode not in {"github", "local"}:
            errors.append("PUBLISH_MODE must be 'github' or 'local'.")
        if self.publish_mode == "github":
            if require_write and not self.github_token:
                errors.append("GITHUB_TOKEN is required when PUBLISH_MODE=github.")
            if self.github_repo.count("/") != 1:
                errors.append("GITHUB_REPO must look like owner/repository.")
        if self.publish_mode == "local" and not (self.local_repo_path and self.local_repo_path.is_dir()):
            errors.append("LOCAL_REPO_PATH must point to a checkout of the website when PUBLISH_MODE=local.")
        if self.site_url and not self.site_url.startswith("https://"):
            errors.append("SITE_URL must be the public https:// address of the website.")
        if bool(self.telegram_bot_token) != bool(self.telegram_chat_id):
            errors.append("Set both TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID, or neither.")
        if self.max_posts_per_run < 1:
            errors.append("MAX_POSTS_PER_RUN must be at least 1.")
        if errors:
            raise ValueError("Invalid configuration:\n- " + "\n- ".join(errors))


def load_settings(env_file: Path | None = None) -> Settings:
    load_env_file(env_file or BOT_DIR / ".env")
    local_repo = _str("LOCAL_REPO_PATH")
    return Settings(
        publish_mode=_str("PUBLISH_MODE", "github").lower(),
        github_token=_str("GITHUB_TOKEN"),
        github_repo=_str("GITHUB_REPO"),
        github_branch=_str("GITHUB_BRANCH", "main"),
        local_repo_path=Path(local_repo).expanduser() if local_repo else None,
        posts_path=_str("POSTS_PATH", "src/data/posts.json"),
        categories_path=_str("CATEGORIES_PATH", "src/data/categories.json"),
        authors_path=_str("AUTHORS_PATH", "src/data/authors.json"),
        images_path=_str("IMAGES_PATH", "src/data/images.json"),
        site_url=_str("SITE_URL").rstrip("/"),
        telegram_bot_token=_str("TELEGRAM_BOT_TOKEN"),
        telegram_chat_id=_str("TELEGRAM_CHAT_ID"),
        telegram_wait_for_site=_bool("TELEGRAM_WAIT_FOR_SITE", True),
        telegram_max_wait_minutes=_int("TELEGRAM_MAX_WAIT_MINUTES", 45),
        telegram_poll_minutes=_int("TELEGRAM_POLL_MINUTES", 8),
        feeds_file=Path(_str("FEEDS_FILE") or BOT_DIR / "feeds.json").expanduser(),
        data_dir=Path(_str("DATA_DIR") or BOT_DIR / "data").expanduser(),
        max_posts_per_run=_int("MAX_POSTS_PER_RUN", 4),
        max_item_age_hours=_int("MAX_ITEM_AGE_HOURS", 24),
        max_news_posts=_int("MAX_NEWS_POSTS", 150),
        fetch_article_images=_bool("FETCH_ARTICLE_IMAGES", True),
        run_interval_minutes=_int("RUN_INTERVAL_MINUTES", 30),
    )
