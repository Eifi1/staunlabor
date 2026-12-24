"""The missing window (the page ``changeblind``): two pictures take turns with a blink
between them, one window is there in the first and gone in the second, and one looks for it.

**What was measured.** R. A. Rensink, J. K. O'Regan and J. J. Clark, "To see or not to see: The
need for attention to perceive changes in scenes", *Psychological Science* 8 (1997) 368–373
(10.1111/j.1467-9280.1997.tb00427.x), read whole in a course's copy. 48 colour photographs, ten
observers an experiment; the picture and its changed twin alternated every 640 ms, grey fields of
80 ms between. A change of something nobody names when describing the scene took 17.1
alternations (10.9 s) on average, of something most name 7.3 (4.7 s); without the grey fields
1.4 (0.9 s). Shown for 560 ms at a stretch and blinked away for 80 ms (their experiment 2), the
pictures took as long, so that is the page's timing (:data:`BLANK_MS`, :class:`Search`).

**Why.** A change makes a flash at its place, and the flash calls the eye. The blink makes a flash
everywhere, so attention has to go through the scene thing by thing, and it compares across the
blink only the few things it holds. For arrays of rectangles Rensink ("Visual search for change",
*Visual Cognition* 7 (2000) 345–376, its abstract; and "Change blindness: Implications for the
nature of visual attention", in *Vision and Attention*, Springer 2001, 169–188, its §9.2.2 read)
found a search that ends with the find, a time that grows in line with the number of things, "about
5 items" held, a memory for the places already looked at, and "search rate = (alternation rate) / h".

**The model** (this site's, built of these findings). ``N`` windows, one of which goes missing and
comes back. At every alternation the searcher compares ``h`` of them, never one twice. The one that
changes is as likely to be the first as the last, so it is found by the ``k``-th alternation with the
chance ``min(1, k·h/N)`` (:func:`found_by`), after ``Σ ⌈r/h⌉/N`` alternations on average
(:func:`mean_alternations`), at the latest after ``⌈N/h⌉``. Beside it a searcher who forgets where he
has looked and takes ``h`` at random every time: ``1 − (1 − h/N)^k`` and ``N/h``, the geometric
distribution's mean. Without the blink the model finds the change at the first alternation: the
flash calls it. :func:`street` draws the picture and :func:`sitting` lets the model search it, with
the site's Mulberry32 (:func:`stroop_effect.draw`).

**What it leaves out.** That some things interest more than others (the factor of two between
Rensink's two kinds), where the eyes point and how blurred the rest is, groups of windows taken as
one, how short pictures hold fewer things (below some 600 ms on show; the page starts at 560), the
time to point at the window, and that people err and tire. The five are of rectangles on a plain
ground, not of windows: read back through this model, Rensink's 17.1 alternations stand for a scene
of 166 things (:func:`things_for`), which is a figure of the model, not a count.

**The blinks.** One blink an alternation, at most 1.5625 a second, about half of the three a second WCAG 2.1
(2.3.1) allows; Rensink's first experiment, a blink every 320 ms, would lie just above.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The blink between two pictures, ms, as Rensink and his colleagues had it.
BLANK_MS = 80.0
#: Their results: alternations and seconds until a change was named, of things nobody mentions
#: (marginal interest), of things most mention (central interest), and without the blink.
MARGINAL = (17.1, 10.9)
CENTRAL = (7.3, 4.7)
NO_BLINK = (1.4, 0.9)
#: A search ends after this long, as theirs did, seconds.
LIMIT_S = 60.0

#: The street: three houses, each with four places for a window in each of five storeys.
HOUSES = 3
COLUMNS = 4
STOREYS = 5
PLACES = HOUSES * COLUMNS * STOREYS
#: The windows' looks: plain, arched, with shutters, with flowers, with a blind.
LOOKS = 5

_MASK = 0xFFFFFFFF
#: Where in a seed's draws the looks and the model's way begin, past the 60 of the places.
_LOOKS_FROM = 100
_WAY_FROM = 200


@dataclass(frozen=True)
class Search:
    #: N: how many windows the street has.
    things: int = 48
    #: h: how many of them the searcher holds across a blink.
    held: int = 5
    #: How long each picture stands, ms.
    shown_ms: float = 560.0

    def __post_init__(self) -> None:
        if isinstance(self.things, bool) or not isinstance(self.things, int) or not 12 <= self.things <= 54:
            raise ValueError("the street has 12 to 54 windows")
        if isinstance(self.held, bool) or not isinstance(self.held, int) or not 1 <= self.held <= 10:
            raise ValueError("the searcher holds 1 to 10 windows")
        if not (math.isfinite(self.shown_ms) and 560 <= self.shown_ms <= 1500):
            raise ValueError("a picture stands 560 to 1500 ms")


@dataclass(frozen=True)
class Street:
    #: The windows' places, house by house, storey by storey, in rising order.
    places: tuple[int, ...]
    #: Each window's look.
    looks: tuple[int, ...]
    #: Which of the windows the second picture lacks.
    missing: int


@dataclass(frozen=True)
class SearchFigures:
    #: From one picture to the next, ms, and the blinks a second.
    alternation_ms: float
    blinks_per_s: float
    #: T/h: the time a window costs, ms.
    per_thing_ms: float
    #: The model that remembers where it has looked: on average, in seconds, and at the latest.
    mean: float
    mean_s: float
    latest: int
    #: The one that forgets.
    forgetful: float
    forgetful_s: float
    #: Rensink's two kinds in seconds at this pace.
    marginal_s: float
    central_s: float
    #: How many things his marginal changes stand for, read through the model.
    scene_things: float


def alternation_ms(s: Search) -> float:
    """``T``: a picture and the blink after it."""
    return s.shown_ms + BLANK_MS


def found_by(s: Search, k: int) -> float:
    """``min(1, k·h/N)``: found by the ``k``-th alternation, no window looked at twice."""
    return min(1.0, k * s.held / s.things)


def found_by_chance(s: Search, k: int) -> float:
    """``1 − (1 − h/N)^k``: the same with ``h`` windows taken at random every time."""
    return 1 - (1 - s.held / s.things) ** k


def mean_alternations(s: Search) -> float:
    """``(1/N)·Σ ⌈r/h⌉``: the missing window is as likely the ``r``-th looked at as any other. Summed
    in closed form: ``m`` full groups of ``h``, then the rest."""
    m, rest = divmod(s.things, s.held)
    return (s.held * m * (m + 1) / 2 + rest * (m + 1)) / s.things


def things_for(s: Search, alternations: float) -> float:
    """``h·(2k − 1)``: how many things a scene has whose change the model finds after
    ``alternations`` on average, from ``(N/h + 1)/2``, the mean where ``h`` divides ``N``."""
    return s.held * (2 * alternations - 1)


def _checked(seed: int) -> int:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return seed


def _shuffled(count: int, seed: int, start: int) -> list[int]:
    """0 to ``count`` − 1 in a drawn order (Fisher–Yates), from the seed's draw ``start`` on."""
    row = list(range(count))
    for i in range(count - 1, 0, -1):
        j = math.floor(draw(seed, start + i) * (i + 1))
        row[i], row[j] = row[j], row[i]
    return row


def street(s: Search, seed: int) -> Street:
    """The street of ``seed``: which places have a window, how each looks, which goes missing."""
    places = sorted(_shuffled(PLACES, _checked(seed), 0)[: s.things])
    looks = tuple(math.floor(draw(seed, _LOOKS_FROM + i) * LOOKS) for i in range(s.things))
    return Street(tuple(places), looks, math.floor(draw(seed, 0) * s.things))


def sitting(s: Search, seed: int) -> tuple[tuple[int, ...], ...]:
    """The model at the street of ``seed``: the windows it compares at each alternation, to the
    group that holds the missing one."""
    missing = street(s, seed).missing
    way = _shuffled(s.things, seed, _WAY_FROM)
    groups = [tuple(way[i : i + s.held]) for i in range(0, s.things, s.held)]
    return tuple(groups[: 1 + next(k for k, group in enumerate(groups) if missing in group)])


def figures(s: Search) -> SearchFigures:
    """The page's numbers for ``s``."""
    pace = alternation_ms(s)
    mean, forgetful = mean_alternations(s), s.things / s.held
    return SearchFigures(
        alternation_ms=pace,
        blinks_per_s=1000 / pace,
        per_thing_ms=pace / s.held,
        mean=mean,
        mean_s=mean * pace / 1000,
        latest=math.ceil(s.things / s.held),
        forgetful=forgetful,
        forgetful_s=forgetful * pace / 1000,
        marginal_s=MARGINAL[0] * pace / 1000,
        central_s=CENTRAL[0] * pace / 1000,
        scene_things=things_for(s, MARGINAL[0]),
    )
