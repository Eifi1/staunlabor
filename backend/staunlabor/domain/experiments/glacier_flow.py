"""The glacier flows (the page ``glacier``): ice that creeps under its own weight, the
faster the farther it is from the bed and from the valley's sides.

**The flow law** (:func:`rate_factor`). Ice under a steady shear stress ``τ`` gives way at
``ε̇ = A·τⁿ`` with ``n = 3`` (Glen 1952; Wikipedia, "Glen–Nye flow law"): twice the stress,
eight times the rate. How a solid can: ice is made of crystals whose layers, the basal
planes, slip over one another; "single crystals of ice plastically deformed like a pack of
cards", and there are "strong arguments for considering basal slip as the main deformation
process" in glaciers, though it cannot do it alone (Duval and others, J. Glaciol. 56: 1059,
2010, doi 10.3189/002214311796406185). ``A`` hangs on the temperature. The values are those "recommended by
Cuffey and Paterson (2010)" as the ETH's lecture notes *Physics of Glaciers* (Lüthi, Walter
and Werder, HS 2020, table B.1) print them: 2.4·10⁻²⁴ s⁻¹Pa⁻³ at 0 °C, 9.3·10⁻²⁵ at −5 °C,
3.5·10⁻²⁵ at −10 °C, 1.2·10⁻²⁵ at −20 °C. Between them the engine takes Arrhenius's
``A = A₁₀·exp(−Q/R·(1/T − 1/263.15 K))`` from the value at −10 °C, with Cuffey and
Paterson's ``Q`` = 60 kJ/mol below it and 115 kJ/mol above (Greve, Zwinger and Gong, J.
Glaciol. 60: 397, 2014); that gives the table back to its two figures, −2 °C to 3 %.

**The stress** (:func:`stress_pa`). On a slope ``α`` the ice above a depth ``d`` pulls with
``τ = f·ρ·g·d·sin α``. On a wide field of ice ``f = 1``: the bed carries all of it. In a
valley of half-round section the sides carry too, and ``f = ½`` (Nye, J. Glaciol. 5: 661,
1965, eq. 5 and 6, both exact); there ``d`` is the way from the middle of the surface, down
or to the side alike.

**The speed** (:func:`creep_m_a`). The ice shears at ``du/dd = −2A·τ(d)ⁿ`` (Greve's lecture
*Dynamics of Ice Sheets and Glaciers*, 2010, eq. 6.11), which integrates from the bed at
``d = H`` to ``u = 2A/(n+1)·(f·ρ·g·sin α)ⁿ·(H^(n+1) − d^(n+1))``: at the surface it goes with
the fourth power of the thickness and the third of the slope. Greve's example, 100 m on
10° with his ``A`` of 10⁻¹⁶ a⁻¹Pa⁻³, gives his 18.6 m a year.

**The sliding** (:func:`slide_m_a`). Where the bed is at the melting point the glacier also
slides on it. No law for it is agreed on, so the page takes a share ``s`` of the speed at
the surface as given, the same along the whole bed: ``u_b = s/(1 − s)·u_creep``. Ice below
the melting point is frozen to its bed: Nye, "a glacier whose bottom ice is below the
melting point probably does not slip". There the engine sets the sliding to naught.

**The Great Aletsch Glacier** (:class:`Glacier`'s start). Below the Konkordiaplatz it was
measured at 199 m a year, and a model of the whole glacier puts 28 % of that down to sliding
(Jouvet, Huss, Funk and Blatter, J. Glaciol. 57: 1033, 2011, table 2); the ice there is
more than 800 m thick. The slope is swisstopo's: its height service has 2653.5 m at the
Konkordiaplatz and 2520.8 m 2.8 km farther down, 2.7°. The engine gives 205 m a year. A
match that close is luck: with half a degree more slope it would be 340.

**What it leaves out.** Everything that changes along the glacier: the melting and the
snow, the thickness that thins out towards the snout, steps in the bed, crevasses, side
glaciers. One temperature for all the ice (a glacier has its own, and under 800 m of it the
melting point is half a degree lower). Water in the ice, which softens it. How the sliding
hangs on the melt water. The first weeks, in which ice under a new load gives way faster.
A valley is not half-round, but the Aletsch's 1.5 km of width at 800 m of depth is near it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Glen's exponent, and honey's, to compare it with.
GLEN = 3
HONEY = 1
#: The density of ice without bubbles, kg/m³, and gravity, m/s² (the ETH's lecture notes, appendix B).
ICE_KG_M3 = 917.0
G = 9.81
#: A at −10 °C, 1/(s·Pa³), and the activation energies below and above it, J/mol.
A_COLD = 3.5e-25
Q_COLD = 60_000.0
Q_WARM = 115_000.0
TURN_K = 263.15
MELT_K = 273.15
GAS = 8.314
YEAR_S = 365.25 * 86_400.0
#: The share of the full stress in a valley of half-round section (Nye's exact solution).
VALLEY_SHARE = 0.5
#: The film stops when the ice at the surface has come this many thicknesses along.
OUT_OF_SIGHT = 1.5
#: From this stress at the bed on the page says that no glacier stays so thick on such a
#: slope: "typical (shear) stresses in glaciers are of the order 100 kPa" (the lecture
#: notes, §2.2), three times that is the page's own line.
MOST_KPA = 300.0


@dataclass(frozen=True)
class Glacier:
    #: H: the ice's thickness in the middle, m; in a valley half its width too.
    thickness_m: float = 800.0
    #: α: the surface's slope, degrees.
    slope_deg: float = 2.7
    #: The ice's temperature, °C; 0 is melting.
    temperature_c: float = 0.0
    #: s: the sliding's share of the speed at the surface, in the middle.
    slide_share: float = 0.28
    #: A valley of half-round section, or a field of ice wide on every side.
    valley: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.thickness_m) and 20 <= self.thickness_m <= 1000):
            raise ValueError("the ice is 20 to 1000 m thick")
        if not (math.isfinite(self.slope_deg) and 0.5 <= self.slope_deg <= 15):
            raise ValueError("the glacier slopes by 0.5 to 15 degrees")
        if not (math.isfinite(self.temperature_c) and -30 <= self.temperature_c <= 0):
            raise ValueError("the ice is at -30 to 0 °C")
        if not (math.isfinite(self.slide_share) and 0 <= self.slide_share <= 0.9):
            raise ValueError("the sliding is naught to nine tenths of the speed")


def rate_factor(temperature_c: float) -> float:
    """``A``, 1/(s·Pa³): how soft the ice is at this temperature."""
    if not (math.isfinite(temperature_c) and -30 <= temperature_c <= 0):
        raise ValueError("the ice is at -30 to 0 °C")
    kelvin = MELT_K + temperature_c
    energy = Q_WARM if kelvin > TURN_K else Q_COLD
    return A_COLD * math.exp(-energy / GAS * (1 / kelvin - 1 / TURN_K))


def _inside(g: Glacier, away_m: float) -> None:
    if not (math.isfinite(away_m) and 0 <= away_m <= g.thickness_m):
        raise ValueError("the place is in the ice")


def pull_pa_m(g: Glacier) -> float:
    """``f·ρ·g·sin α``: by how much the shear stress grows with every metre."""
    share = VALLEY_SHARE if g.valley else 1.0
    return share * ICE_KG_M3 * G * math.sin(math.radians(g.slope_deg))


def stress_pa(g: Glacier, away_m: float) -> float:
    """``τ``: the shear stress so far from the middle of the surface, Pa."""
    _inside(g, away_m)
    return pull_pa_m(g) * away_m


def creep_m_a(g: Glacier, away_m: float) -> float:
    """How fast the ice moves by its own shearing, m a year, so far from the middle
    of the surface: straight down, and in a valley to the side as well."""
    _inside(g, away_m)
    power = GLEN + 1
    span = g.thickness_m**power - away_m**power
    return 2 * rate_factor(g.temperature_c) / power * pull_pa_m(g) ** GLEN * span * YEAR_S


def slide_m_a(g: Glacier) -> float:
    """``u_b``: how fast the glacier slides on its bed, m a year; frozen to it, not at all."""
    if g.temperature_c < 0:
        return 0.0
    return g.slide_share / (1 - g.slide_share) * creep_m_a(g, 0.0)


def speed_m_a(g: Glacier, away_m: float) -> float:
    """The creep and the sliding together, m a year."""
    return creep_m_a(g, away_m) + slide_m_a(g)


def shape(exponent: int, share: float) -> float:
    """``1 − xⁿ⁺¹``: the creep's share of its most at the share ``x`` of the way from the
    middle of the surface to the bed, for ice (3) and for honey (1)."""
    if exponent < 1 or not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a share of the way is 0 to 1")
    return 1 - share ** (exponent + 1)


def film_years(g: Glacier, watch_years: float) -> float:
    """How long the page watches: the years asked for, or fewer where the ice at the
    surface is out of the drawing before."""
    if not (math.isfinite(watch_years) and watch_years > 0):
        raise ValueError("one watches for some years")
    return min(watch_years, OUT_OF_SIGHT * g.thickness_m / speed_m_a(g, 0.0))


@dataclass(frozen=True)
class GlacierFigures:
    #: The surface's speed in the middle, m a year; the sliding's part of it, and the creep's.
    surface_m_a: float
    slide_m_a: float
    creep_m_a: float
    #: The same speed in centimetres a day.
    day_cm: float
    #: The speed half-way to the bed, m a year.
    half_m_a: float
    #: How long the surface takes for a kilometre, years.
    km_years: float
    #: The shear stress at the bed, kPa.
    bed_kpa: float
    #: ``1/(2Aτ²)``: how tough the ice at the bed is, Pa·s.
    bed_pa_s: float


def figures(g: Glacier) -> GlacierFigures:
    """The page's numbers for ``g``."""
    surface = speed_m_a(g, 0.0)
    bed = stress_pa(g, g.thickness_m)
    return GlacierFigures(
        surface_m_a=surface,
        slide_m_a=slide_m_a(g),
        creep_m_a=creep_m_a(g, 0.0),
        day_cm=100 * surface / 365.25,
        half_m_a=speed_m_a(g, g.thickness_m / 2),
        km_years=1000 / surface,
        bed_kpa=bed / 1000,
        bed_pa_s=1 / (2 * rate_factor(g.temperature_c) * bed**2),
    )
