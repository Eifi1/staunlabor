"""The mug that changes colour, checked: where the last colour goes against the mixture's melting point, the width of a coating's loop
in microcapsules, and an erasable pen's ink that stays away in a warm room, each against its source; and by hand (derived) the share
coloured on a warm day, drink and wall evening out, and the time until the colour starts to return.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thermochromic as engine

_PANAK = Source(
    cite="O. Panák et al., “The relation between colour and structural changes in thermochromic systems comprising crystal violet "
    "lactone, bisphenol A, and tetradecanol”, Dyes and Pigments 136 (2017), accepted manuscript, Table 4",
    url="https://dk.upce.cz/bitstream/10195/67794/1/2016_DP_Panak_et_al_preprint.pdf",
    quote="the temperature at which the decolouration ends TDE is closely related to the melting of the system (TS–L) … "
    "Sample TOH1 TDS TS–L TDE TEH1 TOC1 TCS TL–S TEC3 TCE … 100/7/1 28.8 22 37.7 38 39.0 34.5 36 33.4 18.6 20",
)
_BASNEC = Source(
    cite="K. Bašnec et al., “Relation between colour- and phase changes of a leuco dye-based thermochromic composite”, "
    "Scientific Reports 8 (2018) 5511",
    url="https://doi.org/10.1038/s41598-018-23789-2",
    quote="the composite is coloured just before the onset of the second crystallization, i.e. about 15 °C below crystallization "
    "in the bulk, and the corresponding colour hysteresis widens to 18 °C",
)
_PILOT = Source(
    cite="Pilot Pen Europe, FAQ, “How do FriXion products work?”",
    url="https://www.pilotpen.eu/faq/",
    quote="While rubbing, the ink heats up to over 60°C and becomes invisible. Conversely, the ink reappears at temperatures of "
    "under -10°C.",
)
_WATER = Source(
    cite="Wikipedia, “Specific heat capacity”, introduction",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about 4184 J⋅kg−1⋅K−1 at 20 °C",
)
_PORCELAIN = Source(
    cite="Engineering ToolBox, “Solids - Specific Heats”, row “Porcelain”",
    url="https://www.engineeringtoolbox.com/specific-heat-solids-d_154.html",
    quote="Porcelain 0.26 1.07",
)
_RICHMANN = Source(
    cite="Wikipedia (de), “Richmannsche Mischungsregel”, §Allgemeine Formulierung",
    url="https://de.wikipedia.org/wiki/Richmannsche_Mischungsregel#Allgemeine_Formulierung",
    quote="Die nach der Mischungstemperatur aufgelöste Formel ist dann: T_m = (m₁·c₁·T₁ + m₂·c₂·T₂)/(m₁·c₁ + m₂·c₂)",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Standard formulation",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling#Standard_formulation",
    quote="Solving the initial-value problem using separation of variables gives T(t) = T_env + (T(0) − T_env)e^{−rt}.",
)

_PAGE: dict[str, float | str] = {
    "coating": "mixture",
    "before": "cold",
    "drink_c": 90.0,
    "room_c": 20.0,
    "clock_s": 0.0,
}
_MUG = engine.Mug()
_DRINK, _WALL = 250.0 * 4.184, 300.0 * 1.07
_MIXED_C = (_DRINK * 90.0 + _WALL * 20.0) / (_DRINK + _WALL)

CASES: tuple[Case, ...] = (
    Case(
        key="melting",
        unit="°C",
        expected=lambda: 37.7,
        measured=lambda: engine.moment(_MUG, engine.figures(_MUG).clear_s or 0.0).wall_c,
        # Two measurements of one mixture, the colours' read to a degree.
        tolerance=0.02,
        sources=(_PANAK,),
        setting=_PAGE | {"clock_s": 9.0},
    ),
    Case(
        key="width",
        unit="°C",
        expected=lambda: 18.0,
        measured=lambda: engine.figures(engine.Mug(coating="capsules")).width_c,
        # The page's branches are straight between the four measured temperatures, the measured curves are bent.
        tolerance=0.25,
        sources=(_BASNEC,),
        setting=_PAGE | {"coating": "capsules"},
    ),
    Case(
        key="pen",
        unit="%",
        expected=lambda: 0.0,
        measured=lambda: 100 * engine.moment(engine.Mug(coating="pen"), engine.END_S).share,
        tolerance=1e-9,
        sources=(_PILOT,),
        setting=_PAGE | {"coating": "pen", "clock_s": engine.END_S},
    ),
    Case(
        key="warm_day",
        unit="%",
        expected=lambda: 100 * (38.0 - 30.0) / (38.0 - 22.0),
        measured=lambda: 100 * engine.moment(engine.Mug(room_c=30.0), 0.0).share,
        tolerance=1e-6,
        sources=(_PANAK,),
        derived=True,
        setting=_PAGE | {"room_c": 30.0},
    ),
    Case(
        key="evening",
        unit="°C",
        expected=lambda: _MIXED_C,
        measured=lambda: engine.figures(_MUG).extreme_c,
        # By hand nothing goes to the room while drink and wall even out.
        tolerance=0.05,
        sources=(_RICHMANN, _WATER, _PORCELAIN),
        derived=True,
        setting=_PAGE | {"clock_s": 96.0},
    ),
    Case(
        key="returning",
        unit="min",
        expected=lambda: (_DRINK + _WALL) / 0.5 * math.log((_MIXED_C - 20.0) / (36.0 - 20.0)) / 60,
        measured=lambda: (engine.figures(_MUG).back_s or 0.0) / 60,
        # By hand drink and wall are one body from the start; in the model the wall lags behind the drink.
        tolerance=0.02,
        sources=(_NEWTON, _PANAK, _WATER, _PORCELAIN),
        derived=True,
        setting=_PAGE | {"clock_s": 3340.0},
    ),
)
