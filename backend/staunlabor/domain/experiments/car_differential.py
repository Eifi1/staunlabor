"""The differential: how one shaft turns two wheels at different speeds, and
why a single wheel on ice then holds up the whole car.

The exhibit is a car's driven rear axle: the engine turns a cage, in the cage
two small bevel gears sit loose on a pin, and they mesh with a bevel gear on
each wheel's half shaft (Wikipedia's "Differential (mechanical device)": "the
rotational speed of one shaft is the average of the speeds of the others").

**The bend** (:func:`bend`). The front wheels are steered so that every wheel
rolls on a circle round one centre on the rear axle's line (Ackermann): with
the mean angle ``δ`` and the wheelbase ``L`` the rear axle's middle runs on the
curvature ``κ = tan δ / L``, positive to the right, and the front wheels stand
at ``tan δ_i = L/(R − w/2)`` and ``tan δ_o = L/(R + w/2)`` (R. Eisele, "Ackermann
Steering", raw.org). The rear wheels, ``w`` apart, run ``1 ± κ·w/2`` times as
far as the axle's middle; over an angle ``φ`` of the bend the outer one runs
``φ·w`` further, whatever the radius: ``2π·w`` in a full circle (derived). The
outermost wheel's circle is ``2·(√((R + w/2)² + L²) + b/2)`` across, ``b`` the
tyre's width: Wikipedia's "Turning radius", ``L/sin(angle) + b/2``, at the outer
front wheel.

**The gears.** ``ω_L + ω_R = 2·ω_cage``; the small gears turn on their pin at
``(ω_L − ω_R)/2·z_side/z_small``, and stand still on it straight ahead. A small
gear on its loose pin is a balance with equal arms: both side gears get the
same torque ("An open differential always provides the same torque to each
wheel", Wikipedia's "Locking differential").

**One wheel on ice** (:func:`start`). The car is to climb a slope at a steady
pace, which takes ``m·g·sin θ``. The rear axle carries half the weight (assumed),
so a wheel can push with ``μ·N``, ``N = m·g·cos θ/4``. Open, both wheels push
alike, so with twice the weaker wheel's grip at most; locked, "each wheel can
apply as much rotational force as the traction under it will allow", the sum of
the two. The steepest slopes, ``min(μ)/2`` and ``(μ_L + μ_R)/4``, hold for any
mass. Where the push does not suffice the car stands, held by its front brakes:
open, the weaker wheel turns twice as fast as the cage and the other not at all;
locked, both spin.

**The exhibit's car** (:class:`Drive`): 1.5 m between the wheels' middles, 2.7 m
between the axles, tyres 0.3 m in rolling radius and 0.2 m wide, 1400 kg, teeth
16 to 10: all assumed, a small car's. The grips: 0.9 on dry asphalt (The
Engineering ToolBox, "Dry Asphalt 0.9"), 0.10 on ice (Macnabb et al., "Tire/Ice
Friction Values", SAE 960959, 1996: "representative", though "large percentage variations
exist").

**What it leaves out.** The tyres' slip under load and at speed (Ackermann's
angles hold at a walk); rolling resistance; the load's shift to the rear on a
slope; that a spinning wheel grips less than one about to slip; friction in the
gears, which passes a little more to the slower wheel; the engine, taken strong
enough; the reduction from the drive shaft to the cage; limited-slip
differentials and the brakes of a traction control. How a locked axle shares a
push both wheels could carry is not determined by the wheels' grips; it is
taken as even until the weaker one has reached its own.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: The page's car: between the axles, the tyre's rolling radius and width, the
#: mass and the share of the weight on the driven rear axle (all assumed).
WHEELBASE_M = 2.7
TYRE_RADIUS_M = 0.3
TYRE_WIDTH_M = 0.2
MASS_KG = 1400.0
DRIVEN_SHARE = 0.5
#: Grip on dry asphalt (The Engineering ToolBox).
MU_DRY = 0.9
#: The teeth of a wheel's bevel gear and of a small one (assumed).
SIDE_TEETH = 16
SMALL_TEETH = 10
#: The car's pace, a walk.
PACE_M_S = 1.0
MOST_STEER_DEG = 32.0
MOST_SLOPE = 0.6

AXLES = ("open", "locked")
ICES = ("none", "left", "right", "both")


@dataclass(frozen=True)
class Drive:
    #: δ: the front wheels' mean angle, positive to the right.
    steer_deg: float = 20.0
    #: w: between the wheels' middles.
    track_m: float = 1.5
    #: Whether the differential works or is locked.
    axle: str = "open"
    #: Which rear wheels stand on ice, and the grip there.
    ice: str = "left"
    mu_ice: float = 0.1
    #: tan θ: what the car is to climb.
    slope: float = 0.1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.steer_deg) and abs(self.steer_deg) <= MOST_STEER_DEG):
            raise ValueError(f"the wheels steer up to {MOST_STEER_DEG:g} degrees to either side")
        if not (math.isfinite(self.track_m) and 1 <= self.track_m <= 2):
            raise ValueError("the wheels are 1 to 2 m apart")
        if self.axle not in AXLES:
            raise ValueError("the axle is open or locked")
        if self.ice not in ICES:
            raise ValueError("the ice is under none, left, right or both")
        if not (math.isfinite(self.mu_ice) and 0.01 <= self.mu_ice <= MU_DRY):
            raise ValueError(f"the grip on ice is 0.01 to {MU_DRY:g}")
        if not (math.isfinite(self.slope) and 0 <= self.slope <= MOST_SLOPE):
            raise ValueError(f"the slope is naught to {100 * MOST_SLOPE:g} per cent")


def small_gear_rad_s(left: float, right: float) -> float:
    """``(ω_L − ω_R)/2·z_side/z_small``: how fast the small gears turn on their pin."""
    return (left - right) / 2 * SIDE_TEETH / SMALL_TEETH


@dataclass(frozen=True)
class Bend:
    #: κ, positive to the right, and R; None straight ahead.
    curvature: float
    radius_m: float | None
    #: How far each rear wheel's track runs for a metre of the axle's middle.
    left_way: float
    right_way: float
    #: The front wheels' own angles.
    front_left_deg: float
    front_right_deg: float
    #: Across the outermost wheel's circle; None straight ahead.
    circle_m: float | None
    #: How much further the outer wheel runs in a quarter bend and a full circle.
    quarter_m: float
    full_m: float
    #: How far each tyre scrubs for a metre of the axle's middle.
    scrub: float
    #: The turning speeds of the cage, the wheels and the small gears on their pin.
    cage_rad_s: float
    left_rad_s: float
    right_rad_s: float
    small_rad_s: float


def bend(d: Drive) -> Bend:
    """The car at a walk round the bend it is steered into."""
    kappa = math.tan(math.radians(d.steer_deg)) / WHEELBASE_M
    half = kappa * d.track_m / 2
    left, right = 1 + half, 1 - half
    cage = PACE_M_S / TYRE_RADIUS_M
    locked = d.axle == "locked"
    omega_l, omega_r = (cage, cage) if locked else (cage * left, cage * right)
    radius = None if kappa == 0 else 1 / abs(kappa)
    circle = None
    if radius is not None:
        circle = 2 * (math.hypot(radius + d.track_m / 2, WHEELBASE_M) + TYRE_WIDTH_M / 2)
    return Bend(
        curvature=kappa,
        radius_m=radius,
        left_way=left,
        right_way=right,
        front_left_deg=math.degrees(math.atan(WHEELBASE_M * kappa / left)),
        front_right_deg=math.degrees(math.atan(WHEELBASE_M * kappa / right)),
        circle_m=circle,
        quarter_m=math.pi / 2 * d.track_m,
        full_m=2 * math.pi * d.track_m,
        scrub=abs(half) if locked else 0.0,
        cage_rad_s=cage,
        left_rad_s=omega_l,
        right_rad_s=omega_r,
        small_rad_s=small_gear_rad_s(omega_l, omega_r),
    )


@dataclass(frozen=True)
class Start:
    #: The rear wheels' grips and the load on each.
    mu_left: float
    mu_right: float
    load_n: float
    #: What the slope asks, and the most the axle can push.
    need_n: float
    most_n: float
    #: What each wheel pushes with, and its half shaft's torque.
    left_n: float
    right_n: float
    left_nm: float
    right_nm: float
    #: Whether the car climbs, and the steepest slope it could, open and locked.
    climbs: bool
    steepest_open: float
    steepest_locked: float
    #: The turning speeds of the cage, the wheels and the small gears on their pin.
    cage_rad_s: float
    left_rad_s: float
    right_rad_s: float
    small_rad_s: float


def _pushes(need: float, grip_l: float, grip_r: float, locked: bool, climbs: bool) -> tuple[float, float]:
    """What the left and the right wheel push with."""
    weaker = min(grip_l, grip_r)
    if not locked:
        each = need / 2 if climbs else weaker
        return each, each
    if not climbs:
        return grip_l, grip_r
    less = min(need / 2, weaker)
    return (less, need - less) if grip_l <= grip_r else (need - less, less)


def _turns(cage: float, mu_l: float, mu_r: float, standing: bool) -> tuple[float, float]:
    """The wheels' speeds: alike, unless an open differential stands on two grips."""
    if not standing or mu_l == mu_r:
        return cage, cage
    return (2 * cage, 0.0) if mu_l < mu_r else (0.0, 2 * cage)


def start(d: Drive) -> Start:
    """The car straight up its slope, full throttle: whether the rear axle gets it going."""
    mu_l = d.mu_ice if d.ice in ("left", "both") else MU_DRY
    mu_r = d.mu_ice if d.ice in ("right", "both") else MU_DRY
    theta = math.atan(d.slope)
    load = MASS_KG * G0 * math.cos(theta) * DRIVEN_SHARE / 2
    need = MASS_KG * G0 * math.sin(theta)
    grip_l, grip_r = mu_l * load, mu_r * load
    steepest_open = DRIVEN_SHARE * min(mu_l, mu_r)
    steepest_locked = DRIVEN_SHARE * (mu_l + mu_r) / 2
    locked = d.axle == "locked"
    # By the slopes, not the forces: at the very limit the forces differ in their last bits.
    climbs = d.slope <= (steepest_locked if locked else steepest_open)
    left, right = _pushes(need, grip_l, grip_r, locked, climbs)
    cage = PACE_M_S / TYRE_RADIUS_M
    omega_l, omega_r = _turns(cage, mu_l, mu_r, standing=not climbs and not locked)
    return Start(
        mu_left=mu_l,
        mu_right=mu_r,
        load_n=load,
        need_n=need,
        most_n=grip_l + grip_r if locked else 2 * min(grip_l, grip_r),
        left_n=left,
        right_n=right,
        left_nm=left * TYRE_RADIUS_M,
        right_nm=right * TYRE_RADIUS_M,
        climbs=climbs,
        steepest_open=steepest_open,
        steepest_locked=steepest_locked,
        cage_rad_s=cage,
        left_rad_s=omega_l,
        right_rad_s=omega_r,
        small_rad_s=small_gear_rad_s(omega_l, omega_r),
    )
