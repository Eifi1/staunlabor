"""The Catherine wheel (the page ``firewheel``): two small rockets on the ends of a bar spin it, until the air holds it.

**The wheel.** A round wooden bar turns about its middle on a pin; at each end, at the distance ``R`` from the pin, sits a rocket that blows
along the rim, both the same way round. One of them may fail to light; it then rides along with all its powder.

**The model.** Four things decide the turning (Wikipedia, "Torque": the net torque is the rate of change of the angular momentum):

* the push ``n·F·R`` of the ``n`` burning rockets, the same at every speed. The gas leaves a rocket that moves with the rim, so it takes away
  the rim's angular momentum with it, and only the thrust is left on the wheel's side: ``I·dω/dt = torque`` holds while ``I`` shrinks;
* the air, ``k·ω²``: the drag equation for each rocket's face and, strip by strip, for the bar, ``k = ρ·C·(A·R³ + d·R⁴/4)`` for both halves
  (derived here);
* the pin's dry friction, the same at every speed; a wheel whose push is smaller does not start;
* ``I(t)``: the bar, ``m·R²/3``, and the rockets with the powder they still hold, each a point at the rim.

**Solved without steps** (:func:`moment`). With ``s = ∫dt/I`` the equation is ``dω/ds = T - k·ω²``, so ``ω = ω_top·tanh(√(T·k)·s)`` while the
rockets burn, and an arctangent carries the wheel to its standstill afterwards. ``ω_top = √(T/k)`` has no mass in it. Without air and
friction, on a bar without weight, the rim's speed is the rocket equation's ``u·ln(m₀/m₁)``.

**A rocket's figures** are a certified model rocket motor's, the Estes C6 with black powder (NAR Standards and Testing, 1995 test): 8.82 N·s
from 10.8 g of powder, which makes ``u``, 9.4 g left over, 18 mm across. They stand in for a firework's driver, for which no measurement was found. The page's
start, 0.3 N for 8 s, and its bar are ours.

**What it leaves out.** That a heavier wheel would press harder on its pin: the friction is a setting of its own here. That a real thrust is
uneven; the rockets' length and that they fly in each other's wake and in air they have set turning; that the drag coefficient changes near the
speed of sound; the sideways pull on the pin with one rocket alone; whether bar and rockets would hold together.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One Estes C6 as NAR tested it: the total impulse, N·s, its powder, kg, and what is left of it after firing, kg.
IMPULSE_NS = 8.82
POWDER_KG = 0.0108
CASE_KG = 0.0094
#: The gas's effective speed out of the nozzle, m/s.
EXHAUST_M_S = IMPULSE_NS / POWDER_KG
#: A rocket's face into the wind, m²: 18 mm across.
FACE_M2 = math.pi * 0.018**2 / 4
#: Bar and rockets alike: the middle of Wikipedia's 1.0 to 1.3 for wires and cables.
DRAG = 1.15
#: The bar's wood, kg/m³. Ours.
WOOD_KG_M3 = 500.0
#: The bounds.
THRUST_N = (0.1, 5.0)
BURN_S = (1.0, 12.0)
RADIUS_M = (0.1, 1.0)
BAR_MM = (0.0, 30.0)
FRICTION_MNM = (0.0, 200.0)
AIR_KG_M3 = (0.0, 1.3)


@dataclass(frozen=True)
class Setup:
    #: How many of the two rockets burn.
    rockets: int = 2
    #: One rocket's thrust and how long it burns.
    thrust_n: float = 0.3
    burn_s: float = 8.0
    #: From the pin to a rocket; the bar's thickness, naught for a bar that neither weighs nor stands in the wind.
    radius_m: float = 0.3
    bar_mm: float = 10.0
    #: The pin's friction, mN·m; the air's density, naught for none.
    friction_mnm: float = 5.0
    air_kg_m3: float = 1.2

    def __post_init__(self) -> None:
        if self.rockets not in (1, 2):
            raise ValueError("rockets must be 1 or 2")
        for name, (least, most) in (
            ("thrust_n", THRUST_N),
            ("burn_s", BURN_S),
            ("radius_m", RADIUS_M),
            ("bar_mm", BAR_MM),
            ("friction_mnm", FRICTION_MNM),
            ("air_kg_m3", AIR_KG_M3),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    """The wheel at one moment."""

    #: Turns a second and the rim's speed.
    turns_s: float
    rim_m_s: float
    #: The torques: the rockets' forwards, the air's and the pin's against it. A wheel that stands takes from the pin only what it needs.
    push_nm: float
    air_nm: float
    pin_nm: float


@dataclass(frozen=True)
class WheelFigures:
    #: The burning rockets' torque, and the air's for a wheel turning once a radian a second, N·m·s².
    push_nm: float
    air_nms2: float
    #: One rocket's powder, g.
    powder_g: float
    #: Where push, air and friction balance: turns a second and the rim's speed. Both naught without air, where nothing holds the wheel.
    top_turns_s: float
    top_m_s: float
    #: As the rockets go out: the same two, and the rockets' work a second.
    out_turns_s: float
    out_m_s: float
    out_w: float
    #: When the wheel stands again, from the lighting on; naught if it never does or never started.
    stop_s: float


def _air(s: Setup) -> float:
    """``k`` in the air's torque ``k·ω²``: both rockets' faces at the rim, and the bar strip by strip."""
    return s.air_kg_m3 * DRAG * (FACE_M2 * s.radius_m**3 + s.bar_mm / 1000 * s.radius_m**4 / 4)


def _powder(s: Setup) -> float:
    """One rocket's powder, kg: the impulse over the gas's speed."""
    return s.thrust_n * s.burn_s / EXHAUST_M_S


def _inertia(s: Setup, t: float) -> float:
    bar = WOOD_KG_M3 * math.pi * (s.bar_mm / 1000) ** 2 / 4 * 2 * s.radius_m
    left = 2 - s.rockets * min(t / s.burn_s, 1.0)
    return (bar / 3 + 2 * CASE_KG + left * _powder(s)) * s.radius_m**2


def _burning(s: Setup, t: float) -> float:
    """rad/s, ``t`` seconds after the lighting, while the rockets burn."""
    net = s.rockets * s.thrust_n * s.radius_m - s.friction_mnm / 1000
    if net <= 0:
        return 0.0
    rate = s.rockets * s.thrust_n / EXHAUST_M_S * s.radius_m**2
    passed = math.log(_inertia(s, 0.0) / _inertia(s, t)) / rate
    air = _air(s)
    return math.sqrt(net / air) * math.tanh(math.sqrt(net * air) * passed) if air > 0 else net * passed


def _coasting(s: Setup, first: float, t: float) -> float:
    """rad/s, ``t`` seconds after the rockets went out at ``first``."""
    air, pin, inertia = _air(s), s.friction_mnm / 1000, _inertia(s, s.burn_s)
    if pin == 0:
        return first / (1 + air * first * t / inertia)
    if air == 0:
        return max(first - pin * t / inertia, 0.0)
    angle = math.atan(first * math.sqrt(air / pin)) - math.sqrt(air * pin) * t / inertia
    return math.sqrt(pin / air) * math.tan(angle) if angle > 0 else 0.0


def moment(s: Setup, t: float) -> Moment:
    """The wheel ``t`` seconds after the rockets were lit."""
    if not 0 <= t < math.inf:
        raise ValueError("t must be a time from the lighting on")
    burns = t < s.burn_s
    omega = _burning(s, t) if burns else _coasting(s, _burning(s, s.burn_s), t - s.burn_s)
    push = s.rockets * s.thrust_n * s.radius_m if burns else 0.0
    pin = s.friction_mnm / 1000
    return Moment(
        turns_s=omega / (2 * math.pi),
        rim_m_s=omega * s.radius_m,
        push_nm=push,
        air_nm=_air(s) * omega**2,
        pin_nm=pin if omega > 0 else min(pin, push),
    )


def figures(s: Setup) -> WheelFigures:
    """The wheel's numbers at one setting."""
    push, pin, air = s.rockets * s.thrust_n * s.radius_m, s.friction_mnm / 1000, _air(s)
    top = math.sqrt(max(push - pin, 0.0) / air) if air > 0 else 0.0
    out = _burning(s, s.burn_s)
    inertia = _inertia(s, s.burn_s)
    if out == 0 or pin == 0:
        stop = 0.0
    elif air == 0:
        stop = s.burn_s + inertia * out / pin
    else:
        stop = s.burn_s + inertia * math.atan(out * math.sqrt(air / pin)) / math.sqrt(air * pin)
    return WheelFigures(
        push_nm=push,
        air_nms2=air,
        powder_g=1000 * _powder(s),
        top_turns_s=top / (2 * math.pi),
        top_m_s=top * s.radius_m,
        out_turns_s=out / (2 * math.pi),
        out_m_s=out * s.radius_m,
        out_w=push * out,
        stop_s=stop,
    )
