"""The breakfast egg (the page ``egg``): how many minutes for a soft egg, and why
longer on the Jungfraujoch.

A kitchen classic, not a museum's exhibit: a pot of boiling water, an egg
from the fridge or from the table, and a clock. How long until the yolk's
edge is set and its middle still runny? It matters how big the egg is, how
cold it goes in, and where the pot stands: high up the water boils cooler.

**The model.** The egg is a sphere of its own mass and of one material, the
white's (Williams's table, after Polley, Snyder and Kotnour 1980:
``c`` 3.7 J/(g·K), ``κ`` 5.4·10⁻³ W/(cm·K), ``ρ`` 1.038 g/cm³), so its radius is
``R = (3M/(4πρ))^(1/3)`` and its diffusivity ``α = κ/(ρc)``, 1.41·10⁻⁷ m²/s.
Put into the water at ``t = 0``, its surface is held at the water's
temperature from then on, and the heat runs inward by the heat equation in a
sphere. Its solution is the series Williams gives (his equation 11):

    T(r, t) = T_W + (T₀ − T_W) · (2R/(πr)) · Σ (−1)ⁿ⁺¹/n · sin(nπr/R) · e^(−n²π²αt/R²),

at the centre ``2·Σ(−1)ⁿ⁺¹·e^(−n²π²αt/R²)`` of the start's excess. The yolk is
33 % of the egg (Williams), so its edge is at ``0.33^(1/3)·R = 0.691·R``. Kept
only the first term, the time to bring a point to a temperature is
Williams's egg formula, ``t = R²/(π²α) · ln(2·sin(πx)/(πx) · (T₀ − T_W)/(T − T_W))``,
whose factor at the yolk's edge, 0.760, he rounds to 0.76.

What counts as done: **soft**, the yolk's edge at 63 °C (Williams's
``T_yolk``); **medium**, the yolk's edge at 70 °C, where yolk is solid
(Wikipedia, "Boiled egg": it thickens at 65 °C and solidifies at 70 °C), its
middle still soft; **hard**, the centre at 70 °C. The white begins to set at
55 to 60 °C and is tender but solid at 85 °C (the same article): the page
draws it turning from glassy to white across 60–85 °C.

The water boils at the temperature where water's vapour pressure equals the
air's: the air's pressure at the height from the U.S. Standard Atmosphere's
lowest layer (Wikipedia, "Barometric formula": 101 325 Pa and 288.15 K at sea
level, 6.5 K less per kilometre), the boiling point from Antoine's equation
with Wikipedia's constants for water (``log₁₀ p = 8.07131 − 1730.63/(233.426 + T)``,
``p`` in mmHg, ``T`` in °C). Zürich (408 m) boils at 98.6 °C, St. Moritz
(1822 m) at 94.0 °C, the Jungfraujoch's station (3454 m) at 88.5 °C.

No time loop: every temperature is the series, summed until its terms'
``e^(−n²π²αt/R²)`` fall below 10⁻¹⁸; every time is found by halving.

**What it leaves out.** The shell (9–12 % of the egg's mass, its own
conductivity); the egg's oval shape (the ball has the egg's volume, not its
breadth or its length); the yolk's own, lower diffusivity (Williams's
31 s/g^(2/3) against the white's 27); the water cooling when the egg goes in,
and the time it takes to boil again; the heat setting takes up; coagulation
over a range and with time, not at one temperature (Williams blames that for
the mountain times his formula gives too short); the weather, which moves
the air's pressure and with it the boiling point.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The white's, for the whole egg (Williams's table, "derived from S. L.
#: Polley, O. P. Snyder and P. Kotnour, Food Technol. 34(11) (1980) 76-94"):
#: specific heat J/(g·K), conductivity W/(cm·K), density g/cm³.
HEAT_J_G_K = 3.7
CONDUCTIVITY_W_CM_K = 5.4e-3
DENSITY_G_CM3 = 1.038
#: The thermal diffusivity ``κ/(ρc)``, m²/s (cm²/s over 10⁴).
DIFFUSIVITY_M2_S = CONDUCTIVITY_W_CM_K / (DENSITY_G_CM3 * HEAT_J_G_K) / 1e4

#: The yolk's share of the egg, Williams's "33%"; its edge at the cube root of
#: it, as a share of the radius.
YOLK_SHARE = 0.33
YOLK_EDGE = YOLK_SHARE ** (1 / 3)

#: Williams's ``T_yolk`` for a soft egg, °C, at the yolk's edge.
SOFT_C = 63.0
#: Yolk thickens at 65 °C and solidifies at 70 °C; white begins to set by
#: 60 °C and is tender but solid at 85 °C (Wikipedia, "Boiled egg").
YOLK_THICK_C = 65.0
YOLK_SET_C = 70.0
WHITE_BEGINS_C = 60.0
WHITE_FIRM_C = 85.0

#: What the reader wishes for: where in the egg (a share of the radius) and how
#: warm it must be there, °C.
WISHES: tuple[tuple[str, float, float], ...] = (
    ("soft", YOLK_EDGE, SOFT_C),
    ("medium", YOLK_EDGE, YOLK_SET_C),
    ("hard", 0.0, YOLK_SET_C),
)

#: The EU's size classes (S under 53 g, M 53–63 g, L 63–73 g, XL 73 g and over),
#: each by a mass in it, g: the middle of M and L, and S and XL as far past
#: their bound as the middles are inside theirs.
SIZES: tuple[tuple[str, float], ...] = (("S", 48.0), ("M", 58.0), ("L", 68.0), ("XL", 78.0))
#: Where the pot stands, m above sea level (Wikipedia: Zürich's main station,
#: St. Moritz, the Jungfraujoch's railway station).
PLACES: tuple[tuple[str, float], ...] = (("zurich", 408.0), ("st_moritz", 1822.0), ("jungfraujoch", 3454.0))
#: A fridge's and a kitchen's temperature, °C.
FRIDGE_C = 4.0
ROOM_C = 20.0

#: The U.S. Standard Atmosphere's lowest layer (Wikipedia, "Barometric
#: formula"): the pressure and temperature at sea level, the temperature's
#: gradient, gravity, air's molar mass and the gas constant as it takes them.
SEA_PA = 101325.0
SEA_K = 288.15
LAPSE_K_M = -0.0065
GRAVITY_M_S2 = 9.80665
AIR_KG_KMOL = 28.9644
GAS_J_KMOL_K = 8.31432e3
#: The layer's top, m: above it the air no longer cools with height.
LAYER_TOP_M = 11000.0
#: Antoine's constants for water, 1–100 °C (``T`` in °C, ``p`` in mmHg), and a
#: millimetre of mercury in pascals (760 mmHg are 101 325 Pa).
ANTOINE_A = 8.07131
ANTOINE_B = 1730.63
ANTOINE_C = 233.426
MMHG_PA = SEA_PA / 760.0

#: A series term is left out once its ``e^(−n²π²·Fo)`` is below 10⁻¹⁸.
TERM_FLOOR = 1e-18
#: Below this Fourier number the series would need more than 2000 terms; no
#: page asks for so short a time (a few milliseconds) other than naught.
FOURIER_MIN = 1e-6
#: Halvings of a time's bracket: past a double's last bit.
HALVINGS = 64


@dataclass(frozen=True)
class Egg:
    """The egg and the pot: its mass, how warm it goes in, and how high the
    pot stands (its water boiling)."""

    mass_g: float = 58.0
    start_c: float = FRIDGE_C
    altitude_m: float = 408.0

    def __post_init__(self) -> None:
        if not 30 <= self.mass_g <= 100:
            raise ValueError("a hen's egg weighs 30 to 100 g")
        if not 0 <= self.start_c <= 30:
            raise ValueError("the egg goes in at 0 to 30 °C")
        if not 0 <= self.altitude_m <= 5000:
            raise ValueError("the pot stands 0 to 5000 m above sea level")


def pressure_pa(altitude_m: float) -> float:
    """The air's pressure at ``altitude_m``, Pa: the barometric formula for a
    layer whose temperature falls evenly with height,
    ``P = P_b·(T_b/(T_b + L·H))^(g₀M/(R*L))``."""
    if not 0 <= altitude_m <= LAYER_TOP_M:
        raise ValueError("a height from sea level to 11 km")
    exponent = GRAVITY_M_S2 * AIR_KG_KMOL / (GAS_J_KMOL_K * LAPSE_K_M)
    return SEA_PA * (SEA_K / (SEA_K + LAPSE_K_M * altitude_m)) ** exponent


def boiling_c(altitude_m: float) -> float:
    """Where water boils at ``altitude_m``, °C: Antoine's equation solved for
    the temperature at the air's pressure, ``T = B/(A − log₁₀ p) − C``."""
    mmhg = pressure_pa(altitude_m) / MMHG_PA
    return ANTOINE_B / (ANTOINE_A - math.log10(mmhg)) - ANTOINE_C


def radius_m(mass_g: float) -> float:
    """The sphere of the egg's mass and density, ``R = (3M/(4πρ))^(1/3)``, m."""
    if mass_g <= 0:
        raise ValueError("an egg of some mass")
    return (3 * mass_g / (4 * math.pi * DENSITY_G_CM3)) ** (1 / 3) / 100


def time_constant_s(mass_g: float) -> float:
    """The series' slowest term's time, ``R²/(π²α)``, s: in it the first
    term's share falls by ``e``. Williams's ``β·M^(2/3)``."""
    return radius_m(mass_g) ** 2 / (math.pi**2 * DIFFUSIVITY_M2_S)


def fourier(mass_g: float, t_s: float) -> float:
    """The Fourier number ``Fo = αt/R²``: how far the heat has got in ``t_s``."""
    if t_s < 0:
        raise ValueError("a time from naught on")
    return DIFFUSIVITY_M2_S * t_s / radius_m(mass_g) ** 2


def _shape(n: int, x: float) -> float:
    """``sin(nπx)/(nπx)``, 1 at the centre."""
    if x == 0:
        return 1.0
    return math.sin(n * math.pi * x) / (n * math.pi * x)


def excess_share(x: float, fo: float) -> float:
    """What is left of the start's difference from the water at the share
    ``x`` of the radius, at Fourier number ``fo``: Williams's series,
    ``2·Σ(−1)ⁿ⁺¹·sin(nπx)/(nπx)·e^(−n²π²Fo)``, summed while a term's
    exponential is 10⁻¹⁸ or more. All of it before the egg goes in, none at
    the shell after."""
    if not 0 <= x <= 1:
        raise ValueError("a place from the centre (0) to the shell (1)")
    if fo < 0:
        raise ValueError("a time from naught on")
    if fo == 0:
        return 1.0 if x < 1 else 0.0
    if fo < FOURIER_MIN:
        raise ValueError("a time of naught, or long enough for the series (Fo of 1e-6 or more)")
    if x == 1:
        return 0.0
    terms = max(1, math.floor(math.sqrt(-math.log(TERM_FLOOR) / (math.pi**2 * fo))))
    total = 0.0
    for n in range(1, terms + 1):
        sign = 1.0 if n % 2 == 1 else -1.0
        total += 2 * sign * _shape(n, x) * math.exp(-(n**2) * math.pi**2 * fo)
    return total


@dataclass(frozen=True)
class Cooking:
    """An egg in its water: its mass, how warm it went in, and the water's
    temperature, which holds its shell there from the moment it goes in. The
    page's water is :func:`boiling_c` of the pot's height; Williams's is
    100 °C."""

    mass_g: float
    start_c: float
    water_c: float

    def __post_init__(self) -> None:
        if self.mass_g <= 0:
            raise ValueError("an egg of some mass")
        if not self.start_c < self.water_c:
            raise ValueError("water warmer than the egg")


def cooking(egg: Egg) -> Cooking:
    """The egg in the water as it boils where the pot stands."""
    return Cooking(egg.mass_g, egg.start_c, boiling_c(egg.altitude_m))


def temperature_c(cook: Cooking, x: float, t_s: float) -> float:
    """The egg at the share ``x`` of its radius, ``t_s`` after it went in, °C."""
    share = excess_share(x, fourier(cook.mass_g, t_s))
    return cook.water_c + (cook.start_c - cook.water_c) * share


def _wanted(cook: Cooking, target_c: float) -> float:
    """The share of the start's difference from the water left at ``target_c``."""
    if not cook.start_c < target_c < cook.water_c:
        raise ValueError("a temperature warmer than the egg went in and cooler than the water")
    return (target_c - cook.water_c) / (cook.start_c - cook.water_c)


def reach_s(cook: Cooking, x: float, target_c: float) -> float:
    """When the point at the share ``x`` of the radius reaches ``target_c``,
    s: the series' share falls steadily with time, so a bracket from naught to
    a time past it is halved :data:`HALVINGS` times. The bracket's end starts
    at the first term's answer and doubles until it is past."""
    want = _wanted(cook, target_c)
    tau = time_constant_s(cook.mass_g)
    high = max(tau * math.log(2 * _shape(1, x) / want), tau / 10)
    while excess_share(x, fourier(cook.mass_g, high)) > want:
        high *= 2
    low = 0.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if excess_share(x, fourier(cook.mass_g, mid)) > want:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def formula_s(cook: Cooking, x: float, target_c: float) -> float:
    """The first term alone, s: Williams's egg formula,
    ``t = R²/(π²α) · ln(2·sin(πx)/(πx) · (T₀ − T_W)/(T − T_W))``; at the yolk's
    edge the factor is 0.760, his 0.76."""
    want = _wanted(cook, target_c)
    return time_constant_s(cook.mass_g) * math.log(2 * _shape(1, x) / want)


def wish_of(wish: str) -> tuple[float, float]:
    """Where in the egg and how warm, for the reader's wish."""
    for name, x, target in WISHES:
        if name == wish:
            return x, target
    raise ValueError(f"an egg soft, medium or hard, not {wish!r}")


def wish_s(egg: Egg, wish: str) -> float:
    """How long until the egg is as the reader wishes, s."""
    return reach_s(cooking(egg), *wish_of(wish))


@dataclass(frozen=True)
class EggFigures:
    """What the page states of an egg in its pot: its diameter, the air's
    pressure and the water's boiling point, the series' time constant, the
    minutes to soft, medium and hard, and Williams's formula for soft."""

    diameter_m: float
    pressure_pa: float
    water_c: float
    time_constant_s: float
    soft_s: float
    medium_s: float
    hard_s: float
    formula_s: float


def figures(egg: Egg) -> EggFigures:
    cook = cooking(egg)
    return EggFigures(
        diameter_m=2 * radius_m(egg.mass_g),
        pressure_pa=pressure_pa(egg.altitude_m),
        water_c=cook.water_c,
        time_constant_s=time_constant_s(egg.mass_g),
        soft_s=wish_s(egg, "soft"),
        medium_s=wish_s(egg, "medium"),
        hard_s=wish_s(egg, "hard"),
        formula_s=formula_s(cook, YOLK_EDGE, SOFT_C),
    )
