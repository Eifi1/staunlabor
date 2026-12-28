"""The giant swing on the high bar: a gymnast circles the bar, and a small bend makes up for the friction.

**The model.** The body hangs from the bar by its hands as a pendulum whose length changes: its centre of mass is ``r`` from the
bar, and about the bar it has the moment of inertia ``I = m·r² + I_c`` (the parallel axis theorem). Bending at hips and shoulders
brings the centre of mass nearer the bar, from ``r₀`` to ``r₀ − d``; ``I_c``, the moment about the centre of mass itself, is kept,
and the muscles that turn the legs against the trunk are not followed one by one. Friction at the hands and the air's drag stand
as one constant torque ``τ``, which takes ``W = 2π·τ`` from every full turn.

With ``θ`` from the handstand and the angular momentum about the bar ``L = I·ω``, only gravity and that torque change ``L``:
``dL/dt = m·g·r·sin θ − τ``. Since ``dt = I·dθ/L``, this is ``d(L²)/dθ = 2·I·(m·g·r·sin θ − τ)``: the angle is the clock, a bend is
told by the angles it runs over, and the whole turn is an integral (Simpson's rule, a quarter of a degree a step). At the lowest
point gravity has no lever, so a bend there leaves ``L`` as it is while ``I`` falls, and ``ω`` and the energy ``L²/(2I)`` rise: the
"same mechanism that causes a figure skater to spin faster" (Wikipedia, "Swing (seat)"). Near the top the body is slow, and
stretching costs little speed and lifts the centre of mass.

**A bend at once** (:func:`instant_gain_j`). Bent in no time at the very bottom and stretched at the very top, a turn adds
``2·m·g·(r₀ − r₁·q) − W·(1 + q)/2`` with ``q = I₁/I₀``, whatever the speed: derived here from the energies of the two halves.

**The numbers.** Mass 65.4 kg, 98.5 kg·m² about the bar and 13.8 kg·m² about the centre of mass are one elite athlete's, stretched
out, measured by Huber, Cagran and Müller (ISB 2009); ``r₀ = 1.138 m`` follows. The loss of 120 J a turn, the push at the start and
the 60° a bend takes are **assumed**: no source read has the friction alone. Okamoto and others filmed five gymnasts and found
24.3 % of the energy gone at the bottom, part of it only stored in the bent bar, and recovered in the first half of the upswing,
where hips and shoulders worked.

**Left out:** the bar's own spring, which stores energy and gives it back; the legs swinging ahead of the trunk; the drag's growth
with speed; what muscles can do. So the model bends best at the very bottom, while the filmed gymnasts bent after it.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G

#: Huber and others 2009: the athlete, kg, his moment of inertia about the bar and about his centre of mass, stretched, kg·m².
MASS_KG = 65.4
BAR_KG_M2 = 98.5
CENTRE_KG_M2 = 13.8
#: r₀: from the bar to the stretched body's centre of mass, m.
ARM_M = math.sqrt((BAR_KG_M2 - CENTRE_KG_M2) / MASS_KG)
#: The angle a bend, or a stretch, takes: assumed, °.
MOVE_DEG = 60.0
#: The step of a swing and of the gain's integral, °: binary fractions, so that the angles add up exactly.
STEP_DEG = 0.25
GAIN_STEP_DEG = 1.0
HALVINGS = 30
#: After so many turns the page's swing is over.
MOST_TURNS = 5
#: The bounds: the bend, m; the loss, J a turn; the push, m/s; the middle of the bend past the bottom, of the stretch past the top, °.
MOST_SHORTEN_M = 0.12
MOST_LOSS_J = 250.0
PUSH_MS = (0.3, 3.0)
BEND_DEG = (-60.0, 60.0)
STRETCH_DEG = (-50.0, 50.0)

#: A bend (1) or a stretch (0) and the angle it begins at, ° from the first handstand.
Move = tuple[float, int]


@dataclass(frozen=True)
class Giant:
    #: d: how much nearer the bar the bend brings the centre of mass.
    shorten_m: float = 0.05
    #: W: what friction and air take from a full turn.
    loss_j: float = 120.0
    #: The centre of mass' speed in the first handstand.
    push_ms: float = 1.0
    bend_deg: float = 0.0
    stretch_deg: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.shorten_m) and 0 <= self.shorten_m <= MOST_SHORTEN_M):
            raise ValueError("the bend brings the centre of mass 0 to 12 cm nearer the bar")
        if not (math.isfinite(self.loss_j) and 0 <= self.loss_j <= MOST_LOSS_J):
            raise ValueError("friction takes 0 to 250 J a turn")
        if not (math.isfinite(self.push_ms) and PUSH_MS[0] <= self.push_ms <= PUSH_MS[1]):
            raise ValueError("the gymnast starts at 0.3 to 3 m/s")
        if not (math.isfinite(self.bend_deg) and BEND_DEG[0] <= self.bend_deg <= BEND_DEG[1]):
            raise ValueError("the bend is 60 degrees before to 60 past the bottom")
        if not (math.isfinite(self.stretch_deg) and STRETCH_DEG[0] <= self.stretch_deg <= STRETCH_DEG[1]):
            raise ValueError("the stretch is 50 degrees before to 50 past the top")


@dataclass(frozen=True)
class State:
    #: θ from the first handstand, on through the turns.
    theta_deg: float
    #: L², (kg·m²/s)²; naught where the swing has come to a stop.
    squared: float
    t_s: float


@dataclass(frozen=True)
class Moment:
    #: 0 stretched, 1 bent; r.
    bent: float
    arm_m: float
    #: The centre of mass' speed.
    speed_ms: float
    #: The force on the hands over the gymnast's weight.
    weights: float
    #: Kinetic energy and height, the bar's height as naught.
    energy_j: float


@dataclass(frozen=True)
class GiantFigures:
    #: What a turn with bend and stretch adds to the energy, and one with both done at once at the bottom and the top.
    gain_j: float
    instant_gain_j: float
    #: The least bend, at these moments, that makes up for the loss; None if the deepest does not.
    needed_m: float | None
    #: The first turn: where it ends, 360° if it comes round; how long it takes; the greatest force and where; the speed at the bottom.
    end_deg: float
    time_s: float
    peak_weights: float
    peak_deg: float
    low_ms: float
    #: The same push without any bend: where that turn ends.
    straight_end_deg: float


def _shape(giant: Giant, moves: list[Move], theta_deg: float) -> tuple[float, float, float, float]:
    """The bend 0 to 1 at ``theta_deg``, then ``r``, ``dr/dθ`` and ``d²r/dθ²``: an even fifth-order step, so the force has no jump."""
    begun = [move for move in moves if move[0] <= theta_deg]
    if not begun:
        return 0.0, ARM_M, 0.0, 0.0
    at, to = begun[-1]
    x = min(1.0, (theta_deg - at) / MOVE_DEG)
    share = x**3 * (10 - 15 * x + 6 * x * x)
    bent = share if to else 1 - share
    width = math.radians(MOVE_DEG)
    way = -giant.shorten_m if to else giant.shorten_m
    first = way * 30 * x * x * (1 - x) ** 2 / width
    second = way * 60 * x * (1 - x) * (1 - 2 * x) / width**2
    return bent, ARM_M - giant.shorten_m * bent, first, second


def _inertia(arm_m: float) -> float:
    return MASS_KG * arm_m * arm_m + CENTRE_KG_M2


def _torque(giant: Giant, arm_m: float, theta_deg: float) -> float:
    return MASS_KG * G * arm_m * math.sin(math.radians(theta_deg)) - giant.loss_j / (2 * math.pi)


def _slope(giant: Giant, moves: list[Move], theta_deg: float) -> float:
    """``d(L²)/dθ``."""
    arm = _shape(giant, moves, theta_deg)[1]
    return 2 * _inertia(arm) * _torque(giant, arm, theta_deg)


def _simpson(giant: Giant, moves: list[Move], theta_deg: float, step_deg: float) -> float:
    ends = _slope(giant, moves, theta_deg) + _slope(giant, moves, theta_deg + step_deg)
    return math.radians(step_deg) / 6 * (ends + 4 * _slope(giant, moves, theta_deg + step_deg / 2))


def planned(giant: Giant) -> list[Move]:
    """Bend and stretch in every turn, their middles at the giant's two moments."""
    moves: list[Move] = []
    for turn in range(MOST_TURNS):
        moves.append((360.0 * turn + 180 + giant.bend_deg - MOVE_DEG / 2, 1))
        moves.append((360.0 * turn + 360 + giant.stretch_deg - MOVE_DEG / 2, 0))
    return moves


def start(giant: Giant) -> State:
    momentum = BAR_KG_M2 * giant.push_ms / ARM_M
    return State(theta_deg=0.0, squared=momentum * momentum, t_s=0.0)


def advance(giant: Giant, moves: list[Move], s: State) -> State:
    """A quarter of a degree on, or to where the body stops."""
    after = s.squared + _simpson(giant, moves, s.theta_deg, STEP_DEG)
    part = 1.0 if after > 0 else s.squared / (s.squared - after)
    theta = s.theta_deg + STEP_DEG * part
    left = max(0.0, after)
    before_w = math.sqrt(s.squared) / _inertia(_shape(giant, moves, s.theta_deg)[1])
    after_w = math.sqrt(left) / _inertia(_shape(giant, moves, theta)[1])
    # The way over the mean speed: exact for a steady acceleration, and finite where the body stops.
    return State(theta, left, s.t_s + 2 * math.radians(STEP_DEG * part) / (before_w + after_w))


def moment(giant: Giant, moves: list[Move], s: State) -> Moment:
    bent, arm, first, second = _shape(giant, moves, s.theta_deg)
    inertia, theta = _inertia(arm), math.radians(s.theta_deg)
    turning = s.squared / inertia**2  # ω²
    # dω/dt = ½·d(ω²)/dθ, with I changing under it.
    speeding = _torque(giant, arm, s.theta_deg) / inertia - turning * 2 * MASS_KG * arm * first / inertia
    outward = second * turning + first * speeding - arm * turning + G * math.cos(theta)
    along = arm * speeding + 2 * first * turning - G * math.sin(theta)
    square = turning * (arm * arm + first * first)
    energy = 0.5 * inertia * turning + 0.5 * MASS_KG * first * first * turning + MASS_KG * G * arm * math.cos(theta)
    return Moment(bent, arm, math.sqrt(square), math.hypot(outward, along) / G, energy)


def _first_turn(giant: Giant, moves: list[Move]) -> Iterator[State]:
    s = start(giant)
    yield s
    while s.theta_deg < 360 and s.squared > 0:
        s = advance(giant, moves, s)
        yield s


def gain_j(giant: Giant) -> float:
    """What a turn adds to the energy, at the same place and stretched, at any speed: ``ΔL²/(2·I₀)`` from one horizontal to the next."""
    moves, total = planned(giant), 0.0
    for k in range(round(360 / GAIN_STEP_DEG)):
        total += _simpson(giant, moves, 90 + k * GAIN_STEP_DEG, GAIN_STEP_DEG)
    return total / (2 * BAR_KG_M2)


def instant_gain_j(giant: Giant) -> float:
    """The same with the bend at once at the bottom and the stretch at once at the top."""
    arm = ARM_M - giant.shorten_m
    share = _inertia(arm) / BAR_KG_M2
    return 2 * MASS_KG * G * (ARM_M - arm * share) - giant.loss_j * (1 + share) / 2


def _needed_m(giant: Giant) -> float | None:
    if giant.loss_j == 0:
        return 0.0
    low, high = 0.0, MOST_SHORTEN_M
    if gain_j(replace(giant, shorten_m=high)) < 0:
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if gain_j(replace(giant, shorten_m=middle)) < 0:
            low = middle
        else:
            high = middle
    return high


def figures(giant: Giant) -> GiantFigures:
    """The page's numbers for ``giant``."""
    moves = planned(giant)
    turn = list(_first_turn(giant, moves))
    forces = [moment(giant, moves, s).weights for s in turn]
    peak = max(range(len(turn)), key=forces.__getitem__)
    end = turn[-1]
    return GiantFigures(
        gain_j=gain_j(giant),
        instant_gain_j=instant_gain_j(giant),
        needed_m=_needed_m(giant),
        end_deg=end.theta_deg,
        time_s=end.t_s,
        peak_weights=forces[peak],
        peak_deg=turn[peak].theta_deg,
        low_ms=moment(giant, moves, turn[round(180 / STEP_DEG)]).speed_ms,
        straight_end_deg=list(_first_turn(giant, []))[-1].theta_deg,
    )
