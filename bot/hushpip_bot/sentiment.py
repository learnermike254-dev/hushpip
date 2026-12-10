from __future__ import annotations

import re

_BULLISH = {
    "surge", "surges", "surged", "soar", "soars", "soared", "rally", "rallies", "rallied",
    "jump", "jumps", "jumped", "gain", "gains", "gained", "rise", "rises", "rose", "climb",
    "climbs", "climbed", "record", "bullish", "rebound", "rebounds", "upgrade", "breakout",
    "advance", "advances", "strengthens", "approves", "approved", "inflows",
}
_BEARISH = {
    "plunge", "plunges", "plunged", "crash", "crashes", "crashed", "drop", "drops", "dropped",
    "fall", "falls", "fell", "slump", "slumps", "slumped", "sink", "sinks", "sank", "tumble",
    "tumbles", "tumbled", "slide", "slides", "bearish", "selloff", "sell-off", "losses",
    "downgrade", "hack", "hacked", "exploit", "lawsuit", "ban", "bans", "outflows", "weakens",
    "fraud", "liquidations", "recession",
}


def sentiment(text: str) -> str:
    """Keyword tally used to tag a headline; it is a label, not analysis."""
    words = re.findall(r"[a-z][a-z-]*", text.lower())
    score = sum(w in _BULLISH for w in words) - sum(w in _BEARISH for w in words)
    if score > 0:
        return "Bullish"
    if score < 0:
        return "Bearish"
    return "Neutral"
