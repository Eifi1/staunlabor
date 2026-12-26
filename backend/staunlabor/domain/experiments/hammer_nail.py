"""Why one strikes and does not press (the page ``hammernail``): a small push gathered over the long way of a swing is spent over
the few millimetres a nail goes in, and so it becomes a force no hand has.

**The wood** (:func:`resistance`). T. Arima, S. Hayamura and N. Maruyama (J. Soc. Mater. Sci. Japan 38, 747, 1989) pressed nails
slowly into Hem-Fir and drew the force over the depth: a steep first stretch, where the point parts the fibres, then a flatter one,
where ever more shank rubs. The two straight lines here are read off their Fig. 1, a nail of 65 mm in wood of specific gravity
0.45: 60 kgf at 1 cm, 224 kgf at 4.75 cm. Between those two points the drawn curve lies up to a tenth higher. Only this one curve is used: the
constants their §3.4 gives (1000 and 630 kgf/cm²) do not agree with the slopes in their own Figs. 3, 4, 7 and 8.

**The swing** (:func:`figures`). The hand pushes the head with a steady force over the whole way, so the head has the energy
``F·s`` and the speed ``√(2·F·s/M)``. Hammer and nail then go on together (a perfectly inelastic collision), which leaves the share
``M/(M + m)`` of the energy.

**The blow** (:func:`strike`). What is left is spent as work against the wood; the last blow may have some to spare at the goal. How deep the nail stands after ``n`` blows follows
from the work alone; how long a blow lasts, from the motion against a force that grows with the depth, a piece of a sine on each
of the two stretches.

**Assumed**, not measured: the nail's thickness (3.3 mm, for its mass), the way it has to go (50 mm), the 75 kg of somebody who
leans on it, and that wood resists a blow as it resists slow pressing.

**Left out**: the arm's own mass, which a real swing must speed up too (so a light hammer is far slower than here); the hand's push
and the weight during the blow itself; the bounce of steel on steel, a bending nail, the split wood; the short, far higher force
with which the two steels knock against each other.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The wood's resistance grows by so much for each millimetre, N/mm: first while the point goes in, then while the shank follows.
#: 60 and 224 kgf at 10 and 47.5 mm in the paper's Fig. 1.
POINT_N_MM = 59.0
SHANK_N_MM = 43.0
#: Where the one passes into the other, mm.
BREAK_MM = 10.0
#: So deep the nail is to go, mm.
GOAL_MM = 50.0
#: The nail's mass, kg: steel, 65 mm long and 3.3 mm thick.
NAIL_KG = 0.0044
#: Somebody who leans on the nail with all his weight.
BODY_KG = 75.0

#: What can be asked: lowest and highest.
PUSH_N = (10.0, 100.0)
PATH_M = (0.1, 1.0)
HAMMER_KG = (0.1, 2.0)

#: A blow that would have a billionth of its work left to do is not struck: it is rounding.
ROUNDING = 1e-9


@dataclass(frozen=True)
class Swing:
    #: The hand's steady push, N.
    push_n: float = 25.0
    #: The way over which it pushes the head, m.
    path_m: float = 0.5
    #: The hammer's head, kg.
    hammer_kg: float = 0.5

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.push_n, PUSH_N, "the hand pushes with 10 to 100 N"),
            (self.path_m, PATH_M, "the swing is 0.1 to 1 m long"),
            (self.hammer_kg, HAMMER_KG, "the hammer weighs 0.1 to 2 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class HammernailFigures:
    #: The work of the hand in one swing.
    energy_j: float
    #: How fast the head arrives, and how long the swing took.
    speed_m_s: float
    swing_s: float
    #: What of the energy hammer and nail keep together.
    share: float
    blows: int
    #: What the wood holds against the nail at the end.
    goal_n: float
    #: How deep the same push gets the nail without a swing, and how deep somebody's whole weight.
    pressed_mm: float
    leaned_mm: float


@dataclass(frozen=True)
class Blow:
    from_mm: float
    to_mm: float
    #: The wood's force: averaged over the way, and at the end.
    mean_n: float
    peak_n: float
    lasts_ms: float


def resistance(depth_mm: float) -> float:
    """With what the wood holds against a nail so deep, N."""
    return POINT_N_MM * min(depth_mm, BREAK_MM) + SHANK_N_MM * max(depth_mm - BREAK_MM, 0.0)


def work(depth_mm: float) -> float:
    """The work to bring the nail so deep, J: the area under the resistance."""
    point = min(depth_mm, BREAK_MM)
    shank = max(depth_mm - BREAK_MM, 0.0)
    return (POINT_N_MM * point**2 / 2 + POINT_N_MM * BREAK_MM * shank + SHANK_N_MM * shank**2 / 2) / 1000


def depth_for(work_j: float) -> float:
    """How deep so much work brings the nail, mm, and never deeper than it is to go."""
    if work_j >= work(GOAL_MM):
        return GOAL_MM
    at_break = POINT_N_MM * BREAK_MM
    if work_j <= work(BREAK_MM):
        return math.sqrt(2000 * work_j / POINT_N_MM)
    left = 1000 * (work_j - work(BREAK_MM))
    return BREAK_MM + 2 * left / (at_break + math.sqrt(at_break**2 + 2 * SHANK_N_MM * left))


def pressed_to(force_n: float) -> float:
    """How deep a steady force presses the nail, mm: where the wood holds against it with as much."""
    at_break = POINT_N_MM * BREAK_MM
    if force_n <= at_break:
        return force_n / POINT_N_MM
    return min(GOAL_MM, BREAK_MM + (force_n - at_break) / SHANK_N_MM)


def figures(swing: Swing) -> HammernailFigures:
    """What holds for every blow of this swing."""
    energy = swing.push_n * swing.path_m
    speed = math.sqrt(2 * energy / swing.hammer_kg)
    share = swing.hammer_kg / (swing.hammer_kg + NAIL_KG)
    return HammernailFigures(
        energy_j=energy,
        speed_m_s=speed,
        swing_s=2 * swing.path_m / speed,
        share=share,
        blows=math.ceil(work(GOAL_MM) / (energy * share) - ROUNDING),
        goal_n=resistance(GOAL_MM),
        pressed_mm=pressed_to(swing.push_n),
        leaned_mm=pressed_to(BODY_KG * G),
    )


def lasts(start_mm: float, end_mm: float, energy_j: float, mass_kg: float) -> float:
    """How long hammer and nail take from one depth to the other, ms, if they set out with this energy. On each stretch the
    resistance is that of a spring, so the way is a piece of a sine and the time an angle over ``ω``."""
    total = 0.0
    for low, high, per_mm in ((0.0, BREAK_MM, POINT_N_MM), (BREAK_MM, GOAL_MM, SHANK_N_MM)):
        a, b = max(start_mm, low), min(end_mm, high)
        if b <= a:
            continue
        omega = math.sqrt(1000 * per_mm / mass_kg)
        # As if a spring of this stiffness had been pressed so far, m; and the speed left there, m/s.
        phases = [
            math.atan2(
                omega * resistance(x) / (1000 * per_mm),
                math.sqrt(2 * max(energy_j - (work(x) - work(start_mm)), 0.0) / mass_kg),
            )
            for x in (a, b)
        ]
        total += (phases[1] - phases[0]) / omega
    return 1000 * total


def strike(swing: Swing, number: int) -> Blow:
    """The first, second, ... blow of this swing; the last one ends where the nail is to stand."""
    shown = figures(swing)
    if not 1 <= number <= shown.blows:
        raise ValueError("there is no such blow")
    each = shown.energy_j * shown.share
    start, end = depth_for((number - 1) * each), depth_for(number * each)
    return Blow(
        from_mm=start,
        to_mm=end,
        mean_n=1000 * (work(end) - work(start)) / (end - start),
        peak_n=resistance(end),
        lasts_ms=lasts(start, end, each, swing.hammer_kg + NAIL_KG),
    )
