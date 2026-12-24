"""Four strokes, one of them pushes: the air-standard Otto cycle on a real crank.

The exhibit (the page ``engine``) turns a petrol engine's crank slowly through
its two turns: draw in, squeeze, push, blow out. The model:

* **The gas** is a fixed portion of air, an ideal gas with ``GAMMA`` = 1.4. It is
  squeezed and let expand without exchanging heat (``p·V^γ`` constant), the
  petrol's heat comes all at once at the top, and at the bottom the valve opens
  and the pressure drops at once to the air's (Wikipedia, "Otto cycle"; Urieli,
  Ohio University, chapter 3d). Its efficiency is ``1 - r^(1-γ)`` whatever the
  heat: the gas can cool on its way down only as far as the room to expand lets
  it, and what is left leaves with it.
* **The numbers.** 1 bar, 300 K, ``c_v`` = 0.717 kJ/(kg·K) and 800 kJ of heat for
  a kilogram of air are Urieli's worked example, so his results can be compared. A cylinder full
  of petrol mixture would get three to four times that heat.
  Cylinder, rod, flywheel and speed are **assumed**: 86 mm across, 86 mm of
  stroke (half a litre), a rod of 145 mm, a disc 30 cm across, 1000 turns a minute.
* **The crank.** The piston's place by the law of cosines (Wikipedia, "Piston
  motion equations"); the torque is the gas's pressure above that of the air
  under the piston, times the area, times the piston's way for each radian.
* **The flywheel** (and nothing else that moves) stores the difference between
  the push and a load that takes the mean torque evenly. With the mean of the
  fastest and the slowest speed held at ``SPEED_RPM``, they differ by
  ``ΔE/(J·ω)``; where the slowest would be naught or less, the engine stops.
  ``ΔE`` is read off every ``STEP_DEG``.

Left out: friction, the heat into the walls, the petrol's vapour, a flame that
takes time, burnt gas that takes up more heat when hot (its ``γ`` is nearer 1.3),
valves that open early and throttle, the pistons' own inertia, and knocking,
which the page tells but the model does not know.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "AIR_BAR",
    "AIR_K",
    "BORE_MM",
    "BURNT_GAMMA",
    "CV_KJ",
    "CYCLE_DEG",
    "CYLINDERS_MOST",
    "GAMMA",
    "HEAT_KJ_KG",
    "RATIO_LEAST",
    "RATIO_MOST",
    "ROAD_SHARE",
    "ROD_MM",
    "SPEED_RPM",
    "STEP_DEG",
    "STROKE_DEG",
    "STROKE_MM",
    "USUAL_RATIO",
    "WHEEL_LEAST_KG",
    "WHEEL_MM",
    "WHEEL_MOST_KG",
    "ZERO_K",
    "EngineFigures",
    "Motor",
    "advance_mm",
    "depth_mm",
    "efficiency",
    "figures",
    "given_j",
    "pressure_bar",
    "speeds_rpm",
    "temperature_k",
    "torque_nm",
    "total_torque_nm",
    "volume_l",
]

#: The air drawn in, its heat capacity at constant volume, the heat a kilogram of it gets (Urieli, problem 3.8).
AIR_BAR = 1.0
AIR_K = 300.0
ZERO_K = 273.15
CV_KJ = 0.717
GAMMA = 1.4
HEAT_KJ_KG = 800.0
#: What the burnt gas is often taken at (Wikipedia, "Otto cycle"); only for the page's comparison.
BURNT_GAMMA = 1.3
#: The share most road cars' engines reach (Wikipedia, "Engine efficiency": "only achieve about 20% to 40%"),
#: and how far passenger cars squeeze (Wikipedia, "Compression ratio": "typically … between 8:1 and 12:1").
ROAD_SHARE = (0.2, 0.4)
USUAL_RATIO = (8.0, 12.0)
#: The cylinder, the crank's rod and the flywheel, assumed.
BORE_MM = 86.0
STROKE_MM = 86.0
ROD_MM = 145.0
WHEEL_MM = 300.0
SPEED_RPM = 1000.0
#: A stroke and the whole round of four, in degrees of the crank; the step the flywheel's store is read off at.
STROKE_DEG = 180.0
CYCLE_DEG = 720.0
STEP_DEG = 1.0
RATIO_LEAST = 4.0
RATIO_MOST = 16.0
CYLINDERS_MOST = 6
WHEEL_LEAST_KG = 1.0
WHEEL_MOST_KG = 40.0


@dataclass(frozen=True)
class Motor:
    """How many times smaller the piston makes the gas, how many cylinders fire
    in turn, and how heavy the flywheel is."""

    ratio: float = 10.0
    cylinders: int = 1
    wheel_kg: float = 10.0

    def __post_init__(self) -> None:
        _check_ratio(self.ratio)
        if isinstance(self.cylinders, bool) or not isinstance(self.cylinders, int):
            raise ValueError("an engine has whole cylinders")
        if not 1 <= self.cylinders <= CYLINDERS_MOST:
            raise ValueError(f"the engine has 1 to {CYLINDERS_MOST} cylinders")
        if not (math.isfinite(self.wheel_kg) and WHEEL_LEAST_KG <= self.wheel_kg <= WHEEL_MOST_KG):
            raise ValueError(f"the flywheel weighs {WHEEL_LEAST_KG} to {WHEEL_MOST_KG} kg")


@dataclass(frozen=True)
class EngineFigures:
    """What one round of four strokes does with the petrol's heat, and what the crank feels of it."""

    #: The share of the heat that becomes work, and Carnot's between the hottest gas and the air.
    efficiency: float
    carnot: float
    #: The gas squeezed, burning, and as the valve opens.
    squeezed_k: float
    hottest_k: float
    spent_k: float
    squeezed_bar: float
    peak_bar: float
    spent_bar: float
    #: One cylinder's round: heat in, work out, heat lost with the gas; the work for a kilogram of air.
    heat_j: float
    work_j: float
    lost_j: float
    work_kj_kg: float
    #: What the squeezing takes from the crank and what the pushing gives it, against the air's own pressure.
    taken_j: float
    pushed_j: float
    #: All cylinders together: the mean torque and its ends, how far apart they fire.
    mean_nm: float
    most_nm: float
    least_nm: float
    interval_deg: float
    #: The flywheel: what it takes in and gives back, what it holds at ``SPEED_RPM``, where in the round
    #: it is emptiest, its speed's ends (None: it stops).
    swing_j: float
    stored_j: float
    emptiest_deg: float
    slowest_rpm: float | None
    fastest_rpm: float | None


def _check_ratio(ratio: float) -> None:
    if not (math.isfinite(ratio) and RATIO_LEAST <= ratio <= RATIO_MOST):
        raise ValueError(f"the gas is squeezed {RATIO_LEAST} to {RATIO_MOST} times")


def _turn(angle_deg: float) -> float:
    if not math.isfinite(angle_deg):
        raise ValueError("the crank stands at some angle")
    return angle_deg % CYCLE_DEG


def _area_m2() -> float:
    return math.pi * (BORE_MM / 1000) ** 2 / 4


def _swept_l() -> float:
    """What the piston sweeps in a stroke, in litres."""
    return _area_m2() * STROKE_MM


def efficiency(ratio: float, gamma: float = GAMMA) -> float:
    """``1 - r^(1-γ)``."""
    _check_ratio(ratio)
    if not (math.isfinite(gamma) and gamma > 1):
        raise ValueError("a gas's γ is above 1")
    return 1 - ratio ** (1 - gamma)


def depth_mm(angle_deg: float) -> float:
    """How far the piston is below its top, the crank ``angle_deg`` past it."""
    a = math.radians(_turn(angle_deg))
    crank = STROKE_MM / 2
    return crank * (1 - math.cos(a)) + ROD_MM - math.sqrt(ROD_MM**2 - (crank * math.sin(a)) ** 2)


def advance_mm(angle_deg: float) -> float:
    """The piston's way down for each radian of the crank."""
    a = math.radians(_turn(angle_deg))
    crank = STROKE_MM / 2
    side = crank * math.sin(a)
    return side + side * crank * math.cos(a) / math.sqrt(ROD_MM**2 - side**2)


def volume_l(ratio: float, angle_deg: float) -> float:
    """The room over the piston in litres: what is left at the top and what it has uncovered."""
    _check_ratio(ratio)
    return _swept_l() / (ratio - 1) + _area_m2() * depth_mm(angle_deg)


def _states(ratio: float) -> tuple[float, float, float]:
    """The gas's temperature squeezed, burning, and as the valve opens."""
    squeezed = AIR_K * ratio ** (GAMMA - 1)
    hottest = squeezed + HEAT_KJ_KG / CV_KJ
    return squeezed, hottest, hottest * ratio ** (1 - GAMMA)


def pressure_bar(ratio: float, angle_deg: float) -> float:
    """The gas's pressure: the air's with a valve open, ``p·V^γ`` constant with both shut."""
    turn = _turn(angle_deg)
    volume = volume_l(ratio, turn)
    if turn < STROKE_DEG or turn >= 3 * STROKE_DEG:
        return AIR_BAR
    low = AIR_BAR
    if turn >= 2 * STROKE_DEG:
        low = AIR_BAR * _states(ratio)[2] / AIR_K
    return low * (volume_l(ratio, STROKE_DEG) / volume) ** GAMMA


def temperature_k(ratio: float, angle_deg: float) -> float | None:
    """The gas's temperature while both valves are shut."""
    turn = _turn(angle_deg)
    if turn < STROKE_DEG or turn >= 3 * STROKE_DEG:
        return None
    held = pressure_bar(ratio, turn) * volume_l(ratio, turn)
    return AIR_K * held / (AIR_BAR * volume_l(ratio, STROKE_DEG))


def torque_nm(ratio: float, angle_deg: float) -> float:
    """One cylinder's turning of the crank, with the air pressing from below: 1 bar on 1 m² over 1 mm is 100 N·m."""
    return (pressure_bar(ratio, angle_deg) - AIR_BAR) * 100 * _area_m2() * advance_mm(angle_deg)


def given_j(ratio: float, angle_deg: float) -> float:
    """What one cylinder has given the crank since its round began: the gas's
    work ``(p_a·V_a - p·V)/(γ - 1)`` along a curve without heat, less the air's below."""
    turn = _turn(angle_deg)
    if turn < STROKE_DEG:
        return 0.0
    full = volume_l(ratio, STROKE_DEG)
    least = volume_l(ratio, 0.0)

    def let(low_bar: float, volume: float) -> float:
        """From the least room to ``volume``, on the curve that ends at ``low_bar``; 1 bar·L is 100 J."""
        start = low_bar * (full / least) ** GAMMA * least
        end = low_bar * (full / volume) ** GAMMA * volume
        return 100 * ((start - end) / (GAMMA - 1) - AIR_BAR * (volume - least))

    taken = let(AIR_BAR, full)
    spent_bar = AIR_BAR * _states(ratio)[2] / AIR_K
    if turn < 2 * STROKE_DEG:
        return let(AIR_BAR, volume_l(ratio, turn)) - taken
    if turn < 3 * STROKE_DEG:
        return let(spent_bar, volume_l(ratio, turn)) - taken
    return let(spent_bar, full) - taken


def total_torque_nm(m: Motor, angle_deg: float) -> float:
    """All cylinders together, one firing every ``720°/n``."""
    apart = CYCLE_DEG / m.cylinders
    return sum(torque_nm(m.ratio, angle_deg + k * apart) for k in range(m.cylinders))


def _stores_j(m: Motor) -> list[float]:
    """What the flywheel has gained since the round began, every ``STEP_DEG``, the load taking the mean."""
    apart = CYCLE_DEG / m.cylinders
    work = given_j(m.ratio, 3 * STROKE_DEG)
    store = []
    for i in range(round(CYCLE_DEG / STEP_DEG)):
        angle = i * STEP_DEG
        given = 0.0
        for k in range(m.cylinders):
            at = angle + k * apart
            # A cylinder past its own round's end has given that round's work besides.
            given += given_j(m.ratio, at) + (work if at >= CYCLE_DEG else 0.0)
        store.append(given - m.cylinders * work * angle / CYCLE_DEG)
    return store


def _inertia(m: Motor) -> float:
    """A solid disc's ``½·m·r²``."""
    return m.wheel_kg * (WHEEL_MM / 2000) ** 2 / 2


def _omega() -> float:
    return 2 * math.pi * SPEED_RPM / 60


def speeds_rpm(m: Motor) -> list[float]:
    """The crank's speed every ``STEP_DEG`` of a round; nothing for an engine that stops.
    ``½·J·ω²`` follows the store, the fastest and the slowest as far above as below ``SPEED_RPM``."""
    store = _stores_j(m)
    low = min(store)
    half = (max(store) - low) / (2 * _inertia(m) * _omega())
    if half >= _omega():
        return []
    slowest = _omega() - half
    return [math.sqrt(slowest**2 + 2 * (e - low) / _inertia(m)) * 30 / math.pi for e in store]


def figures(m: Motor) -> EngineFigures:
    """All the page shows of one engine."""
    share = efficiency(m.ratio)
    squeezed, hottest, spent = _states(m.ratio)
    full = volume_l(m.ratio, STROKE_DEG)
    # The air's mass from its pressure and room: R = (γ - 1)·c_v; 1 bar·L is 0.1 kJ.
    air_kg = AIR_BAR * full * 0.1 / ((GAMMA - 1) * CV_KJ * AIR_K)
    heat = 1000 * air_kg * HEAT_KJ_KG
    work = share * heat
    taken = -given_j(m.ratio, 2 * STROKE_DEG - 1e-9)
    turning = [total_torque_nm(m, i * STEP_DEG) for i in range(round(CYCLE_DEG / STEP_DEG))]
    store = _stores_j(m)
    # Several cylinders empty it several times a round, alike but for rounding: the first counts.
    low = min(store) + 1e-9 * (max(store) - min(store))
    speeds = speeds_rpm(m)
    return EngineFigures(
        efficiency=share,
        carnot=1 - AIR_K / hottest,
        squeezed_k=squeezed,
        hottest_k=hottest,
        spent_k=spent,
        squeezed_bar=AIR_BAR * m.ratio * squeezed / AIR_K,
        peak_bar=AIR_BAR * m.ratio * hottest / AIR_K,
        spent_bar=AIR_BAR * spent / AIR_K,
        heat_j=heat,
        work_j=work,
        lost_j=heat - work,
        work_kj_kg=share * HEAT_KJ_KG,
        taken_j=taken,
        pushed_j=work + taken,
        mean_nm=m.cylinders * work / (4 * math.pi),
        most_nm=max(turning),
        least_nm=min(turning),
        interval_deg=CYCLE_DEG / m.cylinders,
        swing_j=max(store) - min(store),
        stored_j=_inertia(m) * _omega() ** 2 / 2,
        emptiest_deg=next(i for i, held in enumerate(store) if held <= low) * STEP_DEG,
        slowest_rpm=min(speeds) if speeds else None,
        fastest_rpm=max(speeds) if speeds else None,
    )
