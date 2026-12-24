"""A golf ball with dents against a smooth one (the page ``golfball``): the same
stroke, two skins, and the smooth ball lands not half as far.

**Why a skin matters.** Behind a ball the air comes off its skin and leaves a
wake that holds it back. Whether the air comes off early or late depends on the
thin layer next to the skin: a calm (laminar) layer lets go near the ball's
widest place, a turbulent one holds on further round the back, so the wake is
narrower and the drag smaller. A smooth ball's layer turns turbulent of itself
only at a high Reynolds number ``Re = v·d/ν``, some 3.7·10⁵ (Achenbach's
experiments, as P. B. Sudarsana, J. Singh and A. Sareen quote them,
arXiv:2607.03878); dimples bring that down to some 5·10⁴ (P. W. Bearman and
J. K. Harvey, *Aeronaut. Q.* 27, 1976, as arXiv:1806.00378 quotes them). A
drive flies between the two, from launch to landing (:func:`critical_speed_m_s`),
and so does every flight within the bounds.

**The coefficients** (:func:`drag_coefficient`, :func:`lift_coefficient`).
The smooth ball below its crisis has ``C_D`` = 0.5. The dimpled ball's are the
wind-tunnel fit of A. J. Smits and D. R. Smith ("A new aerodynamic model of a
golf ball in flight", 1994), read as US patent 10,118,696 gives it, not in the
original, with the spin factor ``S = r·ω/v``::

    C_D = 0.24 + 0.18·S + 0.06·sin(π·(Re − 90 000)/200 000),   C_L = 0.54·S^0.4
    dω/dt = −0.00002·S·4v²/d² = −0.00002·ω·v/r

They propose it for 70 000 < Re < 210 000 and 0.08 < S < 0.2. Outside those
Reynolds numbers the sine is held at its value at the nearer end; the spin
factor is let run on, and late in a flight it does pass 0.2.

**The smooth ball's lift** is the open question. J. M. Davies (*J. Appl. Phys.*
20, 1949) dropped spinning balls through a wind tunnel and found a smooth one's
lift *negative* below 5000 turns a minute. So the page gives it none; as a
comparison it can be given the dimpled ball's, which leaves the drag as the
only difference. Its spin decays as the dimpled ball's.

**The flight** (:func:`fly`) is flat: gravity, the drag against the velocity,
the lift square to it (backspin, so upwards), stepped by classical Runge–Kutta
every :data:`STEP_S`, the landing placed within its step by halving it.

**What it leaves out:** wind, the ball's roll after landing, hooks and slices;
a smooth ball's negative lift; the crisis of the smooth ball itself, whose
drag falls over a span of speeds and not at one (no flight here gets there);
that a real driver's face would spin a smooth ball differently. Davies measured
0.08 lb of drag on his smooth balls where ``C_D`` = 0.5 gives nearly 0.1 lb.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The ball: the rules' heaviest and smallest, 45.93 g and 42.67 mm.
BALL_KG = 0.04593
BALL_M = 0.04267
#: Air at 15 °C at sea level: density, kg/m³, and kinematic viscosity, m²/s.
AIR_KG_M3 = 1.225
AIR_M2_S = 1.46e-5

#: The Reynolds numbers at which the drag falls: a smooth ball's, a dimpled one's.
SMOOTH_CRITICAL = 370_000.0
DIMPLED_CRITICAL = 50_000.0
#: The latter for another pattern of dimples (Choi's ball, as arXiv:1806.00378 quotes it).
OTHER_DIMPLES_CRITICAL = 80_000.0
#: How many dimples a golf ball has (Scientific American, 2005).
DENTS = (300, 500)
#: Below this many turns a minute Davies found a smooth ball pushed down (1949).
DAVIES_DOWN_RPM = 5000.0
#: A ball's drag coefficient before its crisis, and a smooth ball's just after (for the chart alone).
BEFORE = 0.5
SMOOTH_AFTER = 0.2

#: Smits and Smith's constants, and the Reynolds numbers they propose them for.
DRAG_BASE = 0.24
DRAG_SPIN = 0.18
DRAG_WAVE = 0.06
WAVE_FROM = 90_000.0
WAVE_LONG = 200_000.0
LIFT = 0.54
LIFT_POWER = 0.4
SPIN_DECAY = 0.00002
FIT_FROM = 70_000.0
FIT_TO = 210_000.0

#: Where the air leaves the skin, in degrees from the ball's front (a simulation of balls that do not
#: spin, Re 1.1 to 2.0·10⁵; LES of Li, Tsubokura and Tsunoda, 2015: smooth "around 87°", dimpled "from 105° to 110°"): what the sketch is drawn with.
SMOOTH_LEAVES_DEG = 87.0
DIMPLED_LEAVES_DEG = 107.5

#: The bounds of a stroke.
SPEED_M_S = (40.0, 80.0)
LAUNCH_DEG = (5.0, 20.0)
SPIN_RPM = (0.0, 4000.0)

#: The step, s: a tenth of it moves the start's landings by less than a hundredth of a millimetre.
STEP_S = 0.01
#: Halvings of the last step that place the landing.
CUT_HALVINGS = 40
#: The longest flight, s: none within the bounds lasts 12.
LONGEST_S = 20.0

Skin = Literal["smooth", "dimpled"]
SmoothLift = Literal["none", "same"]


@dataclass(frozen=True)
class Shot:
    """One stroke: how the ball leaves the club. The start is the mean drive on the men's
    US tour, 167 mph, 10.9° and 2686 turns a minute (TrackMan)."""

    speed_m_s: float = 74.66
    launch_deg: float = 10.9
    spin_rpm: float = 2686.0
    #: The smooth ball's lift: none, or the dimpled ball's.
    smooth_lift: SmoothLift = "none"

    def __post_init__(self) -> None:
        if not SPEED_M_S[0] <= self.speed_m_s <= SPEED_M_S[1]:
            raise ValueError("the ball leaves the club at 40 to 80 m/s")
        if not LAUNCH_DEG[0] <= self.launch_deg <= LAUNCH_DEG[1]:
            raise ValueError("the ball leaves the club at 5 to 20 degrees")
        if not SPIN_RPM[0] <= self.spin_rpm <= SPIN_RPM[1]:
            raise ValueError("the ball spins at 0 to 4000 turns a minute")
        if self.smooth_lift not in ("none", "same"):
            raise ValueError("the smooth ball has no lift or the dimpled ball's")


def reynolds(speed_m_s: float) -> float:
    """``Re = v·d/ν``."""
    return speed_m_s * BALL_M / AIR_M2_S


def critical_speed_m_s(skin: Skin) -> float:
    """How fast a golf ball must fly for its drag to fall: ``v = Re·ν/d``."""
    return (SMOOTH_CRITICAL if skin == "smooth" else DIMPLED_CRITICAL) * AIR_M2_S / BALL_M


def spin_factor(speed_m_s: float, spin_rad_s: float) -> float:
    """``S = r·ω/v``: the skin's speed from the spin over the flight's."""
    return BALL_M / 2 * spin_rad_s / speed_m_s


def drag_coefficient(skin: Skin, speed_m_s: float, spin_rad_s: float) -> float:
    if speed_m_s < critical_speed_m_s(skin):
        return BEFORE
    if skin == "smooth":
        return SMOOTH_AFTER
    held = min(max(reynolds(speed_m_s), FIT_FROM), FIT_TO)
    wave = DRAG_WAVE * math.sin(math.pi * (held - WAVE_FROM) / WAVE_LONG)
    return DRAG_BASE + DRAG_SPIN * spin_factor(speed_m_s, spin_rad_s) + wave


def lift_coefficient(skin: Skin, speed_m_s: float, spin_rad_s: float, smooth_lift: SmoothLift = "none") -> float:
    if skin == "smooth" and smooth_lift == "none":
        return 0.0
    return LIFT * spin_factor(speed_m_s, spin_rad_s) ** LIFT_POWER


def _push(speed_m_s: float) -> float:
    """``½·ρ·A·v²``, N: what a coefficient is multiplied by."""
    return AIR_KG_M3 * math.pi * BALL_M**2 / 8 * speed_m_s**2


def drag_n(skin: Skin, speed_m_s: float, spin_rad_s: float) -> float:
    return drag_coefficient(skin, speed_m_s, spin_rad_s) * _push(speed_m_s)


def lift_n(skin: Skin, speed_m_s: float, spin_rad_s: float, smooth_lift: SmoothLift = "none") -> float:
    return lift_coefficient(skin, speed_m_s, spin_rad_s, smooth_lift) * _push(speed_m_s)


def spin_loss_rad_s2(speed_m_s: float, spin_rad_s: float) -> float:
    """``0.00002·ω·v/r``: how fast the air brakes the spin."""
    return SPIN_DECAY * spin_rad_s * speed_m_s / (BALL_M / 2)


@dataclass(frozen=True)
class Moment:
    t_s: float
    x_m: float
    z_m: float
    speed_m_s: float
    spin_rad_s: float


@dataclass(frozen=True)
class Flight:
    """One ball from the club to the ground: a moment every step, the last the landing."""

    moments: tuple[Moment, ...]
    carry_m: float
    top_m: float
    #: How steeply it comes down, degrees below the level.
    land_deg: float
    slowest_m_s: float


def _rates(shot: Shot, skin: Skin, y: tuple[float, ...]) -> tuple[float, ...]:
    """The state ``(x, z, vx, vz, ω)``'s rates."""
    _x, _z, vx, vz, spin = y
    v = math.hypot(vx, vz)
    drag = drag_n(skin, v, spin) / (BALL_KG * v)
    lift = lift_n(skin, v, spin, shot.smooth_lift) / (BALL_KG * v)
    return (vx, vz, -drag * vx - lift * vz, -drag * vz + lift * vx - G, -spin_loss_rad_s2(v, spin))


def fly(shot: Shot, skin: Skin) -> Flight:
    def step(y: tuple[float, ...], h: float) -> tuple[float, ...]:
        return rk4(lambda _t, s: _rates(shot, skin, s), 0.0, y, h)

    a = math.radians(shot.launch_deg)
    y = (0.0, 0.0, shot.speed_m_s * math.cos(a), shot.speed_m_s * math.sin(a), shot.spin_rpm * math.pi / 30)
    moments = [Moment(0.0, 0.0, 0.0, shot.speed_m_s, y[4])]
    for i in range(round(LONGEST_S / STEP_S)):
        h, after = STEP_S, step(y, STEP_S)
        down = after[1] < 0
        if down:
            low, h = 0.0, STEP_S
            for _ in range(CUT_HALVINGS):
                mid = (low + h) / 2
                if step(y, mid)[1] < 0:
                    h = mid
                else:
                    low = mid
            x, _, *going = step(y, h)
            # On the ground, not a rounding's width under it.
            after = (x, 0.0, *going)
        y = after
        moments.append(Moment(i * STEP_S + h, y[0], y[1], math.hypot(y[2], y[3]), y[4]))
        if down:
            break
    return Flight(
        moments=tuple(moments),
        carry_m=y[0],
        top_m=max(m.z_m for m in moments),
        land_deg=math.degrees(math.atan2(-y[3], y[2])),
        slowest_m_s=min(m.speed_m_s for m in moments),
    )


@dataclass(frozen=True)
class GolfballFigures:
    reynolds: float
    spin_factor: float
    #: At the launch: the coefficients, and the forces in the ball's own weights.
    smooth_drag: float
    dimpled_drag: float
    smooth_drag_weights: float
    dimpled_drag_weights: float
    dimpled_lift: float
    dimpled_lift_weights: float
    smooth_carry_m: float
    dimpled_carry_m: float
    #: The smooth ball's carry over the dimpled one's.
    share: float


def figures(shot: Shot) -> GolfballFigures:
    v, spin, weight = shot.speed_m_s, shot.spin_rpm * math.pi / 30, BALL_KG * G
    smooth, dimpled = fly(shot, "smooth").carry_m, fly(shot, "dimpled").carry_m
    return GolfballFigures(
        reynolds=reynolds(v),
        spin_factor=spin_factor(v, spin),
        smooth_drag=drag_coefficient("smooth", v, spin),
        dimpled_drag=drag_coefficient("dimpled", v, spin),
        smooth_drag_weights=drag_n("smooth", v, spin) / weight,
        dimpled_drag_weights=drag_n("dimpled", v, spin) / weight,
        dimpled_lift=lift_coefficient("dimpled", v, spin),
        dimpled_lift_weights=lift_n("dimpled", v, spin) / weight,
        smooth_carry_m=smooth,
        dimpled_carry_m=dimpled,
        share=smooth / dimpled,
    )
