"""The boat that weighs nothing (the page ``boatlift``): a wheel that carries boats from one canal to another, each in a
trough full of water, one going up while the other comes down.

**The trough** (:func:`trough`). "Any floating object displaces its own weight of fluid" (Wikipedia, "Archimedes'
principle"). While its gates stand open the water in a trough stands as high as in the canal, boat or no boat, so a boat
of ``m`` that comes in pushes ``m`` of water out, and the trough weighs what it weighed: ``M = M_0 + ρ·A·z``. With the
gates shut before the boat is lowered in from a crane nothing can leave: the water rises by ``m/(ρ·A)`` and the trough
weighs ``m`` more.

**The wheel** is the Falkirk Wheel's in numbers (Wikipedia, "Falkirk Wheel"): 24 m of rise; two gondolas of 50 t, which
"always carry a combined weight of 500 tonnes … of water and boats"; 22.5 kW for its motors and 1.5 kWh for a half-turn,
so 240 s ("etwa vier Minuten", German Wikipedia). A trough's water covers "rund 200 m²" (German Wikipedia), so the 250 t
stand 1.25 m deep: the page's own rough figure. The real water must be deeper, since the same article allows boats 1.37 m
of draught, and the English one's gondola, 21.3 m by 6.5 m, has 138 m², on which 250 t stand 1.8 m deep.

**The half-turn** (:func:`figures`, :func:`power_kw`). Turned evenly, a trough's height goes as ``h/2·(1 − cos θ)``. If
the sinking trough is ``Δm`` heavier it gives ``W = Δm·g·h`` over the half-turn, and at each moment
``W·π/(2T)·sin(π·t/T)``; the motors bring what is left of the friction's 1.5 kWh, or brake. **Assumed**: that the 1.5 kWh
are what the motors draw with both troughs alike, that all of it stands for friction, and that it stays the same whatever
the troughs weigh, however wide they are and however high the wheel. The boats are boxes of 80 m², so their draught is a sketch.

**What it leaves out.** Starting and stopping, the gears that keep the troughs level, the pumps that hold the canals'
levels, the gates, wind, sloshing, and how the friction changes with the weight on the bearings.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Fresh water, kg/m³, and standard gravity, m/s².
WATER_KG_M3 = 1000.0
G0 = 9.80665
#: A trough without water, t, and the mean depth of its water, m: 250 t on 200 m².
EMPTY_T = 50.0
DEPTH_M = 1.25
#: What the motors draw, kW, and what a half-turn takes, kWh; so the time of a half-turn, s.
DRIVE_KW = 22.5
HALF_TURN_KWH = 1.5
HALF_TURN_S = HALF_TURN_KWH * 3600 / DRIVE_KW
#: The waterplane of the boats as they are drawn, m².
BOAT_M2 = 80.0
#: The bounds: a boat, t (naught: none), the sinking trough's extra water, cm, a trough's water surface, m², the rise, m.
BOATS_T = (0.0, 60.0)
EXTRAS_CM = (-35.0, 35.0)
AREAS_M2 = (150.0, 450.0)
HEIGHTS_M = (10.0, 75.0)
#: How a boat gets in: through the open gates, or from a crane with the gates shut.
GATES = ("open", "shut")
_J_PER_KWH = 3.6e6


@dataclass(frozen=True)
class Lift:
    #: The boats in the trough that goes up and in the one that comes down, t; naught: no boat.
    rising_t: float = 20.0
    sinking_t: float = 0.0
    gates: str = "open"
    #: How much higher the water stood in the sinking trough when the gates shut, cm.
    extra_cm: float = 0.0
    area_m2: float = 200.0
    height_m: float = 24.0

    def __post_init__(self) -> None:
        for boat in (self.rising_t, self.sinking_t):
            if not BOATS_T[0] <= boat <= BOATS_T[1]:
                raise ValueError("a boat weighs 0 to 60 t")
        if self.gates not in GATES:
            raise ValueError("the gates are open or shut")
        if not EXTRAS_CM[0] <= self.extra_cm <= EXTRAS_CM[1]:
            raise ValueError("the levels differ by at most 35 cm")
        if not AREAS_M2[0] <= self.area_m2 <= AREAS_M2[1]:
            raise ValueError("a trough's water covers 150 to 450 m²")
        if not HEIGHTS_M[0] <= self.height_m <= HEIGHTS_M[1]:
            raise ValueError("the lift rises 10 to 75 m")


@dataclass(frozen=True)
class Trough:
    #: The boat, the water beside it, and all of it with the steel, t.
    boat_t: float
    water_t: float
    load_t: float
    #: How deep the water stands and how deep the boat sits in it, m.
    level_m: float
    draught_m: float


@dataclass(frozen=True)
class LiftFigures:
    rising: Trough
    sinking: Trough
    #: How much heavier the sinking trough is, t; under naught it is the lighter one.
    excess_t: float
    #: What that gives over the half-turn, and what is left for the motors, kWh; under naught they brake.
    given_kwh: float
    motor_kwh: float
    #: The motors' power, on average and halfway, kW.
    mean_kw: float
    middle_kw: float
    #: The rising trough lifted alone, with nothing coming down, and its boat alone, kWh, without any friction.
    lone_kwh: float
    boat_kwh: float
    #: The extra water that would bring as much as the friction takes, cm.
    free_cm: float


def _raise_kwh(mass_t: float, height_m: float) -> float:
    return mass_t * 1000 * G0 * height_m / _J_PER_KWH


def trough(lift: Lift, *, sinking: bool) -> Trough:
    """One of the two troughs as it rides: its boat, its water and what it weighs."""
    boat = lift.sinking_t if sinking else lift.rising_t
    depth = DEPTH_M + (lift.extra_cm / 100 if sinking else 0.0)
    per_m = WATER_KG_M3 * lift.area_m2 / 1000
    water = per_m * depth
    level = depth
    if lift.gates == "open":
        water -= boat
    else:
        level += boat / per_m
    return Trough(boat, water, EMPTY_T + water + boat, level, boat * 1000 / (WATER_KG_M3 * BOAT_M2))


def _given_kwh(lift: Lift) -> float:
    excess = trough(lift, sinking=True).load_t - trough(lift, sinking=False).load_t
    return _raise_kwh(excess, lift.height_m)


def power_kw(lift: Lift, share: float) -> float:
    """The motors' power that share of the half-turn in; under naught they brake."""
    if not 0 <= share <= 1:
        raise ValueError("a share of the half-turn is 0 to 1")
    mean = _given_kwh(lift) * 3600 / HALF_TURN_S
    return DRIVE_KW - mean * math.pi / 2 * math.sin(math.pi * share)


def figures(lift: Lift) -> LiftFigures:
    """What the page shows of this lift."""
    rising, sinking = trough(lift, sinking=False), trough(lift, sinking=True)
    given = _given_kwh(lift)
    motor = HALF_TURN_KWH - given
    centimetre_t = WATER_KG_M3 * lift.area_m2 / 1000 / 100
    return LiftFigures(
        rising=rising,
        sinking=sinking,
        excess_t=sinking.load_t - rising.load_t,
        given_kwh=given,
        motor_kwh=motor,
        mean_kw=motor * 3600 / HALF_TURN_S,
        middle_kw=power_kw(lift, 0.5),
        lone_kwh=_raise_kwh(rising.load_t, lift.height_m),
        boat_kwh=_raise_kwh(rising.boat_t, lift.height_m),
        free_cm=HALF_TURN_KWH / _raise_kwh(centimetre_t, lift.height_m),
    )
