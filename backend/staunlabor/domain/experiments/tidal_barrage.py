"""Power from ebb and flood (the page ``tidalpower``): a bay behind a dam that is filled at high water and emptied through turbines.

The exhibit is a tidal barrage run on the ebb: gates in the dam let the flood into the basin; when the sea falls below the basin's
level they shut; the plant waits while the sea goes on falling; then the turbines open and run until the sea has come back to the
basin's level. Opened early, the water falls through little height; opened late, the sea is back before the basin has given its water.

**The sea** rises and falls as a cosine, once in :data:`TIDE_H`, the moon's tide (Wikipedia, "Tide"). **The basin** is a box with upright
walls and one level throughout (the "0D modelling" of Neill et al., Renewable Energy 170, 2021): its level follows from what flows in
and out alone.

**The turbines** let through what an opening does, a flow with the root of the head, :data:`TURBINE_M3_S` each at the head where each
gives its :data:`TURBINE_W`; with more head they are throttled and the power stays there. ``P = η·ρ·g·Q·H``. **The gates** are an
opening too, 9600 m³/s under 5 m (the French committee on dams on La Rance), and the turbines stand open while the basin fills.

**The start** is La Rance: 24 turbines of 10 MW, 6600 m³/s together, 8 m of tide on average. Its basin has 22 km² when full and
narrows downwards; the box is given 13.6 km², which holds the same 184 million m³ up to 13.5 m.

**Assumed**: the efficiency :data:`EFFICIENCY` at every head (MacKay: 90 % from 3.7 m up), and the turbines as open as their flow says
while the basin fills. **What it leaves out**: that real turbines stop before the head is gone; pumping, and running on the flood as
well, both of which La Rance does; spring and neap tides, which the visitor sets by hand; the river; the slope of the water in a long
basin; the dam's effect on the tide outside.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

G0 = 9.81
#: Sea water, kg/m³.
DENSITY = 1025.0
#: From high water to high water, h: the moon's tide, M₂.
TIDE_H = 12.4206
#: The part of the water's energy that becomes electricity.
EFFICIENCY = 0.9
#: One turbine: its most power, W, and the flow at the head that just gives it, m³/s.
TURBINE_W = 10e6
TURBINE_M3_S = 6600 / 24
#: The gates: the flow under one metre of head, m³/s.
GATES_M3_S = 9600 / math.sqrt(5)
#: The steps of one tide; a run counts them from high water.
TIDE_STEPS = 720
STEP_S = 3600 * TIDE_H / TIDE_STEPS
#: The head at which a turbine reaches its most power, m.
RATED_M = TURBINE_W / (EFFICIENCY * DENSITY * G0 * TURBINE_M3_S)
#: A year of 365.25 days, h.
YEAR_H = 8766.0
#: The basin is settled once its level at high water comes back to within this, m; the tides a search takes at most.
SETTLED_M = 1e-6
SETTLING_TIDES = 60

#: The sliders' and the engine's ends: the tide's range, m, the wait after high water, h, the basin, km², the turbines.
RANGE_M = (2.0, 14.0)
WAIT_H = (0.0, 6.0)
AREA_KM2 = (5.0, 40.0)
TURBINES = (6, 48)
#: The waits the comparison tries, one every tenth of an hour.
WAITS = 61

Phase = Literal["fill", "hold", "run"]


@dataclass(frozen=True)
class Plant:
    range_m: float = 8.0
    wait_h: float = 3.0
    area_km2: float = 13.6
    turbines: int = 24

    def __post_init__(self) -> None:
        if not (math.isfinite(self.range_m) and RANGE_M[0] <= self.range_m <= RANGE_M[1]):
            raise ValueError("the tide's range is 2 to 14 m")
        if not (math.isfinite(self.wait_h) and WAIT_H[0] <= self.wait_h <= WAIT_H[1]):
            raise ValueError("the wait is naught to 6 h")
        if not (math.isfinite(self.area_km2) and AREA_KM2[0] <= self.area_km2 <= AREA_KM2[1]):
            raise ValueError("the basin is 5 to 40 km²")
        if self.turbines != int(self.turbines) or not TURBINES[0] <= self.turbines <= TURBINES[1]:
            raise ValueError("there are 6 to 48 turbines, whole ones")


@dataclass(frozen=True)
class Moment:
    """A moment of the run: the step since high water, the basin's level over the middle of the tide, m, what the dam does, the
    turbines' power, MW, and what this tide has given so far, MWh."""

    step: int
    basin_m: float
    phase: Phase
    power_mw: float
    tide_mwh: float


def sea_m(plant: Plant, step: int) -> float:
    """The sea's level over the middle of the tide."""
    return plant.range_m / 2 * math.cos(2 * math.pi * step / TIDE_STEPS)


def turbines_m3_s(turbines: int, head_m: float) -> float:
    """What the turbines let through: an opening up to the rated head, throttled to their most power over it."""
    share = math.sqrt(head_m / RATED_M) if head_m < RATED_M else RATED_M / head_m
    return turbines * TURBINE_M3_S * share


def filling_m3_s(turbines: int, head_m: float) -> float:
    """What the gates and the open turbines let in."""
    return (GATES_M3_S + turbines * TURBINE_M3_S / math.sqrt(RATED_M)) * math.sqrt(head_m)


def _phase(plant: Plant, now: Moment, head_m: float) -> Phase:
    """What the dam does in the step to come."""
    ebb = now.step < TIDE_STEPS / 2
    phase = now.phase
    if phase == "fill" and ebb and head_m >= 0:
        phase = "hold"
    if phase == "hold" and now.step * STEP_S >= 3600 * plant.wait_h:
        return "run"
    if phase == "run" and not ebb and head_m <= 0:
        return "fill"
    return phase


def _step(plant: Plant, now: Moment) -> Moment:
    head = now.basin_m - sea_m(plant, now.step)
    phase = _phase(plant, now, head)
    area = 1e6 * plant.area_km2
    basin, power = now.basin_m, 0.0
    # No step carries the basin past the sea's level.
    if phase == "run" and head > 0:
        fall = min(turbines_m3_s(plant.turbines, head) * STEP_S / area, head)
        basin -= fall
        # The head sinks by the fall while the step lasts.
        power = EFFICIENCY * DENSITY * G0 * (head - fall / 2) * fall * area / STEP_S / 1e6
    elif phase == "fill" and head < 0:
        basin += min(filling_m3_s(plant.turbines, -head) * STEP_S / area, -head)
    given = (0.0 if now.step == 0 else now.tide_mwh) + power * STEP_S / 3600
    return Moment((now.step + 1) % TIDE_STEPS, basin, phase, power, given)


def advance(plant: Plant, now: Moment, steps: int) -> Moment:
    """The moment ``steps`` steps on."""
    if isinstance(steps, bool) or not isinstance(steps, int) or steps < 0:
        raise ValueError("a run is naught or more whole steps")
    for _ in range(steps):
        now = _step(plant, now)
    return now


def begin(plant: Plant) -> Moment:
    """High water, in a run that has gone on so long that every tide is like the last; ``tide_mwh`` is a whole tide's."""
    now = Moment(0, plant.range_m / 2, "fill", 0.0, 0.0)
    for _ in range(SETTLING_TIDES):
        before = now.basin_m
        now = advance(plant, now, TIDE_STEPS)
        if abs(now.basin_m - before) < SETTLED_M:
            break
    return now


@dataclass(frozen=True)
class TidalpowerFigures:
    #: One tide's electricity, MWh, a year's of such tides, GWh, and the mean power, MW.
    tide_mwh: float
    year_gwh: float
    mean_mw: float
    #: The energy of the basin emptied at low water at one stroke, MWh, and the part of it that comes out.
    ideal_mwh: float
    share: float
    #: The gates shut and the turbines open so long after high water, h, with this head, m, and run so long, h.
    shut_h: float
    opened_h: float
    opened_m: float
    ran_h: float
    #: The basin's highest and lowest level over the middle of the tide, m, and the most power, MW.
    top_m: float
    low_m: float
    most_mw: float


def ideal_mwh(plant: Plant) -> float:
    """``½·ρ·g·A·R²``: the basin filled to high water and emptied at low water."""
    return DENSITY * G0 * 1e6 * plant.area_km2 * plant.range_m**2 / 2 / 3.6e9


def course(plant: Plant) -> list[Moment]:
    """One tide of a run long settled, from high water to high water, a moment for every step."""
    moments = [begin(plant)]
    for _ in range(TIDE_STEPS):
        moments.append(_step(plant, moments[-1]))
    return moments


def figures(plant: Plant) -> TidalpowerFigures:
    """What one such tide comes to."""
    # The first moment is the last tide's end: what the dam does in a step stands in the moment after it.
    moments = course(plant)[1:]
    phases = [moment.phase for moment in moments]
    opened = phases.index("run")
    shut = next(k for k, phase in enumerate(phases) if phase != "fill")
    top = max(moment.basin_m for moment in moments)
    hours = STEP_S / 3600
    ideal = ideal_mwh(plant)
    given = moments[-1].tide_mwh
    return TidalpowerFigures(
        tide_mwh=given,
        year_gwh=given * YEAR_H / TIDE_H / 1000,
        mean_mw=given / TIDE_H,
        ideal_mwh=ideal,
        share=given / ideal,
        shut_h=shut * hours,
        opened_h=opened * hours,
        opened_m=top - sea_m(plant, opened),
        ran_h=phases.count("run") * hours,
        top_m=top,
        low_m=min(moment.basin_m for moment in moments),
        most_mw=max(moment.power_mw for moment in moments),
    )


@dataclass(frozen=True)
class Waited:
    wait_h: float
    tide_mwh: float


def compare(plant: Plant) -> list[Waited]:
    """One tide's electricity for every wait from naught to six hours, all else as set."""
    waits = [WAIT_H[1] * k / (WAITS - 1) for k in range(WAITS)]
    return [Waited(wait, begin(replace(plant, wait_h=wait)).tide_mwh) for wait in waits]
