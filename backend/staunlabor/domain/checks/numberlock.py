"""The combination lock (the page ``numberlock``) against its sources: the settings of a safe lock with three numbers of 100 and
with the 40 positions that can be told apart on it, and the bound on the tries when each wheel gives itself away, all three from
M. Blaze's "Safecracking for the computer scientist"; the bits in a four-digit number, by Wikipedia's formula. Derived, from the
mean of a discrete uniform distribution: the mean tries for the whole lock, against every one of its ten thousand numbers tried
out, and for a lock that answers wheel by wheel, against the chances counted out try by try.

The task's row was written from memory and named Wikipedia's article alone. The article explains the notches and the teeth; it
has no count of the settings and nothing on what a lock gives away, so Blaze's paper was read for both, for its counting only.
His paper takes 100/1.5 once as 67 positions (300,763 settings) and once as 66 (287,496); the case takes the 66 his bound is
given for.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import combination_lock as engine

_CITE = "M. Blaze, “Safecracking for the computer scientist”, University of Pennsylvania, draft of 21 December 2004"
_URL = "https://www.mattblaze.org/papers/safelocks.pdf"

_KEYSPACE = Source(
    cite=f"{_CITE}, § 1.3.1",
    url=_URL,
    quote="Most safe and vault lock dials are divided into 100 graduations (see Figure 2), with three (or occasionally four) "
    "dialed numbers in the combination. This implies 100³ (1,000,000) possible combinations for a three number lock and 100⁴ "
    "(100,000,000) possible combinations in a four number lock.",
)
_DISTINCT = Source(
    cite=f"{_CITE}, § 1.3.1",
    url=_URL,
    quote="So although there may be 100 marked positions on the dial, there may be as few as 40 mechanically distinct positions. A "
    "three number lock would thus have between 40³ (64,000) and 67³ (300,763) effective combinations.",
)
_BOUND = Source(
    cite=f"{_CITE}, § 3.3.3",
    url=_URL,
    quote="Observe that the complexity of decoding the combination under this dominant imperfection is bounded by MN + N(N − 1) − 1 "
    "trials, where M is the number of distinct wheel positions and N is the number of wheels. On a three wheel lock with 66 "
    "distinct positions this requires at most 203 trial combinations, as opposed to M^N (287,496) under naive exhaustive search.",
)
_NOTCHES = Source(
    cite="Wikipedia, “Combination lock”, §Multiple-dial locks",
    url="https://en.wikipedia.org/wiki/Combination_lock",
    quote="The lock is secured by a pin with several teeth on it which hook into the rotating discs. When the notches in the discs "
    "align with the teeth on the pin, the lock can be opened.",
)
_MEAN = Source(
    cite="Wikipedia, “Discrete uniform distribution”, the box: mean",
    url="https://en.wikipedia.org/wiki/Discrete_uniform_distribution",
    quote="(a + b)/2",
)
_BITS = Source(
    cite="Wikipedia, “Password strength”, §Random passwords",
    url="https://en.wikipedia.org/wiki/Password_strength",
    quote="H = log₂ N^L = L log₂ N = L log N / log 2",
)

_PAGE = engine.Setup()
_SAFE = replace(_PAGE, wheels=3, positions=100)
_COARSE = replace(_PAGE, wheels=3, positions=40)
_TOLD = replace(_PAGE, wheels=3, positions=66, way="wheels")


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {"wheels": float(setup.wheels), "positions": float(setup.positions), "way": setup.way}


def _tried_out() -> float:
    """The mean tries over every number of four digits: each looked for along the engine's chances, whose rise at a try is the
    share of the numbers that open there."""
    settings = engine.figures(_PAGE).settings
    whole = [first for first, _ in engine.chances(_PAGE, range(settings + 1))]
    return sum(k * (whole[k] - whole[k - 1]) for k in range(1, settings + 1))


def _told_out() -> float:
    """The mean tries of a lock that answers wheel by wheel, from the same chances."""
    most = engine.figures(_PAGE).wheels_most
    told = [second for _, second in engine.chances(_PAGE, range(most + 1))]
    return sum(k * (told[k] - told[k - 1]) for k in range(1, most + 1))


CASES: tuple[Case, ...] = (
    Case(
        key="million",
        unit="",
        # 100 · 100 · 100, the source's 1,000,000: whole numbers, so exactly.
        expected=lambda: 1_000_000.0,
        measured=lambda: float(engine.figures(_SAFE).settings),
        tolerance=0.0,
        sources=(_KEYSPACE, _NOTCHES),
        setting=_setting(_SAFE),
    ),
    Case(
        key="coarse",
        unit="",
        # 40 · 40 · 40, the source's 64,000.
        expected=lambda: 64_000.0,
        measured=lambda: float(engine.figures(_COARSE).settings),
        tolerance=0.0,
        sources=(_DISTINCT,),
        setting=_setting(_COARSE),
    ),
    Case(
        key="told",
        unit="",
        # 66 · 3 + 3 · 2 − 1, the source's 203.
        expected=lambda: 203.0,
        measured=lambda: float(engine.figures(_TOLD).safe_most),
        tolerance=0.0,
        sources=(_BOUND,),
        setting=_setting(_TOLD),
    ),
    Case(
        key="bits",
        unit="bit",
        # 4 · log 10/log 2 = 13.2877.
        expected=lambda: 4 * math.log(10) / math.log(2),
        measured=lambda: engine.figures(_PAGE).bits,
        # The same logarithm another way: rounding only.
        tolerance=1e-12,
        sources=(_BITS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="mean_whole",
        unit="",
        # From a = 1 to b = 10⁴: 5000.5, against the engine's chances from try to try.
        expected=lambda: (1 + 10**4) / 2,
        measured=_tried_out,
        # Ten thousand differences of rounded shares.
        tolerance=1e-9,
        sources=(_MEAN,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="mean_wheels",
        unit="",
        # Four waits from 1 to 10, 5.5 each: 22, against the engine's chances from try to try.
        expected=lambda: 4 * (1 + 10) / 2,
        measured=_told_out,
        tolerance=1e-9,
        sources=(_MEAN,),
        derived=True,
        setting=_setting(replace(_PAGE, way="wheels")),
    ),
)
