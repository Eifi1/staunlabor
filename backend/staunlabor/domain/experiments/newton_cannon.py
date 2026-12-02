"""Newton's cannon: a ball fired level from a mountain above the air, falling
round the Earth.

Newton's thought experiment (*De mundi systemate*, 1728): a cannon on a
mountain so high that no air brakes the ball. Fired ever faster, the ball
lands ever farther away; at one speed it falls round the whole Earth and comes
back over the mountain; faster, its path is an ellipse that reaches ever
higher; and from √2 times that speed it does not come back.

**The model.** The Earth a sphere of radius ``R`` whose pull is ``GM/r²``
towards its centre, Newton's inverse square; the ball a point fired level from
the mountain's top. Its path stays in one plane through the Earth's centre, so
two coordinates carry it: ``ẍ = −GM·x/r³``, ``ÿ = −GM·y/r³``, stepped by
classical Runge–Kutta a second at a time. The ball lands where its distance
from the centre comes down to ``R`` (a millimetre below it, so rounding does
not land a ball skimming the ground), found within the step by halving it; a
lap is counted where the angle it has swept round the centre passes a whole
turn; beyond six Earth radii it is out of the picture and the run ends.

**The closed forms** beside the loop, for the page's marks and its picture:
the circle's speed ``√(GM/r)``, the escape speed ``√(2GM/r)``, the circle's
period ``2π·√(r³/GM)``, the least speed that does not land, and the far side
of the path, from the energy and the angular momentum, which both stay.

**What it leaves out, and why.** The air: Newton put his mountain above it,
and so does the page. The Earth's turning under the cannon: the speeds here
are against the stars, not against the turning ground, which would lend a shot
to the east some of its own speed. The Earth's flattening and uneven pull, the
Moon and the Sun: small beside the Earth's pull over a few laps, and each a
model of its own. The ball's own pull on the Earth: a cannonball moves the
Earth by nothing a page could show.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth's GM, m³/s²: the geocentric gravitational constant (IAU's current
#: best estimate), known far better than G or the Earth's mass alone.
GM_M3_S2 = 3.986004418e14

#: The Earth's mean radius, m: 6371 km, the globally averaged value.
EARTH_RADIUS_M = 6.371e6

#: The time step, s. A low orbit turns 0.07° a step and the fastest shot the
#: page allows 0.13°, where Runge–Kutta's error is far below a millimetre a lap.
STEP_S = 1.0

#: A run's samples: one every this many steps.
SAMPLE_EVERY = 30

#: The longest run, s: two days, the far side of the widest path in the picture
#: and back.
MAX_S = 172_800.0

#: Beyond this distance from the centre the ball has left the picture: six
#: Earth radii, where the drawn Earth is still a disc and not a dot.
FAR_M = 6 * EARTH_RADIUS_M

#: The highest mountain and the fastest shot the engine takes: the top of a low
#: orbit's heights, and past the escape speed from the ground.
MAX_HEIGHT_M = 2_000e3
MAX_SPEED_M_S = 15_000.0

#: How far below the ground a ball must come to have landed, m. A ball fired on
#: the circle from a mountain of no height skims the ground, and rounding in the
#: last bit of its distance must not land it; a millimetre is ten million times
#: that rounding and nothing the picture or a figure shows.
GROUND_SLACK_M = 1e-3

#: (x, y, ẋ, ẏ): m and m/s, the Earth's centre at the origin, the mountain's top
#: on the y axis and the shot along x.
State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Cannon:
    """The mountain's height above the ground and the speed of the shot,
    fired level."""

    height_m: float = 200e3
    speed_m_s: float = 6000.0

    def __post_init__(self) -> None:
        if not 0 <= self.height_m <= MAX_HEIGHT_M:
            raise ValueError(f"the mountain is between 0 and {MAX_HEIGHT_M / 1e3:g} km high")
        if not 0 <= self.speed_m_s <= MAX_SPEED_M_S:
            raise ValueError(f"a shot is between 0 and {MAX_SPEED_M_S / 1e3:g} km/s")

    @property
    def radius_m(self) -> float:
        """The mountain's top, from the Earth's centre."""
        return EARTH_RADIUS_M + self.height_m


def circular_speed_m_s(height_m: float) -> float:
    """The speed that keeps the ball on a circle at ``height_m``: there the
    pull, GM/r², is just what turns it, v²/r."""
    return math.sqrt(GM_M3_S2 / (EARTH_RADIUS_M + height_m))


def escape_speed_m_s(height_m: float) -> float:
    """The least speed from which the ball never comes back: its energy,
    ½v² − GM/r, no longer below zero; √2 times the circle's speed."""
    return math.sqrt(2 * GM_M3_S2 / (EARTH_RADIUS_M + height_m))


def circular_period_s(height_m: float) -> float:
    """One lap of the circle at ``height_m``."""
    r = EARTH_RADIUS_M + height_m
    return 2 * math.pi * math.sqrt(r**3 / GM_M3_S2)


def grazing_speed_m_s(height_m: float) -> float:
    """The least level speed that does not land: the ellipse whose far side
    just touches the ground, its semi-major axis (r + R)/2 in the energy."""
    r = EARTH_RADIUS_M + height_m
    return math.sqrt(2 * GM_M3_S2 * EARTH_RADIUS_M / (r * (r + EARTH_RADIUS_M)))


def far_side_m(c: Cannon) -> float | None:
    """The path's other apsis, from the Earth's centre: below the mountain for a
    shot slower than the circle (0 for none at all), above it for a faster one;
    None once the ball does not come back. A level shot starts at an apsis; the
    energy and the angular momentum, both kept, give the other:
    r₂ = r²v²/(2GM − r·v²)."""
    r, v = c.radius_m, c.speed_m_s
    rest = 2 * GM_M3_S2 - r * v * v
    if rest <= 0:
        return None
    return r * r * v * v / rest


def period_s(c: Cannon) -> float | None:
    """One lap of the path, Kepler's third law on its semi-major axis, half the
    mountain's distance and the far side's; None once the ball does not come
    back. For a shot that lands, the lap of the ellipse it would fly through an
    Earth shrunk to a point."""
    far = far_side_m(c)
    if far is None:
        return None
    a = (c.radius_m + far) / 2
    return 2 * math.pi * math.sqrt(a**3 / GM_M3_S2)


def energy_per_kg(y: State) -> float:
    """½v² − GM/r: the motion's energy and the height's, per kilogram, nought
    for a ball that just escapes."""
    x, z, vx, vz = y
    return 0.5 * (vx * vx + vz * vz) - GM_M3_S2 / math.hypot(x, z)


def angular_momentum_per_kg(y: State) -> float:
    """x·ẏ − y·ẋ, m²/s: negative, the shot going round clockwise."""
    x, z, vx, vz = y
    return x * vz - z * vx


def start(c: Cannon) -> State:
    return 0.0, c.radius_m, c.speed_m_s, 0.0


def _rates(y: State) -> State:
    x, z, vx, vz = y
    r2 = x * x + z * z
    pull = -GM_M3_S2 / (r2 * math.sqrt(r2))
    return vx, vz, pull * x, pull * z


def _ahead(y: State, k: State, h: float) -> State:
    return (y[0] + h * k[0], y[1] + h * k[1], y[2] + h * k[2], y[3] + h * k[3])


def _rk4(y: State, h: float) -> State:
    # Written out, as the funnel's: four numbers and a cheap pull, where the
    # generic step's tuples would cost more than the physics.
    k1 = _rates(y)
    k2 = _rates(_ahead(y, k1, h / 2))
    k3 = _rates(_ahead(y, k2, h / 2))
    k4 = _rates(_ahead(y, k3, h))
    return (
        y[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        y[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        y[2] + h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        y[3] + h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
    )


#: Halvings of a step that find the landing within it: 2⁻⁴⁰ of a second,
#: where the ball moves a hundredth of a micrometre.
LANDING_HALVINGS = 40


def _to_ground_s(y: State) -> float:
    """How long after ``y`` the ball comes down to the ground, within the step
    that took it below: a Runge–Kutta step of that length from ``y``, its length
    halved in on. Not the straight line between the two steps, which misses the
    curved path by up to a few metres; and halving rather than Newton's steps,
    since a ball that grazes the ground meets it at almost no sinking speed."""
    lo, hi = 0.0, STEP_S
    for _ in range(LANDING_HALVINGS):
        mid = (lo + hi) / 2
        x, z, _, _ = _rk4(y, mid)
        if math.hypot(x, z) > EARTH_RADIUS_M - GROUND_SLACK_M:
            lo = mid
        else:
            hi = mid
    return hi


def _swept(a: State, b: State) -> float:
    """The angle from ``a``'s place to ``b``'s round the centre, positive along
    the shot (clockwise)."""
    return math.atan2(a[1] * b[0] - a[0] * b[1], a[0] * b[0] + a[1] * b[1])


@dataclass(frozen=True)
class Lap:
    #: When the ball came back over the mountain, s.
    end_s: float
    period_s: float


@dataclass(frozen=True)
class Flight:
    t: float
    y: State
    #: "flying", "landed" or "away" (out of the picture).
    outcome: str
    #: The angle swept round the Earth's centre since the shot, rad.
    around_rad: float
    laps: int
    lap_start_s: float


def begin(c: Cannon) -> Flight:
    return Flight(t=0.0, y=start(c), outcome="flying", around_rad=0.0, laps=0, lap_start_s=0.0)


def advance(flight: Flight) -> tuple[Flight, Lap | None]:
    """One step, and the lap it completes if it completes one."""
    if flight.outcome != "flying":
        return flight, None
    y = _rk4(flight.y, STEP_S)
    t = flight.t + STEP_S
    r = math.hypot(y[0], y[1])
    if r <= EARTH_RADIUS_M - GROUND_SLACK_M:
        # Found within the step, and put on the ground from the millimetre
        # below it where it counts as landed.
        tau = _to_ground_s(flight.y)
        x, z, vx, vz = _rk4(flight.y, tau)
        onto = EARTH_RADIUS_M / math.hypot(x, z)
        landed: State = (x * onto, z * onto, vx, vz)
        around = flight.around_rad + _swept(flight.y, landed)
        return (
            Flight(
                t=flight.t + tau,
                y=landed,
                outcome="landed",
                around_rad=around,
                laps=flight.laps,
                lap_start_s=flight.lap_start_s,
            ),
            None,
        )
    around = flight.around_rad + _swept(flight.y, y)
    outcome = "away" if r >= FAR_M else "flying"
    lap = None
    laps = flight.laps
    lap_start = flight.lap_start_s
    if math.floor(around / (2 * math.pi)) > laps:
        # When the swept angle passed the next whole turn, between the two steps.
        mark = 2 * math.pi * (laps + 1)
        crossed = flight.t + (mark - flight.around_rad) / (around - flight.around_rad) * STEP_S
        lap = Lap(end_s=crossed, period_s=crossed - lap_start)
        laps += 1
        lap_start = crossed
    return Flight(t=t, y=y, outcome=outcome, around_rad=around, laps=laps, lap_start_s=lap_start), lap


def ground_m(flight: Flight) -> float:
    """How far round the ground the ball has come from the mountain's foot."""
    return EARTH_RADIUS_M * flight.around_rad


def height_m(flight: Flight) -> float:
    return math.hypot(flight.y[0], flight.y[1]) - EARTH_RADIUS_M


def speed_m_s(flight: Flight) -> float:
    return math.hypot(flight.y[2], flight.y[3])


@dataclass(frozen=True)
class OrbitRun:
    t: tuple[float, ...]
    x_m: tuple[float, ...]
    y_m: tuple[float, ...]
    laps: tuple[Lap, ...]
    outcome: str
    #: When the ball landed or left the picture, or the run's end.
    end_s: float
    #: How far round the ground it came, m: where it landed, or as far as it got.
    ground_m: float


def run(c: Cannon, duration_s: float) -> OrbitRun:
    """The shot for ``duration_s``, or until it lands or leaves the picture: a
    sample every ``SAMPLE_EVERY`` steps and the last moment."""
    if not 0 < duration_s <= MAX_S:
        raise ValueError(f"a run lasts more than nothing and at most {MAX_S:g} s")
    flight = begin(c)
    ts: list[float] = []
    xs: list[float] = []
    ys: list[float] = []
    laps: list[Lap] = []
    steps = round(duration_s / STEP_S)
    for i in range(steps + 1):
        if i % SAMPLE_EVERY == 0:
            ts.append(flight.t)
            xs.append(flight.y[0])
            ys.append(flight.y[1])
        if flight.outcome != "flying" or i == steps:
            break
        flight, lap = advance(flight)
        if lap is not None:
            laps.append(lap)
    if ts[-1] != flight.t:
        ts.append(flight.t)
        xs.append(flight.y[0])
        ys.append(flight.y[1])
    return OrbitRun(
        t=tuple(ts),
        x_m=tuple(xs),
        y_m=tuple(ys),
        laps=tuple(laps),
        outcome=flight.outcome,
        end_s=flight.t,
        ground_m=ground_m(flight),
    )
