"""A glass of water in a spoon of powder (the page ``diaper``): sodium polyacrylate, the powder in a nappy, swells to a gel
that stays in the glass turned over; salt lets part of the water go again.

The powder is a net of long chains. On every link of a chain sits a charge that cannot leave, and beside it a sodium ion that
can swim but must stay near, or the gel would no longer be neutral. So more is dissolved inside than outside, and water flows
in, as in osmosis (the page ``osmosis``), with the net itself in place of the skin. The net stretches and pulls back.

**The gels** (:data:`GELS`). Three single networks of L. Arens, D. Barther, J. Landsgesell, C. Holm and M. Wilhelm, *Soft
Matter* 15 (2019) 9949, with 0.3, 1 and 5 crosslinks to a hundred links. Their table 3 has what a gram takes up in deionised
water and in 10 g of table salt per litre. Those two weighings a gel fix its net (:func:`network`); what the gels do at other
strengths of salt is then the model's word, and the same paper's figure 6 has the measured course (:func:`course`).

**The push of the ions** (:func:`ion_kpa`). ``c`` moles of charge a litre of water in the gel, of which a quarter count, the
effective charge the paper found from how the salt shares itself out. Donnan's equilibrium, ``c_i·(c_i + f·c) = c_a²`` for the
salt inside and outside, and van 't Hoff's law give ``Π_ion = R·T·(√((f·c)² + 4·c_a²) − 2·c_a)``: in pure water ``R·T·f·c``,
in strong salt water next to nothing, for then the few ions of the net no longer count.

**The mixing** (:func:`mixing_kpa`). Flory and Huggins' term with the two numbers E. Fennell, J. Kamphus and J. M. Huyghe
(*Polymers* 12 (2020) 609, table 1) use for sodium polyacrylate in salt water; taken for pure water too. It is small here.

**The pull of the net** (:func:`net_kpa`). A rubber's ``G·J^(−1/3)`` for a net that swells ``J`` times its dry volume (Flory
and Rehner, their logarithmic term left out as small), times what a chain pulls harder near its full length: Cohen's formula
for the inverse of Langevin's function, ``(1 − x²/3)/(1 − x²)`` with ``x`` the stretch as a share of the fullest.

**The glass** (:func:`figures`). A finite one: the gel keeps salt out, so what stays outside grows saltier. If the gel would
still draw when all of the water is in it, nothing runs out.

**What it leaves out.** How fast it swells; calcium and magnesium, which bind the chains and weaken the gel far more than
sodium; the water that clings between the grains; how firm a gel must be to stay in the glass; anything pressing on it; the
grains' harder skin in a real nappy; that pure water always carries some ions; warmth (25 °C throughout).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import cache

#: J/(mol·K), K, and their product in kPa per mol/L.
GAS = 8.314462618
WARM_K = 298.15
RT_KPA = GAS * WARM_K
#: g/mol: a link of the chain with its sodium (sodium acrylate), and table salt.
LINK_G = 94.0
SALT_G = 58.44
#: The share of the charges that count, as Arens et al. found it.
SHARE = 0.25
#: g/cm³ of the dry powder. Water counts as 1 g/mL, salt water too.
POWDER = 1.22
#: L/mol of water, and Flory and Huggins' two numbers (Fennell et al., table 1, NaCl).
WATER_L = 0.018
CHI_0 = 0.45
CHI_1 = 0.21


@dataclass(frozen=True)
class Weighed:
    """What was measured on one gel: grams of water a gram takes up in deionised water and in salt water of
    :data:`WEIGHED_G_L`, and the paper's fit ``A·c^b`` to it at 0.017 to 0.6 mol/L."""

    pure: float
    salted: float
    fit_a: float
    fit_b: float


GELS = {
    "loose": Weighed(372.6, 50.8, 22.0, -0.43),
    "medium": Weighed(92.4, 25.7, 12.0, -0.39),
    "tight": Weighed(22.4, 11.8, 7.7, -0.24),
}
#: g of table salt per litre at the second weighing.
WEIGHED_G_L = 10.0

#: The bounds: powder, g, water, mL, salt, g/L.
POWDER_G = (0.2, 10.0)
WATER_ML = (100.0, 300.0)
SALT_G_L = (0.0, 36.0)
_HALVINGS = 80


@dataclass(frozen=True)
class Glass:
    #: How tightly the net is linked, a key of :data:`GELS`.
    gel: str = "loose"
    powder_g: float = 2.0
    water_ml: float = 200.0
    #: Table salt in the water, g/L.
    salt_g_l: float = 0.0

    def __post_init__(self) -> None:
        if self.gel not in GELS:
            raise ValueError("the net is loose, medium or tight")
        if not POWDER_G[0] <= self.powder_g <= POWDER_G[1]:
            raise ValueError("the powder weighs 0.2 to 10 g")
        if not WATER_ML[0] <= self.water_ml <= WATER_ML[1]:
            raise ValueError("the glass holds 100 to 300 mL")
        if not SALT_G_L[0] <= self.salt_g_l <= SALT_G_L[1]:
            raise ValueError("the water has 0 to 36 g of salt a litre")


@dataclass(frozen=True)
class GlassFigures:
    #: Water in the gel for each gram of powder, all of it, and what runs out of the glass turned over, mL.
    per_gram: float
    held_ml: float
    free_ml: float
    #: How many times its dry volume the gel is.
    swollen: float
    #: Whether all the water is in the gel; the most a gram could hold of this water, and the powder that just holds it all.
    all_held: bool
    most_per_gram: float
    least_g: float
    #: Salt in the gel's water and in the water outside, g/L; with none left outside, what a last drop would have.
    inside_g_l: float
    outside_g_l: float
    #: The push of the ions, of the mixing, and the pull of the net, kPa.
    ion_kpa: float
    mixing_kpa: float
    net_kpa: float


def charge(per_gram: float) -> float:
    """``f·c``: the charges that count, mol per litre of the gel's water."""
    return SHARE * 1000 / (LINK_G * per_gram)


def ion_kpa(per_gram: float, outside: float) -> float:
    """``R·T·(√((f·c)² + 4·c_a²) − 2·c_a)`` with ``outside`` = ``c_a`` in mol/L."""
    return RT_KPA * (math.hypot(charge(per_gram), 2 * outside) - 2 * outside)


def swelling(per_gram: float) -> float:
    """``J = 1 + ϱ·Q``: the gel's volume over the dry powder's."""
    return 1 + POWDER * per_gram


def mixing_kpa(per_gram: float) -> float:
    """``−R·T/V_W·(ln(1 − φ) + φ + (χ₀ + χ₁·φ)·φ²)`` with the polymer's share of the volume ``φ = 1/J``."""
    phi = 1 / swelling(per_gram)
    return -RT_KPA / WATER_L * (math.log(1 - phi) + phi + (CHI_0 + CHI_1 * phi) * phi**2)


def net_kpa(per_gram: float, stiff_kpa: float, longest: float) -> float:
    """``G·J^(−1/3)·(1 − x²/3)/(1 − x²)``, ``x² = (J/J_m)^(2/3)``."""
    j = swelling(per_gram)
    x2 = (j / longest) ** (2 / 3)
    return stiff_kpa * j ** (-1 / 3) * (1 - x2 / 3) / (1 - x2)


def _crossing(falls: Callable[[float], float], low: float, high: float) -> float:
    """Where a falling function goes through naught, by halving."""
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        low, high = (middle, high) if falls(middle) > 0 else (low, middle)
    return (low + high) / 2


@cache
def network(gel: str) -> tuple[float, float]:
    """``G`` in kPa and ``J_m`` of a gel's net: those with which it rests at both of its weighings."""
    weighed = GELS[gel]
    push_pure = ion_kpa(weighed.pure, 0.0) + mixing_kpa(weighed.pure)
    push_salted = ion_kpa(weighed.salted, WEIGHED_G_L / SALT_G) + mixing_kpa(weighed.salted)
    ratio = push_pure / push_salted
    dry = swelling(weighed.pure)

    def too_steep(over: float) -> float:
        longest = dry * (1 + over)
        return net_kpa(weighed.pure, 1.0, longest) / net_kpa(weighed.salted, 1.0, longest) - ratio

    longest = dry * (1 + _crossing(too_steep, 0.0, 10.0))
    return push_salted / net_kpa(weighed.salted, 1.0, longest), longest


def outside_mol(per_gram: float, glass: Glass) -> float:
    """``c_a``: the salt left outside, mol/L, when the gel has taken ``per_gram``; Donnan's equilibrium and the salt's
    balance in the glass. With no water left outside, what a last drop would have."""
    inside = per_gram * glass.powder_g
    outside = glass.water_ml - inside
    salt = glass.salt_g_l / SALT_G * glass.water_ml
    if salt == 0:
        return 0.0
    half = charge(per_gram) / 2
    square = salt * (salt + 2 * inside * half)
    return square / ((salt + inside * half) * outside + inside * math.sqrt(square + (half * outside) ** 2))


def excess_kpa(per_gram: float, outside: float, gel: str) -> float:
    """By how much the gel still draws more water in: the two pushes less the net's pull."""
    return ion_kpa(per_gram, outside) + mixing_kpa(per_gram) - net_kpa(per_gram, *network(gel))


def uptake(gel: str, salt_g_l: float) -> float:
    """What a gram takes up in plenty of salt water, so much that the gel does not change it."""
    most = (network(gel)[1] - 1) / POWDER
    return _crossing(lambda q: excess_kpa(q, salt_g_l / SALT_G, gel), 0.0, most)


def course(gel: str, salt_g_l: float) -> float:
    """The measurements' course as Arens et al. fitted it, ``A·c^b``; for 0.017 to 0.6 mol/L."""
    weighed = GELS[gel]
    return weighed.fit_a * (salt_g_l / SALT_G) ** weighed.fit_b


def most_per_gram(glass: Glass) -> float:
    """The most a gram can hold if all of this water, its salt too, is to be in the gel."""
    salt = glass.salt_g_l / SALT_G

    def excess(q: float) -> float:
        return excess_kpa(q, math.sqrt(salt * (salt + charge(q))), glass.gel)

    return _crossing(excess, 0.0, (network(glass.gel)[1] - 1) / POWDER)


def figures(glass: Glass) -> GlassFigures:
    """The page's numbers: the glass once the gel has come to rest."""
    most = most_per_gram(glass)
    offered = glass.water_ml / glass.powder_g
    all_held = offered <= most
    if all_held:
        q = offered
    else:
        longest = (network(glass.gel)[1] - 1) / POWDER
        q = _crossing(lambda x: excess_kpa(x, outside_mol(x, glass), glass.gel), 0.0, min(offered, longest))
    held = glass.water_ml if all_held else q * glass.powder_g
    outside = outside_mol(q, glass)
    half = charge(q) / 2
    # Written so that no salt outside is no salt inside, not a last bit.
    inside = outside * outside / (math.hypot(half, outside) + half)
    return GlassFigures(
        per_gram=q,
        held_ml=held,
        free_ml=glass.water_ml - held,
        swollen=swelling(q),
        all_held=all_held,
        most_per_gram=most,
        least_g=glass.water_ml / most,
        inside_g_l=inside * SALT_G,
        outside_g_l=outside * SALT_G,
        ion_kpa=ion_kpa(q, outside),
        mixing_kpa=mixing_kpa(q),
        net_kpa=net_kpa(q, *network(glass.gel)),
    )
