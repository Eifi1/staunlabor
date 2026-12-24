"""Why the earth does not freeze: the idealized greenhouse model of one layer of
air that lets the sunlight through and holds part of the heat radiation back.

**The sunlight** (:func:`absorbed_w_m2`). The sun's ``S`` falls on the earth's
disc and is spread over its sphere, four times the disc; the share ``α``, the
albedo, goes straight back: ``Q = S·(1 − α)/4``. ``S`` = 1361 W/m², the IAU's
nominal total solar irradiance (English Wikipedia, "Solar constant"), ``α`` =
0.30 (English Wikipedia, "Idealized greenhouse model": "appropriate values are
S0=1366 W m−2 and αP=0.30"; NASA's Earth Observatory: "About 29 percent").

**Without air** (:func:`bare_k`), the ground radiates as a black body by
Stefan and Boltzmann's ``σT⁴`` what it absorbs: ``T_e = (Q/σ)^(1/4)``, 254.6 K,
−18.6 °C (Wikipedia's 255 K, −18 °C, with its 1366 W/m²).

**One layer of air** (:func:`surface_k`), as English Wikipedia's "Idealized
greenhouse model" writes it: transparent to sunlight, absorbing the share ``ε``
of the ground's infrared and, by Kirchhoff's law, emitting ``ε·σT_a⁴`` both up
and down. Its balance ``2εσT_a⁴ = εσT_s⁴`` gives ``T_s = 2^(1/4)·T_a`` whatever
``ε``; the ground's, ``Q + εσT_a⁴ = σT_s⁴``, gives ``T_s = T_e/(1 − ε/2)^(1/4)``.
``ε`` = 0.78 is Wikipedia's earth: 288.1 K, 14.9 °C (its 288.3 K with 1366
W/m²); ``ε`` = 1 is ``2^(1/4)·T_e``, 302.7 K.

**The CO₂** (:func:`window_step`). Myhre et al.'s fit (*Geophys. Res. Lett.* 25,
2715, 1998, as English Wikipedia's "Radiative forcing" gives it):
``ΔF = 5.35·ln(C/C₀)`` W/m², ``C₀`` = 278 ppm (1750), 3.71 W/m² for twice as
much. The layer takes it as Wikipedia does, a change of its absorption that
lowers the outgoing radiation by ``ΔF`` at the temperatures it had,
``ΔF = Δε·(σT_s⁴ − σT_a⁴)``, so ``Δε = ΔF·(2 − ε)/Q``: 0.019 for a doubling.
**The water vapour**: "a simple surrogate" is to count "an additional increase
of Δε=.02, for a total Δε=.04" (Wikipedia), the CO₂'s step twice. The visitor's
``ε`` is the air at 278 ppm; ``ε + Δε`` is held to naught to one
(:func:`emissivity`), where the one layer has no more to absorb.

**The ocean** (:func:`advance`). The air follows the ground at once (the top
2.5 m of the ocean hold as much heat as the whole air above them, English
Wikipedia's "Mixed layer"); the ground is the ocean's mixed layer, ``C·dT_s/dt
= Q − (1 − ε/2)·σT_s⁴``, ``C = f·ρ·c·h`` with Kleeman's (NYU, "Zero-Dimensional
Energy Balance Model") 0.7 of the earth under water, 1025 kg/m³, 4186
J/(kg·K) and 70 m: 2.10·10⁸ J/(m²·K) (his page prints 2.08·10⁸). Classical
Runge–Kutta every 0.05 years; near its balance it settles with
``τ = C/(4·(1 − ε/2)·σT_s³)``, 2.0 years for the page's earth.

**What it leaves out.** One layer at one temperature where the real air grows
colder upwards and radiates to space from higher up as it takes more CO₂ (so
the real air has no ceiling where the layer absorbs everything); the
atmospheric window's own wavelengths, one ``ε`` for all of them; clouds, which
reflect sunlight and hold heat; the ice and snow whose albedo changes with the
temperature; convection and evaporation, which carry heat up from the ground;
the deep ocean, which takes centuries; the days, seasons and latitudes, the
earth as one temperature; other gases and dust. Its water vapour is a
surrogate, not a feedback on the temperature.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: σ: Stefan and Boltzmann's constant, W/(m²·K⁴) (CODATA, exact since 2019).
SIGMA_W_M2_K4 = 5.670374419e-8
#: 0 °C in kelvins.
KELVIN = 273.15

#: The page's earth: the sun's irradiance, W/m²; the albedo; the share of the
#: ground's infrared the air absorbs at 278 ppm; the CO₂, ppm.
SOLAR_W_M2 = 1361.0
ALBEDO = 0.30
ABSORBED = 0.78
#: C₀: the CO₂ of 1750, ppm; Myhre's 5.35 W/m² for each e-fold of it.
CO2_REF_PPM = 278.0
MYHRE_W_M2 = 5.35
#: With the water vapour, the CO₂'s step in ε counted this many times.
VAPOUR_FACTOR = 2.0

#: The ocean's mixed layer under the air: the share of the earth it covers,
#: sea water's density, kg/m³, and heat capacity, J/(kg·K), its depth, m.
OCEAN_SHARE = 0.7
SEAWATER_KG_M3 = 1025.0
SEAWATER_J_KG_K = 4186.0
MIXED_M = 70.0
#: C: the heat a square metre of the earth takes for a kelvin, J/(m²·K).
CAPACITY_J_M2_K = OCEAN_SHARE * SEAWATER_KG_M3 * SEAWATER_J_KG_K * MIXED_M

#: A year, s; the Runge–Kutta step, years; a sample every so many steps.
YEAR_S = 365.25 * 86400.0
STEP_Y = 0.05
SAMPLE_EVERY = 2
#: A course runs five time constants, in whole multiples of five years, from 10 to 50.
SPAN_TAUS = 5.0
SPAN_ROUND_Y = 5.0
SPAN_Y = (10.0, 50.0)
#: A surface within this of its balance is at rest, K.
SETTLED_K = 0.05

#: The engine's bounds: the sun, W/m²; the albedo; the air's share; the CO₂,
#: ppm; a course's start, K, and its length, years.
SOLAR_RANGE = (500.0, 3000.0)
ALBEDO_RANGE = (0.0, 0.9)
ABSORBED_RANGE = (0.0, 1.0)
CO2_RANGE = (100.0, 2000.0)
START_RANGE = (100.0, 450.0)


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (isinstance(value, (int, float)) and math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Planet:
    """The earth as the page starts it: today's sun, Wikipedia's albedo and
    air, the CO₂ of 1750, the water vapour left as it is."""

    #: S: the sun's irradiance on a square metre facing it.
    solar_w_m2: float = SOLAR_W_M2
    #: α: the share of the sunlight sent straight back.
    albedo: float = ALBEDO
    #: ε: the share of the ground's infrared the air absorbs at 278 ppm.
    absorbed: float = ABSORBED
    #: C: the CO₂ in the air.
    co2_ppm: float = CO2_REF_PPM
    #: Whether the water vapour doubles the CO₂'s step.
    vapour: bool = False

    def __post_init__(self) -> None:
        _within(self.solar_w_m2, SOLAR_RANGE, "the sun gives 500 to 3000 W/m²")
        _within(self.albedo, ALBEDO_RANGE, "the albedo is naught to 0.9")
        _within(self.absorbed, ABSORBED_RANGE, "the air absorbs a share from naught to one")
        _within(self.co2_ppm, CO2_RANGE, "the CO₂ is 100 to 2000 ppm")
        if not isinstance(self.vapour, bool):
            raise ValueError("the water vapour is left alone or doubles the CO₂'s step")


def absorbed_w_m2(p: Planet) -> float:
    """``Q = S·(1 − α)/4``: the sunlight a square metre of the earth keeps, on average."""
    return p.solar_w_m2 * (1 - p.albedo) / 4


def bare_k(p: Planet) -> float:
    """``T_e = (Q/σ)^(1/4)``: the ground without absorbing air, and the temperature the earth radiates at."""
    return (absorbed_w_m2(p) / SIGMA_W_M2_K4) ** 0.25


def forcing_w_m2(p: Planet) -> float:
    """``ΔF = 5.35·ln(C/C₀)``: what the CO₂ takes from the outgoing radiation, W/m²."""
    return MYHRE_W_M2 * math.log(p.co2_ppm / CO2_REF_PPM)


def window_step(p: Planet) -> float:
    """``Δε = w·ΔF/(σT_s⁴ − σT_a⁴) = w·ΔF·(2 − ε)/Q``, the layer's temperatures
    those of the air at 278 ppm; ``w`` 2 with the water vapour."""
    weight = VAPOUR_FACTOR if p.vapour else 1.0
    return weight * forcing_w_m2(p) * (2 - p.absorbed) / absorbed_w_m2(p)


def emissivity(p: Planet) -> float:
    """``ε + Δε``, held to naught to one: the share the layer absorbs."""
    return min(1.0, max(0.0, p.absorbed + window_step(p)))


def capped(p: Planet) -> bool:
    """Whether ``ε + Δε`` passes naught or one, where the one layer stops."""
    return not 0.0 <= p.absorbed + window_step(p) <= 1.0


def surface_k(p: Planet) -> float:
    """``T_s = T_e/(1 − ε/2)^(1/4)``: the ground in balance under the layer."""
    return bare_k(p) / (1 - emissivity(p) / 2) ** 0.25


def air_k(surface: float) -> float:
    """``T_a = T_s/2^(1/4)``: the layer in its own balance over a ground at ``surface``."""
    return surface / 2**0.25


def planck_w_m2_k(p: Planet, surface: float) -> float:
    """``λ = 4·(1 − ε/2)·σT_s³``: how much more the earth sends to space for a kelvin more."""
    return 4 * (1 - emissivity(p) / 2) * SIGMA_W_M2_K4 * surface**3


def time_constant_y(p: Planet) -> float:
    """``τ = C/λ`` at the balance, years."""
    return CAPACITY_J_M2_K / planck_w_m2_k(p, surface_k(p)) / YEAR_S


def settled(p: Planet, surface: float) -> bool:
    """Whether a ground at ``surface`` is within 0.05 K of its balance under ``p``."""
    return abs(surface - surface_k(p)) < SETTLED_K


def span_y(p: Planet) -> float:
    """How long the page's course runs: five time constants, rounded up to whole five years, 10 to 50."""
    whole = SPAN_ROUND_Y * math.ceil(SPAN_TAUS * time_constant_y(p) / SPAN_ROUND_Y - 1e-9)
    return min(SPAN_Y[1], max(SPAN_Y[0], whole))


@dataclass(frozen=True)
class Flows:
    """The radiation through a square metre of the earth, W/m², with the ground
    at a temperature and the layer in its own balance over it."""

    #: The sunlight arriving, ``S/4``; sent straight back; kept.
    sun: float
    reflected: float
    absorbed: float
    #: The ground's infrared, ``σT_s⁴``; through the layer to space; taken by the layer.
    ground: float
    window: float
    taken: float
    #: The layer's own, ``εσT_a⁴``, each way.
    air: float
    #: To space: through the window and from the layer.
    out: float


def flows(p: Planet, surface: float) -> Flows:
    """The arrows of the page's drawing for a ground at ``surface`` kelvins."""
    _within(surface, START_RANGE, "the ground is 100 to 450 K")
    eps = emissivity(p)
    ground = SIGMA_W_M2_K4 * surface**4
    air = eps * SIGMA_W_M2_K4 * air_k(surface) ** 4
    window = (1 - eps) * ground
    return Flows(
        sun=p.solar_w_m2 / 4,
        reflected=p.solar_w_m2 * p.albedo / 4,
        absorbed=absorbed_w_m2(p),
        ground=ground,
        window=window,
        taken=eps * ground,
        air=air,
        out=window + air,
    )


def slope_k_y(p: Planet, surface: float) -> float:
    """``dT_s/dt = (Q − (1 − ε/2)·σT_s⁴)/C``, kelvins a year."""
    return (absorbed_w_m2(p) - (1 - emissivity(p) / 2) * SIGMA_W_M2_K4 * surface**4) * YEAR_S / CAPACITY_J_M2_K


def advance(p: Planet, surface: float, h: float = STEP_Y) -> float:
    """One classical Runge–Kutta step of ``h`` years."""
    if not (math.isfinite(h) and 0 < h <= STEP_Y):
        raise ValueError("a step is more than naught and at most 0.05 years")
    a = slope_k_y(p, surface)
    b = slope_k_y(p, surface + h / 2 * a)
    c = slope_k_y(p, surface + h / 2 * b)
    d = slope_k_y(p, surface + h * c)
    return surface + h / 6 * (a + 2 * b + 2 * c + d)


@dataclass(frozen=True)
class Course:
    #: The samples every tenth of a year: years since the change, the ground, K.
    year: tuple[float, ...]
    surface_k: tuple[float, ...]
    #: Where it goes, and the time constant there.
    target_k: float
    tau_y: float


def course(p: Planet, start_k: float) -> Course:
    """The ground from ``start_k`` towards its balance under ``p``, for :func:`span_y` years."""
    _within(start_k, START_RANGE, "the ground starts at 100 to 450 K")
    steps = round(span_y(p) / STEP_Y)
    years, temps = [0.0], [float(start_k)]
    surface = float(start_k)
    for i in range(1, steps + 1):
        surface = advance(p, surface)
        if i % SAMPLE_EVERY == 0:
            years.append(i * STEP_Y)
            temps.append(surface)
    return Course(year=tuple(years), surface_k=tuple(temps), target_k=surface_k(p), tau_y=time_constant_y(p))


@dataclass(frozen=True)
class GreenhouseFigures:
    #: Q, W/m²; the ground without the air and with it in balance, and the layer, K.
    absorbed_w_m2: float
    bare_k: float
    surface_k: float
    air_k: float
    #: T_s − T_e: what the air adds, K.
    greenhouse_k: float
    #: ΔF, W/m²; Δε; the layer's share ε + Δε, and whether it was held to naught or one.
    forcing_w_m2: float
    window_step: float
    emissivity: float
    capped: bool
    #: What the CO₂ (and the water vapour with it) add over 278 ppm, K.
    warming_k: float
    #: G = σT_s⁴ − Q, W/m², and as a share of the ground's radiation.
    effect_w_m2: float
    effect_share: float
    #: λ, W/(m²·K), and τ, years.
    planck_w_m2_k: float
    time_constant_y: float


def figures(p: Planet) -> GreenhouseFigures:
    """The page's numbers for ``p`` in balance."""
    surface = surface_k(p)
    ground = SIGMA_W_M2_K4 * surface**4
    before = replace(p, co2_ppm=CO2_REF_PPM)
    return GreenhouseFigures(
        absorbed_w_m2=absorbed_w_m2(p),
        bare_k=bare_k(p),
        surface_k=surface,
        air_k=air_k(surface),
        greenhouse_k=surface - bare_k(p),
        forcing_w_m2=forcing_w_m2(p),
        window_step=window_step(p),
        emissivity=emissivity(p),
        capped=capped(p),
        warming_k=surface - surface_k(before),
        effect_w_m2=ground - absorbed_w_m2(p),
        effect_share=1 - absorbed_w_m2(p) / ground,
        planck_w_m2_k=planck_w_m2_k(p, surface),
        time_constant_y=time_constant_y(p),
    )
