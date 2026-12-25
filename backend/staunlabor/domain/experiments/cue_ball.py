"""The shot that brings the ball back: a cue ball struck low, its way to the
object ball, the full hit and what its spin does after it (the page ``cueball``).

The exhibit is the players' draw shot. The cue strikes a ball below its middle,
so it runs forwards and turns backwards; it hits another ball of the same mass
squarely, stands almost still for a moment, and comes back. The billiard table
of the page ``billiards`` takes the spin at the hit as given and asks for angles
after a cut; here the hit is always full and the page asks what that one leaves
out: how much of the backspin is still there when the ball arrives.

**The cue.** A level cue striking ``b·R`` above the middle (below: ``b < 0``)
gives ``ω = (5/2)·v·b/R²`` in Alciatore's lengths (TP B.8, from TP A.30), so the
spin carries the ball's rim at ``w = R·ω = (5/2)·b·v``, forwards counted as it
would turn rolling. At ``b = 2/5`` that is ``v``: it rolls from the start. Past
half the radius the tip slips off (TP B.8's "safe miscue limit").

**The cloth** (TP 4.1). While ``v`` and ``w`` differ, the point of contact slips
and friction ``μ·g`` acts against the slip: ``v`` changes at ``−μ·g``, ``w`` at
``+(5/2)·μ·g`` (the other way round where ``w > v``), until they are equal after
``2·|v − w|/(7·μ·g)``, at ``(5/7)·v + (2/7)·w``. Backspin is therefore used up
on the way, wholly after ``(2·|w|/(5·μ·g))·(v − |w|/5)``. Rolling, the ball slows
at ``μ_r·g`` (TP B.8's ``d_roll = v²/(2·μ_r·g)``).

**The hit** (TP B.8, from TP A.5). Two balls of one mass, hit full: the cue ball
keeps ``(1 − e)/2`` of its speed, the object ball gets the rest, ``(1 + e)/2``;
the cue ball keeps all of its spin, the object ball starts with none.

**The farthest it turns round from** (:func:`turn_m`). It rolls back when
``(5/7)·(1 − e)/2·v + (2/7)·w < 0`` at the hit. On the way ``v = v₀·(1 − τ)`` and
``w = −(5/2)·v₀·(|b| − τ)``, ``τ = μ·g·t/v₀``, so with ``k = (1 − e)/2`` the
last moment is ``τ = (|b| − k)/(1 − k)`` and the distance
``v₀²/(μ·g)·(τ − τ²/2)``: four times as far at twice the speed. For ``e = 1`` it
is TP 4.1's distance to a ball without spin. Derived; the page says so.

**The table.** Alciatore's "typical" values: a ball 2.25 in across, sliding
friction 0.2, rolling resistance 0.01 (the middle of 0.005 to 0.015), a
restitution of 0.95 (the middle of 0.92 to 0.98). A nine-foot table, 100 in
between the cushions; the object ball a quarter of that before the far cushion.

**What it leaves out, and why.** Friction between the two balls, which takes
some of the spin at the hit: with TP B.8's own fit some 8 % for the
page's shot, and gives the object ball a little of it; the cue's loss of speed
when it strikes off the middle (the speed set is the ball's); a cue held at a
slant and the hop it gives; side spin, cuts; the cushions' rebound: a ball that
reaches a cushion is followed no farther. Closed forms, nothing is stepped.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: A pool ball's radius: 2.25 in across.
RADIUS_M = 0.028575
#: Between the cushions of a nine-foot table, lengthwise: 100 in; how far along it the object ball lies.
TABLE_M = 2.54
OBJECT_M = 0.75 * TABLE_M
#: Where the cue ball's middle stands as it touches the object ball, naught on
#: the way; so far back and ahead from there it reaches a cushion.
BACK_M = OBJECT_M - 3 * RADIUS_M
AHEAD_M = TABLE_M - OBJECT_M + RADIUS_M
#: The rolling ball's resistance.
ROLLING = 0.01
#: ``m·R²/I`` of a solid ball.
SPIN = 5 / 2
#: Nearer than this to the place of the hit the ball counts as stopped there.
STOP_M = 0.005
#: The bounds of a shot: the cue's height in radii, the speed, the way, the cloth, the hit.
HEIGHTS = (-0.5, 0.5)
SPEEDS_M_S = (0.5, 5.0)
WAYS_M = (0.05, 1.5)
FRICTIONS = (0.15, 0.4)
RESTITUTIONS = (0.8, 1.0)

Outcome = Literal["short", "back", "stop", "ahead"]


@dataclass(frozen=True)
class Shot:
    #: ``b``: where the cue strikes, in radii above the middle (+) or below it (−).
    height: float = -0.4
    #: ``v₀``: the cue ball's speed as it leaves the cue.
    speed_m_s: float = 3.0
    #: ``d``: how far the cue ball runs until it touches the object ball.
    way_m: float = 0.6
    #: ``μ``: the sliding friction between ball and cloth.
    friction: float = 0.2
    #: ``e``: how much of the speed they meet at the balls part with.
    restitution: float = 0.95

    def __post_init__(self) -> None:
        def within(value: float, ends: tuple[float, float], what: str) -> None:
            if not ends[0] <= value <= ends[1]:
                raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")

        within(self.height, HEIGHTS, "the cue's height, in radii,")
        within(self.speed_m_s, SPEEDS_M_S, "the cue ball's speed, m/s,")
        within(self.way_m, WAYS_M, "the way to the object ball, m,")
        within(self.friction, FRICTIONS, "the cloth's friction")
        within(self.restitution, RESTITUTIONS, "the restitution")


@dataclass(frozen=True)
class Leg:
    """A stretch of a ball's way with steady accelerations: sliding or rolling."""

    sliding: bool
    start_s: float
    lasts_s: float
    x_m: float
    v_m_s: float
    #: ``w = R·ω``: how fast the spin carries the rim, forwards as in rolling.
    w_m_s: float
    #: How far the ball has turned by its start, radians.
    turned: float
    dv_m_s2: float
    dw_m_s2: float


@dataclass(frozen=True)
class Place:
    x_m: float
    v_m_s: float
    w_m_s: float
    turned: float


def _at(leg: Leg, t: float) -> Place:
    """``leg`` after ``t`` seconds of it."""
    return Place(
        x_m=leg.x_m + leg.v_m_s * t + leg.dv_m_s2 * t * t / 2,
        v_m_s=leg.v_m_s + leg.dv_m_s2 * t,
        w_m_s=leg.w_m_s + leg.dw_m_s2 * t,
        turned=leg.turned + (leg.w_m_s * t + leg.dw_m_s2 * t * t / 2) / RADIUS_M,
    )


def _reaches_s(leg: Leg, x_m: float) -> float | None:
    """When ``leg`` first comes to ``x_m``, or ``None``: the smaller positive root of its parabola."""
    gap = leg.x_m - x_m
    root = leg.v_m_s**2 - 2 * leg.dv_m_s2 * gap
    if root < 0:
        return None
    q = -(leg.v_m_s + math.copysign(math.sqrt(root), leg.v_m_s))
    times = [t for t in (q / leg.dv_m_s2, 2 * gap / q if q else -1.0) if 0 < t <= leg.lasts_s]
    return min(times, default=None)


def way(start: Place, start_s: float, friction: float, ends: tuple[float, float]) -> tuple[tuple[Leg, ...], bool]:
    """A ball's way from ``start``: it slides until it rolls, and rolls until it
    lies still; cut off where it comes to one of the two ``ends``, and whether it did."""
    legs: list[Leg] = []
    now, clock = start, start_s
    for sliding in (True, False):
        slip = now.v_m_s - now.w_m_s
        if sliding:
            if abs(slip) < 1e-12:
                continue
            pull = -math.copysign(friction * G, slip)
            leg = Leg(True, clock, 2 * abs(slip) / (7 * friction * G), *_flat(now), pull, -SPIN * pull)
        else:
            if now.v_m_s == 0:
                continue
            pull = -math.copysign(ROLLING * G, now.v_m_s)
            leg = Leg(False, clock, abs(now.v_m_s) / (ROLLING * G), *_flat(now), pull, pull)
        met = [t for t in (_reaches_s(leg, end) for end in ends) if t is not None]
        if met:
            cut = min(met)
            legs.append(Leg(leg.sliding, leg.start_s, cut, *_flat(now), leg.dv_m_s2, leg.dw_m_s2))
            return tuple(legs), True
        legs.append(leg)
        clock += leg.lasts_s
        then = _at(leg, leg.lasts_s)
        # Rolling, and at rest, the rim and the ball go exactly alike: set, or the last bit would slip on.
        speed = (5 * now.v_m_s + 2 * now.w_m_s) / 7 if sliding else 0.0
        now = Place(then.x_m, speed, speed, then.turned)
    return tuple(legs), False


def _flat(p: Place) -> tuple[float, float, float, float]:
    return p.x_m, p.v_m_s, p.w_m_s, p.turned


def end_s(legs: tuple[Leg, ...]) -> float:
    """When the last of ``legs`` ends; naught for a ball that never moves."""
    return legs[-1].start_s + legs[-1].lasts_s if legs else 0.0


def place(legs: tuple[Leg, ...], t: float) -> Place:
    """Where the ball is ``t`` seconds after the cue struck: past its last leg, where that ended."""
    leg = next((k for k in reversed(legs) if k.start_s <= t), legs[0])
    return _at(leg, min(max(t - leg.start_s, 0.0), leg.lasts_s))


@dataclass(frozen=True)
class Course:
    """A whole shot. ``x`` is counted from where the cue ball touches the object ball."""

    #: The cue ball up to the hit, and after it; without a hit, all of its way.
    before: tuple[Leg, ...]
    after: tuple[Leg, ...]
    #: The object ball, from the hit.
    target: tuple[Leg, ...]
    #: When they meet; ``None`` where the cue ball does not get so far.
    hit_s: float | None
    #: Whether each ball reaches a cushion.
    cue_cushion: bool
    target_cushion: bool


def course(shot: Shot) -> Course:
    start = Place(-shot.way_m, shot.speed_m_s, SPIN * shot.height * shot.speed_m_s, 0.0)
    before, met = way(start, 0.0, shot.friction, (-BACK_M, 0.0))
    if not met:
        return Course(before, (), (), None, False, False)
    hit_s = end_s(before)
    at = place(before, hit_s)
    kept = (1 - shot.restitution) / 2
    walls = (-BACK_M, AHEAD_M)
    after, cue_cushion = way(Place(0.0, kept * at.v_m_s, at.w_m_s, at.turned), hit_s, shot.friction, walls)
    pushed = Place(2 * RADIUS_M, (1 - kept) * at.v_m_s, 0.0, 0.0)
    target, target_cushion = way(pushed, hit_s, shot.friction, walls)
    return Course(before, after, target, hit_s, cue_cushion, target_cushion)


def turn_m(shot: Shot) -> float | None:
    """The farthest way after which the ball still rolls back from the hit;
    ``None`` where even at once it would not."""
    kept = (1 - shot.restitution) / 2
    spent = (-shot.height - kept) / (1 - kept)
    if spent <= 0:
        return None
    return shot.speed_m_s**2 / (shot.friction * G) * (spent - spent**2 / 2)


def roll_from_m(shot: Shot) -> float:
    """How far the cue ball slides, with nothing in its way, before it rolls:
    ``2·|6v² − 5·v·w − w²|/(49·μ·g)``."""
    v, w = shot.speed_m_s, SPIN * shot.height * shot.speed_m_s
    return 2 * abs(6 * v * v - 5 * v * w - w * w) / (49 * shot.friction * G)


@dataclass(frozen=True)
class CueballFigures:
    outcome: Outcome
    #: Where the cue ball ends, from the place of the hit: ahead +, behind −.
    rest_m: float
    #: It ends there because a cushion stands there.
    cushion: bool
    #: ``w₀``: the rim's speed from the spin the cue gives it.
    spin_m_s: float
    #: Its speed and its rim's as it touches the object ball.
    hit_speed_m_s: float | None
    hit_spin_m_s: float | None
    #: Its speed right after, and once it rolls.
    after_speed_m_s: float | None
    roll_speed_m_s: float | None
    #: The object ball's speed right after the hit.
    target_speed_m_s: float | None
    turn_m: float | None
    roll_from_m: float
    hit_s: float | None
    #: When nothing moves any more on the page.
    end_s: float


def _outcome(rest_m: float) -> Outcome:
    if abs(rest_m) < STOP_M:
        return "stop"
    return "back" if rest_m < 0 else "ahead"


def figures(shot: Shot) -> CueballFigures:
    """The page's numbers for ``shot``."""
    c = course(shot)
    spin, turn, roll = SPIN * shot.height * shot.speed_m_s, turn_m(shot), roll_from_m(shot)
    if c.hit_s is None:
        over = end_s(c.before)
        rest = place(c.before, over).x_m
        return CueballFigures("short", rest, False, spin, None, None, None, None, None, turn, roll, None, over)
    at = place(c.before, c.hit_s)
    after = place(c.after, c.hit_s) if c.after else Place(0.0, 0.0, 0.0, at.turned)
    rest = place(c.after, end_s(c.after)).x_m if c.after else 0.0
    return CueballFigures(
        outcome=_outcome(rest),
        rest_m=rest,
        cushion=c.cue_cushion,
        spin_m_s=spin,
        hit_speed_m_s=at.v_m_s,
        hit_spin_m_s=at.w_m_s,
        after_speed_m_s=after.v_m_s,
        roll_speed_m_s=(5 * after.v_m_s + 2 * after.w_m_s) / 7,
        target_speed_m_s=at.v_m_s - after.v_m_s,
        turn_m=turn,
        roll_from_m=roll,
        hit_s=c.hit_s,
        end_s=max(c.hit_s, end_s(c.after), end_s(c.target)),
    )
