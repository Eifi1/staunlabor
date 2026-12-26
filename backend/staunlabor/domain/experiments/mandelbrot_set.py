"""The Mandelbrot set (the page ``mandelbrot``): square a number, add ``c``, do the same with the result, again and again. The set is
every ``c`` for which this never flies off.

**The rule** is ``z -> z² + c`` from ``z = 0``, with ``z`` and ``c`` points of a plane. Once ``z`` is further than 2 from naught it flies
off for good (Wikipedia, "Mandelbrot set"); a place's number of rounds is the first ``n`` with ``|z_n| > 2``, ``z_0 = 0`` (MathWorld,
"Mandelbrot Set"). Flying off is thus proved in finitely many rounds. Staying is not: the page is **sure** of it only in the largest
heart and in the disc beside it, by their formulas (Wikipedia, "Plotting algorithms for the Mandelbrot set"); elsewhere a place that is
still there after ``LONG`` rounds is called just that. Inside the heart ``z`` closes in on one place, inside the disc on two; there the
number comes from the proof too, because beside a bulb's foot ``z`` settles so slowly that counting would find the bulb's own number.

**Two pictures.** The map asks one question at every place ``c`` (:func:`picture`); the other plane holds ``c`` fixed and asks it for
every start ``z_0`` (:func:`julia`), whose black part is ``c``'s filled Julia set. **The end of the numbers**: a double carries 53 binary
digits, so neighbours near 0.77 lie ``2^-53`` apart; magnified further, several picture points fall on one number.

Lengths are plain numbers. Left out: numbers of more digits, which programs for deeper pictures use, the smooth colours between two
rounds, and a proof of staying outside the heart and the disc.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Where ``c`` may lie: the picture of the whole set, sideways and upwards.
RE = (-2.0, 1.0)
IM = (-1.2, 1.2)
#: The map's magnification, in noughts: 3 is a thousandfold.
ZEROS = (0.0, 15.0)
#: The rounds after which a place of the map is drawn black.
LIMIT = (10, 1000)
#: The rounds of the one place that are drawn.
SHOWN = (0, 200)
#: Further from naught than this, ``z`` never comes back.
FAR = 2.0
#: The rounds after which the one place is given up, so many places a round trip may have, and how well it must close.
LONG = 100_000
TRIP = 64
CLOSED = 1e-9
#: The map's picture points across, its width unmagnified, and its height in widths.
COLUMNS = 400
WIDTH = 3.0
TALL = 0.8
#: The other plane's width, and the rounds after which a start is drawn black.
JULIA_WIDTH = 5.25
JULIA_LIMIT = 150


@dataclass(frozen=True)
class Setup:
    """The place ``c``, the middle of the map, its magnification in noughts, the rounds a place of the map is given, and how many
    rounds of the one place are drawn."""

    re: float = -0.123
    im: float = 0.745
    at_re: float = -0.5
    at_im: float = 0.0
    zeros: float = 0.0
    limit: int = 200
    shown: int = 40

    def __post_init__(self) -> None:
        if not all(RE[0] <= part <= RE[1] for part in (self.re, self.at_re)):
            raise ValueError("a place lies between -2 and 1 sideways")
        if not all(IM[0] <= part <= IM[1] for part in (self.im, self.at_im)):
            raise ValueError("a place lies between -1.2 and 1.2 upwards")
        if not ZEROS[0] <= self.zeros <= ZEROS[1]:
            raise ValueError("the magnification has 0 to 15 noughts")
        if self.limit not in range(LIMIT[0], LIMIT[1] + 1):
            raise ValueError("a place is given 10 to 1000 rounds")
        if self.shown not in range(SHOWN[0], SHOWN[1] + 1):
            raise ValueError("0 to 200 rounds are drawn")


@dataclass(frozen=True)
class Figures:
    #: The first round in which ``z`` is further than 2 from naught; None if it is not in ``LONG`` rounds.
    flown: int | None
    #: Whether ``c`` lies in the largest heart or in the disc beside it, where staying is proved.
    sure: bool
    #: Between how many places ``z`` goes round in the end, proved where ``sure``, else as seen after ``LONG`` rounds; None if it flies
    #: off, if no round trip is found, or on the very edge of the heart or the disc.
    places: int | None
    #: How far ``z`` is from naught after the rounds drawn.
    distance: float
    #: The map's width, and how many of the computer's numbers there are to a picture point.
    width: float
    grain: float


def _rounds(re: float, im: float, limit: int, x: float = 0.0, y: float = 0.0) -> int | None:
    """The first round after which the point is further than ``FAR`` from naught; None if there is none up to ``limit``."""
    for n in range(limit + 1):
        xx, yy = x * x, y * y
        if xx + yy > FAR * FAR:
            return n
        x, y = xx - yy + re, 2 * x * y + im
    return None


def _heart(re: float, im: float) -> float:
    """Below naught inside the largest heart, naught on its edge."""
    q = (re - 0.25) ** 2 + im * im
    return q * (q + (re - 0.25)) - 0.25 * im * im


def _disc(re: float, im: float) -> float:
    """Below naught inside the disc beside the heart, naught on its edge."""
    return (re + 1) ** 2 + im * im - 1 / 16


def _sure(re: float, im: float) -> bool:
    return _heart(re, im) <= 0 or _disc(re, im) <= 0


def _proved_places(re: float, im: float) -> int | None:
    """Where staying is proved: one place inside the heart, two inside the disc; on the edge itself the formulas do not say."""
    if _heart(re, im) < 0:
        return 1
    return 2 if _disc(re, im) < 0 else None


def _places(re: float, im: float) -> int | None:
    """After ``LONG`` rounds: how many more until ``z`` is back where it was."""
    x = y = 0.0
    for _ in range(LONG):
        x, y = x * x - y * y + re, 2 * x * y + im
    from_x, from_y = x, y
    for n in range(1, TRIP + 1):
        x, y = x * x - y * y + re, 2 * x * y + im
        if math.hypot(x - from_x, y - from_y) < CLOSED:
            return n
    return None


def _spacing(size: float) -> float:
    """From one double of this size to the next."""
    return math.ldexp(1.0, math.frexp(size)[1] - 53)


def orbit(setup: Setup) -> tuple[tuple[float, float], ...]:
    """``z`` from naught on, round by round, as many as are drawn; the round in which it is too far is the last."""
    x = y = 0.0
    way = [(x, y)]
    while len(way) <= setup.shown and x * x + y * y <= FAR * FAR:
        x, y = x * x - y * y + setup.re, 2 * x * y + setup.im
        way.append((x, y))
    return tuple(way)


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    flown = _rounds(setup.re, setup.im, LONG)
    sure = _sure(setup.re, setup.im)
    places = _proved_places if sure else _places
    width = WIDTH * 10**-setup.zeros
    size = max(abs(setup.at_re) + width / 2, abs(setup.at_im) + TALL * width / 2)
    return Figures(
        flown=flown,
        sure=sure,
        places=places(setup.re, setup.im) if flown is None else None,
        distance=math.hypot(*orbit(setup)[-1]),
        width=width,
        grain=width / COLUMNS / _spacing(size),
    )


def picture(setup: Setup, columns: int, rows: int) -> tuple[int | None, ...]:
    """The map, line by line from the top left: the round in which each place flies off, None for black."""
    width = WIDTH * 10**-setup.zeros
    return tuple(
        _rounds(
            setup.at_re + ((column + 0.5) / columns - 0.5) * width,
            setup.at_im - ((row + 0.5) / rows - 0.5) * TALL * width,
            setup.limit,
        )
        for row in range(rows)
        for column in range(columns)
    )


def julia(setup: Setup, columns: int, rows: int) -> tuple[int | None, ...]:
    """The other plane, in the same order: ``c`` is the place, and each picture point is a start."""
    return tuple(
        _rounds(
            setup.re,
            setup.im,
            JULIA_LIMIT,
            ((column + 0.5) / columns - 0.5) * JULIA_WIDTH,
            -((row + 0.5) / rows - 0.5) * TALL * JULIA_WIDTH,
        )
        for row in range(rows)
        for column in range(columns)
    )
