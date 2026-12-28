"""Four gyros turn a space station (the page ``spacegyros``): a turn in space without thrusters, by tilting spinning wheels.

The model: the International Space Station of March 2007 (stage 12A.1) as one rigid body that turns about the axis square to
its orbital plane, so in the plane of its flight, from lying flat over the ground (its attitude of balance) by an angle ``Θ``
in a time ``T``, softly: ``θ = Θ·(τ − sin(2πτ)/2π)`` with ``τ = t/T``. Its gyros hold ``h`` each and lie evenly spread round
the axis of the turn, so that together they hold nothing; tilted towards the axis by ``δ`` they hold ``H = N·h·sin δ`` along
it. What the station turns with and what gravity turns it with goes through them: ``H = ∫M dt − J·θ̇`` with the gravity
gradient's torque ``M = 3/2·n²·ΔJ·sin 2θ`` (from ``3n²·r̂ × (I·r̂)``, Roithmayr and others, NASA/TP-2003-212178, eq. 2.77).
At ``δ = 90°`` all point the same way: full, and the run ends there. The integral is Simpson's rule, everything else a closed
form: no time loop. After the turn the gyros hold the station where it is against ``M``, for half an hour on the page's clock.

The station's moments of inertia are those of Bedrossian and others, NASA/CP-2007-214158, table 1; a gyro's ``h`` is that of
Gurrisi and others, NASA/CP-2010-216272. The rate of the orbit is that of Zhang and others, arXiv:1706.03448.

Left out: that turning in one plane also turns the station out of it (two small products of inertia), the thin air's push,
solar panels that turn, how the real control shares the work among the gyros, how fast their gimbals can go, and the thrusters.
The real station turned otherwise in 2006 and 2007: about its upright axis, on a curved path worked out beforehand.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One gyro's angular momentum, N·m·s.
GYRO_NMS = 4760.0
#: How fast the station goes round the Earth, rad/s.
ORBIT_RAD_S = 1.1461e-3
#: The station's moments of inertia, slug·ft²: along its flight, across it, upright, and the product of the first and the last.
ALONG, ACROSS, UPRIGHT, SKEW = 19_886_842.0, 27_966_826.0, 40_507_299.0, 3_039_659.0
#: kg·m² in a slug·ft².
SLUG_FT2 = 1.3558179483
#: How long the station is held after the turn before the page's clock stops, s.
HOLD_S = 1800.0
#: The range of the turn's length, whole minutes.
QUICKEST_MIN, SLOWEST_MIN = 20, 240
#: Into how many pieces a turn is cut for the integral.
PIECES = 120

#: About the axis of the turn, kg·m².
_INERTIA = ACROSS * SLUG_FT2
#: The difference between the greatest and the smallest moment of inertia in the plane of the turn, kg·m².
_UNEVEN = 2 * math.hypot((UPRIGHT - ALONG) / 2, SKEW) * SLUG_FT2
#: Below this torque, N·m, gravity does not turn the station: the rounding's.
_NO_PULL_NM = 1e-9


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Turn:
    """How far the station is to turn, degrees, in how many minutes, how many of its four gyros work, and whether gravity
    pulls unevenly on it (``on``) or not at all (``off``, as far from every star)."""

    angle_deg: float = 180.0
    minutes: float = 80.0
    gyros: int = 4
    pull: str = "on"

    def __post_init__(self) -> None:
        _within("angle_deg", self.angle_deg, 10, 180)
        _within("minutes", self.minutes, QUICKEST_MIN, SLOWEST_MIN)
        if self.gyros not in (2, 3, 4):
            raise ValueError("gyros must be 2, 3 or 4")
        if self.pull not in ("on", "off"):
            raise ValueError("pull must be on or off")


@dataclass(frozen=True)
class Moment:
    """The station at one moment: how far it has turned, degrees, how fast it turns, degrees a minute, gravity's torque in the
    direction of the turn, N·m, what gravity has given it by now and what the turning takes, N·m·s, what is left for the gyros
    to hold, N·m·s, and how far they are tilted to hold it, degrees (negative: the other way; at 90 they are full)."""

    angle_deg: float
    rate_deg_min: float
    pull_nm: float
    given_nms: float
    turning_nms: float
    held_nms: float
    tilt_deg: float


@dataclass(frozen=True)
class Course:
    """What comes of a turn: what the gyros can hold, N·m·s, what they would have to hold at ``PIECES + 1`` even moments of
    the turn, the most of it either way, gravity's torque at the end, N·m, and when they are full, s (None: never)."""

    capacity_nms: float
    held_nms: tuple[float, ...]
    most_nms: float
    hold_nm: float
    full_s: float | None


def equilibrium_deg() -> float:
    """By how much the station's attitude of balance is tilted against its own long axis: its masses lie askew."""
    return math.degrees(math.atan2(2 * SKEW, UPRIGHT - ALONG) / 2)


def gyro_torque_nm(gimbal_deg_s: float) -> float:
    """What one gyro turns the station with while its axis is swung round at ``gimbal_deg_s``."""
    return GYRO_NMS * math.radians(gimbal_deg_s)


def _pull(turn: Turn, angle: float) -> float:
    """Gravity's torque at ``angle``, rad, N·m."""
    return 1.5 * ORBIT_RAD_S**2 * _UNEVEN * math.sin(2 * angle) if turn.pull == "on" else 0.0


def _angle(turn: Turn, t_s: float) -> float:
    """``Θ·(τ − sin(2πτ)/2π)``, rad; ``Θ`` after the turn."""
    done = min(t_s / (60 * turn.minutes), 1.0)
    return math.radians(turn.angle_deg) * (done - math.sin(math.tau * done) / math.tau)


def _turning(turn: Turn, t_s: float) -> float:
    """``J·θ̇``, N·m·s."""
    span = 60 * turn.minutes
    done = min(t_s / span, 1.0)
    return _INERTIA * math.radians(turn.angle_deg) / span * (1 - math.cos(math.tau * done))


def _piece(turn: Turn, start: float, end: float) -> float:
    """Simpson's rule for what gravity gives between two moments, N·m·s."""
    ends = _pull(turn, _angle(turn, start)) + _pull(turn, _angle(turn, end))
    return (end - start) / 6 * (ends + 4 * _pull(turn, _angle(turn, (start + end) / 2)))


def _given(turn: Turn, t_s: float) -> float:
    """What gravity has given by ``t_s``, N·m·s: through the turn, and evenly while the station is held."""
    span = min(t_s, 60 * turn.minutes)
    total = 0.0
    for i in range(PIECES):
        total += _piece(turn, i * span / PIECES, (i + 1) * span / PIECES)
    return total + _pull(turn, math.radians(turn.angle_deg)) * (t_s - span)


def _held(turn: Turn, t_s: float) -> float:
    return _given(turn, t_s) - _turning(turn, t_s)


def _full_while_turning(turn: Turn, held: list[float], capacity: float) -> float | None:
    """When the gyros are full, if that is during the turn: the first piece past it, halved until it is found."""
    step = 60 * turn.minutes / PIECES
    past = next((i for i, value in enumerate(held) if abs(value) >= capacity), None)
    if past is None:
        return None
    low, high = (past - 1) * step, past * step
    for _ in range(40):
        middle = (low + high) / 2
        if abs(_held(turn, middle)) >= capacity:
            high = middle
        else:
            low = middle
    return high


def course(turn: Turn) -> Course:
    """The page's numbers for ``turn``."""
    capacity = turn.gyros * GYRO_NMS
    span = 60 * turn.minutes
    step = span / PIECES
    given, held = 0.0, [0.0]
    for i in range(PIECES):
        given += _piece(turn, i * step, (i + 1) * step)
        held.append(given - _turning(turn, (i + 1) * step))
    hold = _pull(turn, math.radians(turn.angle_deg))
    if abs(hold) < _NO_PULL_NM:
        hold = 0.0
    full = _full_while_turning(turn, held, capacity)
    if full is None and hold != 0:
        full = span + (math.copysign(capacity, hold) - held[-1]) / hold
    return Course(
        capacity_nms=capacity,
        held_nms=tuple(held),
        most_nms=max(abs(value) for value in held),
        hold_nm=hold,
        full_s=full,
    )


def moment(turn: Turn, t_s: float) -> Moment:
    """The station ``t_s`` seconds after the turn began. Past the moment its gyros are full they stay as they are, at 90
    degrees: ask for no later one, for then the station no longer follows."""
    _within("t_s", t_s, 0, 60 * turn.minutes + HOLD_S)
    angle = _angle(turn, t_s)
    given, turning = _given(turn, t_s), _turning(turn, t_s)
    held = given - turning
    share = min(max(held / (turn.gyros * GYRO_NMS), -1.0), 1.0)
    return Moment(
        angle_deg=math.degrees(angle),
        rate_deg_min=60 * math.degrees(turning / _INERTIA),
        pull_nm=_pull(turn, angle),
        given_nms=given,
        turning_nms=turning,
        held_nms=held,
        tilt_deg=math.degrees(math.asin(share)),
    )


def needs(angle_deg: float) -> tuple[float, ...]:
    """What the gyros would have to hold at most for a turn by ``angle_deg`` under gravity, N·m·s, for every whole minute it
    may last, from ``QUICKEST_MIN`` to ``SLOWEST_MIN``."""
    lengths = range(QUICKEST_MIN, SLOWEST_MIN + 1)
    return tuple(course(Turn(angle_deg=angle_deg, minutes=minutes)).most_nms for minutes in lengths)
