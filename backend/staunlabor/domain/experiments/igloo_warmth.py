"""How snow keeps one warm (the page ``igloo``): the heat balance of a snow house, and the wall that starts to melt.

People and a lamp give heat, the snow wall lets it out. The room is as much warmer than the air outside as it takes for
the wall to let out what comes in.

**The snow** (``SQUARE``). Sturm, Holmgren, König and Morris (*Journal of Glaciology* 43, 1997) measured 488
samples and fit ``k = 0.138 − 1.01·ρ + 3.233·ρ²`` (W/(m·K), ``ρ`` in g/cm³) from 0.156 to 0.6. They expect the same
curve to do beyond, up to ice, which the last stretch of the slider uses. Single samples lie up to 0.1 off it.

**The house.** A half ball. Its wall lets through ``ΔT·2π·k / (1/r₁ − 1/r₂)``, and on either side the air at the wall
holds some heat back, as much as at a wall of a building: 0.13 m²·K/W inside, 0.04 outside.

**The wall that melts** (:func:`figures`). Snow gets no warmer than 0 °C. Once more heat comes in than leaves with the
inner side at 0 °C, that side stays at 0 °C and the rest melts snow. The room is then as warm as the air at the wall
lets it be, ``Q·R/A``, however thick the wall: thicker snow does not warm it further.

**The wall that stops melting** (:func:`course`). What is left of the wall lets more heat out, until nothing is over.
The melt is taken as gone, and the room as of the same size. Each step runs towards the thickness that holds as a decay
with the rate of that moment, which stays steady however thin the wall gets.

**What it leaves out.** The ground, which kept an empty snow house 5 °C above the air (Kershaw, Scott and Welch,
*Arctic* 49, 1996) and takes heat from a warm one. The vent, the door, and air through the snow: the test houses lost
about a third more than the model has it. That warm air gathers under the roof. That melt soaks into the snow and
freezes there, which strengthens the wall and makes it a worse insulator. Whether so thin a wall still stands.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A person's heat, W: 3000 kcal a day, Kershaw's active Inuk (12 560 kJ).
PERSON_W = 12.56e6 / 86_400
#: The heat of seal fat, J/kg (Winberg, in Kershaw).
FAT_J_KG = 39.56e6
#: The conductivity's fit in ρ, g/cm³.
SQUARE = (0.138, -1.01, 3.233)
#: What the air at the wall holds back, inside and outside, m²·K/W.
INNER_M2K_W = 0.13
OUTER_M2K_W = 0.04
#: What melts a kilogram of ice, J.
MELT_J_KG = 333_550.0
DAY_S = 86_400.0
#: The course: how many days, and a step's length in days.
DAYS = 12
STEP_DAYS = 0.02
#: The thickest wall looked at for one that holds, cm.
THICKEST_CM = 1000.0
#: What can be set: the air outside, °C, the people, the lamp, W, the wall, cm, its density, kg/m³, the floor across, m.
OUTSIDE_C = (-50.0, -5.0)
PEOPLE = (0, 5)
LAMP_W = (0.0, 1500.0)
WALL_CM = (5.0, 60.0)
DENSITY = (200.0, 917.0)
FLOOR_M = (2.5, 5.0)


@dataclass(frozen=True)
class Setup:
    #: The air outside, °C.
    outside_c: float = -40.0
    people: int = 2
    #: What the lamp gives, W.
    lamp_w: float = 600.0
    #: The wall when built, cm, and its density, kg/m³.
    wall_cm: float = 15.0
    density: float = 400.0
    #: Across the floor, inside, m.
    floor_m: float = 3.0

    def __post_init__(self) -> None:
        if self.people not in range(PEOPLE[0], PEOPLE[1] + 1):
            raise ValueError(f"the house holds {PEOPLE[0]} to {PEOPLE[1]} people")
        for value, (low, high), what in (
            (self.outside_c, OUTSIDE_C, "the air outside is {} to {} °C"),
            (self.lamp_w, LAMP_W, "the lamp gives {} to {} W"),
            (self.wall_cm, WALL_CM, "the wall is {} to {} cm thick"),
            (self.density, DENSITY, "the wall weighs {} to {} kg/m³"),
            (self.floor_m, FLOOR_M, "the floor is {} to {} m across"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what.format(f"{low:g}", f"{high:g}"))


def _conductivity(density: float) -> float:
    """What snow of this density, kg/m³, conducts, W/(m·K)."""
    rho = density / 1000
    return SQUARE[0] + SQUARE[1] * rho + SQUARE[2] * rho**2


def _inner_m2(s: Setup) -> float:
    return math.pi * s.floor_m**2 / 2


def _outward_k_w(s: Setup, wall_cm: float) -> float:
    """What holds the heat back from the wall's inner side to the air outside, K/W."""
    inner = s.floor_m / 2
    outer = inner + wall_cm / 100
    snow = (1 / inner - 1 / outer) / (2 * math.pi * _conductivity(s.density))
    return snow + OUTER_M2K_W / (2 * math.pi * outer**2)


def _heat_w(s: Setup) -> float:
    return s.people * PERSON_W + s.lamp_w


def _holds_cm(s: Setup) -> float | None:
    """The thickest wall that stays frozen, cm; None if every one does, however thick."""
    heat = _heat_w(s)
    if heat * _outward_k_w(s, THICKEST_CM) <= -s.outside_c:
        return None
    low, high = 0.0, THICKEST_CM
    for _ in range(60):
        middle = (low + high) / 2
        if heat * _outward_k_w(s, middle) <= -s.outside_c:
            low = middle
        else:
            high = middle
    return low


@dataclass(frozen=True)
class IglooFigures:
    #: What people and lamp give, W, and what one degree of difference drives out through the wall, W/K.
    heat_w: float
    loss_w_k: float
    #: The snow's conductivity, W/(m·K).
    conductivity: float
    #: The room's air, the wall's inner side and its outer side, °C.
    air_c: float
    wall_c: float
    outer_c: float
    #: The room's air with a wall that melts: it gets no warmer with this heat, however thick the snow, °C.
    most_c: float
    #: Whether the wall melts, how much of it in a day, kg, and the thickest wall that stays frozen, cm.
    melts: bool
    melt_kg_day: float
    holds_cm: float | None
    #: The seal fat the lamp burns in a day, kg.
    fat_kg_day: float


def figures(s: Setup, left_cm: float | None = None) -> IglooFigures:
    """The page's numbers for this house, its wall as built or, later, with ``left_cm`` of it left."""
    left = s.wall_cm if left_cm is None else left_cm
    if not 0 < left <= s.wall_cm:
        raise ValueError("what is left of the wall is more than nothing and at most all of it")
    heat, outward = _heat_w(s), _outward_k_w(s, left)
    inward = INNER_M2K_W / _inner_m2(s)
    wall = min(0.0, s.outside_c + heat * outward)
    through = (wall - s.outside_c) / outward
    film = OUTER_M2K_W / (2 * math.pi * (s.floor_m / 2 + left / 100) ** 2)
    return IglooFigures(
        heat_w=heat,
        loss_w_k=1 / (outward + inward),
        conductivity=_conductivity(s.density),
        air_c=wall + heat * inward,
        wall_c=wall,
        outer_c=s.outside_c + through * film,
        most_c=heat * inward,
        melts=s.outside_c + heat * outward > 0,
        melt_kg_day=max(0.0, heat - through) * DAY_S / MELT_J_KG,
        holds_cm=_holds_cm(s),
        fat_kg_day=s.lamp_w * DAY_S / FAT_J_KG,
    )


def course(s: Setup) -> list[float]:
    """What is left of the wall, cm, every ``STEP_DAYS`` for ``DAYS`` days, the start first."""
    steps = round(DAYS / STEP_DAYS)
    end = _holds_cm(s)
    left = [s.wall_cm]
    if end is None or end >= s.wall_cm:
        return left * (steps + 1)
    heat = _heat_w(s)
    # What it takes to melt a centimetre off the whole inner side, J.
    centimetre = s.density * MELT_J_KG * _inner_m2(s) / 100
    for _ in range(steps):
        over = left[-1] - end
        if over < 1e-6:
            left.append(left[-1])
            continue
        gone = (heat + s.outside_c / _outward_k_w(s, left[-1])) * DAY_S / centimetre
        left.append(end + over * math.exp(-STEP_DAYS * gone / over))
    return left
