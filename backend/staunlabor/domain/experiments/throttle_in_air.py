"""Throttle in the air (the page ``motojump``): a motorbike leaves a ramp, and the only thing left to push against is its own rear wheel.

**The flight** (:func:`flight_s`). The centre of mass is a projectile, ``x = v·cos α·t``, ``y = v·sin α·t − g·t²/2``, back at the height
of the lip after ``T = 2·v·sin α/g`` (Wikipedia, "Projectile motion").

**The turning** (:func:`moment`). Gravity acts at the centre of mass and has no lever about it, so what the bike turns with and what its
wheel turns with add up to the same all the way: "any change in body angular momentum is drawn from the wheels" (DART, arXiv:2607.29011,
section III-B, for an off-road car with four motors). The nose upwards counts as positive, the wheel's rolling forward too; the two are
opposite ways round, so ``I·q − J·Ω`` stays. A torque ``M`` on the wheel turns the bike back with the same ``M``: ``q`` changes by ``M/I``
a second and the wheel, seen from the saddle (``ω = Ω + q``), by ``M·(1/I + 1/J)``, until the wheel is at the gear's highest speed or, braked, stands
still in its fork. From then on the two turn as one, and in all the bike has gained ``Δq = J·Δω/(I + J)``, however hard it was done. The formula
is derived from the source's equation (2).

**The wheel at the lip** rolls without slipping, ``Ω₀ = v/r`` (the same paper's assumption A5).

**The page's bike** (:class:`Jump`). No source with a motocross bike's numbers was found; these are road machines'. The rear wheel's
0.638 kg·m² and 0.297 m: the data file of TU Munich's open motorcycle model (Passigato and others, *Applied Sciences* 10, 6826, 2020). The
60 kg·m² of bike and rider about the axis across: T. Fork and F. Borrelli, arXiv:2406.01726, table I. **Chosen**: the speed, the ramp, the
landing slope, the nose dropping by 45° a second at the lip, the gear's 108 km/h and the 300 N·m on the wheel.

**What it leaves out.** The rider's movements, which turn the bike too; the engine's own turning parts, which take a share one way or
the other; the front wheel, which runs on freely and so keeps its own angular momentum; the air; the springs; a bearing's friction. The landing is where the centre of mass is as high
as at the lip, not where a tyre touches.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Action = Literal["none", "throttle", "brake"]
ACTIONS: tuple[Action, ...] = ("none", "throttle", "brake")

#: Standard gravity, m/s².
G0 = 9.80665
#: The rear wheel's radius, m (the data file of TU Munich's model).
RADIUS_M = 0.297


@dataclass(frozen=True)
class Jump:
    """The take-off, what the rider does and when, the bike, and the slope it comes down on."""

    #: v, m/s, and the ramp's steepness, degrees.
    speed_m_s: float = 15.0
    ramp_deg: float = 25.0
    #: How fast the nose turns upwards at the lip, degrees a second; negative: it drops.
    rate_deg_s: float = -45.0
    #: What is done with the rear wheel, and how long after the lip, s.
    action: Action = "none"
    at_s: float = 0.3
    #: The rim's speed at which the gear ends, seen from the saddle, m/s.
    top_m_s: float = 30.0
    #: What engine or brake turns the wheel with, N·m.
    torque_nm: float = 300.0
    #: J, the rear wheel about its axle, and I, bike and rider about the axis across, kg·m².
    wheel_kg_m2: float = 0.638
    body_kg_m2: float = 60.0
    #: How steeply the landing falls away, degrees.
    slope_deg: float = 20.0

    def __post_init__(self) -> None:
        bounds = {
            "speed_m_s": (5.0, 20.0),
            "ramp_deg": (5.0, 40.0),
            "rate_deg_s": (-90.0, 90.0),
            "at_s": (0.0, 3.0),
            "top_m_s": (10.0, 60.0),
            "torque_nm": (50.0, 5000.0),
            "wheel_kg_m2": (0.1, 10.0),
            "body_kg_m2": (10.0, 3000.0),
            "slope_deg": (0.0, 40.0),
        }
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")
        if self.action not in ACTIONS:
            raise ValueError(f"action must be one of {', '.join(ACTIONS)}")


@dataclass(frozen=True)
class Moment:
    """The bike at one moment of its flight."""

    #: The centre of mass from where it left the lip, m.
    x_m: float
    y_m: float
    #: The nose over the horizontal, degrees, and how fast it turns upwards, degrees a second.
    pitch_deg: float
    rate_deg_s: float
    #: The rim's speed seen from the saddle, m/s, and how far the wheel has turned in space, rad.
    rim_m_s: float
    turned_rad: float
    #: The angular momentum of the wheel and of the bike, forwards (nose down) positive, kg·m²/s.
    wheel_nms: float
    body_nms: float


@dataclass(frozen=True)
class JumpFigures:
    """The page's numbers for a jump."""

    #: The time in the air, s, the distance and the highest point over the lip, m.
    flight_s: float
    range_m: float
    peak_m: float
    #: How long the wheel is driven or braked until nothing more changes, s; naught without an action or where it changes nothing.
    spin_s: float
    #: What the bike's turning has gained by the landing, degrees a second.
    gain_deg_s: float
    #: The nose at the landing, degrees over the horizontal, and what it would be with nothing done.
    land_deg: float
    untouched_deg: float
    #: The nose over the landing slope, degrees, whole turns taken off: −180 to 180.
    off_deg: float
    #: When the action has to begin for the bike to land as steep as the slope, s; ``None`` where no moment does.
    match_s: float | None
    #: Wheel and bike together, forwards positive, kg·m²/s.
    total_nms: float


def flight_s(jump: Jump) -> float:
    """``2·v·sin α/g``: until the centre of mass is back at the height of the lip."""
    return 2 * jump.speed_m_s * math.sin(math.radians(jump.ramp_deg)) / G0


def _change_rad_s(jump: Jump) -> float:
    """``Δω``: how much the wheel's speed, seen from the saddle, can change: up to the gear's end, or down to naught."""
    start = jump.speed_m_s / RADIUS_M + math.radians(jump.rate_deg_s)
    if jump.action == "throttle":
        return max(0.0, jump.top_m_s / RADIUS_M - start)
    return -start if jump.action == "brake" else 0.0


def _full_gain_rad_s(jump: Jump) -> float:
    """``Δq = J·Δω/(I + J)``."""
    return jump.wheel_kg_m2 * _change_rad_s(jump) / (jump.body_kg_m2 + jump.wheel_kg_m2)


def spin_s(jump: Jump) -> float:
    """``I·|Δq|/M``: how long the torque acts."""
    return jump.body_kg_m2 * abs(_full_gain_rad_s(jump)) / jump.torque_nm


def _gained(jump: Jump, t_s: float) -> tuple[float, float]:
    """What the action has added by ``t_s``: to the angle, rad, and to the turning, rad/s."""
    since, lasts, gain = max(0.0, t_s - jump.at_s), spin_s(jump), _full_gain_rad_s(jump)
    if since >= lasts:
        return gain * (since - lasts / 2), gain
    push = math.copysign(jump.torque_nm / jump.body_kg_m2, gain)
    return push * since**2 / 2, push * since


def moment(jump: Jump, t_s: float) -> Moment:
    """The bike ``t_s`` after the lip."""
    if not 0 <= t_s <= flight_s(jump):
        raise ValueError("t_s must be within the flight")
    ramp, rate = math.radians(jump.ramp_deg), math.radians(jump.rate_deg_s)
    angle, faster = _gained(jump, t_s)
    ratio, start = jump.body_kg_m2 / jump.wheel_kg_m2, jump.speed_m_s / RADIUS_M
    spin = start + ratio * faster
    return Moment(
        x_m=jump.speed_m_s * math.cos(ramp) * t_s,
        y_m=jump.speed_m_s * math.sin(ramp) * t_s - G0 * t_s**2 / 2,
        pitch_deg=math.degrees(ramp + rate * t_s + angle),
        rate_deg_s=math.degrees(rate + faster),
        rim_m_s=RADIUS_M * (spin + rate + faster),
        turned_rad=start * t_s + ratio * angle,
        wheel_nms=jump.wheel_kg_m2 * spin,
        body_nms=-jump.body_kg_m2 * (rate + faster),
    )


def _match_s(jump: Jump) -> float | None:
    """When the action has to begin for the bike to land as steep as the slope; ``None`` where no moment does."""
    flight, gain, lasts = flight_s(jump), _full_gain_rad_s(jump), spin_s(jump)
    need = math.radians(-jump.slope_deg - jump.ramp_deg - jump.rate_deg_s * flight)
    if need * gain <= 0:
        return None
    share = need / gain
    since = share + lasts / 2 if share >= lasts / 2 else math.sqrt(2 * lasts * share)
    return flight - since if since <= flight else None


def figures(jump: Jump) -> JumpFigures:
    """The page's numbers for ``jump``."""
    flight = flight_s(jump)
    end = moment(jump, flight)
    # The remainder of a division by 360 lies between naught and 360 here as in the port.
    over = (end.pitch_deg + jump.slope_deg + 180) % 360 - 180
    return JumpFigures(
        flight_s=flight,
        range_m=end.x_m,
        peak_m=moment(jump, flight / 2).y_m,
        spin_s=spin_s(jump),
        gain_deg_s=end.rate_deg_s - jump.rate_deg_s,
        land_deg=end.pitch_deg,
        untouched_deg=jump.ramp_deg + jump.rate_deg_s * flight,
        off_deg=over,
        match_s=_match_s(jump),
        total_nms=end.wheel_nms + end.body_nms,
    )
