import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

BOT_DIR = Path(__file__).resolve().parent.parent
SITE_DIR = BOT_DIR.parent
sys.path.insert(0, str(BOT_DIR))

from hushpip_bot.feeds import FeedItem, load_feeds, normalize_link, parse_feed  # noqa: E402
from hushpip_bot.posts import build_post, dump_posts, merge_posts, validate_post  # noqa: E402
from hushpip_bot.sentiment import sentiment  # noqa: E402
from hushpip_bot.telegram import CAPTION_LIMIT, format_message, hashtag  # noqa: E402
from hushpip_bot.text import sentences, slugify, strip_html  # noqa: E402

NOW = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)
CATEGORIES = {c["name"] for c in json.loads((SITE_DIR / "src/data/categories.json").read_text(encoding="utf-8"))}
AUTHORS = {a["id"] for a in json.loads((SITE_DIR / "src/data/authors.json").read_text(encoding="utf-8"))}

RSS = b"""<?xml version="1.0"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><title>Example</title>
<item>
  <title><![CDATA[Bitcoin rallies as ETF inflows surge]]></title>
  <link>https://example.com/news/btc-rally?utm_source=rss&amp;id=7</link>
  <pubDate>Thu, 10 Dec 2026 10:30:00 +0000</pubDate>
  <description><![CDATA[<p>Bitcoin climbed 4% on Thursday. Analysts pointed to record ETF inflows this week. Traders now watch the Fed decision closely.</p><p>The post Bitcoin rallies appeared first on Example.</p>]]></description>
  <media:content url="https://cdn.example.com/btc.jpg" medium="image"/>
</item>
<item>
  <title>Pi Network opens mainnet migration window</title>
  <link>https://example.com/news/pi</link>
  <pubDate>Thu, 10 Dec 2026 09:00:00 GMT</pubDate>
  <description>Short.</description>
  <content:encoded><![CDATA[<p>Pi Network said pioneers can migrate balances starting next week. <img src="https://cdn.example.com/pi.png"></p>]]></content:encoded>
</item>
<item><title>No link item</title></item>
</channel></rss>"""

ATOM = b"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom example</title>
  <entry>
    <title>Dollar slides after weak jobs data</title>
    <link rel="alternate" href="https://atom.example.com/usd"/>
    <updated>2026-12-10T08:15:00Z</updated>
    <summary>The US dollar fell against major peers after payrolls missed forecasts by a wide margin.</summary>
  </entry>
</feed>"""

GOOGLE = b"""<rss version="2.0"><channel><item>
  <title>Monero miners shift hashrate - CoinDesk</title>
  <link>https://news.google.com/rss/articles/abc</link>
  <pubDate>Thu, 10 Dec 2026 07:00:00 GMT</pubDate>
  <description>&lt;a href="x"&gt;Monero miners shift hashrate&lt;/a&gt;</description>
  <source url="https://www.coindesk.com">CoinDesk</source>
</item></channel></rss>"""

CRYPTO_FEED = {
    "name": "Example",
    "url": "https://example.com/rss",
    "category": "Crypto",
    "routes": [{"category": "Pi Network", "keywords": ["Pi Network"]}],
}


def item(**overrides) -> FeedItem:
    base = dict(
        title="Bitcoin rallies as ETF inflows surge",
        link="https://example.com/news/btc-rally",
        summary="Bitcoin climbed 4% on Thursday. Analysts pointed to record ETF inflows this week. Traders now watch the Fed decision closely.",
        published=NOW - timedelta(hours=1),
        source="Example",
        category="Crypto",
        image="https://cdn.example.com/btc.jpg",
    )
    base.update(overrides)
    return FeedItem(**base)


class FeedParsingTest(unittest.TestCase):
    def test_rss_items_with_images_routes_and_cleanup(self):
        items = parse_feed(RSS, CRYPTO_FEED)
        self.assertEqual(len(items), 2)
        btc, pi = items
        self.assertEqual(btc.link, "https://example.com/news/btc-rally?id=7")
        self.assertEqual(btc.image, "https://cdn.example.com/btc.jpg")
        self.assertEqual(btc.category, "Crypto")
        self.assertNotIn("appeared first", btc.summary)
        self.assertEqual(btc.published, datetime(2026, 12, 10, 10, 30, tzinfo=timezone.utc))
        self.assertEqual(pi.category, "Pi Network")
        self.assertEqual(pi.image, "https://cdn.example.com/pi.png")
        self.assertIn("migrate balances", pi.summary)

    def test_atom_entries(self):
        [entry] = parse_feed(ATOM, {"name": "Atom", "url": "https://a", "category": "Forex"})
        self.assertEqual(entry.link, "https://atom.example.com/usd")
        self.assertEqual(entry.published, datetime(2026, 12, 10, 8, 15, tzinfo=timezone.utc))
        self.assertIsNone(entry.image)

    def test_google_news_publisher_is_credited(self):
        [entry] = parse_feed(GOOGLE, {"name": "Google", "url": "https://g", "category": "Monero Mining"})
        self.assertEqual(entry.title, "Monero miners shift hashrate")
        self.assertEqual(entry.source, "CoinDesk")
        self.assertEqual(entry.summary, "")

    def test_summary_starting_with_headline_words_is_kept(self):
        feed = b"""<rss version="2.0"><channel><item>
  <title>Bitcoin rises</title>
  <link>https://x.example/btc</link>
  <description>Bitcoin rises sharply after ETF inflows hit a record on Thursday.</description>
</item><item>
  <title>Gold slips</title>
  <link>https://x.example/gold</link>
  <description>Gold slips: traders book profits ahead of the Fed decision this week.</description>
</item></channel></rss>"""
        btc, gold = parse_feed(feed, {"name": "X", "url": "https://x", "category": "Investing"})
        self.assertEqual(btc.summary, "Bitcoin rises sharply after ETF inflows hit a record on Thursday.")
        self.assertEqual(gold.summary, "traders book profits ahead of the Fed decision this week.")

    def test_feed_without_category_keeps_only_routed_headlines(self):
        feed = dict(CRYPTO_FEED, category=None)
        self.assertEqual([i.category for i in parse_feed(RSS, feed)], ["Pi Network"])

    def test_shipped_feeds_use_site_categories(self):
        feeds = load_feeds(BOT_DIR / "feeds.json", CATEGORIES)
        self.assertGreaterEqual(len(feeds), 5)

    def test_unknown_category_is_rejected(self):
        tmp = BOT_DIR / "tests" / "_bad_feeds.json"
        tmp.write_text(json.dumps({"feeds": [{"name": "x", "url": "https://x", "category": "Stocks"}]}), encoding="utf-8")
        try:
            with self.assertRaises(ValueError):
                load_feeds(tmp, CATEGORIES)
        finally:
            tmp.unlink()

    def test_normalize_link_drops_tracking(self):
        self.assertEqual(normalize_link("https://a.com/x?utm_medium=rss&b=1#frag"), "https://a.com/x?b=1")


class TextTest(unittest.TestCase):
    def test_helpers(self):
        self.assertEqual(strip_html("<p>A &amp; B</p><script>x()</script>"), "A & B")
        self.assertEqual(slugify("Bitcoin’s €100k moment — what now?"), "bitcoins-100k-moment-what-now")
        self.assertEqual(len(sentences("One short. This sentence is long enough to count. Another sentence that also counts!")), 2)
        self.assertEqual(sentiment("Bitcoin rallies to record"), "Bullish")
        self.assertEqual(sentiment("Stocks tumble after hack"), "Bearish")
        self.assertEqual(sentiment("Fed holds rates"), "Neutral")


class PostBuildingTest(unittest.TestCase):
    def test_post_matches_site_schema(self):
        post = build_post(item(), now=NOW, taken_slugs=set(), image_url="https://cdn.example.com/btc.jpg")
        validate_post(post, CATEGORIES, AUTHORS)
        self.assertEqual(post["slug"], "bitcoin-rallies-as-etf-inflows-surge")
        self.assertEqual(post["author"], "newswire")
        self.assertEqual(post["publishDate"], "2026-12-10T11:00:00Z")
        self.assertEqual(len(post["keyTakeaways"]), 3)
        self.assertEqual(post["sentiment"], "Bullish")
        self.assertIn("](https://example.com/news/btc-rally)", post["content"])
        self.assertFalse(post["featured"])

    def test_thin_items_get_distinct_takeaways_and_fallback_image(self):
        post = build_post(item(summary="", image=None, category="Forex"), now=NOW, taken_slugs=set(), image_url=None)
        validate_post(post, CATEGORIES, AUTHORS)
        self.assertEqual(post["summary"], post["title"])
        self.assertEqual(post["imageUrl"], "trading.jpg")
        self.assertEqual(len(set(post["keyTakeaways"])), 3)

    def test_slug_collision_and_future_dates(self):
        post = build_post(
            item(published=NOW + timedelta(days=1)),
            now=NOW,
            taken_slugs={"bitcoin-rallies-as-etf-inflows-surge"},
            image_url="http://insecure.example.com/x.jpg",
        )
        self.assertRegex(post["slug"], r"^bitcoin-rallies-as-etf-inflows-surge-[0-9a-f]{6}$")
        self.assertEqual(post["publishDate"], "2026-12-10T12:00:00Z")
        self.assertEqual(post["imageUrl"], "bitcoin-market.png")

    def test_markdown_in_feed_text_is_escaped(self):
        post = build_post(item(summary="# Not a heading [link](javascript:x) *bold*"), now=NOW, taken_slugs=set(), image_url=None)
        self.assertTrue(post["content"].startswith(r"\# Not a heading \[link\]"))

    def test_validation_rejects_bad_posts(self):
        post = build_post(item(), now=NOW, taken_slugs=set(), image_url=None)
        for field, value in (("category", "Stocks"), ("keyTakeaways", ["a", "b"]), ("slug", "Bad Slug"), ("imageUrl", "http://x")):
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate_post(dict(post, **{field: value}), CATEGORIES, AUTHORS)

    def test_merge_prunes_only_old_newswire_posts(self):
        editorial = {"id": "1", "author": "editorial", "publishDate": "2020-01-01T00:00:00Z"}
        news = [
            {"id": f"nw-{i:012d}", "author": "newswire", "publishDate": f"2026-12-0{i}T00:00:00Z"} for i in range(1, 5)
        ]
        merged = merge_posts([editorial] + news[:3], [news[3], news[0]], max_news=2)
        self.assertEqual([p["id"] for p in merged], ["1", "nw-000000000003", "nw-000000000004"])

    def test_dump_keeps_site_file_format(self):
        text = (SITE_DIR / "src/data/posts.json").read_text(encoding="utf-8").replace("\r\n", "\n")
        self.assertEqual(dump_posts(json.loads(text)), text)


class TelegramFormatTest(unittest.TestCase):
    def test_caption_fits_and_escapes(self):
        post = build_post(item(title="S&P <500> jumps", summary="Long " * 600 + "end."), now=NOW, taken_slugs=set(), image_url=None)
        message = format_message(post, "https://hushpip.example/post/x", CAPTION_LIMIT)
        self.assertLessEqual(len(message), CAPTION_LIMIT)
        self.assertIn("<b>S&amp;P &lt;500&gt; jumps</b>", message)
        self.assertIn('href="https://hushpip.example/post/x">Read on HushPip', message)
        self.assertIn("#Crypto", message)
        self.assertEqual(hashtag("Budgeting & Apps"), "#BudgetingApps")


if __name__ == "__main__":
    unittest.main()
