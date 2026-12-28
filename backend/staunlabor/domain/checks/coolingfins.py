"""The fins on the chip, checked: the warmth of two of Culham and Muzychka's worked coolers, the pressure one takes and the air that their fan
drives through another, against their paper's tables and fit; and, derived, the fin's tip by adding up slices, and the plate without fins.

The sources were read on 2026-12-28. The paper's model is the page's own, so the first four cases check that it was carried over rightly, not that nature
agrees; for that there is Teertstra's measurement, which the page quotes. The paper does not give its values for the air; ours are a table's at
25 °C, its room, and that leaves some 1 to 4 %.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cooling_fins as engine

_PAPER_CITE = (
    "J. R. Culham and Y. S. Muzychka, “Optimization of Plate Fin Heat Sinks Using Entropy Generation Minimization”, IEEE Transactions on "
    "Components and Packaging Technologies 24 (2001) 159–165"
)
_PAPER_URL = "https://www.mhtlab.uwaterloo.ca/pdf_papers/mhtl01-2.pdf"

_SINK = Source(
    cite=f"{_PAPER_CITE}, section IV",
    url=_PAPER_URL,
    quote="a total heat dissipation of 30 W is uniformly applied over the base plate of the heat sink which has a uniform thickness of 2 mm. Other "
    "constraints that are fixed are the thermal conductivity of the heat sink at k = 200 W/mK and the ambient temperature of the surrounding air "
    "medium at To = 25°C or 298 K.",
)
_TABLE_1 = Source(
    cite=f"{_PAPER_CITE}, case (i) and table I (Vf = 2 m/s, t = 1 mm, H = 25 mm)",
    url=_PAPER_URL,
    quote="iter. N θb (°C) ΔP (mmH2O) Re … 1 10.00 36.20 0.46 1451.9",
)
_TABLE_4 = Source(
    cite=f"{_PAPER_CITE}, table IV",
    url=_PAPER_URL,
    quote="iter. N Vf (m/s) H (mm) θb (°C) ΔP (mmH2O) Re … 1 25.00 2.00 25.0 12.51 3.41 544.4",
)
_TABLE_6 = Source(
    cite=f"{_PAPER_CITE}, case (vi) and table VI",
    url=_PAPER_URL,
    quote="Assuming a fin height of 50 mm and various number of fins, system operating points can be determined … iter. N θb (°C) ΔP (mmH2O) "
    "Re … 1 15.00 17.96 0.31 451.8",
)
_FAN = Source(
    cite=f"{_PAPER_CITE}, equations 24 and 25",
    url=_PAPER_URL,
    quote="ΔP = 4.5 − 2.13Θ − 2.53Θ² + 2.9Θ³ − 1.06Θ⁴ + 0.133Θ⁵ … where Θ is the volumetric flow in l/s … Vf = 1.119 + 6.758 × 10⁻³ N − "
    "1.345 × 10⁻³ N² + 1.485 × 10⁻⁵ N³",
)
_CHANNEL = Source(
    cite="P. Teertstra, M. M. Yovanovich, J. R. Culham and T. Lemczyk, “Analytical Forced Convection Modeling of Plate Fin Heat Sinks”, 15th IEEE "
    "SEMI-THERM Symposium (1999) 34–41, equations 14 to 19",
    url="https://www.mhtlab.uwaterloo.ca/pdf_papers/mhtl99-4.pdf",
    quote="Assuming an adiabatic condition at the fin tip, the efficiency can be determined as follows: η = tanh(mH)/(mH) … m = √(hP/(kAc)) … "
    "P = 2t + 2L, Ac = tL",
)
_PLATE = Source(
    cite="P. Teertstra and others (1999), as above, below equation 11",
    url="https://www.mhtlab.uwaterloo.ca/pdf_papers/mhtl99-4.pdf",
    quote="At the limit of large Reb* this asymptote can be shown to approach the classical isothermal flat plate solution: NuL = 0.664 √ReL Pr^(1/3)",
)
_FIN = Source(
    cite="Wikipedia, “Fin (extended surface)”",
    url="https://en.wikipedia.org/wiki/Fin_(extended_surface)",
    quote="For the second case, the tip is assumed to be insulated, or in other words to have a heat flux of zero.",
)
_AIR = Source(
    cite="Table A–9, “Properties of air at 1 atm pressure” (Çengel and Cimbala, Fluid Mechanics, 3rd ed.), J. M. Cimbala's course pages, Penn "
    "State University",
    url="https://www.me.psu.edu/cimbala/me405/Links/Table_A_9_CC_Properties_of_Air.pdf",
    quote="25: Density 1.184 kg/m³ … Thermal Conductivity 0.02551 W/m·K … Kinematic Viscosity 1.562 × 10⁻⁵ m²/s … Prandtl Number 0.7296",
)

#: The paper's coolers, 30 W on 50 mm by 50 mm, fins 1 mm thick.
_TEN: dict[str, float | str] = {"fins": 10, "height_mm": 25.0, "thick_mm": 1.0, "power_w": 30.0, "wind": "steady"}
_TWENTYFIVE: dict[str, float | str] = {**_TEN, "fins": 25}
_FIFTEEN: dict[str, float | str] = {"fins": 15, "height_mm": 50.0, "thick_mm": 1.0, "power_w": 30.0, "wind": "fan"}
_TWENTY: dict[str, float | str] = {**_FIFTEEN, "fins": 20}
#: Millimetres of water into pascals.
_MM_WATER_PA = 9.80665
#: The slices the fin is cut into.
_SLICES = 2000


def _figures(values: dict[str, float | str]) -> engine.CoolingfinsFigures:
    return engine.figures(
        engine.Setup(
            fins=int(values["fins"]),
            height_mm=float(values["height_mm"]),
            thick_mm=float(values["thick_mm"]),
            power_w=float(values["power_w"]),
            wind=str(values["wind"]),
        )
    )


def _tip_by_slices() -> float:
    """The ten-fin cooler by hand: h from the paper's formula, then the fin from its tip down, slice by slice (Runge and Kutta's middle step),
    until its heat and its root's warmth are known; the root must then carry the 30 W."""
    gap = 0.04 / 9
    r = 2.0 * (1 + 0.001 / gap) * gap**2 / (1.562e-5 * 0.05)
    narrow, entering = r * 0.7296 / 2, 0.664 * r**0.5 * 0.7296 ** (1 / 3) * (1 + 3.65 / r**0.5) ** 0.5
    h = (narrow**-3 + entering**-3) ** (-1 / 3) * 0.02551 / gap
    m2 = h * 2 * 0.051 / (200 * 0.001 * 0.05)
    step, warmth, slope = 0.025 / _SLICES, 1.0, 0.0
    for _ in range(_SLICES):
        half_warmth, half_slope = warmth + slope * step / 2, slope + m2 * warmth * step / 2
        warmth, slope = warmth + half_slope * step, slope + m2 * half_warmth * step
    # The tip has the warmth 1 here; ten roots and the plate between them carry the heat.
    carries = 10 * 200 * 0.001 * 0.05 * slope + h * 0.04 * 0.05 * warmth
    return 25 + 30 / carries


def _bare_by_hand() -> float:
    """What a plate 50 mm by 50 mm gives off in a wind of 2 m/s, as warm as the roots of the ten fins."""
    warmth = _figures(_TEN).warmer_k - 30 * 0.002 / (200 * 0.05**2)
    h = 0.664 * math.sqrt(2 * 0.05 / 1.562e-5) * 0.7296 ** (1 / 3) * 0.02551 / 0.05
    return h * 0.05**2 * warmth


CASES: tuple[Case, ...] = (
    Case(
        key="ten_fins",
        unit="K",
        expected=lambda: 36.20,
        measured=lambda: _figures(_TEN).warmer_k,
        # 35.79: the paper does not give its air.
        tolerance=0.02,
        sources=(_TABLE_1, _SINK, _CHANNEL),
        setting=dict(_TEN),
    ),
    Case(
        key="pressure",
        unit="Pa",
        # 3.41 mm of water.
        expected=lambda: 3.41 * _MM_WATER_PA,
        measured=lambda: _figures(_TWENTYFIVE).drop_pa,
        # 32.7 against 33.4: the paper does not give its air.
        tolerance=0.03,
        sources=(_TABLE_4, _SINK),
        setting=dict(_TWENTYFIVE),
    ),
    Case(
        key="fan_flow",
        unit="L/s",
        # Their fitted speed before the comb, over 50 mm by 50 mm: 0.835 m/s · 2.5 L/s for each m/s.
        expected=lambda: 2.5 * (1.119 + 6.758e-3 * 20 - 1.345e-3 * 20**2 + 1.485e-5 * 20**3),
        measured=lambda: _figures(_TWENTY).flow_l_s,
        # 2.11 against 2.09: theirs is a curve fitted through their points.
        tolerance=0.02,
        sources=(_FAN, _TABLE_6),
        setting=dict(_TWENTY),
    ),
    Case(
        key="fan_warm",
        unit="K",
        expected=lambda: 17.96,
        measured=lambda: _figures(_FIFTEEN).warmer_k,
        # 17.75: their air, and their fitted curve for the fan.
        tolerance=0.02,
        sources=(_TABLE_6, _FAN),
        setting=dict(_FIFTEEN),
    ),
    Case(
        key="tip",
        unit="°C",
        expected=_tip_by_slices,
        measured=lambda: _figures(_TEN).tip_c,
        # Two thousand slices leave less than a millionth.
        tolerance=1e-6,
        sources=(_CHANNEL, _FIN, _AIR),
        derived=True,
        setting=dict(_TEN),
    ),
    Case(
        key="bare",
        unit="W",
        expected=_bare_by_hand,
        measured=lambda: _figures(_TEN).bare_w,
        # The same formula by hand: rounding only.
        tolerance=1e-9,
        sources=(_PLATE, _AIR),
        derived=True,
        setting=dict(_TEN),
    ),
)
