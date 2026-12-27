"""Stairs on chocolate (the page ``stairclimb``): what a climb costs in food, and what the pace changes.

A person walks up a storey, a stairwell of 27 m, the Eiffel Tower's upper platform or as high as Everest, at a steady pace.

**The work** (``work_kj``): ``m·g·h``, whatever the way and the time (Wikipedia, "Work (physics)": weight times the vertical distance).

**The food** (``food_kj``): the muscles draw ``m·g·h/η``, with η a quarter on average over many minutes (Wikipedia, "Human power"), and
beside them the resting body goes on using one metabolic equivalent, 1 kcal per kilogram and hour (Wikipedia, "Metabolic equivalent of
task"), for as long as the climb takes. The sum is derived; ``rest_kj`` is the only part the pace changes.

**The power** (``work_w``): the work over the time, ``m·g·s·n`` for ``n`` steps of height ``s`` a second. Twice the pace is twice the power.

**Chocolate**: 2240 kJ in 100 g of milk chocolate (Wikipedia, "Chocolate"). A bar of 100 g in 24 squares is this page's own.

Held against measurements: K. C. Teh and A. R. Aziz (Med. Sci. Sports Exerc. 34, 695, 2002) found 19.7 kcal for 27 m, the model 17.4;
of the eight studies listed by L. G. Halsey and others (PLoS ONE 7, e51213, 2012) the seven that give a step's height lie between
35 % below and 11 % above it (Gottschall's treadmill has none).

Left out: the way down, the level parts of a staircase, the start before breathing settles, tiredness, thin air, and that a sprint draws on
stores without oxygen. On what a person should eat or weigh this module says nothing. All is closed form; there is no time loop.
"""

from __future__ import annotations

from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

__all__ = ["ClimbFigures", "Setup", "figures"]

#: How high each goal lies, m. The storey is this page's own; 27 m is Teh and Aziz's staircase; Everest is its height above the sea.
GOALS = {"storey": 3.0, "stairwell": 27.0, "eiffel": 276.0, "everest": 8849.0}
#: The kilocalorie, kJ, and the resting body's use, kcal per kilogram and hour.
KCAL_KJ = 4.184
REST_KCAL_KG_H = 1.0
#: Milk chocolate, kJ a gram, and a square of a bar, g.
CHOCOLATE_KJ_G = 22.4
SQUARES = 24
SQUARE_G = 100.0 / SQUARES

PERSON_KG = (40.0, 120.0)
PACE_MIN = (20.0, 210.0)
STEP_CM = (15.0, 20.0)
EFFICIENCY = (0.18, 0.26)


@dataclass(frozen=True)
class Setup:
    """How far up, the climber's mass, kg, the steps a minute, a step's height, cm, and the share the muscles make work of."""

    goal: str = "eiffel"
    person_kg: float = 70.0
    pace_min: float = 60.0
    step_cm: float = 16.6
    efficiency: float = 0.25

    def __post_init__(self) -> None:
        if self.goal not in GOALS:
            raise ValueError(f"the goal is one of {', '.join(GOALS)}")
        for name, value, (least, most) in (
            ("the person, kg,", self.person_kg, PERSON_KG),
            ("the pace, steps a minute,", self.pace_min, PACE_MIN),
            ("a step, cm,", self.step_cm, STEP_CM),
            ("the muscles' share", self.efficiency, EFFICIENCY),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class ClimbFigures:
    """The climb's height, m, steps and minutes; the work, the muscles' heat and the resting body's share, kJ, and their sum, also in
    kcal, as chocolate, g, and as squares of a bar; the power of the climbing and of the whole body, W; the storeys a square lasts for."""

    height_m: float
    steps: float
    minutes: float
    work_kj: float
    heat_kj: float
    rest_kj: float
    food_kj: float
    food_kcal: float
    chocolate_g: float
    squares: float
    work_w: float
    food_w: float
    square_storeys: float


def figures(setup: Setup) -> ClimbFigures:
    """Everything the page says of a climb."""
    height = GOALS[setup.goal]
    steps = 100.0 * height / setup.step_cm
    seconds = 60.0 * steps / setup.pace_min
    work = setup.person_kg * G * height / 1000.0
    muscles = work / setup.efficiency
    rest = setup.person_kg * REST_KCAL_KG_H * KCAL_KJ * seconds / 3600.0
    food = muscles + rest
    grams = food / CHOCOLATE_KJ_G
    squares = grams / SQUARE_G
    return ClimbFigures(
        height_m=height,
        steps=steps,
        minutes=seconds / 60.0,
        work_kj=work,
        heat_kj=muscles - work,
        rest_kj=rest,
        food_kj=food,
        food_kcal=food / KCAL_KJ,
        chocolate_g=grams,
        squares=squares,
        work_w=1000.0 * work / seconds,
        food_w=1000.0 * food / seconds,
        square_storeys=height / GOALS["storey"] / squares,
    )
