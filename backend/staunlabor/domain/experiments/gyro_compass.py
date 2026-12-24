"""The compass without a magnet (the page ``gyrocompass``): a fast wheel whose axle is kept level but may
turn freely about the upright, and which therefore swings to the north and comes to rest there.

**Why it turns.** The ground turns with the earth. Of that turn ``Ω`` a level axle feels only the part that
lies along the ground, ``Ω·cos λ`` at the latitude ``λ``, pointing north. The hanger that keeps the axle
level tips it along with the ground; a spinning wheel answers a forced turn by swinging sideways, its axle
towards the axis it is being turned about. With the axle ``φ`` off that axis the wheel's angular momentum
``L`` gives the turning moment ``M = L·Ω_h·sin φ`` about the upright, and

    ``I⊥·φ'' = −L·Ω_h·sin φ − c·φ'``,

the equation of a pendulum. The University of California, Santa Barbara, derives it for its demonstration
28.66 (`Constrained gyroscope (gyrocompass)`), Wikipedia's "Gyrocompass" by Lagrange's method. Small swings
take ``T = 2π·√(I⊥/(I·ω·Ω·cos λ))``; for a thin disc ``I⊥ = I/2``, so neither its mass nor its size counts.

**On the move** (:func:`turn_parts`). Who travels over the round earth turns about an axis too, at ``v/R``,
at right angles to the course. The wheel cannot tell the two turns apart and settles along the level part of
their sum: ``tan δ = v·cos C/(Ω·R·cos λ + v·sin C)`` to the west of north (Christou 1983, equation V-16, for
ship's compasses; Chalmers 1920 in words and with numbers). Travelling west as fast as the ground goes east
takes the turn, and with it the north, away.

**The wheel** (:data:`WHEEL_KG`, :data:`WHEEL_M`, 20 000 turns a minute) is the 1910 Anschütz ship's
compass's, 10 lb and 6 inches across (T. W. Chalmers, *The Gyroscopic Compass*, 1920), taken as a plain disc.
The damping is this site's choice.

**What it leaves out.** Everything that hangs on the wheel: with casing, float and pendulum the compass of
1910 swung once in some 61 minutes, 334 times as long as its bare wheel would (Chalmers). The axle's small
tilt, by which a ship's compass is really held level (a weight below the wheel) and damped. Friction in the
upright bearing that does not fade with the speed, which would stop the wheel anywhere. The earth's flattening,
the term in ``Ω²`` (a hundred-millionth of the first), and the errors while a vehicle speeds up or turns.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: The earth's turning in inertial space, rad/s, and its mean radius, m.
EARTH_RAD_S = 7.292115e-5
EARTH_M = 6_371_000.0
#: The wheel of the Anschütz compass of 1910: 10 lb and 6 inches across, as a plain disc.
WHEEL_KG = 10 * 0.45359237
WHEEL_M = 6 * 0.0254
#: A thin disc's moment of inertia about a diameter, in shares of that about its axle.
ACROSS = 0.5

LEAST_RPM = 1_000.0
MOST_RPM = 30_000.0
MOST_DAMPING = 1.0
MOST_START_DEG = 175.0
MOST_KMH = 2_000.0

#: The time loop's step and longest stretch, s.
STEP_S = 0.05
MOST_RUN_S = 1_200.0
#: Settled: this near to where it comes to rest, for good.
NEAR_DEG = 1.0
#: A level turn weaker than this directs nothing (at the pole it is naught but for rounding), rad/s.
LEAST_TURN = 1e-12


@dataclass(frozen=True)
class Setup:
    #: λ: how far from the equator, north or south alike.
    latitude_deg: float = 47.0
    #: ω: how fast the wheel spins, turns a minute.
    spin_rpm: float = 20_000.0
    #: c/I⊥: how strongly the swinging is damped, 1/s.
    damping_per_s: float = 0.2
    #: Where the axle points when it is let go, from north towards east.
    start_deg: float = 90.0
    #: v and C: how fast the wheel's stand travels, and where to, from north towards east.
    speed_kmh: float = 0.0
    course_deg: float = 0.0

    def __post_init__(self) -> None:
        if not 0 <= self.latitude_deg <= 90:
            raise ValueError("the latitude is 0 to 90 degrees")
        if not LEAST_RPM <= self.spin_rpm <= MOST_RPM:
            raise ValueError(f"the wheel spins {LEAST_RPM:g} to {MOST_RPM:g} times a minute")
        if not 0 <= self.damping_per_s <= MOST_DAMPING:
            raise ValueError(f"the damping is naught to {MOST_DAMPING:g} a second")
        if not abs(self.start_deg) <= MOST_START_DEG:
            raise ValueError(f"the axle starts at most {MOST_START_DEG:g} degrees off north")
        if not 0 <= self.speed_kmh <= MOST_KMH:
            raise ValueError(f"the stand travels at naught to {MOST_KMH:g} km/h")
        if not 0 <= self.course_deg <= 360:
            raise ValueError("the course is 0 to 360 degrees")


@dataclass(frozen=True)
class State:
    #: φ and φ': where the axle points, from north towards east, and how fast it turns.
    heading_deg: float
    rate_deg_s: float


@dataclass(frozen=True)
class CompassFigures:
    #: The level turn's parts to the north and to the west, and their sum, degrees an hour.
    north_deg_h: float
    west_deg_h: float
    turn_deg_h: float
    #: Where the axle comes to rest, from north towards east; None where nothing directs it.
    rest_deg: float | None
    #: How long a small swing takes without damping, s; None where nothing directs the axle.
    period_s: float | None
    #: The turning moment on this wheel with the axle across the turn, N·m.
    moment_nm: float
    #: How long until the axle stays within a degree of its rest; None if not within the longest run.
    settled_s: float | None


def turn_parts(s: Setup) -> tuple[float, float]:
    """The part of the stand's turn that lies along the ground, rad/s: to the north and to the west. The
    earth's own points north, the travel's to the left of the course."""
    course = math.radians(s.course_deg)
    travel = s.speed_kmh / 3.6 / EARTH_M
    north = EARTH_RAD_S * math.cos(math.radians(s.latitude_deg)) + travel * math.sin(course)
    return north, travel * math.cos(course)


def spin_rad_s(s: Setup) -> float:
    """``ω``: the wheel's spin, rad/s."""
    return 2 * math.pi * s.spin_rpm / 60


def disc_inertia() -> float:
    """``I = m·r²/2``: the wheel as a plain disc about its axle, kg·m²."""
    return WHEEL_KG * (WHEEL_M / 2) ** 2 / 2


def rest_deg(s: Setup) -> float | None:
    """Where the axle comes to rest: along the level turn, from north towards east (west is negative)."""
    north, west = turn_parts(s)
    if math.hypot(north, west) < LEAST_TURN:
        return None
    # The naught added turns −0 into 0.
    return math.degrees(math.atan2(-west, north)) + 0.0


def stiffness(s: Setup) -> float:
    """``L·Ω_h/I⊥``, 1/s²: how strongly the axle is drawn to its rest."""
    return spin_rad_s(s) * math.hypot(*turn_parts(s)) / ACROSS


def off(angle_deg: float) -> float:
    """An angle taken the short way round, −180 to 180 degrees."""
    return angle_deg - 360 * math.floor(angle_deg / 360 + 0.5)


def begin(s: Setup) -> State:
    """The axle held where it is to start, just let go."""
    return State(s.start_deg, 0.0)


def _step(s: Setup, y: tuple[float, float], h: float) -> tuple[float, float]:
    pull, rest = stiffness(s), math.radians(rest_deg(s) or 0.0)

    def rhs(_t: float, now: tuple[float, ...]) -> tuple[float, ...]:
        return now[1], -pull * math.sin(now[0] - rest) - s.damping_per_s * now[1]

    angle, rate = rk4(rhs, 0.0, y, h)
    return angle, rate


def advance(s: Setup, start: State, seconds: float) -> State:
    """The axle ``seconds`` later, in even steps of at most :data:`STEP_S`."""
    if not 0 <= seconds <= MOST_RUN_S:
        raise ValueError(f"a run is naught to {MOST_RUN_S:g} s long")
    steps = math.ceil(seconds / STEP_S - 1e-9)
    y = (math.radians(start.heading_deg), math.radians(start.rate_deg_s))
    for _ in range(steps):
        y = _step(s, y, seconds / steps)
    return State(math.degrees(y[0]), math.degrees(y[1]))


def path(s: Setup, start: State, seconds: float, samples: int) -> list[float]:
    """Where the axle points at ``samples`` even steps through the next ``seconds``, the start included."""
    out, y = [start.heading_deg], start
    for _ in range(samples):
        y = advance(s, y, seconds / samples)
        out.append(y.heading_deg)
    return out


def settled_s(s: Setup) -> float | None:
    """How long from the start until the axle stays within :data:`NEAR_DEG` of its rest; None where nothing
    directs or nothing damps it, or where the longest run is too short."""
    rest = rest_deg(s)
    if rest is None or s.damping_per_s == 0:
        return None
    pull = stiffness(s)
    held = pull * (1 - math.cos(math.radians(NEAR_DEG)))
    y = (math.radians(s.start_deg), 0.0)
    last = 0.0
    for i in range(round(MOST_RUN_S / STEP_S) + 1):
        away = off(math.degrees(y[0]) - rest)
        if abs(away) > NEAR_DEG:
            last = (i + 1) * STEP_S
        elif y[1] ** 2 / 2 + pull * (1 - math.cos(math.radians(away))) <= held:
            # Too little swing is left ever to leave the degree again.
            return last
        y = _step(s, y, STEP_S)
    return None


def figures(s: Setup) -> CompassFigures:
    """The page's numbers for ``s``."""
    north, west = turn_parts(s)
    turn = math.hypot(north, west)
    rest = rest_deg(s)
    hour = math.degrees(3600)
    return CompassFigures(
        north_deg_h=north * hour,
        west_deg_h=west * hour,
        turn_deg_h=turn * hour,
        rest_deg=rest,
        period_s=None if rest is None else 2 * math.pi / math.sqrt(stiffness(s)),
        moment_nm=disc_inertia() * spin_rad_s(s) * turn,
        settled_s=settled_s(s),
    )
