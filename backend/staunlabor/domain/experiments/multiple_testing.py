"""Twenty tests, one hit (the page ``twentytests``): sweets of many colours are tested for whether they make people react faster. None
does, yet the more colours are tested, the surer one of them looks as if it did.

**One test.** :data:`PEOPLE` people eat a sweet of one colour, as many others eat none, and the mean reaction times are compared. A
person's time scatters by :data:`SPREAD_MS`, so by chance alone the difference of the two means is normally distributed about naught with
the spread ``s = σ·√(2/n)``, here 8 ms (Wikipedia, "Variance": the variances of independent means add). A test calls a hit what lies
beyond the line that chance passes, up or down, in a share ``α`` of all tests: ``s`` times 1.96 at 5 % (Wikipedia, "97.5th percentile
point").

**Many tests.** With ``m`` colours, each tested on people of its own, at least one hit comes with the chance ``1 − (1 − α)^m``
(Wikipedia, "Multiple comparisons problem"), and there are ``m·α`` on average. **Bonferroni's correction** puts the line where a single
test is passed by chance in ``α/m`` ("Bonferroni correction"); then at least one hit comes in fewer than ``α`` of the studies, but a colour
that did work is overlooked more often (:data:`EFFECT_MS`).

**Again.** Every colour has a second test on new people, drawn with the first; a hit is confirmed if the second difference lies beyond the
same line on the same side.

**The people, the scatter and the effect are the page's own inventions**: nobody was tested. The differences are drawn directly from the
bell curve, not person by person (Mulberry32, so that the browser draws the same, and the method of Box and Muller).

**What it leaves out**: tests that share people or measurements, whose hits come together; a scatter that has to be estimated from the
people themselves; milder corrections (Holm, the false discovery rate); and stopping as soon as a hit is there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from statistics import NormalDist

#: So many people eat a sweet, and as many none, for every colour. Invented.
PEOPLE = 50
#: How much a person's reaction time scatters, ms. Invented.
SPREAD_MS = 40.0
#: By so much a colour that did work would make people faster, ms: big enough that a test at 5 % finds it four times in five. Invented.
EFFECT_MS = 22.4
#: How many colours can be tested, and in what share of its tests chance may pass the line, %.
TESTS = (1, 100)
LEVELS = (10, 5, 1)
#: The highest seed; the studies come in lots of a hundred seeds.
MOST_SEED = 9999
LOT = 100
_BELL = NormalDist()


@dataclass(frozen=True)
class Setup:
    """A study: how many colours, how often chance may pass the line, %, whether the line is Bonferroni's, and the draw."""

    tests: int = 20
    level_pct: int = 5
    corrected: bool = False
    #: Its one hit is the fourth colour, green; tested again, green makes people slower.
    seed: int = 7189

    def __post_init__(self) -> None:
        if self.tests != int(self.tests) or not TESTS[0] <= self.tests <= TESTS[1]:
            raise ValueError(f"{TESTS[0]} to {TESTS[1]} colours are tested, a whole number")
        if self.level_pct not in LEVELS:
            raise ValueError("chance may pass the line in 10, 5 or 1 % of the tests")
        if self.seed != int(self.seed) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass(frozen=True)
class Study:
    """What a study finds."""

    #: By how much each colour made people faster, ms, and by how much in a second test on new people.
    first_ms: tuple[float, ...]
    second_ms: tuple[float, ...]
    #: The colours beyond the line, counted from naught, and those of them that a second test confirms.
    hits: tuple[int, ...]
    held: tuple[int, ...]
    #: In how many of a hundred tests chance alone makes a difference at least as large as each hit's, up or down.
    chance_pct: tuple[float, ...]


@dataclass(frozen=True)
class RiskFigures:
    """The page's numbers for so many tests, whatever the draw."""

    #: How often chance passes the line in one test, %, and where the line is, ms.
    single_pct: float
    line_ms: float
    #: How often a study has at least one hit though nothing works, %, and how many it has on average.
    any_pct: float
    average: float
    #: How often a colour that made people faster by :data:`EFFECT_MS` would be a hit, %.
    found_pct: float


@dataclass(frozen=True)
class Lot:
    """The hundred studies the setup's own is one of."""

    #: Whether each has at least one hit; the hits of all together, and how many of them a second test confirms.
    alarmed: tuple[bool, ...]
    hits: int
    held: int


def error_ms() -> float:
    """``s = σ·√(2/n)``: how much the difference of two means scatters by chance."""
    return SPREAD_MS * math.sqrt(2 / PEOPLE)


def _single(setup: Setup) -> float:
    """The share of single tests in which chance passes the line."""
    return setup.level_pct / 100 / (setup.tests if setup.corrected else 1)


def _line_ms(single: float) -> float:
    return error_ms() * _BELL.inv_cdf(1 - single / 2)


def any_pct(tests: int, single: float) -> float:
    """``1 − (1 − α)^m``: how often at least one of so many tests is a hit by chance, %."""
    return 100 * (1 - (1 - single) ** tests)


def _drawn(tests: int, seed: int) -> list[tuple[float, float]]:
    """Every colour's two differences, ms: a pair of draws from the bell curve a colour."""
    state = seed
    even = []
    for _ in range(2 * tests):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        even.append((t ^ (t >> 14)) / 2**32)
    pairs = []
    for u, v in zip(even[::2], even[1::2], strict=True):
        far = error_ms() * math.sqrt(-2 * math.log(1 - u))
        pairs.append((far * math.cos(2 * math.pi * v), far * math.sin(2 * math.pi * v)))
    return pairs


def study(setup: Setup) -> Study:
    """What the setup's study finds; a hit is confirmed beyond the same line on the same side."""
    pairs = _drawn(setup.tests, setup.seed)
    line_ms = _line_ms(_single(setup))
    hits = tuple(i for i, (first, _) in enumerate(pairs) if abs(first) > line_ms)
    return Study(
        first_ms=tuple(first for first, _ in pairs),
        second_ms=tuple(second for _, second in pairs),
        hits=hits,
        held=tuple(i for i in hits if math.copysign(1, pairs[i][0]) * pairs[i][1] > line_ms),
        chance_pct=tuple(200 * (1 - _BELL.cdf(abs(pairs[i][0]) / error_ms())) for i in hits),
    )


def lot(setup: Setup) -> Lot:
    """The hundred studies with the seeds from the setup's full hundred on."""
    start = setup.seed - setup.seed % LOT
    studies = [study(replace(setup, seed=seed)) for seed in range(start, start + LOT)]
    return Lot(
        alarmed=tuple(bool(one.hits) for one in studies),
        hits=sum(len(one.hits) for one in studies),
        held=sum(len(one.held) for one in studies),
    )


def figures(setup: Setup) -> RiskFigures:
    """The page's numbers for so many tests with this line."""
    single = _single(setup)
    line_ms = _line_ms(single)
    s = error_ms()
    return RiskFigures(
        single_pct=100 * single,
        line_ms=line_ms,
        any_pct=any_pct(setup.tests, single),
        average=setup.tests * single,
        found_pct=100 * (1 - _BELL.cdf((line_ms - EFFECT_MS) / s) + _BELL.cdf((-line_ms - EFFECT_MS) / s)),
    )
