"""Too close to Saturn, checked: the firm ball that does not turn, against
Wikipedia's formula and its number for the earth and the moon; the earth's
limit for a moon without firmness, against NASA's 18 470 km; the largest
``Ω²/(πGρ)`` such a moon bears, against Chandrasekhar's 0.090068; the firm moon
that turns once a round, against the Hill sphere and Tiscareno and others'
number for a ball without internal strength; Pan's round in
Saturn's rings, against NASA's fact sheet; and the rounds until the pieces
close into a ring, against Kepler's laws for the two outermost (derived).

The task's numbers were written from memory. Its 1.26 holds, for a ball that
does not turn; with the turn once a round, as near moons have it, it is 1.44.
Its 2.44 is Roche's own; the exact number is 2.455 (Chandrasekhar 1963;
Leinhardt et al. 2012 round it to 2.46), and German Wikipedia's 2.423 belongs to
a moon taken as a spheroid, which this engine's three unequal axes are not.
Roche's paper itself was not read.

There is no time loop: the page draws the browser port (``simulate/roche.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import roche_limit as engine

_URL = "https://en.wikipedia.org/wiki/Roche_limit"

_RIGID = Source(
    cite="Wikipedia, “Roche limit”, §Rigid satellites",
    url=_URL,
    quote="The Roche limit for a rigid spherical satellite is the distance, d, from the primary at which the "
    "gravitational force on a test mass at the surface of the object is exactly equal to the tidal force pulling the "
    "mass away from the object: d = R_M (2 ρ_M/ρ_m)^(1/3) where R_M is the radius of the primary, ρ_M is the density "
    "of the primary, and ρ_m is the density of the satellite.",
)
_TABLE = Source(
    cite="Wikipedia (de), “Roche-Grenze”, §Roche-Grenzen ausgewählter Beispiele",
    url="https://de.wikipedia.org/wiki/Roche-Grenze",
    quote="Die oben angegebenen Werte werden nun benutzt, um die Roche-Grenzen für das starre Modell und das flüssige "
    "Modell zu berechnen. … Erde | Mond | 9.496 | 1,49",
)
_JPL = Source(
    cite="NASA/JPL, “Frequently Asked Questions about Saturn's Rings”, What is the Roche limit? (archived 1999)",
    url="https://web.archive.org/web/19991105133931/http://www.jpl.nasa.gov/saturn/faq.html",
    quote="The Roche limit is the closest distance an object can come to another object without being pulled apart by "
    "tidal forces. If a planet and a moon have identical densities, then the Roche limit is 2.446 times the radius of "
    "the planet. A large moon orbiting inside the Roche limit will be destroyed. The Earth's Roche limit is 18,470 km "
    "(11,470 miles).",
)
_CHANDRASEKHAR = Source(
    cite="S. Chandrasekhar, “The equilibrium and the stability of the Roche ellipsoids”, The Astrophysical Journal "
    "138 (1963), 1182, §I (the scan at the ADS)",
    url="https://doi.org/10.1086/147716",
    quote="Roche discovered in 1850 that no equilibrium configuration exists for an infinitesimal homogeneous "
    "satellite (of density ρ) rotating about a planet (of mass M′) in a circular Keplerian orbit (of radius R′), if "
    "the angular velocity (Ω) of rotation exceeds the limit set by Ω²/(πGρ) = M′/(πρR′³) ≤ 0.090068, where G denotes "
    "the constant of gravitation. The lower limit to R′ set by this inequality is called the Roche limit.",
)
_LEINHARDT = Source(
    cite="Z. M. Leinhardt, G. I. Ogilvie, H. N. Latter, E. Kokubo, “Tidal disruption of satellites and formation of "
    "narrow rings”, arXiv:1206.2677 (2012), §3.1.1",
    url="https://arxiv.org/abs/1206.2677",
    quote="For an incompressible fluid, tidal disruption occurs for R < 11.10, where a solution in the form of a Roche "
    "ellipsoid can no longer be found (e.g. Chandrasekhar 1969); this condition corresponds to a/Rp < 2.46 "
    "(ρ̄s/ρ̄p)^(−1/3).",
)
_TISCARENO = Source(
    cite="M. S. Tiscareno, M. M. Hedman, J. A. Burns, J. Castillo-Rogez, “Compositions and origins of outer planet "
    "systems: insights from the Roche critical density”, arXiv:1302.1253 (2013), §1, eq. 1",
    url="https://arxiv.org/abs/1302.1253",
    quote="A simple value for the Roche limit of a spherical moon, assuming no internal strength, can be calculated "
    "from a balance between the tidal force … and the moon’s own gravity that would tend to hold it together. This "
    "gives (e.g., Eq. 4.131 in Murray and Dermott 1999) a_Roche = R_p (4πρ_p/(γρ))^(1/3) … The dimensionless "
    "geometrical parameter γ = 4π/3 ≈ 4.2 for a sphere",
)
_HILL = Source(
    cite="Wikipedia, “Hill sphere”, §Example and derivation",
    url="https://en.wikipedia.org/wiki/Hill_sphere",
    quote="The expression for the Hill radius can be found by equating gravitational and centrifugal forces acting on a "
    "test particle (of mass much smaller than m) orbiting the secondary body. … 3 R_H³/a³ ≈ m₂/M",
)
_PAN = Source(
    cite="NASA/NSSDCA, “Saturnian Satellite Fact Sheet”, Pan",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html",
    quote="Pan (XVIII, S/1981 S13): Semi-major axis (10³ km) 133.583; Orbital Period (days) 0.5750; Mean density "
    "(kg/m³) 420; Radius (km) 17 x 16 x 10",
)
_SATURN = Source(
    cite="NASA/NSSDCA, “Saturn Fact Sheet”, Bulk parameters",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html",
    quote="Volumetric mean radius (km) 58,232 … Mean density (kg/m³) 687",
)
_EARTH = Source(
    cite="NASA/NSSDCA, “Moon Fact Sheet”, Bulk parameters",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
    quote="[Moon | Earth:] Volumetric mean radius (km) 1737.4 | 6371.0 … Mean density (kg/m³) 3344 | 5514",
)
_FLIGHT = Source(
    cite="Wikipedia, “Clohessy–Wiltshire equations”, §System definition",
    url="https://en.wikipedia.org/wiki/Clohessy%E2%80%93Wiltshire_equations",
    quote="Suppose a target body is moving in a circular orbit and a chaser body is moving in an elliptical orbit. Let "
    "x, y, z be the relative position of the chaser relative to the target with x radially outward from the target "
    "body, y is along the orbit track of the target body",
)
_BALLISTIC = Source(
    cite="Z. M. Leinhardt et al., arXiv:1206.2677 (2012), §3.1.2",
    url="https://arxiv.org/abs/1206.2677",
    quote="However, once the second shearing phase begins, the viscosity and pressure become unimportant and the fluid "
    "behaves more like a collection of ballistic particles.",
)

_ICE = 917.0
_PAN_R = 133_583 / 58_232


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "planet": "saturn",
        "body": "loose",
        "distance": 3.2,
        "density": _ICE,
        "radius_km": 200.0,
    }
    out.update(values)
    return out


def _measured(**values: float | str) -> engine.RocheFigures:
    return engine.figures(engine.Setup(**_setting(**values)))  # type: ignore[arg-type]


def _largest_tide() -> float:
    """``Ω²/(πGρ)`` at the loose limit the page shows: ``4/3·(ρ_M/ρ_m)·(R/d)³``."""
    return 4 / 3 * 687.0 / _ICE * (58_232.0 / _measured().loose_km) ** 3


def _rounds_by_kepler() -> float:
    """The rounds in which the innermost piece gains one whole round on the outermost, both let go with the
    moon's turning rate (planet's pull and moon's distance 1): the vis-viva equation gives each its long
    half-axis, Kepler's third law its period."""
    half = engine.LAST_LENGTH * 200.0 / (2.2 * 58_232.0)

    def rounds_a_round(at: float) -> float:
        return (2 / at - at * at) ** 1.5

    return 1 / (rounds_a_round(1 - half) - rounds_a_round(1 + half))


CASES: tuple[Case, ...] = (
    Case(
        key="still",
        unit="km",
        # 6371 km · (2 · 5514/3344)^(1/3) = 9483 km; the German table, with older values, has 9496 km.
        expected=lambda: 6371.0 * (2 * 5514 / 3344) ** (1 / 3),
        measured=lambda: _measured(planet="earth", body="firm", density=3344.0, distance=1.6).still_km,
        # The earth's density is 5514 in one fact sheet and 5513 in the other: 0.006 % in the limit.
        tolerance=1e-3,
        sources=(_RIGID, _TABLE, _EARTH),
        setting=_setting(planet="earth", body="firm", density=3344.0, distance=1.6),
    ),
    Case(
        key="earth",
        unit="km",
        expected=lambda: 18_470.0,
        measured=lambda: _measured(planet="earth", density=3344.0, distance=3.0).loose_km,
        # The source's number has four digits and its densities are not given.
        tolerance=5e-3,
        sources=(_JPL, _LEINHARDT),
        setting=_setting(planet="earth", density=3344.0, distance=3.0),
    ),
    Case(
        key="torn",
        unit="",
        expected=lambda: 0.090068,
        measured=_largest_tide,
        # Found by hand calculator in 1963; the engine has 0.090093, 0.03 % more.
        tolerance=1e-3,
        sources=(_CHANDRASEKHAR, _LEINHARDT),
        setting=_setting(distance=2.23),
    ),
    Case(
        key="stones",
        unit="km",
        # The moon fills its Hill sphere: 3·(r/d)³ = m/M, so d = R·(3 · 687/917)^(1/3) = 76,278 km;
        # Tiscareno's equation with γ = 4π/3 is the same.
        expected=lambda: 58_232.0 * (3 * 687 / _ICE) ** (1 / 3),
        measured=lambda: _measured(body="firm", distance=1.3).locked_km,
        # The same formula by another way: rounding only.
        tolerance=1e-9,
        sources=(_TISCARENO, _HILL, _SATURN),
        setting=_setting(body="firm", distance=1.3),
    ),
    Case(
        key="pan",
        unit="h",
        expected=lambda: 0.5750 * 24,
        measured=lambda: _measured(body="firm", distance=_PAN_R, density=420.0, radius_km=14.0).round_h,
        # Saturn's flattening quickens the round by some thousandths; the engine takes a ball.
        tolerance=5e-3,
        sources=(_PAN, _SATURN),
        setting=_setting(body="firm", distance=_PAN_R, density=420.0, radius_km=14.0),
    ),
    Case(
        key="ring",
        unit="",
        expected=_rounds_by_kepler,
        measured=lambda: _measured(distance=2.2).close_rounds,
        # The page's motion is linear in the pieces' distance, a four-hundredth of the moon's.
        tolerance=1e-3,
        sources=(_FLIGHT, _BALLISTIC),
        derived=True,
        setting=_setting(distance=2.2),
    ),
)
