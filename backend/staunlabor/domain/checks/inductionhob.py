"""The hob that stays cold, checked: how deep the current goes in aluminium and what a
square of magnetic stainless steel resists, against the table in Wikipedia's "Induction
cooking" (after Moreland 1973); a pan bottom of household foil, against the resistivity
over the thickness, as the same article gives it for a sheet thinner than the skin; the
heat in the coil at 30 A, against the winding's resistance after Acero et al. (2020);
the resistance a steel pan adds to the coil, against their integral worked out a second
time; and a litre of water at 1800 W, against its heat capacity (derived).

The table gives its skin depths in thousandths of an inch and its resistances to two
digits, so those two cases hold to the table's rounding. Its resistivity of copper is
misprinted (0.00173 for 0.0173): its own skin depth of 0.017 inch follows from the
latter. Moreland's paper itself is sold and was not read; the patent US 3,966,426, whose
table 2 it comes from, was read as text, which leaves the table out.

There is no time loop: the page asks the port (``simulate/inductionhob.ts``), held to
this engine by ``engine-cases.json``; what is measured here is the engine's
:func:`figures`. The expected values are the sources' formulas by another hand: the
integral by the midpoint rule at other places, with Bessel's function over a whole turn.
"""

from __future__ import annotations

import cmath
import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import induction_cooker as engine

_URL = "https://en.wikipedia.org/wiki/Induction_cooking"
_CITE_ACERO = (
    "J. Acero, I. Lope, C. Carretero, J. M. Burdío, “Adapting of Non-Metallic Cookware for Induction Heating Technology "
    "via Thin-Layer Non-Magnetic Conductive Coatings”, IEEE Access 8 (2020), "
)
_URL_ACERO = "https://doi.org/10.1109/ACCESS.2020.2965209"

_TABLE = Source(
    cite="Wikipedia, “Induction cooking”, §Cookware, table “Skin depth at 24 kHz”, after W. C. Moreland (1973)",
    url=_URL,
    quote="Material, Resistivity (10⁻⁶ Ω·m), Relative permeability, Skin depth (in), Surface resistance 10⁻³ Ω/sq (thick "
    "material): … Stainless steel 432, 0.622, 200, 0.007, 3.5 … Aluminum, 0.0285, 1, 0.022, 0.051",
)
_SKIN = Source(
    cite="Wikipedia, “Skin effect”, §Formula",
    url="https://en.wikipedia.org/wiki/Skin_effect",
    quote="The general formula for skin depth when there is no dielectric or magnetic loss is: δ = √(2ρ/(ωμ))",
)
_SHEET = Source(
    cite="Wikipedia, “Induction cooking”, §Cookware",
    url=_URL,
    quote="The surface resistance in a thick metal conductor is proportional to the resistivity divided by the skin depth. "
    "Where the thickness is less than the skin depth, the actual thickness can be used to calculate surface resistance.",
)
_FOIL = Source(
    cite="Wikipedia, “Aluminium foil”, §Properties",
    url="https://en.wikipedia.org/wiki/Aluminium_foil",
    quote="Standard household foil is typically 0.016 mm (0.63 mils) thick",
)
_COIL = Source(
    cite=_CITE_ACERO + "§III",
    url=_URL_ACERO,
    quote="According to Fig. 3, the parameters of this system are r_int = 25 mm, r_ext = 75 mm … distance between the "
    "winding and the load d_l = 5 mm … it consists of n = 25 turns. Windings are made of a litz wire of n_s = 30 strands "
    "of diameter φ_s = 0.2 mm.",
)
_WINDING = Source(
    cite=_CITE_ACERO + "§III, equation 8",
    url=_URL_ACERO,
    quote="R_dc_skin = n·MLT/(n_s·σ_w·π·r_s²)·Φ_skin(r_s/δ) … where σ_w is electrical conductivity of the wire … MLT is the "
    "mean length of turn of the coil … Φ_skin ≈ 1, i.e. R_dc_skin equals to the dc resistance of the windings",
)
_JOULE = Source(
    cite="M. Sweeney, J. Dols, B. Fortenbery, F. Sharp, “Induction Cooking Technology Design and Assessment”, ACEEE Summer "
    "Study on Energy Efficiency in Buildings (2014), p. 9-370",
    url="https://www.aceee.org/files/proceedings/2014/data/papers/9-702.pdf",
    quote="Current flows in the cooking vessel due to the low resistance of the metal, with power dissipation given by I2R.",
)
_INTEGRAL = Source(
    cite=_CITE_ACERO + "§II.B, equations 2 to 5",
    url=_URL_ACERO,
    quote="Z_ind = jωμ₀π ∫₀^∞ [1 + φ_eq e^(−2βz₁)] [aJ₁(aβ)]² dβ … φ_eq(β) = (1 − e^(−2η_l t_l))/(1 − φ_l² e^(−2η_l t_l))·φ_l … "
    "φ_l(β) = (βμ_rl − η_l)/(βμ_rl + η_l) and η_l(β) = √(β² + jωμ_l σ_l). The preceding results can be extended to the case "
    "of multi-turn coils by replacing in (2) the term aJ₁(aβ) by Σ aᵢJ₁(aᵢβ), where aᵢ is the radius of the ith turn",
)
_WATER = Source(
    cite="Wikipedia, “Specific heat capacity”",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about "
    "4184 J⋅kg⁻¹⋅K⁻¹ at 20 °C",
)

#: The sources' numbers, written out again by hand.
_INCH_MM = 25.4
_ALUMINIUM = 0.0285e-6
_STEEL = 0.23e-6
_STEEL_MU_R = 200.0
_FOIL_MM = 0.016
_WIRE_S_M = 5.8e7
_MU_0 = 1.25663706143592e-6
_RINGS = tuple(0.025 + 0.05 * i / 24 for i in range(25))


def _j1(x: float) -> float:
    """Bessel's integral over a whole turn, by the trapezoidal rule."""
    n = 2 * int(x) + 50
    return math.fsum(math.cos(t - x * math.sin(t)) for t in (2 * math.pi * k / n for k in range(n))) / n


@lru_cache(maxsize=1)
def _steel_pan_ohm() -> float:
    """Equations 2 to 5 for 3 mm of steel 5 mm above the coil at 24 kHz: the real part, by
    the midpoint rule in ``v``, ``β = 2500·v³``, whose steps crowd towards naught."""
    omega = 2 * math.pi * 24_000
    total = 0.0
    for k in range(250):
        v = (k + 0.5) / 250
        beta = 2500 * v**3
        eta = cmath.sqrt(complex(beta**2, omega * _MU_0 * _STEEL_MU_R / _STEEL))
        phi = (beta * _STEEL_MU_R - eta) / (beta * _STEEL_MU_R + eta)
        gone = cmath.exp(-2 * eta * 0.003)
        rings = math.fsum(a * _j1(a * beta) for a in _RINGS)
        total += (1j * phi * (1 - gone) / (1 - phi**2 * gone)).real * math.exp(-0.01 * beta) * rings**2 * 30 * v**2
    return omega * _MU_0 * math.pi * total


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its steel pan at 1800 W, and what the case changes."""
    out: dict[str, float | str] = {
        "metal": "steel",
        "thickness_mm": 3.0,
        "gap_mm": 5.0,
        "khz": 24.0,
        "asked_w": 1800.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="skin",
        unit="mm",
        # 0.022 inch, 0.559 mm; the formula gives 0.548.
        expected=lambda: 0.022 * _INCH_MM,
        measured=lambda: engine.figures(engine.Setup(metal="aluminium")).skin_mm,
        # The table's last digit: half a thousandth of an inch in 22.
        tolerance=0.5 / 22,
        sources=(_TABLE, _SKIN),
        setting=_setting(metal="aluminium"),
    ),
    Case(
        key="square",
        unit="mΩ",
        # 3.5 mΩ in the table; 3.43 from its resistivity and permeability.
        expected=lambda: 3.5,
        measured=lambda: engine.figures(engine.Setup(metal="magnetic")).sheet_mohm,
        # The table divides by a skin rounded to 0.007 inch, and gives two digits.
        tolerance=0.03,
        sources=(_TABLE, _SHEET),
        setting=_setting(metal="magnetic"),
    ),
    Case(
        key="foil",
        unit="mΩ",
        # 0.0285 µΩ·m over 0.016 mm: 1.781 mΩ, thirty-four times the thick pan's 0.052.
        expected=lambda: _ALUMINIUM / (_FOIL_MM / 1000) * 1000,
        measured=lambda: engine.figures(engine.Setup(metal="aluminium", thickness_mm=_FOIL_MM)).sheet_mohm,
        # A thirty-fourth of the skin: the current fills the foil to a few parts in ten million.
        tolerance=1e-6,
        sources=(_SHEET, _TABLE, _FOIL),
        setting=_setting(metal="aluminium", thickness_mm=_FOIL_MM),
    ),
    Case(
        key="coil",
        unit="W",
        # 25 turns of 0.314 m, 30 strands of 0.1 mm radius: 0.1437 Ω, and 30 A squared of it: 129.3 W.
        expected=lambda: 30**2 * 25 * 2 * math.pi * 0.05 / (30 * _WIRE_S_M * math.pi * 0.0001**2),
        measured=lambda: engine.figures(engine.Setup(metal="aluminium")).coil_w,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_WINDING, _COIL, _JOULE),
        setting=_setting(metal="aluminium"),
    ),
    Case(
        key="pan",
        unit="Ω",
        # The integral by the midpoint rule: 2.277 Ω.
        expected=_steel_pan_ohm,
        measured=lambda: engine.figures(engine.Setup()).pan_ohm,
        # Two quadratures of one smooth curve.
        tolerance=1e-6,
        sources=(_INTEGRAL, _COIL),
        setting=_setting(),
    ),
    Case(
        key="boil",
        unit="s",
        # 4184 J a degree, 80 degrees, 1800 J a second: 186 s.
        expected=lambda: 4184.0 * 80 / 1800,
        measured=lambda: engine.figures(engine.Setup()).boil_s,
        # The page's current is set so that the pan gets 1800 W to the last bits.
        tolerance=1e-9,
        sources=(_WATER,),
        derived=True,
        setting=_setting(),
    ),
)
