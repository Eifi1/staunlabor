"""How long a minute is without a clock: the page ``oneminute``, "How long is a minute?".

The visitor presses when he thinks a minute is over, once doing nothing but wait and once with sums to do. The model says why
he misses, and it has three parts.

**The pace** (:class:`Setup`, ``inner_s``). An inner clock counts off some seconds of its own while sixty go by outside. Polti,
Martin and van Wassenhove, "The effect of attention and working memory on the estimation of elapsed time" (Sci. Rep. 8:6690,
2018, https://doi.org/10.1038/s41598-018-25119-y), had 48 people judge 30, 60 and 90 s, all of them in both ways: attending to the time
alone they judged about 7, 6.5 and 7 s too much, with a memory task beside it they said about 29, 55 and 77 s (:data:`STUDY`). They explain it as
others before them by pulses: a pacemaker beats, and only the attention given to time lets its pulses through to be counted.
Whoever presses at an inner target ``T`` therefore presses at ``T·60/inner_s`` outside. **That step is this site's**: the study
had durations judged, not produced, and that both follow from one pace is the model's assumption. Produced times agree in direction:
in Thönes and Hecht (2017, below) "mental arithmetic impaired accuracy and precision and led to overproduction of duration".

**The scatter** (``spread_pct``). "for a given target time interval, the timed anticipatory responses of animals are
approximately Gaussian distributed", and "the standard deviation of the timed responses is proportional to their mean" (Zeki
and Balcı, "A Simplified Model of Communication Between Time Cells", Front. Comput. Neurosci. 12:111, 2019,
https://doi.org/10.3389/fncom.2018.00111): the scalar property. The page's start, a tenth, is their example (1 s at 10 s, 2 s at 20 s),
not a measured mean.

**Counting** (``way`` = ``"count"``). Whoever counts off ``n`` inner seconds, each scattering by that same share and none knowing
of the others, scatters by ``√n·σ`` in all (the same paper), so the share shrinks by ``√n``. The pace stays as it was: counting
makes one surer, not right. That agrees with Thönes and Hecht (Atten. Percept. Psychophys. 2017,
https://doi.org/10.3758/s13414-017-1407-5; the abstract was read, the paper could not be reached): counting "did not improve the
accuracy" but "had positive effects on the precision".

What it leaves out: that the pace itself wanders, from day to day and within a minute; that the excess of those who only waited
was the same few seconds at 30, 60 and 90 s and not a share, so one pace does not hold for all lengths; that people who count
long times tend to count too slowly (Thönes and Hecht); that a time judged afterwards, unwarned, follows other rules (Block,
Hancock and Zakay, Acta Psychol. 2010, https://doi.org/10.1016/j.actpsy.2010.03.006); and age, illness and drugs altogether.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The bounds: the time asked for, s; the inner seconds in sixty outside; the scatter, per cent of the time pressed at.
TARGET_S = (10.0, 180.0)
INNER_S = (45.0, 75.0)
SPREAD_PCT = (2.0, 20.0)
WAYS = ("guess", "count")
#: "Near" is within this share of the time asked for.
NEAR = 0.1
#: Polti et al. 2018: how long people judged so many seconds to be, only waiting and with a memory task beside it, s.
STUDY = {30: (37.0, 29.0), 60: (66.5, 55.0), 90: (97.0, 77.0)}
#: The visitor's own run is refused beyond this many times the time asked for.
LONGEST = 4.0


@dataclass(frozen=True)
class Setup:
    """The time asked for, s; the inner seconds that go by in sixty outside; the scatter of a guess, or of one counted second, %;
    and whether the time is guessed or counted off in inner seconds."""

    target_s: float = 60.0
    inner_s: float = 66.5
    spread_pct: float = 10.0
    way: str = "guess"


@dataclass(frozen=True)
class Figures:
    """Where the presses fall: their middle and their scatter, s; the inner time when the time asked for is over, s; and the
    share of the presses within a tenth of it."""

    press_s: float
    scatter_s: float
    judged_s: float
    near: float


@dataclass(frozen=True)
class Studied:
    """When the study's people would have pressed, by the model's step from judging to pressing, s."""

    waiting_s: float
    busy_s: float


@dataclass(frozen=True)
class Own:
    """What the visitor's presses say: their mean, s, and the inner seconds that went by in sixty outside."""

    mean_s: float
    inner_s: float


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(value) and bounds[0] <= value <= bounds[1]


def _check(setup: Setup) -> None:
    if not _within(setup.target_s, TARGET_S):
        raise ValueError("the time asked for is 10 to 180 s")
    if not _within(setup.inner_s, INNER_S):
        raise ValueError("45 to 75 inner seconds go by in sixty")
    if not _within(setup.spread_pct, SPREAD_PCT):
        raise ValueError("the presses scatter by 2 to 20 per cent")
    if setup.way not in WAYS:
        raise ValueError("the time is guessed or counted")


def _below(z: float) -> float:
    """The share of a bell curve below ``z`` standard deviations."""
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def figures(setup: Setup) -> Figures:
    """Where the presses fall in this setting."""
    _check(setup)
    press = setup.target_s * 60 / setup.inner_s
    share = setup.spread_pct / 100
    if setup.way == "count":
        # So many inner seconds are counted, each with a scatter of its own.
        share /= math.sqrt(setup.target_s)
    scatter = press * share
    late = (setup.target_s * (1 + NEAR) - press) / scatter
    early = (setup.target_s * (1 - NEAR) - press) / scatter
    return Figures(press, scatter, setup.target_s * setup.inner_s / 60, _below(late) - _below(early))


def studied(target_s: int) -> Studied:
    """The study's judgements, waiting and busy, at 30, 60 or 90 s, turned into presses: ``T²`` over the time judged."""
    if target_s not in STUDY:
        raise ValueError("the study asked for 30, 60 and 90 s")
    waiting, busy = STUDY[target_s]
    return Studied(target_s**2 / waiting, target_s**2 / busy)


def own(target_s: float, pressed_s: list[float]) -> Own:
    """What presses at ``pressed_s`` say, all of them asked for ``target_s``."""
    if not _within(target_s, TARGET_S):
        raise ValueError("the time asked for is 10 to 180 s")
    if not pressed_s or not all(math.isfinite(p) and 0 < p <= LONGEST * target_s for p in pressed_s):
        raise ValueError("at least one press, each after naught and within four times the time asked for")
    mean = math.fsum(pressed_s) / len(pressed_s)
    return Own(mean, 60 * target_s / mean)
