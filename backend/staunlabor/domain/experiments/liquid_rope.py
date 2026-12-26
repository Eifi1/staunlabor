"""Honey that coils itself up (the page ``honeycoil``): a thread of a thick liquid falls on a plate, gets thinner and faster on the way,
and is laid down in circles at the bottom.

**The thread** (:func:`_climb`). The liquid leaves an opening at ``v₀ = Q/A₀``. Its weight stretches it, its toughness resists:
``v·v′ = g + 3ν·v·(v′/v)′`` for a thin thread of the cross-section ``A = Q/v``, with the stretching viscosity ``3ν`` (the axial force
``3μAΔ`` of Ribe, Habibi and Bonn, *Stability of liquid rope coiling*, 2006, equation 57; their surface tension left out). At its foot
nothing pulls: ``v′ = 0``. The equation is followed from the foot upwards, where it is stable, and the landing speed ``v₁`` is the one
that brings the opening to its height. Without inertia this is equation 3.4 of M. Habibi's thesis (*Coiling Instability in Liquid and
Solid Ropes*, 2007); without viscosity it is free fall.

**The turns** (:func:`_turning`). In the coil three things balance the viscous resistance to bending: the push from the opening, the
weight or the thread's own inertia. The thesis gives a rate for each (equations 2.5, 2.7, 2.9), up to a factor:
``Ω_V = Q/(H·a²)``, ``Ω_G = (g·Q³/(ν·a⁸))^¼``, ``Ω_I = (Q⁴/(ν·a¹⁰))^⅓``, with ``a`` the radius of the thread in the coil. The factors are
``INERTIA`` = 0.18, stated there, and ``PUSH`` = 1.36 and ``WEIGHT`` = 0.43, read here from the level parts of its figure 2.7. The three
are joined as their forces add: ``Ω⁴ = (c_V·Ω_V)⁴ + (c_G·Ω_G)⁴ + (c_I·Ω_I)³·Ω``, a step made here. A turn lays as much thread as arrives,
``R·Ω = Q/(π·a²)``.

**Thicker in the coil.** Landing, the thread is squeezed: two photographs in the thesis (figure 2.4) show 0.76 and 0.4 mm where the
hanging thread of this model has 0.62 and 0.32 mm. ``THICKER`` = 1.2 is chosen from these two.

**Which kind of coiling** (:func:`_kind`): the greatest of the three; between ``Ω_I/Ω_G`` = 0.7 and 2 the real thread swings like a
pendulum and has several speeds at one height (Ribe, Habibi, Bonn, *The Cook's instability*, 2007), of which this model knows only
one, 1.2 to 2 times the measured ones. Where the circle would be narrower than the thread, ``R ≤ a``, no coil is possible (P.-T. Brun, *A sticky situation*,
2017, on Ribe's criterion).

Left out: the thread's sideways swing, surface tension, the heap that grows and sinks, air, honey that thins when sheared, the time until
the coil begins. Lengths in cm, seconds, as in the sources; no route: the page asks the port (``simulate/honeycoil.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: none: a heap, no coil; push, weight, inertia: what balances the bending; hop: between weight and inertia, several speeds.
Kind = Literal["none", "push", "weight", "hop", "inertia"]

VISCOSITY_CM2_S = (5.0, 2000.0)
FLOW_ML_S = (0.002, 2.0)
OPENING_MM = (0.5, 50.0)
HEIGHT_CM = (0.3, 30.0)
#: cm/s².
GRAVITY = 981.0
PUSH = 1.36
WEIGHT = 0.43
INERTIA = 0.18
THICKER = 1.2
#: Ω_I/Ω_G between which several speeds are possible.
HOP = (0.7, 2.0)
#: The step along the thread, as a share of the length over which it changes.
STEP = 0.1
#: Points of the curve of turns against height.
POINTS = 60


@dataclass(frozen=True)
class Setup:
    viscosity_cm2_s: float = 350.0
    flow_ml_s: float = 0.08
    opening_mm: float = 8.0
    height_cm: float = 12.0

    def __post_init__(self) -> None:
        def within(value: float, bounds: tuple[float, float]) -> bool:
            return math.isfinite(value) and bounds[0] <= value <= bounds[1]

        if not within(self.viscosity_cm2_s, VISCOSITY_CM2_S):
            raise ValueError("the liquid's kinematic viscosity is 5 to 2000 cm²/s")
        if not within(self.flow_ml_s, FLOW_ML_S):
            raise ValueError("0.002 to 2 mL flow a second")
        if not within(self.opening_mm, OPENING_MM):
            raise ValueError("the opening is 0.5 to 50 mm across")
        if not within(self.height_cm, HEIGHT_CM):
            raise ValueError("the thread falls 0.3 to 30 cm")


#: ln of the speed, its slope down the thread (1/cm), the height above the foot (cm).
Point = tuple[float, float, float]


def _start_speed(s: Setup) -> float:
    """``v₀ = Q/(π·d²/4)``, cm/s."""
    return s.flow_ml_s / (math.pi * (s.opening_mm / 10) ** 2 / 4)


def _slopes(at: Point, viscous: float, rate: float) -> Point:
    """How the point moves up the thread, for each step of the length over which the thread changes there."""
    log_speed, slope, _ = at
    speed = math.exp(log_speed)
    length = 1 / (abs(slope) + rate)
    return -slope * length, -(speed * speed * slope - GRAVITY) / (viscous * speed) * length, length


def _moved(at: Point, by: Point, step: float) -> Point:
    return at[0] + step * by[0], at[1] + step * by[1], at[2] + step * by[2]


def _next(at: Point, step: float, viscous: float, rate: float) -> Point:
    """One Runge–Kutta step of fourth order."""
    a = _slopes(at, viscous, rate)
    b = _slopes(_moved(at, a, step / 2), viscous, rate)
    c = _slopes(_moved(at, b, step / 2), viscous, rate)
    d = _slopes(_moved(at, c, step), viscous, rate)
    mean = (
        (a[0] + 2 * b[0] + 2 * c[0] + d[0]) / 6,
        (a[1] + 2 * b[1] + 2 * c[1] + d[1]) / 6,
        (a[2] + 2 * b[2] + 2 * c[2] + d[2]) / 6,
    )
    return _moved(at, mean, step)


def _climb(s: Setup, landing: float) -> list[Point]:
    """The thread that lands at ``landing`` cm/s, from its foot up to where it is as slow as in the opening."""
    viscous = 3 * s.viscosity_cm2_s
    # The two lengths over which the foot changes: weight against viscosity, and inertia against viscosity.
    rate = math.sqrt(GRAVITY / (viscous * landing)) + landing / viscous
    goal = math.log(_start_speed(s))
    at: Point = (math.log(landing), 0.0, 0.0)
    path = [at]
    if at[0] <= goal:
        return path
    while True:
        after = _next(at, STEP, viscous, rate)
        if after[0] <= goal:
            break
        at = after
        path.append(at)
    # The last step only as far as the opening.
    low, high = 0.0, STEP
    for _ in range(50):
        middle = (low + high) / 2
        if _next(at, middle, viscous, rate)[0] <= goal:
            high = middle
        else:
            low = middle
    path.append(_next(at, high, viscous, rate))
    return path


def _landing_speed(s: Setup, height: float) -> float:
    """``v₁``: between the speed in the opening and that of free fall, by false position (Illinois)."""
    low = _start_speed(s)
    high = math.sqrt(low * low + 2 * GRAVITY * height)
    f_low, f_high = -height, _climb(s, high)[-1][2] - height
    side = 0
    guess = high
    for _ in range(100):
        guess = (low * f_high - high * f_low) / (f_high - f_low)
        miss = _climb(s, guess)[-1][2] - height
        if abs(miss) <= 1e-11 * height:
            break
        if miss > 0:
            high, f_high = guess, miss
            if side == 1:
                f_low /= 2
            side = 1
        else:
            low, f_low = guess, miss
            if side == -1:
                f_high /= 2
            side = -1
    return guess


def _turning(s: Setup, height: float, thread: float) -> tuple[float, float, float, float]:
    """``Ω`` in 1/s, and the three it is joined from: the push's, the weight's and the inertia's, each with its factor.
    ``thread``: the radius in the coil, cm."""
    q, nu = s.flow_ml_s, s.viscosity_cm2_s
    push = PUSH * q / (height * thread**2)
    weight = WEIGHT * (GRAVITY * q**3 / (nu * thread**8)) ** 0.25
    inertia = INERTIA * (q**4 / (nu * thread**10)) ** (1 / 3)
    still, along = push**4 + weight**4, inertia**3
    # Newton's method from above, where it only falls.
    omega = still**0.25 + inertia
    for _ in range(100):
        after = omega - (omega**4 - still - along * omega) / (4 * omega**3 - along)
        if after >= omega:
            break
        omega = after
    return omega, push, weight, inertia


def _kind(omega: float, parts: tuple[float, float, float], coil: float, thread: float) -> Kind:
    push, weight, inertia = parts
    if coil <= thread:
        return "none"
    if push >= weight and push**4 >= inertia**3 * omega:
        return "push"
    ratio = (inertia / INERTIA) / (weight / WEIGHT)
    if ratio < HOP[0]:
        return "weight"
    return "hop" if ratio <= HOP[1] else "inertia"


def _coil(s: Setup, height: float, landing: float) -> tuple[float, float, float, Kind]:
    """The radius of the thread in the coil and that of the circle, cm, the turns a second, and the kind of coiling."""
    thread = THICKER * math.sqrt(s.flow_ml_s / (math.pi * landing))
    omega, *parts = _turning(s, height, thread)
    coil = s.flow_ml_s / (math.pi * thread**2) / omega
    return thread, coil, omega / (2 * math.pi), _kind(omega, (parts[0], parts[1], parts[2]), coil, thread)


@dataclass(frozen=True)
class HoneycoilFigures:
    #: Out of the opening and at the foot of the hanging thread, cm/s.
    start_cm_s: float
    landing_cm_s: float
    #: The hanging thread at its foot and the thread in the coil, across, mm.
    hanging_mm: float
    thread_mm: float
    #: The circle's middle line, across, mm, and the turns a second; None where no coil is possible.
    coil_mm: float | None
    turns_s: float | None
    kind: Kind


def figures(s: Setup) -> HoneycoilFigures:
    """The page's numbers."""
    landing = _landing_speed(s, s.height_cm)
    thread, coil, turns, kind = _coil(s, s.height_cm, landing)
    return HoneycoilFigures(
        start_cm_s=_start_speed(s),
        landing_cm_s=landing,
        hanging_mm=20 * math.sqrt(s.flow_ml_s / (math.pi * landing)),
        thread_mm=20 * thread,
        coil_mm=None if kind == "none" else 20 * coil,
        turns_s=None if kind == "none" else turns,
        kind=kind,
    )


def hanging(s: Setup, landing_cm_s: float) -> list[tuple[float, float]]:
    """The hanging thread for the drawing, from its foot up: the height above the foot, cm, and the thickness, mm."""
    return [(z, 20 * math.sqrt(s.flow_ml_s / (math.pi * math.exp(u)))) for u, _, z in _climb(s, landing_cm_s)]


def curve(s: Setup) -> list[tuple[float, float | None, Kind]]:
    """The turns a second against the height, cm, for the chart: ``POINTS`` landing speeds from the lowest height's to the highest's.
    Each speed's height comes from one climb, so nothing has to be searched for."""
    start = _start_speed(s)
    low, high = (math.log(_landing_speed(s, height) / start - 1) for height in HEIGHT_CM)
    rows: list[tuple[float, float | None, Kind]] = []
    for n in range(POINTS):
        landing = start * (1 + math.exp(low + (high - low) * n / (POINTS - 1)))
        height = _climb(s, landing)[-1][2]
        _, _, turns, kind = _coil(s, height, landing)
        rows.append((height, None if kind == "none" else turns, kind))
    return rows
