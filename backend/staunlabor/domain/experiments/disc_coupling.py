"""Half of it stays in the rubbing (the page ``spinup``): a turning disc and a second one on the same axle are pressed
together. They rub until both turn equally fast, and part of the energy of motion becomes heat: how much is settled by the
two moments of inertia and the difference of the two speeds, however hard they are pressed.

The model: two plain steel discs of one radius, ``I = ½·m·R²``, that touch with their whole faces under an even pressure,
which gives the torque ``T = ⅔·μ·F·R`` (Mechanics Map, "Disc Friction"). It slows the faster disc and drives the slower
one until ``t = I₁·I₂·(ω₁ − ω₂)/(T·(I₁ + I₂))``; the angular momentum of the two stays, and the heat is
``Q = I₁·I₂·(ω₁ − ω₂)²/(2·(I₁ + I₂))`` (K. Gopinath and M. M. Mayuram, "Machine Design II", IIT Madras, module 3, lecture 6).
The coefficient of friction, 0.25, is that lecture's worked clutch's. Everything is a closed form: no time loop.

Left out: the bearings' and the air's friction, a coefficient of friction that changes with speed and warmth, a pressure
that builds up slowly, wear, sound, and where in the discs the heat goes; ``warming_k`` spreads it over both evenly. An
engine that goes on driving the first disc is left out too. The two masses, speeds and the radius are the page's own choice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The first disc, and the radius of both: the page's choice.
FIRST_KG = 2.0
RADIUS_M = 0.15
#: The coefficient of friction of the lecture's plate clutch.
GRIP = 0.25
#: Steel's specific heat capacity, J/(kg·K) (Wikipedia, "Table of specific heat capacities").
STEEL_J_KG_K = 466.0

_RAD_S_PER_RPM = math.pi / 30


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Discs:
    """The second disc's mass, kg, the two speeds before they touch, turns a minute (the second's negative: the other way
    round), and the force that presses them together, N."""

    second_kg: float = 2.0
    first_rpm: float = 600.0
    second_rpm: float = 0.0
    press_n: float = 20.0

    def __post_init__(self) -> None:
        _within("second_kg", self.second_kg, 0.2, 20)
        _within("first_rpm", self.first_rpm, 100, 600)
        _within("second_rpm", self.second_rpm, -600, 600)
        _within("press_n", self.press_n, 5, 400)


@dataclass(frozen=True)
class Outcome:
    """What comes of the pressing: the torque, N·m, how long they rub, s, and how many turns they slip by, the common speed,
    turns a minute, the energy of motion before, J, the heat, J, and its share, by how much each disc's own energy changes,
    J, the heat per second at the first touch, W, and how much warmer the steel gets if the heat spreads evenly, K."""

    torque_nm: float
    time_s: float
    slipped: float
    common_rpm: float
    before_j: float
    heat_j: float
    share: float
    first_change_j: float
    second_change_j: float
    power_w: float
    warming_k: float


@dataclass(frozen=True)
class Moment:
    """The two discs at one moment: their speeds, turns a minute, how far each has turned since they touched, turns, and
    where the energy is, J."""

    first_rpm: float
    second_rpm: float
    first_turns: float
    second_turns: float
    first_j: float
    second_j: float
    heat_j: float


def _inertia(mass_kg: float) -> float:
    """``½·m·R²``, kg·m²."""
    return 0.5 * mass_kg * RADIUS_M**2


def _motion_j(inertia: float, rpm: float) -> float:
    """``½·I·ω²``."""
    return 0.5 * inertia * (rpm * _RAD_S_PER_RPM) ** 2


def outcome(d: Discs) -> Outcome:
    """The page's numbers for ``d``."""
    one, two = _inertia(FIRST_KG), _inertia(d.second_kg)
    both = one + two
    gap = abs(d.first_rpm - d.second_rpm) * _RAD_S_PER_RPM
    torque = 2 / 3 * GRIP * d.press_n * RADIUS_M
    time = one * two * gap / (torque * both)
    common = (one * d.first_rpm + two * d.second_rpm) / both
    first, second = _motion_j(one, d.first_rpm), _motion_j(two, d.second_rpm)
    heat = one * two * gap**2 / (2 * both)
    return Outcome(
        torque_nm=torque,
        time_s=time,
        slipped=gap * time / 2 / math.tau,
        common_rpm=common,
        before_j=first + second,
        heat_j=heat,
        share=heat / (first + second),
        first_change_j=_motion_j(one, common) - first,
        second_change_j=_motion_j(two, common) - second,
        power_w=torque * gap,
        warming_k=heat / ((FIRST_KG + d.second_kg) * STEEL_J_KG_K),
    )


def moment(d: Discs, t_s: float) -> Moment:
    """The discs ``t_s`` seconds after they touch; before that, below nought, each turns as it did."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    end = outcome(d)
    rubbed = min(max(t_s, 0.0), end.time_s)
    # How much of the rubbing is over; without a difference of speeds there is none.
    done = rubbed / end.time_s if end.time_s > 0 else 1.0
    after = max(t_s - end.time_s, 0.0)
    before = min(t_s, 0.0)

    def course(start_rpm: float) -> tuple[float, float]:
        now = start_rpm + (end.common_rpm - start_rpm) * done
        turns = start_rpm * before + (start_rpm + now) / 2 * rubbed + end.common_rpm * after
        return now, turns / 60

    (first, first_turns), (second, second_turns) = course(d.first_rpm), course(d.second_rpm)
    return Moment(
        first_rpm=first,
        second_rpm=second,
        first_turns=first_turns,
        second_turns=second_turns,
        first_j=_motion_j(_inertia(FIRST_KG), first),
        second_j=_motion_j(_inertia(d.second_kg), second),
        # The slip runs down evenly: what is left of the heat goes as the square of what is left of it.
        heat_j=end.heat_j * (1 - (1 - done) ** 2),
    )
