"""How small may the gap be (the page ``parking``): a car backs into a gap between two parked cars in one go, on two arcs with
the wheel turned as far as it goes, first towards the kerb and then away from it.

**The least gap** (S. R. Blackburn, "The Geometry of Perfect Parking", Royal Holloway, 30 November 2009). With the wheel at its
stop every point of the car runs on a circle about one centre, which lies on the line through the rear axle (Ackermann). The
kerb-side front wheel runs on the kerb-to-kerb turning circle, radius ``r``; the kerb-side rear wheel on
``ρ = √(r² − ℓ²)``, ``ℓ`` the wheelbase; the kerb-side front corner, ``ℓ + k`` ahead of the rear axle, on
``R = √(ρ² + (ℓ + k)²)``, the widest circle of all. That corner has to pass the rear street-side corner of the car in front,
which stands ``b`` wide in from the kerb. So the gap has to be longer than the car by ``√(R² − (ρ − b)²) − (ℓ + k)``.

**The way in** (derived here). The middle of the rear axle runs on two arcs of radius ``m = ρ − w/2``, turning the car by ``φ``
and back again. They bring it ``2m(1 − cos φ)`` nearer to the kerb and ``2m·sin φ`` back. The way is looked at in
``STEPS`` steps: whether the car, a rectangle, overlaps a parked one, or a wheel reaches the kerb.

**Taken over**: length, width, wheelbase and turning circle of a VW Golf (Volkswagen UK), and the page's
second car, a Smart Fortwo's (auto-data.net). **Chosen here**: that the Golf's 11.1 m is measured kerb to kerb, how its overhangs
share out between front and rear, that both parked cars are as wide, half a metre between the cars at the start, a
kerb 20 cm beyond the parked cars' sides, and that a touch counts from a millimetre on.

**Left out**: the time the wheel takes to turn (it is turned standing), the tyres' slip and width, wheels that stand in from
the car's side, rounded corners, mirrors, traffic, and parking with more than one move: Blackburn notes that with enough of
them any gap longer than the car will do."""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Between the cars' sides at the start; from the parked cars' sides to the kerb, metres.
BESIDE_M = 0.5
KERB_M = 0.2
#: How long the parked cars are, metres (only the drawing and the overlap read it).
PARKED_LONG_M = 4.3
#: The centre of the turn lies at least so far beside the car, metres.
CENTRE_M = 1.0
#: The steps the way is looked at in, and the overlap that counts as a touch, metres.
STEPS = 800
TOUCH_M = 0.001
#: The bounds of a setting.
GAP_M = (3.0, 10.0)
ANGLE_DEG = (20.0, 80.0)
AHEAD_M = (-3.0, 2.0)
CIRCLE_M = (6.5, 13.0)
WHEELBASE_M = (1.8, 3.2)
FRONT_M = (0.4, 1.4)
REAR_M = (0.3, 1.4)
WIDTH_M = (1.4, 2.1)
PARKED_M = (1.4, 2.2)


@dataclass(frozen=True)
class Parking:
    """The gap; the angle the car is turned by before the wheel goes over; how far its rear stands ahead of the front car's
    rear at the start; the kerb-to-kerb turning circle's diameter; the car; how wide the parked cars are."""

    gap_m: float = 6.5
    angle_deg: float = 38.0
    ahead_m: float = 0.0
    circle_m: float = 11.1
    wheelbase_m: float = 2.62
    front_m: float = 0.85
    rear_m: float = 0.812
    width_m: float = 1.789
    parked_m: float = 1.789

    def __post_init__(self) -> None:
        bounds = {
            "gap_m": GAP_M,
            "angle_deg": ANGLE_DEG,
            "ahead_m": AHEAD_M,
            "circle_m": CIRCLE_M,
            "wheelbase_m": WHEELBASE_M,
            "front_m": FRONT_M,
            "rear_m": REAR_M,
            "width_m": WIDTH_M,
            "parked_m": PARKED_M,
        }
        for name, (lo, hi) in bounds.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and lo <= value <= hi):
                raise ValueError(f"{name} is {lo:g} to {hi:g}")
        if self.circle_m < least_circle_m(self.wheelbase_m, self.width_m):
            raise ValueError("so tight a circle has its centre too near the car")


def least_circle_m(wheelbase_m: float, width_m: float) -> float:
    """The tightest turning circle the page allows: its centre ``CENTRE_M`` beside the car."""
    return 2 * math.hypot(wheelbase_m, width_m + CENTRE_M)


@dataclass(frozen=True)
class ParkingFigures:
    #: ρ, R and m: the circles of the kerb-side rear wheel, of the front corner and of the rear axle's middle.
    wheel_m: float
    corner_m: float
    middle_m: float
    long_m: float
    #: What the gap needs beyond the car, and the least gap.
    extra_m: float
    least_m: float
    #: The line that fits: the turn, and where the car starts; in a gap longer than need be it ends in the middle of its play.
    fit_deg: float
    fit_ahead_m: float
    #: How far the front swings out into the road on the first arc.
    swing_m: float
    #: Nose first: how far the kerb-side front wheel would have to go beyond that line.
    nose_m: float


def figures(p: Parking) -> ParkingFigures:
    r = p.circle_m / 2
    wheel = math.sqrt(r**2 - p.wheelbase_m**2)
    reach = p.wheelbase_m + p.front_m
    corner = math.hypot(wheel, reach)
    middle = wheel - p.width_m / 2
    extra = math.sqrt(corner**2 - (wheel - p.parked_m) ** 2) - reach
    long = reach + p.rear_m
    least = long + extra
    fit = math.acos(1 - (p.parked_m + BESIDE_M) / (2 * middle))
    back = 2 * middle * math.sin(fit) - p.gap_m
    nose_angle = math.atan2(reach, wheel)
    return ParkingFigures(
        wheel_m=wheel,
        corner_m=corner,
        middle_m=middle,
        long_m=long,
        extra_m=extra,
        least_m=least,
        fit_deg=math.degrees(fit),
        fit_ahead_m=back + max(0.0, p.gap_m - least) / 2,
        swing_m=corner * math.cos(max(0.0, nose_angle - math.radians(p.angle_deg))) - wheel,
        nose_m=r - wheel,
    )


def pose(p: Parking, share: float) -> tuple[float, float, float]:
    """The middle of the rear axle, from the car behind and from the parked cars' kerb sides, metres, and the car's turn,
    radians, after ``share`` of the way: half of it on either arc."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a share of the way is naught to one")
    m = figures(p).middle_m
    turn = math.radians(p.angle_deg)
    x0 = p.gap_m + p.ahead_m + p.rear_m
    y0 = p.parked_m + BESIDE_M + p.width_m / 2
    if share <= 0.5:
        now = 2 * share * turn
        return x0 - m * math.sin(now), y0 - m * (1 - math.cos(now)), now
    now = 2 * (1 - share) * turn
    x = x0 - 2 * m * math.sin(turn) + m * math.sin(now)
    return x, y0 - 2 * m * (1 - math.cos(turn)) + m * (1 - math.cos(now)), now


def outline(p: Parking, at: tuple[float, float, float]) -> list[tuple[float, float]]:
    """The car's corners: kerb side rear and front, street side front and rear."""
    x, y, turn = at
    s, c = math.sin(turn), math.cos(turn)
    reach, half = p.wheelbase_m + p.front_m, p.width_m / 2
    points = ((-p.rear_m, -half), (reach, -half), (reach, half), (-p.rear_m, half))
    return [(x + u * c - v * s, y + u * s + v * c) for u, v in points]


def _between(car: list[tuple[float, float]], turn: float, x0: float, wide: float) -> float:
    """The widest strip between the car and a parked one from ``x0`` on, along either's sides; below naught they overlap."""
    parked = [(x0, 0.0), (x0 + PARKED_LONG_M, 0.0), (x0 + PARKED_LONG_M, wide), (x0, wide)]
    widest = -math.inf
    for ux, uy in ((1.0, 0.0), (0.0, 1.0), (math.cos(turn), math.sin(turn)), (-math.sin(turn), math.cos(turn))):
        a = [x * ux + y * uy for x, y in car]
        b = [x * ux + y * uy for x, y in parked]
        widest = max(widest, min(a) - max(b), min(b) - max(a))
    return widest


@dataclass(frozen=True)
class Drive:
    #: How it ends: at the car in "front", at the one "behind", at the "kerb", or "through" without a touch.
    ends: str
    #: The share of the way driven when it ends.
    share: float
    #: At the end of the whole way: from the car's side to the kerb, and to the parked cars before and behind it, metres.
    kerb_m: float
    ahead_m: float
    behind_m: float


def drive(p: Parking) -> Drive:
    """The way in, looked at step by step up to the first touch."""
    x, y, _ = pose(p, 1.0)
    reach = p.wheelbase_m + p.front_m
    rooms = (y - p.width_m / 2 + KERB_M, p.gap_m - x - reach, x - p.rear_m)
    for step in range(STEPS + 1):
        at = pose(p, step / STEPS)
        car, turn = outline(p, at), at[2]
        if _between(car, turn, p.gap_m, p.parked_m) < -TOUCH_M:
            return Drive("front", step / STEPS, *rooms)
        if _between(car, turn, -PARKED_LONG_M, p.parked_m) < -TOUCH_M:
            return Drive("behind", step / STEPS, *rooms)
        # The wheels stand at the car's side; the turn lifts the front one, so the rear one is the first at the kerb.
        if at[1] - p.width_m / 2 * math.cos(turn) < -KERB_M - TOUCH_M:
            return Drive("kerb", step / STEPS, *rooms)
    return Drive("through", 1.0, *rooms)
