"""The moon walk (the page ``moon``): walking as an inverted pendulum, and why
on the Moon a usual walking pace is already too fast to walk.

The exhibit is a harness that carries five sixths of a visitor's weight, so
the legs bear what they would bear on the Moon. Walking as at home does not
quite work: each step lifts one off the ground, and soon one hops; a jump
takes one far higher than at home and keeps one up far longer.

**Walking.** In walking the body vaults over the straight leg on the ground:
the hip, taken as the body's whole mass, moves on a circle of radius ``L``
(the leg, hip to ground) about the foot. At the top of the arc it moves at
``v``; to stay on the circle it has to be pulled towards the foot with
``v²/L``, and only gravity pulls: a leg can push, it cannot pull. So walking
ends where ``v²/L = g``: the Froude number ``Fr = v²/(g·L)`` is 1, the speed
``√(g·L)``. Along the arc the energy is kept and its two kinds swap as in a
pendulum, ``½·v(θ)² + g·L·cos θ = ½·v² + g·L``: the hip slowest at the top,
where it is highest. ``v`` is the hip's speed there, as the sources take it;
on the way down the hip is faster, so the walker's mean pace differs a little
(on Earth at 1.4 m/s over the top, 1.48 m/s; more than ``v`` below ``Fr`` 0.91).

**The change.** People change to running long before that limit. Kram,
Domingo & Ferris (1997) let people walk and run on a treadmill in a harness
that took part of their weight: down to 0.4 g they changed at much the same
Froude number, below it at a higher one, 1.1 at 0.1 g; Carr & McGee (2009)
fit their values as ``Fr* = 0.42·(g/g₀)^(−0.42)``. The engine takes that fit
(:func:`change_froude`), never above 1: an inverted pendulum cannot walk past
its limit, which the fit crosses below 0.127 g (in the harness the legs still
swung with Earth's weight). The Moon itself was not measured; the fit gives
0.89 there. Astronauts in their suits changed to running already at
``Fr ≈ 0.36`` (Carr & McGee, from the Apollo films): the suit, which the model
does not know, carried part of their weight.

**A step.** The leg sweeps :data:`WALK_SWEEP_RAD` either side of upright
(assumed), a step ``2·L·sin θ₀`` long; its time ``∫ L/v(θ) dθ``, Simpson's
rule over :data:`STEP_PANELS` panels.

**Running, as the page draws it.** Each stride a contact over
:data:`RUN_SWEEP_RAD` either side, crossed at ``v``, and a flight after a light
push up, :data:`RUN_PUSH_M_S` (assumed: on Earth a flight of an eighth of a
second, a jog; on the Moon three quarters of a second, a hop). The contact
itself is not modelled, only drawn.

**A jump.** Straight up at ``w``: up ``h = w²/(2g)``, in the air ``t = 2w/g``;
the same push takes one ``g₀/g`` times as high and as long as on Earth.

What it leaves out: the legs' own mass and swing; knee, ankle and the foot's
roll; both feet on the ground between two steps. At the ends of a step a stiff
leg would have to pull from ``Fr = 3·cos θ₀ − 2`` on (0.82 for 20°), which
real walkers avoid with both feet down there; the model, as its sources, takes
the limit at the top. The air; the suit. Closed forms throughout, no time loop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Surface gravity, m/s²: NASA's planetary fact sheets (the Moon's 1.62, Mars's
#: mean 3.73); Earth's standard gravity, which NASA's Earth sheet names.
MOON_G = 1.62
MARS_G = 3.73
WORLDS: dict[str, float] = {"earth": G, "moon": MOON_G, "mars": MARS_G}

#: The walk–run change, ``Fr* = C·(g/g₀)^k``: Carr & McGee's (2009) power law
#: through Kram, Domingo & Ferris's (1997) measurements from 1 g to 0.1 g.
CHANGE_C = 0.42
CHANGE_K = -0.42
#: Where walking ends: the inverted pendulum's limit at the top of the arc.
LIMIT_FROUDE = 1.0
#: Where the Apollo astronauts changed to running, in their suits (Carr & McGee 2009).
SUITED_FROUDE = 0.36
#: The pace people usually walk at on Earth, m/s (Wikipedia, "Preferred walking speed").
USUAL_PACE_M_S = (1.10, 1.65)

#: The stance leg's sweep either side of upright, walking (assumed): a step of
#: 0.62 m for a leg of 0.9 m.
WALK_SWEEP_RAD = math.radians(20.0)
#: Running as drawn: the leg's sweep in contact, and the light push up that
#: lifts the runner off at the end of each contact (both assumed).
RUN_SWEEP_RAD = math.radians(15.0)
RUN_PUSH_M_S = 0.6
#: Simpson's panels over a step. The integrand peaks over the top for a slow
#: walker in strong gravity (0.05 m/s at 25 m/s², a peak 0.03 rad wide): 512
#: keep even that step's time within 10⁻¹⁰, a usual one within 10⁻¹¹.
STEP_PANELS = 512


@dataclass(frozen=True)
class Walker:
    #: ``g``, m/s².
    gravity_m_s2: float = G
    #: ``L``: the leg, from the hip to the ground, m.
    leg_m: float = 0.9
    #: ``v``: the hip's speed at the top of the arc, m/s.
    speed_m_s: float = 1.4
    #: ``w``: a jump's push, the speed straight up it leaves the ground with, m/s.
    jump_m_s: float = 1.5

    def __post_init__(self) -> None:
        if not 1.0 <= self.gravity_m_s2 <= 25.0:
            raise ValueError("gravity is between 1 and 25 m/s²")
        if not 0.3 <= self.leg_m <= 1.3:
            raise ValueError("the leg is between 0.3 and 1.3 m long")
        if not 0.05 <= self.speed_m_s <= 5.0:
            raise ValueError("the walker goes between 0.05 and 5 m/s")
        if not 0.1 <= self.jump_m_s <= 3.0:
            raise ValueError("a jump leaves the ground at between 0.1 and 3 m/s")


def froude(w: Walker) -> float:
    """``Fr = v²/(g·L)``: the pull the arc needs at its top over the pull gravity gives."""
    return w.speed_m_s**2 / (w.gravity_m_s2 * w.leg_m)


def change_froude(gravity_m_s2: float) -> float:
    """``Fr* = min(1, C·(g/g₀)^k)``: where people change from walking to running."""
    return min(LIMIT_FROUDE, CHANGE_C * (gravity_m_s2 / G) ** CHANGE_K)


def change_speed_m_s(gravity_m_s2: float, leg_m: float) -> float:
    """``v* = √(Fr*·g·L)``."""
    return math.sqrt(change_froude(gravity_m_s2) * gravity_m_s2 * leg_m)


def limit_speed_m_s(gravity_m_s2: float, leg_m: float) -> float:
    """``√(g·L)``: the fastest the hip can go over the top of the arc."""
    return math.sqrt(gravity_m_s2 * leg_m)


def gait(w: Walker) -> str:
    """``walk`` below the change, ``run`` past it while walking would still be
    possible, ``beyond`` past the limit, where it is not."""
    fr = froude(w)
    if fr < change_froude(w.gravity_m_s2):
        return "walk"
    return "run" if fr < LIMIT_FROUDE else "beyond"


def hip_speed_m_s(w: Walker, angle_rad: float) -> float:
    """``v(θ) = √(v² + 2·g·L·(1 − cos θ))``: the hip on the arc, the leg ``θ``
    from upright; the energy kept."""
    return math.sqrt(w.speed_m_s**2 + 2 * w.gravity_m_s2 * w.leg_m * (1 - math.cos(angle_rad)))


def leg_push(w: Walker, angle_rad: float) -> float:
    """What the leg has to push along itself to keep the hip on the arc, per
    kilogram of body, m/s²: gravity's part along the leg less the pull the arc
    needs, ``g·cos θ − v(θ)²/L``. Below naught the leg would have to pull."""
    return w.gravity_m_s2 * math.cos(angle_rad) - hip_speed_m_s(w, angle_rad) ** 2 / w.leg_m


def energies_j_kg(w: Walker, angle_rad: float) -> tuple[float, float]:
    """The kinetic and the potential energy per kilogram, J/kg, with the leg
    ``θ`` from upright: ``½·v(θ)²`` and ``g·L·(cos θ − cos θ₀)``, the height
    above the step's ends."""
    kinetic = hip_speed_m_s(w, angle_rad) ** 2 / 2
    potential = w.gravity_m_s2 * w.leg_m * (math.cos(angle_rad) - math.cos(WALK_SWEEP_RAD))
    return kinetic, potential


def step_time_s(w: Walker) -> float:
    """``T = ∫ L/v(θ) dθ`` from ``−θ₀`` to ``θ₀``: one walking step, by Simpson's rule."""
    a = -WALK_SWEEP_RAD
    h = 2 * WALK_SWEEP_RAD / STEP_PANELS

    def f(angle: float) -> float:
        return w.leg_m / hip_speed_m_s(w, angle)

    inner = sum((4 if j % 2 else 2) * f(a + j * h) for j in range(1, STEP_PANELS))
    return h / 3 * (f(a) + inner + f(WALK_SWEEP_RAD))


def flight(push_m_s: float, gravity_m_s2: float) -> tuple[float, float]:
    """Up and down after a push straight up: how high, ``w²/(2g)``, m, and how
    long, ``2w/g``, s."""
    return push_m_s**2 / (2 * gravity_m_s2), 2 * push_m_s / gravity_m_s2


@dataclass(frozen=True)
class Stride:
    """One step as the page draws it."""

    #: ``walk``, or ``run`` (past the change, and past the limit).
    gait: str
    #: The leg's sweep either side of upright, rad, and the time on the ground, s.
    sweep_rad: float
    contact_s: float
    #: The flight after the contact, s, and how high the hip rises in it, m; naught walking.
    flight_s: float
    rise_m: float
    #: From one foot down to the next, m.
    length_m: float


def stride(w: Walker) -> Stride:
    if gait(w) == "walk":
        length = 2 * w.leg_m * math.sin(WALK_SWEEP_RAD)
        return Stride("walk", WALK_SWEEP_RAD, step_time_s(w), 0.0, 0.0, length)
    reach = 2 * w.leg_m * math.sin(RUN_SWEEP_RAD)
    rise, airborne = flight(RUN_PUSH_M_S, w.gravity_m_s2)
    return Stride("run", RUN_SWEEP_RAD, reach / w.speed_m_s, airborne, rise, reach + w.speed_m_s * airborne)


@dataclass(frozen=True)
class MoonFigures:
    #: ``Fr`` at the walker's speed, and ``Fr*`` on its world.
    froude: float
    change_froude: float
    #: ``v*`` and ``√(g·L)``, m/s.
    change_speed_m_s: float
    limit_speed_m_s: float
    #: ``walk``, ``run`` or ``beyond``.
    gait: str
    #: The jump: how high, m, and how long in the air, s; and how many times
    #: as high and as long as on Earth, ``g₀/g``.
    jump_height_m: float
    jump_time_s: float
    jump_ratio: float
    #: A walking step: its length, m, and its time, s; the mean pace it gives, m/s.
    step_length_m: float
    step_time_s: float
    mean_speed_m_s: float
    #: How much energy swaps between the two kinds in a walking step, J/kg.
    swap_j_kg: float


def figures(w: Walker) -> MoonFigures:
    height, airborne = flight(w.jump_m_s, w.gravity_m_s2)
    length = 2 * w.leg_m * math.sin(WALK_SWEEP_RAD)
    time = step_time_s(w)
    return MoonFigures(
        froude=froude(w),
        change_froude=change_froude(w.gravity_m_s2),
        change_speed_m_s=change_speed_m_s(w.gravity_m_s2, w.leg_m),
        limit_speed_m_s=limit_speed_m_s(w.gravity_m_s2, w.leg_m),
        gait=gait(w),
        jump_height_m=height,
        jump_time_s=airborne,
        jump_ratio=G / w.gravity_m_s2,
        step_length_m=length,
        step_time_s=time,
        mean_speed_m_s=length / time,
        swap_j_kg=w.gravity_m_s2 * w.leg_m * (1 - math.cos(WALK_SWEEP_RAD)),
    )
