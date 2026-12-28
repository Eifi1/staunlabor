"""The lid on the pot, checked: how long 2.79 litres take from 20 to 90 °C without and with a lid, what a pot 28 cm across then needs, and how
much water it loses, against O. E. Opadokun's measurements; and, derived, the evaporation at 90 °C once more from tabulated values.

The sources were read on 2026-12-28. The thesis gives the hob's electric power; into the pot goes the 83 % that she assumes of her hob. That hob has few
levels: the power "needed" with a lid is its lowest, so the pot may have lost less. Whether the water lost while warming up counts in her
simmering tests she does not say; the check takes it in, and without it the model is 21 % below her value.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stovetop_efficiency as engine

_THESIS_CITE = "O. E. Opadokun, “The impact of pot lids on household energy use”, thesis, Iowa State University, 2019"
_THESIS_URL = "https://dr.lib.iastate.edu/server/api/core/bitstreams/dcab4bd8-490e-4497-9d0f-3c04b2572f38/content"

_HEATING = Source(
    cite=f"{_THESIS_CITE}, table 3.1",
    url=_THESIS_URL,
    quote="Time required to heat different volumes of water from 20°C to 90°C … Low (966 ± 16 W) … Off … 75 1189 ± 22.35 … On … 75 1050 ± 30.98",
)
_HOB = Source(
    cite=f"{_THESIS_CITE}, section 3.4",
    url=_THESIS_URL,
    quote="Induction Cooktop™ used is rated at 83% efficiency (Secura Inc., 2010), and this efficiency was assumed for all experimental runs.",
)
_SIMMER = Source(
    cite=f"{_THESIS_CITE}, section 4.4",
    url=_THESIS_URL,
    quote="water temperature could be maintained with a maximum of 1°C temperature increase at power level 3 (865 W) when the lid was off and "
    "at the lowest power level (217 W) when the lid was on. Thus, it took 4 times more power to simmer without a pot lid.",
)
_LOSS = Source(
    cite=f"{_THESIS_CITE}, table 4.1",
    url=_THESIS_URL,
    quote="Mass loss with and without pot lid in simmering experiments at different water levels in a large pot … Lid Off … 50 896.8 ± 46",
)
_SHERWOOD = Source(
    cite="S. M. Bower and J. R. Saylor, “A study of the Sherwood–Rayleigh relation for water undergoing natural convection-driven evaporation”, "
    "International Journal of Heat and Mass Transfer 52 (2009) 3055–3063, table 1 and eq. 26",
    url="https://doi.org/10.1016/j.ijheatmasstransfer.2009.01.034",
    quote="Sh = 0.230 Sc^1/3 Ra^0.321 … This result was obtained for a range of Ra spanning three decades.",
)
_TABLE = Source(
    cite="Table A–3, “Properties of saturated water” (Çengel and Cimbala, Fluid Mechanics, 3rd ed.), J. M. Cimbala's course pages, Penn "
    "State University",
    url="https://www.me.psu.edu/cimbala/me405/Links/Table_A_3_CC_Saturated_Water.pdf",
    quote="Temp. T, °C; Saturation Pressure Psat, kPa; Density, Vapor; Enthalpy of Vaporization hfg, kJ/kg … 20: 2.339, 0.0173, 2454 … "
    "90: 70.14, 0.4235, 2283",
)
_AIR = Source(
    cite="Table A–9, “Properties of air at 1 atm pressure” (Çengel and Cimbala, Fluid Mechanics, 3rd ed.), J. M. Cimbala's course pages, Penn "
    "State University",
    url="https://www.me.psu.edu/cimbala/me405/Links/Table_A_9_CC_Properties_of_Air.pdf",
    quote="60: … Kinematic Viscosity 1.896 × 10⁻⁵ m²/s … Prandtl Number 0.7202",
)

#: The thesis's pots: 20 cm across, 3.77 litres to the rim; 28 cm across, 15 litres.
_SMALL = {"hold_c": 90.0, "diameter_cm": 20.0, "height_cm": 12.0, "fill_pct": 74.0, "heat_w": 800.0, "minutes": 25.0}
_LARGE = {"hold_c": 90.0, "diameter_cm": 28.0, "height_cm": 24.4, "fill_pct": 50.0, "heat_w": 1250.0, "minutes": 83.0}
#: What of the hob's power reaches the pot.
_REACHES = 0.83


def _figures(values: dict[str, float]) -> engine.PotlidFigures:
    s = engine.Setup(**values)
    return engine.figures(s, engine.course(s, lid=False), engine.course(s, lid=True))


def _seconds(reach_s: float | None) -> float:
    return math.nan if reach_s is None else reach_s


def _vapour_by_hand() -> float:
    """The paper's formula with the tables' values at 90 °C, for a surface 20 cm across."""
    far = (101.325 - 1.1695) / (0.28705 * 293.15) + 0.00865
    near = (101.325 - 70.14) / (0.28705 * 363.15) + 0.4235
    rayleigh = 9.81 * (far - near) / ((far + near) / 2) * 0.2**3 * 0.7202 / 1.896e-5**2
    speed = 0.230 * 0.6 ** (1 / 3) * rayleigh**0.321 * (1.896e-5 / 0.6) / 0.2
    return 2.283e6 * math.pi * 0.1**2 * speed * (0.4235 - 0.00865)


CASES: tuple[Case, ...] = (
    Case(
        key="heat_open",
        unit="s",
        expected=lambda: 1189.0,
        measured=lambda: _seconds(_figures(_SMALL).open.reach_s),
        # Measured to ±22 s, and the hob's 83 % is assumed; the model takes 1228 s.
        tolerance=0.04,
        sources=(_HEATING, _HOB),
        setting=dict(_SMALL),
    ),
    Case(
        key="heat_lid",
        unit="s",
        expected=lambda: 1050.0,
        measured=lambda: _seconds(_figures(_SMALL).covered.reach_s),
        # Measured to ±31 s.
        tolerance=0.03,
        sources=(_HEATING, _HOB),
        setting=dict(_SMALL),
    ),
    Case(
        key="keep_open",
        unit="W",
        # 0.83 · 865 W = 718 W.
        expected=lambda: _REACHES * 865,
        measured=lambda: _figures(_LARGE).open.heat_w,
        # The hob has few levels, and its efficiency is assumed.
        tolerance=0.1,
        sources=(_SIMMER, _HOB),
        derived=True,
        setting=dict(_LARGE),
    ),
    Case(
        key="keep_lid",
        unit="W",
        # 0.83 · 217 W = 180 W.
        expected=lambda: _REACHES * 217,
        measured=lambda: _figures(_LARGE).covered.heat_w,
        # The hob's lowest level: it could not give less, and the water still warmed by up to 1 °C.
        tolerance=0.25,
        sources=(_SIMMER, _HOB),
        derived=True,
        setting=dict(_LARGE),
    ),
    Case(
        key="lost",
        unit="g",
        expected=lambda: 896.8,
        measured=lambda: _figures(_LARGE).open.lost_g,
        # Measured to ±46 g, 5 %; see above on the time that counts.
        tolerance=0.05,
        sources=(_LOSS,),
        setting=dict(_LARGE),
    ),
    Case(
        key="vapour",
        unit="W",
        # The tables instead of Antoine's formula and the gas law: 309 W.
        expected=_vapour_by_hand,
        measured=lambda: _figures({**_SMALL, "minutes": 60.0}).open_losses.vapour,
        # The table's vapour at 90 °C is 1 % denser than an ideal gas.
        tolerance=0.02,
        sources=(_SHERWOOD, _TABLE, _AIR),
        derived=True,
        setting={**_SMALL, "minutes": 60.0},
    ),
)
