"""The lift lifts itself (the page ``liftweight``): a car, a counterweight and one wheel between them.

**The lift.** Kaczmarczyk and Andrew ("The systems analysis and design of lifts (elevators): the models and assumptions
appraised", 10th Symposium on Lift & Escalator Technologies, 2019, table 1 and equations 1 to 10) reckon one through: 800 kg of
rated load, an empty car of 1000 kg, 25 m of travel, 1 m/s, a wheel with V-grooves of 40°, a counterweight of the car and 45 % of
the rated load: 1360 kg. That is the page's lift.

**The power.** The car hangs on one side of the wheel, the counterweight on the other, so the motor sees only the difference:
``(P + m − W)·g·v`` going up. Two losses stand between that and the mains: a friction that always brakes, taken as the weight of
a tenth of the rated load, and an efficiency of 0.8 of motor and electronics, whichever way the power flows. **Both are fitted,
not measured apart**: Barney ("Energy Models for Lifts", table 1) gives a lift of 1800 kg, 2 m/s, 42 % and a drive that feeds
back, empty: 23 kW down, −9.0 kW up; these two figures give back both readings to their rounding. Another lift has others.

**The grip.** Nothing but friction holds the ropes in the grooves. The heavier side may pull ``e^(f·α)`` times as hard as the
lighter one (Euler and Eytelwein), ``f = μ/sin(γ/2)`` for a hardened V-groove, ``μ = 0.1``, ``α`` = 139.87°: 2.04 times. The
standard's friction is a cautious one (Mellor 2014: "intended to be worst case"), so a real rope would hold longer. While the
lift gathers way or stops, the heavier side pulls with ``g + a``, the lighter with ``g − a``, ``a = 0.1·g``: every ride has that
moment, at one end or the other. The 2.04 is the paper's limit for loading. For an emergency stop, at 1 m/s², it takes a lower
friction and allows 1.91; the page's stop is an ordinary one, though nearly as hard, and is held to 2.04.

**What it leaves out.** The energy that goes into getting under way and comes back on stopping, so a ride is 25 s at full speed;
the ropes' own weight (57 kg here, which moves from side to side); doors, light and the electronics at rest, which in a lift that
stands a lot can take more than the rides; a car loaded beyond its rated load, which the standard tests with 125 %.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.80665
#: The paper's lift: Q and P, kg; the travel, m; the speed, m/s.
RATED_KG = 800.0
CAR_KG = 1000.0
TRAVEL_M = 25.0
SPEED_M_S = 1.0
#: The friction as a share of the rated load's weight, and the efficiency: fitted to a measured lift, see above.
FRICTION = 0.1
EFFICIENCY = 0.8
#: The gathering of way, as a share of g.
START_G = 0.1
#: The groove: its friction, its angle, and how far round the wheel the rope lies (wheel and pulley 560 mm, 1150 mm apart
#: between the ropes, 700 mm one above the other).
MU = 0.1
GROOVE_RAD = math.radians(40)
WRAP_RAD = math.pi - math.atan((1150 - 560) / 700)
GRIP = math.exp(MU / math.sin(GROOVE_RAD / 2) * WRAP_RAD)
#: How much more unequal the pulls are while the lift gathers way.
START = (1 + START_G) / (1 - START_G)

#: The sliders' ends, kg.
LOAD_KG = (0.0, RATED_KG)
WEIGHT_KG = (0.0, 1800.0)


@dataclass(frozen=True)
class Ride:
    """One ride: the people in the car, kg, the counterweight, kg, and which way."""

    load_kg: float = 0.0
    weight_kg: float = 1360.0
    way: str = "up"

    def __post_init__(self) -> None:
        if self.way not in ("up", "down"):
            raise ValueError("the ride goes up or down")
        for value, (low, high), message in (
            (self.load_kg, LOAD_KG, "the load is 0 to 800 kg"),
            (self.weight_kg, WEIGHT_KG, "the counterweight is 0 to 1800 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def motor_w(pull_kg: float) -> float:
    """What the motor takes while ``pull_kg`` more go up than down; below naught it gives back."""
    shaft = (pull_kg + FRICTION * RATED_KG) * G * SPEED_M_S
    return shaft / EFFICIENCY if shaft > 0 else shaft * EFFICIENCY


def worst_w(weight_kg: float) -> float:
    """The most any ride takes with this counterweight: the full car up or the empty one down."""
    return max(motor_w(CAR_KG + RATED_KG - weight_kg), motor_w(weight_kg - CAR_KG))


@dataclass(frozen=True)
class RideFigures:
    #: How much heavier the car with its people is than the counterweight; below naught, how much lighter.
    pull_kg: float
    #: What the motor takes from the mains, below naught what it gives; none where the rope slips.
    power_w: float | None
    #: The same over the whole ride, and over this ride and the way back with the same load.
    ride_wh: float | None
    round_wh: float | None
    #: The same ride with the car on a drum, without a counterweight.
    drum_w: float
    #: The most any ride takes with this counterweight.
    worst_w: float
    #: How many times harder the heavier side pulls while gathering way; none without a counterweight.
    ratio: float | None
    #: Whether the rope holds.
    holds: bool
    #: The lightest and the heaviest counterweight with which it holds this car and its people.
    lightest_kg: float
    heaviest_kg: float


def figures(ride: Ride) -> RideFigures:
    """The page's numbers for one ride."""
    car = CAR_KG + ride.load_kg
    pull = car - ride.weight_kg
    up = ride.way == "up"
    power = motor_w(pull if up else -pull)
    back = motor_w(-pull if up else pull)
    ratio = None if ride.weight_kg == 0 else max(car, ride.weight_kg) / min(car, ride.weight_kg) * START
    holds = ratio is not None and ratio <= GRIP
    hours = TRAVEL_M / SPEED_M_S / 3600
    return RideFigures(
        pull_kg=pull,
        power_w=power if holds else None,
        ride_wh=power * hours if holds else None,
        round_wh=(power + back) * hours if holds else None,
        drum_w=motor_w(car if up else -car),
        worst_w=worst_w(ride.weight_kg),
        ratio=ratio,
        holds=holds,
        lightest_kg=car * START / GRIP,
        heaviest_kg=car * GRIP / START,
    )
