"""The gyro against rolling: a yacht at anchor rolls in small waves from the side, and a heavy wheel spinning
below deck takes the roll out of it, but only while it may tip.

The exhibit is a yacht seen from behind and its wheel seen from the side. The wheel spins about an upright axle in a
frame that can tip forward and aft. Locked by its brake, it spins as fast as ever and changes nothing: the yacht
rolls on. Let go, it nods forward and aft in time with the roll, and the roll dies down.

**The model** (:func:`advance`). Two angles, the roll ``φ`` of the hull and the tip ``α`` of the wheel's axle, as
P. Sathit, C. Chatchapol and I. Phansak write them for small ships ("Non-linearity Analysis of Ship Roll
Gyro-stabilizer Control System", Sustainable Marine Structures 3(1), 2021, eq. (9) to (12), after Perez and
Steinmann 2009), here with one wheel and a hull whose three coefficients are constants::

    I·φ'' + B·φ' + C·φ = τ_w − K·α'·cos α
    J·α'' + b·α' + c·sin α = K·φ'·cos α

``K`` is the wheel's angular momentum. Rolling turns the wheel's axle sideways, and the wheel answers at right
angles, by tipping (the second line); tipping turns the axle forward, and the wheel answers at right angles again,
against the roll (the first line). What the roll loses the brake ``b`` turns into heat.

**The wave** (:func:`slope_rad`). In deep water a wave of period ``T`` is ``g·T²/2π`` long; its steepest slope is
``π·H/λ``. The hull wants to stand at right angles to the water, so the wave pushes with the hull's own righting
moment for that slope, ``τ_w = C·β·sin ωt``. This is the oldest form of the wave's moment and this model's choice:
the paper adds two terms for the water's own turning.

**What the wheel can give** (:func:`figures`). The part of its momentum that lies along the ship is ``K·sin α``. To
hold the hull quite still it must take up the wave's whole push, ``K·sin α = −(τ₀/ω)·cos ωt`` and so tip by
``arcsin(τ₀/(K·ω))``. Its stops stand at 60°: a wave that asks for more cannot be held, whatever the brake does.
Derived from the first equation with ``φ = 0``.

**The stops** (:data:`STOP_DEG`). At 60° the frame meets a stop that takes up its speed without a bounce. The stop's
push acts about the frame's shaft, athwartships, so it pitches the yacht and does not roll it. While the wheel leans
on the stop it does not tip, and so does nothing against the roll.

**The wheel and the yacht.** The wheel is that of a Seakeeper 14 as its maker states it: 14,000 N·m·s at 7600
revolutions a minute, 797 kg for the whole device, stops at 60° either way. The maker does not state the frame's
inertia, its pendulum moment and its brake: ``J``, ``c`` and the brake's start are assumed. The yacht is assumed too:
40 t, a metacentric height of 1.2 m, a radius of gyration of 2.1 m with the water that swings along, a damping of
0.05 of the critical one. From these its own roll takes 3.85 s.

**What it leaves out.** The real device's controller, which sets the brake anew many times in every roll so that the
wheel gives what it can and keeps off its stops; here the brake is one fixed number. Waves of many heights and
lengths at once; the push of the wheel on pitch and yaw; a righting moment that bends at large angles; damping that
grows with the roll; the wheel's weight and what keeps it spinning.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The yacht, assumed: its mass, kg, its metacentric height, m, its radius of gyration about the roll axis with the
#: water that swings along, m, and its damping as a share of the critical one.
BOAT_KG = 40_000.0
GM_M = 1.2
GYRATION_M = 2.1
DAMPING = 0.05
#: The wheel: its angular momentum, N·m·s, at its full speed, 1/min (Seakeeper 14).
FULL_NMS = 14_000.0
FULL_RPM = 7_600.0
#: The frame's stops, degrees either way (Seakeeper 14's manual).
STOP_DEG = 60.0
#: The frame with the wheel about its shaft, kg·m², and how strongly its weight rights it, N·m: assumed.
FRAME_KGM2 = 15.0
RIGHTING_NM = 200.0
#: The tipping rate at which makers state the torque, degrees a second: a Seakeeper 4.5's 11,780 N·m over its
#: 4500 N·m·s.
RATED_DEG_S = 150.0

#: The bounds of what the reader sets: the wave's height, m, and period, s, the brake, N·m·s, the wheel, 1/min.
HEIGHTS_M = (0.0, 0.4)
WAVES_S = (2.5, 8.0)
BRAKES_NMS = (100.0, 5_000.0)
SPINS_RPM = (0.0, 7_600.0)

#: One step of the run, s; the run that shows where a roll settles, s; and the waves at its end that are read.
STEP_S = 0.005
SETTLE_S = 100.0
READ_WAVES = 3

_BOAT_KGM2 = BOAT_KG * GYRATION_M**2
_RIGHTS_NM = BOAT_KG * G * GM_M
_OWN = math.sqrt(_RIGHTS_NM / _BOAT_KGM2)
_DAMPS_NMS = 2 * DAMPING * _OWN * _BOAT_KGM2
_STOP = math.radians(STOP_DEG)


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return bounds[0] <= value <= bounds[1]


@dataclass(frozen=True)
class Sea:
    """The page's setting: the waves from the side, the brake on the wheel's frame and the wheel's speed."""

    height_m: float = 0.2
    period_s: float = 3.85
    brake_nms: float = 1_000.0
    spin_rpm: float = FULL_RPM

    def __post_init__(self) -> None:
        if not _within(self.height_m, HEIGHTS_M):
            raise ValueError("the waves are 0 to 0.4 m high")
        if not _within(self.period_s, WAVES_S):
            raise ValueError("the waves' period is 2.5 to 8 s")
        if not _within(self.brake_nms, BRAKES_NMS):
            raise ValueError("the brake is 100 to 5000 N m s")
        if not _within(self.spin_rpm, SPINS_RPM):
            raise ValueError("the wheel makes 0 to 7600 turns a minute")


@dataclass(frozen=True)
class Yacht:
    """One moment: the time, s, the wave's phase, the roll and its rate, the wheel's tip and its rate, rad and s."""

    t: float
    phase: float
    roll: float
    roll_rate: float
    tip: float
    tip_rate: float


def wave_length_m(period_s: float) -> float:
    """``λ = g·T²/2π``: a wave in deep water."""
    return G * period_s**2 / (2 * math.pi)


def slope_rad(sea: Sea) -> float:
    """``β = π·H/λ``: the wave's steepest slope."""
    return math.pi * sea.height_m / wave_length_m(sea.period_s)


def momentum_nms(sea: Sea) -> float:
    """``K``: the wheel's angular momentum, in proportion to its speed."""
    return FULL_NMS * sea.spin_rpm / FULL_RPM


def locked(sea: Sea) -> Yacht:
    """The yacht with its wheel locked upright, rolling as it settles in these waves, the wave's phase at naught:
    ``φ = Im(C·β·e^{iωt}/(C − I·ω² + iB·ω))``."""
    omega = 2 * math.pi / sea.period_s
    stiff, damps = _RIGHTS_NM - _BOAT_KGM2 * omega**2, _DAMPS_NMS * omega
    share = _RIGHTS_NM * slope_rad(sea) / (stiff**2 + damps**2)
    return Yacht(0.0, 0.0, -share * damps, share * stiff * omega, 0.0, 0.0)


def _locked_roll(sea: Sea) -> float:
    start = locked(sea)
    return math.hypot(start.roll, start.roll_rate * sea.period_s / (2 * math.pi))


def advance(sea: Sea, yacht: Yacht, steps: int, free: bool) -> Yacht:
    """``steps`` steps on, the wheel's frame free to tip against its brake or locked where it stands."""
    omega, spin = 2 * math.pi / sea.period_s, momentum_nms(sea)
    push = _RIGHTS_NM * slope_rad(sea)

    def rates(moves: bool) -> object:
        def f(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
            roll, roll_rate, tip, tip_rate = y
            hull = push * math.sin(yacht.phase + omega * t) - _DAMPS_NMS * roll_rate - _RIGHTS_NM * roll
            if not moves:
                return (roll_rate, hull / _BOAT_KGM2, 0.0, 0.0)
            across = spin * math.cos(tip)
            frame = across * roll_rate - sea.brake_nms * tip_rate - RIGHTING_NM * math.sin(tip)
            return (roll_rate, (hull - across * tip_rate) / _BOAT_KGM2, tip_rate, frame / FRAME_KGM2)

        return f

    tipping, held = rates(True), rates(False)
    y = (yacht.roll, yacht.roll_rate, yacht.tip, yacht.tip_rate if free else 0.0)
    for i in range(steps):
        # On a stop the frame rests for as long as the wheel presses it there.
        turned = spin * y[1] * math.cos(y[2]) - RIGHTING_NM * math.sin(y[2])
        rests = abs(y[2]) >= _STOP and turned * y[2] >= 0
        y = rk4(tipping if free and not rests else held, i * STEP_S, y, STEP_S)  # type: ignore[arg-type]
        if abs(y[2]) >= _STOP:
            tip = math.copysign(_STOP, y[2])
            y = (y[0], y[1], tip, 0.0 if y[3] * tip > 0 else y[3])
    seconds = steps * STEP_S
    return Yacht(yacht.t + seconds, yacht.phase + omega * seconds, *y)


@dataclass(frozen=True)
class Settled:
    #: The largest roll and the largest tip over the run's last waves, rad, and whether the frame meets its stops.
    roll: float
    tip: float
    stops: bool


def settled(sea: Sea) -> Settled:
    """The wheel let go in the locked yacht's steady roll, and the largest roll and tip of the last three waves."""
    read = round(READ_WAVES * sea.period_s / STEP_S)
    yacht = advance(sea, locked(sea), round(SETTLE_S / STEP_S) - read, True)
    roll = tip = 0.0
    for _ in range(read):
        yacht = advance(sea, yacht, 1, True)
        roll, tip = max(roll, abs(yacht.roll)), max(tip, abs(yacht.tip))
    return Settled(roll, tip, tip >= _STOP)


@dataclass(frozen=True)
class GyroFigures:
    #: The wave's length, m, and the greatest torque it rolls the hull with, N·m.
    wave_length_m: float
    wave_torque_nm: float
    #: The yacht's own roll, there and back, s.
    own_s: float
    #: K, N·m·s, and the torque it gives upright at 150° a second, N·m.
    momentum_nms: float
    rated_nm: float
    #: The roll with the wheel locked, rad.
    locked: float
    #: The tip that would hold the hull quite still, rad; None where no tip does.
    needed: float | None
    #: The highest wave of this period that the wheel could hold with a tip up to its stops, m.
    most_m: float


def figures(sea: Sea) -> GyroFigures:
    """The page's numbers that need no run."""
    omega, spin = 2 * math.pi / sea.period_s, momentum_nms(sea)
    length = wave_length_m(sea.period_s)
    torque = _RIGHTS_NM * slope_rad(sea)
    share = torque / (spin * omega) if spin > 0 else math.inf
    return GyroFigures(
        wave_length_m=length,
        wave_torque_nm=torque,
        own_s=2 * math.pi / _OWN,
        momentum_nms=spin,
        rated_nm=spin * math.radians(RATED_DEG_S),
        locked=_locked_roll(sea),
        needed=math.asin(share) if share <= 1 else None,
        most_m=spin * omega * math.sin(_STOP) / _RIGHTS_NM * length / math.pi,
    )
