"""The jacket does not warm, checked: the person's loss and the ice without a jacket by the sources' formulas; the ice in the
jacket as a spherical shell (derived: the air outside is added); the coldest comfortable air against a published model of the
human heat balance (derived); a measured square of down (derived); and the wet jacket (derived).

Read on 2026-12-26: Wikipedia's "Clothing insulation", "R-value (insulation)", "Enthalpy of fusion", "Thermal conduction",
"Metabolic equivalent of task" (wikitext); Fuller's thesis (Leeds, open); Kingma and others 2014 (Europe PMC). Gibson 1990 and
Farnworth and Osczevski 1985 stand as the thesis reports them; the reports themselves were not read.

The expected values are the sources' formulas worked by hand, never the engine's code; the page's numbers are written out
again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import down_insulation as engine

_LAYER = Source(
    cite="Wikipedia, “Clothing insulation”, §Clothing Insulation for Outdoors: ΔT = q·R, R = width/k",
    url="https://en.wikipedia.org/wiki/Clothing_insulation",
    quote="If the ambient temperature is greater than (skin temperature - ΔT), then we'll be warm.",
)
_FILM = Source(
    cite="Wikipedia, “R-value (insulation)”, §Non-reflective surface R-values for air films: vertical, horizontal, 0.12 K⋅m²/W",
    url="https://en.wikipedia.org/wiki/R-value_(insulation)",
    quote="the insulating effect of the surface air film is added to the thermal resistance of the other materials",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is absorbed with no "
    "temperature change",
)
_SHELL = Source(
    cite="Wikipedia, “Thermal conduction”, §Spherical: Q̇ = 4kπ(T₁ − T₂)/(1/r₁ − 1/r₂)",
    url="https://en.wikipedia.org/wiki/Thermal_conduction#Spherical",
    quote="The conduction through a spherical shell with internal radius, r₁, and external radius, r₂, can be calculated in "
    "a similar manner as for a cylindrical shell.",
)
_ZONE = Source(
    cite="B. R. M. Kingma, A. J. H. Frijns, L. Schellen, W. D. van Marken Lichtenbelt, “Beyond the classic thermoneutral zone”, "
    "Temperature 1, 142 (2014), “TCZ: clothed”; clothing 1 clo, 118 W at most, 1.86 m²",
    url="https://doi.org/10.4161/temp.29702",
    quote="the comfortable mean skin temperature range 31.5 °C ≤ Ts ≤ 35.5 °C narrows the ambient temperature range from "
    "TNZ clothed: 14.5 °C ≤ Ta ≤ 24.5°C to TCZ clothed: 17.5 °C ≤ Ta ≤ 24.0 °C",
)
_THESIS_URL = "https://etheses.whiterose.ac.uk/id/eprint/9268/"
_WET = Source(
    cite="M. E. Fuller, “The structure and properties of down feathers and their use in the outdoor industry”, thesis, "
    "University of Leeds (2015), §1.3.4.1, after Gibson (1990): wet down 0.055 W m⁻¹ K⁻¹",
    url=_THESIS_URL,
    quote="This was an increase in thermal conductivity of 16.8 %",
)
_FLAT = Source(
    cite="M. E. Fuller, thesis, University of Leeds (2015), §1.3.4.1, after Farnworth and Osczevski (1985)",
    url=_THESIS_URL,
    quote="the down lost 80 % of its thickness; the synthetics retained 80 % of their thickness",
)
_SQUARE = Source(
    cite="M. E. Fuller, thesis, University of Leeds (2015), §7.2.1 and table 7-8: 9.3 g of goose down, 195 % of the benchmark, "
    "0.46 °C m² W⁻¹; empty, 0.08",
    url=_THESIS_URL,
    quote="They were 31 cm long and 31 cm wide and made using a box-wall construction with a strip height of 2 cm",
)

#: Written out again: wet down, W/(m·K), and dry; the air outside, m²·K/W; the skin, m² and °C; the ice, kg, and its radius, m.
_K_WET = 0.055
_K_DRY = 0.055 / 1.168
_AIR = 0.12
_SKIN_M2, _SKIN_C = 1.8, 31.5
_ICE_KG, _ICE_M = 0.5, (3 * 0.5 / (4 * math.pi * 916.7)) ** (1 / 3)


def _melt_h(watts: float) -> float:
    return _ICE_KG * 333_550 / watts / 3600


def _wrapped_w() -> float:
    """Into ice of 0 °C from a room of 20 °C through 3 cm of dry down and the air outside, one resistance after the other."""
    outer = _ICE_M + 0.03
    down = (1 / _ICE_M - 1 / outer) / (4 * math.pi * _K_DRY)
    return 20 / (down + _AIR / (4 * math.pi * outer**2))


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"air_c": setup.air_c, "thickness_cm": setup.thickness_cm, "filling": setup.filling}


_ROOM = engine.Setup()
_FROST = engine.Setup(air_c=-10.0)
_BARE = engine.Setup(thickness_cm=0.0)
#: One clo of down: 0.155·0.0471 m.
_SUIT = engine.Setup(air_c=17.5, thickness_cm=0.73)
_TWO = engine.Setup(thickness_cm=2.0)
_SOAKED = engine.Setup(filling="wet")


CASES: tuple[Case, ...] = (
    Case(
        key="loss",
        unit="W",
        # 41.5 K over 0.637 + 0.12 m²·K/W, on 1.8 m²: 98.7 W.
        expected=lambda: _SKIN_M2 * (_SKIN_C + 10) / (0.03 / _K_DRY + _AIR),
        measured=lambda: engine.figures(_FROST).loss_w,
        tolerance=1e-9,
        sources=(_LAYER, _FILM),
        setting=_setting(_FROST),
    ),
    Case(
        key="bare",
        unit="h",
        # 5.38 W into 166.8 kJ of melting.
        expected=lambda: _melt_h(4 * math.pi * _ICE_M**2 * 20 / _AIR),
        measured=lambda: engine.figures(_BARE).melt_h or 0.0,
        tolerance=1e-9,
        sources=(_FUSION, _FILM),
        setting=_setting(_BARE),
    ),
    Case(
        key="wrapped",
        unit="h",
        expected=lambda: _melt_h(_wrapped_w()),
        measured=lambda: engine.figures(_ROOM).melt_h or 0.0,
        tolerance=1e-9,
        sources=(_SHELL, _FILM, _FUSION),
        derived=True,
        setting=_setting(_ROOM),
    ),
    Case(
        key="comfort",
        unit="°C",
        expected=lambda: 17.5,
        measured=lambda: engine.figures(_SUIT).holds_c,
        # Their person makes 9 % more heat and loses some by evaporation from the skin, which the page leaves out: 0.7 K.
        tolerance=0.05,
        sources=(_ZONE,),
        derived=True,
        setting=_setting(_SUIT),
    ),
    Case(
        key="square",
        unit="m²·K/W",
        # What the down adds to the empty cover.
        expected=lambda: 0.46 - 0.08,
        measured=lambda: engine.CLO_M2K_W * engine.figures(_TWO).clo,
        # The square bulges and its down was packed at will: from 110 to 315 % of the benchmark it is 0.25 to 0.49.
        tolerance=0.15,
        sources=(_SQUARE,),
        derived=True,
        setting=_setting(_TWO),
    ),
    Case(
        key="wet",
        unit="°C",
        # 6 mm of 0.055 W/(m·K): 0.109 m²·K/W; 53.5 W/m² have to go through that and the air.
        expected=lambda: _SKIN_C - 0.92 * 58.2 * (0.2 * 0.03 / _K_WET + _AIR),
        measured=lambda: engine.figures(_SOAKED).holds_c,
        tolerance=1e-9,
        sources=(_FLAT, _WET, _LAYER),
        derived=True,
        setting=_setting(_SOAKED),
    ),
)
