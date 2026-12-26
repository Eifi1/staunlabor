"""The first number pulls: the page ``firstnumber``.

Whoever has just seen a number tends to estimate towards it, even where a wheel of fortune chose it. The page's model is one line:
the answer lies a share ``w`` of the way from one's own estimate to the number seen, ``w`` the *pull*.

* :func:`wheel` — the number the page's wheel stops at, 0 to 100, from a seed (Mulberry32, written again here as in
  ``serial_numbers.py``, so that a change there unchecks nothing here).
* :func:`own_pull` — a reader's own pull from what was said before the number and after it: the slope of the straight line through
  nought that fits the shifts best (least squares), so an estimate next to the number counts for little.
* :func:`index` — two groups' pull from their medians alone, the anchoring index of K. E. Jacowitz and D. Kahneman, "Measures of
  Anchoring in Estimation Tasks", Personality and Social Psychology Bulletin 21, 1995 (its formula as a class's replication prints
  it; the article itself was not read), and :func:`unprompted`, what the groups would say without a number, if the pull is one line.
* :func:`groups` — two groups of invented people drawn from a seed, each shown another number.
* :data:`WHEEL` — A. Tversky and D. Kahneman's wheel of fortune of 1974, as P. Teovanović, L. Lazarević and I. Žeželj quote it
  ("Individual Differences in Anchoring Effect", Europe's Journal of Psychology 15, 2019, doi 10.5964/ejop.v15i1.1691).
* :data:`CHANGES`, :func:`measured` — their own table 1: 236 students estimated, were shown a number made from their own estimate,
  and estimated again. Their changes were cut to between nought and the number.
* :data:`DIE` — K. Ioannidis, T. Offerman and R. Sloof, "On the effect of anchoring on valuations when the anchor is transparently
  uninformative" (Tinbergen discussion paper 2019-074/I, revised 2020): a price thrown with a die moved nobody's price for a bottle
  of wine.

Left out: why the pull is there (its causes are disputed), that it levels off for far numbers (``measured`` shows it, the model does
not have it), that it is stronger upwards, and that people differ in it. The invented people's own estimates (their middle and
spread) are the page's, not measured.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The questions of the page's own try, each asking for a per cent, and what is true, rounded: 54 of the 193 members of the United
#: Nations; forest on the land; 2 · 27 + 2 · 26 of about 206 bones; the northern hemisphere's share of the land.
TRUTHS = {"africa": 28, "forest": 32, "bones": 51, "north": 67}
#: The low and the high number of 1974, and the estimates of the group that saw each.
WHEEL = (10, 65, 25, 45)
#: The die: how many took part, how far the asked price moved for one euro more on the die, and that figure's standard error.
DIE = (316, 0.019, 0.061)
#: How many students answered twice.
STUDENTS = 236
#: The number's distance from one's own estimate, per cent of it, and the mean change of the estimate for three questions each.
CHANGES = (
    (-80, (-33.43, -24.14, -20.96)),
    (-60, (-24.45, -25.0, -24.67)),
    (-40, (-16.13, -17.65, -17.06)),
    (-20, (-4.45, -5.8, -7.33)),
    (20, (11.49, 12.59, 8.6)),
    (40, (14.32, 23.85, 25.87)),
    (60, (35.03, 25.21, 34.04)),
    (80, (34.62, 41.38, 24.7)),
)
SIDES = ("both", "above", "below")

#: The invented people's own estimates: a bell curve's middle and spread, cut to 0 to 100. The middle is what 1974's two groups lead
#: back to (:func:`unprompted`), the spread is assumed.
OWN_MIDDLE = 34.0
OWN_SPREAD = 15.0
#: The page's sliders.
LOW_MOST = 40
HIGH_LEAST = 60
PULL_MOST = 90
PEOPLE_LEAST = 10
PEOPLE_MOST = 500
#: The bars the answers are counted in, from 0 to 100.
BINS = 20


@dataclass(frozen=True)
class Setup:
    """The page's start: the seed of the wheel and of the invented people, how many are in each group, the low and the high number,
    and the pull, per cent. The seed is the year of the wheel of fortune."""

    seed: int = 1974
    people: int = 100
    low: int = 10
    high: int = 65
    pull_pct: float = 36.0


@dataclass(frozen=True)
class Group:
    """One group's answers counted in bars, and their median."""

    bars: list[int]
    median: float


@dataclass(frozen=True)
class Groups:
    """Both groups, the pull their medians show, and what they lead back to without a number (none where the line misses 0 to 100)."""

    low: Group
    high: Group
    index: float
    unprompted: float | None


@dataclass(frozen=True)
class Step:
    """One distance of the students' table: the number's distance and the mean change, per cent of the first estimate, and the
    change as a share of the distance."""

    distance: int
    change: float
    share: float


@dataclass(frozen=True)
class Measured:
    """The students' table on one side or both, and the mean size of all changes there."""

    steps: list[Step]
    mean: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def wheel(seed: int, question: int) -> int:
    """Where the wheel stops for the question counted from 0: 0 to 100, each as likely as any other."""
    return math.floor(101 * _draw(seed, question))


def answer(own: float, number: float, pull: float) -> float:
    """The model: a share ``pull`` of the way from one's own estimate to the number seen."""
    return own + pull * (number - own)


def own_pull(rows: Sequence[tuple[float, float, float]]) -> float | None:
    """The pull in ``rows`` of first estimate, number seen and second estimate; none if every number was the first estimate."""
    if any(not 0 <= value <= 100 for row in rows for value in row):
        raise ValueError("estimates and numbers of 0 to 100")
    ways = sum((number - first) ** 2 for first, number, _ in rows)
    if ways == 0:
        return None
    return sum((second - first) * (number - first) for first, number, second in rows) / ways


def index(low: float, high: float, median_low: float, median_high: float) -> float:
    """The anchoring index: how far the medians lie apart, as a share of how far the numbers do."""
    return (median_high - median_low) / (high - low)


def unprompted(low: float, high: float, median_low: float, median_high: float) -> float | None:
    """The estimate that a number would leave as it is, by the straight line through both groups; none outside 0 to 100."""
    pull = index(low, high, median_low, median_high)
    if pull >= 1:
        return None
    own = (median_low - pull * low) / (1 - pull)
    return own if 0 <= own <= 100 else None


def _group(setup: Setup, which: int, number: int) -> Group:
    answers = []
    for person in range(setup.people):
        at = 2 * (2 * person + which)
        # Box and Muller's way from two even draws to one of a bell curve; the draws before are kept when people are added.
        far = math.sqrt(-2 * math.log(1 - _draw(setup.seed, at)))
        own = OWN_MIDDLE + OWN_SPREAD * far * math.cos(2 * math.pi * _draw(setup.seed, at + 1))
        answers.append(answer(min(100.0, max(0.0, own)), number, setup.pull_pct / 100))
    answers.sort()
    bars = [0] * BINS
    for value in answers:
        bars[min(BINS - 1, math.floor(value * BINS / 100))] += 1
    half = setup.people // 2
    median = answers[half] if setup.people % 2 else (answers[half - 1] + answers[half]) / 2
    return Group(bars, median)


def groups(setup: Setup) -> Groups:
    """Two groups of invented people, one shown the low number, the other the high one."""
    if not (0 <= setup.low <= LOW_MOST and HIGH_LEAST <= setup.high <= 100):
        raise ValueError(f"a low number of 0 to {LOW_MOST} and a high one of {HIGH_LEAST} to 100")
    if not 0 <= setup.pull_pct <= PULL_MOST:
        raise ValueError(f"a pull of 0 to {PULL_MOST} per cent")
    if not (PEOPLE_LEAST <= setup.people <= PEOPLE_MOST and setup.people == int(setup.people)):
        raise ValueError(f"{PEOPLE_LEAST} to {PEOPLE_MOST} people a group")
    low, high = _group(setup, 0, setup.low), _group(setup, 1, setup.high)
    shown = (setup.low, setup.high, low.median, high.median)
    return Groups(low, high, index(*shown), unprompted(*shown))


def measured(side: str) -> Measured:
    """The students' changes for numbers above their estimate, below it, or both."""
    if side not in SIDES:
        raise ValueError(f"a side of {', '.join(SIDES)}")
    rows = [(d, c) for d, c in CHANGES if side == "both" or (d > 0) == (side == "above")]
    steps = [Step(d, sum(c) / len(c), sum(c) / len(c) / d) for d, c in rows]
    return Measured(steps, sum(abs(step.change) for step in steps) / len(steps))
