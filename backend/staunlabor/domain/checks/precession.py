"""The pole star will not stay, checked: the whole rate against the IAU's of 2006;
the Sun's share and the Moon's against J. G. Williams's; how near Polaris comes to
the pole; when Thuban stood nearest; and how near Vega will, where the simple
circle is a degree off.

Read for this: Wikipedia's "Axial precession", "Pole star", "Thuban", "Vega",
"Polaris", "Beta Ursae Minoris" and "Tau Herculis"; the code of the ERFA library for
the IAU's rate and for the long-term path of Vondrák, Capitaine and Wallace 2011,
whose article stands behind a robot check and was not read. Williams 1994 is quoted
from Wikipedia. The bulge's ``(C − A)/C`` was itself fitted to the measured
precession, so ``rate`` is no test of it, only of the reckoning.

The page draws the browser port (``simulate/precession.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' own numbers.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import axial_precession as engine

_AXIAL = "https://en.wikipedia.org/wiki/Axial_precession"
_POLE = "https://en.wikipedia.org/wiki/Pole_star"

_IAU = Source(
    cite="Wikipedia, “Axial precession”, §Polynomial fit",
    url=_AXIAL,
    quote="The constant term of this speed (5,028.796195 arcseconds per century in above equation) corresponds to one "
    "full precession circle in 25,771.57534 years (one full circle of 360 degrees divided by 50.28796195 arcseconds "
    "per year)",
)
_FITTED = Source(
    cite="Wikipedia, “Axial precession”, §Derivation",
    url=_AXIAL,
    quote="The term (C − A)/C is Earth's dynamical ellipticity or flattening, which is adjusted to the observed "
    "precession because Earth's internal structure is not known with sufficient detail.",
)
_SUN = Source(
    cite="Wikipedia, “Axial precession”, §Derivation, after J. G. Williams (1994)",
    url=_AXIAL,
    quote="dψS/dt = 15.948788″/a vs 15.948870″/a from Williams",
)
_MOON = Source(
    cite="Wikipedia, “Axial precession”, §Derivation, after J. G. Williams (1994)",
    url=_AXIAL,
    quote="dψL/dt = 34.723638″/a vs 34.457698″/a from Williams. … The lunar equation is not as good a representation "
    "of precession due to the Moon because the Moon's orbit is greatly distorted by the Sun and neither the radius "
    "nor the eccentricity is constant over the year.",
)
_POLARIS = Source(
    cite="Wikipedia, “Pole star”, §Precession of the equinoxes",
    url=_POLE,
    quote="Polaris' mean position (taking account of precession and proper motion) will reach a maximum declination "
    'of +89°32\'23", which translates to 1657" (or 0.4603°) from the celestial north pole, in February 2102.',
)
_THUBAN = Source(
    cite="Wikipedia, “Thuban”, §Pole star",
    url="https://en.wikipedia.org/wiki/Thuban",
    quote="It was closest to the pole in 2830 BC, when it was less than 10 arcminutes away from the pole.",
)
_VEGA = Source(
    cite="Wikipedia, “Vega”, introduction",
    url="https://en.wikipedia.org/wiki/Vega",
    quote="Vega was the northern pole star around 12000 BCE and will be so again around the year 13724, when its "
    "declination will be +84° 14′, less than six degrees from the Pole.",
)
_STARS = Source(
    cite="Yale Bright Star Catalogue, 5th edition, as JSON (bsc5-short.json), the entry of Vega",
    url="https://github.com/brettonw/YaleBrightStarCatalog",
    quote='{ "B": "α", "N": "Vega", "C": "Lyr", "Dec": "+38° 47′ 01″", "F": "3", "HR": "7001", "K": "10000", "RA": "18h 36m 56.3s", "V": "0.03" }',
)


def _setting(year: float = engine.START_YEAR, pull: str = "both") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the year, today's bulge, and who pulls."""
    return {"year": year, "bulge": 1.0, "pull": pull}


def _page(year: float = engine.START_YEAR, pull: str = "both") -> engine.Figures:
    return engine.figures(engine.Setup(year, 1.0, pull))


CASES: tuple[Case, ...] = (
    Case(
        key="rate",
        unit="″/a",
        expected=lambda: 50.28796195,
        measured=lambda: _page().rate_arcsec,
        # The IAU's holds the planets' part and the Moon's disturbed path, the page's neither: 0.8 %.
        tolerance=0.01,
        sources=(_IAU, _FITTED),
        setting=_setting(),
    ),
    Case(
        key="sun",
        unit="″/a",
        expected=lambda: 15.948870,
        measured=lambda: _page(pull="sun").rate_arcsec,
        # The article's constants have seven digits, and Williams's differ in the sixth.
        tolerance=1e-5,
        sources=(_SUN,),
        setting=_setting(pull="sun"),
    ),
    Case(
        key="moon",
        unit="″/a",
        expected=lambda: 34.457698,
        measured=lambda: _page(pull="moon").rate_arcsec,
        # The Moon's path as an ellipse that stays: 0.8 % off, as the article's own figure.
        tolerance=0.01,
        sources=(_MOON,),
        setting=_setting(pull="moon"),
    ),
    Case(
        key="polaris",
        unit="°",
        expected=lambda: 0.4603,
        measured=lambda: _page(2100.0).polaris_deg,
        # Without the star's own motion and the planets: 0.2 %.
        tolerance=0.005,
        sources=(_POLARIS,),
        setting=_setting(2100.0),
    ),
    Case(
        key="thuban",
        unit="a",
        # 2830 BC is the year −2829: 4829 years before 2000.
        expected=lambda: 4829.0,
        measured=lambda: engine.START_YEAR - engine.passage("thuban").years[0],
        # The page's rate is 0.8 % too fast.
        tolerance=0.01,
        sources=(_THUBAN,),
        setting=_setting(-2790.0),
    ),
    Case(
        key="vega",
        unit="°",
        # 90° less 84° 14′.
        expected=lambda: 90 - (84 + 14 / 60),
        measured=lambda: _page(13_700.0).nearest_deg,
        # The simple circle leaves out the planets and the star's own motion: 16 % less here.
        tolerance=0.18,
        sources=(_VEGA, _STARS),
        setting=_setting(13_700.0),
    ),
)
