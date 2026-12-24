"""Too close to Saturn (the page ``roche``): a planet's tide against the pull that holds a moon together.

The exhibit is a planet seen from above its pole and a moon beside it, turning
once a round, as moons near their planets do. Drawn inwards, a moon of loose
pieces grows longer, and at one distance no shape is left that could hold it:
it comes apart, and its pieces draw out into a ring.

**The pull and the tide.** The planet, ``M`` heavy and ``d`` away, pulls the
moon's near side harder than its middle and the far side less, ``2GM·x/d³`` a
distance ``x`` from the middle; a moon that turns once a round is flung
outwards by another ``GM·x/d³``. Its own gravity at the surface is
``4/3·πGρ·r``. Both grow with ``r``, so the moon's size drops out, and what is
left are three distances, each a number times ``R·(ρ_M/ρ_m)^(1/3)`` with the
planet's radius ``R`` and the two densities:

* ``2^(1/3) = 1.26`` (:data:`STILL`): a loose stone leaves the surface of a
  firm ball that does not turn (Wikipedia, "Roche limit", "Rigid satellites").
* ``3^(1/3) = 1.44`` (:data:`LOCKED`): the same with the turn once a round;
  the Hill sphere then is no larger than the moon. Tiscareno et al. (2013, eq. 1)
  have it for a ball without internal strength.
* ``2.455`` (:data:`LOOSE`): a moon without any firmness, a drop, finds no
  shape any more. Roche, 1850, reckoned 2.44; Chandrasekhar (1963) finds that
  no such ellipsoid exists once ``Ω²/(πGρ)`` is over 0.090068, which is 2.455.

**The shape of a loose moon** (:func:`shape`). An ellipsoid with the axes
``a₁ ≥ a₂ ≥ a₃``, the longest towards the planet, pulls itself together with
``2πGρ·A_i·x_i``; the ``A_i`` are the known elliptic integrals (Chandrasekhar's
index symbols), taken from this site's Carlson integrals
(:func:`buckling.incomplete`). Its surface is level if
``a₁²(2A₁ − 3µ) = 2a₂²A₂ = a₃²(2A₃ + µ)``, ``µ = Ω²/(πGρ)``. For every
``a₃/a₁`` one ``a₂/a₁`` and one ``µ`` fit (bisection); ``µ`` has a largest
value, 0.09009 at the axes 1 : 0.511 : 0.483, and beyond it is no shape.

**What strength holds** (:func:`strength_pa`). Cut the firm ball across the
line to the planet: the tide pulls the halves apart with
``3GM/d³·ρ·πr⁴/4``, their gravity holds with ``4/3·πGρ·ρ·πr⁴/4``. The rest,
shared over the cut ``πr²``, is what the material must bear on average. It
grows with ``r²``: a stone needs none to speak of. Derived here.

**The ring** (:func:`drift`). Once apart, every piece is taken to fly on its
own, let go at rest out of the last shape the moon had: the linear relative
motion of the Clohessy-Wiltshire equations. A piece ``x`` further out falls
behind by ``12π·x`` every round, one further in runs ahead by as much, and the
two ends, ``a₁ = 1.59·r`` from the middle, meet round the planet after
``d/(12a₁)`` rounds.

**What it leaves out.** That the moon's gravity fades bit by bit while it comes
apart, and the pieces' knocks: here it is gone at once, which makes the ring
sooner. Friction between the pieces: in the simulations of Leinhardt et al.
(2012) piles of rubble held until about 2.2 (:data:`RUBBLE`). The planet's
flattening, a denser core, the moon's own mass beside the planet's, an
elongated orbit, and why a moon would come closer at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.buckling import incomplete

Planet = Literal["saturn", "jupiter", "earth"]
Body = Literal["loose", "firm"]
State = Literal["whole", "torn", "firm", "lifting"]
#: a₁, a₂, a₃ over the radius of the ball of the same volume.
Axes = tuple[float, float, float]

#: The gravitational constant, m³/(kg·s²) (CODATA 2018).
G = 6.6743e-11
#: The volumetric mean radius, km, and the mean density, kg/m³ (NASA's planetary fact sheets).
RADIUS_KM: dict[str, float] = {"saturn": 58_232.0, "jupiter": 69_911.0, "earth": 6371.0}
DENSITY: dict[str, float] = {"saturn": 687.0, "jupiter": 1326.0, "earth": 5513.0}

#: Saturn's main rings, inner and outer edge, km (NASA's Saturnian Rings Fact Sheet): C, B and A.
RINGS_KM = ((74_658.0, 91_975.0), (91_975.0, 117_507.0), (122_340.0, 136_780.0))
#: Saturn's inner moons, distance in km and mean density (NASA's Saturnian Satellite Fact Sheet):
#: Pan, Atlas, Prometheus, Pandora, Epimetheus, Janus and Mimas.
MOONS = (
    (133_583.0, 420.0),
    (137_670.0, 500.0),
    (139_353.0, 480.0),
    (141_700.0, 490.0),
    (151_422.0, 640.0),
    (151_472.0, 630.0),
    (185_520.0, 1150.0),
)

#: The limits' numbers, in R·(ρ_M/ρ_m)^(1/3): a firm ball that does not turn, one that turns once a round.
STILL = 2 ** (1 / 3)
LOCKED = 3 ** (1 / 3)
#: Where rubble with friction gives way in Leinhardt et al. (2012).
RUBBLE = 2.2
#: a₃/a₁ of the last shape a loose moon has (a test finds it again).
LAST_SHAPE = 0.4825736

#: The sliders' ends: the distance in planet's radii, the moon's density and radius.
DISTANCES = (1.1, 4.0)
DENSITIES = (300.0, 4000.0)
RADII_KM = (1.0, 500.0)
#: Halvings that find a shape.
HALVINGS = 48


@dataclass(frozen=True)
class Setup:
    #: The planet the moon goes round.
    planet: str = "saturn"
    #: "loose": pieces held by gravity alone; "firm": a ball that keeps its shape.
    body: str = "loose"
    #: d: from the planet's middle, in planet's radii.
    distance: float = 3.2
    #: ρ_m: the moon's mean density, kg/m³; 917 is ice without holes.
    density: float = 917.0
    #: r: the moon's radius, km.
    radius_km: float = 200.0

    def __post_init__(self) -> None:
        if self.planet not in RADIUS_KM:
            raise ValueError("the planet is saturn, jupiter or earth")
        if self.body not in ("loose", "firm"):
            raise ValueError("the moon is loose or firm")
        if not DISTANCES[0] <= self.distance <= DISTANCES[1]:
            raise ValueError(f"the moon is {DISTANCES[0]} to {DISTANCES[1]} planet's radii away")
        if not DENSITIES[0] <= self.density <= DENSITIES[1]:
            raise ValueError(f"the moon's density is {DENSITIES[0]:g} to {DENSITIES[1]:g} kg/m³")
        if not RADII_KM[0] <= self.radius_km <= RADII_KM[1]:
            raise ValueError(f"the moon's radius is {RADII_KM[0]:g} to {RADII_KM[1]:g} km")


def index_symbols(b: float, c: float) -> Axes:
    """``A₁, A₂, A₃`` of the ellipsoid 1 : b : c, 1 > b > c: how strongly it pulls along each axis;
    together they are 2."""
    if not 0 < c < b < 1:
        raise ValueError("the axes fall from 1")
    sin_phi = math.sqrt(1 - c * c)
    k2 = (1 - b * b) / (1 - c * c)
    f, e = incomplete(math.acos(c), math.sqrt(k2))
    front = 2 * b * c / sin_phi**3
    first = front * (f - e) / k2
    third = front * (b * sin_phi / c - e) / (1 - k2)
    return first, 2 - first - third, third


def balance(c: float) -> tuple[float, float]:
    """``a₂/a₁`` and ``µ = Ω²/(πGρ)`` of the level ellipsoid with ``a₃/a₁ = c``."""
    low, high = c, 1.0
    tide = 0.0
    for _ in range(HALVINGS):
        b = (low + high) / 2
        first, second, third = index_symbols(b, c)
        along = 2 / 3 * (first - b * b * second)
        tide = 2 * (b * b * second - c * c * third) / (c * c)
        if along > tide:
            low = b
        else:
            high = b
    return (low + high) / 2, tide


#: The largest µ a loose moon can bear, and the limit's number that follows: µ = 4/3·(ρ_M/ρ_m)·(R/d)³.
LAST_WIDTH, MOST_TIDE = balance(LAST_SHAPE)
LOOSE = (4 / (3 * MOST_TIDE)) ** (1 / 3)
#: a₁ of the last shape over the radius of the ball it was.
LAST_LENGTH = (LAST_WIDTH * LAST_SHAPE) ** (-1 / 3)


def scaled(s: Setup) -> float:
    """The distance in ``R·(ρ_M/ρ_m)^(1/3)``, the measure in which the limits are plain numbers."""
    return s.distance * (s.density / DENSITY[s.planet]) ** (1 / 3)


def shape(at: float) -> Axes | None:
    """The loose moon's three axes at the scaled distance ``at``, over the radius of the ball of the
    same volume; ``None`` within the limit, where it has no shape."""
    if not at > 0:
        raise ValueError("a distance is more than naught")
    if at < LOOSE:
        return None
    tide = 4 / (3 * at**3)
    low, high = LAST_SHAPE, 1.0
    for _ in range(HALVINGS):
        c = (low + high) / 2
        if balance(c)[1] > tide:
            low = c
        else:
            high = c
    c = (low + high) / 2
    b = balance(c)[0]
    long = (b * c) ** (-1 / 3)
    return long, b * long, c * long


def limit_km(s: Setup, number: float) -> float:
    """``number · R · (ρ_M/ρ_m)^(1/3)`` for the planet and density of ``s``, km."""
    return number * RADIUS_KM[s.planet] * (DENSITY[s.planet] / s.density) ** (1 / 3)


def density_at(planet: str, distance: float, number: float) -> float:
    """The density whose limit with ``number`` lies ``distance`` planet's radii out, kg/m³."""
    if not distance > 0:
        raise ValueError("a distance is more than naught")
    return DENSITY[planet] * (number / distance) ** 3


def rate(s: Setup) -> float:
    """``n = √(GM/d³)``: how fast the moon goes round and turns, rad/s."""
    return math.sqrt(4 / 3 * math.pi * G * DENSITY[s.planet] / s.distance**3)


def strength_pa(s: Setup) -> float:
    """The mean pull per area on the cut through a firm moon's middle that its material must bear, Pa;
    naught where gravity alone holds the halves."""
    own = 4 / 3 * math.pi * G * s.density
    return max(0.0, s.density * (1000 * s.radius_km) ** 2 / 4 * (3 * rate(s) ** 2 - own))


def drift(x: float, y: float, rounds: float) -> tuple[float, float]:
    """Where a piece is after ``rounds`` rounds that was let go at rest ``x`` outwards and ``y`` ahead of the
    moon's middle, seen turning along with it: the Clohessy-Wiltshire solution."""
    nt = 2 * math.pi * rounds
    return x * (4 - 3 * math.cos(nt)), y + 6 * x * (math.sin(nt) - nt)


@dataclass(frozen=True)
class RocheFigures:
    #: "whole" or "torn" for a loose moon; "firm" or "lifting" for a firm one, loose stones leaving it.
    state: State
    distance_km: float
    #: The loose moon's limit, the firm ones' turning and still, km.
    loose_km: float
    locked_km: float
    still_km: float
    #: The least density a loose moon needs here, kg/m³.
    needed: float
    #: The tide with the turn over the moon's own gravity, on the surface of a ball.
    tide: float
    #: The three axes over the ball's radius; none for a torn moon.
    axes: Axes | None
    strength_pa: float
    #: One round, and the time until the pieces close into a ring.
    round_h: float
    close_rounds: float
    close_days: float


def state_of(s: Setup) -> State:
    """Whether the moon of ``s`` holds: see :class:`RocheFigures`."""
    at = scaled(s)
    if s.body == "loose":
        return "torn" if at < LOOSE else "whole"
    return "lifting" if at < LOCKED else "firm"


def figures(s: Setup) -> RocheFigures:
    """The page's numbers for ``s``."""
    at = scaled(s)
    away = s.distance * RADIUS_KM[s.planet]
    hours = 2 * math.pi / rate(s) / 3600
    rounds = away / (12 * LAST_LENGTH * s.radius_km)
    return RocheFigures(
        state=state_of(s),
        distance_km=away,
        loose_km=limit_km(s, LOOSE),
        locked_km=limit_km(s, LOCKED),
        still_km=limit_km(s, STILL),
        needed=density_at(s.planet, s.distance, LOOSE),
        tide=(LOCKED / at) ** 3,
        axes=shape(at) if s.body == "loose" else (1.0, 1.0, 1.0),
        strength_pa=strength_pa(s),
        round_h=hours,
        close_rounds=rounds,
        close_days=rounds * hours / 24,
    )
