"""A car on two wheels: a heavy wheel spins inside, and the car stands still without falling, but only as long as a
motor pushes the wheel's frame the way it already gives.

The exhibit is a car with two wheels one behind the other, seen from behind, and the wheel in its middle, seen from
the side. The wheel spins about an upright axle in a frame that can tip forward and aft. With the frame held fast the
car falls as if the wheel stood still. With the frame let go, the wheel gives way forward and holds the car, until it
lies at its stop. With the motor the car stands, and straightens itself when somebody steps on its side.

**The model** (:func:`advance`). Two angles, the lean ``φ`` of the car and the tip ``α`` of the wheel's axle, as
S. C. Spry and A. R. Girard derive them with Lagrange's method ("Gyroscopic stabilisation of unstable vehicles:
configurations, dynamics, and control", Vehicle System Dynamics 46, 2008, eq. (13) and (14)), for a car that stands
still or drives straight on::

    A·φ'' + H·α'·cos α = W·sin φ + M·cos φ
    J·α'' − H·φ'·cos α = k·φ + c·α − b·α'

``H`` is the wheel's angular momentum, ``W`` the car's weight times the height of its centre of gravity, ``M`` the
load on the running board. On the right of the second line stands their control law: ``k`` pushes the frame by the
car's lean, ``c`` away from the middle by its tip (their ``−K_α``), ``b`` brakes. Their terms in the difference of the
wheel's own moments of inertia, in their ``k₁₀``, are left out: they are under a hundredth of the car's.

**When it stands.** The linear equations have the polynomial
``AJs⁴ + Abs³ + (H² − WJ − Ac)s² + (Hk − Wb)s + Wc``, and the paper's necessary conditions are that no
coefficient is negative (its (29) to (32)): some brake, a wheel fast enough (:func:`figures`, ``least_rpm``), a push
stronger than ``b·W/H`` (``least_push``) and, the surprise, ``c > 0``: the motor must push the wheel away from the
middle and not back to it. They are not enough: a strong push with hardly any brake makes the car wobble up and fall.

**The turn.** One wheel feels the car turn: in the sense of its spin the paper's (31) allows a turn of at most
``min(c, W)/H`` (``turn_rad_s``). Shilovsky's car could
take only smooth curves in the sense of its wheel's spin, to the left (his own words, quoted by Douglas Self).

**The car.** Shilovsky's gyrocar of 1914 as Douglas Self describes it: 2.75 tons, a wheel of 40 inches and 12
hundredweight at 2000 to 3000 turns a minute (tons and hundredweights taken as the long ones). The wheel is taken as a
disc of even thickness. Assumed, since no source read states them: the height of the centre of gravity, the car's and
the frame's moments of inertia, the stops, where the side wheels touch the ground, where the load stands, and all
three of the motor's and brake's strengths. The real car worked with pendulums, toothed quadrants and the wheel's own
drive in place of a law like this one.

**What it leaves out.** The load's own inertia and height; the motor's limits; springs and tyres; steering, driving
off and wind; what the wheel does to the car's pitch; what keeps it spinning.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: Shilovsky's car: 2.75 long tons, and its wheel: 12 long hundredweight, 40 inches across.
CAR_KG = 2.75 * 1016.047
WHEEL_KG = 12 * 50.80235
WHEEL_M = 40 * 0.0254
#: Assumed: the centre of gravity's height, m, the radius of gyration about it, m, and the frame's moment of inertia
#: with the wheel about the shaft it tips on, kg·m².
HEIGHT_M = 0.8
GYRATION_M = 0.5
FRAME_KGM2 = 60.0
#: Assumed: how far the load stands to the side, m, the frame's stops and the lean at which a side wheel touches, °.
BOARD_M = 0.8
STOP_DEG = 50.0
SIDE_WHEEL_DEG = 12.0
#: The lean at which every run begins, °.
START_DEG = 1.0

#: The bounds of what the reader sets: the wheel, 1/min, the push by the lean and by the tip, N·m a degree (below
#: naught the motor draws the frame back to the middle), the brake, N·m·s, and the load, kg.
SPINS_RPM = (0.0, 3_000.0)
PUSHES_NM = (0.0, 600.0)
CENTRES_NM = (-200.0, 200.0)
BRAKES_NMS = (0.0, 2_000.0)
LOADS_KG = (0.0, 300.0)
FRAMES = ("locked", "free", "driven")

#: One step of the run, s; the run that shows where the car ends, s, and the part at its end that is read.
STEP_S = 0.005
RUN_S = 120.0
READ_S = 20.0

_CAR_KGM2 = CAR_KG * (HEIGHT_M**2 + GYRATION_M**2)
_TOPPLES_NM = CAR_KG * G * HEIGHT_M
_WHEEL_KGM2 = WHEEL_KG * (WHEEL_M / 2) ** 2 / 2
_STOP = math.radians(STOP_DEG)
_SIDE = math.radians(SIDE_WHEEL_DEG)


def _within(value: float, bounds: tuple[float, float]) -> bool:
    return bounds[0] <= value <= bounds[1]


@dataclass(frozen=True)
class Drive:
    """The page's setting: what holds the frame, the wheel's speed, the motor's two pushes, the brake and the load.
    The two pushes act only where the frame is ``driven``."""

    frame: str = "driven"
    spin_rpm: float = 2_500.0
    push_nm_deg: float = 250.0
    centre_nm_deg: float = 100.0
    brake_nms: float = 500.0
    load_kg: float = 0.0

    def __post_init__(self) -> None:
        if self.frame not in FRAMES:
            raise ValueError("the frame is locked, free or driven")
        if not _within(self.spin_rpm, SPINS_RPM):
            raise ValueError("the wheel makes 0 to 3000 turns a minute")
        if not _within(self.push_nm_deg, PUSHES_NM):
            raise ValueError("the push by the lean is 0 to 600 N m a degree")
        if not _within(self.centre_nm_deg, CENTRES_NM):
            raise ValueError("the push from the middle is -200 to 200 N m a degree")
        if not _within(self.brake_nms, BRAKES_NMS):
            raise ValueError("the brake is 0 to 2000 N m s")
        if not _within(self.load_kg, LOADS_KG):
            raise ValueError("the load is 0 to 300 kg")


@dataclass(frozen=True)
class Car:
    """One moment: the time, s, the lean and its rate, the wheel's tip and its rate, rad and s, and whether the car
    lies on a side wheel, where it stays."""

    t: float
    lean: float
    lean_rate: float
    tip: float
    tip_rate: float
    down: bool


def start() -> Car:
    """The car leaning a little to the right, at rest, its wheel upright."""
    return Car(0.0, math.radians(START_DEG), 0.0, 0.0, 0.0, False)


def _momentum(drive: Drive) -> float:
    return _WHEEL_KGM2 * drive.spin_rpm * 2 * math.pi / 60


def _pushes(drive: Drive) -> tuple[float, float]:
    """``k`` and ``c``, N·m/rad: naught without the motor."""
    if drive.frame != "driven":
        return 0.0, 0.0
    return math.degrees(drive.push_nm_deg), math.degrees(drive.centre_nm_deg)


def advance(drive: Drive, car: Car, steps: int) -> Car:
    """``steps`` steps on, or until the car lies on a side wheel."""
    if car.down:
        return car
    spin, load = _momentum(drive), drive.load_kg * G * BOARD_M
    push, centre = _pushes(drive)

    def topples(lean: float) -> float:
        return _TOPPLES_NM * math.sin(lean) + load * math.cos(lean)

    def frame(lean: float, lean_rate: float, tip: float, tip_rate: float) -> float:
        return spin * lean_rate * math.cos(tip) + push * lean + centre * tip - drive.brake_nms * tip_rate

    def tipping(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        lean, lean_rate, tip, tip_rate = y
        rights = spin * tip_rate * math.cos(tip)
        return (lean_rate, (topples(lean) - rights) / _CAR_KGM2, tip_rate, frame(*y) / FRAME_KGM2)

    def held(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return (y[1], topples(y[0]) / _CAR_KGM2, 0.0, 0.0)

    moves = drive.frame != "locked"
    y = (car.lean, car.lean_rate, car.tip, car.tip_rate if moves else 0.0)
    for i in range(steps):
        # On a stop the frame rests for as long as it is pressed there.
        rests = abs(y[2]) >= _STOP and frame(y[0], y[1], y[2], 0.0) * y[2] >= 0
        y = rk4(tipping if moves and not rests else held, 0.0, y, STEP_S)  # type: ignore[arg-type]
        if abs(y[2]) >= _STOP:
            tip = math.copysign(_STOP, y[2])
            y = (y[0], y[1], tip, 0.0 if y[3] * tip > 0 else y[3])
        if abs(y[0]) >= _SIDE:
            return Car(car.t + (i + 1) * STEP_S, math.copysign(_SIDE, y[0]), 0.0, y[2], 0.0, True)
    return Car(car.t + steps * STEP_S, *y, False)


@dataclass(frozen=True)
class End:
    #: When the car lies on a side wheel, s; None where it still stands after the run.
    fell_s: float | None
    #: The least and the greatest lean and tip over the run's last seconds, rad; where it lies if it fell.
    lean: tuple[float, float]
    tip: tuple[float, float]


def end(drive: Drive) -> End:
    """The car let go at its start: whether it falls within the run, or how it stands at the end."""
    read = round(READ_S / STEP_S)
    car = advance(drive, start(), round(RUN_S / STEP_S) - read)
    lean, tip = (car.lean, car.lean), (car.tip, car.tip)
    for _ in range(read):
        if car.down:
            return End(car.t, (car.lean, car.lean), (car.tip, car.tip))
        car = advance(drive, car, 1)
        lean = (min(lean[0], car.lean), max(lean[1], car.lean))
        tip = (min(tip[0], car.tip), max(tip[1], car.tip))
    return End(car.t, lean, tip) if car.down else End(None, lean, tip)


@dataclass(frozen=True)
class DriveFigures:
    #: H, N·m·s, and what topples the car at a lean of one degree, N·m.
    momentum_nms: float
    topples_nm: float
    #: How fast the wheel must tip to hold the car at that lean, rad/s; None where the wheel stands still.
    yields_rad_s: float | None
    #: The motor's conditions, None without it: the least push by the lean, N·m a degree (None too where the wheel
    #: stands still), and the least speed, 1/min, and the fastest turn with the spin, rad/s, where it pushes the
    #: wheel from the middle.
    least_push_nm_deg: float | None
    least_rpm: float | None
    turn_rad_s: float | None


def figures(drive: Drive) -> DriveFigures:
    """The page's numbers that need no run."""
    spin = _momentum(drive)
    _, centre = _pushes(drive)
    driven, pushes = drive.frame == "driven", centre > 0
    topples = _TOPPLES_NM * math.sin(math.radians(1))
    least = math.sqrt(_TOPPLES_NM * FRAME_KGM2 + _CAR_KGM2 * centre) if pushes else 0.0
    return DriveFigures(
        momentum_nms=spin,
        topples_nm=topples,
        yields_rad_s=topples / spin if spin > 0 else None,
        least_push_nm_deg=math.radians(drive.brake_nms * _TOPPLES_NM / spin) if driven and spin > 0 else None,
        least_rpm=least / _WHEEL_KGM2 * 60 / (2 * math.pi) if pushes else None,
        turn_rad_s=min(centre, _TOPPLES_NM) / spin if pushes and spin > 0 else None,
    )
