"""Gaps that Jupiter sweeps (the page ``kirkwood``): 121 test bodies on paths between Mars and Jupiter, all
alike but for their distance, and Jupiter's pull on them for some ten thousand years. Beside them the
real asteroids, counted by distance.

**The places.** A body that goes round the Sun ``p`` times while Jupiter goes round ``q`` times has, by
Kepler's third law ``T² ∝ a³`` (Wikipedia, "Kepler's laws of planetary motion"), its semi-major axis at
``a_J·(q/p)^(2/3)``, with ``(1 + m)^(−1/3)`` for Jupiter's own mass ``m`` in Suns, which shortens Jupiter's
year (:func:`resonance_au`). Wikipedia's "Kirkwood gap" lists the gaps there: 3:1 at 2.502 au, 5:2 at 2.825,
7:3 at 2.958, 2:1 at 3.279.

**The meetings.** Body and Jupiter stand in line with the Sun once every synodic period, and between two
such meetings Jupiter goes on by ``360°/(T_J/T − 1)`` (:func:`meeting_deg`, derived for circles): at 3:1
half a round, so that all meetings fall in two places; off it they wander all the way round.

**The run** (:func:`leap`). The planar elliptic restricted three-body problem, the one Wisdom (1982) made his
map for: Sun, Jupiter on its fixed ellipse (JPL's approximate elements), massless bodies in Jupiter's plane.
In the Sun's frame each body feels the Sun, Jupiter's pull and minus Jupiter's pull on the Sun. The step is
Wisdom and Holman's (1991) splitting: half a step along the Kepler ellipse, a kick from Jupiter, half a step
along the ellipse. A plain leapfrog will not do: its error turns the ellipses even without Jupiter, at 3.15 au
and twenty steps a year by about as much as Jupiter does, the other way. The ellipse is walked with Gauss's f and g in
a universal variable, its functions as short power series: only ``+ − · /`` and square roots, which
IEEE 754 rounds the same everywhere, so that this engine and the browser's port agree to the last bit and a
chaotic path is the same path in both. Hence no sine, no power and no angle in the run.

**Lost.** Every :data:`LEAP_YEARS` years the bodies' eccentricities are read. A body whose path reaches
in to Mars's farthest point from the Sun, or out to Jupiter's nearest, is taken out: from there on planets
decide that the model does not have, or a close meeting it cannot follow.

**The real asteroids** (:data:`COUNTS`). The numbered asteroids of JPL's Small-Body Database by semi-major
axis, in bins of 0.01 au from 2.00 to 3.50 au, as fetched on 24 December 2026.

**What it leaves out, and what that costs.** Saturn, whose slow turning of the ellipses makes the real gaps
at 3:1, 5:2 and 7:3 chaotic throughout; the inner planets; the tilt of the paths; collisions and the push of
sunlight that brings new bodies in. So the run empties 3:1 only, and only for bodies whose ellipse lies the
right way; Lecar, Franklin, Holman and Murray's review (2001) puts the real clearing of 3:1 at a few
million years. Wisdom and Holman's paper itself was not read; the splitting is derived from the equations
above and held to a Runge-Kutta run of small steps by the test.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Sun's pull in au³ a year², for a year in which the Earth's distance goes round once.
SUN = 4 * math.pi * math.pi
#: Jupiter: semi-major axis and eccentricity (JPL's approximate elements, 1800 to 2050), and its mass in
#: Suns (JPL's astrodynamic parameters: 126 712 764.1 over 132 712 440 041.279 km³/s², its moons with it).
JUPITER_AU = 5.202887
JUPITER_E = 0.04838624
JUPITER_MASS = 126_712_764.1 / 132_712_440_041.279
#: Mars's farthest point from the Sun, from the same table: 1.52371034 au and 0.0933941.
MARS_FAR_AU = 1.52371034 * (1 + 0.0933941)
#: Jupiter's nearest.
JUPITER_NEAR_AU = JUPITER_AU * (1 - JUPITER_E)

#: The test bodies: one every hundredth of an au.
FIRST_HUNDREDTH = 210
LAST_HUNDREDTH = 330
#: Steps a year, years a leap, and the leaps in the page's run.
STEPS_YEAR = 4
LEAP_YEARS = 50
RUN_YEARS = 10_000

#: The gaps the page marks: rounds of the asteroid to rounds of Jupiter.
GAPS = ((3, 1), (5, 2), (7, 3), (2, 1))

#: The bodies counted as round 3:1, in hundredths of an au.
GAP_FIRST = 245
GAP_LAST = 255

#: Numbered asteroids by semi-major axis, from 2.00 au in bins of 0.01 au.
COUNTS_FROM = 200
COUNTS = (
    250,
    139,
    86,
    47,
    30,
    21,
    27,
    27,
    41,
    70,  # 2.00
    124,
    214,
    376,
    633,
    985,
    1554,
    2094,
    2650,
    3275,
    3947,  # 2.10
    4414,
    5010,
    5528,
    5834,
    6344,
    6460,
    7227,
    7887,
    8464,
    8915,  # 2.20
    9416,
    9884,
    10032,
    10227,
    10773,
    10828,
    11091,
    10890,
    11243,
    10748,  # 2.30
    9730,
    9728,
    8608,
    7562,
    6785,
    5781,
    4555,
    3485,
    2138,
    396,  # 2.40
    158,
    2561,
    5869,
    8308,
    10051,
    11042,
    11679,
    12762,
    12436,
    12344,  # 2.50
    12526,
    12746,
    12671,
    12286,
    12705,
    11275,
    11387,
    11298,
    11179,
    10921,  # 2.60
    9083,
    10076,
    10277,
    10191,
    10376,
    10402,
    11269,
    10713,
    9947,
    8431,  # 2.70
    7143,
    3872,
    388,
    2244,
    2966,
    3818,
    5284,
    3827,
    3048,
    2943,  # 2.80
    3201,
    3206,
    3187,
    2969,
    2715,
    1582,
    4475,
    5941,
    6517,
    7030,  # 2.90
    7271,
    7315,
    6883,
    7862,
    9250,
    9817,
    10510,
    10107,
    11071,
    11825,  # 3.00
    11748,
    11972,
    12058,
    11796,
    11694,
    11555,
    12576,
    11395,
    8933,
    7567,  # 3.10
    6241,
    4903,
    3700,
    2618,
    1772,
    834,
    261,
    77,
    66,
    61,  # 3.20
    78,
    97,
    116,
    136,
    152,
    185,
    241,
    251,
    217,
    240,  # 3.30
    251,
    224,
    277,
    270,
    220,
    182,
    151,
    97,
    82,
    90,  # 3.40
)


@dataclass(frozen=True)
class Setup:
    #: How far from round the bodies' paths are at the start.
    start_e: float = 0.15
    #: Where their nearest point to the Sun lies: across from Jupiter's, or on its side.
    side: str = "across"
    #: Jupiter's mass, in Jupiters.
    mass: float = 1.0
    #: The body the page follows.
    follow_au: float = 2.5

    def __post_init__(self) -> None:
        if not (math.isfinite(self.start_e) and 0 <= self.start_e <= 0.2):
            raise ValueError("a path starts with an eccentricity from 0 to 0.2")
        if self.side not in ("across", "same"):
            raise ValueError("the nearest point lies across from Jupiter's or on the same side")
        if not (math.isfinite(self.mass) and 0 <= self.mass <= 2):
            raise ValueError("Jupiter has 0 to 2 times its mass")
        body_of(self.follow_au)


@dataclass(frozen=True)
class Body:
    #: Place (au) and velocity (au a year), the Sun at the origin.
    x: float
    y: float
    u: float
    v: float
    #: The path's eccentricity as last read, and the greatest read so far.
    e: float
    top_e: float
    #: The year it was taken out.
    lost: int | None = None


@dataclass(frozen=True)
class Swarm:
    years: int
    jupiter: tuple[float, float, float, float]
    bodies: tuple[Body, ...]


@dataclass(frozen=True)
class Path:
    """A body's ellipse at the moment."""

    a_au: float
    e: float
    #: The eccentricity vector: it points to the nearest point, and is as long as ``e``.
    ex: float
    ey: float


@dataclass(frozen=True)
class KirkwoodFigures:
    #: The followed distance: its year, its rounds to one of Jupiter's, and how far Jupiter goes on between
    #: two meetings, in degrees.
    period_years: float
    ratio: float
    meeting_deg: float
    #: The real asteroids within 0.01 au of it.
    real: int
    #: The followed body: its ellipse now, how near it comes to the Sun, the greatest eccentricity so far.
    path: Path
    near_au: float
    top_e: float
    lost_year: int | None
    #: How many bodies are out: of all, and of the eleven round 3:1.
    lost: int
    lost_gap: int


def jupiter_year() -> float:
    """Jupiter's year from Kepler's third law, its own mass with it."""
    return math.sqrt(JUPITER_AU**3 / (1 + JUPITER_MASS))


def resonance_au(rounds: int, jupiter_rounds: int) -> float:
    """Where a body goes round ``rounds`` times to Jupiter's ``jupiter_rounds``."""
    return (jupiter_year() * jupiter_rounds / rounds) ** (2 / 3)


def body_of(a_au: float) -> int:
    """The number of the body that starts at ``a_au``."""
    k = round(a_au * 100) - FIRST_HUNDREDTH if math.isfinite(a_au) else -1
    if not 0 <= k <= LAST_HUNDREDTH - FIRST_HUNDREDTH or abs(a_au * 100 - FIRST_HUNDREDTH - k) > 1e-6:
        raise ValueError("the bodies start at every hundredth of an au from 2.10 to 3.30")
    return k


def _at_nearest(a: float, e: float, pull: float, sign: int) -> tuple[float, float, float, float]:
    """Place and velocity at the nearest point, on the x axis on the side of ``sign``."""
    r = a * (1 - e)
    return sign * r, 0.0, 0.0, sign * math.sqrt(pull * (1 + e) / r)


def begin(setup: Setup) -> Swarm:
    """Every body at its nearest point to the Sun, and Jupiter at its own."""
    sign = -1 if setup.side == "across" else 1
    pull = SUN * (1 + JUPITER_MASS * setup.mass)
    e = setup.start_e
    return Swarm(
        years=0,
        jupiter=_at_nearest(JUPITER_AU, JUPITER_E, pull, 1),
        bodies=tuple(
            Body(*_at_nearest(k / 100, e, SUN, sign), e=e, top_e=e) for k in range(FIRST_HUNDREDTH, LAST_HUNDREDTH + 1)
        ),
    )


def _drift(x: float, y: float, u: float, v: float, pull: float, t: float) -> tuple[float, float, float, float]:
    """``t`` years along the Kepler ellipse, without a sine: Newton's rule for the universal variable ``z``."""
    r0 = math.sqrt(x * x + y * y)
    out = x * u + y * v
    beta = 2 * pull / r0 - (u * u + v * v)
    z = t / r0 * (1 - out * t / (2 * r0 * r0))
    for _ in range(12):
        q = beta * z * z
        c2 = (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132 * (1 - q / 182)))))) / 2
        c3 = (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210)))))) / 6
        g1 = z * (1 - q * c3)
        g2 = z * z * c2
        g3 = z * z * z * c3
        r = r0 * (1 - q * c2) + out * g1 + pull * g2
        miss = (r0 * g1 + out * g2 + pull * g3 - t) / r
        z -= miss
        if -1e-13 * z <= miss <= 1e-13 * z:
            break
    f = 1 - pull * g2 / r0
    g = t - pull * g3
    fd = -pull * g1 / (r0 * r)
    gd = 1 - pull * g2 / r
    return f * x + g * u, f * y + g * v, fd * x + gd * u, fd * y + gd * v


def path_of(body: Body) -> Path:
    """The ellipse the body would keep to if Jupiter let go now."""
    r = math.sqrt(body.x * body.x + body.y * body.y)
    turn = body.x * body.v - body.y * body.u
    ex = body.v * turn / SUN - body.x / r
    ey = -body.u * turn / SUN - body.y / r
    a = 1 / (2 / r - (body.u * body.u + body.v * body.v) / SUN)
    return Path(a_au=a, e=math.sqrt(ex * ex + ey * ey), ex=ex, ey=ey)


def _pulls(
    jupiter: tuple[float, float, float, float], mass: float
) -> tuple[list[tuple[float, float, float, float]], float, tuple[float, float, float, float]]:
    """Jupiter through a leap: where it stands at each kick, and what the kick takes off for the Sun's own
    fall towards it. Its place after the leap comes last."""
    dt = 1 / STEPS_YEAR
    pull = SUN * (1 + JUPITER_MASS * mass)
    kick = SUN * JUPITER_MASS * mass * dt
    kicks = []
    jupiter = _drift(*jupiter, pull, dt / 2)
    for k in range(LEAP_YEARS * STEPS_YEAR):
        if k:
            jupiter = _drift(*jupiter, pull, dt)
        x, y = jupiter[0], jupiter[1]
        r2 = x * x + y * y
        whole = kick / (r2 * math.sqrt(r2))
        kicks.append((x, y, whole * x, whole * y))
    return kicks, kick, _drift(*jupiter, pull, dt / 2)


def _carry(body: Body, kicks: list[tuple[float, float, float, float]], kick: float, year: int) -> Body:
    """One body through a leap."""
    dt = 1 / STEPS_YEAR
    x, y, u, v = _drift(body.x, body.y, body.u, body.v, SUN, dt / 2)
    for k, (px, py, sx, sy) in enumerate(kicks):
        if k:
            x, y, u, v = _drift(x, y, u, v, SUN, dt)
        dx = px - x
        dy = py - y
        d2 = dx * dx + dy * dy
        near = kick / (d2 * math.sqrt(d2))
        u += near * dx - sx
        v += near * dy - sy
    x, y, u, v = _drift(x, y, u, v, SUN, dt / 2)
    path = path_of(Body(x, y, u, v, 0.0, 0.0))
    out = path.a_au * (1 - path.e) <= MARS_FAR_AU or path.a_au * (1 + path.e) >= JUPITER_NEAR_AU
    return Body(x, y, u, v, path.e, max(body.top_e, path.e), year if out else None)


def leap(swarm: Swarm, mass: float) -> Swarm:
    """The swarm :data:`LEAP_YEARS` years on; a body that is out stays as it was."""
    kicks, kick, jupiter = _pulls(swarm.jupiter, mass)
    years = swarm.years + LEAP_YEARS
    bodies = tuple(b if b.lost is not None else _carry(b, kicks, kick, years) for b in swarm.bodies)
    return Swarm(years, jupiter, bodies)


def figures(setup: Setup, swarm: Swarm) -> KirkwoodFigures:
    """The page's numbers for the followed body and for all."""
    k = body_of(setup.follow_au)
    body = swarm.bodies[k]
    path = path_of(body)
    period = math.sqrt(setup.follow_au**3)
    ratio = jupiter_year() / period
    at = FIRST_HUNDREDTH + k - COUNTS_FROM
    out = [i for i, b in enumerate(swarm.bodies) if b.lost is not None]
    return KirkwoodFigures(
        period_years=period,
        ratio=ratio,
        meeting_deg=360 / (ratio - 1),
        real=COUNTS[at - 1] + COUNTS[at],
        path=path,
        near_au=path.a_au * (1 - path.e),
        top_e=body.top_e,
        lost_year=body.lost,
        lost=len(out),
        lost_gap=sum(GAP_FIRST <= FIRST_HUNDREDTH + i <= GAP_LAST for i in out),
    )
