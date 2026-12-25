"""Chocolate that snaps (the page ``chocolate``): cocoa butter can set in six crystal forms, only the fifth makes a bar
that is glossy and snaps. The forms melt at different temperatures, and between the fourth and the fifth lies a gap in
which of the fast ones none can last. Tempering uses it.

**The melting points** are Wille and Lutton's, as Chen, Ghazani, Stobbs and Marangoni quote them (Nature Communications
12, 5018, 2021). Other laboratories read up to 4.3 degrees less; a form's melting point is a range.

**The model** counts shares of the fat: ``L`` liquid, ``U`` in the forms that come quickly and do not last (I to IV,
taken together at IV's melting point) and ``V``. Below its melting point a form starts by itself and grows on what is
there of it, both in proportion to the degrees below: ``dS/dt = g·(T_m − T)·(n + S)·L``. Above it, it melts at
``m·(T − T_m)·S``. In the solid, ``U`` turns into ``V`` with a time of one day. ``rebuilt`` counts what took that way.
The temperature runs towards the bath's as a body's in air does, ``T = B + (T₀ − B)·e^(−t/τ)``.

**What is measured and what is ours.** The day is chosen to fit two measurements on two materials roughly: **refined** cocoa
butter stood in forms IV and V after 24 hours at rest at 23 °C, chocolate (90 % cocoa, first an hour at 5 °C) in V after 4
days at 20 °C (the same paper; its unrefined cocoa butter was in form VI after that one day already). Every other rate is **chosen**, so that the shares
come out as the sources tell them: tempering ends with some 1 to 3 % of seeds in half an hour (Wikipedia, "Tempered
chocolate"), and chocolate left to itself sets in the quick forms. Stirring is one factor on both start and growth.

**Left out:** forms I to III each by itself, and VI altogether; the heat set free as the fat
sets; sugar, cocoa and milk fat; the part of cocoa butter that stays liquid at room temperature; hardness and gloss,
which hang on the size of the crystals and on cracks as well as on their form.

Stepped by Runge and Kutta's method of fourth order. ``ValueError`` on a bad input.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The six forms' melting points, °C (Wille and Lutton, in Chen et al. 2021).
MELTS_C = (17.3, 23.3, 25.5, 27.5, 33.9, 36.3)
#: The quick forms together melt where the last of them, IV, does; and form V.
QUICK_C = MELTS_C[3]
FIVE_C = MELTS_C[4]
#: Growth at rest, per minute and degree below the melting point. Chosen.
GROWTH = 0.005
#: How much faster stirred chocolate starts and grows. Chosen.
STIRRED = 10.0
#: What starts by itself, as if this share were there already: the quick forms, form V. Chosen.
START_QUICK = 0.005
START_FIVE = 1e-6
#: Melting, per minute and degree above. Chosen.
MELTING = 2.0
#: The quick forms turn into V within this time, minutes: a day. Chosen to fit two measurements roughly.
TURN_MIN = 1440.0
#: Where the chocolate starts, °C, all of it liquid.
START_C = 45.0
#: How fast stirred chocolate, a bar in its mould and a stored bar take on the temperature round them, minutes. Chosen.
POT_TAU, MOULD_TAU, STORE_TAU = 2.0, 10.0, 30.0
#: The seeds go in after this long at the working temperature; then the bar sets, and is kept, °C and minutes.
SETTLE_MIN = 20.0
SET_MIN = 180.0
STORE_C = 20.0
STORE_MIN = 5760.0
#: The steps, minutes: stirred, in the mould, stored; every so many a point of the course is kept.
STEP_POT, STEP_MOULD, STEP_STORE = 0.1, 0.5, 5.0
KEEP_POT, KEEP_MOULD, KEEP_STORE = 5, 4, 24

METHODS = ("none", "temper", "seed")
#: The recipe's bounds.
LOW_C = (20.0, 32.0)
LOW_MIN = (0.0, 40.0)
WORK_C = (27.0, 37.0)
WORK_MIN = (0.0, 20.0)
SEED = (0.0001, 0.05)
SET_C = (5.0, 20.0)


@dataclass(frozen=True)
class Recipe:
    """What is done with the melted chocolate: nothing, tempered (stirred cold, then warmed) or seeded with grated
    form V at the working temperature; then it sets in the mould."""

    method: str = "none"
    low_c: float = 27.0
    low_min: float = 27.0
    work_c: float = 31.0
    work_min: float = 10.0
    #: The seeds, as a share of the fat.
    seed: float = 0.01
    set_c: float = 18.0

    def __post_init__(self) -> None:
        if self.method not in METHODS:
            raise ValueError("the chocolate is left alone, tempered or seeded")
        for name, value, (lo, hi), unit in (
            ("the cold stage lies at", self.low_c, LOW_C, "°C"),
            ("the cold stage lasts", self.low_min, LOW_MIN, "min"),
            ("the working temperature is", self.work_c, WORK_C, "°C"),
            ("the warm stage lasts", self.work_min, WORK_MIN, "min"),
            ("the seeds' share is", self.seed, SEED, "of the fat"),
            ("the mould stands at", self.set_c, SET_C, "°C"),
        ):
            if not (math.isfinite(value) and lo <= value <= hi):
                raise ValueError(f"{name} {lo:g} to {hi:g} {unit}")


@dataclass(frozen=True)
class Point:
    """One moment: the stage, minutes from the start, °C, the shares in the quick forms and in V, and what of V turned
    into it in the solid."""

    stage: str
    minute: float
    temp_c: float
    quick: float
    five: float
    rebuilt: float


@dataclass(frozen=True)
class ChocolateFigures:
    #: Of the fat, as it goes into the mould: in form V, in the quick forms.
    seeds: float
    quick_in: float
    #: Minutes in the mould until half of the fat is solid; none if it does not come to that.
    half_min: float | None
    #: After three hours in the mould: in V, in the quick forms, liquid.
    five_set: float
    quick_set: float
    liquid_set: float
    #: Four days later: in V, and what of it was rebuilt in the solid bar.
    five_kept: float
    rebuilt: float
    #: How many of the six forms can last at the working temperature.
    lasting: int


Shares = tuple[float, float, float]


def _rates(temp_c: float, shares: Shares, stirred: bool) -> Shares:
    quick, five, rebuilt = shares
    liquid = max(0.0, 1.0 - quick - five)
    pace = GROWTH * (STIRRED if stirred else 1.0) * liquid
    turning = quick / TURN_MIN if temp_c < QUICK_C else 0.0
    melting = MELTING * max(0.0, temp_c - FIVE_C)
    return (
        pace * max(0.0, QUICK_C - temp_c) * (START_QUICK + quick)
        - MELTING * max(0.0, temp_c - QUICK_C) * quick
        - turning,
        pace * max(0.0, FIVE_C - temp_c) * (START_FIVE + five) - melting * five + turning,
        turning - melting * rebuilt,
    )


def _step(temp: Callable[[float], float], t: float, h: float, y: Shares, stirred: bool) -> Shares:
    """One step of Runge and Kutta's."""

    def moved(k: Shares, by: float) -> Shares:
        return (y[0] + by * k[0], y[1] + by * k[1], y[2] + by * k[2])

    k1 = _rates(temp(t), y, stirred)
    k2 = _rates(temp(t + h / 2), moved(k1, h / 2), stirred)
    k3 = _rates(temp(t + h / 2), moved(k2, h / 2), stirred)
    k4 = _rates(temp(t + h), moved(k3, h), stirred)
    sixth = h / 6
    return (
        y[0] + sixth * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        y[1] + sixth * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        y[2] + sixth * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    )


@dataclass(frozen=True)
class _Stage:
    name: str
    bath_c: float
    tau: float
    minutes: float
    step: float
    keep: int
    stirred: bool


def _stages(recipe: Recipe) -> list[_Stage]:
    """What the chocolate goes through, in order."""

    def pot(name: str, bath_c: float, minutes: float) -> _Stage:
        return _Stage(name, bath_c, POT_TAU, minutes, STEP_POT, KEEP_POT, True)

    before: list[_Stage] = []
    if recipe.method == "temper":
        before = [pot("cold", recipe.low_c, recipe.low_min), pot("warm", recipe.work_c, recipe.work_min)]
    if recipe.method == "seed":
        before = [pot("cooling", recipe.work_c, SETTLE_MIN), pot("seeded", recipe.work_c, recipe.work_min)]
    return [
        *before,
        _Stage("mould", recipe.set_c, MOULD_TAU, SET_MIN, STEP_MOULD, KEEP_MOULD, False),
        _Stage("kept", STORE_C, STORE_TAU, STORE_MIN, STEP_STORE, KEEP_STORE, False),
    ]


def course(recipe: Recipe) -> list[Point]:
    """The chocolate from the pot to four days after, a point every few steps and at each stage's start and end."""
    clock, temp_c = 0.0, START_C
    y: Shares = (0.0, 0.0, 0.0)
    points: list[Point] = []
    for stage in _stages(recipe):
        if stage.name == "seeded":
            y = (y[0], y[1] + recipe.seed * (1.0 - y[0] - y[1]), y[2])
        points.append(Point(stage.name, clock, temp_c, *y))
        steps = round(stage.minutes / stage.step)
        if steps == 0:
            continue
        h = stage.minutes / steps
        start_c, bath_c, tau = temp_c, stage.bath_c, stage.tau

        def temp(t: float, start_c: float = start_c, bath_c: float = bath_c, tau: float = tau) -> float:
            return bath_c + (start_c - bath_c) * math.exp(-t / tau)

        for i in range(1, steps + 1):
            y = _step(temp, (i - 1) * h, h, y, stage.stirred)
            if i % stage.keep == 0 or i == steps:
                points.append(Point(stage.name, clock + i * h, temp(i * h), *y))
        clock, temp_c = clock + stage.minutes, temp(stage.minutes)
    return points


def lasting(temp_c: float) -> int:
    """How many of the six forms do not melt at ``temp_c``."""
    return sum(melts > temp_c for melts in MELTS_C)


def figures(recipe: Recipe, points: list[Point] | None = None) -> ChocolateFigures:
    """The recipe's outcome, from its course (worked out here if not given)."""
    points = points if points is not None else course(recipe)
    mould = [p for p in points if p.stage == "mould"]
    half = next((p.minute - mould[0].minute for p in mould if p.quick + p.five >= 0.5), None)
    kept = points[-1]
    return ChocolateFigures(
        seeds=mould[0].five,
        quick_in=mould[0].quick,
        half_min=half,
        five_set=mould[-1].five,
        quick_set=mould[-1].quick,
        liquid_set=1.0 - mould[-1].quick - mould[-1].five,
        five_kept=kept.five,
        rebuilt=kept.rebuilt,
        lasting=lasting(recipe.work_c),
    )


def rebuilt_by_seeds(shares: tuple[float, ...], set_c: float) -> list[tuple[float, float]]:
    """How much of the bar is rebuilt later, over the share of form V it goes into the mould with: seeds stirred in just
    as it is poured, at form V's melting point, where they neither grow nor melt."""
    return [
        (share, figures(Recipe("seed", work_c=FIVE_C, work_min=0.0, seed=share, set_c=set_c)).rebuilt)
        for share in shares
    ]
