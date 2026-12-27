"""A spray can growing cold (the page ``spraycan``): how much heat the propellant takes to evaporate, how far the can cools while it
sprays, and why it stops at a temperature of its own.

**What is in the can.** A gas under pressure so high that most of it is liquid, with its own vapour above: a gas duster holds nothing
else (Wikipedia, "Gas duster", "Aerosol spray dispenser": "As gas escapes, it is immediately replaced by evaporating liquid"). Three
such gases, each by the NIST Chemistry WebBook's saturation table (:data:`TABLE`), every 5 °C from -30 to 30; between the rows pressure
and vapour density run straight in their logarithm over ``1/T``, the rest straight in ``T``.

**The balance** (:func:`run`). Can and contents have one temperature. Liquid and vapour together always fill the can's volume, so the
mass left and the temperature say how much of each there is (:func:`_split`). Each step what leaves takes its enthalpy with it, as
vapour from the top or as liquid through the dip tube, and the air gives ``K·(T_air - T)`` back; the temperature is the one at which
the energy left fits the mass left (:func:`_settle`). That is the open system's first law and holds ``L·Δm = C·ΔT`` within it. With
vapour let out nearly every gram has to evaporate first; with liquid let out only as much as fills the room it leaves.

**The flow** (:func:`_drive`). So many grams a second at 20 °C, by the valve; from there it follows the pressure as through a nozzle:
vapour by Saint-Venant and Wantzel, at the speed of sound above some 1.7 times the air's pressure (Wikipedia, "Choked flow"), liquid by
the root of density times excess pressure. At the boiling point the pressure is the air's, and nothing drives the vapour out any more.

**Assumed**: a can of half a litre, 85 g of steel (a stove canister's, weighed by Jerry Adams) at his 0.49 J/(g·K), 0.04 m² of
surface, and 10 W/(m²·K) to the air, the low end of what Wikipedia gives for air.

**What it leaves out.** That the liquid's surface cools first and the can is coldest where liquid touches it; the warmth of a hand and
of moisture settling on the can; anything dissolved in the propellant, and mixtures, whose lighter part leaves first. Adams measured a
canister of butane under a stove (Backpacking Light, 2017): it cooled by 4 °C, less than half of what the evaporated grams alone would
make it, and he could not easily say why. So this model's temperatures are rather too low.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass
from typing import NamedTuple

ZERO_K = 273.15
AIR_BAR = 1.01325

#: The can: its volume, L, its steel, g and J/(g·K), and what the air gives it for each degree it is colder, W/K.
CAN_L = 0.5
STEEL_G = 85.0
STEEL_J_GK = 0.49
AIR_W_K = 10.0 * 0.04

#: The clock's end, one step of the balance, and how many steps lie between two samples.
END_S = 60.0
STEP_S = 0.05
STEPS_PER_SAMPLE = 10

#: What the page's sliders reach: the filling, g, the valve's flow at 20 °C, g/s, the room, °C.
FILL_G = (30.0, 250.0)
FLOW_G_S = (0.2, 1.5)
ROOM_C = (5.0, 30.0)

#: The flow is given at this temperature, °C.
FLOW_AT_C = 20.0

#: NIST Chemistry WebBook, "Thermophysical Properties of Fluid Systems", saturation: °C; bar; liquid's kg/m³ and kJ/kg; vapour's.
TABLE: dict[str, tuple[tuple[float, float, float, float, float, float], ...]] = {
    "butane": (
        (-30.0, 0.2821, 631.89, 132.52, 0.82463, 543.01),
        (-25.0, 0.35909, 626.84, 143.51, 1.0319, 549.98),
        (-20.0, 0.45213, 621.73, 154.6, 1.2782, 556.98),
        (-15.0, 0.56346, 616.57, 165.79, 1.5684, 564.02),
        (-10.0, 0.69552, 611.35, 177.08, 1.9078, 571.08),
        (-5.0, 0.85089, 606.08, 188.48, 2.302, 578.17),
        (0.0, 1.0323, 600.73, 200.0, 2.7567, 585.27),
        (5.0, 1.2425, 595.32, 211.64, 3.2783, 592.39),
        (10.0, 1.4845, 589.83, 223.4, 3.8734, 599.53),
        (15.0, 1.7615, 584.25, 235.28, 4.549, 606.66),
        (20.0, 2.0765, 578.59, 247.3, 5.3126, 613.8),
        (25.0, 2.4329, 572.83, 259.46, 6.1722, 620.94),
        (30.0, 2.8341, 566.98, 271.76, 7.1366, 628.06),
    ),
    "isobutane": (
        (-30.0, 0.46622, 613.61, 133.68, 1.3729, 514.4),
        (-25.0, 0.58427, 608.27, 144.43, 1.6931, 520.99),
        (-20.0, 0.72477, 602.88, 155.3, 2.0687, 527.61),
        (-15.0, 0.89053, 597.41, 166.29, 2.506, 534.26),
        (-10.0, 1.0845, 591.88, 177.4, 3.0117, 540.93),
        (-5.0, 1.3098, 586.27, 188.63, 3.5928, 547.63),
        (0.0, 1.5696, 580.58, 200.0, 4.257, 554.34),
        (5.0, 1.8672, 574.8, 211.5, 5.0121, 561.06),
        (10.0, 2.2061, 568.92, 223.15, 5.867, 567.78),
        (15.0, 2.5899, 562.95, 234.94, 6.8308, 574.5),
        (20.0, 3.0222, 556.86, 246.88, 7.9134, 581.21),
        (25.0, 3.5067, 550.65, 258.98, 9.1258, 587.9),
        (30.0, 4.0472, 544.31, 271.24, 10.48, 594.57),
    ),
    "r134a": (
        (-30.0, 0.84378, 1388.4, 160.79, 4.4259, 380.32),
        (-25.0, 1.064, 1373.4, 167.19, 5.5059, 383.45),
        (-20.0, 1.3273, 1358.3, 173.64, 6.7845, 386.55),
        (-15.0, 1.6394, 1342.8, 180.14, 8.287, 389.63),
        (-10.0, 2.006, 1327.1, 186.7, 10.041, 392.66),
        (-5.0, 2.4334, 1311.1, 193.32, 12.077, 395.66),
        (0.0, 2.928, 1294.8, 200.0, 14.428, 398.6),
        (5.0, 3.4966, 1278.1, 206.75, 17.131, 401.49),
        (10.0, 4.1461, 1261.0, 213.58, 20.226, 404.32),
        (15.0, 4.8837, 1243.4, 220.48, 23.758, 407.07),
        (20.0, 5.7171, 1225.3, 227.47, 27.78, 409.75),
        (25.0, 6.6538, 1206.7, 234.55, 32.35, 412.33),
        (30.0, 7.702, 1187.5, 241.72, 37.535, 414.82),
    ),
}

#: The vapour's ratio of heat capacities, ``c_p/c_v`` at 0 °C, from the same tables.
GAMMA = {"butane": 1.119, "isobutane": 1.130, "r134a": 1.179}


@dataclass(frozen=True)
class Can:
    gas: str = "isobutane"
    #: What leaves: the vapour above the liquid, or the liquid through the dip tube.
    tap: str = "vapour"
    fill_g: float = 100.0
    flow_g_s: float = 1.0
    room_c: float = 20.0

    def __post_init__(self) -> None:
        if self.gas not in TABLE:
            raise ValueError("the can holds butane, isobutane or r134a")
        if self.tap not in ("vapour", "liquid"):
            raise ValueError("vapour or liquid leaves the can")
        if not FILL_G[0] <= self.fill_g <= FILL_G[1]:
            raise ValueError("the can holds 30 to 250 g")
        if not FLOW_G_S[0] <= self.flow_g_s <= FLOW_G_S[1]:
            raise ValueError("the valve lets out 0.2 to 1.5 g/s")
        if not ROOM_C[0] <= self.room_c <= ROOM_C[1]:
            raise ValueError("the room is at 5 to 30 °C")


class _State(NamedTuple):
    """The propellant where liquid and vapour stand together: bar, kg/m³ (or g/L) and kJ/kg (or J/g), liquid and vapour."""

    bar: float
    liquid_rho: float
    liquid_h: float
    vapour_rho: float
    vapour_h: float


def _saturated(gas: str, t_c: float) -> _State:
    rows = TABLE[gas]
    k = min(max(bisect_right(rows, t_c, key=lambda row: row[0]), 1), len(rows) - 1)
    a, b = rows[k - 1], rows[k]
    share = (t_c - a[0]) / (b[0] - a[0])
    # Straight over 1/T: the same share, stretched by the ratio of the absolute temperatures.
    over = share * (b[0] + ZERO_K) / (t_c + ZERO_K)

    def curved(i: int) -> float:
        return a[i] * math.exp(over * math.log(b[i] / a[i]))

    def straight(i: int) -> float:
        return a[i] + share * (b[i] - a[i])

    return _State(curved(1), straight(2), straight(3), curved(4), straight(5))


def boiling_c(gas: str) -> float:
    """Where the vapour's pressure is the air's, °C: as cold as the can gets by letting vapour out."""
    rows = TABLE[gas]
    k = bisect_right(rows, AIR_BAR, key=lambda row: row[1])
    a, b = rows[k - 1], rows[k]
    share = math.log(AIR_BAR / a[1]) / math.log(b[1] / a[1])
    cold, warm = 1 / (a[0] + ZERO_K), 1 / (b[0] + ZERO_K)
    return 1 / (cold + share * (warm - cold)) - ZERO_K


def _split(s: _State, mass_g: float) -> tuple[float, float]:
    """The grams of liquid and of vapour that together fill the can."""
    vapour = s.vapour_rho * (s.liquid_rho * CAN_L - mass_g) / (s.liquid_rho - s.vapour_rho)
    return mass_g - vapour, vapour


def _energy_j(gas: str, mass_g: float, t_c: float) -> float:
    """The energy of the contents and the steel, J, from the table's zero and 0 °C on."""
    s = _saturated(gas, t_c)
    liquid, vapour = _split(s, mass_g)
    # u = h - p/ρ; a bar and a litre are 100 J.
    inside = liquid * s.liquid_h + vapour * s.vapour_h - 100 * s.bar * CAN_L
    return inside + STEEL_G * STEEL_J_GK * t_c


def _settle(gas: str, mass_g: float, energy_j: float, t_c: float) -> float:
    """The temperature at which so much is left with so much energy, by the secant from the last one."""
    a, b = t_c, t_c - 0.05
    fa, fb = _energy_j(gas, mass_g, a) - energy_j, _energy_j(gas, mass_g, b) - energy_j
    for _ in range(3):
        if fa == fb:
            break
        a, b, fa = b, b - fb * (b - a) / (fb - fa), fb
        fb = _energy_j(gas, mass_g, b) - energy_j
    return b


def _drive(can: Can, s: _State) -> float:
    """What the pressure makes of the flow, up to the valve's size."""
    if s.bar <= AIR_BAR:
        return 0.0
    if can.tap == "liquid":
        return math.sqrt(s.liquid_rho * (s.bar - AIR_BAR))
    g = GAMMA[can.gas]
    # Below the critical share the throat is at the speed of sound, and the air's pressure no longer counts.
    q = max(AIR_BAR / s.bar, (2 / (g + 1)) ** (g / (g - 1)))
    return math.sqrt(2 * g / (g - 1) * s.bar * s.vapour_rho * (q ** (2 / g) - q ** ((g + 1) / g)))


@dataclass(frozen=True)
class Sample:
    #: So long after the valve opened: the can, °C, the pressure in it, bar, and what leaves, g/s.
    s: float
    t_c: float
    bar: float
    flow_g_s: float
    #: What has left the can, what has evaporated inside it, g, and the heat that took, kJ.
    sprayed_g: float
    evaporated_g: float
    heat_kj: float
    #: The liquid still in the can, L.
    liquid_l: float


def run(can: Can, end_s: float = END_S) -> list[Sample]:
    """The can with its valve held open, every half second, until ``end_s`` or until the liquid is gone."""
    if not 0 <= end_s <= END_S:
        raise ValueError("the clock runs from 0 to 60 s")
    t, mass = can.room_c, can.fill_g
    energy = _energy_j(can.gas, mass, t)
    valve = can.flow_g_s / _drive(can, _saturated(can.gas, FLOW_AT_C))
    evaporated = heat = 0.0
    samples: list[Sample] = []
    for k in range(round(end_s / STEP_S) + 1):
        now = _saturated(can.gas, t)
        flow = valve * _drive(can, now)
        liquid, _ = _split(now, mass)
        if k % STEPS_PER_SAMPLE == 0:
            room = liquid / now.liquid_rho
            samples.append(Sample(k * STEP_S, t, now.bar, flow, can.fill_g - mass, evaporated, heat / 1000, room))
        out = flow * STEP_S
        by_vapour = can.tap == "vapour"
        energy += AIR_W_K * (can.room_c - t) * STEP_S - out * (now.vapour_h if by_vapour else now.liquid_h)
        t = _settle(can.gas, mass - out, energy, t)
        mass -= out
        left, _ = _split(_saturated(can.gas, t), mass)
        if left <= 0:
            break
        gone = liquid - left - (0.0 if by_vapour else out)
        evaporated += gone
        heat += gone * (now.vapour_h - now.liquid_h)
    return samples


def moment(samples: list[Sample], s: float) -> Sample:
    """The can ``s`` seconds on: the last sample by then, or the last there is once the liquid is gone."""
    if not 0 <= s <= END_S:
        raise ValueError("the clock runs from 0 to 60 s")
    return samples[min(int(s / (STEP_S * STEPS_PER_SAMPLE) + 1e-9), len(samples) - 1)]


@dataclass(frozen=True)
class SpraycanFigures:
    #: The heat a gram takes to evaporate in the room, J, and the coldest the can gets by letting vapour out, °C.
    latent_j_g: float
    boiling_c: float
    #: When the can passes 0 °C and when its liquid is gone, s; ``None`` if not within the clock.
    frost_s: float | None
    dry_s: float | None


def figures(can: Can, samples: list[Sample]) -> SpraycanFigures:
    """The page's numbers for one can and its run."""
    room = _saturated(can.gas, can.room_c)
    last = samples[-1].s
    return SpraycanFigures(
        latent_j_g=room.vapour_h - room.liquid_h,
        boiling_c=boiling_c(can.gas),
        frost_s=next((x.s for x in samples if x.t_c <= 0), None),
        dry_s=None if last >= END_S - 1e-9 else last,
    )


def rewarm_min(can: Can, now: Sample) -> float | None:
    """How long the shut can takes to lose half of what it is colder than the room, min; ``None`` before it has cooled."""
    lack = can.room_c - now.t_c
    if lack <= 0:
        return None
    mass = can.fill_g - now.sprayed_g
    half_j = _energy_j(can.gas, mass, now.t_c + lack / 2) - _energy_j(can.gas, mass, now.t_c)
    # C = half_j/(lack/2), and what is lacking halves in ln 2 · C/K.
    return math.log(2) * half_j / (lack / 2) / AIR_W_K / 60
