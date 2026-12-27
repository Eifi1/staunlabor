"""The roof cooler than the air, checked: the roofing standard's black and white reference surfaces, whose temperatures its authors
print; the cooling power of a measured film at Boulder, by day and by night; and derived, how much of the sun the page's roof must
reflect at least, and the air window's share of a black body's radiation, summed strip by strip.

What is measured is the engine's :func:`white_paint_cooling.figures`, which the browser port (``simulate/coolroof.ts``) is held to.
The standard gives the sky as a black body of 300 K; the engine takes the humidity that makes the same radiation of it.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import white_paint_cooling as engine

_STANDARD = (
    "H. Akbari, R. Levinson, P. Berdahl, “ASTM Standards for Measuring Solar Reflectance and Infrared Emittance of Construction "
    "Materials and Comparing their Steady-State Surface Temperatures”, ACEEE Summer Study (1996)"
)
_STANDARD_URL = "https://www.aceee.org/files/proceedings/1996/data/papers/SS96_Panel1_Paper01.pdf"
_SURFACES = Source(
    cite=f"{_STANDARD}, on the solar reflectance index",
    url=_STANDARD_URL,
    quote="Under the standard solar and ambient conditions, the steady-state temperature for the black and white reference surfaces "
    "is 355.61K (82.6°C) and 317.76K (44.7°C), respectively.",
)
_CONDITIONS = Source(
    cite=f"{_STANDARD}, definitions (signs lost in the scan restored)",
    url=_STANDARD_URL,
    quote="Standard Solar and Ambient Conditions—a solar flux of 1000 W·m⁻², ambient air temperature of 310K, convective coefficient "
    "of 12 W·m⁻²·K⁻¹, and apparent sky temperature of 300K.",
)
_REVIEW = "D. Zhao and others, “Radiative sky cooling: Fundamental principles, materials, and applications”, Appl. Phys. Rev. 6, 021306 (2019)"
_REVIEW_URL = "https://www.osti.gov/pages/servlets/purl/1613653"
_POWER = Source(
    cite=f"{_REVIEW}, section II E 4; T_s in °C, the powers in W/m²",
    url=_REVIEW_URL,
    quote="correlations between the net radiative cooling power and surface temperature are developed for daytime and nighttime, "
    "respectively: P_net^rad = 0.0079 × T_s² + 1.27 × T_s + 31.6 and P_net^rad = 0.0079 × T_s² + 1.27 × T_s + 69.9 (valid for "
    "surface temperatures between −10 °C and 40 °C).",
)
_WATER = Source(
    cite=f"{_REVIEW}, figure 12",
    url=_REVIEW_URL,
    quote="with measured 7.4–10.7 mm precipitable water at night and 12.5–17.0 mm precipitable water during the day. Here, the direct "
    "solar irradiance on the surface during the daytime is assumed to be 700 W/m2.",
)
_FILM = Source(
    cite=f"{_REVIEW}, figure 20",
    url=_REVIEW_URL,
    quote="The metamaterial reflects 96% solar irradiation while possessing emissivity >0.93 in the atmospheric window.",
)
_SKY = Source(
    cite=f"{_REVIEW}, table I, after Berdahl and Fromberg (1982)",
    url=_REVIEW_URL,
    quote="ε_sky = 0.727 + 0.0060(T_dp − 273.15), Daytime, Clear",
)
_RAMAN = Source(
    cite="A. P. Raman and others, “Passive radiative cooling below ambient air temperature under direct sunlight”, Nature 515, 540 (2014)",
    url="https://doi.org/10.1038/nature13883",
    quote="Even with an ideally selective emitter that emits only in the atmospheric transparency window, over 90% of incident sunlight "
    "must be reflected to remain at ambient temperature.",
)
_WINDOW = Source(
    cite="Wikipedia, “Passive daytime radiative cooling”",
    url="https://en.wikipedia.org/wiki/Passive_daytime_radiative_cooling",
    quote="matching the atmosphere's infrared window (8–13 μm)",
)

_SIGMA = 5.670374419e-8
_PAGE = engine.Roof()


def _sky_of_300_k() -> float:
    """The humidity, %, at which air of 310 K has a sky that radiates as a black body of 300 K."""
    dew, air = ((300 / 310) ** 4 - 0.727) / 0.0060, 310 - 273.15
    return 100 * math.exp(17.625 * dew / (243.04 + dew) - 17.625 * air / (243.04 + air))


#: 8.3 + 2.5·v = 12 W/(m²·K).
_BLACK = engine.Roof(0.05, 0.9, 1000.0, 310 - 273.15, _sky_of_300_k(), (12 - 8.3) / 2.5)
_WHITE = replace(_BLACK, reflects=0.80)
#: The humidities whose water in the air lies in the middle of what was measured, 14.9 and 9.3 mm.
_DAY = engine.Roof(0.96, 0.93, 700.0, 20.0, 42.0)
_NIGHT = replace(_DAY, humidity_pct=27.0)


def _setting(roof: engine.Roof, hour: float) -> dict[str, float | str]:
    return {**asdict(roof), "film": "yes" if roof.film else "no", "hour": hour}


def _least() -> float:
    """What the page's sky leaves open at the air's temperature, against 1000 W/m² of sun, %."""
    vapour = math.log(0.40) + 17.625 * 30 / (243.04 + 30)
    dew = 243.04 * vapour / (17.625 - vapour)
    left = 0.95 * (1 - 0.727 - 0.0060 * dew) * _SIGMA * 303.15**4
    return 100 * (1 - left / 1000)


def _window() -> float:
    """Planck's law at 30 °C from 8 to 13 µm in 5000 strips, by their middles, over σT⁴, %."""
    first, second, t, strips = 3.741771852e-16, 1.438776877e-2, 303.15, 5000
    width = 5e-6 / strips
    middles = (8e-6 + (k + 0.5) * width for k in range(strips))
    total = sum(first / m**5 / math.expm1(second / (m * t)) * width for m in middles)
    return 100 * total / (_SIGMA * t**4)


CASES: tuple[Case, ...] = (
    Case(
        key="black",
        unit="K",
        expected=lambda: 355.61,
        measured=lambda: engine.figures(_BLACK, 12).surface_c + 273.15,
        # The source rounds to a hundredth of a degree.
        tolerance=3e-5,
        sources=(_SURFACES, _CONDITIONS),
        setting=_setting(_BLACK, 12.0),
    ),
    Case(
        key="white",
        unit="K",
        expected=lambda: 317.76,
        measured=lambda: engine.figures(_WHITE, 12).surface_c + 273.15,
        tolerance=3e-5,
        sources=(_SURFACES, _CONDITIONS),
        setting=_setting(_WHITE, 12.0),
    ),
    Case(
        key="day",
        unit="W/m²",
        expected=lambda: 0.0079 * 20**2 + 1.27 * 20 + 31.6,
        measured=lambda: engine.figures(_DAY, 12).spare_w_m2,
        # A line through measured powers; the humidity stands for a measured span of water in the air.
        tolerance=0.1,
        sources=(_POWER, _WATER, _FILM),
        setting=_setting(_DAY, 12.0),
    ),
    Case(
        key="night",
        unit="W/m²",
        expected=lambda: 0.0079 * 20**2 + 1.27 * 20 + 69.9,
        measured=lambda: engine.figures(_NIGHT, 0).spare_w_m2,
        # As by day, and the page's sky is the day's.
        tolerance=0.1,
        sources=(_POWER, _WATER, _FILM),
        setting=_setting(_NIGHT, 0.0),
    ),
    Case(
        key="least",
        unit="%",
        expected=_least,
        measured=lambda: 100 * (engine.figures(_PAGE, 12).least_reflects or 0.0),
        tolerance=1e-6,
        sources=(_SKY, _RAMAN),
        derived=True,
        setting=_setting(_PAGE, 12.0),
    ),
    Case(
        key="window",
        unit="%",
        expected=_window,
        measured=lambda: 100 * engine.figures(_PAGE, 12).window_share,
        tolerance=1e-6,
        sources=(_WINDOW,),
        derived=True,
        setting=_setting(_PAGE, 12.0),
    ),
)
