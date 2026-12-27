"""The combination lock (the page ``numberlock``): notched discs on one axle, a bolt that falls only when every notch stands under
it, and what it is worth that the lock answers for all its wheels at once.

"The lock is secured by a pin with several teeth on it which hook into the rotating discs. When the notches in the discs align
with the teeth on the pin, the lock can be opened" (Wikipedia, "Combination lock"). So the lock does not know its number: the
places of the notches are the number, and all it ever says is whether they stand in line, all of them, or not.

**All at once** (``way="whole"``). ``N`` wheels with ``M`` positions each have ``K = M^N`` settings. Tried in the order of
counting, each once, a number drawn by lot opens at any of the ``K`` tries equally often: after ``(K + 1)/2`` in the mean.

**Every wheel for itself** (``way="wheels"``). A lock thought up for comparison: it says of the wheel being turned whether its
notch stands right. Then one wheel is done after another, each after 1 to ``M`` tries, all equally often: ``N·M`` tries at most,
``N(M + 1)/2`` in the mean. The settings multiply, the tries add. The chance to be done after ``k`` tries (:func:`chances`) is
counted out: the numbers whose ``N`` waits add up to ``k`` or less, over all ``K``. The wheels to come stand between two numbers
until their turn, so that none is right by accident.

**A real lock lies between the two.** M. Blaze, "Safecracking for the computer scientist" (2004), shows why: no lock is made
perfectly round, so a mechanical one gives a little of its wheels' state away, and he bounds the tries to a safe lock's number by
``M·N + N(N − 1) − 1``: 203 for three wheels of 66 positions, against 287,496 (:func:`figures`, ``safe_most``). Read here **for
the counting only**: how the state is read is not modelled, and nothing here says how to open a lock whose number one does not have.

**The number** is drawn wheel by wheel from Mulberry32, the site's generator (:func:`figures`, ``code``), every number equally
likely. People choose theirs otherwise, dates above all; that is not modelled.

**What it leaves out**: the play of the notches (a real wheel is right over a small stretch; Blaze counts as few as 40
distinguishable positions on a dial with 100 marks, which is why the positions are a slider and not the marks); the single dial
that turns all wheels of a safe one after another; numbers a maker forbids; the time a try takes, which the reader sets.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.random_walk import uniforms

#: The wheels and the positions on each that the page offers.
FEWEST_WHEELS = 2
MOST_WHEELS = 6
FEWEST_POSITIONS = 4
MOST_POSITIONS = 100
#: What the lock says after a try: open or not, or of each wheel whether it stands right.
WAYS = ("whole", "wheels")
#: Seconds a try may take.
SHORTEST_TRY_S = 0.5
LONGEST_TRY_S = 30.0


@dataclass(frozen=True)
class Setup:
    """The lock, what it says, how long a try takes, and the seed its number is drawn from."""

    wheels: int = 4
    positions: int = 10
    way: str = "whole"
    #: An assumption, and the page says so.
    try_s: float = 2.0
    #: Its first four wheels at ten positions: 5, 3, 6, 4.
    seed: int = 249

    def __post_init__(self) -> None:
        if self.wheels not in range(FEWEST_WHEELS, MOST_WHEELS + 1):
            raise ValueError(f"a lock here has {FEWEST_WHEELS} to {MOST_WHEELS} wheels")
        if self.positions not in range(FEWEST_POSITIONS, MOST_POSITIONS + 1):
            raise ValueError(f"a wheel here has {FEWEST_POSITIONS} to {MOST_POSITIONS} positions")
        if self.way not in WAYS:
            raise ValueError("a lock answers for the whole or for its wheels")
        if not SHORTEST_TRY_S <= self.try_s <= LONGEST_TRY_S:
            raise ValueError(f"a try takes {SHORTEST_TRY_S} to {LONGEST_TRY_S} s here")


@dataclass(frozen=True)
class Figures:
    """What the page shows of a lock."""

    #: The number, wheel by wheel.
    code: tuple[int, ...]
    #: K = M^N, and its binary logarithm.
    settings: int
    bits: float
    #: Tries until this number, until the mean one and at most: for all wheels at once, then for one after another.
    whole_needed: int
    whole_mean: float
    wheels_needed: int
    wheels_mean: float
    wheels_most: int
    #: Blaze's bound for a safe lock of as many wheels and positions.
    safe_most: int
    #: The mean tries' time, s.
    whole_s: float
    wheels_s: float


def _code(setup: Setup) -> tuple[int, ...]:
    return tuple(int(u * setup.positions) for u in uniforms(setup.seed, setup.wheels))


def figures(setup: Setup) -> Figures:
    """The lock's number and how many tries it is worth."""
    n, m = setup.wheels, setup.positions
    code = _code(setup)
    settings = m**n
    place = 0
    for digit in code:
        place = place * m + digit
    whole_mean = (settings + 1) / 2
    wheels_mean = n * (m + 1) / 2
    return Figures(
        code=code,
        settings=settings,
        bits=n * math.log2(m),
        whole_needed=place + 1,
        whole_mean=whole_mean,
        wheels_needed=sum(code) + n,
        wheels_mean=wheels_mean,
        wheels_most=n * m,
        safe_most=m * n + n * (n - 1) - 1,
        whole_s=whole_mean * setup.try_s,
        wheels_s=wheels_mean * setup.try_s,
    )


def dial(setup: Setup, tries: int) -> tuple[int | None, ...]:
    """What stands on the wheels at try number ``tries``, 1 to the one that opens: all wheels counted up, or one wheel after
    another, the ones to come between two numbers (None)."""
    n, m = setup.wheels, setup.positions
    shown = figures(setup)
    needed = shown.whole_needed if setup.way == "whole" else shown.wheels_needed
    if tries not in range(1, needed + 1):
        raise ValueError(f"this lock is open at try {needed}")
    if setup.way == "whole":
        return tuple((tries - 1) // m ** (n - 1 - wheel) % m for wheel in range(n))
    left = tries
    out: list[int | None] = []
    for digit in shown.code:
        if left <= 0:
            out.append(None)
        else:
            out.append(min(left - 1, digit))
            left -= digit + 1
    return tuple(out)


def chances(setup: Setup, tries: Sequence[int]) -> list[tuple[float, float]]:
    """The chance that a number drawn by lot is found within so many tries: by a lock that answers for all wheels at once, and by
    one that answers for each."""
    n, m = setup.wheels, setup.positions
    # How many numbers need exactly s tries, wheel by wheel added: ways[s].
    ways = [1]
    for _ in range(n):
        longer = [0] * (len(ways) + m)
        for total, count in enumerate(ways):
            for wait in range(1, m + 1):
                longer[total + wait] += count
        ways = longer
    done = []
    count = 0
    for more in ways:
        count += more
        done.append(count)
    settings = m**n
    out = []
    for k in tries:
        if k < 0:
            raise ValueError("tries are counted from 0")
        out.append((min(k, settings) / settings, done[min(k, n * m)] / settings))
    return out
