"""One litre becomes seven hundred (the page ``liquidnitrogen``): flowers dipped in liquid nitrogen, and the gas that comes of it.

**The heat.** A flower is reckoned as water: from 20 °C it cools to 0, freezes, and cools as ice to nitrogen's boiling point,
77.355 K. Each joule it gives off boils nitrogen, 199 kJ a kilogram, and the gas ends as warm as the room.

**The time.** A film of vapour keeps the liquid off the flower, the Leidenfrost effect upside down (:mod:`leidenfrost`). Bromley's formula
gives the heat through it, in the form that Wikipedia's "Leidenfrost effect" states:
``h = C·[k³·ρ_v·g·(ρ_L − ρ_v)·(L + 0.4·c_p·ΔT)/(X·μ·ΔT)]^¼``, the vapour's properties at the film's mean temperature. The petals are a thin
sheet, both faces wet: Berenson's ``C`` = 0.425 and ``X = √(σ/(g·(ρ_L − ρ_v)))``, a level plate's, the same for any size. The stem is a
cylinder: ``C`` = 0.62 and ``X`` its diameter. Because ``X`` and the thickness stand outside the temperature's part, the time to any
temperature is one table for all petals and stems, times a factor (:func:`_pace`). ``h·ΔT`` goes as ``ΔT^¾``, so the flower
reaches 77 K in a finite time.

**The room.** The gas mixes at once with the room's air and drives as much out through the gaps: oxygen falls as ``exp(−V/V_room)``.

**Assumed here:** 8 g of petals a flower and 10 cm of dipped stem; petals and stem are equally warm right through; the bubbles give their extra
warmth back to the liquid as they rise, so that a kilogram of gas costs 199 kJ and no more.

**What it leaves out.** The last moment: a few tens of kelvin above the boiling point the film breaks, the liquid touches, and the rest goes quicker. The
inside of a thick stem, which lags behind its skin. The dissolved sugar and salts, by which sap freezes below 0 °C. The heat through the
vessel's wall, by which nitrogen boils away without a flower too. Radiation. That cold gas is heavy and gathers on the floor.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

KELVIN = 273.15
ROOM_C = 20.0

#: Nitrogen at one atmosphere (NIST's WebBook): it boils, K; the liquid, kg/m³; the heat to boil it, J/kg; the gas just boiled and at 20 °C,
#: kg/m³; the heat that warms the gas to 20 °C, J/kg; the liquid's surface tension, N/m.
BOILS_K = 77.355
LIQUID_KG_M3 = 806.08
BOILING_J_KG = 199_178.0
COLD_GAS_KG_M3 = 4.6121
ROOM_GAS_KG_M3 = 1.1648
WARMING_J_KG = 226_902.0
SURFACE_N_M = 0.0088796

#: The vapour at one atmosphere (NIST): K, density kg/m³, heat capacity J/(kg·K), viscosity Pa·s, conductivity W/(m·K).
VAPOUR: tuple[tuple[float, float, float, float, float], ...] = (
    (77.355, 4.6121, 1123.9, 5.4440e-06, 0.0071876),
    (100.0, 3.4831, 1071.8, 6.9588e-06, 0.0093820),
    (125.0, 2.7594, 1055.2, 8.5585e-06, 0.011738),
    (150.0, 2.2893, 1048.6, 1.0080e-05, 0.014005),
    (175.0, 1.9577, 1045.3, 1.1529e-05, 0.016184),
    (200.0, 1.7107, 1043.5, 1.2911e-05, 0.018280),
)

#: Berenson's constant for a level sheet, Bromley's for a cylinder; the share of the vapour's extra warmth that counts.
SHEET = 0.425
CYLINDER = 0.62
WARMED = 0.4

#: Water: kg/m³, J/(kg·K), the heat of freezing, J/kg. Ice's heat capacity runs straight between IAPWS's two values, J/(kg·K) at K.
WATER_KG_M3 = 1000.0
WATER_J_KG_K = 4184.0
FREEZING_J_KG = 333_550.0
ICE_J_KG_K: tuple[tuple[float, float], tuple[float, float]] = ((100.0, 866.33), (273.15, 2096.7))

#: A flower: its petals, g, and how much of its stem is dipped, m.
PETALS_G = 8.0
DIPPED_M = 0.1

#: Dry air's oxygen, %.
OXYGEN_PCT = 20.95
#: Below so much the air counts as hazardous (OSHA, 29 CFR 1910.146), %.
HAZARD_PCT = 19.5

#: The course's steps: the water's cooling, the ice's. Between the two stands the freezing.
WATER_STEPS = 20
ICE_STEPS = 60

LITRES = (0.3, 10.0)
FLOWERS = (1, 5)
PETAL_MM = (0.1, 1.0)
STEM_MM = (2.0, 6.0)
ROOM_M3 = (5.0, 100.0)
SECONDS = (0.0, 90.0)


@dataclass(frozen=True)
class Setup:
    """The nitrogen, L; the flowers dipped; a petal's and a stem's thickness, mm; the room, m³; the time since the dip, s."""

    litres: float = 1.0
    flowers: int = 1
    petal_mm: float = 0.3
    stem_mm: float = 5.0
    room_m3: float = 30.0
    seconds: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the nitrogen, L,", self.litres, LITRES),
            ("the flowers", self.flowers, FLOWERS),
            ("a petal, mm,", self.petal_mm, PETAL_MM),
            ("a stem, mm,", self.stem_mm, STEM_MM),
            ("the room, m³,", self.room_m3, ROOM_M3),
            ("the time, s,", self.seconds, SECONDS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.flowers != int(self.flowers):
            raise ValueError("a whole number of flowers")


@dataclass(frozen=True)
class Course:
    """A flower's temperatures, °C, the heat given off down to each, J/kg, and when petals and stem are there, s."""

    temperature_c: tuple[float, ...]
    heat_j_kg: tuple[float, ...]
    petals_s: tuple[float, ...]
    stem_s: tuple[float, ...]


@dataclass(frozen=True)
class NitrogenFigures:
    #: Petals and stem at the setup's time, °C, and how much of each is ice.
    petals_c: float
    stem_c: float
    petals_ice: float
    stem_ice: float
    #: When each is frozen through, and when it is as cold as the nitrogen, s.
    petals_through_s: float
    stem_through_s: float
    petals_done_s: float
    stem_done_s: float
    #: The nitrogen boiled by the flowers' heat so far, mL, and its gas at 20 °C, L.
    boiled_ml: float
    gas_l: float
    #: The whole nitrogen as gas, L: just boiled, and at 20 °C; the oxygen then left in the room's air, %.
    cold_gas_l: float
    room_gas_l: float
    oxygen_pct: float
    hazardous: bool
    #: Of all the heat between the liquid and gas at 20 °C, the share that only warms the gas.
    warming_share: float


def _vapour(film_k: float) -> tuple[float, float, float, float]:
    """The vapour's density, heat capacity, viscosity and conductivity, straight between NIST's rows."""
    lo, hi = next(pair for pair in itertools.pairwise(VAPOUR) if film_k <= pair[1][0])
    f = (film_k - lo[0]) / (hi[0] - lo[0])
    density, capacity, viscosity, conductivity = (a + f * (b - a) for a, b in zip(lo[1:], hi[1:], strict=True))
    return density, capacity, viscosity, conductivity


def _film(kelvin: float) -> float:
    """The temperature's part of the film's formula: ``h = C·film·(ΔT·X)^(−¼)``."""
    warmer = kelvin - BOILS_K
    density, capacity, viscosity, conductivity = _vapour(BOILS_K + warmer / 2)
    heat = BOILING_J_KG + WARMED * capacity * warmer
    return (conductivity**3 * density * G * (LIQUID_KG_M3 - density) * heat / viscosity) ** 0.25


def _bubble_m() -> float:
    """The length by which the film over a sheet breaks up into bubbles, ``√(σ/(g·(ρ_L − ρ_v)))``."""
    return math.sqrt(SURFACE_N_M / (G * (LIQUID_KG_M3 - COLD_GAS_KG_M3)))


def _ice_j_kg_k(kelvin: float) -> float:
    (low_k, low), (high_k, high) = ICE_J_KG_K
    return low + (kelvin - low_k) / (high_k - low_k) * (high - low)


def _pace(constant: float, across_m: float, length_m: float) -> float:
    """Mass per wetted area over ``C·X^(−¼)``: what the table's times are to be multiplied by."""
    return WATER_KG_M3 * across_m * length_m**0.25 / constant


def _table() -> tuple[list[float], list[float], list[float]]:
    """Temperature, K, heat given off, J/kg, and time per pace, from 20 °C to nitrogen's boiling point, each step by Simpson's rule."""
    temps, heats, times = [ROOM_C + KELVIN], [0.0], [0.0]
    for step in range(1, WATER_STEPS + 1):
        before = temps[-1]
        now = KELVIN + ROOM_C * (1 - step / WATER_STEPS)
        ends = [WATER_J_KG_K / (_film(k) * (k - BOILS_K) ** 0.75) for k in (before, (before + now) / 2, now)]
        temps.append(now)
        heats.append(heats[-1] + WATER_J_KG_K * (before - now))
        times.append(times[-1] + (before - now) / 6 * (ends[0] + 4 * ends[1] + ends[2]))
    temps.append(KELVIN)
    heats.append(heats[-1] + FREEZING_J_KG)
    times.append(times[-1] + FREEZING_J_KG / (_film(KELVIN) * (KELVIN - BOILS_K) ** 0.75))
    # In u = ΔT^¼ the ice's share stays finite down to ΔT = 0.
    top = (KELVIN - BOILS_K) ** 0.25

    def share(u: float) -> float:
        kelvin = BOILS_K + u**4
        return 4 * _ice_j_kg_k(kelvin) / _film(kelvin)

    width = top / ICE_STEPS
    for step in range(1, ICE_STEPS + 1):
        u = top * (1 - step / ICE_STEPS)
        now = BOILS_K + u**4
        # The heat capacity is a straight line: its mean is exact.
        heats.append(heats[-1] + _ice_j_kg_k((temps[-1] + now) / 2) * (temps[-1] - now))
        times.append(times[-1] + width / 6 * (share(u + width) + 4 * share(u + width / 2) + share(u)))
        temps.append(now)
    return temps, heats, times


def course(s: Setup) -> Course:
    """The dip from its start to its end, whatever the setup's time."""
    temps, heats, times = _table()
    # A petal has half its thickness behind each face, a stem a quarter of its diameter.
    petals = _pace(SHEET, s.petal_mm / 2000, _bubble_m())
    stem = _pace(CYLINDER, s.stem_mm / 4000, s.stem_mm / 1000)
    return Course(
        temperature_c=tuple(k - KELVIN for k in temps),
        heat_j_kg=tuple(heats),
        petals_s=tuple(petals * t for t in times),
        stem_s=tuple(stem * t for t in times),
    )


def _between(times: tuple[float, ...], values: tuple[float, ...], t_s: float) -> float:
    """A course's value at a time, along straight lines; its last one after the end."""
    for k in range(1, len(times)):
        if t_s < times[k]:
            return values[k - 1] + (t_s - times[k - 1]) / (times[k] - times[k - 1]) * (values[k] - values[k - 1])
    return values[-1]


def _ice(heat_j_kg: float) -> float:
    """How much of the water is frozen once it has given off so much."""
    return min(1.0, max(0.0, (heat_j_kg - WATER_J_KG_K * ROOM_C) / FREEZING_J_KG))


def figures(s: Setup, run: Course) -> NitrogenFigures:
    """The page's numbers at the setup's time, read off its course."""
    through = WATER_STEPS + 1
    petals_heat = _between(run.petals_s, run.heat_j_kg, s.seconds)
    stem_heat = _between(run.stem_s, run.heat_j_kg, s.seconds)
    petals_kg = s.flowers * PETALS_G / 1000
    stem_kg = s.flowers * WATER_KG_M3 * math.pi / 4 * (s.stem_mm / 1000) ** 2 * DIPPED_M
    heat = petals_kg * petals_heat + stem_kg * stem_heat
    boiled_kg = heat / BOILING_J_KG
    kg = s.litres * LIQUID_KG_M3 / 1000
    room_gas_m3 = kg / ROOM_GAS_KG_M3
    oxygen = OXYGEN_PCT * math.exp(-room_gas_m3 / s.room_m3)
    return NitrogenFigures(
        petals_c=_between(run.petals_s, run.temperature_c, s.seconds),
        stem_c=_between(run.stem_s, run.temperature_c, s.seconds),
        petals_ice=_ice(petals_heat),
        stem_ice=_ice(stem_heat),
        petals_through_s=run.petals_s[through],
        stem_through_s=run.stem_s[through],
        petals_done_s=run.petals_s[-1],
        stem_done_s=run.stem_s[-1],
        boiled_ml=1e6 * boiled_kg / LIQUID_KG_M3,
        gas_l=1000 * boiled_kg / ROOM_GAS_KG_M3,
        cold_gas_l=1000 * kg / COLD_GAS_KG_M3,
        room_gas_l=1000 * room_gas_m3,
        oxygen_pct=oxygen,
        hazardous=oxygen < HAZARD_PCT,
        warming_share=WARMING_J_KG / (BOILING_J_KG + WARMING_J_KG),
    )
