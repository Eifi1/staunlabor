"""A boomerang thrown upright and spinning: how its flight curves, how it leans over by itself, and
whether it comes back to the hand.

**The boomerang** is a cross of two strips, 30 cm from tip to tip (Wikipedia's "Boomerang": most sport
boomerangs weigh 70 to 110 g and span 250 to 300 mm), so its moment of inertia is ``J = m·a²/3``. Its
fast turning blades are averaged over a turn into a disc that lifts (H. Hunt, "Boomerang Theory",
Cambridge 2001; the same averaging is Hess's, as Y. Liu and C. Jones, arXiv:2610.10472, describe it).
A place on the disc, ``r`` from the middle, meets the air with ``U = u·sin θ + ω·r``: more where the
blades run forwards, at the top, than where they run back.

**The forces** (:func:`loads`). A strip lifts with ``½·ρ·C·U²`` per area (Hunt's equation 4). Summed
over the disc that is his equations 5 and 6: a force ``F = ¼·ρ·(u² + a²ω²)·C·π·a²`` across the disc and
a couple ``M = ¼·ρ·u·a²·ω·C·π·a²`` that would tip the top over. Added here, derived the same way: the
disc also moves across itself, with ``w`` towards its lifting side, which takes ``S·w/U`` from the lift
coefficient (``S`` the lift's slope with the angle at which the air comes); the lift stands at right
angles to the air each strip meets, so it does no work; and a drag ``½·ρ·D·U²`` along the strip.

**The turning** (:func:`rates`). A spinning body answers a couple sideways: ``M = J·ω·Ω`` (Hunt's
equation 2). The axis runs after the flight, ``Ω = M/(J·ω)``, and as ``M`` grows with ``u·ω``, the
circle ``R = V/Ω = 4J/(ρ·C·π·a⁴)`` holds neither the speed nor the spin (his equation 7). A cross flies
it with the blade tips √2 times as fast as the whole (his equation 8). Leaning over is mostly the
weight's doing here: the path sinks, and the axis, which runs after it, rises. A second couple adds to
it: the lift pushes a little ahead of the middle, since the blades behind fly in air the ones before
them have disturbed (E. Esser, "What Makes Boomerangs Come Back?", UCLA: "the drafting effect"); here
by the share ``AHEAD`` of the radius. Without it the page's throw leans 36° instead of 50° at its end.

**Chosen, not measured**: the lift coefficient of the page's boomerang (of the swept disc, not of the
wood), ``SLOPE``, ``DRAG`` and ``AHEAD``, so that a throw such as people make comes back. The page says
so: the paths are the model's, the circle's rule is Hunt's. The circle is a tight one: the page's throw gets
9 m away, where Wikipedia gives most sport boomerangs a range of 20 to 40 m; the page says that too.

**The flight** (:func:`flight`) is stepped by classical Runge–Kutta every 5 ms from a hand 1.7 m up
until the boomerang is within reach again, lies on the ground, or has flown 20 s.

**What it leaves out**: wind; the wobble of the axis; that a blade running back slower than the flight
meets the air from behind, near the middle always and at 20 m/s and 20 turns a second out to the tip:
Hunt's sums count its lift as if from the front, and it is small there; that the lift falls off when the
air comes too steeply; the angled shape, whose weight and lift are not the same all round; the hand.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air at the sea and 15 °C, kg/m³, and standard gravity, m/s².
AIR_KG_M3 = 1.225
GRAVITY_MS2 = 9.80665
#: a: from the middle to a blade's tip, metres.
RADIUS_M = 0.15
#: Chosen: how much the disc's lift coefficient grows a radian, its drag coefficient, and how far ahead
#: of the middle the lift pushes, as a share of the radius.
SLOPE = 0.6
DRAG = 0.015
AHEAD = 0.04

#: The hand's height; within reach means nearer than two metres along the ground and lower than 2.5 m,
#: once it has been three metres away.
HAND_M = 1.7
REACH_M = 2.0
REACH_UP_M = 2.5
AWAY_M = 3.0
#: The step, how many steps from one kept moment to the next, and the longest flight, seconds.
STEP_S = 0.005
KEEP = 4
LONGEST_S = 20.0

#: What a throw may be: m/s, turns a second, degrees from upright, degrees upwards, grams, the lift.
SPEED_MS = (10.0, 30.0)
SPIN_REV_S = (10.0, 30.0)
LEAN_DEG = (0.0, 90.0)
CLIMB_DEG = (0.0, 20.0)
MASS_G = (50.0, 120.0)
LIFT = (0.0, 0.25)

#: Place, velocity, the axis towards the lifting side, and the spin in radians a second.
State = tuple[float, float, float, float, float, float, float, float, float, float]


@dataclass(frozen=True)
class Throw:
    #: V: how fast the boomerang leaves the hand, and how fast it spins.
    speed_ms: float = 20.0
    spin_rev_s: float = 20.0
    #: How far its top leans outwards, away from the thrower's head: 0 upright, 90 flat.
    lean_deg: float = 10.0
    #: How far above the horizon it is thrown.
    climb_deg: float = 5.0
    #: m and C: its mass and its lift coefficient, taken for the swept disc; naught is a plain stick.
    mass_g: float = 70.0
    lift: float = 0.2

    def __post_init__(self) -> None:
        for value, (low, high), words in (
            (self.speed_ms, SPEED_MS, "a boomerang is thrown at 10 to 30 m/s"),
            (self.spin_rev_s, SPIN_REV_S, "a boomerang spins 10 to 30 times a second"),
            (self.lean_deg, LEAN_DEG, "a boomerang leans 0 to 90 degrees"),
            (self.climb_deg, CLIMB_DEG, "a boomerang is thrown 0 to 20 degrees upwards"),
            (self.mass_g, MASS_G, "a boomerang weighs 50 to 120 grams"),
            (self.lift, LIFT, "the lift coefficient is 0 to 0.25"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(words)


@dataclass(frozen=True)
class World:
    """What acts beside the lift; a test takes parts of it away."""

    gravity_ms2: float = GRAVITY_MS2
    drag: float = DRAG
    ahead: float = AHEAD


EARTH = World()


@dataclass(frozen=True)
class Loads:
    #: F: across the disc, towards the lifting side; against the flight in the disc's plane, N.
    lift_n: float
    drag_n: float
    #: M: the couple that would tip the top over; what brakes the spin, N·m.
    couple_nm: float
    brake_nm: float


@dataclass(frozen=True)
class Moment:
    t_s: float
    #: Ahead of the thrower, to his left, above the ground.
    x_m: float
    y_m: float
    z_m: float
    speed_ms: float
    spin_rev_s: float
    #: 0 upright, 90 flat with the lifting side up.
    lean_deg: float
    #: Which way the axis points, seen from above: ahead and to the left.
    axis_x: float
    axis_y: float
    #: F at this moment.
    lift_n: float


@dataclass(frozen=True)
class Flight:
    #: Every fiftieth of a second, and the last moment.
    moments: tuple[Moment, ...]
    #: "caught" within reach, "landed", or "aloft" after the longest flight.
    ended: str
    farthest_m: float
    highest_m: float
    #: How far from the thrower along the ground it ended.
    miss_m: float


@dataclass(frozen=True)
class BoomerangFigures:
    #: R: the circle's radius in the simplest model; None for a stick without lift.
    radius_m: float | None
    #: F and M as it leaves the hand, the weight, and Ω: how fast its axis turns.
    lift_n: float
    weight_n: float
    couple_nm: float
    turn_rad_s: float
    #: The spin at which that force bends just that circle.
    circle_spin_rev_s: float
    #: How fast the top and the bottom tip meet the air at the start, and the upper half's share of the lift.
    top_ms: float
    bottom_ms: float
    top_share: float


def inertia(throw: Throw) -> float:
    """``J = m·a²/3``: a cross of two strips about its middle, kg·m²."""
    return throw.mass_g / 1000 * RADIUS_M**2 / 3


def loads(lift: float, drag: float, u: float, w: float, spin: float) -> Loads:
    """The disc's forces and couples: ``u`` along its plane, ``w`` across it towards the lifting side,
    ``spin`` in radians a second. The averages of ``U``, ``U²`` and their products over the disc. One term is
    held back: where the tips run slower than the flight, the air also pushes the blades running back, so the
    drag of the flight brakes the spin in proportion to the spin and can never turn it round."""
    a = RADIUS_M
    tip = a * spin
    disc = AIR_KG_M3 * math.pi * a**2
    return Loads(
        lift_n=disc * (lift * (u**2 + tip**2) / 4 - SLOPE * tip * w / 3),
        drag_n=disc * (drag * tip * u / 3 + lift * u * w / 4),
        couple_nm=disc * a * (lift * tip * u / 4 - SLOPE * u * w / 6),
        brake_nm=disc * a * (drag * (u * min(u, tip) / 6 + tip**2 / 5) + lift * tip * w / 4 - SLOPE * w**2 / 3),
    )


def rates(s: State, throw: Throw, world: World) -> State:
    """How the state changes: Newton for the middle, the gyroscope's rule for the axis."""
    _, _, _, vx, vy, vz, lx, ly, lz, spin = s
    m, j = throw.mass_g / 1000, inertia(throw)
    w = vx * lx + vy * ly + vz * lz
    ex, ey, ez = vx - w * lx, vy - w * ly, vz - w * lz
    u = math.sqrt(ex * ex + ey * ey + ez * ez)
    if u > 0:
        ex, ey, ez = ex / u, ey / u, ez / u
    f = loads(throw.lift, world.drag, u, w, spin)
    turn = f.couple_nm / (j * spin)
    over = world.ahead * RADIUS_M * f.lift_n / (j * spin)
    return (
        vx,
        vy,
        vz,
        (f.lift_n * lx - f.drag_n * ex) / m,
        (f.lift_n * ly - f.drag_n * ey) / m,
        (f.lift_n * lz - f.drag_n * ez) / m - world.gravity_ms2,
        over * (ey * lz - ez * ly) - turn * ex,
        over * (ez * lx - ex * lz) - turn * ey,
        over * (ex * ly - ey * lx) - turn * ez,
        -f.brake_nm / j,
    )


def start(throw: Throw) -> State:
    """As it leaves the hand: ahead along x, the lifting side to the left and, leaning, upwards."""
    lean, climb = math.radians(throw.lean_deg), math.radians(throw.climb_deg)
    v = throw.speed_ms
    return (
        0.0,
        0.0,
        HAND_M,
        v * math.cos(climb),
        0.0,
        v * math.sin(climb),
        -math.sin(lean) * math.sin(climb),
        math.cos(lean),
        math.sin(lean) * math.cos(climb),
        2 * math.pi * throw.spin_rev_s,
    )


def step(s: State, throw: Throw, world: World = EARTH) -> State:
    """Classical Runge–Kutta over ``STEP_S``, the axis brought back to length one."""

    def along(k: State, h: float) -> State:
        return tuple(x + h * r for x, r in zip(s, k, strict=True))  # type: ignore[return-value]

    k1 = rates(s, throw, world)
    k2 = rates(along(k1, STEP_S / 2), throw, world)
    k3 = rates(along(k2, STEP_S / 2), throw, world)
    k4 = rates(along(k3, STEP_S), throw, world)
    n = [x + STEP_S / 6 * (a + 2 * b + 2 * c + d) for x, a, b, c, d in zip(s, k1, k2, k3, k4, strict=True)]
    long = math.sqrt(n[6] ** 2 + n[7] ** 2 + n[8] ** 2)
    return (*n[:6], n[6] / long, n[7] / long, n[8] / long, n[9])  # type: ignore[return-value]


def _moment(i: int, s: State, throw: Throw) -> Moment:
    w = s[3] * s[6] + s[4] * s[7] + s[5] * s[8]
    u = math.sqrt(max(0.0, s[3] ** 2 + s[4] ** 2 + s[5] ** 2 - w * w))
    return Moment(
        t_s=i * STEP_S,
        x_m=s[0],
        y_m=s[1],
        z_m=max(0.0, s[2]),
        speed_ms=math.sqrt(s[3] ** 2 + s[4] ** 2 + s[5] ** 2),
        spin_rev_s=s[9] / (2 * math.pi),
        lean_deg=math.degrees(math.asin(max(-1.0, min(1.0, s[8])))),
        axis_x=s[6],
        axis_y=s[7],
        lift_n=loads(throw.lift, DRAG, u, w, s[9]).lift_n,
    )


def flight(throw: Throw) -> Flight:
    """The throw stepped until it is within reach again, on the ground, or 20 s in the air."""
    s = start(throw)
    moments = [_moment(0, s, throw)]
    farthest, highest, away, ended = 0.0, HAND_M, 0.0, "aloft"
    last = round(LONGEST_S / STEP_S)
    for i in range(1, last + 1):
        s = step(s, throw)
        away = math.sqrt(s[0] ** 2 + s[1] ** 2)
        farthest, highest = max(farthest, away), max(highest, s[2])
        if s[2] <= 0:
            ended = "landed"
        elif farthest > AWAY_M and away < REACH_M and s[2] < REACH_UP_M:
            ended = "caught"
        if i % KEEP == 0 or ended != "aloft" or i == last:
            moments.append(_moment(i, s, throw))
        if ended != "aloft":
            break
    return Flight(tuple(moments), ended, farthest, highest, away)


def radius_m(throw: Throw) -> float | None:
    """``R = 4J/(ρ·C·π·a⁴)``: Hunt's equation 7; no circle without lift."""
    if throw.lift == 0:
        return None
    return 4 * inertia(throw) / (AIR_KG_M3 * throw.lift * math.pi * RADIUS_M**4)


def figures(throw: Throw) -> BoomerangFigures:
    """The page's numbers for the throw as it leaves the hand."""
    spin = 2 * math.pi * throw.spin_rev_s
    tip = RADIUS_M * spin
    f = loads(throw.lift, DRAG, throw.speed_ms, 0.0, spin)
    return BoomerangFigures(
        radius_m=radius_m(throw),
        lift_n=f.lift_n,
        weight_n=throw.mass_g / 1000 * GRAVITY_MS2,
        couple_nm=f.couple_nm,
        turn_rad_s=f.couple_nm / (inertia(throw) * spin),
        circle_spin_rev_s=math.sqrt(2) * throw.speed_ms / (2 * math.pi * RADIUS_M),
        top_ms=throw.speed_ms + tip,
        bottom_ms=abs(throw.speed_ms - tip),
        top_share=0.5 + 8 / (3 * math.pi) * throw.speed_ms * tip / (throw.speed_ms**2 + tip**2),
    )
