"""The suitcase on the belt (the page ``conveyor``): a suitcase set down at rest on a belt that runs, and why the motor pays twice
for its speed.

The model. A belt runs at a speed its motor keeps constant. The suitcase is set on it at rest and slides: kinetic friction,
``F = μ·m·g`` whatever the speed (OpenStax, University Physics 1, § 6.2), drives it on until it runs as fast as the belt, after
``v/(μ·g)``. In that time it moves ``v²/(2μg)`` and the belt under it twice as far, so the belt rubs along it for ``v²/(2μg)``. The
motor pushes with ``F`` over the belt's way, the suitcase is pushed with ``F`` over its own: of the motor's ``m·v²``, one half
is the suitcase's motion and the other is heat. The friction cancels. More generally the motor's work is the belt's speed times
the momentum it gives, ``v·m·v``, however the force runs.

Several belts, each faster than the last by the same step ``v/N``: each gives the suitcase the same speed again and rubs only with
the step between, so the heat is ``½·m·v²/N`` and its share of the motor's work ``1/(N + 1)``. The sliding takes as long as on
one belt and the suitcase gets as far, but it slides along the belts only ``1/N`` as far.

Sources: OpenStax (friction), Varsity Tutors' lesson on the belt (time, way, heat), the thread "Why is the work done double its
expected value?" of Physics Forums (a crate of 300 kg, the belt's way twice the crate's), US patents 5,056,647 (belts in steps for
luggage) and 6,471,039 (its speeds in m/s). The stairs of equal belts are worked out here.

Left out: the knock of setting the suitcase down, the bending of the belt and the rollers' drag, the motor's own losses, a slope,
and the time a suitcase lies on two belts at once (it changes belts with its middle). The belt is so heavy, or its motor so
strong, that it does not slow down.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: What the page can set: kilograms, metres a second, the coefficient of kinetic friction, belts one after the other.
MASS_KG = (1.0, 300.0)
SPEED_M_S = (1.0, 3.0)
FRICTION = (0.1, 0.7)
BELTS = (1, 5)
#: How far the suitcase rides on a belt once it slides no more, at the least; how much belt there is after the drop, at the least.
RIDE_M = 0.8
TRACK_M = 3.0


@dataclass(frozen=True)
class Drop:
    """A suitcase, the speed it is to reach, its friction on the belts and how many belts take it there in equal steps."""

    mass_kg: float = 20.0
    speed_m_s: float = 2.0
    friction: float = 0.3
    belts: int = 1

    def __post_init__(self) -> None:
        bounds = (
            (self.mass_kg, MASS_KG, "the suitcase weighs 1 to 300 kg"),
            (self.speed_m_s, SPEED_M_S, "the last belt runs at 1 to 3 m/s"),
            (self.friction, FRICTION, "the coefficient of friction is 0.1 to 0.7"),
            (self.belts, BELTS, "there are 1 to 5 whole belts"),
        )
        for value, (low, high), says in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)
        if self.belts != int(self.belts):
            raise ValueError("there are 1 to 5 whole belts")


@dataclass(frozen=True)
class ConveyorFigures:
    """The page's numbers. The ways are those made while the suitcase slides, over all belts."""

    force_n: float
    step_m_s: float
    slide_s: float
    case_m: float
    belt_m: float
    rub_m: float
    motion_j: float
    heat_j: float
    motor_j: float
    lost: float
    #: From the drop to the last belt's speed, and to the end of the last belt; then where each belt ends.
    there_s: float
    end_s: float
    ends_m: tuple[float, ...]


@dataclass(frozen=True)
class Moment:
    """The suitcase ``at`` seconds after the drop: its belt (from 1), place and speed, how far the belt has rubbed along it since it
    came onto this belt, whether it slides, how long it has slid in all, and the energies up to now."""

    belt: int
    x_m: float
    speed_m_s: float
    rubbed_m: float
    slides: bool
    slid_s: float
    motion_j: float
    heat_j: float
    motor_j: float


def _ride_m(drop: Drop) -> float:
    """How far the suitcase rides on each belt after it has stopped sliding."""
    slide = drop.speed_m_s**2 / (2 * drop.friction * G0)
    return max(RIDE_M, (TRACK_M - slide) / drop.belts)


def _belt_s(drop: Drop, belt: int) -> tuple[float, float]:
    """How long the suitcase slides on a belt, the same on each, and how long it rides on this one after that."""
    step = drop.speed_m_s / drop.belts
    return step / (drop.friction * G0), _ride_m(drop) / (belt * step)


def _belt_m(drop: Drop, belt: int) -> float:
    """How long the belt is: the slide at the middle speed between the belt before and this one, then the ride."""
    step = drop.speed_m_s / drop.belts
    return (belt - 0.5) * step**2 / (drop.friction * G0) + _ride_m(drop)


def figures(drop: Drop) -> ConveyorFigures:
    """What the page shows of a drop."""
    n = drop.belts
    step = drop.speed_m_s / n
    slide_s = drop.speed_m_s / (drop.friction * G0)
    force = drop.friction * drop.mass_kg * G0
    case_m = drop.speed_m_s * slide_s / 2
    # Belt k runs at k steps for the n-th part of the time.
    belt_m = sum(k * step * slide_s / n for k in range(1, n + 1))
    # On every belt the suitcase is slower by one step, and all of the motion it has against the belt is rubbed away.
    heat = n * 0.5 * drop.mass_kg * step**2
    motor = force * belt_m
    end_s = sum(sum(_belt_s(drop, k)) for k in range(1, n + 1))
    ends: list[float] = []
    for k in range(1, n + 1):
        ends.append((ends[-1] if ends else 0.0) + _belt_m(drop, k))
    return ConveyorFigures(
        force_n=force,
        step_m_s=step,
        slide_s=slide_s,
        case_m=case_m,
        belt_m=belt_m,
        rub_m=belt_m - case_m,
        motion_j=0.5 * drop.mass_kg * drop.speed_m_s**2,
        heat_j=heat,
        motor_j=motor,
        lost=heat / motor,
        there_s=end_s - _belt_s(drop, n)[1],
        end_s=end_s,
        ends_m=tuple(ends),
    )


def moment(drop: Drop, at_s: float) -> Moment:
    """The suitcase ``at_s`` seconds after the drop, up to the end of the last belt, where it stays."""
    if not (math.isfinite(at_s) and at_s >= 0):
        raise ValueError("the time counts from the drop")
    step = drop.speed_m_s / drop.belts
    pull = drop.friction * G0
    belt, on, start = 1, at_s, 0.0
    while belt < drop.belts and on >= sum(_belt_s(drop, belt)):
        on -= sum(_belt_s(drop, belt))
        start += _belt_m(drop, belt)
        belt += 1
    slide, ride = _belt_s(drop, belt)
    on = min(on, slide + ride)
    sliding = min(on, slide)
    runs = belt * step
    speed = (belt - 1) * step + pull * sliding
    rubbed = step * sliding - pull * sliding**2 / 2
    force = drop.mass_kg * pull
    return Moment(
        belt=belt,
        x_m=start + runs * on - rubbed,
        speed_m_s=speed,
        rubbed_m=rubbed,
        slides=on < slide,
        slid_s=(belt - 1) * slide + sliding,
        motion_j=0.5 * drop.mass_kg * speed**2,
        heat_j=(belt - 1) * 0.5 * drop.mass_kg * step**2 + force * rubbed,
        motor_j=drop.mass_kg * step**2 * belt * (belt - 1) / 2 + force * runs * sliding,
    )
