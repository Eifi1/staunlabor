"""The star that shifts, checked: how far a ray that grazes the sun is turned, by
Einstein and by Newton, against the figures the expeditions of 1919 set out with;
the shift of the star nearest the sun, against the paper's own reckoning; the
line through the seven measured stars, against the paper's result; where the rays
round the sun meet, against Einstein's distance of 1936; and the ring from there
on, against a formula made for galaxies.

There is no time loop; what is measured is the engine's :func:`figures`, the
numbers the page shows, and for the seven stars its least-squares line.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import light_bending as engine

_URL_DYSON = "https://doi.org/10.1098/rsta.1920.0009"
_DYSON = "F. W. Dyson, A. S. Eddington, C. Davidson, “A Determination of the Deflection of Light by the Sun's "
_DYSON += "Gravitational Field”, Phil. Trans. R. Soc. A 220 (1920), 291–333"

_EINSTEIN = Source(
    cite=f"{_DYSON}, p. 291",
    url=_URL_DYSON,
    quote="The course of a ray of light is in accordance with Einstein's generalized relativity theory. This leads "
    "to an apparent displacement of a star at the limb amounting to 1″·75 outwards.",
)
_NEWTON = Source(
    cite=f"{_DYSON}, p. 291",
    url=_URL_DYSON,
    quote="If the law of gravitation is strictly the Newtonian law, this leads to an apparent displacement of a star "
    "close to the sun's limb amounting to 0″·87 outwards.",
)
_INVERSE = Source(
    cite=f"{_DYSON}, p. 291",
    url=_URL_DYSON,
    quote="In either of the last two cases the displacement is inversely proportional to the distance of the star "
    "from the sun's centre, the displacement under (3) being just double the displacement under (2).",
)
_STARS = Source(
    cite=f"{_DYSON}, p. 331, table “Radial Displacement of Individual Stars” (star, calculation, observation)",
    url=_URL_DYSON,
    quote="11 0·32 0·20 … 10 0·33 0·32 … 6 0·40 0·56 … 5 0·53 0·54 … 4 0·75 0·84 … 2 0·85 0·97 … 3 0·88 1·02",
)
_RESULT = Source(
    cite=f"{_DYSON}, p. 331",
    url=_URL_DYSON,
    quote="The result from declinations is about twice the weight of that from right ascensions, so that the mean "
    "result is 1″·98 with a probable error of about ± 0″·12.",
)
_BEND = Source(
    cite="Wikipedia, “Einstein radius”, §Derivation",
    url="https://en.wikipedia.org/wiki/Einstein_radius",
    quote=r"For small angles α1 the total deflection by a point mass M is given … by \alpha_1 = "
    r"\frac{4G}{c^2}\frac{M}{b_1}",
)
_FOCUS = Source(
    cite="Wikipedia, “Solar gravitational lens”, §History (after A. Einstein, Science 84, 506, 1936)",
    url="https://en.wikipedia.org/wiki/Solar_gravitational_lens",
    quote="Albert Einstein predicted in 1936 that rays of light from the same direction that skirt the edges of the "
    "Sun would converge to a focal point approximately 542 AUs from the Sun.",
)
_RING = Source(
    cite="Wikipedia, “Einstein radius”, §Derivation",
    url="https://en.wikipedia.org/wiki/Einstein_radius",
    quote=r"\theta_E = \left(\frac{M}{10^{11.09} M_{\bigodot}}\right)^{1/2} \left(\frac{D_{\rm L} D_{\rm S}/ "
    r"D_{\rm LS}}{\rm{Gpc}}\right)^{-1/2} \rm{arcsec}",
)

_START = engine.Setup()
#: Star 3 of 1919, the nearest to the sun that the 4-inch lens caught.
_NEAREST = next(s for s in engine.stars() if s.number == 3)
#: Astronomical units in a gigaparsec: a parsec is where one of them looks one arcsecond wide.
_AU_IN_GPC = engine.ARCSEC * 1e9


def _setting(**changed: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the sky, the reckoning, the mass, from where, and the star."""
    start: dict[str, float | str] = {
        "sky": _START.sky,
        "law": _START.law,
        "mass": _START.mass,
        "away_au": _START.away_au,
        "x": _START.x,
        "y": _START.y,
    }
    return {**start, **changed}


CASES: tuple[Case, ...] = (
    Case(
        key="rim",
        unit="″",
        expected=lambda: 1.75,
        measured=lambda: engine.figures(engine.Setup()).rim_arcsec,
        # Two decimals: 0.005 of 1.75.
        tolerance=0.003,
        sources=(_EINSTEIN, _BEND),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="″",
        expected=lambda: 0.87,
        measured=lambda: engine.figures(engine.Setup(law="newton")).rim_arcsec,
        # The paper cut 0.875 to 0.87: 0.6 %.
        tolerance=0.01,
        sources=(_NEWTON,),
        setting=_setting(law="newton"),
    ),
    Case(
        key="nearest",
        unit="″",
        expected=lambda: 0.88,
        measured=lambda: engine.figures(engine.Setup(x=_NEAREST.x, y=_NEAREST.y)).shift_arcsec,
        # Two decimals: 0.005 of 0.88.
        tolerance=0.006,
        sources=(_STARS, _INVERSE),
        setting=_setting(x=_NEAREST.x, y=_NEAREST.y),
    ),
    Case(
        key="line",
        unit="″",
        expected=lambda: 1.98,
        measured=engine.measured_rim_arcsec,
        # The paper's probable error, 0.12 of 1.98.
        tolerance=0.06,
        sources=(_RESULT, _STARS),
        setting=_setting(),
    ),
    Case(
        key="focus",
        unit="au",
        expected=lambda: 542.0,
        measured=lambda: engine.figures(engine.Setup(sky="far", x=0.0, y=0.0)).focus_au or 0.0,
        # Einstein's round figures for the sun of 1936: "approximately".
        tolerance=0.015,
        sources=(_FOCUS,),
        setting=_setting(sky="far", away_au=548.0, x=0.0, y=0.0),
    ),
    Case(
        key="ring",
        unit="″",
        # One sun, 1000 AU away, the star endlessly far behind it: D_L·D_S/D_LS is D_L.
        expected=lambda: math.sqrt(1 / 10**11.09) / math.sqrt(1000 / _AU_IN_GPC),
        measured=lambda: engine.figures(engine.Setup(sky="far", x=0.0, y=0.0)).ring_arcsec,
        # The exponent's two decimals: 0.005 of a power of ten, halved by the root, 0.6 %.
        tolerance=0.006,
        sources=(_RING,),
        setting=_setting(sky="far", x=0.0, y=0.0),
    ),
)
