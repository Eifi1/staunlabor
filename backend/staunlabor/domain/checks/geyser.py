"""Why a geyser takes breaks, checked: water's boiling point in Yellowstone's
thin air and under four metres of water; the wait after a long and after a short
eruption against the rangers' two figures; the share of the water that turns to
steam; and the speed of a jet forty metres high.

The task's references were written from memory. Read were O'Hara and Esawi 2013
(GSA Today), whose shaft the page takes, Hurwitz et al. 2026 (J. Volcanol.
Geotherm. Res., at npshistory.com), Hurwitz and Manga's review of 2017 (the copy
at eScholarship), and the National Park Service's leaflet of 2004 at the
Internet Archive. Not read: Birch and Kennedy 1972 and Hutchinson et al. 1997,
who measured in the shaft, and Kieffer 1984 and 1989; what the page says of them
is what the papers above quote.

The wait after a long eruption is where the model's one free power was set, so
that case shows the setting, not a success; the wait after a short one follows
from it. The page draws the browser port (``simulate/geyser.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' formulas
worked by hand, or their printed numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geyser_boiling as engine

_LEAFLET = "National Park Service, “Old Faithful Geyser. Symbol of Yellowstone National Park”, Yell 254, 05/04"
_URL_LEAFLET = "https://web.archive.org/web/20100821032712/http://www.nps.gov/yell/planyourvisit/upload/Yell254.pdf"
_OHARA = (
    "K. D. O'Hara and E. K. Esawi, “Model for the eruption of the Old Faithful geyser, Yellowstone National Park”, "
    "GSA Today 23(6), 4–9 (2013)"
)
_URL_OHARA = "https://www.geosociety.org/gsatoday/archive/23/6/article/i1052-5173-23-6-4.htm"
_HURWITZ = (
    "S. Hurwitz et al., “Water volumes, heat flow, and solute discharge from Old Faithful Geyser eruptions, Yellowstone "
    "National Park, USA”, Journal of Volcanology and Geothermal Research 474, 108624 (2026)"
)
_URL_HURWITZ = "https://www.npshistory.com/publications/yell/jvgr-v474-2026.pdf"

_THIN_AIR = Source(
    cite=f"{_LEAFLET}, vital statistics as of 2004",
    url=_URL_LEAFLET,
    quote="Temperature 203ºF (95ºC) just prior to an eruption (water boils at 199ºF/93ºC at this altitude "
    "[7,366 ft/2,245 m])",
)
_INTERVALS = Source(
    cite=f"{_LEAFLET}, vital statistics as of 2004",
    url=_URL_LEAFLET,
    quote="Interval between eruptions[:] If eruption lasts less than 2.5 minutes[,] 65 minute interval[.] If eruption "
    "lasts more than 2.5 minutes[,] 92 minute interval",
)
_HEIGHT = Source(
    cite=f"{_LEAFLET}, vital statistics as of 2004",
    url=_URL_LEAFLET,
    quote="Height of eruption 106–184 feet (32–56 m)[,] Average = 130 feet (40 m)",
)
_CURVE = Source(
    cite=f"{_OHARA}, “Nucleate Boiling”",
    url=_URL_OHARA,
    quote="In the present case, nucleate boiling would occur if a parcel of water at 11 m depth (boiling point of 105 °C) "
    "rose to a depth of ~7.5 m in the conduit (boiling point of 95 °C).",
)
_LEVEL = Source(
    cite=f"{_OHARA}, “Conduit Geometry”",
    url=_URL_OHARA,
    quote="A constriction exists at ~7 m, above which the water level does not rise, except during preplay and the main "
    "eruption itself",
)
_SHAFT = Source(
    cite=f"{_OHARA}, “Conduit Geometry” and “Water Temperatures and Recharge Rate”",
    url=_URL_OHARA,
    quote="For simplicity, we assume here that the conduit is cylindrical with a cross sectional area of 1.5 m² for a total "
    "volume of ~23 m³ … the temperature of the recharge water is assumed to be 80 °C. A constant recharge rate of 5 "
    "liters per second is also assumed",
)
_TWO_MODES = Source(
    cite=f"{_OHARA}, “Eruption Cycle”",
    url=_URL_OHARA,
    quote="The eruption interval shows a major mode at ~92 minutes and a subsidiary mode at ~60–65 minutes",
)
_STEAM = Source(
    cite=f"{_HURWITZ}, §5.2",
    url=_URL_HURWITZ,
    quote="Isentropic decompression from 130 and 118 °C to 93 °C results in steam mass fractions of 6.5 and 4.5%, "
    "respectively.",
)
_FLASH = Source(
    cite="Wikipedia, “Flash evaporation”, §Flash evaporation of a single-component liquid",
    url="https://en.wikipedia.org/wiki/Flash_evaporation",
    quote="If the enthalpy data required for the above equation is unavailable, then the following equation may be used. "
    "X = c_p (T_u − T_d) / H_v … X = weight fraction vaporized",
)
_JET = Source(
    cite=f"{_HURWITZ}, §5.3",
    url=_URL_HURWITZ,
    quote="for a ballistic trajectory without air resistance jet height h and velocity v are related through v² = 2gh",
)


def _setting(eruption: str = "long") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's shaft, after a long or a short eruption."""
    return {"depth_m": 15.0, "power_w": 470_000.0, "inflow_m3_s": 0.005, "eruption": eruption}


def _interval_min(eruption: str) -> float:
    interval_s = engine.figures(engine.Shaft(eruption=eruption)).interval_s
    assert interval_s is not None
    return interval_s / 60


def _speed_ms() -> float:
    speed = engine.figures(engine.Shaft()).speed_ms
    assert speed is not None
    return speed


CASES: tuple[Case, ...] = (
    Case(
        key="thin_air",
        unit="°C",
        expected=lambda: 93.0,
        measured=lambda: engine.boiling_c(0.0),
        # The leaflet's whole degree is 0.5 %, the day's weather a few tenths of a degree more.
        tolerance=0.01,
        sources=(_THIN_AIR,),
        setting=_setting(),
    ),
    Case(
        key="weight",
        unit="°C",
        expected=lambda: 105.0,
        # Eleven metres down the shaft are four under the water, which stands seven below the ground.
        measured=lambda: engine.boiling_c(11.0 - 7.0),
        # The source rounds its depths ("~7 m") and its degrees; a metre is 2.5 °C here.
        tolerance=0.02,
        sources=(_CURVE, _LEVEL),
        setting=_setting(),
    ),
    Case(
        key="long_wait",
        unit="min",
        expected=lambda: 92.0,
        measured=lambda: _interval_min("long"),
        # The power was set by this figure, to the nearest 10 kW.
        tolerance=0.01,
        sources=(_INTERVALS, _SHAFT),
        setting=_setting(),
    ),
    Case(
        key="short_wait",
        unit="min",
        expected=lambda: 65.0,
        measured=lambda: _interval_min("short"),
        # The rangers give their forecast to ten minutes; half of that is asked here.
        tolerance=0.08,
        sources=(_INTERVALS, _TWO_MODES),
        setting=_setting("short"),
    ),
    Case(
        key="steam",
        unit="%",
        expected=lambda: 4.5,
        measured=lambda: 100 * engine.steam_share(118.0),
        # The source takes off the work the steam does on its way out; c·ΔT/L leaves it in, 6 % more.
        tolerance=0.07,
        sources=(_STEAM, _FLASH),
        setting=_setting(),
    ),
    Case(
        key="jet",
        unit="m/s",
        # √(2 · 9.81 · 40) = 28.0 m/s, 101 km/h.
        expected=lambda: math.sqrt(2 * 9.81 * 40),
        measured=_speed_ms,
        # The jet's share of the steam's work is set by the 40 m to two digits.
        tolerance=0.01,
        sources=(_JET, _HEIGHT),
        setting=_setting(),
    ),
)
