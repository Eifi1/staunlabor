"""Galileo's bells (the page ``ramp``): a ball rolls down a gentle slope past
little bells and rings each as it passes.

**The motion** (:func:`place_m`, :func:`speed_m_s`). Let go at rest, the ball
gains the same speed in every second, ``v = a·t``, and has come
``s = ½·a·t²`` down the track (Wikipedia, "Equations of motion", the constant
acceleration's ``s = ut + ½at²`` with ``u = 0``). So the distances in equal
times stand as the odd numbers, 1 : 3 : 5 : 7 (Galileo, *Discorsi*, 1638, the
third day; Wikipedia, "Galileo's law of odd numbers"), and the whole run, the
length ``L``, takes ``T = √(2L/a)``. Galileo found it on such a slope: a
quarter of the channel in precisely half the time of the whole.

**The bells** (:func:`rings`). A bell ``s`` down the track rings when the ball
passes it, ``t = √(2s/a)``. Spaced evenly, the rings come faster and faster;
for an even beat ``T/N`` they must stand at ``s_k = L·(k/N)²`` (:func:`even_bells`),
their gaps growing as the odd numbers.

**Pushed up from below** (``pushed=True``). Given at the foot just the speed
that carries it to where it is let go, ``v₀ = a·T`` (from ``v² = u² + 2as``
with nothing left at the top), the ball slows by the same ``a`` on the way up,
stops there at ``T`` and rolls down again: ``s = ½·a·(t − T)²`` from the top,
the same parabola run backwards and then forwards. It rings every bell on the
way up at ``T − t_k`` and on the way down at ``T + t_k``: the beat backwards,
then the beat.

**Rolling** (:func:`acceleration_m_s2`). A ball that rolls without slipping
must spin up too, so the slope's pull ``m·g·sin α`` speeds up less than it
would a block that slides: ``a = g·sin α / (1 + I/(m·r_c²))`` (Wikipedia,
"Rolling", with ``r_g² = I/m``), ``r_c`` the radius it rolls on, from its axis
to the track. A solid ball has ``I = (2/5)·m·r²``; on a flat track ``r_c = r``
and ``a = (5/7)·g·sin α``. **In a groove** narrower than the ball it rolls on
the groove's two edges, ``w`` apart: they touch it ``w/2`` either side of its
middle, so ``r_c = √(r² − (w/2)²)`` below its axis (:func:`contact_radius_m`),
derived here, and the same pull spins it up more and speeds it up less.

**In momentum terms** (:func:`figures`). The force along the slope that is left
once the ball's spin has taken its share, ``F = m·a``, is the same all the way,
so it adds the same momentum in every beat, ``Δp = F·Δt``: equal steps of
speed, and so of distance the odd numbers.

**The sound** (:func:`bell_hz`, :func:`ring_level`), assumed and said: each
bell a pure tone, a pentatonic scale from C6 up (equal temperament, A4 at
440 Hz), struck when the ball's middle passes it and fading as ``e^(−t/τ)``,
``τ`` = 0.3 s.

**The exhibit** (:class:`Ramp`). A track 2 m long at 2°, a ball 4 cm across of
260 g, a flat track; six bells, spaced evenly at first.

**What it leaves out.** Rolling resistance and the air, which would slow the
ball a little more on every metre; the bells' touch, which takes a little of
its speed at each; slipping, which the slope's gentle angle does not call for;
the ball's size against the bells (a bell rings as the ball's middle passes);
the buffer at the foot, where the ball simply stops; a push stronger or weaker
than the one that just reaches the top. No time loop: every number is a closed
form.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import SOLID_BALL_INERTIA, G

#: The exhibit: a track 2 m long at 2°, a ball 4 cm across of 260 g, no groove.
ANGLE_DEG = 2.0
LENGTH_M = 2.0
BALL_M = 0.04
MASS_KG = 0.26
#: The bells at the start, and how many the page offers.
BELLS = 6
FEWEST_BELLS = 1
MOST_BELLS = 7

#: The bounds: a gentle slope, a track a visitor can walk along, a ball in the
#: hand, a groove that still holds it on two edges.
LEAST_ANGLE_DEG = 0.5
MOST_ANGLE_DEG = 10.0
SHORTEST_M = 0.5
LONGEST_M = 6.0
SMALLEST_BALL_M = 0.01
LARGEST_BALL_M = 0.1
WIDEST_GROOVE = 0.9
LIGHTEST_KG = 0.01
HEAVIEST_KG = 5.0
#: The nearest two bells may stand to each other or to the start, m.
CLOSEST_M = 0.01

#: The bells' notes, counted from C0 as MIDI counts them: C6, D6, E6, G6, A6,
#: C7, D7, a pentatonic scale, the top bell the lowest.
BELL_NOTES = (84, 86, 88, 91, 93, 96, 98)
A4_HZ = 440.0
A4_NUMBER = 69
#: How fast a bell's tone fades, s: to 1/e in this long, assumed.
RING_S = 0.3


@dataclass(frozen=True)
class Ramp:
    #: α: the slope's angle.
    angle_deg: float = ANGLE_DEG
    #: L: from where the ball is let go to the track's foot.
    length_m: float = LENGTH_M
    #: The ball's diameter, 2r.
    ball_m: float = BALL_M
    #: w: how far apart the groove's two edges are; 0 a flat track.
    groove_m: float = 0.0
    #: m: the ball's mass, which sets its momentum and not its motion.
    mass_kg: float = MASS_KG

    def __post_init__(self) -> None:
        if not LEAST_ANGLE_DEG <= self.angle_deg <= MOST_ANGLE_DEG:
            raise ValueError(f"the slope stands {LEAST_ANGLE_DEG:g}° to {MOST_ANGLE_DEG:g}°")
        if not SHORTEST_M <= self.length_m <= LONGEST_M:
            raise ValueError(f"the track runs {SHORTEST_M:g} to {LONGEST_M:g} m")
        if not SMALLEST_BALL_M <= self.ball_m <= LARGEST_BALL_M:
            raise ValueError(f"the ball is {SMALLEST_BALL_M:g} to {LARGEST_BALL_M:g} m across")
        if not 0 <= self.groove_m <= WIDEST_GROOVE * self.ball_m:
            raise ValueError(f"the groove is at most {WIDEST_GROOVE:g} of the ball's diameter wide")
        if not LIGHTEST_KG <= self.mass_kg <= HEAVIEST_KG:
            raise ValueError(f"the ball weighs {LIGHTEST_KG:g} to {HEAVIEST_KG:g} kg")


@dataclass(frozen=True)
class Ring:
    #: When the ball passes the bell, s after it was let go or pushed.
    time_s: float
    #: Which bell, 0 the one nearest the top.
    bell: int


@dataclass(frozen=True)
class RampFigures:
    #: a over g·sin α: 5/7 on a flat track.
    share: float
    #: r_c: the radius the ball rolls on.
    contact_radius_m: float
    acceleration_m_s2: float
    #: T: the run from the top to the foot.
    run_s: float
    #: v₀ = a·T: at the foot, and the push that just reaches the top.
    foot_speed_m_s: float
    #: F = m·a: the force along the slope that speeds the ball up.
    force_n: float
    #: m·v₀: the ball's momentum at the foot.
    foot_momentum: float
    #: Each bell's ring, let go from the top.
    rings_s: tuple[float, ...]
    #: From the let-go to the first ring, then between rings.
    intervals_s: tuple[float, ...]
    #: From the start to the first bell, then between bells.
    gaps_m: tuple[float, ...]
    #: Each gap over the first.
    gap_ratios: tuple[float, ...]
    #: (longest − shortest interval) over their mean: 0 for an even beat.
    unevenness: float


def contact_radius_m(ramp: Ramp) -> float:
    """``r_c = √(r² − (w/2)²)``: from the ball's axis down to where it touches
    the groove's edges; the ball's radius on a flat track."""
    r = ramp.ball_m / 2
    half = ramp.groove_m / 2
    return math.sqrt(r * r - half * half)


def share(ramp: Ramp) -> float:
    """``1/(1 + (2/5)·(r/r_c)²)``: the share of ``g·sin α`` the rolling ball
    speeds up with."""
    r = ramp.ball_m / 2
    rc = contact_radius_m(ramp)
    return 1 / (1 + SOLID_BALL_INERTIA * (r / rc) ** 2)


def acceleration_m_s2(ramp: Ramp) -> float:
    """``a = g·sin α / (1 + I/(m·r_c²))``, the solid ball's ``I = (2/5)·m·r²``."""
    return G * math.sin(math.radians(ramp.angle_deg)) * share(ramp)


def run_s(ramp: Ramp) -> float:
    """``T = √(2L/a)``: from the top to the foot, let go at rest."""
    return math.sqrt(2 * ramp.length_m / acceleration_m_s2(ramp))


def _time(t_s: float) -> None:
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time is counted from the let-go or the push on")


def place_m(ramp: Ramp, t_s: float, pushed: bool = False) -> float:
    """How far down the track the ball is ``t_s`` after it was let go at the top
    (``½·a·t²``), or pushed up from the foot (``½·a·(t − T)²``); at rest at the
    foot once it has come back down."""
    _time(t_s)
    a, run = acceleration_m_s2(ramp), run_s(ramp)
    if pushed:
        return ramp.length_m if t_s >= 2 * run else 0.5 * a * (t_s - run) ** 2
    return ramp.length_m if t_s >= run else 0.5 * a * t_s * t_s


def speed_m_s(ramp: Ramp, t_s: float, pushed: bool = False) -> float:
    """The ball's speed down the track (negative up it): ``a·t``, or ``a·(t − T)``
    pushed, the foot reached at full speed; nought once it rests there."""
    _time(t_s)
    a, run = acceleration_m_s2(ramp), run_s(ramp)
    if pushed:
        return 0.0 if t_s > 2 * run else a * (t_s - run)
    return 0.0 if t_s > run else a * t_s


def _bells(ramp: Ramp, bells: tuple[float, ...]) -> None:
    if not FEWEST_BELLS <= len(bells) <= MOST_BELLS:
        raise ValueError(f"the track carries {FEWEST_BELLS} to {MOST_BELLS} bells")
    before = 0.0
    for s in bells:
        if not (math.isfinite(s) and s - before >= CLOSEST_M - 1e-12 and s <= ramp.length_m):
            raise ValueError(f"the bells stand down the track in order, at least {CLOSEST_M:g} m apart")
        before = s


def ring_s(ramp: Ramp, s_m: float) -> float:
    """``t = √(2s/a)``: when the ball, let go at the top, passes ``s_m`` down the track."""
    if not 0 <= s_m <= ramp.length_m:
        raise ValueError("a place on the track lies between the top and the foot")
    return math.sqrt(2 * s_m / acceleration_m_s2(ramp))


def rings(ramp: Ramp, bells: tuple[float, ...], pushed: bool = False) -> tuple[Ring, ...]:
    """Every ring, in the order heard: let go, each bell at ``t_k``; pushed,
    each on the way up at ``T − t_k`` and on the way down at ``T + t_k``."""
    _bells(ramp, bells)
    times = [ring_s(ramp, s) for s in bells]
    if not pushed:
        return tuple(Ring(time_s=t, bell=k) for k, t in enumerate(times))
    run = run_s(ramp)
    up = [Ring(time_s=run - t, bell=k) for k, t in reversed(list(enumerate(times)))]
    down = [Ring(time_s=run + t, bell=k) for k, t in enumerate(times)]
    return (*up, *down)


def _count(count: int) -> None:
    if isinstance(count, bool) or not isinstance(count, int) or not FEWEST_BELLS <= count <= MOST_BELLS:
        raise ValueError(f"the track carries {FEWEST_BELLS} to {MOST_BELLS} bells")


def even_bells(ramp: Ramp, count: int) -> tuple[float, ...]:
    """``s_k = L·(k/N)²``: the places that ring an even beat ``T/N``."""
    _count(count)
    return tuple(ramp.length_m * (k / count) ** 2 for k in range(1, count + 1))


def equal_bells(ramp: Ramp, count: int) -> tuple[float, ...]:
    """``s_k = L·k/N``: the bells evenly spaced, the last at the foot."""
    _count(count)
    # The share first, so the last bell stands at the foot exactly.
    return tuple(ramp.length_m * (k / count) for k in range(1, count + 1))


def _steps(values: list[float]) -> tuple[float, ...]:
    return tuple(b - a for a, b in zip([0.0, *values[:-1]], values, strict=True))


def intervals_s(ramp: Ramp, bells: tuple[float, ...]) -> tuple[float, ...]:
    """Let go at the top: from the let-go to the first ring, then between rings."""
    return _steps([r.time_s for r in rings(ramp, bells)])


def bell_hz(bell: int) -> float:
    """The ``bell``-th bell's tone, from the top: ``440·2^((n − 69)/12)``."""
    if isinstance(bell, bool) or not isinstance(bell, int) or not 0 <= bell < len(BELL_NOTES):
        raise ValueError(f"the bells are numbered 0 to {len(BELL_NOTES) - 1} from the top")
    return A4_HZ * 2 ** ((BELL_NOTES[bell] - A4_NUMBER) / 12)


def ring_level(since_s: float) -> float:
    """``e^(−t/τ)``, assumed: what is left of a bell's tone ``since_s`` after
    the ball struck it."""
    _time(since_s)
    return math.exp(-since_s / RING_S)


def figures(ramp: Ramp, bells: tuple[float, ...]) -> RampFigures:
    """The page's numbers for the track and its bells."""
    a, run = acceleration_m_s2(ramp), run_s(ramp)
    intervals = intervals_s(ramp, bells)
    gaps = _steps(list(bells))
    mean = sum(intervals) / len(intervals)
    return RampFigures(
        share=share(ramp),
        contact_radius_m=contact_radius_m(ramp),
        acceleration_m_s2=a,
        run_s=run,
        foot_speed_m_s=a * run,
        force_n=ramp.mass_kg * a,
        foot_momentum=ramp.mass_kg * a * run,
        rings_s=tuple(r.time_s for r in rings(ramp, bells)),
        intervals_s=intervals,
        gaps_m=gaps,
        gap_ratios=tuple(g / gaps[0] for g in gaps),
        unevenness=(max(intervals) - min(intervals)) / mean,
    )
