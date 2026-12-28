"""The wedge that holds the lift (the page ``liftsafety``): all ropes gone, the car falls until a governor trips, and wedges drawn along by
the rails clamp it.

**The fall.** From rest, freely, to the governor's tripping speed ``v``: ``v²/2g``. California's Elevator Safety Orders (Title 8, section
3036) let a car governor trip at 115 % of the rated speed at the earliest and, for 200 feet a minute, at 280 at the latest (1.42 m/s, the
page's). The governor then stops its own thin rope, and that holds the wedges back while the car falls on.

**The wedge** stands between the rail and a slope on the car, its back on rollers whose friction is left out. The car's falling past it
drives it up the slope: first through the gap to the rail, then on against a spring, the pressing force growing evenly with the way. On
the rail it is drawn in by the friction ``μ·N`` and by the governor's rope, ``Z``, and pushed out by the slope, ``N·tan α``. So it holds itself
while ``tan α ≤ μ`` ("A wedge will bind when the wedge included angle is less than the arctangent of the coefficient of friction",
Wikipedia, "Wedge"), and the spring alone says how hard it presses; steeper, only ``N = Z/(tan α − μ)`` is left, or the spring's force if
that is less. Two wedges and the two pads opposite rub: ``F = 4·μ·N``.

**The stop.** ``m·x″ = m·g − F·x/s`` while the wedge goes in, a piece of an oscillation, then ``m·x″ = m·g − F``. Both in closed form, no
time loop. Title 8, section 3106, gives the way from the wedge's touching to the stop, with the rated load, in feet for feet a minute:
``V²/231 840`` at the least and ``V²/81 144 + 0.84`` at the most (:func:`least_m`, :func:`most_m`).

**Chosen, not measured:** the wedge's gap, 3 mm, and its way against the spring, 2 mm; the pull of the governor's rope, 250 N a wedge; the
spring. The friction, 0.2, is near the 0.198 Li, Shi and Makimallila measured for a brake material on a test rig (8th Symposium on
Lift & Escalator Technologies). The car, 1000 kg empty and 800 kg of load, is the page ``liftweight``'s.

**What it leaves out:** the counterweight and any rope that still holds (a lift hangs on several); the friction that changes with speed, heat
and oil; the difference between sticking and sliding; the pull of the governor's rope on the car; the buffer under the shaft's
lowest point, where the model ends.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: The empty car, kg.
CAR_KG = 1000.0
#: From the wedge at rest to the rail, and from there to the spring's full force, m across the rail.
GAP_M = 0.003
SQUEEZE_M = 0.002
#: The governor rope's pull on each wedge, N.
PULL_N = 250.0
#: Wedges and pads that rub on the rails.
FACES = 4
#: How far the car can fall before the buffer, m.
SHAFT_M = 3.0
FOOT_M = 0.3048

BOUNDS = (
    ("trip_m_s", 0.9, 3.2),
    ("angle_deg", 3.0, 20.0),
    ("mu", 0.05, 0.4),
    ("spring_kn", 10.0, 80.0),
    ("load_kg", 0.0, 800.0),
)


@dataclass(frozen=True)
class Setup:
    """The governor's tripping speed, m/s; the wedge's angle; its friction on the rail; the spring's full force, kN; the load, kg."""

    trip_m_s: float = 1.42
    angle_deg: float = 7.0
    mu: float = 0.2
    spring_kn: float = 35.0
    load_kg: float = 800.0

    def __post_init__(self) -> None:
        for name, low, high in BOUNDS:
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    """What the page shows of a fall. ``touch_m``, ``full_m``: the car's way when the wedges touch and when the spring is at its full force;
    ``slide_m``: from touching to the end; ``felt``: the floor's push at its hardest, in weights; ``end_m_s``: naught, or the speed at
    the buffer."""

    grip_deg: float
    grips: bool
    press_kn: float
    brake_kn: float
    weight_kn: float
    drop_m: float
    touch_m: float
    full_m: float
    slide_m: float
    total_m: float
    trip_s: float
    end_s: float
    end_m_s: float
    stops: bool
    felt: float
    least_m: float
    most_m: float


@dataclass(frozen=True)
class Moment:
    """A moment of the fall: the way, m, the speed, m/s, how far the wedge is in, 0 to 1 of the gap and 0 to 1 of the spring's way, and
    the floor's push, in weights."""

    depth_m: float
    speed_m_s: float
    closed: float
    squeezed: float
    felt: float


def press_n(angle_deg: float, mu: float, spring_n: float) -> float:
    """How hard a wedge is pressed on the rail: the spring's force where it holds itself, else what the governor's rope can hold it with."""
    spare = math.tan(math.radians(angle_deg)) - mu
    return spring_n if spare * spring_n <= PULL_N else PULL_N / spare


def least_m(trip_m_s: float) -> float:
    """Title 8's shortest way to a stop, ``V²/231 840`` in feet."""
    return (trip_m_s * 60 / FOOT_M) ** 2 / 231_840 * FOOT_M


def most_m(trip_m_s: float) -> float:
    """Title 8's longest way to a stop, ``V²/81 144 + 0.84`` in feet."""
    return ((trip_m_s * 60 / FOOT_M) ** 2 / 81_144 + 0.84) * FOOT_M


@dataclass(frozen=True)
class _Way:
    """The fall in its three pieces: free to ``touch_m``, the wedge going in to ``full_m`` or to its stop, the brake at its full force."""

    touch_m: float
    touch_s: float
    touch_m_s: float
    #: The wedge going in: the oscillation's rate, its middle and its swing, and where it begins in it.
    rate: float
    middle_m: float
    swing_m: float
    phase: float
    bite_m: float
    bite_s: float
    bite_m_s: float
    #: What the car gathers a second with the brake full on; below naught it slows.
    gain: float
    end_m: float
    end_s: float
    end_m_s: float


def _way(s: Setup) -> _Way:
    mass = CAR_KG + s.load_kg
    slope = math.tan(math.radians(s.angle_deg))
    brake = FACES * s.mu * press_n(s.angle_deg, s.mu, 1000 * s.spring_kn)
    touch = s.trip_m_s**2 / (2 * G) + GAP_M / slope
    speed = math.sqrt(2 * G * touch)
    reach = SQUEEZE_M / slope
    rate = math.sqrt(brake / (mass * reach))
    middle = G / rate**2
    swing = math.hypot(middle, speed / rate)
    phase = math.atan2(middle, speed / rate)
    # Against a strong spring the car is held before the wedge is all the way in.
    bite = min(reach, middle + swing)
    bite_s = (math.asin(max(-1.0, min(1.0, (bite - middle) / swing))) + phase) / rate
    bite_v = math.sqrt(max(0.0, speed**2 + 2 * G * bite - (rate * bite) ** 2)) if bite == reach else 0.0
    gain = G - brake / mass
    left = SHAFT_M - touch - bite
    end_v = math.sqrt(max(0.0, bite_v**2 + 2 * gain * left))
    on = left if end_v > 0 else -(bite_v**2) / (2 * gain)
    on_s = 2 * on / (bite_v + end_v) if bite_v + end_v > 0 else 0.0
    touch_s = speed / G
    return _Way(
        touch_m=touch,
        touch_s=touch_s,
        touch_m_s=speed,
        rate=rate,
        middle_m=middle,
        swing_m=swing,
        phase=phase,
        bite_m=bite,
        bite_s=bite_s,
        bite_m_s=bite_v,
        gain=gain,
        end_m=SHAFT_M if end_v > 0 else touch + bite + on,
        end_s=touch_s + bite_s + on_s,
        end_m_s=end_v,
    )


def moment(s: Setup, t_s: float) -> Moment:
    """The car ``t_s`` after the ropes went; after the end it stays as it is there."""
    if not t_s >= 0:
        raise ValueError("t_s must be naught or more")
    w = _way(s)
    drop = s.trip_m_s**2 / (2 * G)
    reach = SQUEEZE_M / math.tan(math.radians(s.angle_deg))
    squeezed = w.bite_m / reach
    if t_s >= w.end_s:
        # Held, the floor carries the weight again; at the buffer the model ends in full motion.
        return Moment(w.end_m, w.end_m_s, 1.0, squeezed, 1 - w.gain / G if w.end_m_s > 0 else 1.0)
    if t_s < w.touch_s:
        depth = G * t_s**2 / 2
        return Moment(depth, G * t_s, max(0.0, (depth - drop) / (w.touch_m - drop)), 0.0, 0.0)
    since = t_s - w.touch_s
    if since < w.bite_s:
        angle = w.rate * since - w.phase
        way = w.middle_m + w.swing_m * math.sin(angle)
        return Moment(w.touch_m + way, w.swing_m * w.rate * math.cos(angle), 1.0, way / reach, way / w.middle_m)
    since -= w.bite_s
    depth = w.touch_m + w.bite_m + w.bite_m_s * since + w.gain * since**2 / 2
    return Moment(depth, w.bite_m_s + w.gain * since, 1.0, squeezed, 1 - w.gain / G)


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``."""
    w = _way(s)
    press = press_n(s.angle_deg, s.mu, 1000 * s.spring_kn)
    return Figures(
        grip_deg=math.degrees(math.atan(s.mu)),
        grips=math.tan(math.radians(s.angle_deg)) <= s.mu,
        press_kn=press / 1000,
        brake_kn=FACES * s.mu * press / 1000,
        weight_kn=(CAR_KG + s.load_kg) * G / 1000,
        drop_m=s.trip_m_s**2 / (2 * G),
        touch_m=w.touch_m,
        full_m=w.touch_m + w.bite_m,
        slide_m=w.end_m - w.touch_m,
        total_m=w.end_m,
        trip_s=s.trip_m_s / G,
        end_s=w.end_s,
        end_m_s=w.end_m_s,
        stops=w.end_m_s == 0,
        felt=w.bite_m / w.middle_m,
        least_m=least_m(s.trip_m_s),
        most_m=most_m(s.trip_m_s),
    )
