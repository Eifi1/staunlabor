"""The one red thing pops out (the page ``findred``): a red T among other letters, found at once or
only after looking at one thing after another.

**What was measured.** A. M. Treisman, G. Gelade, "A feature-integration theory of attention",
*Cognitive Psychology* 12 (1980) 97–136 (10.1016/0010-0285(80)90005-5), Experiment I, read in a
university course's copy: six people looked at cards with 1, 5, 15 or 30 coloured letters and
pressed one key if the target was there, another if not. A green T among brown Ts and green Xs took
28.7 ms more for every further letter when it was there and 67.1 when it was not; a blue letter
among the same ones 3.8 (their Table 1: :data:`JOINED_THERE`, :data:`JOINED_GONE`,
:data:`COLOUR_THERE`). They read it as attention that goes from letter to letter, about 60 ms each,
and stops at the find, while a colour of its own is noticed all over the card at once.

**The model** is that reading, with one more idea, J. M. Wolfe and T. S. Horowitz's ("Five factors
that guide attention in visual search", *Nature Human Behaviour* 1 (2017) 0058): a colour does not
only pop out, it also guides. "If half the items are red (and if guidance is perfect), the slope
will be reduced by about half." So of ``n`` things only the red ones are looked at. Beside the red T
stand ``r = p·(n − 1)`` red Ls, rounded, the rest are blue. One look costs ``s``, everything else ``t₀``, no
thing is looked at twice, and the T is as likely the first as the last of the ``c = r + 1`` red
things: ``t₀ + s·(c + 1)/2`` on average. If there is no T every red L has to be looked at. With all
others blue one look is enough, however many there are.

**What it leaves out,** and the page says so. That attention goes one by one is a reading of
such lines, not proved by them: some models that take in many things at once draw the same ones (J. M. Wolfe, "What
can 1 million trials tell us about visual search?", *Psychological Science* 9 (1998) 33–39). In
Wolfe's 2,500 sessions the slope without the target was on average more than twice the one with it, many
searches for two joined properties went faster than one by one, and the slopes showed no gap between
searches at once and searches one by one. Treisman and Gelade's own blue letter cost 3.8 ms a letter, not naught.
Nor are here: guidance that errs, looks at groups, the eyes' own movements, giving up early, mistakes.

**The visitor's run** (:func:`session`, :func:`fit`): fields of 6, 18 and 30 things, half of them
without a T; a least-squares line through the times of the right answers and its slope's standard error,
as for any straight line. The draws are the site's Mulberry32 (:func:`stroop_effect.draw`).
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: Treisman and Gelade's lines (1980, Table 1): start, ms, and slope, ms a letter. A green T among
#: brown Ts and green Xs, there and not there; a blue letter among the same, there.
JOINED_THERE = (398.0, 28.7)
JOINED_GONE = (397.0, 67.1)
COLOUR_THERE = (455.0, 3.8)
#: How many letters their cards had.
CARDS = (1, 5, 15, 30)

#: The field's places, and so the most things it holds.
COLUMNS = 8
ROWS = 6
MOST_THINGS = COLUMNS * ROWS
#: How many things the fields of the visitor's run have, and how often each comes, with a T and without.
SIZES = (6, 18, 30)
REPEATS = (4, 8)
#: Fields at the start of a run that do not count.
PRACTICE = 2
#: The fewest right answers a line is drawn through.
FEWEST = 6

_MASK = 0xFFFFFFFF
#: Where in a seed's draws the turns, the shifts and the model's way begin, past those of the places.
_TURNS_FROM = 100
_SHIFTS_FROM = 200
_WAY_FROM = 400


@dataclass(frozen=True)
class Search:
    #: n: how many things the field has.
    things: int = 30
    #: p: how many of the others are red like the T, 0 to 1.
    red_share: float = 1.0
    #: s: how long a look at one thing takes, ms.
    look_ms: float = 60.0
    #: t₀: everything but the looks, seeing and pressing, ms.
    start_ms: float = 400.0

    def __post_init__(self) -> None:
        if isinstance(self.things, bool) or not isinstance(self.things, int) or not 2 <= self.things <= MOST_THINGS:
            raise ValueError("the field has 2 to 48 things")
        if not (math.isfinite(self.red_share) and 0 <= self.red_share <= 1):
            raise ValueError("the red share of the others is naught to 1")
        if not (math.isfinite(self.look_ms) and 10 <= self.look_ms <= 150):
            raise ValueError("a look takes 10 to 150 ms")
        if not (math.isfinite(self.start_ms) and 200 <= self.start_ms <= 800):
            raise ValueError("seeing and pressing take 200 to 800 ms")


@dataclass(frozen=True)
class SearchFigures:
    #: c: the things that can be the T by their colour, the T among them.
    candidates: int
    #: Looks on average with the T there, and without it.
    looks: float
    looks_gone: int
    #: The time on average with the T there, at the soonest and at the latest, and its standard deviation.
    there_ms: float
    soonest_ms: float
    latest_ms: float
    spread_ms: float
    #: The time without the T, always the same in the model.
    gone_ms: float
    #: What one thing more costs, with the T there and without.
    slope_ms: float
    slope_gone_ms: float


@dataclass(frozen=True)
class Thing:
    #: Its place, row by row, and how far it stands off its middle, each way −1 to 1.
    place: int
    dx: float
    dy: float
    #: Quarter turns.
    turn: int
    red: bool
    #: The T; everything else is an L.
    target: bool


@dataclass(frozen=True)
class Trial:
    things: int
    #: Whether there is a T.
    there: bool
    #: The field's own seed.
    seed: int


@dataclass(frozen=True)
class Answer:
    things: int
    there: bool
    right: bool
    ms: float


@dataclass(frozen=True)
class Line:
    """The straight line nearest to some times: start, slope, and the slope's standard error."""

    start_ms: float
    slope_ms: float
    error_ms: float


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


# ── the model ────────────────────────────────────────────────────────────────


def _red_letters(s: Search, there: bool) -> int:
    """How many Ls are red: the share of the things that are no T, halves rounded up."""
    return math.floor(s.red_share * (s.things - (1 if there else 0)) + 0.5)


def figures(s: Search) -> SearchFigures:
    """The page's numbers for ``s``, summed over every place the T can have in the row of looks."""
    candidates = _red_letters(s, True) + 1
    ranks = range(1, candidates + 1)
    looks = sum(ranks) / candidates
    variance = sum((k - looks) ** 2 for k in ranks) / candidates
    # With nothing red to look at, one look says so.
    gone = max(1, _red_letters(s, False))
    return SearchFigures(
        candidates=candidates,
        looks=looks,
        looks_gone=gone,
        there_ms=s.start_ms + s.look_ms * looks,
        soonest_ms=s.start_ms + s.look_ms,
        latest_ms=s.start_ms + s.look_ms * candidates,
        spread_ms=s.look_ms * math.sqrt(variance),
        gone_ms=s.start_ms + s.look_ms * gone,
        slope_ms=s.look_ms * s.red_share / 2,
        slope_gone_ms=s.look_ms * s.red_share,
    )


def field(s: Search, there: bool, seed: int) -> tuple[Thing, ...]:
    """The field of ``seed``: the T first if there is one, then the red Ls, then the blue ones, each at
    a drawn place."""
    places = _shuffled(MOST_THINGS, _checked(seed), 0)
    red = _red_letters(s, there) + (1 if there else 0)
    return tuple(
        Thing(
            place=places[i],
            dx=2 * draw(seed, _SHIFTS_FROM + 2 * i) - 1,
            dy=2 * draw(seed, _SHIFTS_FROM + 2 * i + 1) - 1,
            turn=math.floor(4 * draw(seed, _TURNS_FROM + i)),
            red=i < red,
            target=there and i == 0,
        )
        for i in range(s.things)
    )


def way(things: Sequence[Thing], seed: int) -> tuple[int, ...]:
    """The things the model looks at in the field, in order: the red ones as drawn, up to the T; one
    thing if none is red."""
    order = _shuffled(len(things), _checked(seed), _WAY_FROM)
    row = [i for i in order if things[i].red] or order[:1]
    end = next((k for k, i in enumerate(row) if things[i].target), len(row) - 1)
    return tuple(row[: end + 1])


# ── the visitor's run ────────────────────────────────────────────────────────


def session(seed: int, repeats: int) -> tuple[Trial, ...]:
    """A run: :data:`PRACTICE` fields that do not count, one with a T and one without, then every size
    ``repeats`` times with and without, shuffled."""
    _checked(seed)
    if isinstance(repeats, bool) or not isinstance(repeats, int) or not 1 <= repeats <= 20:
        raise ValueError("every field comes 1 to 20 times")
    kinds = [(n, there) for n in SIZES for there in (True, False) for _ in range(repeats)]
    row = [(SIZES[1], k % 2 == 0) for k in range(PRACTICE)]
    row += [kinds[i] for i in _shuffled(len(kinds), seed, 0)]
    # Each field's own seed, from draws past those of the order.
    return tuple(
        Trial(n, there, math.floor(draw(seed, len(kinds) + i) * (_MASK + 1))) for i, (n, there) in enumerate(row)
    )


def fit(answers: Sequence[Answer], there: bool) -> Line | None:
    """The least-squares line through the times of the right answers with a T, or without; ``None``
    for fewer than :data:`FEWEST` or a single size."""
    points = [(a.things, a.ms) for a in answers if a.right and a.there == there]
    if len(points) < FEWEST or len({n for n, _ in points}) < 2:
        return None
    n_mean = sum(n for n, _ in points) / len(points)
    ms_mean = sum(ms for _, ms in points) / len(points)
    across = sum((n - n_mean) ** 2 for n, _ in points)
    slope = sum((n - n_mean) * (ms - ms_mean) for n, ms in points) / across
    start = ms_mean - slope * n_mean
    left = sum((ms - start - slope * n) ** 2 for n, ms in points)
    return Line(start_ms=start, slope_ms=slope, error_ms=math.sqrt(left / (len(points) - 2) / across))
