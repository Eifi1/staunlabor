"""The heat hidden in steam, checked: the condensing against the cooling and a gram's heat down to a skin's warmth, both against what others
state; a jug of milk steamed on a machine, against a weighing; the ratio at 35 °C, the steam and the boiling water for a jug, derived.

Read on 2026-12-26: Wikipedia on the enthalpy of vaporization, latent heat and water's data, the Engineering ToolBox's table of foods, and
the coffee school Kaffeemacher's test of a steaming device. The weighing is held as widely as it asks: one jug, its temperatures not given
beside it.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import steam_heat as engine

_FIVE = Source(
    cite="Wikipedia, “Enthalpy of vaporization”, §Thermodynamic background",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_vaporization",
    quote="its enthalpy of vaporization, 40.65 kJ/mol, is more than five times the energy required to heat the same quantity of water "
    "from 0 °C to 100 °C",
)
_MOLAR = Source(
    cite="Wikipedia, “Table of specific heat capacities”, row “Water at 25 °C, liquid”: J/(g·K), then J/(mol·K)",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Water at 25 °C | liquid | 4.181 | 75.340",
)
_TABLE = Source(
    cite="Wikipedia, “Water (data page)”, water and steam at 0.1 MPa: °C, (g: steam), dm³/kg, then the enthalpy H in kJ/kg",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="35 | 1.0060 | 146.7 … 100 | g | 1696.1 | 2675",
)
_LATENT = Source(
    cite="Wikipedia, “Latent heat”",
    url="https://en.wikipedia.org/wiki/Latent_heat",
    quote="From this definition, the latent heat for a given mass of a substance is calculated by Q = mL",
)
_WATER = Source(
    cite="Wikipedia, “Properties of water”",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="Water has a very high specific heat capacity of 4184 J/(kg·K) at 20 °C […] as well as a high heat of vaporization (40.65 kJ/mol "
    "or 2257 kJ/kg at the normal boiling point)",
)
_MILK = Source(
    cite="Engineering ToolBox, “Food and Foodstuff - Specific Heat”, row “Milk, cow - whole pasteurized”",
    url="https://www.engineeringtoolbox.com/specific-heat-capacity-food-d_295.html",
    quote="Milk, cow - whole pasteurized | 0.9 | 3.77 | 0.9 | 0.47 | 1.97 | 0.47",
)
_WEIGHED = Source(
    cite="Kaffeemacher, “WPM MS-130T Test”, coffee knowledge",
    url="https://kaffeemacher.de/en/blogs/coffee-knowledge/wpm-ms-130t-test",
    quote="From 250 grams of milk we get 267 grams, so we've added 17 grams of water.",
)
_POWER = Source(
    cite="Kaffeemacher, “WPM MS-130T Test”, how the steam's power is measured",
    url="https://kaffeemacher.de/en/blogs/coffee-knowledge/wpm-ms-130t-test",
    quote="milk at refrigerator temperature, about 8 degrees, is brought to 60 degrees without air incorporation",
)

#: Written out again: the latent heat, J/g, and the heat capacities of water and milk, J/(g·K).
_LATENT_J_G, _WATER_J_G_K, _MILK_J_G_K = 2257.0, 4.184, 3.77


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "scene": setup.scene,
        "end_c": setup.end_c,
        "milk_g": setup.milk_g,
        "start_c": setup.start_c,
        "goal_c": setup.goal_c,
        "dry": setup.dry,
    }


_PAGE = engine.Setup()
_SKIN = engine.Setup(end_c=35.0)
_MACHINE = engine.Setup(scene="milk", milk_g=250.0, start_c=8.0)
_JUG = engine.Setup(scene="milk")


CASES: tuple[Case, ...] = (
    Case(
        key="five",
        unit="",
        # Per mole there, per gram here; their heat capacity is the one at 25 °C.
        expected=lambda: 40_650 / (75.34 * 100),
        measured=lambda: engine.figures(_PAGE).gram.latent_times,
        tolerance=0.002,
        sources=(_FIVE, _MOLAR),
        setting=_setting(_PAGE),
    ),
    Case(
        key="table",
        unit="J",
        expected=lambda: 2675 - 146.7,
        measured=lambda: engine.figures(_SKIN).gram.steam_j,
        # The table is for 0.1 MPa, a hair under one atmosphere, and its heat capacity varies.
        tolerance=0.001,
        sources=(_TABLE,),
        setting=_setting(_SKIN),
    ),
    Case(
        key="machine",
        unit="g",
        expected=lambda: 267 - 250,
        measured=lambda: engine.figures(_MACHINE).steam_g,
        # The model gives 20.2: one weighing, its temperatures taken from another passage of the test.
        tolerance=0.25,
        sources=(_WEIGHED, _POWER),
        setting=_setting(_MACHINE),
    ),
    Case(
        key="skin",
        unit="",
        expected=lambda: 1 + _LATENT_J_G / (_WATER_J_G_K * 65),
        measured=lambda: engine.figures(_SKIN).gram.times,
        tolerance=1e-6,
        sources=(_LATENT, _WATER),
        setting=_setting(_SKIN),
        derived=True,
    ),
    Case(
        key="jug",
        unit="g",
        expected=lambda: 200 * _MILK_J_G_K * 55 / (_LATENT_J_G + _WATER_J_G_K * 40),
        measured=lambda: engine.figures(_JUG).steam_g,
        tolerance=1e-6,
        sources=(_MILK, _WATER),
        setting=_setting(_JUG),
        derived=True,
    ),
    Case(
        key="pour",
        unit="g",
        expected=lambda: 200 * _MILK_J_G_K * 55 / (_WATER_J_G_K * 40),
        measured=lambda: engine.figures(_JUG).water_g,
        tolerance=1e-6,
        sources=(_MILK, _WATER),
        setting=_setting(_JUG),
        derived=True,
    ),
)
