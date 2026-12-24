"""The ball that does not tumble (the page ``spiralpass``): an American football thrown with a spin and without.

A pointed ball is unsteady in the air: as soon as its nose stands a little off its path, the air turns it further
away, until it flies broadside. With enough spin about its long axis the same push makes the nose circle round the
path instead, as a top's axis circles round the upright, and since the path bends down, the nose follows it.

**The air's torque** (:func:`_rates`). ``τ = ½ρv²·S·d·C·sin 2δ`` with ``C = 0.165``, away from the path, ``δ`` being
the angle between the long axis and the flight, ``d`` the ball's width, ``S = πd²/4``: Rae and Streit's fit to their wind
tunnel (Sports Eng. 5, 165, 2002), as J. Dzielski and M. Blackburn quote it (Dynamics 2, 27, 2022,
doi:10.3390/dynamics2010002), good to 50°; beyond that it is used here all the same.

**The turning.** ``dL/dt = τ`` and ``dŝ/dt = L × ŝ/I_t`` (Price, Moss and Gay, Am. J. Phys. 88, 704, 2020, their
equations 1 and 2). For small angles Dzielski and Blackburn solve them: with ``h = I_s·ω/I_t`` and ``M = 2C·½ρv²Sd/I_t``
the nose circles at ``(h ± √(h² − 4M))/2``, and only if ``h² > 4M`` (:func:`needed_rpm`); the middle of the circle stands
``g·cos φ·h/(M·v)`` to one side of the path (:func:`_lean_rad`), where the air's torque turns the axis just as fast as the
path bends. Price's own figures, 2.52 rad/s for the slow circling, use half this torque; Dzielski and Blackburn say so,
and this module follows them.

**The drag.** ``½ρv²·S·C_D`` against the flight; F. Alam and others (ICME2011, FL-035) measured ``C_D`` = 0.19 nose on
and 0.78 and 0.77 broadside on a professional ball. Between them ``C_D = 0.19 + 0.585·sin²δ`` is this page's own; it
runs through their points at 30°, 45° and 60°.

**The ball.** 410 g (Alam); the moments of inertia measured by H. Brody, 0.00194 and 0.00321 kg m², and a width of
6.8 inches (Horn and Fearn, arXiv:0706.0366). Air of 1.225 kg/m³, 9.81 m/s². The page's throw, 27.4 m/s at 30° with
600 turns a minute, is Price's "long bomb".

**What it leaves out.** Every force across the path, so the ball stays in one upright plane: a real pass by a right-handed
thrower veers to the right. The spin's own slow loss, the damping of the wobble, what a tumbling ball's turning
adds to its drag and lift, the laces, the wind, and the height of the hand.

Stepped by the classical Runge-Kutta rule at 2 ms; the landing is placed on a straight line within the last step.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.numerics import rk4

#: The ball: its mass, kg, its width, m, and its moments of inertia about the long axis and across it, kg m².
MASS_KG = 0.410
WIDTH_M = 6.8 * 0.0254
SPIN_KG_M2 = 0.00194
CROSS_KG_M2 = 0.00321
#: The torque's coefficient, and up to which angle it was measured, degrees.
TORQUE = 0.165
TORQUE_TO_DEG = 50.0
#: The drag's coefficient nose on and broadside (the mean of 0.78 and 0.77).
DRAG_NOSE = 0.19
DRAG_SIDE = 0.775
AIR_KG_M3 = 1.225
G_M_S2 = 9.81

#: The bounds of a throw.
SPEED_M_S = (10.0, 30.0)
LAUNCH_DEG = (10.0, 60.0)
SPIN_RPM = (0.0, 1000.0)
TILT_DEG = (0.0, 15.0)

#: The step, s, and how many of them lie between two kept moments.
STEP_S = 0.002
KEPT = 5
#: No throw within the bounds lasts longer, s.
LONGEST_S = 8.0
#: The spins the page's chart is drawn from, turns a minute.
CHART_RPM = tuple(range(0, 1001, 50))

_AREA_M2 = math.pi * WIDTH_M**2 / 4


@dataclass(frozen=True)
class Throw:
    """How the ball leaves the hand: how fast, how steeply, its spin, how far its nose stands above its path, and
    whether there is air."""

    speed_m_s: float = 27.4
    launch_deg: float = 30.0
    spin_rpm: float = 600.0
    tilt_deg: float = 0.0
    air: bool = True

    def __post_init__(self) -> None:
        if not SPEED_M_S[0] <= self.speed_m_s <= SPEED_M_S[1]:
            raise ValueError("the ball leaves the hand at 10 to 30 m/s")
        if not LAUNCH_DEG[0] <= self.launch_deg <= LAUNCH_DEG[1]:
            raise ValueError("the ball leaves the hand at 10 to 60 degrees")
        if not SPIN_RPM[0] <= self.spin_rpm <= SPIN_RPM[1]:
            raise ValueError("the ball spins at 0 to 1000 turns a minute")
        if not TILT_DEG[0] <= self.tilt_deg <= TILT_DEG[1]:
            raise ValueError("the nose stands 0 to 15 degrees above the path")


@dataclass(frozen=True)
class Moment:
    """The ball at one time: where it is, and where its nose points: along the flight, above it and to the thrower's
    right (one unit long together), and how far that is off the path."""

    t_s: float
    x_m: float
    y_m: float
    ahead: float
    above: float
    right: float
    off_deg: float
    #: The nose's height angle in the upright plane of the flight, for the side view.
    pitch_deg: float


@dataclass(frozen=True)
class Flight:
    moments: tuple[Moment, ...]
    range_m: float
    time_s: float
    top_m: float
    #: The furthest the nose ever stood off the path.
    greatest_deg: float


def _push_n(speed_m_s: float) -> float:
    """``½·ρ·v²·S``, N: what a coefficient is multiplied by."""
    return 0.5 * AIR_KG_M3 * speed_m_s**2 * _AREA_M2


def _stiffness(speed_m_s: float) -> float:
    """``M = 2C·½ρv²·S·d/I_t``, 1/s²: how hard the air turns the nose away, a radian off the path."""
    return 2 * TORQUE * _push_n(speed_m_s) * WIDTH_M / CROSS_KG_M2


def _rates(y: tuple[float, ...], air: bool) -> tuple[float, ...]:
    """The state's rates: place, speed, angular momentum and nose; x along the throw, y up, z to the right."""
    _x, _y, vx, vy, lx, ly, lz, sx, sy, sz = y
    speed = math.sqrt(vx * vx + vy * vy)
    ux, uy = vx / speed, vy / speed
    push = _push_n(speed) if air else 0.0
    ahead = ux * sx + uy * sy
    turn = push * WIDTH_M * TORQUE * 2 * ahead
    drag = push * (DRAG_NOSE + (DRAG_SIDE - DRAG_NOSE) * (1 - ahead * ahead)) / MASS_KG
    return (
        vx,
        vy,
        -drag * ux,
        -drag * uy - G_M_S2,
        turn * uy * sz,
        -turn * ux * sz,
        turn * (ux * sy - uy * sx),
        (ly * sz - lz * sy) / CROSS_KG_M2,
        (lz * sx - lx * sz) / CROSS_KG_M2,
        (lx * sy - ly * sx) / CROSS_KG_M2,
    )


def _moment(t_s: float, y: tuple[float, ...]) -> Moment:
    px, py, vx, vy, _lx, _ly, _lz, sx, sy, sz = y
    speed = math.sqrt(vx * vx + vy * vy)
    ahead = (vx * sx + vy * sy) / speed
    above = (vx * sy - vy * sx) / speed
    off = math.degrees(math.atan2(math.sqrt(above * above + sz * sz), ahead))
    return Moment(t_s, px, py, ahead, above, sz, off, math.degrees(math.atan2(sy, sx)))


def fly(throw: Throw) -> Flight:
    a, nose = math.radians(throw.launch_deg), math.radians(throw.launch_deg + throw.tilt_deg)
    spin = SPIN_KG_M2 * throw.spin_rpm * math.pi / 30
    sx, sy = math.cos(nose), math.sin(nose)
    y = (0.0, 0.0, throw.speed_m_s * math.cos(a), throw.speed_m_s * math.sin(a), spin * sx, spin * sy, 0.0, sx, sy, 0.0)
    now = _moment(0.0, y)
    moments, top, greatest = [now], 0.0, now.off_deg
    for i in range(1, round(LONGEST_S / STEP_S) + 1):
        after = rk4(lambda _t, s: _rates(s, throw.air), 0.0, y, STEP_S)
        down = after[1] < 0
        share = y[1] / (y[1] - after[1]) if down else 1.0
        y = tuple(p + share * (q - p) for p, q in zip(y, after, strict=True)) if down else after
        now = _moment((i - 1 + share) * STEP_S, y)
        top, greatest = max(top, now.y_m), max(greatest, now.off_deg)
        if down or i % KEPT == 0:
            moments.append(now)
        if down:
            break
    return Flight(tuple(moments), now.x_m, now.t_s, top, greatest)


def needed_rpm(speed_m_s: float) -> float:
    """``ω = 2·√(I_t·k)/I_s``, turns a minute: from here on the nose circles instead of turning away, ``k`` being the
    air's torque a radian off the path. It goes as the speed."""
    return 2 * math.sqrt(_stiffness(speed_m_s)) * CROSS_KG_M2 / SPIN_KG_M2 * 30 / math.pi


def _lean_rad(throw: Throw, h: float) -> float:
    """``g·cos φ·h/(M·v)``: how far to the side the nose stands on average, at the launch."""
    bend = G_M_S2 * math.cos(math.radians(throw.launch_deg)) / throw.speed_m_s
    return bend * h / _stiffness(throw.speed_m_s)


def by_spin(throw: Throw) -> tuple[tuple[float, float], ...]:
    """How far the same throw goes with each spin of the chart."""
    return tuple((float(rpm), fly(replace(throw, spin_rpm=float(rpm))).range_m) for rpm in CHART_RPM)


@dataclass(frozen=True)
class SpiralpassFigures:
    range_m: float
    time_s: float
    top_m: float
    greatest_deg: float
    #: How far the nose stands off the path at the landing.
    landing_deg: float
    #: The same throw without a spin, and without air.
    still_range_m: float
    airless_range_m: float
    #: The least spin that keeps the nose circling at the launch's speed; without air there is none to hold against.
    needed_rpm: float | None
    #: The slow and the quick circling at the launch, turns a second, where there is one.
    slow_hz: float | None
    quick_hz: float | None
    #: How far to the side the middle of the slow circle stands, at the launch.
    lean_deg: float | None
    #: The drag at the launch, N, nose on and broadside.
    nose_drag_n: float
    side_drag_n: float


def flights(throw: Throw) -> tuple[Flight, Flight, Flight]:
    """The throw, the same without a spin, and the same without a spin and without air."""
    still = replace(throw, spin_rpm=0.0)
    return fly(throw), fly(still), fly(replace(still, air=False))


def figures(throw: Throw) -> SpiralpassFigures:
    shown, still, airless = flights(throw)
    slow = quick = lean = None
    push = _push_n(throw.speed_m_s) if throw.air else 0.0
    if throw.air:
        h = SPIN_KG_M2 * throw.spin_rpm * math.pi / 30 / CROSS_KG_M2
        left = h * h - 4 * _stiffness(throw.speed_m_s)
        if left > 0:
            root = math.sqrt(left)
            slow, quick = (h - root) / (4 * math.pi), (h + root) / (4 * math.pi)
            lean = math.degrees(_lean_rad(throw, h))
    return SpiralpassFigures(
        range_m=shown.range_m,
        time_s=shown.time_s,
        top_m=shown.top_m,
        greatest_deg=shown.greatest_deg,
        landing_deg=shown.moments[-1].off_deg,
        still_range_m=still.range_m,
        airless_range_m=airless.range_m,
        needed_rpm=needed_rpm(throw.speed_m_s) if throw.air else None,
        slow_hz=slow,
        quick_hz=quick,
        lean_deg=lean,
        nose_drag_n=DRAG_NOSE * push,
        side_drag_n=DRAG_SIDE * push,
    )
