"""The telescope that turns by turning a wheel (the page ``reactionwheel``): a wheel inside is spun up,
the telescope turns the other way; stopped again, it leaves the telescope still, at another angle.

**The turn.** Nothing touches the telescope from outside, so what telescope and wheel hold together of
angular momentum stays what it was, here naught: ``I·ω + J·(ω + Ω) = 0``, ``ω`` the telescope's rate,
``Ω`` the wheel's against the telescope. So ``ω = −J/(I + J)·Ω`` at every moment, and added up over the
time the angles go in the same ratio: a full turn of the telescope costs ``(I + J)/J`` turns of the
wheel, however fast. The motor gives at most ``τ``, the wheel turns at most ``Ω_max``: the telescope
speeds up at ``α = τ/I``, coasts once the wheel is at its limit, and brakes as it sped up.

**Holding.** A steady torque ``D`` from outside would turn the telescope; the motor hands it on to the
wheel instead, ``J·dΩ/dt = D``, until the wheel is at its limit. From then on telescope and wheel turn
as one body, ``θ = D·t²/(2·(I + J))``. Rods that push against the Earth's magnetic field take the
wheel's momentum out again, at most ``U``.

**The numbers** are the Hubble Space Telescope's as published: ``J`` = 0.84 kg·m², 0.8 N·m and 3000 rpm
(Sayin, Bitirgen and Bayezit 2023, after Dougherty and others 1983); ``I`` = 86,868 kg·m², the middle one
of the three moments of inertia a simulation at NASA's Goddard centre took (Thienel and others 2005);
0.34 N·m, all four rods at their most (Hur-Diaz, Wirzburger and Smith 2008); 0.25 N·m, the most the
first of these has from outside.

**Left out:** Hubble's wheels are four, askew, and share every turn, and here one lies along the axis; the
torque from outside changes along the orbit and its sign with it, and here it is steady; the rods' torque
hangs on the field's direction; friction, the panels' shaking, turns about two axes at once.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Scene = Literal["turn", "hold"]
Phase = Literal["blocked", "still", "turning", "done", "level", "loading", "lost", "unloading", "empty"]

SCENES = ("turn", "hold")
#: The wheel's most, against the telescope, in turns a minute; and all four magnetic rods' most torque, N·m.
MOST_RPM = 3000.0
RODS_NM = 0.34
#: The ends of what can be set: the angle, degrees; the motor's and the outside's torque, N·m; the moments of inertia.
ANGLE_DEG = (-180.0, 180.0)
TORQUE_NM = (0.1, 1.0)
LOAD_NM = (0.0, 0.4)
WHEEL_KG_M2 = (0.2, 3.0)
CRAFT_KG_M2 = (10_000.0, 150_000.0)
#: A held telescope is watched until it has drifted this far off, rad, or this long, s, after nothing changes any more.
DRIFT_RAD = math.pi / 2
WATCH_S = 600.0

RPM = 2 * math.pi / 60


@dataclass(frozen=True)
class Setup:
    #: A turn from rest to rest, or a star held against a torque from outside.
    scene: Scene = "turn"
    #: How far to turn, degrees, anticlockwise positive.
    angle_deg: float = 90.0
    #: τ: the motor's torque between telescope and wheel.
    torque_nm: float = 0.8
    #: The wheel's speed at the start, the telescope at rest.
    start_rpm: float = 0.0
    #: D: the steady torque from outside, anticlockwise; only while a star is held.
    load_nm: float = 0.25
    #: Whether the magnetic rods push against the wheel's momentum.
    rods: bool = False
    #: J and I: the wheel's moment of inertia and the telescope's without it.
    wheel_kg_m2: float = 0.84
    craft_kg_m2: float = 86_868.0

    def __post_init__(self) -> None:
        if self.scene not in SCENES:
            raise ValueError("the telescope turns or holds")
        for name, value, (low, high) in (
            ("the angle, degrees,", self.angle_deg, ANGLE_DEG),
            ("the motor's torque, N·m,", self.torque_nm, TORQUE_NM),
            ("the wheel's speed, rpm,", self.start_rpm, (-MOST_RPM, MOST_RPM)),
            ("the torque from outside, N·m,", self.load_nm, LOAD_NM),
            ("the wheel's moment of inertia, kg·m²,", self.wheel_kg_m2, WHEEL_KG_M2),
            ("the telescope's moment of inertia, kg·m²,", self.craft_kg_m2, CRAFT_KG_M2),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def turns_per_turn(s: Setup) -> float:
    """``(I + J)/J``: the wheel's turns, against the telescope, for one of the telescope's."""
    return (s.craft_kg_m2 + s.wheel_kg_m2) / s.wheel_kg_m2


@dataclass(frozen=True)
class Turn:
    #: The telescope's fastest, rad/s; how long it speeds up (and brakes), and coasts between, s.
    peak_rad_s: float
    ramp_s: float
    coast_s: float


def turn(s: Setup) -> Turn | None:
    """The fastest turn from rest to rest within the motor's torque and the wheel's limit; None where the wheel is at
    its limit already and would have to turn faster still."""
    angle = abs(math.radians(s.angle_deg))
    if angle == 0:
        return Turn(0.0, 0.0, 0.0)
    # Turning anticlockwise, the telescope drives the wheel's speed down, clockwise up.
    room = MOST_RPM + math.copysign(s.start_rpm, s.start_rpm * s.angle_deg)
    if room <= 0:
        return None
    speeds_up = s.torque_nm / s.craft_kg_m2
    fastest, straight = room * RPM / turns_per_turn(s), math.sqrt(angle * speeds_up)
    if straight <= fastest:
        return Turn(straight, straight / speeds_up, 0.0)
    ramp = fastest / speeds_up
    return Turn(fastest, ramp, angle / fastest - ramp)


def _legs(s: Setup) -> list[tuple[float, float]]:
    """How the held wheel's momentum goes: legs of (N·m, seconds), the last without an end (``inf``) where it stays, or
    ending where the wheel is at its limit."""
    most = s.wheel_kg_m2 * MOST_RPM * RPM
    h = s.wheel_kg_m2 * s.start_rpm * RPM
    legs = []
    if s.rods and h != 0:
        # The rods push the wheel's momentum towards naught, with the load or against it.
        rate = s.load_nm - math.copysign(RODS_NM, h)
        if rate * h < 0:
            legs.append((rate, -h / rate))
            h = 0.0
    # At naught the rods take up the load, as far as they reach.
    rate = max(0.0, s.load_nm - RODS_NM) if s.rods else s.load_nm
    legs.append((rate, (most - h) / rate if rate > 0 else math.inf))
    return legs


def lasts_s(s: Setup) -> float:
    """How long the scene is watched: the whole turn; or until the telescope that lost its star has drifted off by
    :data:`DRIFT_RAD`, or :data:`WATCH_S` after nothing changes any more."""
    if s.scene == "turn":
        plan = turn(s)
        return 0.0 if plan is None else 2 * plan.ramp_s + plan.coast_s
    *before, (rate, last) = _legs(s)
    done = sum(seconds for _, seconds in before)
    if math.isinf(last):
        return done + WATCH_S
    return done + last + math.sqrt(2 * DRIFT_RAD * (s.craft_kg_m2 + s.wheel_kg_m2) / rate)


@dataclass(frozen=True)
class Moment:
    phase: Phase
    #: The telescope's angle from where it began, rad, anticlockwise; its rate; the wheel's speed against it.
    angle_rad: float
    rate_rad_s: float
    wheel_rpm: float


def _turning(s: Setup, t: float) -> Moment:
    plan = turn(s)
    if plan is None:
        return Moment("blocked", 0.0, 0.0, s.start_rpm)
    if plan.peak_rad_s == 0:
        return Moment("still", 0.0, 0.0, s.start_rpm)
    total = 2 * plan.ramp_s + plan.coast_s
    angle = abs(math.radians(s.angle_deg))
    speeds_up = s.torque_nm / s.craft_kg_m2
    left = total - t
    if left <= 0:
        rate, gone = 0.0, angle
    elif t < plan.ramp_s:
        rate, gone = speeds_up * t, speeds_up * t * t / 2
    elif left < plan.ramp_s:
        rate, gone = speeds_up * left, angle - speeds_up * left * left / 2
    else:
        rate, gone = plan.peak_rad_s, plan.peak_rad_s * (t - plan.ramp_s / 2)
    way = math.copysign(1.0, s.angle_deg)
    wheel = s.start_rpm - way * rate * turns_per_turn(s) / RPM
    return Moment("done" if left <= 0 else "turning", way * gone, way * rate, wheel)


def _holding(s: Setup, t: float) -> Moment:
    h = s.wheel_kg_m2 * s.start_rpm * RPM
    legs = _legs(s)
    for rate, seconds in legs[:-1]:
        if t < seconds:
            return Moment("unloading", 0.0, 0.0, (h + rate * t) / s.wheel_kg_m2 / RPM)
        t -= seconds
        h = 0.0
    rate, seconds = legs[-1]
    if t < seconds:
        phase: Phase = "loading" if rate > 0 else "empty" if s.rods and h == 0 else "level"
        return Moment(phase, 0.0, 0.0, (h + rate * t) / s.wheel_kg_m2 / RPM)
    # The wheel at its limit: telescope and wheel turn as one body.
    speeds_up = rate / (s.craft_kg_m2 + s.wheel_kg_m2)
    since = t - seconds
    return Moment("lost", speeds_up * since * since / 2, speeds_up * since, MOST_RPM)


def moment(s: Setup, t: float) -> Moment:
    """Telescope and wheel ``t`` seconds after the start."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time is naught or later")
    return _turning(s, t) if s.scene == "turn" else _holding(s, t)


@dataclass(frozen=True)
class WheelFigures:
    #: (I + J)/J, and the wheel's turns for the angle asked, on top of what it would have turned anyway.
    turns_per_turn: float
    wheel_turns: float
    #: The whole turn; None where the wheel's limit forbids it. The telescope's fastest, and the wheel's speed then.
    turn_s: float | None
    peak_deg_min: float
    peak_rpm: float
    #: What the wheel can hold of angular momentum, N·m·s.
    most_nms: float
    #: Holding: until the wheel is at its limit, and until the rods have emptied it; None where it never comes to that.
    full_s: float | None
    empty_s: float | None


def figures(s: Setup) -> WheelFigures:
    """The page's numbers for the setting, both scenes' at once."""
    plan = turn(s)
    peak = plan.peak_rad_s if plan else 0.0
    ratio = turns_per_turn(s)
    *before, (_, last) = _legs(s)
    done = sum(seconds for _, seconds in before)
    return WheelFigures(
        turns_per_turn=ratio,
        wheel_turns=abs(s.angle_deg) / 360 * ratio,
        turn_s=2 * plan.ramp_s + plan.coast_s if plan else None,
        peak_deg_min=math.degrees(peak) * 60,
        peak_rpm=s.start_rpm - math.copysign(peak, s.angle_deg) * ratio / RPM,
        most_nms=s.wheel_kg_m2 * MOST_RPM * RPM,
        full_s=None if math.isinf(last) else done + last,
        empty_s=done if before else None,
    )
