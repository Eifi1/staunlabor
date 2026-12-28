"""A person on a light bulb's power (the page ``candlepower``): how many watts an adult uses asleep, sitting, walking and running, over a
whole day, and what a hall full of people gives off.

**At rest.** The basal metabolic rate, what a body uses lying awake, rested, fasting and warm enough, grows with the body's mass:
``a·m + b`` megajoules a day, with a pair of numbers for each sex and age (Schofield's equations as the FAO, WHO and UNU print them in
"Human energy requirements", 2004, table 5.2). Divided by the seconds of a day it is a power.

**Doing something.** The same report gives what an activity costs as a multiple of that rate, its physical activity ratio: asleep 1.0,
sitting at work 1.5, household work 2.8, walking 3.2 (table 5.1, for both sexes), sitting quietly 1.2 and running a long distance 6.34 for
men and 6.55 for women (annex 5). A day is the sum over its hours.

**The comparisons.** A bulb of 100 W; bread with 1110 kJ in 100 g ("Brot (Durchschnitt)", the Swiss Food Composition Database); fan heaters
of 2 kW (Wikipedia, "Fan heater").

**Chosen here:** the order of the day (asleep from 23 to 7 o'clock, two quiet hours before, the rest of the day at a desk but for what is set),
and that everybody in the hall is the person set, sitting quietly.

**Left out:** how people of one mass differ (the equation misses single people by 0.45 to 0.7 MJ a day, one standard error), children, pregnancy, illness and
fever; that the body goes on using more for a while after a run, and after a meal; cold and heat; and the part of the power that becomes work
on something else, up to a quarter on a bicycle.
"""

from __future__ import annotations

from dataclasses import dataclass

DAY_S = 86_400.0
KCAL_J = 4184.0
#: Schofield's equations: MJ a day for a kilogram, and MJ a day besides, from 18, 30 and 60 years on.
BASAL = {
    "male": {18: (0.063, 2.896), 30: (0.048, 3.653), 60: (0.049, 2.459)},
    "female": {18: (0.062, 2.036), 30: (0.034, 3.538), 60: (0.038, 2.755)},
}
#: What an activity costs, as a multiple of the basal rate.
RATIO = {
    "male": {"sleep": 1.0, "still": 1.2, "desk": 1.5, "house": 2.8, "walk": 3.2, "run": 6.34},
    "female": {"sleep": 1.0, "still": 1.2, "desk": 1.5, "house": 2.8, "walk": 3.2, "run": 6.55},
}
#: The day's fixed hours: up, the quiet evening, to bed.
UP_H = 7.0
EVENING_H = 21.0
BED_H = 23.0
#: What it is compared with: a bulb, W; bread, kJ in a gram; a fan heater, W.
BULB_W = 100.0
BREAD_KJ_G = 11.1
HEATER_W = 2000.0

MASS_KG = (40.0, 120.0)
HOUR = (0.0, 24.0)
HOUSE_H = (0.0, 7.0)
WALK_H = (0.0, 4.0)
RUN_H = (0.0, 3.0)
PEOPLE = (1, 400)


@dataclass(frozen=True)
class Setup:
    """The person: sex, from which age the equation holds, mass, kg; the time of day, h; the hours of household work, walking and running;
    and how many such people sit in the hall."""

    sex: str = "male"
    age_from: int = 30
    mass_kg: float = 70.0
    hour: float = 22.0
    house_h: float = 3.0
    walk_h: float = 1.0
    run_h: float = 0.5
    people: int = 200

    def __post_init__(self) -> None:
        if self.sex not in BASAL or self.age_from not in BASAL[self.sex]:
            raise ValueError("there are equations for male and female, from 18, 30 and 60 years")
        for name, value, (least, most) in (
            ("the mass, kg,", self.mass_kg, MASS_KG),
            ("the time of day, h,", self.hour, HOUR),
            ("the household work, h,", self.house_h, HOUSE_H),
            ("the walking, h,", self.walk_h, WALK_H),
            ("the running, h,", self.run_h, RUN_H),
            ("the people", self.people, PEOPLE),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.people % 1:
            raise ValueError("people are whole numbers")


@dataclass(frozen=True)
class Block:
    """A stretch of the day: what is done from when to when, h, and at what power, W."""

    what: str
    from_h: float
    to_h: float
    watts: float


@dataclass(frozen=True)
class CandlepowerFigures:
    #: The basal rate, MJ a day and W.
    basal_mj: float
    rest_w: float
    #: What is done at the time set, its power, W, and how many bulbs that is.
    now: str
    now_w: float
    bulbs: float
    #: Used since midnight and in the whole day, MJ; the day in kilocalories, as its mean power, W, and as bread, g.
    so_far_mj: float
    day_mj: float
    day_kcal: float
    mean_w: float
    bread_g: float
    #: The hall: all of them sitting quietly, kW, and how many fan heaters that is.
    hall_kw: float
    heaters: float


def _basal_mj(s: Setup) -> float:
    slope, base = BASAL[s.sex][s.age_from]
    return slope * s.mass_kg + base


def blocks(s: Setup) -> list[Block]:
    """The day from midnight to midnight; what takes no time is left out."""
    rest_w = _basal_mj(s) * 1e6 / DAY_S
    half = (EVENING_H - UP_H - s.house_h - s.walk_h - s.run_h) / 2
    walk_at = UP_H + half
    run_at = walk_at + s.walk_h
    desk_at = run_at + s.run_h
    house_at = EVENING_H - s.house_h
    plan = (
        ("sleep", 0.0, UP_H),
        ("desk", UP_H, walk_at),
        ("walk", walk_at, run_at),
        ("run", run_at, desk_at),
        ("desk", desk_at, house_at),
        ("house", house_at, EVENING_H),
        ("still", EVENING_H, BED_H),
        ("sleep", BED_H, HOUR[1]),
    )
    # A stretch of naught hours, or of naught but for rounding, is none.
    return [Block(what, a, b, rest_w * RATIO[s.sex][what]) for what, a, b in plan if b - a > 1e-9]


def figures(s: Setup) -> CandlepowerFigures:
    day = blocks(s)
    now = next((b for b in day if s.hour < b.to_h), day[-1])
    to_mj = 3600 / 1e6
    so_far_mj = sum(b.watts * (min(s.hour, b.to_h) - b.from_h) for b in day if b.from_h < s.hour) * to_mj
    day_mj = sum(b.watts * (b.to_h - b.from_h) for b in day) * to_mj
    basal_mj = _basal_mj(s)
    rest_w = basal_mj * 1e6 / DAY_S
    hall_w = s.people * rest_w * RATIO[s.sex]["still"]
    return CandlepowerFigures(
        basal_mj=basal_mj,
        rest_w=rest_w,
        now=now.what,
        now_w=now.watts,
        bulbs=now.watts / BULB_W,
        so_far_mj=so_far_mj,
        day_mj=day_mj,
        day_kcal=day_mj * 1e6 / KCAL_J,
        mean_w=day_mj * 1e6 / DAY_S,
        bread_g=day_mj * 1000 / BREAD_KJ_G,
        hall_kw=hall_w / 1000,
        heaters=hall_w / HEATER_W,
    )
