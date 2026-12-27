"""The balloon that leans forwards (the page ``carballoon``): a helium balloon tied to the
floor of a closed car and a ball hung from its ceiling, while the car speeds up or brakes.

**The air** (:func:`figures`). The car pushes its air along. For that the air must press harder
at the rear than at the front, by ``Δp = ρ·a·L`` over the cabin's length: the pressure field is
``P = P₀ + ρ·(g − a)·r`` (G. T. Pickett, "Volume Integral of the Pressure Gradient and
Archimede's Principle", arXiv:1407.7562, eq. 9), set up as fast as sound crosses the cabin.
Seen from the car it is as if gravity were tilted, ``tan φ = a/g`` to the rear, and the buoyant
force points against that tilted gravity (Purdue University, demonstration 1E-02 "Balloon
Paradox"). What is lighter than the air it displaces leans to the front, what is heavier hangs
to the rear, and both strings lie along the same slanted line.

**The swing** (:func:`track`). Both start upright, so they swing about that line. For the string's
lean ``φ``, to the front at the top, balloon and ball obey one equation (derived here)::

    φ″ = −(k/l)·(g·sin φ − a·cos φ) − c·|φ′|·φ′,   k = |ρV − m| / (m + ½ρV),   c = ½ρ·C_D·A·l / (m + ½ρV)

``½ρV`` is the air a sphere has to move along (its added mass), the last term the air's drag.
Solved by the classical Runge–Kutta rule in steps of 0.01 s.

**What it leaves out.** The string's weight and stretch, and it stays taut; the walls, and the
two bodies meeting one another; the helium's slight overpressure; the drag coefficient's
dependence on the speed; draughts and the wake a swinging balloon stirs up; the car's pitching.
The push starts and ends at once. The skin's 3 g and the ball are the page's own choice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: Dry air at 20 °C and 101.325 kPa, kg/m³, and helium's 0.1786 kg/m³ at 0 °C, warmed to 20 °C.
AIR_KG_M3 = 1.2041
HELIUM_KG_M3 = 0.1786 * 273.15 / 293.15
#: The balloon's skin; the mass and diameter of the ball, a wooden one: assumed.
SKIN_KG = 0.003
BALL_KG = 0.08
BALL_M = 0.06
#: A sphere's drag coefficient, taken as constant.
DRAG = 0.47
#: The cabin's length: assumed.
CABIN_M = 2.5
#: The speed at which the page gives the bend with the same lean: 50 km/h, m/s.
BEND_SPEED_MS = 50 / 3.6
#: One step of the swing, and how long the page looks on after the push, s.
STEP_S = 0.01
AFTER_S = 6.0


@dataclass(frozen=True)
class Drive:
    #: a: forwards, negative as the car brakes.
    accel_ms2: float = 3.0
    #: How long the push lasts; then the speed stays as it is.
    push_s: float = 5.0
    #: l: from the knot to the middle of the balloon and of the ball.
    string_m: float = 0.6
    diameter_m: float = 0.28

    def __post_init__(self) -> None:
        if not (math.isfinite(self.accel_ms2) and -8 <= self.accel_ms2 <= 8):
            raise ValueError("the car speeds up by -8 to 8 m/s²")
        if not (math.isfinite(self.push_s) and 0.5 <= self.push_s <= 20):
            raise ValueError("the push lasts 0.5 to 20 s")
        if not (math.isfinite(self.string_m) and 0.3 <= self.string_m <= 1):
            raise ValueError("the string is 0.3 to 1 m long")
        if not (math.isfinite(self.diameter_m) and 0.24 <= self.diameter_m <= 0.5):
            raise ValueError("the balloon is 0.24 to 0.5 m across")


def _volume_m3(diameter: float) -> float:
    return math.pi * diameter**3 / 6


def _balloon_kg(diameter: float) -> float:
    return SKIN_KG + HELIUM_KG_M3 * _volume_m3(diameter)


def _coefficients(mass: float, diameter: float, string: float) -> tuple[float, float]:
    """``k/l`` and ``c`` of the swing's equation for one body on its string."""
    air = AIR_KG_M3 * _volume_m3(diameter)
    moved = mass + air / 2
    area = math.pi * diameter**2 / 4
    return abs(air - mass) / (moved * string), AIR_KG_M3 * DRAG * area * string / (2 * moved)


def _swing(drive: Drive, coefficients: tuple[float, float]) -> list[float]:
    """The string's lean ``φ``, radians, after every step."""
    pull, drag = coefficients
    pushed = round(drive.push_s / STEP_S)
    state: tuple[float, ...] = (0.0, 0.0)
    leans = [0.0]
    for step in range(pushed + round(AFTER_S / STEP_S)):
        a = drive.accel_ms2 if step < pushed else 0.0

        def rates(_t: float, y: tuple[float, ...], a: float = a) -> tuple[float, ...]:
            lean, turn = y
            return turn, pull * (a * math.cos(lean) - G * math.sin(lean)) - drag * abs(turn) * turn

        state = rk4(rates, step * STEP_S, state, STEP_S)
        leans.append(state[0])
    return leans


@dataclass(frozen=True)
class Track:
    """The two strings' leans, degrees, every ``STEP_S`` from the start of the push: positive
    where the balloon stands to the front and the ball to the rear."""

    balloon_deg: list[float]
    ball_deg: list[float]


def track(drive: Drive) -> Track:
    balloon = _coefficients(_balloon_kg(drive.diameter_m), drive.diameter_m, drive.string_m)
    ball = _coefficients(BALL_KG, BALL_M, drive.string_m)
    return Track(
        balloon_deg=[math.degrees(lean) for lean in _swing(drive, balloon)],
        ball_deg=[math.degrees(lean) for lean in _swing(drive, ball)],
    )


@dataclass(frozen=True)
class CarballoonFigures:
    #: φ: the line both strings swing about while the push lasts.
    lean_deg: float
    #: The slope, in percent, on which a parked car shows the same.
    slope_percent: float
    #: How much higher the pressure is at the rear wall than at the front.
    pressure_pa: float
    #: What the balloon could carry, grams.
    lift_g: float
    #: One small swing to and fro of the balloon while the push lasts.
    period_s: float
    #: The furthest lean of each string while the push lasts.
    balloon_peak_deg: float
    ball_peak_deg: float
    #: The bend that gives the same lean, sideways, at ``BEND_SPEED_MS``; none at steady speed.
    bend_m: float | None


def figures(drive: Drive) -> CarballoonFigures:
    """The page's numbers for one drive."""
    a = drive.accel_ms2
    swung = track(drive)
    pushed = round(drive.push_s / STEP_S) + 1
    balloon = _balloon_kg(drive.diameter_m)
    return CarballoonFigures(
        lean_deg=math.degrees(math.atan2(a, G)),
        slope_percent=100 * a / G,
        pressure_pa=AIR_KG_M3 * a * CABIN_M,
        lift_g=1000 * (AIR_KG_M3 * _volume_m3(drive.diameter_m) - balloon),
        period_s=2
        * math.pi
        / math.sqrt(_coefficients(balloon, drive.diameter_m, drive.string_m)[0] * math.hypot(G, a)),
        balloon_peak_deg=max(swung.balloon_deg[:pushed], key=abs),
        ball_peak_deg=max(swung.ball_deg[:pushed], key=abs),
        bend_m=BEND_SPEED_MS**2 / abs(a) if a != 0 else None,
    )
