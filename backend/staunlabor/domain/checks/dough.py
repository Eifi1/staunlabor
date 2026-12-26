"""Bread dough rises, checked: van Vliet's limit for a stretched wall, by the stiffening from which the thin spot no longer falls
further behind; the gas in the dough's water, by the table's other column; the share of gas in a dough four times its size; and
derived, the sugar behind the gas, the fresh wall's reckoned thickness from the bubbles' number, and the size at which the first wall tears, with the thin
spot followed in small steps.

Read on 2026-12-26: E. L. Sliwinski's thesis (Wageningen 2003); Timmermans et al., Foods 11, 1388 (2022); the English Wikipedia's
"Carbon dioxide (data page)" and "Ethanol fermentation".
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gluten_dough as engine

_THESIS = "E. L. Sliwinski, 'Large-deformation properties of wheat flour and gluten dough', PhD thesis, Wageningen University, 2003"
_THESIS_URL = "https://edepot.wur.nl/196313"

_LIMIT = Source(
    cite=f"{_THESIS}, chapter III, p. 59",
    url=_THESIS_URL,
    quote="Van Vliet et al. (1992) have shown that in biaxial extension of a dough film the ratio of the relative increase of the "
    "stress to the accompanying increase of the strain should be larger than 2.",
)
_FERMENTED = Source(
    cite=f"{_THESIS}, chapter I, p. 9",
    url=_THESIS_URL,
    quote="at the end of the fermentation process the total volume has increased four to five times and about 75 to 80% of the total "
    "volume will be occupied by gas cells (Bloksma, 1990a)",
)
_BUBBLES = Source(
    cite=f"{_THESIS}, chapter I, p. 9",
    url=_THESIS_URL,
    quote="After mixing 10% of the total volume of the dough is occupied by gas cells of which between 10^2 to 10^5 are present per "
    "mm^3. During fermentation the number of gas cells can not increase.",
)
_MEASURED = Source(
    cite=f"{_THESIS}, chapter IV, table 3, p. 104: biaxial extension, flour dough, Vivant",
    url=_THESIS_URL,
    quote="dlnσ_B/dε_B … ε̇ = 0.01 s⁻¹ … 1.6 … dlnσ_B/dlnε̇_B … ε = 0.75 … 0.24",
)
_SOLUBLE = Source(
    cite="Wikipedia, 'Carbon dioxide (data page)', section 'Solubility in water at various temperatures'",
    url="https://en.wikipedia.org/wiki/Carbon_dioxide_(data_page)",
    quote="30 °C … 0.655 … Second column of table indicates solubility at each given temperature in volume of CO2 as it would be "
    "measured at 101.3 kPa and 0 °C per volume of water.",
)
_GASSING = Source(
    cite="E. Timmermans et al., Foods 11 (2022) 1388, section 3.1.3",
    url="https://doi.org/10.3390/foods11101388",
    quote="In yeasted dough, a total of 157.7 ± 0.4 mL CO2 was produced after 3 h of fermentation at 30 °C.",
)
_FERMENTATION = Source(
    cite="Wikipedia, 'Ethanol fermentation'",
    url="https://en.wikipedia.org/wiki/Ethanol_fermentation",
    quote="C6H12O6 + 2 ADP + 2 Pi → 2 C2H5OH + 2 CO2 + 2 ATP",
)

#: The bubbles of the fresh dough: a thousandth of a cubic millimetre each, their radius in millimetres.
_RADIUS_MM = (0.001 * 3 / (4 * math.pi)) ** (1 / 3)
#: The fresh wall: 0.009 mm³ of dough a bubble, on half of its surface.
_WALL_UM = 1000 * 0.009 / (2 * math.pi * _RADIUS_MM**2)


def _setting(dough: engine.Dough, hours: float) -> dict[str, float | str]:
    return {
        "stiffening": dough.stiffening,
        "thinner_pct": dough.thinner_pct,
        "yeast_g": dough.yeast_g,
        "hours": hours,
    }


def _behind(stiffening: float, hours: float) -> float:
    """How many times the wall's strain the thin spot's is, from the two thicknesses the page shows."""
    dough = engine.Dough(stiffening, 1.0, 15.0)
    fresh, now = engine.state(dough, 0.0), engine.state(dough, hours)
    return math.log(fresh.thin_um / now.thin_um) / math.log(fresh.wall_um / now.wall_um)


def _safe_from() -> float:
    """The stiffening at which the thin spot is as far behind after an hour and a half as after half an hour, by halving."""
    low, high = 1.5, 2.4
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if _behind(middle, 1.5) > _behind(middle, 0.5) else (low, middle)
    return high


def _torn_rise() -> float:
    """Vivant's dough, its thin spot stretched in 4000 steps of Runge and Kutta down to 30 µm, the wall around it by equal pull."""
    q, left = (2 - 1.6) / 0.24, 0.99 ** (1 / 0.24)
    end = math.log(0.99 * _WALL_UM / 30) / 2
    step = end / 4000

    def pace(thin: float, wall: float) -> float:
        return left * math.exp(-q * (thin - wall))

    wall = 0.0
    for k in range(4000):
        thin = k * step
        a = pace(thin, wall)
        b = pace(thin + step / 2, wall + step / 2 * a)
        c = pace(thin + step / 2, wall + step / 2 * b)
        d = pace(thin + step, wall + step * c)
        wall += step / 6 * (a + 2 * b + 2 * c + d)
    return 0.9 + 0.1 * math.exp(3 * wall)


_VIVANT = engine.Dough(1.6, 1.0, 15.0)
_HEREWARD = engine.Dough(1.8, 1.0, 15.0)
_MUCH_YEAST = engine.Dough(1.6, 1.0, 20.0)
#: When Hereward's dough is four times its size: 3 · 0.7111 L in the bubbles and 0.2131 L in the water, at 1.1264 L an hour.
_FOURFOLD_H = 2.0831

CASES: tuple[Case, ...] = (
    Case(
        key="safe",
        unit="",
        expected=lambda: 2.0,
        measured=_safe_from,
        tolerance=1e-6,
        sources=(_LIMIT,),
        setting=_setting(engine.Dough(2.0, 1.0, 15.0), 1.5),
    ),
    Case(
        key="dissolved",
        unit="mL",
        # 300 mL · 0.655, warmed from 0 to 30 °C: 218.1.
        expected=lambda: 300 * 0.655 * 303.15 / 273.15,
        measured=lambda: 1000 * engine.state(_VIVANT, 1.0).dissolved_l,
        # The page takes the table's grams and counts the gas as an ideal one; the column of volumes is 2.3 % higher.
        tolerance=0.03,
        sources=(_SOLUBLE,),
        setting=_setting(_VIVANT, 1.0),
    ),
    Case(
        key="share",
        unit="%",
        # The middle of 75 to 80 %, and as far as its ends.
        expected=lambda: 77.5,
        measured=lambda: 100 * engine.state(_HEREWARD, _FOURFOLD_H).gas_share,
        tolerance=2.5 / 77.5,
        sources=(_FERMENTED,),
        setting=_setting(_HEREWARD, _FOURFOLD_H),
    ),
    Case(
        key="sugar",
        unit="g",
        # 157.7 mL · 20/0.7 = 4.506 L in 3 h, 24.88 L a mole, half as many moles of glucose at 180.16 g.
        expected=lambda: 0.1577 * 20 / 0.7 / (0.082057366 * 303.15) / 2 * 180.156,
        measured=lambda: engine.state(_MUCH_YEAST, 3.0).sugar_g,
        tolerance=1e-6,
        sources=(_GASSING, _FERMENTATION),
        derived=True,
        setting=_setting(_MUCH_YEAST, 3.0),
    ),
    Case(
        key="wall",
        unit="µm",
        expected=lambda: _WALL_UM,
        measured=lambda: engine.state(_VIVANT, 0.0).wall_um,
        tolerance=1e-9,
        sources=(_BUBBLES,),
        derived=True,
        setting=_setting(_VIVANT, 0.0),
    ),
    Case(
        key="tear",
        unit="",
        expected=_torn_rise,
        measured=lambda: engine.limit(_VIVANT).rise,
        tolerance=1e-6,
        sources=(_MEASURED, _LIMIT),
        derived=True,
        setting=_setting(_VIVANT, 1.85),
    ),
)
