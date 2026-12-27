"""The planet found by reckoning (the page ``neptune``): Uranus's errors against its tables, 1780 to 1840, and an unseen
planet whose pull explains them.

**The errors** (:data:`ERRORS`). J. C. Adams grouped the observations of Uranus by threes of years and took from them what
the tables of Bouvard, corrected for Jupiter and Saturn, gave: 21 differences "observation − theory", reduced to the mean
longitude (*An Explanation of the Observed Irregularities in the Motion of Uranus*, 1846, §9). Le Verrier worked on much
the same observations. The older sightings (1690 to 1771), which Adams took too, are left out here.

**The pull** (:func:`_bend`). Both planets go round the Sun on circles in one plane, at Kepler's speeds. The unseen one, of
``m`` Suns at the distance ``a``, pulls Uranus and, a little, the Sun as well; the difference changes Uranus's way by

    x″ − 2n·y′ − 3n²·x = R(ψ),   y″ + 2n·x′ = T(ψ)

(``x`` outward, ``y`` along the orbit; Hill's equations), to the first order in ``m``. ``ψ`` is the angle from the unseen
planet to Uranus and grows evenly, so ``R`` and ``T`` are sums of cosines and sines of ``jψ`` and each has its own answer:
no time loop. The second nearly keeps Uranus's own time (``2(n − n′) ≈ n``) and is by far the greatest.

**The ordinary orbit** (:data:`_ORDINARY`). Uranus's own orbit is known only from the same observations. Four small changes
to it (where it stood, how fast it goes, and how its ellipse lies and how long it is) add ``c₁ + c₂t + c₃·sin nt + c₄·cos nt``;
they are fitted anew to each planet tried, by least squares, and what remains is :class:`Reading`'s ``left``.

**Backwards** (:func:`best_mass`, :func:`search`). The errors grow with the mass in proportion, so the best mass for a place
is one division; the best direction is looked for all round.

**Left out.** That Uranus's orbit is an ellipse (e = 0.047) when the pull is reckoned: the test integrates it and finds that
this alone shifts the direction found by some four degrees. That the unseen orbit may be an ellipse, which Adams and
Le Verrier did allow for; the tilt of the orbits to each other (under 2°); anything of the second order in the mass.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Observation less theory, seconds of arc of mean longitude, every three years from 1780 to 1840 (Adams 1846, §9).
FIRST_YEAR = 1780
YEARS_APART = 3
ERRORS: tuple[float, ...] = (
    *(3.42, 8.19, 11.74, 17.75, 17.22, 19.52, 19.06, 20.24, 22.19, 20.52, 21.89),
    *(21.19, 22.50, 20.78, 21.50, 18.97, 11.50, -4.29, -22.63, -46.70, -73.09),
)
YEARS: tuple[int, ...] = tuple(FIRST_YEAR + YEARS_APART * i for i in range(len(ERRORS)))

#: The day the directions are given for: 1 January 1847, Le Verrier's.
EPOCH = 1847.0
#: Uranus: its distance from the Sun, au, its way in a year, degrees, and its mean longitude at the epoch, degrees from the
#: equinox of that day (JPL, "Approximate Positions of the Planets", with the precession since).
URANUS_AU = 19.189
URANUS_DEG_YEAR = 4.28482
URANUS_DEG = 15.52
#: The Sun's mass in Earth masses.
SUN_EARTHS = 332_946.0

#: Neptune as it is: where it stood at the epoch (observed, 327°24′), its distance and its mass.
NEPTUNE = {"direction_deg": 327.4, "distance_au": 30.07, "mass_earths": 17.15}
#: Where Bode's rule puts the next planet beyond Uranus, 0.4 + 0.3·2⁷ au.
BODE_AU = 38.8

#: The bounds: the direction, degrees, the distance, au, the mass, Earth masses.
DIRECTION_DEG = (0.0, 360.0)
DISTANCE_AU = (25.0, 45.0)
MASS_EARTHS = (0.0, 120.0)

#: The parts of the pull that are reckoned, and the points round the circle they are taken from.
PARTS = 24
POINTS = 128
ARCSEC = 180 * 3600 / math.pi
#: The middle of the observations, where the ordinary orbit's changes are counted from.
MIDDLE = 1810.0
#: The search: steps of so many degrees all round, then so many cuts of the best one's neighbourhood.
STEP_DEG = 2
CUTS = 40
GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Planet:
    #: The unseen planet's direction from the Sun on 1 January 1847, degrees from the spring equinox.
    direction_deg: float = 250.0
    #: Its distance from the Sun, au (the Earth's is 1).
    distance_au: float = 30.07
    #: Its mass, Earth masses; naught for no planet.
    mass_earths: float = 20.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("direction", self.direction_deg, DIRECTION_DEG),
            ("distance", self.distance_au, DISTANCE_AU),
            ("mass", self.mass_earths, MASS_EARTHS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")


def _dot(a: list[float], b: list[float]) -> float:
    return sum(x * y for x, y in zip(a, b, strict=True))


def _ordinary() -> list[list[float]]:
    """The four changes to Uranus's own orbit over the 21 years, made square to one another and of length one."""
    basis: list[list[float]] = []
    turn = [math.radians(URANUS_DEG_YEAR * (year - MIDDLE)) for year in YEARS]
    for change in ([1.0] * len(YEARS), turn, [math.sin(u) for u in turn], [math.cos(u) for u in turn]):
        rest = list(change)
        for one in basis:
            share = _dot(rest, one)
            rest = [r - share * o for r, o in zip(rest, one, strict=True)]
        length = math.sqrt(_dot(rest, rest))
        basis.append([r / length for r in rest])
    return basis


_ORDINARY = _ordinary()


def _without_ordinary(values: list[float]) -> list[float]:
    """What of ``values`` no ordinary orbit of Uranus explains."""
    rest = list(values)
    for one in _ORDINARY:
        share = _dot(rest, one)
        rest = [r - share * o for r, o in zip(rest, one, strict=True)]
    return rest


#: The errors that no ordinary orbit explains: what is left without an unseen planet.
_UNEXPLAINED = _without_ordinary(list(ERRORS))


def deg_year(distance_au: float) -> float:
    """How far a planet at this distance goes round in a year (Kepler's third law, from Uranus)."""
    return URANUS_DEG_YEAR * (URANUS_AU / distance_au) ** 1.5


def _parts(distance_au: float) -> list[float]:
    """For ``j = 1, 2, …`` how far the part ``sin jψ`` of the pull moves Uranus along, seconds of arc per Earth mass.

    In units of Uranus's distance and of the time in which it goes one radian round."""
    far = distance_au / URANUS_AU
    slower = 1 - deg_year(distance_au) / URANUS_DEG_YEAR
    outward, along = [], []
    for q in range(POINTS):
        psi = 2 * math.pi * q / POINTS
        cube = (1 + far * far - 2 * far * math.cos(psi)) ** 1.5
        outward.append((far * math.cos(psi) - 1) / cube - math.cos(psi) / far**2)
        along.append(math.sin(psi) / far**2 - far * math.sin(psi) / cube)
    parts = []
    for j in range(1, PARTS + 1):
        w = j * slower
        r = 2 / POINTS * sum(f * math.cos(2 * math.pi * (j * q % POINTS) / POINTS) for q, f in enumerate(outward))
        t = 2 / POINTS * sum(f * math.sin(2 * math.pi * (j * q % POINTS) / POINTS) for q, f in enumerate(along))
        x = (r - 2 * t / w) / (1 - w * w)
        parts.append(-(t + 2 * w * x) / (w * w) * ARCSEC / SUN_EARTHS)
    return parts


def _bend(parts: list[float], direction_deg: float, distance_au: float) -> list[float]:
    """The errors a planet of one Earth mass makes in the 21 years that no ordinary orbit of Uranus explains."""
    ahead, gain = URANUS_DEG - direction_deg, URANUS_DEG_YEAR - deg_year(distance_au)
    made = []
    for year in YEARS:
        psi = math.radians(ahead + gain * (year - EPOCH))
        made.append(sum(part * math.sin((j + 1) * psi) for j, part in enumerate(parts)))
    return _without_ordinary(made)


def _mass_for(bend: list[float]) -> float:
    """The mass, within the bounds, with which these errors come nearest to Uranus's."""
    return min(MASS_EARTHS[1], max(MASS_EARTHS[0], _dot(_UNEXPLAINED, bend) / _dot(bend, bend)))


def _rms(left: list[float]) -> float:
    return math.sqrt(_dot(left, left) / len(left))


def _rest(bend: list[float], mass_earths: float) -> list[float]:
    return [u - mass_earths * b for u, b in zip(_UNEXPLAINED, bend, strict=True)]


@dataclass(frozen=True)
class Reading:
    #: What the theory with this planet and the best ordinary orbit says of the 21 errors, seconds of arc.
    theory: tuple[float, ...]
    #: What is left of them, observation less theory.
    left: tuple[float, ...]
    #: The middle (root mean square) and the greatest of what is left, seconds of arc.
    rms: float
    greatest: float
    #: The mass that would leave least for a planet in this place, Earth masses; naught where any mass makes it worse.
    best_mass: float


def reading(planet: Planet) -> Reading:
    bend = _bend(_parts(planet.distance_au), planet.direction_deg, planet.distance_au)
    left = _rest(bend, planet.mass_earths)
    return Reading(
        theory=tuple(e - r for e, r in zip(ERRORS, left, strict=True)),
        left=tuple(left),
        rms=_rms(left),
        greatest=max(abs(r) for r in left),
        best_mass=_mass_for(bend),
    )


@dataclass(frozen=True)
class PlanetFigures:
    #: Once round the Sun, years.
    lap_years: float
    #: From one overtaking by Uranus to the next, years, and the one next to the middle of the observations.
    meets_years: float
    overtaken: float
    #: The planet's pull on Uranus where it is nearest, millionths of the Sun's.
    pull_ppm: float
    #: How far the greatest part of the pull, ``sin 2ψ``, swings Uranus to and fro along its way, seconds of arc.
    swing_arcsec: float


def figures(planet: Planet) -> PlanetFigures:
    """The page's numbers for the planet's way round, whatever the errors say."""
    gain = URANUS_DEG_YEAR - deg_year(planet.distance_au)
    meets = 360 / gain
    since = (URANUS_DEG - planet.direction_deg) / gain
    laps = math.floor((EPOCH - since - MIDDLE) / meets + 0.5)
    return PlanetFigures(
        lap_years=360 / deg_year(planet.distance_au),
        meets_years=meets,
        overtaken=EPOCH - since - laps * meets,
        pull_ppm=1e6 * planet.mass_earths / SUN_EARTHS * (URANUS_AU / (planet.distance_au - URANUS_AU)) ** 2,
        swing_arcsec=planet.mass_earths * abs(_parts(planet.distance_au)[1]),
    )


def search(distance_au: float) -> Planet:
    """The planet at this distance that leaves least of the errors: all round in steps, then closer in."""
    parts = _parts(distance_au)

    def left(direction: float) -> float:
        bend = _bend(parts, direction, distance_au)
        return _rms(_rest(bend, _mass_for(bend)))

    best = min(range(0, 360, STEP_DEG), key=left)
    low, high = float(best - STEP_DEG), float(best + STEP_DEG)
    for _ in range(CUTS):
        a, b = high - GOLDEN * (high - low), low + GOLDEN * (high - low)
        low, high = (low, b) if left(a) < left(b) else (a, high)
    direction = (low + high) / 2 % 360
    return Planet(direction, distance_au, _mass_for(_bend(parts, direction, distance_au)))


def valley(distance_au: float, overtaken: tuple[float, ...]) -> tuple[float, ...]:
    """What is left, at the best mass, if Uranus overtook a planet at this distance in each of these years."""
    parts, gain = _parts(distance_au), URANUS_DEG_YEAR - deg_year(distance_au)
    lefts = []
    for year in overtaken:
        bend = _bend(parts, URANUS_DEG - gain * (EPOCH - year), distance_au)
        lefts.append(_rms(_rest(bend, _mass_for(bend))))
    return tuple(lefts)
