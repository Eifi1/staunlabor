"""The rubber band that warms up: stretched quickly it warms, let go quickly it
cools, and a weight hung on it rises when the band is heated.

The exhibit is a thick rubber band. Held to the lips and pulled out quickly it
feels warm; held stretched until it is as warm as the room and then let go
quickly, cool. A weight hangs on a second band; a lamp warms it, and the band
does not lengthen as a wire would but shortens and lifts the weight. John
Gough described both in 1805, and James Joule measured them in 1859 ("On some
thermo-dynamic properties of solids", *Philosophical Transactions* 149, 91,
read in the reprint of his *Scientific Papers*, vol. 1, 1884, §§ 33–50): the
lips' warmth, the thong "shorter with heat and longer with cold", and for a
thong of vulcanized rubber the temperature rise under ten loads (§ 46).

**The pull** (:func:`pull_n`). Rubber is a net of long chains joined at
crosslinks; stretched, the chains are less tangled, fewer ways of lying are
open to them, and the pull is the entropy's, proportional to the absolute
temperature (English Wikipedia, "Rubber elasticity": ``σ_eng = k_B·T·ν·β·(λ −
1/λ²)``, a neo-Hookean solid stretched one way, incompressible). For a band of
rest length ``ℓ`` the pull is ``F = (n·k·T/ℓ)·(λ − 1/λ²)``, ``λ = L/ℓ``, with
``n`` chains: the stress times the area, the area the volume over ``ℓ``.

**The rest length grows with the temperature** (:func:`rest_m`). Unstretched,
rubber expands as other solids do; Joule found "a cubical dilatation of
0·000526 per degree Centigrade" (§ 44), and English Wikipedia notes that
natural rubber's coefficient of thermal expansion is positive. The rest length
is ``ℓ(T) = ℓ_r·(1 + β·(T − T_r))^(1/3)``. So at a fixed length the pull's
change with the temperature has two parts, the chains' ``F/T`` and the rest
length catching up: ``(∂F/∂T)_L = (n·k/ℓ)·((λ − 1/λ²) − a·T·(2λ + 1/λ²))``,
``a = dℓ/(ℓ·dT)`` (derived). It changes sign at ``λ³ = (1 + a·T)/(1 − 2a·T)``,
some 5 % stretch: below it a band pulls less when warmed and a light weight
sinks, the thermoelastic inversion (derived; Joule's § 48 found "a slight
cooling effect" with light weights).

**A quick stretch** (:func:`quick_k`). Too fast for heat to leave, the stretch
is adiabatic, and the work goes into the band's warmth by Thomson's formula
(Joule's § 22 and § 40; Xie, Sebald and Guyomar, arXiv:1604.02686, eqs. 1–2):
``dT = (T/(m·c))·(∂F/∂T)_L·dL``. With ``L = λ·ℓ(T)`` this is
``dT/dλ = B/(1 − B·λ·a)``, ``B = (s·T/(c·T_r))·((λ − 1/λ²) − a·T·(2λ + 1/λ²))``,
``s = G_r/ρ_r`` the stiffness for its mass (derived). Solved by Runge–Kutta in
:data:`STEPS` steps, from the stretch's start to its end, a release backwards.
The chains alone (:func:`chains_k`), without the rest length's growth, give
``ln(T₁/T₀) = (s/(c·T_r))·(λ² + 2/λ − 3)/2``: the work, all of it heat.

**The rubber** is Joule's vulcanized india-rubber as he measured it: specific
heat 0.415 ("reliable to at least one tenth of its amount", § 43), of water's
15 °C calorie, 4.1855 J/g (Wikipedia, "Calorie"); the cubical dilatation
above; a specific gravity of 0.996057 (§ 45, his bands unstretched); and its
stiffness from his thong of § 46, 1452 grains to the foot, 4 inches between
pins at 7.8 °C under 2 to 49 lb: the least-squares fit of ``F = P·(λ − 1/λ²)``
to the nine loads, ``P`` = 126.2 N, so ``s = P/μ`` = 409 J/kg, a shear modulus
of 0.41 MPa. Wood and Martin (*J. Res. NBS* 68A, 259, 1964) take "the
reasonable value of 4.3 kg/cm² for G" for a modern natural rubber, and give
its expansivity 6.36·10⁻⁴ per degree and its heat 1.856 J/(g·K) at 20 °C;
Xie et al. 1.8·10⁶ J/(K·m³): the 1859 rubber is much the same.

**The band** (:data:`LENGTH_M`, assumed): 10 cm long, 6 mm wide, 2 mm thick
at rest at Joule's 7.8 °C. Held stretched it gives its warmth to still air,
``h`` = 10 W/(m²·K) (the low end of English Wikipedia's "Air - h = 10 to 100",
"Heat transfer coefficient"), by Newton's law, ``τ = m·c/(h·A)`` (Wikipedia,
"Newton's law of cooling"); its surface, thinner as it is stretched, grows as
``√λ`` (derived from its constant volume), its ends left out.

**The weight** (:func:`hang_stretch`). Hung on the band it stretches it until
the pull carries it, ``(n·k·T/ℓ(T))·(λ − 1/λ²) = m·g``: a cubic in ``λ``, its
root above 1 found by :data:`HALVINGS` halvings. Warmed by the lamp the band
pulls harder, and the weight rises; a steel wire as long as the band, 12·10⁻⁶
per kelvin (English Wikipedia, "Thermal expansion": 11.0 to 13.0), sinks.

**What it leaves out.** Crystals: from about four times its length natural
rubber crystallises as it is stretched and gives their latent heat too, so it
warms far more than the chains alone (Xie et al.: 12 K at a strain of 6 at
10 °C, where this model gives 5.0 K); the page's stretch stops at four times.
The energy in the chains' bonds (Wikipedia's "bond distortions"), so the pull
is the entropy's alone. Creep and set, which Joule's thong showed at 7.8 °C,
and his rubber's stiffening when kept cold (§ 41). The heat lost during the
stretch and the hands'. The band's temperature as one, inside and on its
surface alike.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, and the pound-force: the avoirdupois pound under it.
G0 = 9.80665
LBF_N = 0.45359237 * G0
#: The foot and the grain, in metres and kilograms (Joule's thong was weighed by the foot).
FOOT_M = 0.3048
GRAIN_KG = 64.79891e-6
#: Zero Celsius in kelvin.
KELVIN = 273.15

#: Joule's thong of vulcanized rubber (1859, § 46): its temperature in °C, its
#: rest length between the pins in inches, its weight to the foot in grains.
JOULE_C = 7.8
JOULE_REST_IN = 4.0
JOULE_GRAINS_FOOT = 1452.0
#: His table: the stretching weight in pounds, the length between the pins in
#: inches, the temperature it took on in degrees Centigrade.
JOULE_TABLE: tuple[tuple[float, float, float], ...] = (
    (0.0, 4.0, 0.0),
    (2.0, 4.06, -0.003),
    (4.0, 4.12, -0.004),
    (7.0, 4.3, -0.004),
    (14.0, 4.8, -0.001),
    (21.0, 5.21, 0.014),
    (28.0, 5.87, 0.053),
    (35.0, 6.6, 0.095),
    (42.0, 7.25, 0.137),
    (49.0, 7.75, 0.180),
)
#: His rubber: specific heat against water's, the 15 °C calorie a gram; the
#: cubical dilatation a degree; the specific gravity of his unstretched bands.
SPECIFIC_HEAT = 0.415
CALORIE_J_G = 4.1855
CUBIC_PER_K = 0.000526
SPECIFIC_GRAVITY = 0.996057

#: The page's band at rest at Joule's temperature (assumed): long, wide, thick.
LENGTH_M = 0.10
WIDTH_M = 0.006
THICK_M = 0.002
#: Still air's heat transfer, the low end of Wikipedia's range.
AIR_W_M2_K = 10.0
#: Steel's linear expansion a kelvin, the middle of Wikipedia's 11 to 13 ·10⁻⁶.
STEEL_PER_K = 12e-6

#: Runge–Kutta's steps over a quick stretch, and the halvings for a weight's stretch.
STEPS = 200
HALVINGS = 60

#: The engine's bounds: the stretch, times the rest length; the band's
#: temperature, °C; the weight hung on it, kg.
STRETCH = (1.0, 7.0)
TEMP_C = (0.0, 100.0)
WEIGHT_KG = (0.01, 2.0)


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


def _stretch(x: float) -> None:
    if not _within(x, STRETCH):
        raise ValueError(f"the band is stretched {STRETCH[0]:g} to {STRETCH[1]:g} times its rest length")


def _temp_k(t: float) -> None:
    if not (math.isfinite(t) and TEMP_C[0] + KELVIN - 20 <= t <= TEMP_C[1] + KELVIN + 20):
        raise ValueError("the band's temperature is −20 to 120 °C")


def fit_pull_n() -> float:
    """``P``: the least-squares fit of ``F = P·(λ − 1/λ²)`` through naught to
    Joule's nine loads, the pull of his thong for each unit of ``λ − 1/λ²``."""
    top = bottom = 0.0
    for pounds, inches, _ in JOULE_TABLE[1:]:
        g = _strain(inches / JOULE_REST_IN)
        top += pounds * LBF_N * g
        bottom += g * g
    return top / bottom


def _strain(stretch: float) -> float:
    """``λ − 1/λ²``: how the neo-Hookean pull grows with the stretch."""
    # Products, not powers: the browser's port does the same arithmetic bit for bit.
    return stretch - 1 / (stretch * stretch)


#: The reference: Joule's temperature, K.
REFERENCE_K = KELVIN + JOULE_C
#: c: the rubber's heat, J/(kg·K); ρ: its density, kg/m³; μ: Joule's thong a metre, kg.
HEAT_J_KG_K = SPECIFIC_HEAT * CALORIE_J_G * 1000
DENSITY_KG_M3 = SPECIFIC_GRAVITY * 1000
THONG_KG_M = JOULE_GRAINS_FOOT * GRAIN_KG / FOOT_M
#: s = G_r/ρ_r: the stiffness for its mass at the reference, J/kg.
STIFFNESS_J_KG = fit_pull_n() / THONG_KG_M


@dataclass(frozen=True)
class Band:
    #: λ: how far the hands pull the band, times its rest length in the room.
    stretch: float = 3.0
    #: The room's temperature, and the band's before it is stretched, °C.
    room_c: float = 20.0
    #: The weight hung on the second band, kg.
    weight_kg: float = 0.6
    #: What the lamp warms the hanging band to, °C.
    lamp_c: float = 60.0

    def __post_init__(self) -> None:
        _stretch(self.stretch)
        if not _within(self.room_c, TEMP_C):
            raise ValueError(f"the room is {TEMP_C[0]:g} to {TEMP_C[1]:g} °C")
        if not _within(self.lamp_c, TEMP_C):
            raise ValueError(f"the lamp warms the band to {TEMP_C[0]:g} to {TEMP_C[1]:g} °C")
        if not _within(self.weight_kg, WEIGHT_KG):
            raise ValueError(f"the weight is {WEIGHT_KG[0]:g} to {WEIGHT_KG[1]:g} kg")


def rest_m(temp_k: float) -> float:
    """``ℓ(T) = ℓ_r·(1 + β·(T − T_r))^(1/3)``: the band's rest length, warmed or cooled."""
    _temp_k(temp_k)
    return LENGTH_M * (1 + CUBIC_PER_K * (temp_k - REFERENCE_K)) ** (1 / 3)


def growth_per_k(temp_k: float) -> float:
    """``a = dℓ/(ℓ·dT) = (β/3)/(1 + β·(T − T_r))``: how fast the rest length grows."""
    _temp_k(temp_k)
    return CUBIC_PER_K / 3 / (1 + CUBIC_PER_K * (temp_k - REFERENCE_K))


def modulus_pa(temp_k: float) -> float:
    """``G(T) = ρ_r·s·(T/T_r)/(1 + β·(T − T_r))``: the shear modulus at rest at
    ``temp_k``, the chains per volume thinned as the rubber expands."""
    _temp_k(temp_k)
    return DENSITY_KG_M3 * STIFFNESS_J_KG * temp_k / REFERENCE_K / (1 + CUBIC_PER_K * (temp_k - REFERENCE_K))


def chains_n_k() -> float:
    """``n·k = G_r·A_r·ℓ_r/T_r``: the band's chains times Boltzmann's constant, N·m/K."""
    return DENSITY_KG_M3 * STIFFNESS_J_KG * WIDTH_M * THICK_M * LENGTH_M / REFERENCE_K


def pull_n(length_m: float, temp_k: float) -> float:
    """``F = (n·k·T/ℓ(T))·(λ − 1/λ²)``, ``λ = L/ℓ(T)``: the band's pull at a
    length; naught where it hangs slack."""
    if not (math.isfinite(length_m) and length_m > 0):
        raise ValueError("a band's length is more than naught")
    rest = rest_m(temp_k)
    stretch = length_m / rest
    return chains_n_k() * temp_k / rest * _strain(stretch) if stretch > 1 else 0.0


def inversion_stretch(temp_k: float) -> float:
    """``λ³ = (1 + a·T)/(1 − 2a·T)``: the stretch where the pull at a fixed
    length stops changing with the temperature (derived)."""
    at = growth_per_k(temp_k) * temp_k
    return ((1 + at) / (1 - 2 * at)) ** (1 / 3)


def _slope(temp_k: float, stretch: float) -> float:
    """``dT/dλ = B/(1 − B·λ·a)`` along a quick stretch."""
    a = growth_per_k(temp_k)
    b = STIFFNESS_J_KG * temp_k / (HEAT_J_KG_K * REFERENCE_K)
    b *= _strain(stretch) - a * temp_k * (2 * stretch + 1 / (stretch * stretch))
    return b / (1 - b * stretch * a)


def quick_k(temp_k: float, start: float, end: float) -> float:
    """The band's temperature after a quick stretch from ``start`` to ``end``
    times its rest length, from ``temp_k``: Thomson's formula stepped by
    Runge–Kutta; a release where ``end`` is less."""
    _temp_k(temp_k)
    _stretch(start)
    _stretch(end)
    h = (end - start) / STEPS
    t = temp_k
    for i in range(STEPS):
        # Each step's start from the count, not summed: the last lands on `end` exactly.
        x = start + (end - start) * i / STEPS
        k1 = _slope(t, x)
        k2 = _slope(t + h / 2 * k1, x + h / 2)
        k3 = _slope(t + h / 2 * k2, x + h / 2)
        k4 = _slope(t + h * k3, x + h)
        t += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return t


def chains_k(temp_k: float, stretch: float) -> float:
    """``T₀·(exp((s/(c·T_r))·(λ² + 2/λ − 3)/2) − 1)``: the warming of a quick
    stretch from rest with the chains alone, the rest length held."""
    _temp_k(temp_k)
    _stretch(stretch)
    work = (stretch * stretch + 2 / stretch - 3) / 2
    return temp_k * math.expm1(STIFFNESS_J_KG / (HEAT_J_KG_K * REFERENCE_K) * work)


def tau_s(stretch: float) -> float:
    """``τ = m·c/(h·A)``: the band's time to give its warmth to the air, its
    surface ``2(w + t)·ℓ·√λ`` stretched."""
    _stretch(stretch)
    rest = DENSITY_KG_M3 * HEAT_J_KG_K * WIDTH_M * THICK_M / (AIR_W_M2_K * 2 * (WIDTH_M + THICK_M))
    return rest / math.sqrt(stretch)


def cooled_k(start_k: float, room_k: float, stretch: float, t_s: float) -> float:
    """``T = T_a + (T₀ − T_a)·e^(−t/τ)``: the band ``t_s`` after it was ``start_k``."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")
    return room_k + (start_k - room_k) * math.exp(-t_s / tau_s(stretch))


def hang_stretch(weight_kg: float, temp_k: float) -> float:
    """The stretch a weight holds the band at: the root of ``λ³ − C·λ² − 1``,
    ``C = m·g·ℓ(T)/(n·k·T)``, between 1 and ``C + 1``, by halving."""
    if not _within(weight_kg, WEIGHT_KG):
        raise ValueError(f"the weight is {WEIGHT_KG[0]:g} to {WEIGHT_KG[1]:g} kg")
    c = weight_kg * G0 * rest_m(temp_k) / (chains_n_k() * temp_k)
    low, high = 1.0, c + 1.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if mid * mid * mid - c * mid * mid - 1 > 0:
            high = mid
        else:
            low = mid
    return (low + high) / 2


def hang_m(weight_kg: float, temp_k: float) -> float:
    """``L = λ·ℓ(T)``: the hanging band's length."""
    return hang_stretch(weight_kg, temp_k) * rest_m(temp_k)


def steel_m(from_k: float, to_k: float) -> float:
    """``ΔL = α·L·ΔT``: how much a steel wire as long as the band at rest lengthens."""
    _temp_k(from_k)
    _temp_k(to_k)
    return STEEL_PER_K * LENGTH_M * (to_k - from_k)


@dataclass(frozen=True)
class RubberFigures:
    #: A quick stretch from the room's temperature, and a quick release once
    #: back at it, K; the chains alone.
    warm_k: float
    cold_k: float
    chains_k: float
    #: The pull held stretched in the room, N; the shear modulus at rest there,
    #: Pa; the stretch below which a warmed band pulls less there.
    pull_n: float
    modulus_pa: float
    inversion_stretch: float
    #: How long it takes, held stretched, to give its warmth to the air, s.
    tau_s: float
    #: How far the weight rises under the lamp (sinks where negative), and how
    #: far a steel wire as long as the band lengthens, m.
    rise_m: float
    steel_m: float


def figures(band: Band) -> RubberFigures:
    """The page's numbers for ``band``."""
    room, lamp = band.room_c + KELVIN, band.lamp_c + KELVIN
    warm = quick_k(room, 1.0, band.stretch)
    held = band.stretch * rest_m(warm)
    return RubberFigures(
        warm_k=warm - room,
        cold_k=quick_k(room, band.stretch, 1.0) - room,
        chains_k=chains_k(room, band.stretch),
        pull_n=pull_n(held, room),
        modulus_pa=modulus_pa(room),
        inversion_stretch=inversion_stretch(room),
        tau_s=tau_s(band.stretch),
        rise_m=hang_m(band.weight_kg, room) - hang_m(band.weight_kg, lamp),
        steel_m=steel_m(room, lamp),
    )
