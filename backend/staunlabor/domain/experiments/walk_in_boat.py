"""Walking in a boat: the boat slides back under the walker, and what the water does with it afterwards.

**Without the water's drag.** Walker ``m`` and boat ``M`` float at rest. Nothing pushes them along the water from
outside, so their common centre of mass stays where it is (Wikipedia, "Center of mass"). Walking ``L`` along the boat,
the walker shifts the boat back by ``m·L/(m + M)`` and comes ``M·L/(m + M)`` closer to the jetty. How fast does not matter.

**With drag.** The water is something outside: it brakes the boat, that is, pushes it towards the jetty while it slides
away. With ``u`` the walker's speed along the boat and ``V`` the boat's over the ground, the momentum of both is
``P = (m + M)·V + m·u`` and only the drag changes it: ``dP/dt = −F(V)`` (:func:`run`). When the walker stops, ``P`` is
what the water has given, and it carries both back towards the jetty.

**Two laws of drag.** ``F = F₀·(|V|/0.5 m/s)ⁿ`` against the motion (:func:`drag`), ``F₀`` the reader's.

* ``n = 1``. Then ``P + b·X`` stays naught, ``X`` the boat's place: with both at rest again ``X = 0``. However weak the
  drag, the boat creeps back to exactly where it began, by ``e`` in ``τ = (m + M)/b``. Chang and Jeon (arXiv:1302.2109)
  call this damping-induced self-recovery and prove it for a whole class of machines.
* ``n = 1.9``. A ship's model 4.46 m long, towed in a tank, was measured from 0.555 m/s upwards: up to 1.277 m/s its
  resistance grows as the speed's power 1.92 (derived from the table in the tutorial of Istanbul Technical University).
  The sliding away is then braked more than the slow return, so the boat comes back past its start. The model
  continues the power down to creeping speeds, where nothing was measured.

**What is assumed.** The walk begins and ends smoothly, ``u = ū·(1 − cos 2πt/T)``. Boat 4 m long, its bow half a metre
from the jetty, three steps of 70 cm. The start's 2 N at half a metre a second are the towed model's, by the square of
the speed and rounded.

**Left out.** The water a boat drags along as it starts, the waves in a small basin, wind and current, the mooring line,
the boat's rocking and its turning, what happens after the bow has touched the jetty, and the step ashore itself.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Water = Literal["none", "linear", "towed"]

#: The speed at which the drag slider is read, m/s.
REF_MS = 0.5
#: The drag's power of the speed.
POWER = {"linear": 1.0, "towed": 1.9}
#: The boat's length, the walker's first place from the stern, and the bow's distance from the jetty, m.
BOAT_M = 4.0
STERN_M = 0.6
GAP_M = 0.5
#: How long the boat is watched after the walk, s, and the steps' number in the walk and length after it, s.
WATCH_S = 120.0
WALK_STEPS = 200
REST_STEP_S = 0.1
#: The sliders' ends.
WALKER_KG = (30.0, 120.0)
BOAT_KG = (40.0, 500.0)
WAY_M = (0.5, 3.0)
PACE_MS = (0.2, 1.5)
DRAG_N = (0.2, 20.0)


@dataclass(frozen=True)
class Setup:
    """Who walks in what: masses in kg, the way along the boat in m, its mean speed in m/s, the law of the water's drag,
    and the drag at half a metre a second in N."""

    walker_kg: float = 70.0
    boat_kg: float = 80.0
    way_m: float = 2.1
    pace_ms: float = 0.7
    water: Water = "none"
    drag_n: float = 2.0

    def __post_init__(self) -> None:
        if self.water not in ("none", "linear", "towed"):
            raise ValueError("the water brakes not at all, linearly or as a towed hull")
        for value, (low, high), name in (
            (self.walker_kg, WALKER_KG, "the walker's mass"),
            (self.boat_kg, BOAT_KG, "the boat's mass"),
            (self.way_m, WAY_M, "the way along the boat"),
            (self.pace_ms, PACE_MS, "the walking speed"),
            (self.drag_n, DRAG_N, "the drag at half a metre a second"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name}: {low} to {high}")


@dataclass(frozen=True)
class Moment:
    """One moment: the time in s, the walker's way along the boat and the boat's place over the ground in m (towards the
    jetty counts up, the start is naught), and the boat's speed in m/s."""

    t_s: float
    along_m: float
    boat_m: float
    speed_ms: float


@dataclass(frozen=True)
class WalkFigures:
    """The page's figures: the walk's time, the boat's place and the walker's way over the ground at its end, how far
    the common centre of mass has moved by then, the momentum the water has given, the place when the watching ends, how
    long it lasted, whether the bow touched the jetty, and when the boat was back at its start (or None)."""

    walk_s: float
    boat_m: float
    ground_m: float
    centre_m: float
    momentum: float
    last_m: float
    last_s: float
    touched: bool
    back_s: float | None


def drag(s: Setup, speed_ms: float) -> float:
    """The water's force on the boat, N, against its motion."""
    if s.water == "none":
        return 0.0
    return -math.copysign(s.drag_n * (abs(speed_ms) / REF_MS) ** POWER[s.water], speed_ms)


def walk(s: Setup, t: float) -> tuple[float, float]:
    """The walker's way along the boat, m, and speed along it, m/s, at the time ``t``."""
    whole = s.way_m / s.pace_ms
    if t >= whole:
        return s.way_m, 0.0
    turn = 2 * math.pi * t / whole
    return s.pace_ms * t - s.way_m * math.sin(turn) / (2 * math.pi), s.pace_ms * (1 - math.cos(turn))


def run(s: Setup) -> list[Moment]:
    """The walk and what follows, by Runge and Kutta's steps, until the watching ends or the bow touches the jetty."""
    total = s.walker_kg + s.boat_kg
    whole = s.way_m / s.pace_ms

    def speed(t: float, momentum: float) -> float:
        return (momentum - s.walker_kg * walk(s, t)[1]) / total

    x, p = 0.0, 0.0
    out = [Moment(0.0, 0.0, 0.0, 0.0)]
    rests = round(WATCH_S / REST_STEP_S)
    for k in range(WALK_STEPS + rests):
        walking = k < WALK_STEPS
        t = whole * k / WALK_STEPS if walking else whole + REST_STEP_S * (k - WALK_STEPS)
        dt = whole / WALK_STEPS if walking else REST_STEP_S
        v1 = speed(t, p)
        f1 = drag(s, v1)
        v2 = speed(t + dt / 2, p + f1 * dt / 2)
        f2 = drag(s, v2)
        v3 = speed(t + dt / 2, p + f2 * dt / 2)
        f3 = drag(s, v3)
        v4 = speed(t + dt, p + f3 * dt)
        moved = dt * (v1 + 2 * v2 + 2 * v3 + v4) / 6
        p += dt * (f1 + 2 * f2 + 2 * f3 + drag(s, v4)) / 6
        if x + moved >= GAP_M:
            t += dt * (GAP_M - x) / moved
            out.append(Moment(t, walk(s, t)[0], GAP_M, speed(t, p)))
            return out
        x += moved
        out.append(Moment(t + dt, walk(s, t + dt)[0], x, speed(t + dt, p)))
    return out


def figures(s: Setup, moments: list[Moment]) -> WalkFigures:
    """The figures the page shows, read off a run."""
    end, last = moments[WALK_STEPS], moments[-1]
    total = s.walker_kg + s.boat_kg
    back = None
    if s.water == "towed":
        # The linear law only nears the start; without drag nothing returns.
        for a, b in zip(moments[WALK_STEPS:], moments[WALK_STEPS + 1 :], strict=False):
            if a.boat_m < 0 <= b.boat_m:
                back = a.t_s - a.boat_m * (b.t_s - a.t_s) / (b.boat_m - a.boat_m)
                break
    return WalkFigures(
        walk_s=end.t_s,
        boat_m=end.boat_m,
        ground_m=s.way_m + end.boat_m,
        centre_m=end.boat_m + s.walker_kg * s.way_m / total,
        momentum=total * end.speed_ms,
        last_m=last.boat_m,
        last_s=last.t_s - end.t_s,
        touched=last.boat_m >= GAP_M,
        back_s=back,
    )
