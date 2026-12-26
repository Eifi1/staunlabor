"""The green flash, checked: how long the light from 600 to 500 nm is left at the equator, against A. T. Young's
table of a mirage flash; how far the air lifts the sun at the sea's horizon, against the 34 minutes of arc the U.S. Naval
Observatory reckons with; the horizon's dip in the plain air, against the formula with the ray's own
curvature; the same over warm water (derived, from the law of refraction in layers); and how fast the sun sinks at
60° (derived, from the sunrise equation).

The task's references were Wikipedia's "Green flash" and "Atmospheric refraction". Both were read (2026-12-26); neither
has the green's width or a formula for its time. Young's pages at San Diego State University, which the first cites,
do, and differ from it: his mirage makes the flash tall enough to be seen, not longer. His 0.93 s stand against this engine's
1.00 s: his air is another (a well-mixed layer over the sea, its temperature not given), and a warmer air bends less.
A temperature of the air at the horizon other than the standard's was tried, not built in.

The measured side is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import green_flash as engine

_URL_COLOURS = "https://aty.sdsu.edu/explain/simulations/inf-mir/colors/GFcolors.html"
_URL_DIP = "https://aty.sdsu.edu/explain/atmos_refr/dip.html"
_URL_SUNRISE = "https://en.wikipedia.org/wiki/Sunrise_equation"

_TABLE = Source(
    cite="A. T. Young, “Colors of Green Flashes”, San Diego State University",
    url=_URL_COLOURS,
    quote="So let's consider that as a reference point, and count seconds after the disappearance of 600-nm light. Here "
    "are the numbers: … Cutoff wavelength … Additional depression … Time (at Equator) … Time (45° lat.) … 500 … 0.′231 … "
    "0.s93 … 1.s39",
)
_USNO = Source(
    cite="U.S. Naval Observatory, “Rise, Set, and Twilight Definitions”",
    url="https://aa.usno.navy.mil/faq/RST_defs",
    quote="The 50-arcminute geometric depression of the Sun's center used for the computations is obtained by adding the "
    "average apparent radius of the Sun (16 arcminutes) to the average amount of atmospheric refraction at the horizon "
    "(34 arcminutes).",
)
_DIP = Source(
    cite="A. T. Young, “Dip of the Horizon”, San Diego State University",
    url=_URL_DIP,
    quote="If we can regard the ray OH as an arc of a circle, with a curvature k times the Earth's curvature (that is, "
    "the radius of curvature of the ray is R/k), then the above result is still true if we just replace R in the original "
    "expressions (without refraction) with R/(1 − k).",
)
_DIP_K = Source(
    cite="A. T. Young, “Dip of the Horizon”, San Diego State University",
    url=_URL_DIP,
    quote="It turns out that in “normal” conditions — when the Standard Atmosphere is a fair approximation — k is about "
    "1/6 or 1/7 at sea level",
)
_PECK = Source(
    cite="E. R. Peck, K. Reeder, Dispersion of air, J. Opt. Soc. Am. 62, 958–962 (1972), as refractiveindex.info gives it",
    url="https://doi.org/10.1364/JOSA.62.000958",
    quote="Standard air: dry air at 15 °C, 101.325 kPa and with 450 ppm CO2 content. … type: formula 6 … coefficients: "
    "8.06051E-5 2.480990E-2 132.274 1.74557E-4 39.32957",
)
_TURN = Source(
    cite="Wikipedia, “Sunrise equation”",
    url=_URL_SUNRISE,
    quote="The Earth rotates at an angular velocity of 15°/hour.",
)
_HEIGHT = Source(
    cite="Wikipedia, “Sunrise equation”, §Generalized equation",
    url=_URL_SUNRISE,
    quote="cos H0 = (sin h0 − sin ϕ sin δ)/(cos ϕ cos δ) where h0 is the geometric altitude angle of the center of the Sun "
    "at the time of rising or setting, which is approximately −0.833° or −50.0 arcminutes",
)

_MINUTES = 60 * 180 / math.pi
#: Young's radius of the earth and his share of its curvature that a ray has.
_EARTH_M = 6.4e6
_K = 1 / 6

_PAGE = engine.Setup()
_PLAIN = engine.Setup(warm_k=0.0)
_YOUNG = engine.Setup(latitude_deg=0.0, eye_m=2.0)
_SIXTY = engine.Setup(latitude_deg=60.0)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "latitude_deg": s.latitude_deg,
        "season": s.season,
        "warm_k": s.warm_k,
        "eye_m": s.eye_m,
        "haze": s.haze,
    }


def _red_refractivity() -> float:
    """Peck and Reeder's formula at 600 nm, by hand: 2.7697·10⁻⁴."""
    s = 1 / 0.6**2
    return 8.06051e-5 + 2.480990e-2 / (132.274 - s) + 1.74557e-4 / (39.32957 - s)


def _warm_dip() -> float:
    """The lowest ray's angle at the eye, from ``n·r·cos ψ`` staying the same: the dip of the plain air, and the air that
    the warm water has thinned by 1 K in 289.15."""
    plain = 2 * 4 * (1 - _K) / _EARTH_M
    return math.sqrt(plain + 2 * _red_refractivity() * 1 / 289.15) * _MINUTES


def _sinks() -> float:
    """``dh/dt`` from the equation of the height, at the equinox and h = −50′: 15″/s·√(cos² 60° − sin² h)/cos h."""
    h = math.radians(-50 / 60)
    return 15 * math.sqrt(0.25 - math.sin(h) ** 2) / math.cos(h)


CASES: tuple[Case, ...] = (
    Case(
        key="green_time",
        unit="s",
        expected=lambda: 0.93,
        measured=lambda: engine.figures(_YOUNG).green_s,
        # Another air than Young's: 8 % more here. A colder or warmer day moves it by as much.
        tolerance=0.1,
        sources=(_TABLE,),
        setting=_setting(_YOUNG),
    ),
    Case(
        key="lift",
        unit="′",
        expected=lambda: 34.0,
        measured=lambda: engine.figures(_PLAIN).lift_arcmin,
        # The Observatory's is an average, written in whole minutes.
        tolerance=0.02,
        sources=(_USNO,),
        setting=_setting(_PLAIN),
    ),
    Case(
        key="dip",
        unit="′",
        # √(2 · 4 m · (1 − 1/6)/6.4·10⁶ m) = 0.0010206: 3.509′.
        expected=lambda: math.sqrt(2 * 4 * (1 - _K) / _EARTH_M) * _MINUTES,
        measured=lambda: engine.figures(_PLAIN).dip_arcmin,
        # "About 1/6 or 1/7": the two differ by 1.4 % in the dip.
        tolerance=0.01,
        sources=(_DIP, _DIP_K),
        setting=_setting(_PLAIN),
    ),
    Case(
        key="mirage_dip",
        unit="′",
        expected=_warm_dip,
        measured=lambda: engine.figures(_PAGE).dip_arcmin,
        # The plain part is Young's "about 1/6", and the horizon is found in steps along the ray.
        tolerance=0.005,
        sources=(_DIP, _DIP_K, _PECK),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="sinks",
        unit="″/s",
        expected=_sinks,
        measured=lambda: engine.figures(_SIXTY).sinks_arcsec_s,
        # The sun's height as the red sets is −49.6′ here, not the source's −50′: 10⁻⁵ of the speed.
        tolerance=1e-4,
        sources=(_HEIGHT, _TURN),
        derived=True,
        setting=_setting(_SIXTY),
    ),
)
