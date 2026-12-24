"""The spinner in the hand: a ball bearing between two fingers, three weights round it, what brakes it and
what the fingers feel when the hand turns over.

**The spinner.** Three weights, each a disc 22 mm across, their middles ``d`` from the axle, on a light body
taken as an even disc of 15 g that reaches as far as the weights' middles. Moments of inertia by the parallel
axis theorem, ``I = 3·(½·m·r² + m·d²) + ½·m_b·d²`` (Wikipedia, "List of moments of inertia", "Parallel axis
theorem"). The page's 12 g at 28 mm are chosen, not measured.

**The brakes** (:func:`rates`). ``I·dω/dt = −(M₀ + k₁·ω + k₂·ω²)``: a torque of the bearing that is always the
same, one of its grease in proportion to the speed, and the air's in proportion to its square. The three
numbers are fitted by this page to a published measurement: A. Somogyi, A. Kelemen, J. Mellár and R. Mingesz
(*Central-European Journal of New Technologies in Research, Education and Practice* 3(1), 2021) let a
motor-driven spinner run down from 110 rad/s, in air and at 17 kPa, and draw both in their figure 7. The means
of the five runs, read off the figure to about 1 rad/s, are :data:`READ_AIR` and :data:`READ_THIN`. The fit
(least squares in time, one bearing for both curves, the air's part in proportion to the pressure) is
``0.28 rad/s²``, ``0.0128 1/s`` and ``2.7·10⁻⁴``. It is within 6 rad/s of every reading, but the real spinner
brakes harder at the very end: in air it stops after some 80 s, here after 99. The authors say themselves that
the bearing's friction seems to change with speed or warmth.

They did not weigh their spinner, so its torques are not known. This page gives its own starting spinner
(:data:`START`) the slowing they measured and keeps the torques that follow from it when the weights change:
that the bearing brakes a heavier spinner no harder is an assumption. The air's torque goes with the pressure
and with ``d³`` (each weight's force with the square of its speed ``ω·d``, on the arm ``d``).

**Speed and stop** (:func:`speed`, :func:`stop_s`) in closed form, the solution of ``ω′ = −(a + b·ω + c·ω²)``.
The turns and the brakes' shares of the energy are summed by Simpson's rule.

**The hand** (:func:`figures`). The angular momentum ``L = I·ω`` turned at the even rate ``Ω = π/T`` takes the
torque ``L·Ω`` (``τ = dL/dt``), at right angles to the spin's axle and to the axis the hand turns about.

Left out: the wobble and the noise, the bearing's warmth and load, the still air's being dragged along, the
fingers' cap, the torque that starts and ends the hand's turn, and the spinner's stiffness in a real grip.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: The weights and the light body, kg and m (chosen).
WEIGHTS = 3
WEIGHT_RADIUS_M = 0.011
BODY_KG = 0.015
#: The starting spinner's weights, g, and their distance from the axle, mm (chosen).
START_WEIGHT_G = 12.0
START_DISTANCE_MM = 28.0
#: The measured spinner's speed at the start, rad/s, and the two pressures, kPa.
MEASURED_RAD_S = 110.0
SEA_KPA = 101.325
THIN_KPA = 17.0
#: The fit to both curves: the slowing that is always there, rad/s², with the speed, 1/s, and with its square.
SLOW_CONST = 0.28
SLOW_LINEAR = 0.0128
SLOW_SQUARE = 2.7e-4
#: Figure 7 read off, the middle of the five runs: s, rad/s.
READ_AIR = ((0, 110), (10, 76), (20, 55), (30, 40), (40, 31), (50, 23), (60, 17), (70, 9), (79, 2))
READ_THIN = (
    (0, 110),
    (10, 87),
    (20, 69),
    (30, 55),
    (40, 44),
    (50, 36),
    (60, 29),
    (70, 24),
    (80, 20),
    (90, 16),
    (100, 12),
    (110, 7),
    (118, 3),
)
#: The arm on which the page weighs the fingers' push, m: finger and thumb some 2 cm apart.
GRIP_M = 0.02
#: The bounds of the sliders: g, mm, turns a minute, kPa, times the measured bearing, s for half a turn.
WEIGHT_G = (2.0, 40.0)
DISTANCE_MM = (22.0, 45.0)
START_RPM = (100.0, 3000.0)
AIR_KPA = (0.0, SEA_KPA)
BEARING = (0.25, 3.0)
TURN_S = (0.2, 2.0)
#: Simpson's steps, an even number.
STEPS = 400


@dataclass(frozen=True)
class Setup:
    """The spinner and the hand: each weight, g, its middle's distance from the axle, mm, the flick, turns a
    minute, the air, kPa, how hard the bearing brakes against the measured one, and the time in which the hand
    turns over, s."""

    weight_g: float = START_WEIGHT_G
    distance_mm: float = START_DISTANCE_MM
    start_rpm: float = 1050.0
    air_kpa: float = SEA_KPA
    bearing: float = 1.0
    turn_s: float = 0.5

    def __post_init__(self) -> None:
        for value, (low, high), name in (
            (self.weight_g, WEIGHT_G, "a weight in grams"),
            (self.distance_mm, DISTANCE_MM, "the distance in millimetres"),
            (self.start_rpm, START_RPM, "the start in turns a minute"),
            (self.air_kpa, AIR_KPA, "the air in kilopascals"),
            (self.bearing, BEARING, "the bearing's braking"),
            (self.turn_s, TURN_S, "the hand's time in seconds"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class SpinnerFigures:
    """What the page shows of a setup: the moment of inertia, kg·m², the time to the stop, s, the turns until
    then, the energy of the flick, J, the shares of it that the bearing and the air take, the air's braking
    against the bearing's at the start, and the torque the hand feels if it turns over then, N·m, and as grams on
    the grip's arm."""

    inertia_kg_m2: float
    stop_s: float
    turns: float
    energy_j: float
    bearing_share: float
    air_share: float
    air_to_bearing: float
    torque_n_m: float
    torque_g: float


def rad_s(rpm: float) -> float:
    """Turns a minute as radians a second."""
    return rpm * 2 * math.pi / 60


def inertia(weight_g: float, distance_mm: float) -> float:
    """``I`` of the three weights and the body about the axle, kg·m²."""
    m, d = weight_g / 1000, distance_mm / 1000
    return WEIGHTS * (m * WEIGHT_RADIUS_M**2 / 2 + m * d**2) + BODY_KG * d**2 / 2


def rates(s: Setup) -> tuple[float, float, float]:
    """``a``, ``b`` and ``c`` of ``ω′ = −(a + b·ω + c·ω²)``: the starting spinner's, with the torques kept as the
    moment of inertia, the bearing, the air and the weights' distance change."""
    light = inertia(START_WEIGHT_G, START_DISTANCE_MM) / inertia(s.weight_g, s.distance_mm)
    air = s.air_kpa / SEA_KPA * (s.distance_mm / START_DISTANCE_MM) ** 3
    return SLOW_CONST * s.bearing * light, SLOW_LINEAR * s.bearing * light, SLOW_SQUARE * air * light


def _stretched(d: float, t: float) -> float:
    """``tanh(√d·t)/√d``, its limit ``t`` at ``d = 0`` and ``tan(√−d·t)/√−d`` below."""
    if abs(d) * t * t < 1e-8:
        return t * (1 - d * t * t / 3)
    root = math.sqrt(abs(d))
    return (math.tanh(root * t) if d > 0 else math.tan(root * t)) / root


def stop_s(s: Setup) -> float:
    """When the spinner stands: ``ω = 0`` in :func:`speed`'s formula, turned round for the time."""
    a, b, c = rates(s)
    w0 = rad_s(s.start_rpm)
    d = b * b / 4 - a * c
    reach = w0 / (a + b * w0 / 2)
    if abs(d) * reach * reach < 1e-8:
        return reach * (1 + d * reach * reach / 3)
    root = math.sqrt(abs(d))
    return (math.atanh(root * reach) if d > 0 else math.atan(root * reach)) / root


def speed(s: Setup, t: float) -> float:
    """The angular speed ``t`` seconds after the flick, rad/s, naught once it stands."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time is naught or more")
    if t >= stop_s(s):
        return 0.0
    a, b, c = rates(s)
    w0 = rad_s(s.start_rpm)
    q = _stretched(b * b / 4 - a * c, t)
    return max(0.0, (w0 - (a + b * w0 / 2) * q) / (1 + (b / 2 + c * w0) * q))


def figures(s: Setup) -> SpinnerFigures:
    """The page's figures for a setup."""
    i = inertia(s.weight_g, s.distance_mm)
    a, b, c = rates(s)
    w0 = rad_s(s.start_rpm)
    stop = stop_s(s)
    step = stop / STEPS
    angle = bearing = air = 0.0
    for k in range(STEPS + 1):
        w = speed(s, k * step)
        part = (1 if k in (0, STEPS) else 4 if k % 2 else 2) * step / 3
        angle += part * w
        bearing += part * w * (a + b * w)
        air += part * w * c * w * w
    energy = i * w0 * w0 / 2
    torque = i * w0 * math.pi / s.turn_s
    return SpinnerFigures(
        inertia_kg_m2=i,
        stop_s=stop,
        turns=angle / (2 * math.pi),
        energy_j=energy,
        bearing_share=i * bearing / energy,
        air_share=i * air / energy,
        air_to_bearing=c * w0 * w0 / (a + b * w0),
        torque_n_m=torque,
        torque_g=torque / GRIP_M / G0 * 1000,
    )
