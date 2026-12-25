"""The disc that does not tip over (the page ``frisbee``): a flying disc thrown with a spin and without.

A disc flies on the air's push from below, and that push seldom acts at its middle: under about 9° between the disc and its
way it acts behind the middle and presses the nose down, above that in front of it and lifts the nose. Without a spin the
disc follows at once. Spinning, it answers a quarter of a turn later, as a gyroscope does: it rolls slowly to the side
instead, first to the right, later to the left, and its nose stays where the hand pointed it.

**The source.** S. A. Hummel, *Frisbee Flight Simulation and Throw Biomechanics* (M.Sc. thesis, University of California,
Davis, 2003), its model and its MATLAB program. **The air's forces** (:func:`_air`): lift, drag and the moment that lifts
the nose, ``½ρv²·A`` times ``C_L``, ``C_D`` and ``C_M·d``, from Potts and Crowther's wind tunnel (AIAA 2002-3150) as the
program lists them, from −10° to 30°, joined here by straight lines (the program: by splines). **The damping**
(``PITCH_DAMPING``, ``ROLL_DAMPING``) from her own filmed long throw. She calls the two together "the most accurate values
available for simulating Frisbee flight". **The turning**: ``dL/dt = M`` and ``dn̂/dt = L × n̂/I_x``.

**This page's own.** Beyond the measured angles the push square to the disc goes in a straight line to that of a flat plate
square to the wind, 1.28 (NASA, "Shape Effects on Drag", through Wikipedia's "Drag coefficient"), the push along the disc
and the moment to naught. So a flight that leaves the measured angles is only rough from there on.

**The unspun disc** uses a damping filmed on a spinning one, for want of another. Her short throws gave a pitch damping
three times smaller, 0.005 s; with it the unspun disc turns over much sooner (asserted in the exhibit's test). The page
says so.

**Against the source.** Her simulated throw, 14 m/s, 50 rad/s, 5° nose, 6° up from 1 m, flies 25 m, 2.55 m high, 3.5 s; this module
25.6 m, 2.58 m, 3.44 s. Her speed at the end is under 4 m/s, this one's 4.8.

**What it leaves out.** The rolling moment of the spin itself and the force to the side, both small in the wind tunnel; the
spin's slow loss; the wind; a hand that lets go with a wobble. A disc that turns clockwise seen from above, as from a
right-hander's backhand; the other way round all sides are swapped.

Stepped by the classical Runge-Kutta rule at 2 ms; the landing is placed on a straight line within the last step.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.numerics import rk4

#: The disc and the air of the thesis's program: mass, kg, area, m², moments of inertia about the axis and across it, kg m².
MASS_KG = 0.175
AREA_M2 = 0.057
SPIN_KG_M2 = 0.002352
CROSS_KG_M2 = 0.001219
AIR_KG_M3 = 1.23
G_M_S2 = 9.7935
#: The height of the hand, m.
HAND_M = 1.0

#: Potts and Crowther's lift and drag over the angle between disc and way, degrees.
FORCE_DEG = (-10.0, -3.0, 0.0, 5.0, 10.0, 15.0, 20.0, 25.0, 30.0)
LIFT = (-0.225, 0.0, 0.15, 0.45, 0.725, 0.975, 1.2, 1.45, 1.675)
DRAG = (0.15, 0.08, 0.1, 0.15, 0.26, 0.39, 0.57, 0.75, 0.92)
#: Their moment, positive where it lifts the nose.
MOMENT_DEG = (-10.0, -5.0, -3.0, 0.0, 3.0, 6.0, 9.0, 12.0, 15.0, 20.0, 23.0, 26.0, 30.0)
MOMENT = (-0.038, -0.022, -0.014, -0.006, -0.006, -0.002, 0.0, 0.01, 0.022, 0.044, 0.06, 0.084, 0.11)
#: A flat plate square to the wind.
PLATE = 1.28
#: Hummel's damping of a pitching and a rolling disc, s, from the long throw f2302.
PITCH_DAMPING = -0.0144
ROLL_DAMPING = -0.0125

#: The bounds of a throw.
SPEED_M_S = (8.0, 20.0)
PATH_DEG = (0.0, 20.0)
NOSE_DEG = (0.0, 15.0)
BANK_DEG = (-30.0, 30.0)
SPIN_HZ = (0.0, 15.0)

#: The step, s, and how many of them lie between two kept moments.
STEP_S = 0.002
KEPT = 5
#: No throw within the bounds lasts longer, s.
LONGEST_S = 8.0

_DIAMETER_M = 2 * math.sqrt(AREA_M2 / math.pi)


@dataclass(frozen=True)
class Throw:
    """How the disc leaves the hand: how fast, how steeply its way rises, how far its nose stands above that way, how far
    its right side hangs, and its spin, turns a second."""

    speed_m_s: float = 14.0
    path_deg: float = 6.0
    nose_deg: float = 5.0
    bank_deg: float = 0.0
    spin_hz: float = 8.0

    def __post_init__(self) -> None:
        if not SPEED_M_S[0] <= self.speed_m_s <= SPEED_M_S[1]:
            raise ValueError("the disc leaves the hand at 8 to 20 m/s")
        if not PATH_DEG[0] <= self.path_deg <= PATH_DEG[1]:
            raise ValueError("the way rises at 0 to 20 degrees")
        if not NOSE_DEG[0] <= self.nose_deg <= NOSE_DEG[1]:
            raise ValueError("the nose stands 0 to 15 degrees above the way")
        if not BANK_DEG[0] <= self.bank_deg <= BANK_DEG[1]:
            raise ValueError("the disc hangs to one side by up to 30 degrees")
        if not SPIN_HZ[0] <= self.spin_hz <= SPIN_HZ[1]:
            raise ValueError("the disc turns 0 to 15 times a second")


@dataclass(frozen=True)
class Moment:
    """The disc at one time: where it is (ahead, up, to the thrower's right), how its plane stands, and its angle to its
    way."""

    t_s: float
    x_m: float
    y_m: float
    z_m: float
    #: The nose above the horizon, seen from the side; past 90° the disc is upside down.
    pitch_deg: float
    #: The part of the disc's upright axis that points to the right: the sine of how far the right side hangs.
    lean: float
    #: The angle between the disc and its way, positive where the air comes from below.
    angle_deg: float
    #: How far the disc's plane has turned from the one it was thrown in.
    tip_deg: float


@dataclass(frozen=True)
class Flight:
    moments: tuple[Moment, ...]
    range_m: float
    side_m: float
    time_s: float
    top_m: float
    greatest_tip_deg: float


def _between(x: float, places: tuple[float, ...], values: tuple[float, ...]) -> float:
    """The measured value at ``x``, on a straight line between its neighbours; ``x`` lies within the places."""
    i = 1
    while i < len(places) - 1 and x > places[i]:
        i += 1
    share = (x - places[i - 1]) / (places[i] - places[i - 1])
    return values[i - 1] + share * (values[i] - values[i - 1])


def _air(angle_deg: float) -> tuple[float, float, float]:
    """The coefficients of lift, drag and the nose-lifting moment, at any angle from −90° to 90°."""
    low, high = FORCE_DEG[0], FORCE_DEG[-1]
    end = min(high, max(low, angle_deg))
    lift, drag = _between(end, FORCE_DEG, LIFT), _between(end, FORCE_DEG, DRAG)
    moment = _between(end, MOMENT_DEG, MOMENT)
    if end == angle_deg:
        return lift, drag, moment
    square = 90.0 if angle_deg > end else -90.0
    left = (square - angle_deg) / (square - end)
    a, b = math.radians(end), math.radians(angle_deg)
    across = left * (lift * math.cos(a) + drag * math.sin(a)) + (1 - left) * math.copysign(PLATE, square)
    along = left * (drag * math.cos(a) - lift * math.sin(a))
    return (
        across * math.cos(b) - along * math.sin(b),
        along * math.cos(b) + across * math.sin(b),
        left * moment,
    )


def _push_n(speed_m_s: float) -> float:
    """``½·ρ·v²·A``, N: what a coefficient is multiplied by."""
    return 0.5 * AIR_KG_M3 * speed_m_s**2 * AREA_M2


def _rates(y: tuple[float, ...], air: bool) -> tuple[float, ...]:
    """The state's rates: place, speed, angular momentum and the disc's upright axis; x ahead, y up, z to the right."""
    _x, _y, _z, vx, vy, vz, lx, ly, lz, nx, ny, nz = y
    if not air:
        return (vx, vy, vz, 0.0, -G_M_S2, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    speed = math.sqrt(vx * vx + vy * vy + vz * vz)
    down = vx * nx + vy * ny + vz * nz
    # The way's part in the disc's plane: its direction points to the edge in front, across it to the right-hand edge.
    px, py, pz = vx - down * nx, vy - down * ny, vz - down * nz
    level = max(1e-9, math.sqrt(px * px + py * py + pz * pz))
    fx, fy, fz = px / level, py / level, pz / level
    rx, ry, rz = fy * nz - fz * ny, fz * nx - fx * nz, fx * ny - fy * nx
    lift, drag, moment = _air(math.degrees(math.atan2(-down, level)))
    push = _push_n(speed)
    # Square to the way, in the plane of the way and the disc's axis.
    up, ahead = push * lift / MASS_KG / speed, push * drag / MASS_KG / speed
    # Turning about an axis in the disc's plane: the part of L there over I_x; L's part along the axis drops out.
    pitching = (lx * rx + ly * ry + lz * rz) / CROSS_KG_M2
    rolling = (lx * fx + ly * fy + lz * fz) / CROSS_KG_M2
    nose = push * _DIAMETER_M * (moment + PITCH_DAMPING * pitching)
    side = push * _DIAMETER_M * ROLL_DAMPING * rolling
    return (
        vx,
        vy,
        vz,
        up * (level * nx - down * fx) - ahead * vx,
        up * (level * ny - down * fy) - ahead * vy - G_M_S2,
        up * (level * nz - down * fz) - ahead * vz,
        nose * rx + side * fx,
        nose * ry + side * fy,
        nose * rz + side * fz,
        (ly * nz - lz * ny) / CROSS_KG_M2,
        (lz * nx - lx * nz) / CROSS_KG_M2,
        (lx * ny - ly * nx) / CROSS_KG_M2,
    )


def _moment(t_s: float, y: tuple[float, ...], thrown: tuple[float, ...]) -> Moment:
    px, py, pz, vx, vy, vz, _lx, _ly, _lz, nx, ny, nz = y
    down = vx * nx + vy * ny + vz * nz
    level = math.sqrt(max(0.0, vx * vx + vy * vy + vz * vz - down * down))
    ox, oy, oz = thrown
    cx, cy, cz = oy * nz - oz * ny, oz * nx - ox * nz, ox * ny - oy * nx
    return Moment(
        t_s,
        px,
        py,
        pz,
        math.degrees(math.atan2(-nx, ny)),
        nz,
        math.degrees(math.atan2(-down, level)),
        math.degrees(math.atan2(math.sqrt(cx * cx + cy * cy + cz * cz), ox * nx + oy * ny + oz * nz)),
    )


def fly(throw: Throw, air: bool = True) -> Flight:
    way, nose = math.radians(throw.path_deg), math.radians(throw.path_deg + throw.nose_deg)
    bank = math.radians(throw.bank_deg)
    axis = (-math.sin(nose) * math.cos(bank), math.cos(nose) * math.cos(bank), math.sin(bank))
    # Clockwise seen from above: the angular momentum points down the disc's upright axis.
    spin = -SPIN_KG_M2 * 2 * math.pi * throw.spin_hz
    v = throw.speed_m_s
    y = (0.0, HAND_M, 0.0, v * math.cos(way), v * math.sin(way), 0.0, *(spin * n for n in axis), *axis)
    now = _moment(0.0, y, axis)
    moments, top, tip = [now], now.y_m, 0.0
    for i in range(1, round(LONGEST_S / STEP_S) + 1):
        after = rk4(lambda _t, s: _rates(s, air), 0.0, y, STEP_S)
        landed = after[1] < 0
        share = y[1] / (y[1] - after[1]) if landed else 1.0
        y = tuple(p + share * (q - p) for p, q in zip(y, after, strict=True)) if landed else after
        now = _moment((i - 1 + share) * STEP_S, y, axis)
        top, tip = max(top, now.y_m), max(tip, now.tip_deg)
        if landed or i % KEPT == 0:
            moments.append(now)
        if landed:
            break
    return Flight(tuple(moments), now.x_m, now.z_m, now.t_s, top, tip)


def flights(throw: Throw) -> tuple[Flight, Flight, Flight]:
    """The throw, the same without a spin, and the same without air: a stone's way."""
    still = replace(throw, spin_hz=0.0)
    return fly(throw), fly(still), fly(still, air=False)


@dataclass(frozen=True)
class FrisbeeFigures:
    range_m: float
    #: Where it lands beside the throw's direction, to the right positive.
    side_m: float
    time_s: float
    top_m: float
    greatest_tip_deg: float
    #: The same throw without a spin, and without air.
    still_range_m: float
    still_tip_deg: float
    stone_range_m: float
    #: At the launch: how fast the spinning disc rolls, the right side down positive, degrees a second; without a spin,
    #: how fast its nose is set turning, up positive, degrees a second squared.
    roll_deg_s: float | None
    nose_deg_s2: float
    #: The speed at which the lift carries the disc at the launch's angle, m/s.
    level_m_s: float
    #: How steeply it sinks in a steady straight glide, at the angle at which the push acts at its middle.
    glide_deg: float


def figures(throw: Throw) -> FrisbeeFigures:
    shown, still, stone = flights(throw)
    lift, _drag, moment = _air(throw.nose_deg)
    turning = _push_n(throw.speed_m_s) * _DIAMETER_M * moment
    held = SPIN_KG_M2 * 2 * math.pi * throw.spin_hz
    middle_lift, middle_drag, _naught = _air(MOMENT_DEG[MOMENT.index(0.0)])
    return FrisbeeFigures(
        range_m=shown.range_m,
        side_m=shown.side_m,
        time_s=shown.time_s,
        top_m=shown.top_m,
        greatest_tip_deg=shown.greatest_tip_deg,
        still_range_m=still.range_m,
        still_tip_deg=still.greatest_tip_deg,
        stone_range_m=stone.range_m,
        # ``M = I_z·φ̇·ω`` (Hummel's 2.13): a push that lifts the nose lowers the left side.
        roll_deg_s=math.degrees(-turning / held) if held > 0 else None,
        nose_deg_s2=math.degrees(turning / CROSS_KG_M2),
        level_m_s=math.sqrt(MASS_KG * G_M_S2 / (_push_n(1.0) * lift)),
        glide_deg=math.degrees(math.atan2(middle_drag, middle_lift)),
    )
