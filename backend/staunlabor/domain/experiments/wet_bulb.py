"""Why 35 degrees are not 35 degrees (the page ``wetbulb``): a person in hot air, who can only
lose heat by the sweat that evaporates; what runs off cools nothing.

**The heat balance**, whole-body and in watts, as K. G. Fisher, O. K. Leach, R. M. Cottle and
W. L. Kenney write it ("Maximal skin wettedness as a function of environment and metabolic rate
in unacclimated young and older adults (PSU HEAT Project)", *Int. J. Biometeorol.* 69 (2025)
2711, doi:10.1007/s00484-025-02986-5, eqs. 4 to 6), here times the body's surface ``A``. The
sweat has to carry off ``E_req = M + A·(T − T_s)/I``: the heat ``M`` the body makes and what the
air adds through its clothes and the air layer round it, whose insulation is ``I``; colder than
the skin, the air takes heat instead. The most that can evaporate is ``E_max = A·(p_s − p)/R``,
the vapour pressure on the wet skin less the air's, over the resistance ``R``. Their constants,
measured for a T-shirt, shorts and shoes in the hardly moving air of a climate chamber.

**The person.** Their young adults: 1.9 m², 75 kg. 159 W is what the same laboratory measured for
minimal activity (Cottle et al., *J. Appl. Physiol.* 135 (2023) 292: 159 ± 34 W; light
ambulation 260 ± 55 W); the some 90 W seated, a mark on the page's slider, are Fisher et al.'s for
older people at rest. The skin is held at 35 °C, as in S. C. Sherwood and M. Huber's limit
(*PNAS* 107 (2010) 9552), and is wet all over. How much it can sweat, 0.5 L an hour, is assumed;
at their limit Fisher et al.'s young adults at minimal activity sweated 121 to 196 g/(m²·h), 0.23 to
0.37 L an hour on 1.9 m² (their table 2, means).

**The sweat.** A litre (taken as a kilogram) takes the latent heat ``L(T_s)`` with it,
Wikipedia's cubic ("Latent heat"). If the need can be met, the person sweats just that much and
all of it evaporates. If not, the person sweats all they can, and what the air does not take runs
off. The heat that stays warms the body, 2.98 kJ per kilogram and kelvin (J. Vanos et al., *Nat.
Commun.* 14 (2023) 7653, doi:10.1038/s41467-023-43121-5). Where the air holds more vapour than
the skin, water condenses on the skin and warms it: ``E_max`` is then negative.

**The wet-bulb temperature** is Stull's psychrometric equation at sea level, as the drinking bird
solves it (:mod:`drinking_bird`, whose vapour pressure and mixing ratio are used here).

**Against measurement.** D. J. Vecellio, S. T. Wolf, R. M. Cottle and W. L. Kenney (*J. Appl.
Physiol.* 132 (2022) 340) found young adults' limit in humid air of 36 to 40 °C at a wet-bulb
temperature of 30.55 ± 0.98 °C; the model gives 30.0 to 30.6. That is partly luck: Fisher et al.
measured a warmer skin (36.2 and 36.3 °C at 34 and 36 °C), which would raise the limit, and only
71 and 65 % of ``E_max`` evaporating, which lowers it. In hot dry air (43.7 to 49.3 °C) the skin
was wet only by 52 to 55 %, and the model lets the air be a quarter to two thirds more humid than
they measured (:data:`MEASURED`). Their table's relative humidities at 38 and 40 °C stand in each
other's halves (minimal activity and walking swapped: they fit neither the vapour pressures nor
the wet bulbs printed beside them), so the points are drawn from the vapour pressures.

**What it leaves out.** Wind and a fan; the sun and walls warmer than the air; how the skin warms
as the body does; sweat that drips although it could still have evaporated, near the limit; the
breath; age, illness, habituation, thirst. What a body does in the cold: where the air takes more
than ``M``, the model says only that no sweat is needed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.drinking_bird import (
    BETA_G_KG_K,
    EPSILON_G_KG,
    PRESSURE_KPA,
    mixing_ratio_g_kg,
    saturation_kpa,
)

#: A millimetre of mercury, kPa.
MMHG_KPA = 101.325 / 760
#: Fisher et al.'s young adults: skin, m², and mass, kg.
SKIN_M2 = 1.9
MASS_KG = 75.0
#: From skin to air (Fisher et al., after Barker et al. and Wang): the insulation, m²·K/W, and
#: the resistance to vapour, m²·kPa/W (0.13 m²·mmHg/W).
INSULATION = 0.163
VAPOUR_RESISTANCE = 0.13 * MMHG_KPA
#: The body's heat capacity, J/(kg·K) (Vanos et al.).
BODY_J_KG_K = 2980.0

#: The bounds: the air, °C, its humidity, %, the heat made, W, the skin, °C, the most sweat, L/h.
AIR_C = (20.0, 55.0)
HUMIDITY_PCT = (5.0, 100.0)
HEAT_W = (60.0, 400.0)
SKIN_C = (33.0, 39.0)
SWEAT_L_H = (0.1, 1.5)

#: The wet-bulb temperature Sherwood and Huber call the limit, °C.
DEADLY_WET_C = 35.0
#: The wet bulb is sought this far below the air, K, the bracket halved this often.
WET_BRACKET_K = 40.0
WET_HALVINGS = 60

#: Where young adults at minimal activity could just keep their temperature (Fisher et al.,
#: table 2): the air, °C, and its relative humidity, %, from the vapour pressure in mmHg.
MEASURED: tuple[tuple[float, float], ...] = tuple(
    (air, 100 * mmhg * MMHG_KPA / saturation_kpa(air))
    for air, mmhg in ((33.9, 31.7), (36.0, 29.6), (38.1, 29.6), (40.1, 27.6), (43.7, 19.7), (46.4, 16.3), (49.3, 12.2))
)


@dataclass(frozen=True)
class Setup:
    """The air's temperature, °C, and relative humidity, %; the heat the body makes, W; the
    skin's temperature, °C; and the most it can sweat, L/h."""

    air_c: float = 35.0
    humidity_pct: float = 40.0
    heat_w: float = 159.0
    skin_c: float = 35.0
    sweat_l_h: float = 0.5

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the air, °C,", self.air_c, AIR_C),
            ("the relative humidity, %,", self.humidity_pct, HUMIDITY_PCT),
            ("the heat made, W,", self.heat_w, HEAT_W),
            ("the skin, °C,", self.skin_c, SKIN_C),
            ("the most sweat, L/h,", self.sweat_l_h, SWEAT_L_H),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


def wet_bulb_c(air_c: float, vapour_kpa: float) -> float:
    """Where ``r_w − β·(T − T_w)`` is the air's mixing ratio, °C, the bracket halved."""
    target = mixing_ratio_g_kg(vapour_kpa)
    lo, hi = air_c - WET_BRACKET_K, air_c
    for _ in range(WET_HALVINGS):
        mid = (lo + hi) / 2
        if mixing_ratio_g_kg(saturation_kpa(mid)) - BETA_G_KG_K * (air_c - mid) < target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def deadly_pct(air_c: float) -> float | None:
    """The relative humidity, %, at which a wet thermometer shows 35 °C: the same equation
    turned round; ``None`` in air colder than that, where none does."""
    if air_c < DEADLY_WET_C:
        return None
    r = mixing_ratio_g_kg(saturation_kpa(DEADLY_WET_C)) - BETA_G_KG_K * (air_c - DEADLY_WET_C)
    return 100 * PRESSURE_KPA * r / (EPSILON_G_KG + r) / saturation_kpa(air_c)


def latent_j_kg(t_c: float) -> float:
    """What a kilogram of water takes with it as it evaporates at ``t_c``, J."""
    return 1000 * (2500.8 - 2.36 * t_c + 0.0016 * t_c**2 - 0.00006 * t_c**3)


def limit_pct(needed_w: float, sweat_w: float, s: Setup) -> float | None:
    """The most humid air, %, in which the sweat still suffices at this temperature: where
    ``E_max`` is the need, 100 at most; ``None`` where the person cannot sweat that much."""
    if needed_w > sweat_w:
        return None
    vapour = saturation_kpa(s.skin_c) - max(needed_w, 0.0) * VAPOUR_RESISTANCE / SKIN_M2
    return None if vapour < 0 else min(100.0, 100 * vapour / saturation_kpa(s.air_c))


@dataclass(frozen=True)
class WetbulbFigures:
    #: What the wet thermometer shows, °C.
    wet_c: float
    #: The vapour's pressure in the air and on the wet skin, kPa.
    vapour_kpa: float
    skin_kpa: float
    #: What the air adds, W; negative where it takes heat.
    gained_w: float
    #: What the sweat has to carry off, the most the air lets it, and the most there is sweat for, W.
    needed_w: float
    most_w: float
    supply_w: float
    #: What it does carry off, W; negative where water condenses on the skin.
    evaporated_w: float
    #: ``none`` needed; ``enough``; ``damp``: the air takes too little; ``shut``: it takes nothing;
    #: ``dry``: the air would take more, but there is no more sweat.
    kind: str
    #: Sweated, evaporated and run off, L/h.
    sweat_l_h: float
    evaporated_l_h: float
    runs_l_h: float
    #: How fast the body warms at first, K/h.
    warming_k_h: float
    #: The most humid air in which the sweat suffices, and the one with a wet bulb of 35 °C, %.
    limit_pct: float | None
    deadly_pct: float | None


def _kind(needed: float, most: float, supply: float) -> str:
    if needed <= 0:
        return "none"
    if most <= 0:
        return "shut"
    if needed <= min(most, supply):
        return "enough"
    return "damp" if most <= supply else "dry"


def figures(s: Setup) -> WetbulbFigures:
    vapour, skin = s.humidity_pct / 100 * saturation_kpa(s.air_c), saturation_kpa(s.skin_c)
    gained = SKIN_M2 * (s.air_c - s.skin_c) / INSULATION
    needed = s.heat_w + gained
    most = SKIN_M2 * (skin - vapour) / VAPOUR_RESISTANCE
    # A litre an hour, in watts.
    per_litre = latent_j_kg(s.skin_c) / 3600
    supply = s.sweat_l_h * per_litre
    kind = _kind(needed, most, supply)
    evaporated = {"none": 0.0, "enough": needed}.get(kind, min(most, supply))
    sweat = {"none": 0.0, "enough": needed / per_litre}.get(kind, s.sweat_l_h)
    taken = max(0.0, evaporated) / per_litre
    return WetbulbFigures(
        wet_c=wet_bulb_c(s.air_c, vapour),
        vapour_kpa=vapour,
        skin_kpa=skin,
        gained_w=gained,
        needed_w=needed,
        most_w=most,
        supply_w=supply,
        evaporated_w=evaporated,
        kind=kind,
        sweat_l_h=sweat,
        evaporated_l_h=taken,
        runs_l_h=max(0.0, sweat - taken),
        warming_k_h=0.0 if kind == "none" else (needed - evaporated) * 3600 / (MASS_KG * BODY_J_KG_K),
        limit_pct=limit_pct(needed, supply, s),
        deadly_pct=deadly_pct(s.air_c),
    )


def edge(s: Setup) -> tuple[tuple[float, float | None, float | None], ...]:
    """The chart's lines over the air's range, a degree a step: the air, °C, the most humid air
    in which the sweat suffices, and the one with a wet bulb of 35 °C, %."""
    least, most = AIR_C
    airs = [least + i for i in range(math.floor(most - least) + 1)]
    at = [figures(replace(s, air_c=air)) for air in airs]
    return tuple((air, f.limit_pct, f.deadly_pct) for air, f in zip(airs, at, strict=True))
