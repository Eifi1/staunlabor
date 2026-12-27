"""The creaking door (the page ``creakingdoor``): a box on a belt, held back by a spring, that jerks when the belt runs slowly
and glides when it runs fast; and sixty such boxes in a row as a fault in the earth.

A door's hinge is a pin turning in a sleeve. Nobody measured one for this page, so the page shows the same thing large and slow:
a box of a kilogram on a running belt, tied to a wall by a spring. Pulled by its spring over a table at rest it would do the
same; on a belt it stays in the picture.

**The friction** (:func:`_friction_n`). At rest it holds up to ``μ_s·N``. In sliding it falls with the speed ``w`` between box and
belt, ``N·(μ_k + s·(μ_s − μ_k)/(1 + w/w₀))``, and a drag ``c·w`` rises with it; ``s`` is what is left of the difference once the box
is loose. So it has a lowest point, at ``w* = w₀·(√(s·N·(μ_s − μ_k)/(c·w₀)) − 1)``. This is the shape of F.-J. Elmer's figure 1a ("Nonlinear dynamics of dry friction",
chao-dyn/9707004); the falling part is written like the velocity-weakening friction of the earthquake models.

**Two speeds** (:func:`figures`). Even gliding is stable only where friction rises with the speed, so from ``w*`` up (Elmer). Jerks
once begun go on up to a higher speed: every jerk starts alike, the box moving with the belt and the spring stretched to
``μ_s·N/k``, so following one of them tells whether the box catches on the belt again. Between the two speeds both motions exist.

**The fault** (:func:`fault`). The chain of R. Burridge and L. Knopoff, as T. Mori and H. Kawamura write it (physics/0504218, eq. 2
and 3): each block hangs on the plate by one spring and on its neighbours by others, the friction falls with speed, no block slides
back, and the plate stands still while a quake runs. Here 60 blocks, free ends, ``l = 2``, ``α = 3``, ``σ = 0.01``.

**Assumed**: every number of the box but gravity: sliding friction 0.3, ``s`` = 0.3, ``w₀`` = 3 cm/s, the drag 1.5 kg/s.

**What it leaves out**: friction at rest that grows with waiting, and the creep before a jerk, which governed the motion of paper on
paper at very low speeds (Baumberger, Heslot and Perrin's experiments, as Y. F. Lim and K. Chen sum them up in cond-mat/9803217); the
turning and the sound of a hinge; and of a fault its depth, its water and rock, the waves and the aftershocks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

#: Standard gravity, m/s².
G0 = 9.80665
#: The box's friction in fast sliding, the speed over which it falls to there, m/s, and the drag, kg/s: assumed.
SLIDE_MU = 0.3
FALL_M_S = 0.03
DRAG_KG_S = 1.5
#: Of what friction at rest holds more than that, so much is left as the sliding begins: assumed.
LEFT_SHARE = 0.3
#: One step of the box's motion, s; two of a pull's readings are so many steps apart.
STEP_S = 0.001
SAMPLE_STEPS = 10
#: A jerk that has not ended after so long, s, is none.
LONGEST_SLIP_S = 5.0
#: How often the interval round the highest jerking speed is halved.
HALVINGS = 20
#: The highest speed of the belt that is tried for jerks, m/s.
FASTEST_M_S = 1.0
#: The springs for which the map's border is worked out, N/m.
BORDER_N_M = (50.0, 75.0, 110.0, 160.0, 230.0, 330.0, 500.0)

SPEEDS_M_S = (0.02, 0.5)
SPRINGS_N_M = (50.0, 500.0)
MASSES_KG = (0.5, 2.0)
STICK_MUS = (0.3, 0.6)

#: The fault: blocks, the stiffness between neighbours against that to the plate (l²), how steeply friction falls (α), its drop at
#: the start (σ), the step in time, the quakes left out at the beginning and those kept.
BLOCKS = 60
NEIGHBOUR = 4.0
WEAKENING = 3.0
DROP = 0.01
FAULT_STEP = 0.04
RUN_IN = 200
QUAKES = 400
SEED = 7

Regime = Literal["jerks", "both", "glides"]


@dataclass(frozen=True)
class Box:
    """The belt's speed, the spring, the box's mass and its friction at rest."""

    speed_m_s: float = 0.05
    spring_n_m: float = 60.0
    mass_kg: float = 1.0
    stick_mu: float = 0.5


@dataclass(frozen=True)
class State:
    """How far the spring is stretched, m, how fast the box moves, m/s, and whether it sticks to the belt."""

    stretch_m: float
    moves_m_s: float
    sticks: bool


@dataclass(frozen=True)
class Jerk:
    """The jerks: how often a second, how far the box slides on the belt in one, m, and the spring's greatest and least pull, N."""

    rate_hz: float
    slide_m: float
    most_n: float
    least_n: float


@dataclass(frozen=True)
class BoxFigures:
    regime: Regime
    #: Even gliding is stable from here on.
    glide_from_m_s: float
    #: Jerks once begun go on up to here, for this spring and for those of ``BORDER_N_M``.
    jerk_until_m_s: float
    curve: tuple[float, ...]
    jerk: Jerk | None
    #: The spring's pull while the box glides, N.
    friction_n: float


@dataclass(frozen=True)
class _Slip:
    """One slip: how long it lasts, s, and the spring's stretch at its end, at its most and at its least, m."""

    lasts_s: float
    caught_m: float
    most_m: float
    least_m: float


def _checked(box: Box) -> None:
    bounds = (
        (box.speed_m_s, SPEEDS_M_S, "the belt runs at 0.02 to 0.5 m/s"),
        (box.spring_n_m, SPRINGS_N_M, "the spring has 50 to 500 N/m"),
        (box.mass_kg, MASSES_KG, "the box weighs 0.5 to 2 kg"),
        (box.stick_mu, STICK_MUS, "the friction at rest is 0.3 to 0.6"),
    )
    for value, (low, high), says in bounds:
        if not (math.isfinite(value) and low <= value <= high):
            raise ValueError(says)


def _hold_n(box: Box) -> float:
    """The most that friction holds at rest."""
    return box.stick_mu * box.mass_kg * G0


def _friction_n(box: Box, slide_m_s: float) -> float:
    """Friction at a sliding speed between box and belt; it always acts against the sliding."""
    load = box.mass_kg * G0
    more = LEFT_SHARE * (box.stick_mu - SLIDE_MU)
    return load * (SLIDE_MU + more / (1.0 + slide_m_s / FALL_M_S)) + DRAG_KG_S * slide_m_s


def _slid(box: Box, x: float, u: float) -> tuple[float, float]:
    """One step of a sliding box by Runge and Kutta's rule: the spring's stretch and the box's speed after it. Which way the box
    slides stays as it is all through the step: a friction that turned about within it would never let the box reach the belt."""
    belt = box.speed_m_s
    way = 1.0 if u <= belt else -1.0

    def a(stretch: float, moves: float) -> float:
        friction = way * _friction_n(box, max(0.0, way * (belt - moves)))
        return (friction - box.spring_n_m * stretch) / box.mass_kg

    h = STEP_S
    a1 = a(x, u)
    u2 = u + h / 2.0 * a1
    a2 = a(x + h / 2.0 * u, u2)
    u3 = u + h / 2.0 * a2
    a3 = a(x + h / 2.0 * u2, u3)
    u4 = u + h * a3
    a4 = a(x + h * u3, u4)
    return x + h / 6.0 * (u + 2.0 * u2 + 2.0 * u3 + u4), u + h / 6.0 * (a1 + 2.0 * a2 + 2.0 * a3 + a4)


def step(box: Box, state: State) -> State:
    """The box one step on. It comes loose when the spring pulls harder than friction holds, and sticks once it is as fast as the
    belt and the spring can be held."""
    belt = box.speed_m_s
    hold = _hold_n(box)
    if state.sticks:
        x = state.stretch_m + belt * STEP_S
        return State(x, belt, box.spring_n_m * x <= hold)
    x, u = _slid(box, state.stretch_m, state.moves_m_s)
    caught = (belt - state.moves_m_s) * (belt - u) <= 0.0 and state.moves_m_s != belt
    if caught and abs(box.spring_n_m * x) <= hold:
        return State(x, belt, True)
    return State(x, u, False)


def record(box: Box, start: State, samples: int) -> tuple[tuple[State, ...], State]:
    """The box followed for ``samples`` readings, one every ``SAMPLE_STEPS`` steps, and where it is at the end."""
    _checked(box)
    kept = []
    state = start
    for _ in range(samples):
        kept.append(state)
        for _ in range(SAMPLE_STEPS):
            state = step(box, state)
    return tuple(kept), state


def _one_slip(box: Box) -> _Slip | None:
    """One jerk from the moment the box comes loose; ``None`` if the box swings back without catching on the belt."""
    belt = box.speed_m_s
    state = State(_hold_n(box) / box.spring_n_m, belt, False)
    most = least = state.stretch_m
    fell = False
    for i in range(1, round(LONGEST_SLIP_S / STEP_S) + 1):
        after = step(box, state)
        most = max(most, after.stretch_m)
        least = min(least, after.stretch_m)
        if after.sticks:
            return _Slip(i * STEP_S, after.stretch_m, most, least)
        # It stayed behind, caught up and stays behind again: the belt was not reached, and next time it will be missed by more.
        slower = after.moves_m_s < state.moves_m_s
        if fell and slower:
            return None
        if not slower and i > 1 and state.moves_m_s < belt:
            fell = True
        state = after
    return None


def _glide_from_m_s(box: Box) -> float:
    """The speed at which friction is least: above it a gliding box goes on gliding. Naught where friction never falls."""
    drop = LEFT_SHARE * box.mass_kg * G0 * (box.stick_mu - SLIDE_MU)
    return FALL_M_S * (math.sqrt(max(1.0, drop / (DRAG_KG_S * FALL_M_S))) - 1.0)


@lru_cache(maxsize=512)
def _jerk_until_m_s(spring_n_m: float, mass_kg: float, stick_mu: float) -> float:
    """The highest speed of the belt at which jerks once begun go on; naught where sliding is no easier than sticking."""
    if stick_mu <= SLIDE_MU:
        return 0.0
    low = _glide_from_m_s(Box(FASTEST_M_S, spring_n_m, mass_kg, stick_mu))
    high = FASTEST_M_S
    for _ in range(HALVINGS):
        middle = (low + high) / 2.0
        if _one_slip(Box(middle, spring_n_m, mass_kg, stick_mu)) is None:
            high = middle
        else:
            low = middle
    return low


def figures(box: Box) -> BoxFigures:
    """What the box does at this speed, and up to which speeds it does so, for its spring and for others."""
    _checked(box)
    belt = box.speed_m_s
    glide_from = _glide_from_m_s(box)
    jerk_until = _jerk_until_m_s(box.spring_n_m, box.mass_kg, box.stick_mu)
    border = tuple(_jerk_until_m_s(spring, box.mass_kg, box.stick_mu) for spring in BORDER_N_M)
    slip = _one_slip(box) if belt <= jerk_until else None
    if slip is None:
        return BoxFigures("glides", glide_from, jerk_until, border, None, _friction_n(box, belt))
    round_s = (_hold_n(box) / box.spring_n_m - slip.caught_m) / belt + slip.lasts_s
    jerk = Jerk(
        rate_hz=1.0 / round_s,
        slide_m=belt * round_s,
        most_n=box.spring_n_m * slip.most_m,
        least_n=box.spring_n_m * slip.least_m,
    )
    regime: Regime = "both" if belt >= glide_from else "jerks"
    return BoxFigures(regime, glide_from, jerk_until, border, jerk, _friction_n(box, belt))


@dataclass(frozen=True)
class Quake:
    """One quake of the fault: how far the plate had gone, the first and the last block that slid, and how far all slid together."""

    plate: float
    first: int
    last: int
    slip: float


def _pull(plate: float, u: list[float], i: int) -> float:
    """What the springs pull block ``i`` with, in units of the friction at rest."""
    left = u[i - 1] if i > 0 else u[i]
    right = u[i + 1] if i < len(u) - 1 else u[i]
    return plate - u[i] + NEIGHBOUR * (right - 2.0 * u[i] + left)


def _quake(plate: float, u: list[float], v: list[float], start: int) -> tuple[int, int]:
    """A quake that begins at block ``start``: slides the blocks until all stand again, and tells the first and last that slid."""
    first = last = start
    slides = True
    begins = True
    while slides:
        slides = False
        low, high = max(0, first - 1), min(BLOCKS - 1, last + 1)
        pushes = [_pull(plate, u, i) for i in range(low, high + 1)]
        for i in range(low, high + 1):
            pull = pushes[i - low]
            if v[i] > 0.0 or pull > 1.0 or (begins and i == start):
                friction = (1.0 - DROP) / (1.0 + 2.0 * WEAKENING * v[i] / (1.0 - DROP))
                v[i] = max(0.0, v[i] + FAULT_STEP * (pull - friction))
            if v[i] > 0.0:
                u[i] += FAULT_STEP * v[i]
                slides = True
                first, last = min(first, i), max(last, i)
        begins = False
    return first, last


@lru_cache(maxsize=1)
def fault() -> tuple[Quake, ...]:
    """The fault's quakes one after the other, once the first ``RUN_IN`` have made it forget how it began."""
    draw = SEED
    u = []
    for _ in range(BLOCKS):
        draw = draw * 16807 % 2147483647
        u.append(draw / 2147483647)
    v = [0.0] * BLOCKS
    plate = 0.0
    kept = []
    for number in range(RUN_IN + QUAKES):
        pulls = [_pull(plate, u, i) for i in range(BLOCKS)]
        most = max(pulls)
        plate += 1.0 - most
        before = list(u)
        first, last = _quake(plate, u, v, pulls.index(most))
        if number >= RUN_IN:
            kept.append(
                Quake(plate, first + 1, last + 1, sum(after - was for after, was in zip(u, before, strict=True)))
            )
    return tuple(kept)
