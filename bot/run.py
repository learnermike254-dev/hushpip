#!/usr/bin/env python3
"""HushPip newswire bot.

  python run.py            one cycle: scrape -> publish to the site -> announce on Telegram
  python run.py --loop     repeat every RUN_INTERVAL_MINUTES (keep Termux awake with termux-wake-lock)
  python run.py --dry-run  print the stories that would be published; writes nothing
  python run.py --check    verify GitHub, Telegram and feed access
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
import time
from logging.handlers import RotatingFileHandler
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from hushpip_bot.config import Settings, load_settings  # noqa: E402
from hushpip_bot.feeds import load_feeds  # noqa: E402
from hushpip_bot.pipeline import Pipeline, build_store, build_telegram  # noqa: E402
from hushpip_bot.state import LockBusy, RunLock, State  # noqa: E402

log = logging.getLogger("hushpip_bot")


def setup_logging(data_dir: Path, verbose: bool) -> None:
    data_dir.mkdir(parents=True, exist_ok=True)
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s", "%Y-%m-%d %H:%M:%S")
    console = logging.StreamHandler()
    console.setFormatter(fmt)
    file_handler = RotatingFileHandler(data_dir / "bot.log", maxBytes=512_000, backupCount=3, encoding="utf-8")
    file_handler.setFormatter(fmt)
    root = logging.getLogger()
    root.handlers[:] = [console, file_handler]
    root.setLevel(logging.DEBUG if verbose else logging.INFO)


def run_cycle(settings: Settings, dry_run: bool) -> int:
    try:
        with RunLock(settings.data_dir / "bot.lock"):
            state = State.load(settings.data_dir / "state.json")
            pipeline = Pipeline(settings, build_store(settings), state, None if dry_run else build_telegram(settings))
            result = pipeline.run(dry_run=dry_run)
            if dry_run:
                print(json.dumps(result.published, indent=2, ensure_ascii=False))
                log.info("Dry run: %d stories would be published from %d feed items.", len(result.published), result.fetched)
                return 0
            state.save()
            log.info(
                "Cycle done: %d fetched, %d published, %d announced, %d waiting for Telegram%s.",
                result.fetched,
                len(result.published),
                result.announced,
                result.pending_announcements,
                f", failed feeds: {', '.join(result.feed_errors)}" if result.feed_errors else "",
            )
            return 0
    except LockBusy:
        log.info("Another run is still in progress; skipping this one.")
        return 0
    except Exception:  # noqa: BLE001 - log and keep the scheduler alive
        log.exception("Cycle failed")
        return 1


def check(settings: Settings) -> int:
    ok = True
    store = build_store(settings)
    try:
        posts = json.loads(store.read(settings.posts_path)[0])
        authors = {a["id"] for a in json.loads(store.read(settings.authors_path)[0])}
        categories = {c["name"] for c in json.loads(store.read(settings.categories_path)[0])}
        print(f"[ok] website: {len(posts)} posts readable via {settings.publish_mode}")
        if "newswire" not in authors:
            ok = False
            print("[!!] authors.json has no 'newswire' author; merge the website changes first")
        load_feeds(settings.feeds_file, categories)
        print("[ok] feeds.json categories match the website")
    except Exception as exc:  # noqa: BLE001
        ok = False
        print(f"[!!] website: {exc}")
    telegram = build_telegram(settings)
    if telegram:
        try:
            me = telegram.call("getMe")
            chat = telegram.call("getChat", {"chat_id": settings.telegram_chat_id})
            member = telegram.call("getChatMember", {"chat_id": settings.telegram_chat_id, "user_id": me["id"]})
            print(f"[ok] telegram: @{me['username']} in {chat.get('title') or chat.get('username')} as {member['status']}")
            if member["status"] not in {"administrator", "creator"}:
                ok = False
                print("[!!] make the bot an administrator of the channel with permission to post")
        except Exception as exc:  # noqa: BLE001
            ok = False
            print(f"[!!] telegram: {exc}")
    else:
        print("[--] telegram: not configured")
    if not settings.site_url:
        print("[--] SITE_URL empty: Telegram posts will link to the source only")
    return 0 if ok else 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--loop", action="store_true", help="run forever every --interval minutes")
    parser.add_argument("--interval", type=int, help="minutes between cycles (default RUN_INTERVAL_MINUTES)")
    parser.add_argument("--dry-run", action="store_true", help="show what would be published; change nothing")
    parser.add_argument("--check", action="store_true", help="verify configuration and access")
    parser.add_argument("--env", type=Path, help="path to the .env file (default bot/.env)")
    parser.add_argument("-v", "--verbose", action="store_true")
    args = parser.parse_args(argv)

    settings = load_settings(args.env)
    try:
        settings.validate(require_write=not args.dry_run)
    except ValueError as exc:
        print(exc, file=sys.stderr)
        return 2
    setup_logging(settings.data_dir, args.verbose)

    if args.check:
        return check(settings)
    if not args.loop:
        return run_cycle(settings, args.dry_run)
    interval = max(5, args.interval or settings.run_interval_minutes)
    log.info("Running every %d minutes. Press Ctrl+C to stop.", interval)
    while True:
        started = time.monotonic()
        run_cycle(settings, args.dry_run)
        time.sleep(max(60, interval * 60 - (time.monotonic() - started)))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
