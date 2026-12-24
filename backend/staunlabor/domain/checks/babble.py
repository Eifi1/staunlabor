"""The text nobody wrote, checked: how much a letter leaves open where all 27 signs are alike,
where the letters come as often as in English and where the one before is known, each against
Shannon's figure; how often the e comes; and two counts by hand on one short word.

The task's references were written from memory. What did not hold: Hayes's readable account of
Markov's count (American Scientist, 2013) stands behind a challenge for browsers and was not
read; IEEE Spectrum's gives the counts, from which the two shares 0.128 and 0.663 follow.
Shannon's 4.76 for 27 equal signs is log₂ 27 = 4.755, rounded up. His tables rest on far more
text than four fairy tales of 36,000 signs: with two letters known he has 3.1 bits and the tales
2.3, since a short text has seen each pair too seldom. So no check goes beyond one letter.

The page runs the browser port (``simulate/babble.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import letter_babble as engine

_TABLE = Source(
    cite="C. E. Shannon, “Prediction and Entropy of Printed English”, Bell System Technical Journal 30 (1951), p. 54",
    url="https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf",
    quote="27 letter 4.76 4.03 3.32 3.1 2.14",
)
_SERIES = "C. E. Shannon, “A Mathematical Theory of Communication”, Bell System Technical Journal 27 (1948), "
_HARVARD = "https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf"
_FIRST = Source(
    cite=f"{_SERIES}§2",
    url=_HARVARD,
    quote="Thus, in the first-order approximation to English, E is chosen with probability .12 (its frequency in "
    "normal English) and W with probability .02, but there is no influence between adjacent letters",
)
_SECOND = Source(
    cite=f"{_SERIES}§2",
    url=_HARVARD,
    quote="After a letter is chosen, the next one is chosen in accordance with the frequencies with which the "
    "various letters follow the first one.",
)
_THIRD = Source(
    cite=f"{_SERIES}§2",
    url=_HARVARD,
    quote="Each letter is chosen with probabilities which depend on the preceding two letters.",
)


def _bits(text: str, order: int) -> float:
    return engine.spread(text, order).bits


def _share_of_e() -> float:
    """Among the letters: Shannon's .12 is the e's share of these, spaces not counted."""
    counts = engine.followers("english", 1)[""]
    return 100 * counts["e"] / (sum(counts.values()) - counts[" "])


CASES: tuple[Case, ...] = (
    Case(
        key="even",
        unit="bit",
        expected=lambda: 4.76,
        measured=lambda: _bits("english", 0),
        tolerance=0.002,
        sources=(_TABLE,),
        setting={"text": "english", "order": 0},
    ),
    Case(
        key="letters",
        unit="bit",
        expected=lambda: 4.03,
        measured=lambda: _bits("english", 1),
        tolerance=0.01,
        sources=(_TABLE,),
        setting={"text": "english", "order": 1},
    ),
    Case(
        key="pairs",
        unit="bit",
        expected=lambda: 3.32,
        measured=lambda: _bits("english", 2),
        tolerance=0.08,
        sources=(_TABLE,),
        setting={"text": "english", "order": 2},
    ),
    Case(
        key="e",
        unit="%",
        expected=lambda: 12.0,
        measured=_share_of_e,
        tolerance=0.15,
        sources=(_FIRST,),
        setting={"text": "english", "order": 1},
    ),
    Case(
        key="abra",
        unit="bit",
        expected=lambda: 5 / 12 * (2 / 5 * math.log2(5 / 2) + 3 / 5 * math.log2(5)),
        measured=lambda: _bits("abra", 2),
        tolerance=1e-9,
        sources=(_SECOND,),
        setting={"text": "abra", "order": 2},
        derived=True,
    ),
    Case(
        key="fork",
        unit="bit",
        expected=lambda: 2 / 12,
        measured=lambda: _bits("abra", 3),
        tolerance=1e-9,
        sources=(_THIRD,),
        setting={"text": "abra", "order": 3},
        derived=True,
    ),
)
