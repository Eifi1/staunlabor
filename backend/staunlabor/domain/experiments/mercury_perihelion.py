"""Mercury's orbit turns (the page ``perihelion``): what the planets do to it, and the 43 arcseconds a century they leave over.

Round the sun alone a planet would run on one ellipse for ever. Any further pull, however weak, turns the ellipse in its plane
a little with every lap. The page adds up the causes and compares them with the turning that was measured.

**The planets** (:func:`planet_share`). Over a century a planet has been everywhere on its orbit, so its mass is spread along
the orbit, thicker where it runs slowly (Berche and Medina, arXiv:2402.04643, §3, take even circles; here the orbits are the
true ones). The pull of such a ring on Mercury has a part ``P`` away from the sun and a part ``Q`` along Mercury's way, as shares
of the sun's own pull ``GM/r²``. Averaged over Mercury's lap they turn the ellipse by

    ``Δ = (1/e)·∮ [−P·cos ν + Q·(1 + r/p)·sin ν] dν``,  ``p = a·(1 − e²)``,

``ν`` the direction from the sun counted from the nearest point. This is the turning of the eccentricity vector (the
Laplace-Runge-Lenz vector) to first order in the pull (derived; the checks step an orbit through one lap instead). The orbits are
JPL's ellipses of the year 2000 (Standish, "Keplerian Elements for Approximate Positions of the Major Planets"), in their
true tilts, the masses those of the DE440 ephemeris (JPL, "Astrodynamic Parameters").

**Einstein** (:func:`einstein_share`). General relativity adds ``3·GM/c²·u²`` to the orbit's equation in ``u = 1/r`` (Berche and
Medina, eq. 43), and that turns the ellipse by ``6π·GM/(c²·p)`` a lap (their eq. 52).

**Vulcan** (:func:`vulcan_share`): the planet Le Verrier looked for, on a circle 21 million kilometres from the sun (Wikipedia, "Vulcan
(hypothetical planet)"). Here it runs in Mercury's plane; how heavy it is, in Mercuries, is the reader's. It was never found.

**Measured**: 575.3100 ± 0.0015 arcseconds a century against the stars (Park et al., The Astronomical Journal 153, 121, 2017, from
the radio link to the MESSENGER probe). It is an evaluation that contains the very shares the page adds up, so agreeing with it is
no independent test. An older observed value is 574.10 ± 0.65 (Wikipedia, "Tests of general relativity"); the page's sum lies 1.1 above.

**Left out**: that the planets change one another's orbits and tug to and fro in the short run, the sun's flattening (0.03
arcseconds) and its spin; and the turning of the earth's axis, which makes the raw reading some 5000 arcseconds larger.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.kepler_areas import helper_angle

#: JPL's "Astrodynamic Parameters": the sun's pull, m³/s², the speed of light, m/s; the astronomical unit, m; a century, s.
GM_SUN = 1.3271244004127942e20
LIGHT_M_S = 299_792_458.0
AU_M = 149_597_870_700.0
CENTURY_S = 36_525 * 86_400.0


@dataclass(frozen=True)
class Orbit:
    """What pulls, km³/s²; half the long axis, au; the eccentricity; and, degrees: the tilt against the earth's orbit, the
    direction of the nearest point and that of the rising node."""

    gm_km3_s2: float
    a_au: float
    e: float
    tilt_deg: float
    near_deg: float
    node_deg: float


MERCURY = Orbit(22031.868551, 0.38709927, 0.20563593, 7.00497902, 77.45779628, 48.33076593)
#: The earth with its moon.
PLANETS: dict[str, Orbit] = {
    "venus": Orbit(324858.592, 0.72333566, 0.00677672, 3.39467605, 131.60246718, 76.67984255),
    "earth": Orbit(403503.235625, 1.00000261, 0.01671123, -0.00001531, 102.93768193, 0.0),
    "mars": Orbit(42828.375816, 1.52371034, 0.0933941, 1.84969142, -23.94362959, 49.55953891),
    "jupiter": Orbit(126712764.1, 5.202887, 0.04838624, 1.30439695, 14.72847983, 100.47390909),
    "saturn": Orbit(37940584.8418, 9.53667594, 0.05386179, 2.48599187, 92.59887831, 113.66242448),
    "uranus": Orbit(5794556.4, 19.18916464, 0.04725744, 0.77263783, 170.9542763, 74.01692503),
    "neptune": Orbit(6836527.10058, 30.06992276, 0.00859048, 1.77004347, 44.96476227, 131.78422574),
}
#: The planets the page switches as one.
OTHERS = ("mars", "saturn", "uranus", "neptune")
#: Vulcan's distance from the sun, m, and how many Mercuries it weighs at most.
VULCAN_M = 21e9
MOST_VULCAN = 6.0

#: The measured turning, arcseconds a century, and how near to it a sum counts as fitting.
MEASURED = 575.31
FITS = 0.5
#: Points on each orbit: twice as many change the shares by less than a millionth of an arcsecond.
POINTS = 48
ARCSEC = 180 * 3600 / math.pi


@dataclass(frozen=True)
class Causes:
    """What pulls at Mercury beside the sun: the planets, switched one by one, Vulcan with so many Mercury masses, Einstein."""

    venus: bool = True
    jupiter: bool = True
    earth: bool = True
    others: bool = True
    vulcan: float = 0.0
    einstein: bool = False

    def __post_init__(self) -> None:
        if not (math.isfinite(self.vulcan) and 0 <= self.vulcan <= MOST_VULCAN):
            raise ValueError("Vulcan weighs 0 to 6 Mercuries")


@dataclass(frozen=True)
class PerihelionFigures:
    """The shares, their sum and what is left of the measured turning, arcseconds a century (below naught: too much); the sum
    for one lap; the years to a full turn, ``None`` if nothing turns; and ``outcome``: ``still``, ``short``, ``over``, or it
    fits: ``einstein`` without Vulcan, ``vulcan`` with it."""

    venus: float
    jupiter: float
    earth: float
    others: float
    vulcan: float
    einstein: float
    total: float
    left: float
    lap_arcsec: float
    round_years: float | None
    outcome: str


@dataclass(frozen=True)
class Place:
    """Mercury from the sun, in half long axes, how far the ellipse has turned, degrees, and the years gone."""

    x: float
    y: float
    turn_deg: float
    years: float


Vector = tuple[float, float, float]


def _axes(orbit: Orbit) -> tuple[Vector, Vector]:
    """Two directions in the orbit's plane: to the nearest point, and at right angles to it, the way the planet goes."""
    node, tilt = math.radians(orbit.node_deg), math.radians(orbit.tilt_deg)
    near = math.radians(orbit.near_deg) - node
    cn, sn, ct, st = math.cos(node), math.sin(node), math.cos(tilt), math.sin(tilt)
    cw, sw = math.cos(near), math.sin(near)
    return (
        (cn * cw - sn * sw * ct, sn * cw + cn * sw * ct, sw * st),
        (-cn * sw - sn * cw * ct, -sn * sw + cn * cw * ct, cw * st),
    )


def _ring(orbit: Orbit) -> list[tuple[float, Vector]]:
    """The planet spread over its orbit: at each point the share of the time it spends there, and where that is, m."""
    along, across = _axes(orbit)
    points = []
    for k in range(POINTS):
        angle = math.tau * (k + 0.5) / POINTS
        x = orbit.a_au * AU_M * (math.cos(angle) - orbit.e)
        y = orbit.a_au * AU_M * math.sqrt(1 - orbit.e**2) * math.sin(angle)
        at = (x * along[0] + y * across[0], x * along[1] + y * across[1], x * along[2] + y * across[2])
        points.append(((1 - orbit.e * math.cos(angle)) / POINTS, at))
    return points


def _reach_m(nu: float) -> float:
    """Mercury's distance from the sun in the direction ``nu`` from its nearest point."""
    return MERCURY.a_au * AU_M * (1 - MERCURY.e**2) / (1 + MERCURY.e * math.cos(nu))


def _pull(ring: list[tuple[float, Vector]], gm_km3_s2: float, nu: float) -> tuple[float, float]:
    """The ring's pull on Mercury, away from the sun and along its way, as shares of the sun's pull there."""
    along, across = _axes(MERCURY)
    r, c, s = _reach_m(nu), math.cos(nu), math.sin(nu)
    here = [r * (c * along[i] + s * across[i]) for i in range(3)]
    fx = fy = 0.0
    for part, there in ring:
        gap = [there[i] - here[i] for i in range(3)]
        weight = part / (gap[0] ** 2 + gap[1] ** 2 + gap[2] ** 2) ** 1.5
        fx += weight * (gap[0] * along[0] + gap[1] * along[1] + gap[2] * along[2])
        fy += weight * (gap[0] * across[0] + gap[1] * across[1] + gap[2] * across[2])
    share = gm_km3_s2 * 1e9 * r * r / GM_SUN
    return share * (fx * c + fy * s), share * (fy * c - fx * s)


def _laps_a_century() -> float:
    return CENTURY_S / (math.tau * math.sqrt((MERCURY.a_au * AU_M) ** 3 / GM_SUN))


def _turning(orbit: Orbit) -> float:
    """How far the ring on ``orbit`` turns Mercury's ellipse, arcseconds a century."""
    ring, total = _ring(orbit), 0.0
    for k in range(POINTS):
        nu = math.tau * (k + 0.5) / POINTS
        out, on = _pull(ring, orbit.gm_km3_s2, nu)
        lean = 1 + 1 / (1 + MERCURY.e * math.cos(nu))
        total += -out * math.cos(nu) + on * lean * math.sin(nu)
    return total * math.tau / POINTS / MERCURY.e * _laps_a_century() * ARCSEC


def planet_share(planet: str) -> float:
    """What one planet turns Mercury's ellipse by, arcseconds a century."""
    return _turning(PLANETS[planet])


def vulcan_share() -> float:
    """The same for a Vulcan as heavy as Mercury, on a circle in Mercury's plane."""
    circle = Orbit(MERCURY.gm_km3_s2, VULCAN_M / AU_M, 0.0, MERCURY.tilt_deg, MERCURY.near_deg, MERCURY.node_deg)
    return _turning(circle)


def einstein_share() -> float:
    """What general relativity turns it by, arcseconds a century: ``6π·GM/(c²·p)`` a lap."""
    lap = 6 * math.pi * GM_SUN / (LIGHT_M_S**2 * _reach_m(math.pi / 2))
    return lap * _laps_a_century() * ARCSEC


def _outcome(causes: Causes, total: float) -> str:
    left = MEASURED - total
    if total == 0:
        return "still"
    if abs(left) <= FITS:
        return "vulcan" if causes.vulcan > 0 else "einstein"
    return "short" if left > 0 else "over"


def figures(causes: Causes) -> PerihelionFigures:
    """The shares of the causes that are switched on, and what their sum leaves of the measured turning."""
    venus = planet_share("venus") if causes.venus else 0.0
    jupiter = planet_share("jupiter") if causes.jupiter else 0.0
    earth = planet_share("earth") if causes.earth else 0.0
    others = math.fsum(planet_share(name) for name in OTHERS) if causes.others else 0.0
    vulcan = causes.vulcan * vulcan_share()
    einstein = einstein_share() if causes.einstein else 0.0
    total = math.fsum((venus, jupiter, earth, others, vulcan, einstein))
    return PerihelionFigures(
        venus=venus,
        jupiter=jupiter,
        earth=earth,
        others=others,
        vulcan=vulcan,
        einstein=einstein,
        total=total,
        left=MEASURED - total,
        lap_arcsec=total / _laps_a_century(),
        round_years=100 * 360 * 3600 / total if total else None,
        outcome=_outcome(causes, total),
    )


def extra_pulls(count: int) -> list[tuple[float, float, float]]:
    """From the nearest point to the farthest: the distance, million km, and the extra pull towards the sun by all planets and
    by Einstein's term, in billionths of the sun's own; the mean of both sides of the orbit."""
    if count < 2:
        raise ValueError("at least the nearest and the farthest point")
    rings = [(_ring(orbit), orbit.gm_km3_s2) for orbit in PLANETS.values()]
    rows = []
    for k in range(count):
        nu = math.pi * k / (count - 1)
        r = _reach_m(nu)
        planets = -math.fsum(_pull(ring, gm, side)[0] / 2 for ring, gm in rings for side in (nu, -nu))
        einstein = 3 * GM_SUN * _reach_m(math.pi / 2) / (LIGHT_M_S * r) ** 2
        rows.append((r / 1e9, 1e9 * planets, 1e9 * einstein))
    return rows


def place(lap_deg: float, laps: float) -> Place:
    """Mercury ``laps`` laps after the nearest point, on an ellipse that turns evenly by ``lap_deg`` a lap."""
    if not math.isfinite(lap_deg):
        raise ValueError("the turn of a lap is a number")
    if not (math.isfinite(laps) and laps >= 0):
        raise ValueError("the laps are counted from naught")
    angle = helper_angle(MERCURY.e, laps - math.floor(laps))
    x, y = math.cos(angle) - MERCURY.e, math.sqrt(1 - MERCURY.e**2) * math.sin(angle)
    turn = lap_deg * laps
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    return Place(x * c - y * s, x * s + y * c, turn, 100 * laps / _laps_a_century())
