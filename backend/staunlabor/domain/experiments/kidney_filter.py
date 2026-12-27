"""How a kidney cleans the blood (the page ``kidney``): it filters 180 litres a day out of the blood, takes nearly all of it back, and
what it leaves in the filtrate is gone; and a dialyser that does the same work for a few hours a week.

The flows of water and urea are the table "Substances Filtered and Reabsorbed by the Kidney per 24 Hours" of OpenStax, *Anatomy and
Physiology 2e*, 25.6: 180 L of water filtered and 179 taken back, 53 g of urea filtered and 28 taken back. The body is one pot of water
in which the urea is spread evenly, the "single pool" of Wikipedia's "Kt/V": as much urea leaves in a day as was in ``K`` litres of it,
so the level goes exponentially towards the one at which as much leaves as is made. A dialysis is a second way out with a clearance of
215 mL/min, that article's sample. Closed forms from half-hour to half-hour; no time loop's error.

Left out: that the urea comes out of the cells more slowly than out of the blood, so that the level climbs again after a dialysis; the
water a dialysis draws off; a share taken back that changes with the filtration, with drinking and with the hormone ADH; and all else a
kidney does (salts, acid, hormones). The litre of urine is held as long as at least a litre is filtered. Nothing here judges a
treatment or a reader's blood.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: What both kidneys of an adult man filter, mL/min, and the same in L/day for one mL/min.
HEALTHY_ML_MIN = 125.0
L_DAY = 1.44
#: OpenStax' table: water, L/day, and urea, g/day, filtered and left in the urine.
URINE_L = 1.0
UREA_FILTERED_G = 53.0
UREA_OUT_G = 25.0
#: The blood's plasma, L, and the weight of a mole of urea, g.
PLASMA_L = 3.0
UREA_G_MOL = 60.0
#: The dialyser's clearance, mL/min, and the hour at which a dialysis begins.
DIALYSER_ML_MIN = 215.0
BEGINS_H = 8
#: The page's two weeks, in half-hours.
STEPS_A_DAY = 48
DAYS = 14

GFR_ML_MIN = (0.0, 150.0)
SESSIONS = (0, 7)
HOURS = (2.0, 8.0)
MADE_G = (10.0, 40.0)
WATER_L = (25.0, 55.0)


@dataclass(frozen=True)
class Setup:
    """What the kidneys filter, mL/min, the dialyses a week and their length, h, the urea made in a day, g, and the body's water, L."""

    gfr_ml_min: float = HEALTHY_ML_MIN
    sessions: int = 0
    hours: float = 4.0
    made_g: float = UREA_OUT_G
    water_l: float = 42.0

    def __post_init__(self) -> None:
        bounds = (
            ("gfr_ml_min", GFR_ML_MIN),
            ("sessions", SESSIONS),
            ("hours", HOURS),
            ("made_g", MADE_G),
            ("water_l", WATER_L),
        )
        for name, (low, high) in bounds:
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.sessions != int(self.sessions) or self.hours * 2 != int(self.hours * 2):
            raise ValueError("sessions must be whole, hours whole or half")


@dataclass(frozen=True)
class Figures:
    """The page's numbers; the highest, the lowest and the fallen share belong to the week that repeats itself."""

    filtered_l: float
    back_l: float
    urine_l: float
    plasma_times: float
    water_times: float
    start_mmol_l: float
    end_mmol_l: float
    rise_mmol_l: float
    high_mmol_l: float | None
    low_mmol_l: float | None
    fallen: float | None
    half_h: float | None
    kidneys_week_l: float
    dialyser_week_l: float


def _mmol(gram_l: float) -> float:
    return gram_l * 1000 / UREA_G_MOL


def kidneys_l(gfr_ml_min: float) -> float:
    """The kidneys' clearance of urea, L/day: the filtrate times the share of its urea that is left in it."""
    return gfr_ml_min * L_DAY * UREA_OUT_G / UREA_FILTERED_G


def dialysing(setup: Setup, step: int) -> bool:
    """Whether a dialysis runs in the half-hour that begins at ``step``; the days are spread over the week, the first a Monday."""
    day = step // STEPS_A_DAY % 7
    on = any(7 * j // setup.sessions == day for j in range(setup.sessions))
    return on and 0 <= step % STEPS_A_DAY - 2 * BEGINS_H < 2 * setup.hours


def _course(setup: Setup, start: float, days: int) -> list[float]:
    """The urea at every half-hour of ``days`` days, g/L, from ``start``."""
    levels = [start]
    for step in range(days * STEPS_A_DAY):
        clearance = kidneys_l(setup.gfr_ml_min) + (DIALYSER_ML_MIN * L_DAY if dialysing(setup, step) else 0.0)
        now = levels[-1]
        if clearance == 0:
            levels.append(now + setup.made_g / setup.water_l / STEPS_A_DAY)
        else:
            goal = setup.made_g / clearance
            levels.append(goal + (now - goal) * math.exp(-clearance / setup.water_l / STEPS_A_DAY))
    return levels


def _healthy(setup: Setup) -> float:
    """Where the level stands with two healthy kidneys, g/L: as much leaves as is made."""
    return setup.made_g / kidneys_l(HEALTHY_ML_MIN)


def course(setup: Setup) -> list[float]:
    """The urea at every half-hour of two weeks, mmol/L, from the level of two healthy kidneys on."""
    return [_mmol(level) for level in _course(setup, _healthy(setup), DAYS)]


def _repeating(setup: Setup) -> list[float] | None:
    """The week that ends as it began, g/L: a week makes ``a·c + b`` of a level ``c``, so it begins at ``b/(1 − a)``."""
    if setup.gfr_ml_min == 0 and setup.sessions == 0:
        return None
    from_naught = _course(setup, 0.0, 7)[-1]
    kept = _course(setup, 1.0, 7)[-1] - from_naught
    return _course(setup, from_naught / (1 - kept), 7)


def figures(setup: Setup, levels: Sequence[float]) -> Figures:
    """The page's numbers; ``levels`` are those of :func:`course`."""
    filtered = setup.gfr_ml_min * L_DAY
    urine = min(URINE_L, filtered)
    kidneys = kidneys_l(setup.gfr_ml_min)
    week = _repeating(setup)
    begin = 2 * BEGINS_H
    after = begin + round(2 * setup.hours)
    return Figures(
        filtered_l=filtered,
        back_l=filtered - urine,
        urine_l=urine,
        plasma_times=filtered / PLASMA_L,
        water_times=filtered / setup.water_l,
        start_mmol_l=levels[0],
        end_mmol_l=levels[-1],
        rise_mmol_l=_mmol(setup.made_g / setup.water_l),
        high_mmol_l=None if week is None else _mmol(max(week)),
        low_mmol_l=None if week is None else _mmol(min(week)),
        fallen=None if week is None or setup.sessions == 0 else 1 - week[after] / week[begin],
        half_h=None if kidneys == 0 else 24 * math.log(2) * setup.water_l / kidneys,
        kidneys_week_l=7 * kidneys,
        dialyser_week_l=setup.sessions * setup.hours * DIALYSER_ML_MIN * L_DAY / 24,
    )


def settled_mmol_l(gfr_ml_min: float, made_g: float) -> float:
    """Where the level ends without dialysis, mmol/L: the trick's curve."""
    if not gfr_ml_min > 0:
        raise ValueError("without any filtering the level never settles")
    return _mmol(made_g / kidneys_l(gfr_ml_min))
