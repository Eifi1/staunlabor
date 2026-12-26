"""Saturn's rings, checked: the ring's middle speed as Keeler measured it in 1895 and the inner edge's as he reckoned it, the round of the
small moon Daphnis within the A ring; and three derived: the outer edge of a disc in one piece, a piece's way through the middle plane,
and how wide a model as thin as paper is.

What is measured is the engine's :func:`figures`, which the browser port (``simulate/saturnrings.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import saturn_rings as engine

_PAPER = "https://articles.adsabs.harvard.edu/pdf/1895ApJ.....1..416K"
_CITE = "J. E. Keeler, “A Spectroscopic Proof of the Meteoric Constitution of Saturn's Rings”, Astrophysical Journal 1, 416 (1895)"
_MEASURED = Source(
    cite=f"{_CITE}, p. 425; the middle of the ring at 112,500 km on p. 421",
    url=_PAPER,
    quote="Mean velocity of ring = 18.0 ± 0.3 kilometers",
)
_INNER = Source(
    cite=f"{_CITE}, the table on p. 421: distance from the middle in kilometres, period in hours, velocity in kilometres a second",
    url=_PAPER,
    quote="Inner edge of ring 89,870 7.47 21.01",
)
_WHOLE = Source(
    cite=f"{_CITE}, p. 418",
    url=_PAPER,
    quote="Now it is evident that if the ring rotated as a whole the velocity of the outer edge would exceed that of the inner edge",
)
_MOON = Source(
    cite="D. R. Williams, NASA, Saturnian Satellite Fact Sheet: distance in thousands of kilometres and period in days",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html",
    quote="Daphnis (XXXV, S/2005 S1) 136.500 2.26 0.594",
)
_SATURN = Source(
    cite="D. R. Williams, NASA, Saturn Fact Sheet",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html",
    quote="GM (x 10⁶ km³/s²) 37.931",
)
_RINGS = Source(
    cite="D. R. Williams, NASA, Saturnian Rings Fact Sheet: radius in kilometres, the fifth figure the thickness in metres",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html",
    quote="A outer edge 136,780 2.270 0.4 - 1.0 0.4 - 0.6 10 - 30 20 - 30",
)
_TILTED = Source(
    cite="P.-Y. Longaretti, “Planetary Ring Dynamics: The Streamline Formalism”, arXiv:1606.00759, section 2.2.1",
    url="https://arxiv.org/abs/1606.00759",
    quote="the typical vertical velocity of a ring particle on such an inclined orbit is typically of the order of the orbital velocity "
    "Ωa times the inclination i",
)
_SHEET = Source(
    cite="Wikipedia, “Paper”, section on thickness and weight",
    url="https://en.wikipedia.org/wiki/Paper",
    quote="Paper may be between 0.07 and 0.18 millimetres (0.0028 and 0.0071 in) thick.",
)

_MIDDLE = replace(engine.Setup(), radius_km=112_500.0)
_EDGE = replace(engine.Setup(), radius_km=89_870.0)
_DAPHNIS = replace(engine.Setup(), radius_km=136_500.0)
_DISC = replace(engine.Setup(), kind="disc")
_BOB = replace(engine.Setup(), radius_km=100_000.0)


def _disc_edge_km_s() -> float:
    """On the middle radius a circular path, 18.94 km/s; the outer edge is so many times faster as it is further out."""
    middle = (74_658 + 136_780) / 2
    return math.sqrt(3.7931e7 / middle) * 136_780 / middle


def _bob_mm_s() -> float:
    """At 100,000 km: the path's tilt, 5 m in 100,000 km, times the speed along it, in mm/s."""
    return 5 / 1e8 * math.sqrt(3.7931e16 / 1e8) * 1000


CASES: tuple[Case, ...] = (
    Case(
        key="measured",
        unit="km/s",
        expected=lambda: 18.0,
        measured=lambda: engine.figures(_MIDDLE).speed_km_s,
        # The measurement's own ±0.3 is 1.7 %; the page is 0.36 off.
        tolerance=0.025,
        sources=(_MEASURED,),
        setting=asdict(_MIDDLE),
    ),
    Case(
        key="inner",
        unit="km/s",
        expected=lambda: 21.01,
        measured=lambda: engine.figures(_EDGE).speed_km_s,
        # Keeler's constant is that of 1895, 2.3 % above today's.
        tolerance=0.025,
        sources=(_INNER,),
        setting=asdict(_EDGE),
    ),
    Case(
        key="daphnis",
        unit="h",
        expected=lambda: 0.594 * 24,
        measured=lambda: engine.figures(_DAPHNIS).round_h,
        # Saturn's flattening, left out, makes the round 0.25 % shorter.
        tolerance=0.004,
        sources=(_MOON,),
        setting=asdict(_DAPHNIS),
    ),
    Case(
        key="disc",
        unit="km/s",
        expected=_disc_edge_km_s,
        measured=lambda: engine.figures(_DISC).outer_km_s,
        tolerance=1e-9,
        sources=(_WHOLE, _SATURN),
        derived=True,
        setting=asdict(_DISC),
    ),
    Case(
        key="bob",
        unit="mm/s",
        expected=_bob_mm_s,
        measured=lambda: engine.figures(_BOB).bob_mm_s,
        tolerance=1e-9,
        sources=(_TILTED, _SATURN),
        derived=True,
        setting=asdict(_BOB),
    ),
    Case(
        key="paper",
        unit="km",
        # 273,560 km over 10 m, times 0.1 mm.
        expected=lambda: 2 * 136_780e3 / 10 * 0.1e-3 / 1000,
        measured=lambda: engine.figures(engine.Setup()).paper_km,
        tolerance=1e-9,
        sources=(_RINGS, _SHEET),
        derived=True,
        setting=asdict(engine.Setup()),
    ),
)
