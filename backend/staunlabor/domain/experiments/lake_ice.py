"""When does the ice hold? (the page ``ice``): how thick a lake's ice grows in
a frost.

A winter classic, not a museum's exhibit: after a few cold nights a lake
freezes over. How thick is the ice after a week at −10 °C, and after two?

**Stefan's law.** The water under the ice stays at its freezing point, 0 °C;
the heat the freezing water gives off goes up through the ice to the cold
air. Taken as steady (the ice's temperature falls evenly from its bottom to
its top at every moment), the heat flux through ice of thickness ``h`` is
``k_i·(T_F − T_A)/h``, and it freezes ``ρ_i·L·dh/dt`` of water. From
``h = 0`` this gives ``h = √(2k_i·θ/(ρ_i·L))``, ``θ = (T_F − T_A)·t`` the
frost's degree-days: the ice grows with the square root of the time (Stefan
1889; the equations as Zhaka, Bridges, Riska and Cwirzen's review in the
*Journal of Glaciology* 2022 writes them, its equations 6, 7 and 7b).

**Neumann's exact solution.** The steady picture leaves out the warmth the
ice itself gives off as it cools below 0 °C. The one-phase Stefan problem
solved exactly (Wikipedia, "Stefan problem": ``s(t) = 2λ√(αt)``,
``βλ = e^{−λ²}/(√π·erf λ)``, ``β`` the latent heat over the specific
sensible heat) puts the edge at ``2λ√(α_i·t)``, ``α_i = k_i/(ρ_i·c_i)``,
with ``λ·e^{λ²}·erf λ = St/√π`` and ``St = c_i·(T_F − T_A)/L``; at −10 °C it
is 1.0 % below Stefan's. ``√π·λ·e^{λ²}·erf λ`` is summed as its power series
``Σ 2ⁿ⁺¹·λ^{2n+2}/(1·3·…·(2n+1))``, all of whose terms are positive, and
``λ`` found by halving.

**The air and the snow.** The ice's top is not at the air's temperature: the
air takes heat from it only at ``h_ia·(T_top − T_A)``, ``h_ia`` between 10
and 25 W/(m²·K), "usually assumed to depend on the wind speed" (the review,
after Ashton 1986 and 1989), and a layer of snow ``d_s`` thick insulates by ``d_s/k_s`` more. The
two resistances add to the ice's, ``ρ_i·L·dh/dt = (T_F − T_A)/(h/k_i + R)``,
``R = 1/h_ia + d_s/k_s``, whose solution from ``h = 0`` is the review's
equations 12 and 21, ``h = √((k_i·R)² + 2k_i·θ/(ρ_i·L)) − k_i·R``. The snow is
settled snow of 300 kg/m³, ``k_s = 2.22362·ρ_s^1.885`` (``ρ_s`` in Mg/m³,
Yen 1981 in the review: 0.23 W/(m·K)), 5 cm of it lying on the ice from the
first night (a choice; the same wind's ``h_ia`` takes the heat from the snow).

**The rule of thumb.** Engineers estimate lake ice from the degree-days
alone, ``h = C·√AFDD``, ``h`` in inches and ``AFDD`` in °F·days, ``C`` 0.8
for a windy lake without snow and 0.5 to 0.7 for an average lake with snow
(the U.S. Army Corps of Engineers, ERDC/CRREL Technical Note 04-3, 2004, its
table 1, from its Ice Engineering Manual of 2002); the page takes 0.6 for the
snowy lake, the note's own example.

**What it does not say: when to go on it.** The page states no load the ice
carries. Gold's formula ``P = A·h²``, which engineers use for ice roads, would
put a person on less than 5 cm of clear, even ice; public advice is far more
cautious. The Swiss Lifesaving Society (SLRG) recommends waiting for 10 to
12 cm before a water body is opened to the public (SRF, 7 January 2026; its
brochure "Tragverhalten von Eis", 3rd ed. 2012, lists 10–12 cm for "grosser
Andrang"), and its first rule is to go only onto ice the authorities have
opened. The page draws those 10 and 12 cm across its chart, attributed, and is
no guide to going on the ice.

The ice's properties at 0 °C are Engineering ToolBox's table ("Ice - Thermal
Properties": 916.2 kg/m³, 2.22 W/(m·K), 2.050 kJ/(kg·K)), its heat of fusion
Wikipedia's ("Enthalpy of fusion": 333.55 kJ for a kilogram of ice). Every
thickness is a closed form; no steps in time.

**What it leaves out.** The time the lake takes to freeze over (the water
must first cool to 4 °C and its top to 0 °C; the clock starts with the first
skin of ice); the heat the water brings up from below, and currents;
sunshine and the clear night sky's radiation, which the air's temperature
does not hold; colder ice conducting a little better (2.30 W/(m·K) at −10 °C
in the same table); snow falling over the winter rather than lying from the
start, its weight pressing the ice under water and the slush that freezes to
white ice on top (the review's section 2.4); ice that is not even, with
cracks, bubbles or white ice; any load on it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Ice at 0 °C, Engineering ToolBox's "Ice - Thermal Properties": density
#: kg/m³, thermal conductivity W/(m·K), specific heat J/(kg·K).
ICE_DENSITY_KG_M3 = 916.2
ICE_CONDUCTIVITY_W_M_K = 2.22
ICE_HEAT_J_KG_K = 2050.0
#: Water's heat of fusion, J/kg (Wikipedia, "Enthalpy of fusion": 333.55 kJ
#: melt 1 kg of ice at 0 °C).
FUSION_J_KG = 333550.0
#: The water under the ice, at its freezing point, °C.
FREEZING_C = 0.0
#: A day, s: degree-days are kelvins times days.
DAY_S = 86400.0

#: Settled snow (the review: 300 kg/m³ gives 0.23 W/(m·K)), kg/m³; Yen's
#: ``k_s = 2.22362·ρ_s^1.885``, ``ρ_s`` in Mg/m³.
SNOW_DENSITY_KG_M3 = 300.0
SNOW_K_FACTOR = 2.22362
SNOW_K_EXPONENT = 1.885
#: The page's snow: 5 cm on the ice from the first night, m.
SNOW_M = 0.05

#: The air's heat transfer coefficient at the ice, W/(m²·K): "between 10 and
#: 25", "usually assumed to depend on the wind speed" (the review), which does
#: not say which wind gives which; the page's start the middle of the range.
WIND_MIN_W_M2_K = 10.0
WIND_MAX_W_M2_K = 25.0
WIND_W_M2_K = 17.5

#: The rule of thumb's coefficients, in/(°F·day)^½ (CRREL TN 04-3, table 1): a
#: windy lake without snow, and an average lake with snow (0.5 to 0.7; 0.6 is
#: the note's own example).
WINDY_LAKE_IN = 0.8
SNOWY_LAKE_IN = 0.6
#: An inch in metres, and kelvins in degrees Fahrenheit.
INCH_M = 0.0254
FAHRENHEIT_PER_K = 1.8

#: The ice the SLRG recommends waiting for before a water body is opened to
#: the public, m: "eine Eisdicke von 10 bis 12 Zentimetern" (SRF, 7 January
#: 2026); a line across the page's chart, nothing computed from it.
OPEN_LOW_M = 0.10
OPEN_HIGH_M = 0.12

#: The page's frost: −30 to −1 °C, 1 to 60 days.
AIR_MIN_C = -30.0
AIR_MAX_C = -1.0
DAYS_MIN = 1.0
DAYS_MAX = 60.0
#: The deepest snow the engine takes, m.
SNOW_MAX_M = 0.2

#: Halvings of λ's bracket: past a double's last bit.
HALVINGS = 64
#: The series for ``√π·λ·e^{λ²}·erf λ`` stops once a term is this small a
#: share of the sum.
SERIES_FLOOR = 1e-17


@dataclass(frozen=True)
class Ice:
    """Ice's properties: thermal conductivity, density, specific heat and the
    heat freezing gives off. The page's are :data:`ICE`; a check case puts in
    a review's."""

    conductivity_w_m_k: float = ICE_CONDUCTIVITY_W_M_K
    density_kg_m3: float = ICE_DENSITY_KG_M3
    heat_j_kg_k: float = ICE_HEAT_J_KG_K
    fusion_j_kg: float = FUSION_J_KG

    def __post_init__(self) -> None:
        if min(self.conductivity_w_m_k, self.density_kg_m3, self.heat_j_kg_k, self.fusion_j_kg) <= 0:
            raise ValueError("ice of some conductivity, density, heat capacity and heat of fusion")


ICE = Ice()


@dataclass(frozen=True)
class Lake:
    """The frost on the lake: the air's temperature, how many days it lasts,
    how much snow lies on the ice, and how well the wind takes heat from it."""

    air_c: float = -10.0
    days: float = 7.0
    snow_m: float = 0.0
    wind_w_m2_k: float = WIND_W_M2_K

    def __post_init__(self) -> None:
        if not AIR_MIN_C <= self.air_c <= AIR_MAX_C:
            raise ValueError("a frost of −30 to −1 °C")
        if not DAYS_MIN <= self.days <= DAYS_MAX:
            raise ValueError("a frost of one to sixty days")
        if not 0 <= self.snow_m <= SNOW_MAX_M:
            raise ValueError("no snow, or up to 20 cm of it")
        if not WIND_MIN_W_M2_K <= self.wind_w_m2_k <= WIND_MAX_W_M2_K:
            raise ValueError("the air takes 10 to 25 W/(m²·K) from the ice")


def stefan_coefficient(ice: Ice = ICE) -> float:
    """Stefan's ``a = √(2k_i/(ρ_i·L))``, m/√(K·s): the thickness is ``a·√θ``."""
    return math.sqrt(2 * ice.conductivity_w_m_k / (ice.density_kg_m3 * ice.fusion_j_kg))


def degrees_s(air_c: float, t_s: float) -> float:
    """The frost's ``θ = (T_F − T_A)·t``, K·s (over :data:`DAY_S`, degree-days)."""
    if not air_c < FREEZING_C:
        raise ValueError("air colder than the water's freezing point")
    if t_s < 0:
        raise ValueError("a time from naught on")
    return (FREEZING_C - air_c) * t_s


def stefan_m(air_c: float, t_s: float, ice: Ice = ICE) -> float:
    """Stefan's ice, its top at the air's temperature: ``a·√θ``, m."""
    return stefan_coefficient(ice) * math.sqrt(degrees_s(air_c, t_s))


def stefan_number(air_c: float, ice: Ice = ICE) -> float:
    """``St = c_i·(T_F − T_A)/L``: the ice's own warmth against the heat its
    freezing gave off (Wikipedia's ``β`` is its inverse)."""
    return ice.heat_j_kg_k * (FREEZING_C - air_c) / ice.fusion_j_kg


def neumann_series(lam: float) -> float:
    """``√π·λ·e^{λ²}·erf λ = Σ 2ⁿ⁺¹·λ^{2n+2}/(1·3·…·(2n+1))``, summed while a
    term is more than 10⁻¹⁷ of the sum: every term positive, so nothing
    cancels."""
    if lam < 0:
        raise ValueError("λ of naught or more")
    term = 2 * lam * lam
    total = 0.0
    n = 0
    while term > SERIES_FLOOR * total or n == 0:
        total += term
        term *= 2 * lam * lam / (2 * n + 3)
        n += 1
    return total


def neumann_lambda(stefan: float) -> float:
    """Neumann's ``λ``, where ``λ·e^{λ²}·erf λ = St/√π``: the series grows
    with ``λ``, so a bracket from naught to past it (its end doubled from 1
    until past) is halved :data:`HALVINGS` times."""
    if stefan <= 0:
        raise ValueError("a Stefan number above naught")
    high = 1.0
    while neumann_series(high) < stefan:
        high *= 2
    low = 0.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if neumann_series(mid) < stefan:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def neumann_m(air_c: float, t_s: float, ice: Ice = ICE) -> float:
    """Neumann's exact ice, its top at the air's temperature: ``2λ·√(α_i·t)``, m."""
    if t_s < 0:
        raise ValueError("a time from naught on")
    diffusivity = ice.conductivity_w_m_k / (ice.density_kg_m3 * ice.heat_j_kg_k)
    return 2 * neumann_lambda(stefan_number(air_c, ice)) * math.sqrt(diffusivity * t_s)


def snow_conductivity(density_kg_m3: float) -> float:
    """Yen's ``k_s = 2.22362·ρ_s^1.885``, W/(m·K), ``ρ_s`` in Mg/m³."""
    if not 0 < density_kg_m3 <= ICE_DENSITY_KG_M3:
        raise ValueError("snow lighter than ice")
    return SNOW_K_FACTOR * (density_kg_m3 / 1000) ** SNOW_K_EXPONENT


def resistance(lake: Lake) -> float:
    """What lies between the ice's top and the air, ``R = 1/h_ia + d_s/k_s``,
    m²·K/W."""
    return 1 / lake.wind_w_m2_k + lake.snow_m / snow_conductivity(SNOW_DENSITY_KG_M3)


def cover_m(lake: Lake, ice: Ice = ICE) -> float:
    """``k_i·R``, m: how much ice the air's and the snow's resistance are worth."""
    return ice.conductivity_w_m_k * resistance(lake)


def thickness_m(lake: Lake, t_s: float, ice: Ice = ICE) -> float:
    """The lake's ice after ``t_s``: ``√((k_i·R)² + a²·θ) − k_i·R``, m,
    written as ``a²·θ/(√((k_i·R)² + a²·θ) + k_i·R)`` so thin ice loses no
    digits to the difference."""
    grown = stefan_coefficient(ice) ** 2 * degrees_s(lake.air_c, t_s)
    cover = cover_m(lake, ice)
    return grown / (math.sqrt(cover * cover + grown) + cover)


def top_c(lake: Lake, h_m: float, ice: Ice = ICE) -> float:
    """The ice's top (under the snow, if any), °C: the frost's difference
    shared between the ice and what covers it, ``T_A + (T_F − T_A)·k_i·R/(h + k_i·R)``."""
    if h_m < 0:
        raise ValueError("a thickness of naught or more")
    cover = cover_m(lake, ice)
    return lake.air_c + (FREEZING_C - lake.air_c) * cover / (h_m + cover)


def rule_coefficient(snow_m: float) -> float:
    """The rule of thumb's ``C``, converted to m/√(K·s): a windy lake's
    without snow, an average lake's with it."""
    inches = WINDY_LAKE_IN if snow_m == 0 else SNOWY_LAKE_IN
    return inches * INCH_M * math.sqrt(FAHRENHEIT_PER_K / DAY_S)


def rule_m(lake: Lake, t_s: float) -> float:
    """The rule of thumb's ice, ``C·√θ``, m."""
    return rule_coefficient(lake.snow_m) * math.sqrt(degrees_s(lake.air_c, t_s))


@dataclass(frozen=True)
class IceFigures:
    """What the page states of a frost on the lake at its end: the
    degree-days; the ice by the model, by Stefan, by Neumann and by the rule
    of thumb; its top's temperature; the Stefan number; Stefan's coefficient
    and the rule's in cm/√(°C·day); and the ice the air and snow are worth."""

    degree_days: float
    thickness_m: float
    stefan_m: float
    neumann_m: float
    rule_m: float
    top_c: float
    stefan_number: float
    stefan_cm_day: float
    rule_cm_day: float
    cover_m: float


def figures(lake: Lake) -> IceFigures:
    end = lake.days * DAY_S
    thickness = thickness_m(lake, end)
    per_day = 100 * math.sqrt(DAY_S)
    return IceFigures(
        degree_days=degrees_s(lake.air_c, end) / DAY_S,
        thickness_m=thickness,
        stefan_m=stefan_m(lake.air_c, end),
        neumann_m=neumann_m(lake.air_c, end),
        rule_m=rule_m(lake, end),
        top_c=top_c(lake, thickness),
        stefan_number=stefan_number(lake.air_c),
        stefan_cm_day=per_day * stefan_coefficient(),
        rule_cm_day=per_day * rule_coefficient(lake.snow_m),
        cover_m=cover_m(lake),
    )
