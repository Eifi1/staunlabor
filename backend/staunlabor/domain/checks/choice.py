"""More keys, more thinking time, checked: the least-squares line through the reaction times
Sleimen-Malkoun, Temprado and Berton print in their Table 1 against the slopes and the start they print
beside it; Shannon's entropy of an uneven pair against English Wikipedia's worked example; and the line's
time at eight lamps against the law as the paper writes it, with its pilot's numbers.

Read on 2026-12-24: the paper at Europe PMC (open, CC BY), Wikipedia's "Entropy (information theory)".
Hick 1952 and Hyman 1953 themselves were not to be had and are not quoted.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reaction_choice as engine

_PAPER = (
    "R. Sleimen-Malkoun, J.-J. Temprado, E. Berton, “Age-related dedifferentiation of cognitive and motor slowing: "
    "insight from the comparison of Hick–Hyman and Fitts' laws”, Frontiers in Aging Neuroscience 5 (2013) 62, "
)
_URL = "https://doi.org/10.3389/fnagi.2013.00062"
_ALL = Source(
    cite=_PAPER + "Results, Efficiency functions",
    url=_URL,
    quote="The EF of older participants showed a significantly steeper slope (134.9 vs. 76.9, p < 0.001) and a "
    "greater intercept (396.5 vs. 316.7, p < 0.01) compared to those observed for young participants",
)
_SHORT = Source(
    cite=_PAPER + "Results, Efficiency functions",
    url=_URL,
    quote="The exclusion of ID4 increased the slope of the young's EF but it remained significantly inferior to the "
    "older one (89 and 134.9, respectively, p < 0.001).",
)
_LAW = Source(
    cite=_PAPER + "Introduction",
    url=_URL,
    quote="Hick (1952) and Hyman (1953) showed that RT is linearly related to ID according to the following relation: "
    "RT = a + b × ID, with a and b as constants.",
)
_INDEX = Source(
    cite=_PAPER + "Introduction",
    url=_URL,
    quote="the index of difficulty (ID = Log₂ Na, ID is in bit, with Na being the number of alternatives) "
    "quantifies the amount of information (in bit) to be processed to produce a correct response",
)
_COIN = Source(
    cite="Wikipedia, “Entropy (information theory)”, §Example",
    url="https://en.wikipedia.org/wiki/Entropy_(information_theory)",
    quote="For example, if p = 0.7, then H(X) = −p log₂ p − q log₂ q = −0.7 log₂(0.7) − 0.3 log₂(0.3) "
    "≈ −0.7·(−0.515) − 0.3·(−1.737) = 0.8816 < 1.",
)

#: The model set to the lines of the young and the older adults, and of the young without 16 lamps.
_YOUNG = engine.Chooser(lamps=16, start_ms=317.0, bit_ms=76.9)
_THREE_BITS = engine.Chooser(lamps=8, start_ms=304.7, bit_ms=89.2)
_OLDER = engine.Chooser(lamps=16, start_ms=396.6, bit_ms=134.8)
#: Two lamps, one of them seven times in ten; the page's start.
_COIN_LAMPS = engine.Chooser(lamps=2, lean=0.4)
_START = engine.Chooser()


def _setting(c: engine.Chooser) -> dict[str, float | str]:
    return {"lamps": c.lamps, "lean": c.lean, "start_ms": c.start_ms, "bit_ms": c.bit_ms}


CASES: tuple[Case, ...] = (
    Case(
        key="young",
        unit="ms/bit",
        expected=lambda: 76.9,
        measured=lambda: engine.fit(engine.MEASURED_LAMPS, engine.YOUNG_MS).bit_ms,
        tolerance=1e-3,
        sources=(_ALL,),
        setting=_setting(_YOUNG),
    ),
    Case(
        key="short",
        unit="ms/bit",
        expected=lambda: 89.0,
        measured=lambda: engine.fit(engine.COUNTS, engine.YOUNG_MS[:4]).bit_ms,
        # The paper gives this slope to the whole millisecond.
        tolerance=0.006,
        sources=(_SHORT,),
        setting=_setting(_THREE_BITS),
    ),
    Case(
        key="older",
        unit="ms",
        expected=lambda: 396.5,
        measured=lambda: engine.fit(engine.MEASURED_LAMPS, engine.OLDER_MS).start_ms,
        tolerance=1e-3,
        sources=(_ALL,),
        setting=_setting(_OLDER),
    ),
    Case(
        key="coin",
        unit="bit",
        expected=lambda: 0.8816,
        measured=lambda: engine.figures(_COIN_LAMPS).bits,
        # The example rounds its logarithms to three places.
        tolerance=1e-3,
        sources=(_COIN,),
        setting=_setting(_COIN_LAMPS),
    ),
    Case(
        key="eight",
        unit="ms",
        # Eight lamps are three doublings of one.
        expected=lambda: 300 + 31 * 3,
        measured=lambda: engine.figures(_START).time_ms,
        tolerance=1e-9,
        sources=(_LAW, _INDEX),
        setting=_setting(_START),
        derived=True,
    ),
)
