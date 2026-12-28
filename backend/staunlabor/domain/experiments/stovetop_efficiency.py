"""The lid on the pot (the page ``potlid``): two equal pots of water on two equal hobs, one with a lid, brought to a temperature and kept there.

**What leaves an open pot** (:func:`losses`). Water evaporates from the surface, ``Φ = L·A·h_m·(ϱ_v − ϱ_v,∞)``, with S. M. Bower and
J. R. Saylor's ``Sh = 0.230·Sc^(1/3)·Ra^0.321`` for warm water under still air (*Int. J. Heat Mass Transfer* 52 (2009) 3055), ``Ra`` taken from
the densities of the moist air at the surface and in the room. The same air carries heat away: the same formula with Prandtl's number for
Schmidt's, by the likeness of heat and mass transfer (ours). The surface radiates. The wall loses heat to the air that rises along it
(Churchill and Chu's formula for an upright plate) and a little by radiation, whatever is on top.

**What leaves a covered pot.** The lid, as warm as the water, warms the air above it by the same formula, now without vapour, and radiates like polished
steel. Of the open pot's vapour one hundredth escapes: a lid cut the loss of water by 97 to 99 % and more in the measurements that O. E. Opadokun reports
(*The impact of pot lids on household energy use*, thesis, Iowa State University, 2019).

**The hob** (:func:`course`). It gives all it has until the water is as warm as asked, then just what the pot loses. A pot that loses as much as the hob
gives stays below that for good.

**Beside the measurements** (Opadokun, the hob's heat taken at the 83 % she assumes): 2.79 litres from 20 to 90 °C in 1189 s without and 1050 s with a lid;
at 90 °C, 718 W without and 180 W with a lid in a pot 28 cm across.

**Assumed here:** a room of 20 °C and 50 % humidity, water of 20 °C, the hundredth, a polished pot, a wall as warm as the water up to the rim.

**What it leaves out.** Boiling: once steam bubbles through the water, what the hob gives beyond the losses leaves as steam, lid or no lid, so the
page ends at 98 °C. The evaporation formula was measured on tap water of 43 °C and cooler, and is carried on here to 98 °C; that so much
vapour streams off that it pushes itself along, that the surface is a little cooler than the water, and that the rim shelters it, are not in it.
The pot's own warming, its base, food, salt, draught, an extractor hood; and what the hob itself wastes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.boiled_egg import ANTOINE_A, ANTOINE_B, ANTOINE_C, MMHG_PA

KELVIN = 273.15
#: The room, °C and its relative humidity; the water at the start, °C; the air's pressure, Pa.
ROOM_C = 20.0
ROOM_HUMIDITY = 0.5
START_C = 20.0
AIR_PA = 101325.0

#: Dry air's and water vapour's gas constants, J/(kg·K).
AIR_J_KG_K = 287.05
VAPOUR_J_KG_K = 461.5
#: Air at 60 °C, about the middle between simmering water and the room (Çengel and Cimbala's table A-9).
AIR_W_MK = 0.02808
AIR_M2_S = 1.896e-5
AIR_PRANDTL = 0.7202
G_M_S2 = 9.81

#: Bower and Saylor's Sh = B·Sc^(1/3)·Ra^n, and their Schmidt number for vapour in air.
SHERWOOD_B = 0.230
SHERWOOD_N = 0.321
SCHMIDT = 0.60
#: What a kilogram of water takes with it, J: a line through the table's 40 and 90 °C.
LATENT_40_J_KG = 2.407e6
LATENT_FALL_J_KG_K = 2480.0
#: Water's heat, J/(kg·K), and its density, kg/L: a litre is taken as a kilogram.
WATER_J_KG_K = 4184.0
WATER_KG_L = 1.0

SIGMA = 5.670374419e-8
#: How well water and polished stainless steel radiate.
WATER_EMISSIVITY = 0.95
STEEL_EMISSIVITY = 0.075
#: The part of the open pot's vapour that escapes from under the lid.
LEAK = 0.01

#: The time followed, min, and a step of it, s.
END_MIN = 90.0
STEP_S = 30.0
STEPS = 180

HOLD_C = (40.0, 98.0)
DIAMETER_CM = (16.0, 30.0)
HEIGHT_CM = (8.0, 25.0)
FILL_PCT = (50.0, 90.0)
HEAT_W = (300.0, 2500.0)
MINUTES = (0.0, END_MIN)


@dataclass(frozen=True)
class Setup:
    """The temperature the water is kept at, °C; the pot's width and height, cm, and how full it is, %; the most heat the hob brings into the
    pot, W; the time, min."""

    hold_c: float = 90.0
    diameter_cm: float = 20.0
    height_cm: float = 12.0
    fill_pct: float = 75.0
    heat_w: float = 1250.0
    minutes: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the water, °C,", self.hold_c, HOLD_C),
            ("the pot's width, cm,", self.diameter_cm, DIAMETER_CM),
            ("the pot's height, cm,", self.height_cm, HEIGHT_CM),
            ("the filling, %,", self.fill_pct, FILL_PCT),
            ("the hob, W,", self.heat_w, HEAT_W),
            ("the time, min,", self.minutes, MINUTES),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Losses:
    """What a pot loses, W: with the water that evaporates, from the water's surface or the lid, and from the wall."""

    vapour: float
    top: float
    wall: float


@dataclass(frozen=True)
class Course:
    """One pot at every step's end: the water, °C; the heat put in so far, Wh; the water lost so far, g. And when it is as warm as asked, s."""

    water_c: tuple[float, ...]
    heat_wh: tuple[float, ...]
    lost_g: tuple[float, ...]
    reach_s: float | None


@dataclass(frozen=True)
class PotNow:
    """One pot at the setup's time: the water, °C; the hob's heat just now, W; the heat put in, Wh, and the water lost, g, so far."""

    water_c: float
    heat_w: float
    heat_wh: float
    lost_g: float
    reach_s: float | None


@dataclass(frozen=True)
class PotlidFigures:
    """The two pots now, what each loses at the temperature asked for, how many times as much the open one does, and the litres at the start."""

    open: PotNow
    covered: PotNow
    open_losses: Losses
    covered_losses: Losses
    times: float
    litres: float


def vapour_pressure_pa(t_c: float) -> float:
    """What water vapour presses with over water of this temperature: Antoine's formula."""
    return MMHG_PA * 10 ** (ANTOINE_A - ANTOINE_B / (ANTOINE_C + t_c))


def latent_j_kg(t_c: float) -> float:
    """What a kilogram of water takes with it as it evaporates."""
    return LATENT_40_J_KG - LATENT_FALL_J_KG_K * (t_c - 40)


def _vapour_kg_m3(pressure_pa: float, t_c: float) -> float:
    return pressure_pa / (VAPOUR_J_KG_K * (t_c + KELVIN))


def _moist_kg_m3(vapour_pa: float, t_c: float) -> float:
    """Air at the room's pressure of which so much is vapour."""
    return (AIR_PA - vapour_pa) / (AIR_J_KG_K * (t_c + KELVIN)) + _vapour_kg_m3(vapour_pa, t_c)


def _rises(near_kg_m3: float, width_m: float, number: float) -> float:
    """Bower and Saylor's Sherwood number (with Schmidt's number), or Nusselt's (with Prandtl's), over a level surface."""
    far = _moist_kg_m3(ROOM_HUMIDITY * vapour_pressure_pa(ROOM_C), ROOM_C)
    lighter = max(0.0, far - near_kg_m3) / ((far + near_kg_m3) / 2)
    rayleigh = G_M_S2 * lighter * width_m**3 * AIR_PRANDTL / AIR_M2_S**2
    return SHERWOOD_B * number ** (1 / 3) * rayleigh**SHERWOOD_N


def _wall_w_m2k(t_c: float, height_m: float) -> float:
    """Churchill and Chu's coefficient for the air that rises along the wall."""
    middle_k = (t_c + ROOM_C) / 2 + KELVIN
    rayleigh = G_M_S2 * max(0.0, t_c - ROOM_C) / middle_k * height_m**3 * AIR_PRANDTL / AIR_M2_S**2
    falls = (1 + (0.492 / AIR_PRANDTL) ** (9 / 16)) ** (8 / 27)
    return AIR_W_MK / height_m * (0.825 + 0.387 * rayleigh ** (1 / 6) / falls) ** 2


def losses(s: Setup, t_c: float, lid: bool) -> Losses:
    """What the pot loses while its water has this temperature."""
    width, height = s.diameter_cm / 100, s.height_cm / 100
    mouth = math.pi * width**2 / 4
    warmer = t_c - ROOM_C
    rays = SIGMA * ((t_c + KELVIN) ** 4 - (ROOM_C + KELVIN) ** 4)
    pressure = vapour_pressure_pa(t_c)
    near = _moist_kg_m3(pressure, t_c)
    sherwood = _rises(near, width, SCHMIDT)
    room = _vapour_kg_m3(ROOM_HUMIDITY * vapour_pressure_pa(ROOM_C), ROOM_C)
    speed = sherwood * AIR_M2_S / SCHMIDT / width
    vapour = latent_j_kg(t_c) * mouth * speed * (_vapour_kg_m3(pressure, t_c) - room)
    emissivity = STEEL_EMISSIVITY if lid else WATER_EMISSIVITY
    nusselt = _rises(_moist_kg_m3(0.0, t_c) if lid else near, width, AIR_PRANDTL)
    return Losses(
        vapour=vapour * (LEAK if lid else 1.0),
        top=mouth * (nusselt * AIR_W_MK / width * warmer + emissivity * rays),
        wall=math.pi * width * height * (_wall_w_m2k(t_c, height) * warmer + STEEL_EMISSIVITY * rays),
    )


def total_w(lost: Losses) -> float:
    """All that a pot loses, and so what the hob must bring to keep it warm."""
    return lost.vapour + lost.top + lost.wall


def litres(s: Setup) -> float:
    """The water at the start."""
    return math.pi * s.diameter_cm**2 / 4 * s.height_cm / 1000 * s.fill_pct / 100


def course(s: Setup, lid: bool) -> Course:
    """The ninety minutes of one pot, whatever the setup's time: each step with the loss at its middle, and split where the water is warm enough."""
    kept = losses(s, s.hold_c, lid)
    keeps_w = total_w(kept)
    kept_kg_s = kept.vapour / latent_j_kg(s.hold_c)
    kg, t_c = litres(s) * WATER_KG_L, START_C
    temps, heats, lost = [t_c], [0.0], [0.0]
    reach: float | None = None
    for step in range(STEPS):
        per_s = 1 / (kg * WATER_J_KG_K)
        half = t_c + (s.heat_w - total_w(losses(s, t_c, lid))) * per_s * STEP_S / 2
        middle = min(half, s.hold_c)
        during = losses(s, middle, lid)
        rise = (s.heat_w - total_w(during)) * per_s * STEP_S
        # The part of the step in which the water still warms up.
        warming = min(1.0, (s.hold_c - t_c) / rise) if rise > 0 else 1.0
        if warming < 1 and reach is None:
            reach = (step + warming) * STEP_S
        t_c = s.hold_c if warming < 1 else t_c + rise
        joules = (s.heat_w * warming + keeps_w * (1 - warming)) * STEP_S
        gone = (during.vapour / latent_j_kg(middle) * warming + kept_kg_s * (1 - warming)) * STEP_S
        kg -= gone
        temps.append(t_c)
        heats.append(heats[-1] + joules / 3600)
        lost.append(lost[-1] + 1000 * gone)
    return Course(water_c=tuple(temps), heat_wh=tuple(heats), lost_g=tuple(lost), reach_s=reach)


def _between(values: tuple[float, ...], minutes: float) -> float:
    """A course's value at a time, along straight lines over the steps."""
    at = minutes * 60 / STEP_S
    k = min(STEPS - 1, int(at))
    return values[k] + (at - k) * (values[k + 1] - values[k])


def _now(s: Setup, run: Course, keeps_w: float) -> PotNow:
    kept = run.reach_s is not None and s.minutes * 60 >= run.reach_s
    return PotNow(
        water_c=s.hold_c if kept else _between(run.water_c, s.minutes),
        heat_w=keeps_w if kept else s.heat_w,
        heat_wh=_between(run.heat_wh, s.minutes),
        lost_g=_between(run.lost_g, s.minutes),
        reach_s=run.reach_s,
    )


def figures(s: Setup, uncovered: Course, covered: Course) -> PotlidFigures:
    """The page's numbers at the setup's time, read off the two courses."""
    without, under = losses(s, s.hold_c, lid=False), losses(s, s.hold_c, lid=True)
    return PotlidFigures(
        open=_now(s, uncovered, total_w(without)),
        covered=_now(s, covered, total_w(under)),
        open_losses=without,
        covered_losses=under,
        times=total_w(without) / total_w(under),
        litres=litres(s),
    )
