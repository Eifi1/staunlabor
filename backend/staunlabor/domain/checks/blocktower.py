"""The crane that stores power, checked: a tonne for a kilowatt-hour, the test tower's block, seven hundred tonnes down a shaft, a hot bath,
and, derived, how high a battery's cell would have to go and how many blocks a village's night takes.

What is measured is the engine's :func:`gravity_battery.figures`, which the browser port (``simulate/blocktower.ts``) is held to. The
tower's case compares with the company's own figure for a real block: 2.5 % less than ``m·g·h`` of its round 35 t and 42 m. The tolerance is
that difference and is not to be tightened.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravity_battery as engine

_WIKI = "https://en.wikipedia.org/wiki/Gravity_battery"
_TONNE = Source(
    cite="Wikipedia, “Gravity battery”, Mechanisms and parts",
    url=_WIKI,
    quote="For example, a weight with the mass of 1,000 kg (1 metric ton) must be elevated to the height of around 367 m (1,200 ft) to "
    "store the energy of 1 kilowatt-hour.",
)
_SHAFT = Source(
    cite="Wikipedia, “Gravity battery”, Technical background",
    url=_WIKI,
    quote="Using a weight the size of a bus made of scrap iron, at 700 tons, lowered into a 1000 m deep mine shaft, would provide 1900 kWh",
)
_CELL = Source(
    cite="Wikipedia, “Gravity battery”, Technical background, the note on a lithium-ion 18650 cell",
    url=_WIKI,
    quote="3,6 V and 2000 mAh, size 18 by 65 mm, weight under 50 g",
)
_ENERGY = Source(
    cite="Wikipedia, “Gravity battery”, Mechanisms and parts, on U = mgh",
    url=_WIKI,
    quote="where U is gravitational potential energy, m is the mass of the object, g is the acceleration due to gravity (9.8 m/s2 on "
    "earth), and h is the height of the object.",
)
_TOWER = Source(
    cite="Energy Vault, Investor Presentation, June 2022, slide 20, on the tests of December 2020 (in the pictures; archived copy)",
    url="https://web.archive.org/web/20230627065031/https://www.ebw.ch/customer/files/3703/Energy-Vault-June-2022-Investor-Presentation.pdf",
    quote="Weight: 35 metric tons mobile mass (standard brick as per EV1 design) … Jump: 42-meter lifting/lowering … A = 3.906 kWh, "
    "B = 4.124 kWh - measured directly at the MV Switch, C = 3.106 kWh - measured directly at the MV Switch",
)
_BATH = Source(
    cite="Öko-Test, “Was kostet es eigentlich, einmal zu baden?” (2023)",
    url="https://www.oekotest.de/freizeit-technik/Was-kostet-es-eigentlich-einmal-zu-baden_13692_1.html",
    quote="muss man rechnerisch 3,5 kWh Energie aufwenden, um 130 Liter von 15 auf 38 Grad aufzuheizen.",
)
_HOME = Source(
    cite="Swiss Federal Office of Energy / EnergieSchweiz, “Energieeffizienz im Haushalt”",
    url="https://pubdb.bfe.admin.ch/de/publication/download/7386",
    quote="Ein typischer Schweizer Zwei-Personen-Haushalt verbraucht jährlich rund 2190 kWh Strom.",
)

_PAGE = engine.Setup()
_ONE_TONNE = replace(_PAGE, block_t=1.0, lift_m=367.0)
_TEST = replace(_PAGE, lift_m=42.0)
_BUS = replace(_PAGE, blocks=1, block_t=700.0, lift_m=1000.0)
_NIGHT = replace(_PAGE, blocks=33)


def _bath_kwh() -> float:
    """One bath's heat, as the page's comparison has it: what a block gives back, over the baths it is said to be good for."""
    shown = engine.figures(_PAGE)
    return shown.back_kwh / shown.baths


def _blocks_by_hand() -> float:
    """100 households · 2190 kWh / 8760 h · 10 h over what one block gives back."""
    night = 100 * 2190 / 8760 * 10
    block = 35_000 * 9.80665 * 100 / 3.6e6 * 3.106 / 3.906
    return float(math.ceil(night / block))


CASES: tuple[Case, ...] = (
    Case(
        key="tonne",
        unit="kWh",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_ONE_TONNE).held_kwh,
        # "Around 367 m": 0.9997.
        tolerance=0.001,
        sources=(_TONNE,),
        setting=asdict(_ONE_TONNE),
    ),
    Case(
        key="tower",
        unit="kWh",
        expected=lambda: 3.906,
        measured=lambda: engine.figures(_TEST).held_kwh,
        # 4.004 for a round 35 t and 42 m.
        tolerance=0.026,
        sources=(_TOWER,),
        setting=asdict(_TEST),
    ),
    Case(
        key="shaft",
        unit="kWh",
        expected=lambda: 1900.0,
        measured=lambda: engine.figures(_BUS).held_kwh,
        # The source rounds: 1907.
        tolerance=0.004,
        sources=(_SHAFT,),
        setting=asdict(_BUS),
    ),
    Case(
        key="bath",
        unit="kWh",
        expected=lambda: 3.5,
        measured=_bath_kwh,
        # The source rounds: 3.475.
        tolerance=0.008,
        sources=(_BATH,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="cell",
        unit="km",
        expected=lambda: 3.6 * 2.0 * 3600 / 0.05 / 9.80665 / 1000,
        measured=lambda: engine.figures(_PAGE).cell_km,
        tolerance=1e-6,
        sources=(_CELL, _ENERGY),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="night",
        unit="",
        expected=_blocks_by_hand,
        measured=lambda: float(engine.figures(_NIGHT).needed),
        tolerance=1e-6,
        sources=(_HOME, _TOWER, _ENERGY),
        derived=True,
        setting=asdict(_NIGHT),
    ),
)
