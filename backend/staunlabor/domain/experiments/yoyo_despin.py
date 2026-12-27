"""Two weights stop the satellite (the page ``despin``): two small weights on cords wound round a spinning satellite
unwind, fly off, and take its spin with them.

**The exhibit.** Two equal weights, together ``m``, hang on two cords of length ``ℓ`` wound round a satellite of radius
``a`` and moment of inertia ``I`` that spins at ``ω₀``. Let go, they fly outwards and the cords unwind (first phase:
the free cord leaves the satellite as a tangent). When they are all off, each cord swings about the point it is fixed
at until it points straight away from the middle (second phase); there it comes off its hook.

**The model** is J. V. Fedor's (NASA TN D-708, 1961). Nothing touches the whole from outside and nothing rubs, so
its angular momentum and its kinetic energy stay ``(I + m·a²)·ω₀`` and half of that times ``ω₀``. With
``λ² = I/m + a²`` the first phase has the closed form ``ω = ω₀·(1 − l²/λ²)/(1 + l²/λ²)``, ``l = a·ω₀·t`` (his 8a and
9); added up over the time, the satellite has turned by ``(2λ/a)·atan(l/λ) − ω₀·t``. In the second phase the two
conservation laws, his (13) and the momentum that belongs to it, give both rates at every angle ``u`` between the cord
and the tangent: with ``k = a·ℓ·sin u``, ``n = λ² + ℓ² + 2k`` and ``b = ℓ² + k``, the cord turns against the satellite
at ``s = ω₀·λ·√((1 + 2k/ℓ²)/(λ² − a²·sin²u))`` and the satellite at ``ω = (λ²·ω₀ − b·s)/n``. Only the time is left to
step: ``du/dt = s``, by Runge and Kutta's method.

**What follows.** At the release (``u`` = 90°) the satellite stands still if ``(ℓ + a)² = λ²``: the cord that stops it
is ``λ − a`` long, and ``ω₀`` is not in it.

**Left out:** the cords' own mass (Fedor counts a third of it with the weights), the air, friction, springs in the
cords (the "stretch" yo-yo), a satellite that wobbles or whose fuel sloshes, the hooks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Phase = Literal["wound", "unwinding", "swinging", "released"]
Ends = Literal["still", "onward", "backwards"]

#: The ends of what can be set: the spin, rpm; a cord, m; one weight, kg; the moment of inertia, kg·m²; the radius, m.
SPIN_RPM = (15.0, 600.0)
CORD_M = (0.5, 15.0)
WEIGHT_KG = (0.03, 3.0)
INERTIA_KG_M2 = (2.0, 500.0)
RADIUS_M = (0.3, 1.0)

RPM = 2 * math.pi / 60
#: Slower than this, rpm, either way, the page says the satellite stands still: it would show 0.0.
STILL_RPM = 0.05
#: Steps the swing is worked out in, whole or up to a moment within it.
SWING_STEPS = 60


@dataclass(frozen=True)
class Setup:
    #: ω₀: the satellite's spin before the weights are let go, rpm.
    spin_rpm: float = 60.0
    #: ℓ: each of the two cords. The page starts with cords too short to stop its satellite, which takes 4 m.
    cord_m: float = 3.0
    #: Each of the two weights; ``m`` in the equations is both.
    weight_kg: float = 0.5
    #: I and a: the satellite's moment of inertia about its axis and the radius the cords are wound at.
    inertia_kg_m2: float = 20.0
    radius_m: float = 0.5

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the spin, rpm,", self.spin_rpm, SPIN_RPM),
            ("a cord, m,", self.cord_m, CORD_M),
            ("a weight, kg,", self.weight_kg, WEIGHT_KG),
            ("the moment of inertia, kg·m²,", self.inertia_kg_m2, INERTIA_KG_M2),
            ("the radius, m,", self.radius_m, RADIUS_M),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def reach_m(s: Setup) -> float:
    """``λ = √(I/m + a²)``: how far from the axis the weights are when they have taken all the spin."""
    return math.sqrt(s.inertia_kg_m2 / (2 * s.weight_kg) + s.radius_m**2)


def _swing(s: Setup, u: float) -> tuple[float, float]:
    """The satellite's rate and the cord's against it, rad/s, the cord ``u`` rad past the tangent."""
    start, far, a, cord = s.spin_rpm * RPM, reach_m(s), s.radius_m, s.cord_m
    k = a * cord * math.sin(u)
    against = start * far * math.sqrt((1 + 2 * k / cord**2) / (far**2 - (a * math.sin(u)) ** 2))
    return (far**2 * start - (cord**2 + k) * against) / (far**2 + cord**2 + 2 * k), against


def unwind_s(s: Setup) -> float:
    """``ℓ/(a·ω₀)``: until the cords are off the satellite."""
    return s.cord_m / (s.radius_m * s.spin_rpm * RPM)


def swing_s(s: Setup) -> float:
    """From the tangent to straight out: ``∫ du/s`` over the quarter turn, by Simpson's rule."""
    h = math.pi / 2 / SWING_STEPS
    weights = (1 if i in (0, SWING_STEPS) else 4 if i % 2 else 2 for i in range(SWING_STEPS + 1))
    return h / 3 * sum(w / _swing(s, i * h)[1] for i, w in enumerate(weights))


def _swung(s: Setup, seconds: float) -> tuple[float, float]:
    """The cord's angle past the tangent and the satellite's turn, rad, ``seconds`` into the swing: Runge and Kutta."""
    h, u, turned = seconds / SWING_STEPS, 0.0, 0.0
    for _ in range(SWING_STEPS):
        w1, k1 = _swing(s, u)
        w2, k2 = _swing(s, u + h / 2 * k1)
        w3, k3 = _swing(s, u + h / 2 * k2)
        w4, k4 = _swing(s, u + h * k3)
        turned += h / 6 * (w1 + 2 * w2 + 2 * w3 + w4)
        u += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return u, turned


@dataclass(frozen=True)
class Moment:
    phase: Phase
    #: How far the satellite has turned, rad, and how fast it turns now, rpm.
    angle_rad: float
    spin_rpm: float
    #: How much of each cord is off the satellite, m, and the direction it points in, rad.
    free_m: float
    cord_rad: float
    #: Where the first weight is, m from the axis; the second is opposite.
    x_m: float
    y_m: float


def _placed(s: Setup, phase: Phase, turned: float, rate: float, free: float, cord: float) -> Moment:
    """The moment with its weight: at the end of ``free`` metres of cord that leave the rim at the point unwound to."""
    rim = turned + free / s.radius_m
    x = s.radius_m * math.cos(rim) + free * math.cos(cord)
    y = s.radius_m * math.sin(rim) + free * math.sin(cord)
    return Moment(phase, turned, rate / RPM, free, cord, x, y)


def moment(s: Setup, t: float) -> Moment:
    """Satellite, cord and weight ``t`` seconds after the weights are let go."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time is naught or later")
    start, far, a = s.spin_rpm * RPM, reach_m(s), s.radius_m
    off = unwind_s(s)
    if t < off:
        free = a * start * t
        share = (free / far) ** 2
        turned = 2 * far / a * math.atan(free / far) - start * t
        rim = turned + free / a
        return _placed(
            s,
            "unwinding" if t > 0 else "wound",
            turned,
            start * (1 - share) / (1 + share),
            free,
            rim - math.pi / 2,
        )
    turned = 2 * far / a * math.atan(s.cord_m / far) - start * off
    fixed = s.cord_m / a
    swing = swing_s(s)
    if t < off + swing:
        u, more = _swung(s, t - off)
        now = turned + more
        return _placed(s, "swinging", now, _swing(s, u)[0], s.cord_m, now + fixed - math.pi / 2 + u)
    # Off its hook: the satellite turns on as it was left, the weight flies straight on.
    after = t - off - swing
    rate, against = _swing(s, math.pi / 2)
    left = turned + _swung(s, swing)[1]
    out = left + fixed
    speed = (a + s.cord_m) * rate + s.cord_m * against
    x = (a + s.cord_m) * math.cos(out) - speed * after * math.sin(out)
    y = (a + s.cord_m) * math.sin(out) + speed * after * math.cos(out)
    return Moment("released", left + rate * after, rate / RPM, s.cord_m, out, x, y)


@dataclass(frozen=True)
class DespinFigures:
    #: λ, and the cord that stops the satellite, λ − a, whatever the spin.
    reach_m: float
    stop_cord_m: float
    #: The satellite's spin as the last of the cord comes off, and after the weights have left.
    unwound_rpm: float
    left_rpm: float
    ends: Ends
    #: How often each cord goes round the satellite; how long it takes to come off, and until the weights leave.
    windings: float
    unwind_s: float
    release_s: float
    #: How fast the weights leave.
    weight_m_s: float
    #: The weights' shares of all the angular momentum and of all the kinetic energy at the end.
    momentum_share: float
    energy_share: float


def figures(s: Setup) -> DespinFigures:
    """The page's numbers for the setting."""
    start, far, a = s.spin_rpm * RPM, reach_m(s), s.radius_m
    rate, against = _swing(s, math.pi / 2)
    left = rate / RPM
    all_kg_m2 = 2 * s.weight_kg * far**2
    speed = (a + s.cord_m) * rate + s.cord_m * against
    off = unwind_s(s)
    return DespinFigures(
        reach_m=far,
        stop_cord_m=far - a,
        unwound_rpm=_swing(s, 0.0)[0] / RPM,
        left_rpm=left,
        ends="still" if abs(left) < STILL_RPM else "onward" if left > 0 else "backwards",
        windings=s.cord_m / (2 * math.pi * a),
        unwind_s=off,
        release_s=off + swing_s(s),
        weight_m_s=speed,
        momentum_share=2 * s.weight_kg * speed * (a + s.cord_m) / (all_kg_m2 * start),
        energy_share=2 * s.weight_kg * speed**2 / (all_kg_m2 * start**2),
    )
