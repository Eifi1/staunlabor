"""Borrowed steam, checked: the carbon dioxide a teaspoon of powder gives; a mole of it at 25 °C; the share that comes off cold
with monocalcium phosphate; the steam's pressure at 85 °C; the bubbles of a teaspoon at that heat; and the cake that comes out too
early and falls.

The expected values are the sources' printed ones, or worked out from them here, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import baking_powder as engine

_POWDER_URL = "https://en.wikipedia.org/wiki/Baking_powder"
_VAPOUR_URL = "https://en.wikipedia.org/wiki/Vapor_pressure_of_water"

_REACTION = Source(
    cite="English Wikipedia, “Baking powder”, §Acid-base reactions",
    url=_POWDER_URL,
    quote="NaHCO3 + H+ → Na+ + CO2 + H2O",
)
_SHARE = Source(
    cite="English Wikipedia, “Sodium bicarbonate”, §Baking powder",
    url="https://en.wikipedia.org/wiki/Sodium_bicarbonate",
    quote="Baking powder, also sold for cooking, contains around 30% of bicarbonate, and various acidic ingredients that are "
    "activated by the addition of water",
)
_SPOON = Source(
    cite="MyFoodDiary, “Baking Powder (Sodium Aluminum Sulfate)”",
    url="https://www.myfooddiary.com/foods/23245/baking-powder-sodium-aluminum-sulfate",
    quote="1 tsp = 4.6g",
)
_MAKER = Source(
    cite="Clabber Girl, specification of its double acting baking powder, “Gas release”",
    url="https://www.webstaurantstore.com/documents/specsheets/clabber_girl_dabp_spec.pdf",
    quote="All carbon dioxide present is available for leavening and typically is more than 14.5% of the baking powder.",
)
_MOLAR = Source(
    cite="English Wikipedia, “Molar volume”, §Ideal gases",
    url="https://en.wikipedia.org/wiki/Molar_volume",
    quote="The molar volume of an ideal gas at 1 atmosphere of pressure is … 0.024465403697038... m3/mol at 25 °C.",
)
_THIRDS = Source(
    cite="English Wikipedia, “Baking powder”, §Double-acting baking powders",
    url=_POWDER_URL,
    quote="With this acid, about two-thirds of the available gas is released within about two minutes of mixing at room "
    "temperature. It then becomes dormant … A further release of gas requires the batter to be heated above 140 °F (60 °C).",
)
_VAPOUR = Source(
    cite="English Wikipedia, “Vapor pressure of water”, table (after Wagner and Pruß, 2002)",
    url=_VAPOUR_URL,
    quote="T, °C … P, kPa … 20 … 2.33932 … 85 … 57.8670",
)
_DALTON = Source(
    cite="English Wikipedia, “Dalton's law”",
    url="https://en.wikipedia.org/wiki/Dalton%27s_law",
    quote="in a mixture of non-reacting gases, the total pressure exerted is equal to the sum of the partial pressures of the "
    "individual gases",
)

#: The sources' numbers: a mole of soda and of carbon dioxide, g; a mole of gas at 25 °C and one atmosphere, mL; kPa.
_SODA_G, _CO2_G = 84.006, 44.009
_MOLE_ML = 24_465.403697038
_ATM_KPA = 101.325
_STEAM_KPA = {20: 2.33932, 85: 57.8670}
#: A teaspoon's gas, mol.
_SPOON_MOL = 4.6 * 0.30 / _SODA_G

#: Everything comes off cold, no air beaten in: what is in the bubbles is the powder's gas and steam alone.
_PLAIN = engine.Cake(kind="tartar", air_ml=0.0)


def _setting(kind: str, air_ml: float, peak_c: float, t_c: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a teaspoon of powder, nothing lost, the crumb setting at 85 °C."""
    return {
        "powder_g": 4.6,
        "kind": kind,
        "air_ml": air_ml,
        "escaped": 0.0,
        "set_c": 85.0,
        "peak_c": peak_c,
        "t_c": t_c,
    }


def _moist_ml(mol: float, t_c: int) -> float:
    """The mole of 25 °C, warmed to ``t_c`` (Charles) and left the pressure that the table's steam leaves it (Dalton)."""
    return mol * _MOLE_ML * (t_c + 273.15) / 298.15 * _ATM_KPA / (_ATM_KPA - _STEAM_KPA[t_c])


def _dry_mol_of_air(air_ml: float) -> float:
    """The air in ``air_ml`` of moist bubbles at 20 °C, mol."""
    return air_ml / _moist_ml(1.0, 20)


CASES: tuple[Case, ...] = (
    Case(
        key="spoonful",
        unit="mg",
        expected=lambda: _SPOON_MOL * _CO2_G * 1000,
        measured=lambda: engine.figures(_PLAIN, 20.0, 20.0).co2_mg,
        # The same molar masses, multiplied in another order.
        tolerance=1e-6,
        sources=(_REACTION, _SHARE, _SPOON, _MAKER),
        derived=True,
        setting=_setting("tartar", 0.0, 20.0, 20.0),
    ),
    Case(
        key="mole",
        unit="mL/mmol",
        expected=lambda: _MOLE_ML / 1000,
        measured=lambda: (lambda f: f.dry_ml / f.co2_mmol)(engine.figures(_PLAIN, 25.0, 25.0)),
        tolerance=1e-6,
        sources=(_MOLAR,),
        setting=_setting("tartar", 0.0, 25.0, 25.0),
    ),
    Case(
        key="thirds",
        unit="",
        expected=lambda: 2 / 3,
        measured=lambda: (
            engine.figures(engine.Cake(kind="mcp", air_ml=0.0), 20.0, 20.0).co2_mg
            / engine.figures(engine.Cake(kind="mcp", air_ml=0.0), 85.0, 85.0).co2_mg
        ),
        # "About two-thirds" is what the engine is given; checked is that the rest waits for the heat and then comes.
        tolerance=1e-6,
        sources=(_THIRDS,),
        setting=_setting("mcp", 0.0, 20.0, 20.0),
    ),
    Case(
        key="steam",
        unit="kPa",
        expected=lambda: _STEAM_KPA[85],
        measured=lambda: engine.figures(_PLAIN, 85.0, 85.0).steam_kpa,
        # The table is of 1995's formulation, the page's formula of 1992: 0.002 % apart.
        tolerance=1e-4,
        sources=(_VAPOUR,),
        setting=_setting("tartar", 0.0, 85.0, 85.0),
    ),
    Case(
        key="oven",
        unit="mL",
        expected=lambda: _moist_ml(_SPOON_MOL, 85),
        measured=lambda: engine.figures(_PLAIN, 85.0, 85.0).gas_ml,
        # The steam's 0.002 %, a little more in what it leaves to the gas.
        tolerance=1e-4,
        sources=(_MOLAR, _DALTON, _VAPOUR),
        derived=True,
        setting=_setting("tartar", 0.0, 85.0, 85.0),
    ),
    Case(
        key="early",
        unit="mL",
        expected=lambda: _moist_ml(_SPOON_MOL + _dry_mol_of_air(50.0), 20),
        measured=lambda: engine.figures(engine.Cake(kind="tartar"), 75.0, 20.0).gas_ml,
        # The steam at 20 °C is 0.005 % off the table's, and hardly any of the gas.
        tolerance=1e-5,
        sources=(_MOLAR, _DALTON, _VAPOUR),
        derived=True,
        setting=_setting("tartar", 50.0, 75.0, 20.0),
    ),
)
