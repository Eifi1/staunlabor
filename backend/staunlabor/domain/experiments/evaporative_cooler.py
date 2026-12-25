"""Cooling without power (the page ``claycooler``): two clay pots, wet sand between them, a wet cloth on top.

**What it models.** A pot-in-pot cooler as D. Rehman, E. McGarrigle, L. Glicksman and E. Verploegen describe it ("A heat and
mass transport model of clay pot evaporative coolers for vegetable storage", *Int. J. Heat Mass Transf.* 162 (2020) 120270,
doi:10.1016/j.ijheatmasstransfer.2020.120270): nested upright cylinders with the sizes and materials of their table 1, water
that evaporates from the outer pot's side and from the cloth, driven by the vapour's concentration at the wet surface over
the air's (their eq. 4), and a mass transfer coefficient from the heat transfer's by Chilton and Colburn's analogy
(their eq. 5). The bottom exchanges nothing.

**What is simpler here.** Clay, sand and cloth are one body of one temperature; theirs are five. The heat transfer is
Churchill and Bernstein's for a cylinder across the wind (:func:`wind_chill.nusselt`), used for side and cloth alike, and
walls and sky are as warm as the air; theirs adds the air that rises by itself, a room and its hot roof. What lies inside, 3 kg taken as water,
trades heat with the inner pot through an assumed 8 W/(m²·K). So this pot comes nearer to the wet bulb than theirs
(their figure 10: some 0.64 of the way at 1 m/s) and than the pots measured in Mali.

**The end of the cooling.** While there is water the pot settles where the heat that reaches it is just what the
evaporating water takes, :func:`_settled_c`. Were there no radiation, the heat transfer coefficient would stand on both sides
and drop out: the pot would be as cold in a breeze as in a gale, close to the wet bulb. The radiation does not grow with
the wind, so wind brings the pot nearer to it.

**In time** (:func:`track`): two bodies, the pot and what lies in it, by Runge and Kutta's fourth-order rule, a minute a step,
from air-warm, with one filling of water. Once it is gone nothing evaporates, and both warm up to the air's temperature.

**What it leaves out.** Day and night, sun, the drying sand that lets go of its last water more slowly, dry patches, the
opening of the lid, the rising of cool or damp air by itself in a calm, and what the vegetables breathe out.

The wet bulb and the latent heat are :mod:`wet_bulb`'s, the vapour pressure :mod:`drinking_bird`'s.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.drinking_bird import KELVIN, saturation_kpa
from staunlabor.domain.experiments.wet_bulb import latent_j_kg, wet_bulb_c
from staunlabor.domain.experiments.wind_chill import SIGMA, nusselt

#: The pots (Rehman et al., table 1): radius and height, m, of the hollow inside, the inner pot, the sand and the outer pot.
HOLLOW_M = (0.105, 0.160)
INNER_M = (0.120, 0.190)
SAND_M = (0.160, 0.270)
OUTER_M = (0.175, 0.300)
#: Density, kg/m³, times heat capacity, J/(kg·K), of the inner pot, the wet sand and the outer pot (the same table).
INNER_J_M3K = 2250.0 * 900.0
SAND_J_M3K = 2057.0 * 1533.0
OUTER_J_M3K = 2250.0 * 2423.0
#: The outer pot's emissivity (the same table; its cloth has 0.770).
EMISSIVITY = 0.775

#: The air (the same table): conductivity, W/(m·K), heat capacity, J/(kg·K), density, kg/m³; its viscosity at 20 °C, Pa·s,
#: and how fast vapour spreads in it at 25 °C, m²/s (Wikipedia, "Viscosity" and "Mass diffusivity").
AIR_W_MK = 0.0257
AIR_J_KGK = 1007.0
AIR_KG_M3 = 1.2
AIR_PA_S = 1.82e-5
VAPOUR_M2_S = 2.6e-5
#: The gas constant, J/(mol·K), and a mole of water, kg.
GAS_J_MOLK = 8.314462618
WATER_KG_MOL = 0.018015

#: What lies inside: 3 kg, taken as water, 4186 J/(kg·K); how it trades heat with the pot, W/(m²·K), assumed.
FOOD_KG = 3.0
FOOD_J_KGK = 4186.0
INSIDE_W_M2K = 8.0

#: The bounds: the air, °C, its humidity, %, the wind, m/s, and the water poured in, L.
AIR_C = (15.0, 45.0)
HUMIDITY_PCT = (5.0, 95.0)
WIND_M_S = (0.2, 5.0)
WATER_L = (0.5, 4.0)

#: The settled pot is sought this far below the air, K, the bracket halved this often.
BRACKET_K = 40.0
HALVINGS = 60
#: The film: so many hours, a step in seconds, a sample every so many steps.
HOURS = 48
STEP_S = 60.0
STEPS_A_SAMPLE = 10
#: Under so many degrees of cooling the page calls the air too damp; within so many the food counts as cold.
LITTLE_K = 3.0
NEAR_K = 0.5


def _cylinder_m3(size: tuple[float, float]) -> float:
    return math.pi * size[0] ** 2 * size[1]


#: The wet surface, m²: the outer pot's side and the cloth on top; and the hollow's surface.
WET_M2 = 2 * math.pi * OUTER_M[0] * OUTER_M[1] + math.pi * OUTER_M[0] ** 2
HOLLOW_M2 = 2 * math.pi * HOLLOW_M[0] * HOLLOW_M[1] + 2 * math.pi * HOLLOW_M[0] ** 2
#: What warms the pots and the sand by a degree, J/K, each layer the cylinder round it less the one inside; and the food.
POT_J_K = (
    INNER_J_M3K * (_cylinder_m3(INNER_M) - _cylinder_m3(HOLLOW_M))
    + SAND_J_M3K * (_cylinder_m3(SAND_M) - _cylinder_m3(INNER_M))
    + OUTER_J_M3K * (_cylinder_m3(OUTER_M) - _cylinder_m3(SAND_M))
)
FOOD_J_K = FOOD_KG * FOOD_J_KGK
#: Prandtl's number of the air, and Lewis's: how much faster heat spreads in it than vapour.
PRANDTL = AIR_PA_S * AIR_J_KGK / AIR_W_MK
LEWIS = AIR_W_MK / (AIR_KG_M3 * AIR_J_KGK) / VAPOUR_M2_S


@dataclass(frozen=True)
class Setup:
    """The air's temperature, °C, and relative humidity, %; the wind on the pot, m/s; the water poured on the sand, L."""

    air_c: float = 38.0
    humidity_pct: float = 15.0
    wind_m_s: float = 0.5
    water_l: float = 2.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the air, °C,", self.air_c, AIR_C),
            ("the relative humidity, %,", self.humidity_pct, HUMIDITY_PCT),
            ("the wind, m/s,", self.wind_m_s, WIND_M_S),
            ("the water, L,", self.water_l, WATER_L),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


def convection_w_m2k(wind_m_s: float) -> float:
    """What the wind brings to a square metre for each degree, W/(m²·K): Churchill and Bernstein's ``Nu·k/D``."""
    across = 2 * OUTER_M[0]
    return nusselt(wind_m_s * across * AIR_KG_M3 / AIR_PA_S, PRANDTL) * AIR_W_MK / across


def _vapour_kg_m3(t_c: float, share: float) -> float:
    """The vapour in a cubic metre of air at ``t_c`` with this share of the most it can hold, kg."""
    return share * 1000 * saturation_kpa(t_c) * WATER_KG_MOL / (GAS_J_MOLK * (t_c + KELVIN))


def _evaporation_kg_s(pot_c: float, s: Setup, h: float) -> float:
    """The water that leaves the wet surface at ``pot_c``, kg/s; never less than none."""
    through = h / (AIR_KG_M3 * AIR_J_KGK * LEWIS ** (2 / 3))
    return max(0.0, WET_M2 * through * (_vapour_kg_m3(pot_c, 1.0) - _vapour_kg_m3(s.air_c, s.humidity_pct / 100)))


def _from_walls_w(pot_c: float, air_c: float) -> float:
    """What walls as warm as the air radiate to the pot beyond what it radiates back, W."""
    return EMISSIVITY * SIGMA * WET_M2 * ((air_c + KELVIN) ** 4 - (pot_c + KELVIN) ** 4)


def _settled_c(s: Setup, h: float) -> float:
    """Where the pot stays while it is wet, °C: the heat that comes in is what the evaporating water takes."""
    lo, hi = s.air_c - BRACKET_K, s.air_c
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        gained = WET_M2 * h * (s.air_c - mid) + _from_walls_w(mid, s.air_c)
        if _evaporation_kg_s(mid, s, h) * latent_j_kg(mid) > gained:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class ClaycoolerFigures:
    #: What a wet thermometer shows, and where the pot settles while it is wet, °C.
    wet_c: float
    pot_c: float
    #: How far below the air that is, K, and as a share of the way to the wet bulb.
    drop_k: float
    share: float
    #: The heat that reaches the settled pot, W: from the air that streams past and from the walls around.
    air_w: float
    walls_w: float
    #: The water it takes in a day, L.
    litres_a_day: float


def figures(s: Setup) -> ClaycoolerFigures:
    h = convection_w_m2k(s.wind_m_s)
    wet = wet_bulb_c(s.air_c, s.humidity_pct / 100 * saturation_kpa(s.air_c))
    pot = _settled_c(s, h)
    return ClaycoolerFigures(
        wet_c=wet,
        pot_c=pot,
        drop_k=s.air_c - pot,
        share=(s.air_c - pot) / (s.air_c - wet),
        air_w=WET_M2 * h * (s.air_c - pot),
        walls_w=_from_walls_w(pot, s.air_c),
        litres_a_day=_evaporation_kg_s(pot, s, h) * 86_400,
    )


@dataclass(frozen=True)
class Sample:
    """A moment of the film: the hour, the pot and what lies in it, °C, and the water left, L."""

    t_h: float
    pot_c: float
    food_c: float
    water_l: float


@dataclass(frozen=True)
class Track:
    samples: tuple[Sample, ...]
    #: When the water is gone, h; ``None`` where it outlasts the film.
    dry_h: float | None
    #: The coldest the food gets, °C.
    coldest_c: float


def _step(pot: float, food: float, left_kg: float, s: Setup, h: float) -> tuple[float, float, float]:
    """One step of the two bodies: the pot, the food, °C, and the water evaporated, kg, no more than is left."""

    def rates(p: float, f: float, wet: float) -> tuple[float, float, float]:
        inward = INSIDE_W_M2K * HOLLOW_M2 * (f - p)
        lost = wet * _evaporation_kg_s(p, s, h)
        gained = WET_M2 * h * (s.air_c - p) + _from_walls_w(p, s.air_c) + inward
        return (gained - lost * latent_j_kg(p)) / POT_J_K, -inward / FOOD_J_K, lost

    # In the step in which the water runs out, the surface is wet for the share of it that the water lasts.
    wet = min(1.0, left_kg / max(1e-12, STEP_S * _evaporation_kg_s(pot, s, h)))
    a = rates(pot, food, wet)
    b = rates(pot + STEP_S / 2 * a[0], food + STEP_S / 2 * a[1], wet)
    c = rates(pot + STEP_S / 2 * b[0], food + STEP_S / 2 * b[1], wet)
    d = rates(pot + STEP_S * c[0], food + STEP_S * c[1], wet)
    mean = [STEP_S / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) for i in range(3)]
    # A step that the water does not last through takes all of it.
    return pot + mean[0], food + mean[1], left_kg if wet < 1 else min(left_kg, mean[2])


def track(s: Setup) -> Track:
    """The pot and the food from air-warm over 48 hours with one filling of water, a sample every ten minutes."""
    h = convection_w_m2k(s.wind_m_s)
    pot, food, water = s.air_c, s.air_c, s.water_l
    samples = [Sample(0.0, pot, food, water)]
    dry: float | None = None
    coldest = food
    for k in range(1, round(HOURS * 3600 / STEP_S) + 1):
        pot, food, gone = _step(pot, food, water, s, h)
        water = max(0.0, water - gone)
        coldest = min(coldest, food)
        if dry is None and water <= 0:
            dry = k * STEP_S / 3600
        if k % STEPS_A_SAMPLE == 0:
            samples.append(Sample(k * STEP_S / 3600, pot, food, water))
    return Track(tuple(samples), dry, coldest)


def phase(f: ClaycoolerFigures, now: Sample) -> str:
    """What the page says of a moment: ``dry``; ``damp``: the air lets the pot cool by less than three degrees; ``cooling``
    while the food is on its way; ``cold`` once it is within half a degree of where the wet pot stays."""
    if now.water_l <= 0:
        return "dry"
    if f.drop_k < LITTLE_K:
        return "damp"
    return "cooling" if now.food_c - f.pot_c > NEAR_K else "cold"


def by_humidity(s: Setup) -> tuple[tuple[float, float, float], ...]:
    """The chart of the trick at this air temperature and wind: the humidity, %, five a step, the pot and the wet bulb, °C."""
    least, most = HUMIDITY_PCT
    airs = [least + 5 * i for i in range(round((most - least) / 5) + 1)]
    at = [figures(Setup(s.air_c, pct, s.wind_m_s, s.water_l)) for pct in airs]
    return tuple((pct, f.pot_c, f.wet_c) for pct, f in zip(airs, at, strict=True))
