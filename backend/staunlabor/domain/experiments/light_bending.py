"""How the sun bends the light of the stars beside it (the page ``lensing``).

A ray that passes a mass ``M`` at the distance ``b`` is turned towards it by
``4GM/(c²b)`` (Einstein, 1915), twice what Newton's law gives for something that
flies as fast as light. At the sun's rim that is 1.75″, so a star seen beside the
sun stands a little further out than it should. Whoever looks from a distance
``D`` sees the sun's rim under ``R/D``, and in units of the sun's radius the whole
exhibit is one equation:

    ``r' = r + E/r'``,  ``E = D/F``,  ``F = c²R²/(4GM) = 547.8 AU``

``r`` is where the star would stand without the sun, ``r'`` where it is seen. From
the earth ``E`` is 1/548 and the star only shifts; from beyond 548 AU the light
from behind the sun comes round its rim, and a star exactly behind it is a ring of
radius ``√E`` (the Einstein ring). The other root of the equation is a second
picture on the sun's other side. The faraway thing is drawn as a disc of 0.3 sun's radii: a rim of
it comes round the sun from 384 AU on, while its middle is still covered (``edge``).

**The stars of 29 May 1919** are those the 4-inch lens at Sobral caught (F. W.
Dyson, A. S. Eddington, C. Davidson, Phil. Trans. R. Soc. A 220, 291, 1920, read
in full): their places from the paper's Table I, the shifts measured from its
table "Radial displacement of individual stars". The paper does not print where the
sun's middle stood in that table's coordinates; :data:`SUN_AT` is derived, by the
least squares, from the shifts the same table gives for the 13 stars, and gives
all but one of them back to about 0.01″.

**What it leaves out.** The angles are small and the star is endlessly far away.
The sun is a ball without a corona; its own glare, against which nobody could see
the ring by eye, is not drawn. The mass may be changed, the sun's size not. A real
measurement also has to find the plate's scale and turn, which is most of the work.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's ``GM``, m³/s² ("Standard gravitational parameter"), its nominal radius, m (IAU 2015),
#: the speed of light and the astronomical unit (both exact), m/s and m.
GM_SUN = 1.32712440042e20
SUN_RADIUS_M = 6.957e8
LIGHT_M_S = 299_792_458.0
AU_M = 149_597_870_700.0
ARCSEC = 180 * 3600 / math.pi
#: The two reckonings: Einstein's, and Newton's, half of it.
LAWS = ("einstein", "newton")
#: From where one looks: from the earth in the eclipse of 1919, or from far outside.
SKIES = ("eclipse", "far")
MOST_MASS = 3.0
MOST_AWAY_AU = 2000.0
MOST_X = 6.0
MOST_Y = 5.5
#: How far from its middle the faraway thing drawn as a disc reaches, sun's radii at the sun.
SOURCE = 0.3
#: The sun's middle on 29 May 1919 at Sobral in the paper's coordinates (derived, see above),
#: and the sun's radius there: 15′47″ in units of 50′.
SUN_AT = (0.438, -0.263)
SUN_RADIUS_1919 = (15 + 47 / 60) / 50
#: The seven stars of the 4-inch lens: the paper's number, its coordinates (east, north; units of
#: 50′), and the shift outwards by Einstein and as measured, arcseconds.
STARS_1919 = (
    (11, -1.261, -0.160, 0.32, 0.20),
    (10, 0.860, 1.321, 0.33, 0.32),
    (6, 0.587, 1.099, 0.40, 0.56),
    (5, -0.160, -1.107, 0.53, 0.54),
    (4, 0.334, 0.472, 0.75, 0.84),
    (2, 1.079, -0.328, 0.85, 0.97),
    (3, 0.348, 0.360, 0.88, 1.02),
)


def rim_arcsec(mass: float = 1.0, law: str = "einstein") -> float:
    """``4GM/(c²R)``: how far a ray that grazes the sun is turned, arcseconds; by Newton half."""
    full = 4 * GM_SUN * mass / (LIGHT_M_S * LIGHT_M_S * SUN_RADIUS_M) * ARCSEC
    return full if law == "einstein" else full / 2


def focus_au(mass: float = 1.0, law: str = "einstein") -> float | None:
    """``F = R/α``: where the rays that graze the sun meet behind it, AU; without a mass nowhere."""
    if mass == 0:
        return None
    return SUN_RADIUS_M / (rim_arcsec(mass, law) / ARCSEC) / AU_M


def radius_arcsec(away_au: float) -> float:
    """``R/D``: the sun's radius as seen from ``away_au``, arcseconds."""
    return SUN_RADIUS_M / (away_au * AU_M) * ARCSEC


def images(x: float, y: float, pull: float) -> tuple[float, float, float, float]:
    """Where a star at ``(x, y)`` is seen, in sun's radii: the outer picture and the one on the
    sun's other side, the two roots of ``r' = r + E/r'`` with ``E = pull``. A star exactly behind
    the sun has no direction of its own; it is given the one to the right."""
    r = math.hypot(x, y)
    ux, uy = (x / r, y / r) if r > 0 else (1.0, 0.0)
    outer = (r + math.sqrt(r * r + 4 * pull)) / 2
    inner = outer - r
    return outer * ux, outer * uy, -inner * ux, -inner * uy


def ray(b: float, z_au: float, focus: float | None) -> float:
    """How high a ray that came in level at ``b`` sun's radii runs ``z_au`` behind the sun (before it: ahead)."""
    if focus is None or z_au <= 0:
        return b
    return b - z_au / (focus * b)


@dataclass(frozen=True)
class Star:
    """A star of 1919 round the sun as it stood in the sky: north up, east to the left, sun's radii."""

    number: int
    x: float
    y: float
    #: How far out it stood, and the shift by Einstein and as measured, arcseconds.
    r: float
    reckoned: float
    measured: float


def stars() -> list[Star]:
    """The seven stars of the 4-inch lens at Sobral."""
    out = []
    for number, east, north, reckoned, measured in STARS_1919:
        x = (SUN_AT[0] - east) / SUN_RADIUS_1919
        y = (north - SUN_AT[1]) / SUN_RADIUS_1919
        out.append(Star(number, x, y, math.hypot(x, y), reckoned, measured))
    return out


def measured_rim_arcsec() -> float:
    """The shift at the rim after the seven stars: the ``A`` of the line ``A/r`` nearest to them (least squares)."""
    seen = stars()
    return sum(s.measured / s.r for s in seen) / sum(1 / s.r**2 for s in seen)


@dataclass(frozen=True)
class Setup:
    sky: str = "eclipse"
    law: str = "einstein"
    #: The sun's mass, 1 as it is; how far away one looks from in the far sky, AU.
    mass: float = 1.0
    away_au: float = 1000.0
    #: Where the reader's star would stand without the sun, sun's radii from its middle: right and up.
    x: float = 1.4
    y: float = -1.0

    def __post_init__(self) -> None:
        if self.sky not in SKIES:
            raise ValueError(f"the sky is one of {', '.join(SKIES)}")
        if self.law not in LAWS:
            raise ValueError(f"the law is one of {', '.join(LAWS)}")
        if not (math.isfinite(self.mass) and 0 <= self.mass <= MOST_MASS):
            raise ValueError(f"the mass is 0 to {MOST_MASS:g} suns")
        if not (math.isfinite(self.away_au) and 1 <= self.away_au <= MOST_AWAY_AU):
            raise ValueError(f"one looks from 1 to {MOST_AWAY_AU:g} AU")
        if not (math.isfinite(self.x) and abs(self.x) <= MOST_X and math.isfinite(self.y) and abs(self.y) <= MOST_Y):
            raise ValueError(f"the star stands up to {MOST_X:g} to the side and {MOST_Y:g} up or down")


@dataclass(frozen=True)
class LensingFigures:
    #: From where one looks, AU; ``E``; the ring's radius ``√E``, sun's radii.
    from_au: float
    pull: float
    ring: float
    #: How far out the star would stand, and its two pictures, sun's radii.
    r: float
    outer: float
    inner: float
    #: What is seen past the sun's rim: ``hidden``, ``one``, ``two`` or the ``ring``;
    #: ``edge``: of the faraway thing's disc its edge, but not its middle.
    seen: str
    #: How far the star seems shifted, the sun's radius and the ring's, and a grazing ray's turn, arcseconds.
    shift_arcsec: float
    sun_arcsec: float
    ring_arcsec: float
    rim_arcsec: float
    #: Where the ring first shows, AU; none without a mass.
    focus_au: float | None


def _seen(sky: str, r: float, pull: float) -> str:
    """What stands outside the sun's rim. The star is a point, the faraway thing a disc of radius :data:`SOURCE`:
    with its middle covered the point of its edge farthest from the sun's middle may still show."""
    outer, _, inner, _ = images(r, 0.0, pull)
    ring = math.sqrt(pull)
    if outer < 1:
        return "edge" if sky == "far" and images(r + SOURCE, 0.0, pull)[0] >= 1 else "hidden"
    if ring >= 1 and r < SOURCE:
        return "ring"
    return "two" if -inner >= 1 else "one"


def figures(setup: Setup) -> LensingFigures:
    """The page's numbers for one star."""
    from_au = 1.0 if setup.sky == "eclipse" else setup.away_au
    focus = focus_au(setup.mass, setup.law)
    pull = 0.0 if focus is None else from_au / focus
    r = math.hypot(setup.x, setup.y)
    ox, oy, ix, iy = images(setup.x, setup.y, pull)
    outer, inner = math.hypot(ox, oy), math.hypot(ix, iy)
    ring = math.sqrt(pull)
    sun = radius_arcsec(from_au)
    return LensingFigures(
        from_au=from_au,
        pull=pull,
        ring=ring,
        r=r,
        outer=outer,
        inner=inner,
        seen=_seen(setup.sky, r, pull),
        shift_arcsec=(outer - r) * sun,
        sun_arcsec=sun,
        ring_arcsec=ring * sun,
        rim_arcsec=rim_arcsec(setup.mass, setup.law),
        focus_au=focus,
    )
