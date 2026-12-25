"""The free kick round the wall (the page ``freekick``): a spinning football that sets off well wide
of the goal, passes beside the wall and comes back into the net.

**The place.** The ball lies on the ground in front of the middle of the goal, ``distance_m`` from the line.
The opponents stand 9.15 m away, as the Laws of the Game ask (Wikipedia, "Free kick (association football)"),
between the ball and the goal's middle; the goal is 8 yards wide and 8 feet high inside its frame (Wikipedia,
"Football pitch"). A player takes 0.5 m of the wall and is 1.8 m tall, and nobody jumps: assumed. A frame
12 cm thick is assumed too.

**The forces** (:func:`rates`; Kiratidis and Leinweber, arXiv:1710.02784, Eqs. 1, 2 and 12). Gravity, the drag
``½·ρ·C_D·A·v²`` against the flight and the Magnus force ``½·ρ·C_L·A·v²`` along ``ŝ × v̂``, the spin's axis
crossed with the flight. The axis stands upright (pure sidespin), so a ball turning anticlockwise as seen from
above bends to the left. Both coefficients depend on the speed and on the spin factor ``S = r·ω/v``, the skin's
speed over the flight's.

* **Drag** (:func:`drag_coefficient`): their fit (Eq. 5, Table 1) to wind-tunnel measurements of the Tango 12, a
  ball of 32 panels. Slow, the air leaves the ball early and ``C_D`` is near 0.5; around 12.9 m/s it falls to
  under 0.2, the drag crisis. Spin adds ``b·S`` (Eq. 7), with ``b`` = 0.533: their 0.514, measured on another
  ball, times their own correction (Eq. 6) for this one.
* **Lift** (:func:`lift_coefficient`): ``C_L = 0.35·(1 − e^(−b·S))``, ``b = 0.0000239·Re``, from Carré, Goodwill and
  Haake (*Proc. IMechE C* 219, 2005, Eq. 3 and Table 2), a football in a wind tunnel. Their second term is left
  out: it is under 0.0055 above a Reynolds number of 170 000 (and as printed in the author's version it does not
  give their own figure). They measured from 90 000 to 290 000 and up to ``S`` = 0.5. The Reynolds number is held
  between 170 000, our own bound, below which the term left out would count, and their 290 000; ``S`` at 0.5 at most,
  for the drag at 0.4. Beyond 290 000 there are measurements of another ball, the Teamgeist (Kiratidis and
  Leinweber's Fig. 7, up to 455 172): near the page's start they read about 0.29.

At the page's start this gives ``C_D`` = 0.30 and ``C_L`` = 0.27. Bray and Kerwin (*J. Sports Sci.* 21, 2003) found
0.25 to 0.30 and 0.23 to 0.29 from videos of real free kicks.

**Where the sources disagree.** Carré, Goodwill and Haake found the drag hardly changed by spin; the wind
tunnel behind Kiratidis and Leinweber's Fig. 6 found it to grow by 0.5·S. The second is taken, because only with
it does the drag of a spinning ball come out as in the filmed kicks.

**Solving it.** Six equations by classical Runge–Kutta every :data:`STEP_S`, the passing of the wall and the
end, at the goal line or on the ground, placed within their step by halving it. The same kick is flown again
without spin; the bend is the distance between the two on the goal line.

**What it leaves out.** The spin's slowing (Carré and others reckon 1 % at worst in such a kick); wind; a spin
axis that leans, which makes the ball dive or float as well; the seams' place, and the wobble of a ball that
hardly spins; the force's turning round below some 9 m/s, which Carré and others measured; the goalkeeper; what
a ball does after it touches a player, the frame or the ground.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The ball: Kiratidis and Leinweber's 0.43 kg and 0.22 m, within the Laws' 410–450 g and 68–70 cm round.
BALL_KG = 0.43
RADIUS_M = 0.11
#: Air at 15 °C at sea level: density, kg/m³, and kinematic viscosity, m²/s.
AIR_KG_M3 = 1.225
AIR_M2_S = 1.46e-5

#: The drag of a ball of 32 panels that does not spin (Tango 12, their Table 1): slow, where it falls and how
#: abruptly (m/s), its least, and its slow rise from one speed to the other.
DRAG_SLOW = 0.5452
CRISIS_M_S = 12.86
CRISIS_WIDTH_M_S = 1.304
DRAG_LEAST = 0.1657
DRAG_FAST = 0.1953
RISE_FROM_M_S = 16.22
RISE_TO_M_S = 35.0
#: What spin adds to the drag, for each unit of the spin factor, and the largest one measured.
DRAG_SPIN = 0.533
DRAG_SPIN_TO = 0.4

#: The lift: its ceiling, how fast it climbs, and the Reynolds numbers and spin factor it is held within.
LIFT_MOST = 0.35
LIFT_CLIMB = 0.0000239
LIFT_FROM = 170_000.0
LIFT_TO = 290_000.0
LIFT_SPIN_TO = 0.5

#: The Laws' distance of the wall and the goal's inside: half its width and its height, m.
WALL_M = 9.15
GOAL_HALF_M = 3.66
GOAL_HIGH_M = 2.44
#: Assumed: the frame's thickness, a player's room in the wall and height.
FRAME_M = 0.12
PLAYER_WIDE_M = 0.5
PLAYER_HIGH_M = 1.8

#: The sliders' ends: speed (m/s), turns a second (anticlockwise from above is positive), degrees to the right
#: and up, metres to the goal line, players in the wall.
SPEED_M_S = (15.0, 35.0)
SPIN_REV_S = (-12.0, 12.0)
DIRECTION_DEG = (-30.0, 30.0)
ELEVATION_DEG = (5.0, 35.0)
DISTANCE_M = (17.0, 35.0)
PLAYERS = (0, 8)

STEP_S = 0.01
#: Halvings of a step that place a passing within it.
CUT_HALVINGS = 40
#: The longest flight, s: the fastest and steepest kick is down after 4.
LONGEST_S = 6.0

Outcome = Literal["goal", "wall", "frame", "wide", "over", "short"]
State = tuple[float, ...]


@dataclass(frozen=True)
class Kick:
    """One free kick. ``x`` runs to the right, ``y`` towards the goal, ``z`` up."""

    speed_m_s: float = 25.0
    #: Turns a second, positive anticlockwise as seen from above: the ball bends to the left.
    spin_rev_s: float = 8.0
    #: Where the ball sets off: to the right of the goal's middle, and up.
    direction_deg: float = 16.0
    elevation_deg: float = 15.0
    #: From the ball to the goal line.
    distance_m: float = 22.0
    #: How many stand in the wall.
    players: int = 6

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.speed_m_s, SPEED_M_S, "the ball leaves the foot at {} to {} m/s"),
            (self.spin_rev_s, SPIN_REV_S, "the ball turns {} to {} times a second"),
            (self.direction_deg, DIRECTION_DEG, "the ball sets off {} to {} degrees to the right"),
            (self.elevation_deg, ELEVATION_DEG, "the ball sets off {} to {} degrees up"),
            (self.distance_m, DISTANCE_M, "the goal line is {} to {} m away"),
            (self.players, PLAYERS, "{} to {} whole players stand in the wall"),
        ):
            if not low <= value <= high:
                raise ValueError(what.format(f"{low:g}", f"{high:g}"))
        if self.players != int(self.players):
            raise ValueError(f"{PLAYERS[0]} to {PLAYERS[1]} whole players stand in the wall")


def spin_factor(speed_m_s: float, spin_rev_s: float) -> float:
    """``S = r·ω/v``, whichever way the ball turns."""
    return RADIUS_M * 2 * math.pi * abs(spin_rev_s) / speed_m_s


def reynolds(speed_m_s: float) -> float:
    """``Re = 2r·v/ν``."""
    return 2 * RADIUS_M * speed_m_s / AIR_M2_S


def drag_coefficient(speed_m_s: float, spin_rev_s: float) -> float:
    """``C_D``: Kiratidis and Leinweber's Eq. 5 for the Tango 12, and Eq. 7 for the spin."""
    v = speed_m_s
    slow = (DRAG_SLOW - DRAG_LEAST) / (1 + math.exp((v - CRISIS_M_S) / CRISIS_WIDTH_M_S))
    gate = 1 / (1 + math.exp(-(v - RISE_FROM_M_S) / CRISIS_WIDTH_M_S))
    rise = gate * (v - RISE_FROM_M_S) / (RISE_TO_M_S - RISE_FROM_M_S) * (DRAG_FAST - DRAG_LEAST)
    return slow + DRAG_LEAST + rise + DRAG_SPIN * min(spin_factor(v, spin_rev_s), DRAG_SPIN_TO)


def lift_coefficient(speed_m_s: float, spin_rev_s: float) -> float:
    """``C_L = 0.35·(1 − e^(−0.0000239·Re·S))``, ``Re`` and ``S`` held to what was measured."""
    held = min(max(reynolds(speed_m_s), LIFT_FROM), LIFT_TO)
    return LIFT_MOST * (1 - math.exp(-LIFT_CLIMB * held * min(spin_factor(speed_m_s, spin_rev_s), LIFT_SPIN_TO)))


def push_n(speed_m_s: float) -> float:
    """``½·ρ·A·v²``: what a coefficient is multiplied by."""
    return AIR_KG_M3 * math.pi * RADIUS_M**2 * speed_m_s**2 / 2


def rates(state: State, spin_rev_s: float) -> State:
    """``(ṙ, v̇)`` of ``(x, y, z, vx, vy, vz)``: drag, the Magnus force across the flight, gravity. With the axis
    upright ``ŝ × v̂`` is ``(−vy, vx, 0)/v`` for a ball turning anticlockwise from above."""
    vx, vy, vz = state[3], state[4], state[5]
    v = math.sqrt(vx * vx + vy * vy + vz * vz)
    unit = push_n(v) / (BALL_KG * v)
    drag = drag_coefficient(v, spin_rev_s) * unit
    lift = math.copysign(lift_coefficient(v, spin_rev_s), spin_rev_s) * unit
    return (vx, vy, vz, -drag * vx - lift * vy, -drag * vy + lift * vx, -drag * vz - G)


@dataclass(frozen=True)
class Moment:
    t_s: float
    x_m: float
    y_m: float
    z_m: float
    speed_m_s: float


@dataclass(frozen=True)
class Flight:
    """One flight, as if no wall stood there: a moment every step, the last at the goal line or on the ground."""

    moments: tuple[Moment, ...]
    #: Passing the wall's place; None if the ball is down before.
    wall: Moment | None
    #: The last moment is on the goal line.
    reached: bool


def _moment(t: float, y: State) -> Moment:
    return Moment(t, y[0], y[1], y[2], math.sqrt(y[3] ** 2 + y[4] ** 2 + y[5] ** 2))


def _cut(y: State, spin: float, done: Callable[[State], bool]) -> tuple[float, State]:
    """The part of a step from ``y`` after which ``done`` holds, by halving, and the state then."""
    low, high = 0.0, STEP_S
    for _ in range(CUT_HALVINGS):
        mid = (low + high) / 2
        if done(rk4(lambda _t, s: rates(s, spin), 0.0, y, mid)):
            high = mid
        else:
            low = mid
    return high, rk4(lambda _t, s: rates(s, spin), 0.0, y, high)


def fly(kick: Kick, spin_rev_s: float) -> Flight:
    """The kick's ball turning ``spin_rev_s`` times a second (the kick's own spin, or none to compare)."""
    across, up = math.radians(kick.direction_deg), math.radians(kick.elevation_deg)
    level = kick.speed_m_s * math.cos(up)
    y: State = (
        0.0,
        0.0,
        RADIUS_M,
        level * math.sin(across),
        level * math.cos(across),
        kick.speed_m_s * math.sin(up),
    )
    moments, wall, reached = [_moment(0.0, y)], None, False
    for i in range(round(LONGEST_S / STEP_S)):
        t, h = i * STEP_S, STEP_S
        after = rk4(lambda _t, s: rates(s, spin_rev_s), 0.0, y, h)
        over = after[1] >= kick.distance_m or after[2] < RADIUS_M
        if over:
            h, after = _cut(y, spin_rev_s, lambda s: s[1] >= kick.distance_m or s[2] < RADIUS_M)
            reached = after[1] >= kick.distance_m
        if y[1] < WALL_M <= after[1]:
            at, there = _cut(y, spin_rev_s, lambda s: s[1] >= WALL_M)
            wall = _moment(t + at, there)
        y = after
        moments.append(_moment(t + h, y))
        if over:
            break
    return Flight(tuple(moments), wall, reached)


def wall_half_m(kick: Kick) -> float:
    """Half the wall's width."""
    return kick.players * PLAYER_WIDE_M / 2


def shade_m(kick: Kick) -> float:
    """How far to either side of the goal's middle the wall stops a ball that flies straight and low: the wall
    and the ball's radius, thrown on the goal line like a shadow."""
    return (wall_half_m(kick) + RADIUS_M) * kick.distance_m / WALL_M if kick.players else 0.0


def gap_m(kick: Kick, flight: Flight) -> float | None:
    """The room between the ball's skin and the wall's nearer end as it passes, negative within the wall's
    width; None without a wall or for a ball that is down before."""
    if flight.wall is None or kick.players == 0:
        return None
    return abs(flight.wall.x_m) - wall_half_m(kick) - RADIUS_M


def outcome(kick: Kick, flight: Flight) -> Outcome:
    """Where the kick ends: in the wall, on the ground before the line, in the goal, on its frame, or past it."""
    gap = gap_m(kick, flight)
    if gap is not None and gap < 0 and flight.wall is not None and flight.wall.z_m < PLAYER_HIGH_M + RADIUS_M:
        return "wall"
    if not flight.reached:
        return "short"
    end = flight.moments[-1]
    x, z = abs(end.x_m), end.z_m
    if x < GOAL_HALF_M - RADIUS_M and z < GOAL_HIGH_M - RADIUS_M:
        return "goal"
    if x < GOAL_HALF_M + FRAME_M + RADIUS_M and z < GOAL_HIGH_M + FRAME_M + RADIUS_M:
        return "frame"
    return "over" if x < GOAL_HALF_M else "wide"


@dataclass(frozen=True)
class KickFigures:
    outcome: Outcome
    #: The same kick without spin.
    plain_outcome: Outcome
    spin_factor: float
    drag_coefficient: float
    lift_coefficient: float
    #: The Magnus force as the ball sets off, and over the ball's weight.
    lift_n: float
    lift_weights: float
    #: The circle that force alone would bend the ball on; None without spin.
    circle_m: float | None
    #: Where the kick points on the goal line, to the right of its middle, and how far beyond the post.
    aim_m: float
    aim_beyond_m: float
    #: How far to either side the wall shades the goal line.
    shade_m: float
    gap_m: float | None
    #: How far the spin has moved the ball on the goal line, to the left; None if either ball is down before.
    bend_m: float | None
    #: Where it ends: across, up, when and how fast.
    end_x_m: float
    end_y_m: float
    end_z_m: float
    end_s: float
    end_m_s: float
    #: The slowest on the way: above :data:`CRISIS_M_S` the ball never comes to its drag crisis.
    slowest_m_s: float


def figures(kick: Kick, flight: Flight, plain: Flight) -> KickFigures:
    """The page's numbers, from the kick's flight and the one without spin. A ball in the wall ends there."""
    v, n = kick.speed_m_s, kick.spin_rev_s
    lift = lift_coefficient(v, n) * push_n(v)
    result = outcome(kick, flight)
    end = flight.wall if result == "wall" and flight.wall is not None else flight.moments[-1]
    aim = kick.distance_m * math.tan(math.radians(kick.direction_deg))
    return KickFigures(
        outcome=result,
        plain_outcome=outcome(kick, plain),
        spin_factor=spin_factor(v, n),
        drag_coefficient=drag_coefficient(v, n),
        lift_coefficient=lift_coefficient(v, n),
        lift_n=lift,
        lift_weights=lift / (BALL_KG * G),
        circle_m=BALL_KG * v * v / lift if lift > 0 else None,
        aim_m=aim,
        aim_beyond_m=abs(aim) - GOAL_HALF_M,
        shade_m=shade_m(kick),
        gap_m=gap_m(kick, flight),
        bend_m=plain.moments[-1].x_m - flight.moments[-1].x_m if flight.reached and plain.reached else None,
        end_x_m=end.x_m,
        end_y_m=end.y_m,
        end_z_m=end.z_m,
        end_s=end.t_s,
        end_m_s=end.speed_m_s,
        slowest_m_s=min(end.speed_m_s, *(m.speed_m_s for m in flight.moments if m.t_s <= end.t_s)),
    )
