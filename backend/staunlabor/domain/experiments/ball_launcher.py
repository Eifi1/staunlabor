"""The ball launcher: a ball pushed between two spinning wheels flies out;
with both wheels equally fast it flies straight, with one faster it spins and
its path bends (the page ``launcher``).

The exhibit is a two-wheel pitching machine: two wheels turning against each
other, their rims a ball's width apart, grip the ball on opposite sides and
throw it. Side by side they spin it about an upright axis and the ball bends
to the left or the right; one above the other they give it backspin, and it
floats, or topspin, and it dives.

**The throw.** The ball rolls on both rims without slipping (Wikipedia,
"Rolling": the points of contact move as the surfaces they touch). Its two
contact points lie a diameter apart, across the direction of the throw ``d``;
from the first wheel to the second points ``e``. A ball moving at ``v`` and
spinning at ``ω⃗`` has the velocity ``v·d + ω⃗ × (∓r·e)`` at those points, and
with ``ω⃗ = ω·(d × e)`` they move at ``v + r·ω`` and ``v − r·ω``. Set equal to
the rims' ``v₁`` and ``v₂``::

    v = (v₁ + v₂)/2,    ω = (v₁ − v₂)/(2r),    S = r·ω/v = (v₁ − v₂)/(v₁ + v₂)

so the spin factor ``S`` is the rims' difference over their sum, whatever the
ball's size. The ball leaves as fast as the rims' mean. The Magnus force
``∝ ω̂ × v̂`` then points along ``e``: the ball bends towards the slower wheel.

**The flight.** Gravity, the drag ``½·ρ·C_D·A·v²`` against the velocity and
the Magnus force ``½·ρ·C_L·A·v²`` along ``ω̂ × v̂`` (Nathan, *Am. J. Phys.* 76,
2008, Eqs. 1 and 2), with ``C_L`` from the spin factor ``S = r·ω⊥/v`` of the
spin's part across the flight, ``ω⊥ = |ω⃗ × v̂|``::

    m·dv⃗/dt = m·g⃗ − ½·ρ·C_D·A·|v|·v⃗ + ½·ρ·C_L(S)·A·|v|²·(ω⃗ × v⃗)/|ω⃗ × v⃗|

stepped by classical Runge–Kutta every :data:`STEP_S`, the landing and the
crossing of the chosen distance each placed within its step by halving it.
The spin stays as the wheels gave it.

**The ball** is a baseball, because the measurements of a spinning ball's lift
that a two-wheel machine has been used for are a baseball's: Nathan threw an
official ball (0.145 kg, radius 36.4 mm) from such a machine and found
``C_L`` against ``S`` between 0.09 and 0.6, well described by the bilinear
fit of Sawicki, Hubbard and Stronge (2003), ``C_L = 1.5·S`` below
``S = 0.1`` and ``0.09 + 0.6·S`` above (as Meyer and Bohn, *Am. J. Phys.* 76,
2008, write it). Its drag ``C_D`` = 0.35, Kagan and Nathan's 0.346 for a
pitch (*Phys. Teach.* 52, 2014; their pitches range from 0.28 to 0.58); the
air 1.23 kg/m³, Nathan's.

**What it leaves out, and why.** The spin's slow decay in flight (a flight
here lasts a second or two); the drag's change with speed (a baseball's
"drag crisis") and with spin, and the lift's slight dependence on the speed
at a given ``S``, which Nathan found weak; the seams' orientation; the fit's
reach past ``S`` = 0.6, where it is extended as a straight line (one wheel
standing gives ``S`` = 1); the wheels' grip, which here is perfect, and the
ball's squeeze between them; wind. The ground ends the flight.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The ball: an official baseball, Nathan's (2008) numbers.
BALL_KG = 0.145
BALL_RADIUS_M = 0.0364
#: The air's density, kg/m³: Nathan's.
AIR_KG_M3 = 1.23
#: The drag coefficient: Kagan and Nathan's 0.346 for a pitched ball, to two digits.
DRAG = 0.35
#: The lift coefficient against the spin factor, Sawicki, Hubbard and Stronge's
#: fit: ``LIFT_LOW·S`` below ``LIFT_KNEE``, ``LIFT_OFFSET + LIFT_SLOPE·S`` above.
LIFT_LOW = 1.5
LIFT_KNEE = 0.1
LIFT_OFFSET = 0.09
LIFT_SLOPE = 0.6

#: The fastest rim, m/s: 180 km/h, so the machine throws at up to 112 mph.
RIM_MAX_M_S = 50.0
#: The slowest throw, m/s: the rims' mean must carry the ball off the machine.
LAUNCH_MIN_M_S = 1.0
ELEVATION_MAX_DEG = 45.0
HEIGHT_MAX_M = 2.0
AIR_MAX_KG_M3 = 1.5
DISTANCE_MIN_M = 1.0
DISTANCE_MAX_M = 60.0

#: The step, s: the drag halves the speed over seconds and the lift turns the
#: path by a tenth of a degree a step at most; a tenth of it moves where the
#: ball lands by a hundredth of a nanometre.
STEP_S = 5e-3
#: Halvings of a step that place a landing or a crossing within it: 2⁻⁴⁰ of a
#: step, where the ball moves a fraction of a picometre.
CUT_HALVINGS = 40
#: The longest flight, s: the fastest throw, at 45° from 2 m and without air,
#: lands after 7.3 s.
MAX_DURATION_S = 12.0

Layout = Literal["side", "stacked"]
Vec = tuple[float, float, float]


@dataclass(frozen=True)
class Launcher:
    """The machine and its throw. ``x`` runs to the right, ``y`` forward along
    the ground, ``z`` up; the ball leaves at ``(0, 0, height)``."""

    #: ``v₁``: the first wheel's rim, left (side by side) or below (stacked), m/s.
    wheel1_m_s: float = 30.0
    #: ``v₂``: the second wheel's rim, right or above, m/s.
    wheel2_m_s: float = 20.0
    #: Side by side (the spin's axis upright: the ball bends sideways) or one
    #: above the other (the axis level: back- or topspin).
    layout: Layout = "side"
    #: The throw's angle above the level.
    elevation_deg: float = 10.0
    #: Where the ball leaves the machine, above the ground.
    height_m: float = 1.0
    #: Where the bend is read, along the ground from the machine.
    distance_m: float = 15.0
    #: ``ρ``: none, the ball flies as in a vacuum.
    air_kg_m3: float = AIR_KG_M3

    def __post_init__(self) -> None:
        for rim in (self.wheel1_m_s, self.wheel2_m_s):
            if not 0.0 <= rim <= RIM_MAX_M_S:
                raise ValueError(f"a wheel's rim turns at between 0 and {RIM_MAX_M_S:g} m/s")
        if (self.wheel1_m_s + self.wheel2_m_s) / 2 < LAUNCH_MIN_M_S:
            raise ValueError(f"the wheels throw the ball at {LAUNCH_MIN_M_S:g} m/s at least")
        if self.layout not in ("side", "stacked"):
            raise ValueError("the wheels stand side by side or one above the other")
        if not 0.0 <= self.elevation_deg <= ELEVATION_MAX_DEG:
            raise ValueError(f"the machine throws at between 0° and {ELEVATION_MAX_DEG:g}° up")
        if not 0.0 <= self.height_m <= HEIGHT_MAX_M:
            raise ValueError(f"the machine throws from between 0 and {HEIGHT_MAX_M:g} m above the ground")
        if not DISTANCE_MIN_M <= self.distance_m <= DISTANCE_MAX_M:
            raise ValueError(f"the bend is read between {DISTANCE_MIN_M:g} and {DISTANCE_MAX_M:g} m away")
        if not 0.0 <= self.air_kg_m3 <= AIR_MAX_KG_M3:
            raise ValueError(f"the air's density is between 0 and {AIR_MAX_KG_M3:g} kg/m³")


def launch_speed_m_s(launcher: Launcher) -> float:
    """``v = (v₁ + v₂)/2``: the ball leaves at the rims' mean."""
    return (launcher.wheel1_m_s + launcher.wheel2_m_s) / 2


def spin_rad_s(launcher: Launcher) -> float:
    """``ω = (v₁ − v₂)/(2r)``, positive when the first wheel is the faster."""
    return (launcher.wheel1_m_s - launcher.wheel2_m_s) / (2 * BALL_RADIUS_M)


def turns_per_s(launcher: Launcher) -> float:
    """The spin in turns a second, whichever way."""
    return abs(spin_rad_s(launcher)) / (2 * math.pi)


def spin_factor(launcher: Launcher) -> float:
    """``S = r·ω/v`` at the launch, which is ``|v₁ − v₂|/(v₁ + v₂)``."""
    return BALL_RADIUS_M * abs(spin_rad_s(launcher)) / launch_speed_m_s(launcher)


def lift_coefficient(s: float) -> float:
    """``C_L`` at the spin factor ``s``: Sawicki, Hubbard and Stronge's two lines."""
    if s < 0:
        raise ValueError("a spin factor is naught or more")
    return LIFT_LOW * s if s < LIFT_KNEE else LIFT_OFFSET + LIFT_SLOPE * s


def heading(launcher: Launcher) -> Vec:
    """``d``: the direction of the throw."""
    a = math.radians(launcher.elevation_deg)
    return (0.0, math.cos(a), math.sin(a))


def across(launcher: Launcher) -> Vec:
    """``e``: from the first wheel's contact to the second's, across the throw:
    to the right side by side, up (square to the throw) one above the other."""
    if launcher.layout == "side":
        return (1.0, 0.0, 0.0)
    a = math.radians(launcher.elevation_deg)
    return (0.0, -math.sin(a), math.cos(a))


def cross(a: Vec, b: Vec) -> Vec:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def spin_vector(launcher: Launcher) -> Vec:
    """``ω⃗ = ω·(d × e)``, rad/s: the spin that rolls the ball on both rims."""
    w = spin_rad_s(launcher)
    axis = cross(heading(launcher), across(launcher))
    return (w * axis[0], w * axis[1], w * axis[2])


def _push(air: float) -> float:
    """``½·ρ·A/m``, 1/m: what turns a coefficient and a speed squared into an acceleration."""
    return air * math.pi * BALL_RADIUS_M**2 / (2 * BALL_KG)


def drag_accel(v: Vec, air: float) -> Vec:
    """``−½·ρ·C_D·A·|v|·v⃗/m``."""
    k = -_push(air) * DRAG * math.hypot(*v)
    return (k * v[0], k * v[1], k * v[2])


def lift_accel(v: Vec, spin: Vec, air: float) -> Vec:
    """``½·ρ·C_L(S)·A·|v|²/m`` along ``ω⃗ × v⃗``, ``S = r·|ω⃗ × v⃗|/|v|²``; naught
    for a ball that does not spin across its flight."""
    c = cross(spin, v)
    turn = math.hypot(*c)
    if turn == 0.0:
        return (0.0, 0.0, 0.0)
    speed2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2
    k = _push(air) * lift_coefficient(BALL_RADIUS_M * turn / speed2) * speed2 / turn
    return (k * c[0], k * c[1], k * c[2])


def rates(state: tuple[float, ...], spin: Vec, air: float) -> tuple[float, ...]:
    """``(ṙ, v̇)`` of the state ``(x, y, z, vx, vy, vz)``: gravity, drag, lift."""
    v = (state[3], state[4], state[5])
    d = drag_accel(v, air)
    lift = lift_accel(v, spin, air)
    return (v[0], v[1], v[2], d[0] + lift[0], d[1] + lift[1], d[2] + lift[2] - G)


def start(launcher: Launcher) -> tuple[float, ...]:
    d = heading(launcher)
    v = launch_speed_m_s(launcher)
    return (0.0, 0.0, launcher.height_m, v * d[0], v * d[1], v * d[2])


@dataclass(frozen=True)
class Crossing:
    """Where the ball passes the chosen distance."""

    t_s: float
    x_m: float
    z_m: float


@dataclass(frozen=True)
class Flight:
    """One flight, the ball's place every step and where it ends."""

    t: tuple[float, ...]
    x_m: tuple[float, ...]
    y_m: tuple[float, ...]
    z_m: tuple[float, ...]
    #: Down on the ground (or still up after :data:`MAX_DURATION_S`).
    landed: bool
    end_s: float
    #: At the distance, or None if it lands before.
    crossing: Crossing | None


def _cut(y: tuple[float, ...], spin: Vec, air: float, axis: int, limit: float) -> tuple[float, tuple[float, ...]]:
    """The part of a step from ``y`` after which the coordinate ``axis``
    reaches ``limit`` (forward, 1, growing to the distance; up, 2, falling to
    the ground), by halving: a Runge–Kutta step of that length each time, not a
    straight line between the step's ends, which misses the curved path."""
    lo, hi = 0.0, STEP_S
    for _ in range(CUT_HALVINGS):
        mid = (lo + hi) / 2
        at = rk4(lambda _t, s: rates(s, spin, air), 0.0, y, mid)
        before = at[axis] < limit if axis == 1 else at[axis] >= limit
        if before:
            lo = mid
        else:
            hi = mid
    return hi, rk4(lambda _t, s: rates(s, spin, air), 0.0, y, hi)


def fly(launcher: Launcher, spinning: bool = True) -> Flight:
    """The ball from the machine to the ground, with the wheels' spin or, to
    compare, without any."""
    spin = spin_vector(launcher) if spinning else (0.0, 0.0, 0.0)
    air = launcher.air_kg_m3
    y = start(launcher)
    ts, xs, ys, zs = [0.0], [y[0]], [y[1]], [y[2]]
    t, crossing, landed = 0.0, None, False
    for _ in range(round(MAX_DURATION_S / STEP_S)):
        nxt = rk4(lambda _t, s: rates(s, spin, air), 0.0, y, STEP_S)
        down = nxt[2] < 0.0
        land_s, land = _cut(y, spin, air, 2, 0.0) if down else (STEP_S, nxt)
        if crossing is None and nxt[1] >= launcher.distance_m:
            cross_s, at = _cut(y, spin, air, 1, launcher.distance_m)
            if cross_s <= land_s:
                crossing = Crossing(t_s=t + cross_s, x_m=at[0], z_m=at[2])
        t, y = t + land_s, land
        ts.append(t)
        xs.append(y[0])
        ys.append(y[1])
        zs.append(y[2])
        if down:
            landed = True
            break
    return Flight(t=tuple(ts), x_m=tuple(xs), y_m=tuple(ys), z_m=tuple(zs), landed=landed, end_s=t, crossing=crossing)


@dataclass(frozen=True)
class LauncherFigures:
    launch_m_s: float
    #: ``ω``, signed: positive with the first wheel the faster.
    spin_rad_s: float
    turns_per_s: float
    spin_factor: float
    lift_coefficient: float
    #: The Magnus force and the drag at the launch, over the ball's mass.
    lift_m_s2: float
    drag_m_s2: float
    #: The lift over the ball's weight.
    lift_share: float
    flight_s: float
    #: Where the spinning ball lands: along the ground and to the side.
    landing_m: float
    landing_side_m: float
    #: Where it lands without spin.
    plain_landing_m: float
    #: The spinning ball's highest point.
    top_m: float
    #: At the distance: how far the spinning ball is from the one without spin,
    #: to the right (side by side) or up (stacked); None if either lands first.
    bend_m: float | None
    #: When, and how high, the spinning ball passes the distance.
    distance_s: float | None
    distance_height_m: float | None


def _bend_m(launcher: Launcher, spun: Flight, plain: Flight) -> float | None:
    if spun.crossing is None or plain.crossing is None:
        return None
    if launcher.layout == "side":
        return spun.crossing.x_m - plain.crossing.x_m
    return spun.crossing.z_m - plain.crossing.z_m


def figures(launcher: Launcher) -> LauncherFigures:
    spun = fly(launcher)
    plain = fly(launcher, spinning=False)
    v = start(launcher)[3:]
    lift = math.hypot(*lift_accel(v, spin_vector(launcher), launcher.air_kg_m3))
    return LauncherFigures(
        launch_m_s=launch_speed_m_s(launcher),
        spin_rad_s=spin_rad_s(launcher),
        turns_per_s=turns_per_s(launcher),
        spin_factor=spin_factor(launcher),
        lift_coefficient=lift_coefficient(spin_factor(launcher)),
        lift_m_s2=lift,
        drag_m_s2=math.hypot(*drag_accel(v, launcher.air_kg_m3)),
        lift_share=lift / G,
        flight_s=spun.end_s,
        landing_m=spun.y_m[-1],
        landing_side_m=spun.x_m[-1],
        plain_landing_m=plain.y_m[-1],
        top_m=max(spun.z_m),
        bend_m=_bend_m(launcher, spun, plain),
        distance_s=spun.crossing.t_s if spun.crossing else None,
        distance_height_m=spun.crossing.z_m if spun.crossing else None,
    )
