"""The blind moment (the page ``attentionblink``): two digits in a fast row of letters, and why the second one is missed.

Letters change ten times a second in one place, two digits among them. Who has caught the first one often misses the second if it
comes some 200 to 500 ms later, not if it comes at once and not if it comes much later: the *attentional blink* (J. E. Raymond,
K. L. Shapiro and K. M. Arnell, *J. Exp. Psychol. Hum. Percept. Perform.* 18 (1992) 849, abstract; M. M. Chun and M. C. Potter,
the same journal 21 (1995) 109, abstract).

**The measurement** (:data:`MEASURED`). M. Grassi, C. Crotti, D. Giofrè, I. Boedker and E. Toffalini, "Two replications of Raymond,
Shapiro, and Arnell (1992), The Attentional Blink", *Behavior Research Methods* 53 (2021) 656, 10.3758/s13428-020-01457-6 (open
access, CC BY 4.0), Table 2: 98 people in Padua and 29 in Liverpool named the one white letter of a black row and said whether an X
came after it. Half of the first group saw a letter every 85.71 ms, half every 100 ms: 92.86 ms on average (:data:`MEASURED_PACE_MS`);
Liverpool saw one every 100 ms (:data:`SECOND_LAB_PACE_MS`). The control named no white letter and looked for the X alone; it found it in 74.5 % of the rows, whatever the gap (:data:`ALONE`).

**The model** (:func:`figures`) is this page's own, in the shape of Chun and Potter's two stages: every item leaves a trace, but to
be kept it has to pass a second stage that takes one thing at a time.

* The first digit keeps that stage *busy* for ``busy_ms``. The second one, ``t`` after it, waits what is left of that.
* While it waits, the letters after it overwrite its trace: what is left falls as ``e^(−wait/fade_ms)``.
* The stage's door does not shut at once: with the share ``e^(−(t/DOOR_MS)²)`` the second digit still goes in with the first.

``seen = ALONE·(slip + (1 − slip)·left)``. The three times (120, 600 and 420 ms) are fitted to the first group's eight values by least
squares, on a grid of 10 ms for the stage's two and 5 ms for the door; the second group was not used, and there the model is further off:
6.8 percentage points against 2.6.

**The visitor's test** (:func:`session`, :func:`tally`): seeded rows of letters with two digits, the second 1, 3 or 8 items after the
first, and for each gap how often the second was named among the rows whose first was; :func:`span` is Wilson's interval for it.

**Left out:** what makes one digit easier than another, practice, tiredness, how much people differ, the digits' order (at gap 1 it is
often reversed; the page takes either), and the other explanation, in which the item after the first target slams a brake on.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: How long the second stage's door stays open behind the first target, ms.
DOOR_MS = 120.0
#: The share found by those who looked for the second target alone: the first group's eight means, averaged.
ALONE = 0.745
#: Every how many ms the first group saw a letter, on average: 85.71 for one half, 100 for the other.
MEASURED_PACE_MS = 650 / 7
#: The second group's screen: 60 Hz for everyone.
SECOND_LAB_PACE_MS = 100.0
#: Grassi et al. 2021, Table 2, the X 1 to 8 letters after the white one: Padua's two conditions, then Liverpool's with both tasks.
MEASURED: dict[str, tuple[float, ...]] = {
    "both": (0.51, 0.33, 0.33, 0.43, 0.57, 0.66, 0.70, 0.70),
    "alone": (0.79, 0.75, 0.74, 0.74, 0.75, 0.75, 0.73, 0.71),
    "second_lab": (0.46, 0.28, 0.30, 0.42, 0.54, 0.62, 0.70, 0.65),
}

#: The largest gap, as measured.
MOST_GAP = 8

#: The visitor's rows: the letters no digit looks like, and the digits no letter looks like.
LETTERS = "ACDEFHJKLMNPRTUVWXY"
DIGITS = "23456789"
#: The second digit so many signs after the first: at once, in the dip, and after it.
GAPS = (1, 3, 8)
#: Letters before the first digit, at least and at most, and after the second.
BEFORE = (5, 9)
AFTER = 4
#: How many rows a run may have: as many for every gap.
COUNTS = (24, 48)
#: Wilson's interval at 95 %.
Z = 1.96


@dataclass(frozen=True)
class Setup:
    """The model's row: ms from sign to sign, how many signs after the first digit the second comes, how long the first keeps the
    second stage busy, and in which time a waiting trace falls to 1/e."""

    pace_ms: float = 100.0
    gap: int = 3
    busy_ms: float = 600.0
    fade_ms: float = 420.0


@dataclass(frozen=True)
class Figures:
    #: The second digit comes so long after the first, and waits so long, ms.
    after_ms: float
    wait_ms: float
    #: The share that slips in with the first, and what is left of a trace that had to wait.
    slip: float
    left: float
    #: The share of second digits kept.
    seen: float


@dataclass(frozen=True)
class Row:
    """One row of the visitor's: its signs, where the first digit stands and how many signs later the second."""

    signs: tuple[str, ...]
    first: int
    gap: int


@dataclass(frozen=True)
class Answer:
    """A row answered: its gap, and whether each digit was named."""

    gap: int
    first: bool
    second: bool


@dataclass(frozen=True)
class Tally:
    """For one gap: the rows whose first digit was named, and in how many of them the second was too."""

    gap: int
    rows: int
    both: int


def _checked(s: Setup) -> None:
    if not 60 <= s.pace_ms <= 120:
        raise ValueError("a sign every 60 to 120 ms")
    if isinstance(s.gap, bool) or not isinstance(s.gap, int) or not 1 <= s.gap <= MOST_GAP:
        raise ValueError("the second digit comes 1 to 8 signs after the first")
    if not 0 <= s.busy_ms <= 1000:
        raise ValueError("the first digit is busy for 0 to 1000 ms")
    if not 100 <= s.fade_ms <= 2000:
        raise ValueError("a trace fades in 100 to 2000 ms")


def at(after_ms: float, busy_ms: float, fade_ms: float) -> Figures:
    """The model for a second digit ``after_ms`` after the first."""
    if not after_ms >= 0:
        raise ValueError("the second digit comes after the first")
    wait_ms = max(0.0, busy_ms - after_ms)
    slip = math.exp(-((after_ms / DOOR_MS) ** 2))
    left = math.exp(-wait_ms / fade_ms)
    return Figures(after_ms=after_ms, wait_ms=wait_ms, slip=slip, left=left, seen=ALONE * (slip + (1 - slip) * left))


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    _checked(s)
    return at(s.gap * s.pace_ms, s.busy_ms, s.fade_ms)


def row(seed: int, gap: int) -> Row:
    """A seeded row: letters, none like either of the two before it, and two different digits ``gap`` apart."""
    if gap not in GAPS:
        raise ValueError("the test's gaps are 1, 3 and 8")
    first = BEFORE[0] + int(draw(seed, 0) * (BEFORE[1] - BEFORE[0] + 1))
    one = int(draw(seed, 1) * len(DIGITS))
    other = (one + 1 + int(draw(seed, 2) * (len(DIGITS) - 1))) % len(DIGITS)
    signs: list[str] = []
    for i in range(first + gap + AFTER + 1):
        if i in (first, first + gap):
            signs.append(DIGITS[one if i == first else other])
            continue
        free = [letter for letter in LETTERS if letter not in signs[-2:]]
        signs.append(free[int(draw(seed, 3 + i) * len(free))])
    return Row(signs=tuple(signs), first=first, gap=gap)


def session(seed: int, count: int) -> tuple[int, ...]:
    """A run's gaps, each as often, shuffled (Fisher-Yates)."""
    if count not in COUNTS:
        raise ValueError("a run has 24 or 48 rows")
    gaps = [GAPS[k % len(GAPS)] for k in range(count)]
    for k in range(count - 1, 0, -1):
        j = int(draw(seed, k) * (k + 1))
        gaps[k], gaps[j] = gaps[j], gaps[k]
    return tuple(gaps)


def tally(answers: Sequence[Answer]) -> tuple[Tally, ...]:
    """For every gap how often the second digit was named, among the rows whose first was."""
    out = []
    for gap in GAPS:
        caught = [a for a in answers if a.gap == gap and a.first]
        out.append(Tally(gap=gap, rows=len(caught), both=sum(a.second for a in caught)))
    return tuple(out)


def span(hits: int, rows: int) -> tuple[float, float]:
    """Wilson's 95 % interval for a share of which ``hits`` of ``rows`` were counted."""
    if not 0 <= hits <= rows or rows < 1:
        raise ValueError("so many hits of at least one row")
    p = hits / rows
    middle = p + Z * Z / (2 * rows)
    half = Z * math.sqrt(p * (1 - p) / rows + Z * Z / (4 * rows * rows))
    whole = 1 + Z * Z / rows
    return max(0.0, (middle - half) / whole), min(1.0, (middle + half) / whole)
