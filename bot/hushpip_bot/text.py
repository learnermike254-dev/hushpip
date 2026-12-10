from __future__ import annotations

import html
import re
import unicodedata
from html.parser import HTMLParser

_SKIP_TAGS = {"script", "style", "figure", "figcaption", "iframe", "noscript"}
_BLOCK_TAGS = {"p", "br", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "blockquote"}


class _TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in _SKIP_TAGS:
            self._skip += 1
        elif tag in _BLOCK_TAGS:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in _SKIP_TAGS and self._skip:
            self._skip -= 1
        elif tag in _BLOCK_TAGS:
            self.parts.append(" ")

    def handle_data(self, data):
        if not self._skip:
            self.parts.append(data)


def strip_html(value: str | None) -> str:
    if not value:
        return ""
    parser = _TextExtractor()
    parser.feed(value)
    parser.close()
    text = html.unescape("".join(parser.parts))
    return re.sub(r"\s+", " ", text).strip()


_SENTENCE_END = re.compile(r"(?<=[.!?])[\"'”’)]?\s+(?=[A-Z0-9\"'“‘(])")
_BOILERPLATE = re.compile(
    r"(appeared first on|read more|continue reading|click here|subscribe)",
    re.IGNORECASE,
)


def sentences(text: str, min_length: int = 25) -> list[str]:
    result = []
    for sentence in _SENTENCE_END.split(text):
        sentence = sentence.strip()
        if len(sentence) < min_length or _BOILERPLATE.search(sentence):
            continue
        if sentence[-1] not in ".!?\"'”’)":
            continue
        result.append(sentence)
    return result


def clean_summary(text: str) -> str:
    """Drop feed boilerplate such as "The post X appeared first on Y"."""
    text = re.split(r"\bThe post .{0,200}? appeared first on\b", text, maxsplit=1)[0]
    text = re.sub(r"\s*(\[…\]|\[\.\.\.\]|Read more\.?|Continue reading\.?)\s*$", "", text)
    return text.strip()


def truncate(text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    cut = text[: max_chars - 1]
    space = cut.rfind(" ")
    if space > max_chars * 0.6:
        cut = cut[:space]
    return cut.rstrip(" ,;:-–—") + "…"


def slugify(value: str, max_length: int = 80) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    if len(slug) > max_length:
        slug = slug[:max_length].rsplit("-", 1)[0]
    return slug or "story"


def headline_key(title: str) -> str:
    """Loose key used to spot the same headline syndicated by two feeds."""
    return slugify(title, max_length=200)
