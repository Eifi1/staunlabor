"""Scale in the kettle, stone in the cave (the page ``limescale``): how much
limestone a litre of water carries, and how much of it falls out again where the
water loses its carbon dioxide.

**The water** (:func:`saturated`). Water that has stood long enough between
limestone (calcite, CaCO₃) and air holding a pressure ``P`` of carbon dioxide.
Its chemistry is Plummer and Busenberg's (Geochimica et Cosmochimica Acta 46
(1982) 1011), who measured the solubility of calcite, aragonite and vaterite
some 350 times in all between 0 and 90 °C: ``[CO₂] = KH·P``; ``CO₂ + H₂O ⇌ H⁺ +
HCO₃⁻`` (``K1``); ``HCO₃⁻ ⇌ H⁺ + CO₃²⁻`` (``K2``); ``CaCO₃ ⇌ Ca²⁺ + CO₃²⁻``
(``KC``); the pairs ``CaHCO₃⁺`` and ``CaCO₃⁰``; water's own ions (``KW``). Each
constant is ``log₁₀K = a + b·T + c/T + d·log₁₀T + e/T²``. The paper's abstract prints ``K2`` and the values at 25 °C; the
other numbers are taken from the U.S. Geological Survey's file ``wateq4f.dat`` for
its program PHREEQC, and give the abstract's values. ``KW`` is that file's.

**Ions in each other's way** (:func:`_activity`): each counts for a little less
than it is, ``log₁₀γ = −A·z²·√I/(1 + B·å·√I) + b·I`` (Debye and Hückel), with the
ion strength ``I``, the ions' sizes ``å`` and ``b`` of the same file, and ``A`` and
``B`` worked out from water's permittivity (Malmberg and Maryott, J. Res. NBS 56
(1956) 1).

**One equation.** With ``P`` and the temperature given, the acidity gives all the
rest, and the acidity is where the charges come out even: ``2[Ca²⁺] + [CaHCO₃⁺] +
[H⁺] = [HCO₃⁻] + 2[CO₃²⁻] + [OH⁻]``, found by halving; ``γ`` and the ions are
worked out in turn until they agree. PHREEQC itself gives the same within 0.1 %
up to 50 °C and 0.7 % at 90 °C.

**The drop's way** (:func:`figures`). In the soil it takes up carbon dioxide and
in the rock below as much stone as :func:`saturated` allows. In the cave, or in
the kettle under ordinary air (:data:`OUTSIDE_PERCENT`), it can keep less; the
difference is what falls out **at most**, once the water has had time enough. The
stalagmite's tip grows by ``1.168·10⁹·α·(c − c_eq)`` cm a year (Dreybrodt and
Romanov, Acta Carsologica 37 (2008) 175, eqs. 3 and 5).

**What it leaves out.** Everything in the water but calcite: magnesium, gypsum,
nitrate, so that a tap's hardness is more than this. Water cut off from the
soil's air while it still dissolves stone, which then dissolves less. That a real
kettle is not given the time: part of the lime stays in the tea. The kitchen's
air, with more carbon dioxide than the air outside, and the steam over boiling
water, with less. Aragonite, the other form of the crystal.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ``log₁₀K = a + b·T + c/T + d·log₁₀T + e/T²``, T in K (Plummer and Busenberg 1982 as
#: ``wateq4f.dat`` has them; ``k1`` is that file's two steps less its one).
LOG_K: dict[str, tuple[float, float, float, float, float]] = {
    "kh": (108.3865, 0.01985076, -6919.53, -40.45154, 669365.0),
    "k1": (-356.3094, -0.06091964, 21834.37, 126.8339, -1684915.0),
    "k2": (-107.8871, -0.03252849, 5151.79, 38.92561, -563713.9),
    "kc": (-171.9065, -0.077993, 2839.319, 71.595, 0.0),
    "k_cahco3": (1209.12, 0.31294, -34765.05, -478.782, 0.0),
    "k_caco3": (-1228.732, -0.299444, 35512.75, 485.818, 0.0),
    "kw": (-283.971, -0.05069842, 13323.0, 102.24447, -1119669.0),
}
#: The ions: charge, size å in Å, and ``b`` (``wateq4f.dat``).
IONS: dict[str, tuple[int, float, float]] = {
    "h": (1, 9.0, 0.0),
    "oh": (1, 3.5, 0.0),
    "hco3": (1, 5.4, 0.0),
    "co3": (2, 5.4, 0.0),
    "ca": (2, 5.0, 0.165),
    "cahco3": (1, 6.0, 0.0),
}
#: Water's relative permittivity over °C (Malmberg and Maryott 1956).
PERMITTIVITY = (87.740, -0.40008, 9.398e-4, -1.410e-6)

#: Carbon dioxide in the air outside, % (some 420 parts in a million).
OUTSIDE_PERCENT = 0.042
#: Grams in a mole of CaCO₃, and milligrams a litre in a French degree of hardness.
MOLAR_G = 100.087
MG_L_PER_FH = 10.0
#: The Swiss classes' upper ends, °fH: very soft, soft, medium, fairly hard, hard; above, very hard.
CLASS_ENDS_FH = (7.0, 15.0, 25.0, 32.0, 42.0)
#: The stalagmite: ``α = (0.52 + 0.04·t + 0.004·t²)·10⁻⁵`` cm/s over °C, and cm a year for
#: a mol/(cm²·s) of calcite.
ALPHA = (0.52e-5, 0.04e-5, 0.004e-5)
CM_YEAR_PER_FLUX = 1.168e9
#: The kettle's year: so many litres.
LITRES_A_YEAR = 365.0

#: The engine's bounds: carbon dioxide in the soil's and the cave's air, %; the
#: ground's and the kettle's temperature, °C (the measurements end at 90).
AIR_PERCENT = (OUTSIDE_PERCENT, 10.0)
GROUND_C = (0.0, 25.0)
KETTLE_C = (25.0, 90.0)

_KELVIN = 273.15
_E = 1.602176634e-19
_K_B = 1.380649e-23
_AVOGADRO = 6.02214076e23
_EPS_0 = 8.8541878188e-12
#: The acidity is sought between these powers of ten, and halved so often; so many
#: turns of ``γ`` and the ions, each a tenth of the step before.
_MOST_ACID = 1e-3
_LEAST_ACID = 1e-12
_HALVINGS = 50
_TURNS = 14


@dataclass(frozen=True)
class Way:
    """The drop's way: the carbon dioxide in the soil's air, the ground's
    temperature (the cave's too), the cave's air, the kettle's temperature."""

    soil_percent: float = 2.0
    ground_c: float = 10.0
    cave_percent: float = 0.1
    kettle_c: float = 90.0

    def __post_init__(self) -> None:
        for percent in (self.soil_percent, self.cave_percent):
            _check(percent, AIR_PERCENT, "the air holds 0.042 to 10 % of carbon dioxide")
        _check(self.ground_c, GROUND_C, "the ground is 0 to 25 °C")
        _check(self.kettle_c, KETTLE_C, "the kettle is 25 to 90 °C")


@dataclass(frozen=True)
class Water:
    """Water in balance with limestone and air."""

    ph: float
    #: Everything dissolved from the stone, mol/L, and as milligrams of CaCO₃ in a litre.
    calcium_mol_l: float
    stone_mg_l: float


def _check(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def constants_at(celsius: float) -> dict[str, float]:
    """The seven equilibrium constants at a temperature."""
    t = celsius + _KELVIN
    return {name: 10 ** (a + b * t + c / t + d * math.log10(t) + e / t**2) for name, (a, b, c, d, e) in LOG_K.items()}


def screening(celsius: float) -> tuple[float, float]:
    """Debye and Hückel's ``A``, (L/mol)^½, and ``B``, (L/mol)^½ per Å."""
    p0, p1, p2, p3 = PERMITTIVITY
    energy = _EPS_0 * (p0 + p1 * celsius + p2 * celsius**2 + p3 * celsius**3) * _K_B * (celsius + _KELVIN)
    kappa = math.sqrt(2000 * _AVOGADRO * _E**2 / energy)
    return _E**2 * kappa / (8 * math.pi * energy * math.log(10)), kappa * 1e-10


def _activity(ion: str, strength: float, a: float, b: float) -> float:
    """``γ``: what of an ion counts, of one."""
    charge, size, linear = IONS[ion]
    root = math.sqrt(strength)
    return 10 ** (-a * charge**2 * root / (1 + b * size * root) + linear * strength)


def _ions(acidity: float, co2: float, k: dict[str, float], gamma: dict[str, float]) -> dict[str, float]:
    """Every ion, mol/L, at an acidity (an activity) and so much dissolved CO₂."""
    hco3 = k["k1"] * co2 / acidity
    co3 = k["k2"] * hco3 / acidity
    ca = k["kc"] / co3
    active = {
        "h": acidity,
        "oh": k["kw"] / acidity,
        "hco3": hco3,
        "co3": co3,
        "ca": ca,
        "cahco3": k["k_cahco3"] * ca * hco3,
    }
    return {ion: value / gamma[ion] for ion, value in active.items()}


def saturated(co2_percent: float, celsius: float) -> Water:
    """The water after long enough between limestone and air with so much carbon
    dioxide in it (at one atmosphere)."""
    _check(co2_percent, AIR_PERCENT, "the air holds 0.042 to 10 % of carbon dioxide")
    _check(celsius, (GROUND_C[0], KETTLE_C[1]), "the water is 0 to 90 °C")
    k = constants_at(celsius)
    a, b = screening(celsius)
    co2 = k["kh"] * co2_percent / 100
    strength = 0.0
    low = high = 0.0
    ions: dict[str, float] = {}
    for _ in range(_TURNS):
        gamma = {ion: _activity(ion, strength, a, b) for ion in IONS}
        low, high = _LEAST_ACID, _MOST_ACID
        for _ in range(_HALVINGS):
            middle = math.sqrt(low * high)
            i = _ions(middle, co2, k, gamma)
            # More acid, more calcium and less of every negative ion: it grows throughout.
            if 2 * i["ca"] + i["cahco3"] + i["h"] - i["hco3"] - 2 * i["co3"] - i["oh"] > 0:
                high = middle
            else:
                low = middle
        ions = _ions(math.sqrt(low * high), co2, k, gamma)
        strength = sum(IONS[ion][0] ** 2 * value for ion, value in ions.items()) / 2
    calcium = ions["ca"] + ions["cahco3"] + k["k_caco3"] * k["kc"]
    return Water(
        ph=-math.log10(math.sqrt(low * high)),
        calcium_mol_l=calcium,
        stone_mg_l=calcium * MOLAR_G * 1000,
    )


def growth_mm_year(supersaturation_mol_l: float, celsius: float) -> float:
    """How fast a stalagmite's tip grows under water that holds so much more
    calcium than the cave's air lets it keep."""
    a0, a1, a2 = ALPHA
    alpha = a0 + a1 * celsius + a2 * celsius**2
    return CM_YEAR_PER_FLUX * alpha * supersaturation_mol_l / 1000 * 10


def hardness_class(fh: float) -> int:
    """Which of the six Swiss classes: 0 very soft … 5 very hard."""
    return sum(fh > end for end in CLASS_ENDS_FH)


@dataclass(frozen=True)
class LimescaleFigures:
    """The page's numbers for a drop's way."""

    #: In the rock: the stone in a litre, its pH, its hardness and class.
    rock_mg_l: float
    rock_ph: float
    hardness_fh: float
    hardness_class: int
    #: What a litre can keep in the cave, what it leaves there, the tip's growth.
    cave_keeps_mg_l: float
    cave_leaves_mg_l: float
    growth_mm_year: float
    #: The same in the kettle, and what a litre a day leaves in a year.
    kettle_keeps_mg_l: float
    kettle_leaves_mg_l: float
    kettle_g_year: float


def figures(way: Way) -> LimescaleFigures:
    """The drop in the rock, in the cave and in the kettle."""
    rock = saturated(way.soil_percent, way.ground_c)
    cave = saturated(way.cave_percent, way.ground_c)
    kettle = saturated(OUTSIDE_PERCENT, way.kettle_c)
    # Where the cave's air holds more than the soil's the water would dissolve stone, not leave it.
    in_cave = max(0.0, rock.stone_mg_l - cave.stone_mg_l)
    in_kettle = max(0.0, rock.stone_mg_l - kettle.stone_mg_l)
    hardness = rock.stone_mg_l / MG_L_PER_FH
    return LimescaleFigures(
        rock_mg_l=rock.stone_mg_l,
        rock_ph=rock.ph,
        hardness_fh=hardness,
        hardness_class=hardness_class(hardness),
        cave_keeps_mg_l=cave.stone_mg_l,
        cave_leaves_mg_l=in_cave,
        growth_mm_year=growth_mm_year(in_cave / 1000 / MOLAR_G, way.ground_c),
        kettle_keeps_mg_l=kettle.stone_mg_l,
        kettle_leaves_mg_l=in_kettle,
        kettle_g_year=in_kettle * LITRES_A_YEAR / 1000,
    )
