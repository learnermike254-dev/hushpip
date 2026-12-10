import json
import shutil
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

BOT_DIR = Path(__file__).resolve().parent.parent
SITE_DIR = BOT_DIR.parent
sys.path.insert(0, str(BOT_DIR))

from hushpip_bot.config import load_settings  # noqa: E402
from hushpip_bot.feeds import FeedItem  # noqa: E402
from hushpip_bot.pipeline import Pipeline  # noqa: E402
from hushpip_bot.state import LockBusy, RunLock, State  # noqa: E402
from hushpip_bot.store import Conflict, LocalStore  # noqa: E402

NOW = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)


def feed_item(n: int, source: str = "Wire A", category: str = "Crypto", hours_old: float = 1) -> FeedItem:
    return FeedItem(
        title=f"{source} headline number {n} moves markets",
        link=f"https://news.example.com/{source.replace(' ', '').lower()}/{n}",
        summary=f"Story {n} explains the move in detail. It quotes two analysts at length. Volume rose sharply.",
        published=NOW - timedelta(hours=hours_old),
        source=source,
        category=category,
        image=None,
    )


class FakeTelegram:
    def __init__(self, fail=False):
        self.sent = []
        self.fail = fail

    def send_post(self, post, *, post_url, image_url):
        if self.fail:
            raise RuntimeError("telegram down")
        self.sent.append((post["slug"], post_url, image_url))


class PipelineTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.site = self.tmp / "site"
        shutil.copytree(SITE_DIR / "src/data", self.site / "src/data")
        shutil.copytree(SITE_DIR / "src/assets", self.site / "src/assets")
        self.feeds_file = self.tmp / "feeds.json"
        self.feeds_file.write_text(
            json.dumps(
                {
                    "feeds": [
                        {"name": "Wire A", "url": "https://a.example/rss", "category": "Crypto"},
                        {"name": "Wire B", "url": "https://b.example/rss", "category": "Forex"},
                        {"name": "Broken", "url": "https://broken.example/rss", "category": "Investing"},
                    ]
                }
            ),
            encoding="utf-8",
        )
        self.items = {
            "Wire A": [feed_item(i, "Wire A", hours_old=i) for i in range(1, 6)] + [feed_item(99, "Wire A", hours_old=72)],
            "Wire B": [feed_item(i, "Wire B", "Forex", hours_old=i + 0.5) for i in range(1, 3)],
        }
        self.site_live = set()
        self.sleeps = []

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def settings(self, **env):
        values = {
            "PUBLISH_MODE": "local",
            "LOCAL_REPO_PATH": str(self.site),
            "FEEDS_FILE": str(self.feeds_file),
            "DATA_DIR": str(self.tmp / "data"),
            "SITE_URL": "https://hushpip.example",
            "TELEGRAM_BOT_TOKEN": "x",
            "TELEGRAM_CHAT_ID": "@hushpip",
            "MAX_POSTS_PER_RUN": "4",
            "TELEGRAM_POLL_MINUTES": "2",
            "FETCH_ARTICLE_IMAGES": "false",
        }
        values.update(env)
        old = {}
        import os

        for k, v in values.items():
            old[k] = os.environ.get(k)
            os.environ[k] = v
        try:
            settings = load_settings(self.tmp / "missing.env")
        finally:
            for k, v in old.items():
                if v is None:
                    os.environ.pop(k, None)
                else:
                    os.environ[k] = v
        settings.validate()
        return settings

    def fetch(self, feed):
        if feed["name"] == "Broken":
            raise OSError("boom")
        return list(self.items[feed["name"]])

    def pipeline(self, settings, state, telegram, store=None, clock=lambda: NOW):
        return Pipeline(
            settings,
            store or LocalStore(self.site),
            state,
            telegram,
            fetch=self.fetch,
            og_image=lambda url: None,
            site_status=lambda url: 200 if url in self.site_live else 404,
            sleep=self.sleeps.append,
            clock=clock,
        )

    def posts(self):
        return json.loads((self.site / "src/data/posts.json").read_text(encoding="utf-8"))

    def test_publishes_balanced_batch_and_announces_when_live(self):
        settings = self.settings()
        state = State(self.tmp / "data/state.json")
        telegram = FakeTelegram()
        result = self.pipeline(settings, state, telegram).run()

        self.assertEqual(result.feed_errors, ["Broken"])
        published = [p["sourceUrl"].rsplit("/", 2)[-2] for p in result.published]
        self.assertEqual(published, ["wirea", "wireb", "wirea", "wireb"])
        posts = self.posts()
        self.assertEqual(len(posts), 14)
        self.assertTrue(all(p["author"] == "newswire" for p in posts[10:]))
        # Not live yet: everything waits in the queue after polling.
        self.assertEqual(telegram.sent, [])
        self.assertEqual(len(state.telegram_queue), 4)
        self.assertEqual(self.sleeps.count(60), 2)

        self.site_live = {f"https://hushpip.example/post/{p['slug']}" for p in result.published}
        second = self.pipeline(settings, state, telegram).run()
        self.assertEqual(len(second.published), 3)  # remaining fresh items; the 72h-old one is skipped
        self.assertEqual(len(telegram.sent), 4)
        slug, url, image = telegram.sent[0]
        self.assertEqual(url, f"https://hushpip.example/post/{slug}")
        self.assertTrue(image.startswith("https://hushpip.example/__l5e/assets-v1/"))

        third = self.pipeline(settings, state, telegram).run()
        self.assertEqual(third.published, [])
        self.assertEqual(len(self.posts()), 17)

    def test_announces_with_source_only_after_wait_limit(self):
        settings = self.settings(MAX_POSTS_PER_RUN="1", TELEGRAM_MAX_WAIT_MINUTES="30")
        state = State(self.tmp / "data/state.json")
        telegram = FakeTelegram()
        self.pipeline(settings, state, telegram).run()
        self.assertEqual(telegram.sent, [])
        later = self.pipeline(settings, state, telegram, clock=lambda: NOW + timedelta(minutes=31))
        later.announce(wait=False)
        self.assertEqual(len(telegram.sent), 1)
        self.assertIsNone(telegram.sent[0][1])

    def test_without_site_url_announces_immediately_and_retries_failures(self):
        settings = self.settings(SITE_URL="", MAX_POSTS_PER_RUN="2")
        state = State(self.tmp / "data/state.json")
        self.pipeline(settings, state, FakeTelegram(fail=True)).run()
        self.assertEqual([e["attempts"] for e in state.telegram_queue], [1, 1])
        telegram = FakeTelegram()
        self.pipeline(settings, state, telegram).announce(wait=False)
        self.assertEqual([url for _, url, _ in telegram.sent], [None, None])
        self.assertEqual(state.telegram_queue, [])

    def test_dry_run_changes_nothing(self):
        settings = self.settings()
        before = (self.site / "src/data/posts.json").read_text(encoding="utf-8")
        state = State(self.tmp / "data/state.json")
        result = self.pipeline(settings, state, None).run(dry_run=True)
        self.assertEqual(len(result.published), 4)
        self.assertEqual((self.site / "src/data/posts.json").read_text(encoding="utf-8"), before)
        self.assertEqual(state.seen, {})

    def test_retries_when_posts_change_upstream(self):
        settings = self.settings(MAX_POSTS_PER_RUN="2")
        site = self.site

        class RacingStore(LocalStore):
            raced = False

            def write(self, path, text, version, message):
                if path.endswith("posts.json") and not RacingStore.raced:
                    RacingStore.raced = True
                    target = site / path
                    posts = json.loads(target.read_text(encoding="utf-8"))
                    posts.append(dict(posts[0], id="99", slug="editor-added", title="Editor added"))
                    target.write_text(json.dumps(posts, indent=2), encoding="utf-8")
                    raise Conflict(path)
                return super().write(path, text, version, message)

        state = State(self.tmp / "data/state.json")
        self.pipeline(settings, state, None, store=RacingStore(site)).run()
        slugs = [p["slug"] for p in self.posts()]
        self.assertIn("editor-added", slugs)
        self.assertEqual(len(slugs), 13)

    def test_stories_pruned_by_retention_are_not_announced(self):
        settings = self.settings(MAX_NEWS_POSTS="2", TELEGRAM_WAIT_FOR_SITE="false")
        telegram = FakeTelegram()
        state = State(self.tmp / "data/state.json")
        result = self.pipeline(settings, state, telegram).run()
        newswire = [p["id"] for p in self.posts() if p["id"].startswith("nw-")]
        self.assertEqual(len(newswire), 2)
        self.assertEqual(sorted(p["id"] for p in result.published), sorted(newswire))
        self.assertEqual(len(telegram.sent), 2)
        self.assertTrue((self.tmp / "data/state.json").exists())
        self.assertEqual(len(state.seen), 4)  # pruned stories are not picked again next run

    def test_run_lock_blocks_overlap(self):
        lock_path = self.tmp / "data/bot.lock"
        with RunLock(lock_path):
            with self.assertRaises(LockBusy):
                RunLock(lock_path).__enter__()
        self.assertFalse(lock_path.exists())


if __name__ == "__main__":
    unittest.main()
