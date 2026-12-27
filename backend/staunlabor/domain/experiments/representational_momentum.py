"""The dot that runs on (the page ``overshootdot``): a moving dot goes out, and one points too far ahead.

J. Freyd and R. Finke described it in 1984 for a turning rectangle and called it *representational momentum*; T. Hubbard
and J. Bharucha let people point with a computer mouse in 1988. The page lets the reader point himself, twelve times at
three speeds, and sets beside it what 27 students did in a laboratory in Trier (S. Merz, *Experimental Psychology* 69, 61,
2022, table 2, read in full).

**The reader's run** (:func:`plan`, :func:`shift_pct`, :func:`tally`). Every speed comes twice to the right and twice to the
left. The shift is counted along the dot's way, so an aim that is always off to one side falls out of the mean. The mean
stands with its 95 % range, Student's ``t`` times ``s/√n``.

**The one rule** (:func:`figures`). The dot is placed where it would have been a fixed time ``T`` later: ``d = v·T``. It is
no account of the eye but the simplest sentence one could say, and it fails: the shift grows with the speed, but in the
laboratory's figures the time ``T = d/v`` falls from 50 ms at 2° a second to 15 ms at 69° (:func:`laboratory`).

**Angles.** The laboratory gives its shifts as angles at the eye. The page does not know the screen, so the reader says how
many picture widths away he sits; the picture then spans ``2·arctan(1/2n)``, and a share of the width is taken as that share
of the angle, as the study does (a pixel is 0.033° all across its screen).

**What it leaves out.** Why it happens: eyes that follow the dot and roll on, and an expectation of how it goes on, are both
argued for, and neither alone covers every finding. That the dot is also placed a little too low (5 minutes of arc in the
same study); the waiting time before one points; how far the persons differ, of which the page draws the spread alone.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import pairwise

from staunlabor.domain.experiments.random_walk import uniforms

#: The bounds: the seat, picture widths from the picture; the speed, percent of its width a second; the time the dot runs
#: on, ms; the scatter of one pointing, percent of the width.
WIDTHS_AWAY = (0.8, 6.0)
SPEED_PCT_S = (3.0, 130.0)
RUN_ON_MS = (0.0, 60.0)
SCATTER_PCT = (0.0, 3.0)

#: The run: its speeds, how often each comes, the dot's way, percent of the width, and the nearest and farthest it goes
#: out on its way across, from the side it comes from.
RUN_SPEEDS = (25.0, 50.0, 100.0)
REPEATS = 4
WAY_PCT = 45.0
ENDS_PCT = (55.0, 85.0)
#: The dark before the dot and after it, ms, as in the study.
BEFORE_MS = 600.0
AFTER_MS = 500.0
#: Student's t for a 95 % range, by the number of pointings: those of one speed and those of a run.
T95 = {4: 3.182, 12: 2.201}

#: Merz (2022), experiment 1, continuous motion: the speed, degrees a second, the mean shift and the standard deviation
#: between the 27 persons, minutes of arc.
LABORATORY = (
    (1.98, 5.94, 34.43),
    (5.94, 17.34, 19.68),
    (11.88, 30.25, 31.55),
    (19.80, 30.89, 37.07),
    (29.70, 36.30, 45.79),
    (39.61, 43.49, 51.89),
    (49.51, 53.73, 49.91),
    (59.41, 58.48, 52.68),
    (69.31, 62.22, 46.80),
)


@dataclass(frozen=True)
class Setup:
    #: n: how far one sits from the picture, in its widths.
    widths_away: float = 2.5
    #: v: the dot's speed, percent of the picture's width a second.
    speed_pct_s: float = 50.0
    #: T: how long the dot runs on.
    run_on_ms: float = 30.0
    #: σ: how far one pointing of the model lies beside the next, percent of the width.
    scatter_pct: float = 1.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("one sits", self.widths_away, WIDTHS_AWAY),
            ("the dot goes", self.speed_pct_s, SPEED_PCT_S),
            ("it runs on for", self.run_on_ms, RUN_ON_MS),
            ("a pointing scatters by", self.scatter_pct, SCATTER_PCT),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g}")


# ── the reader's run ─────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Pass:
    speed_pct_s: float
    #: 1 to the right, −1 to the left.
    heading: int
    #: Where the dot goes out, percent of the width from the left.
    end_pct: float


def plan(seed: int) -> tuple[Pass, ...]:
    """A run's twelve passes, shuffled: every speed twice each way, the places drawn."""
    kinds = [(v, 1 if k % 2 == 0 else -1) for v in RUN_SPEEDS for k in range(REPEATS)]
    draws = uniforms(seed, 2 * len(kinds))
    order = sorted(range(len(kinds)), key=lambda i: draws[i])
    low, high = ENDS_PCT
    passes = []
    for i, draw in zip(order, draws[len(kinds) :], strict=True):
        speed, heading = kinds[i]
        across = low + (high - low) * draw
        passes.append(Pass(speed, heading, across if heading == 1 else 100 - across))
    return tuple(passes)


def way_ms(way_pct: float, speed_pct_s: float) -> float:
    """How long the dot is seen on a way."""
    return 1000 * way_pct / speed_pct_s


def shift_pct(heading: int, gone_pct: float, pointed_pct: float) -> float:
    """How far ahead of where the dot went out one pointed, percent of the width; below naught too far back."""
    return heading * (pointed_pct - gone_pct)


@dataclass(frozen=True)
class Tally:
    mean: float
    #: The mean's 95 % range to either side.
    band: float


def tally(shifts: Sequence[float]) -> Tally:
    """The mean of one speed's pointings or of a whole run's."""
    n = len(shifts)
    if n not in T95:
        raise ValueError("a mean is taken of one speed's 4 pointings or of a run's 12")
    mean = sum(shifts) / n
    scatter = math.sqrt(sum((s - mean) ** 2 for s in shifts) / (n - 1))
    return Tally(mean, T95[n] * scatter / math.sqrt(n))


def answers(s: Setup, passes: Sequence[Pass], seed: int) -> tuple[float, ...]:
    """Where the model points: at ``v·T`` ahead of the end, with a normal scatter (Box and Muller's two draws)."""
    draws = uniforms(seed, 2 * len(passes))
    out = []
    for i, p in enumerate(passes):
        # 1 − u lies above naught, whatever is drawn.
        normal = math.sqrt(-2 * math.log(1 - draws[2 * i])) * math.cos(2 * math.pi * draws[2 * i + 1])
        out.append(p.end_pct + p.heading * p.speed_pct_s * s.run_on_ms / 1000 + s.scatter_pct * normal)
    return tuple(out)


# ── the rule beside the laboratory ───────────────────────────────────────────


def width_deg(widths_away: float) -> float:
    """The angle a picture spans, seen from so many of its widths."""
    return 2 * math.degrees(math.atan(1 / (2 * widths_away)))


def lead_ms(shift_arcmin: float, speed_deg_s: float) -> float:
    """``d/v``: how much later the dot would have been where it was placed."""
    return 1000 * shift_arcmin / 60 / speed_deg_s


@dataclass(frozen=True)
class Measured:
    speed_deg_s: float
    shift_arcmin: float
    spread_arcmin: float
    lead_ms: float


def laboratory() -> tuple[Measured, ...]:
    """The study's nine speeds, and the time each shift comes to."""
    return tuple(Measured(v, d, spread, lead_ms(d, v)) for v, d, spread in LABORATORY)


def _between(speed_deg_s: float) -> float | None:
    """The laboratory's shift at a speed, straight between two measured ones; None beyond them."""
    for (v0, d0, _), (v1, d1, _) in pairwise(LABORATORY):
        if v0 <= speed_deg_s <= v1:
            return d0 + (d1 - d0) * (speed_deg_s - v0) / (v1 - v0)
    return None


@dataclass(frozen=True)
class OvershootdotFigures:
    #: What the picture spans at the eye, and the dot's speed there.
    width_deg: float
    speed_deg_s: float
    #: How far too far the rule places the dot: percent of the width and minutes of arc.
    ahead_pct: float
    ahead_arcmin: float
    #: What the laboratory found at this speed, and the time that comes to; None beyond its speeds.
    laboratory_arcmin: float | None
    laboratory_ms: float | None


def figures(s: Setup) -> OvershootdotFigures:
    wide = width_deg(s.widths_away)
    speed = wide * s.speed_pct_s / 100
    found = _between(speed)
    return OvershootdotFigures(
        width_deg=wide,
        speed_deg_s=speed,
        ahead_pct=s.speed_pct_s * s.run_on_ms / 1000,
        ahead_arcmin=60 * speed * s.run_on_ms / 1000,
        laboratory_arcmin=found,
        laboratory_ms=None if found is None else lead_ms(found, speed),
    )
