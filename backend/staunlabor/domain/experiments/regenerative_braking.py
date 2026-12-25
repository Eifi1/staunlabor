"""Braking fills the battery (the page ``recuperation``): an electric car over a pass, and what the way down gives back.

Up the pass the battery pays for the height and for what holds the car back, the tyres and the air. Down the other side
the height comes back; tyres and air take their part of it again, and what is left turns the motor as a generator. Every
passage between battery and wheels costs a share, there and back.

* **Up**: ``E_up = (m·g·h + F·s)/η``; **down**: ``E_down = η·(m·g·h − F·s)`` with ``F = c_R·m·g·cos α + ½·ρ·c_w·A·v²``. The
  share that comes back is ``η²·(m·g·sin α − F)/(m·g·sin α + F)``: the height itself cancels.
* **The battery takes only so much power.** What the generator would give beyond it goes into the friction brakes.
* **Too flat a slope** does not even keep the car rolling: then the motor pulls downhill too.
* **On the level** (:func:`stop_share`) the energy of motion takes the height's place: ``K = ½·m·v²`` comes back at every
  stop, the resistance on the way between the stops does not.

**The numbers.** The car is that of ``driving_energy``: 1800 kg, a drag area of 0.65 m², a rolling coefficient of 0.010.
``η`` is taken as 0.84 each way, so that there and back make the "round trip regenerative braking efficiency" that
"reaches the 70%" in A. Boretti's analysis of a Nissan Leaf (SAE 2013-01-2872, read in its abstract); the US Department of
Energy's "15% to 20% energy loss" for an electric drive has it in its range. The motor and the battery are one number here.

**Held against** the German automobile club ADAC's three cars on the Kesselberg, driven on a test bench (2024; the
Austrian club ÖAMTC has the table). Its height is not in the reports: 253 m is the pass's over Kochel am See, 60 km/h the
road's limit, both from the German Wikipedia.

Left out: what runs besides (heating, light), a share that changes with speed and load, the last metres before standing
still, that only the driven wheels can recuperate, bends and stops on the pass, wind, and a motor too weak for the climb.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.driving_energy import AIR_KG_M3, GRAVITY, ROLLING

#: What is left on the way from the battery to the wheels, and again on the way back.
PASSAGE = 0.84
#: The drag area, m².
DRAG_M2 = 0.65
#: The car that stops on the level, kg: the page's.
CAR_KG = 1800.0
#: Joules in a kilowatt-hour.
KWH_J = 3.6e6

#: What the page's sliders span.
HEIGHTS_M = (100.0, 2000.0)
GRADES_PCT = (2.0, 15.0)
SPEEDS_KM_H = (20.0, 100.0)
MASSES_KG = (1000.0, 3500.0)
LIMITS_KW = (0.0, 150.0)
#: What the stops on the level span: the speed between them, and the way from one to the next.
CRUISES_KM_H = (20.0, 130.0)
APART_KM = (0.3, 30.0)


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    low, high = bounds
    if not (math.isfinite(value) and low <= value <= high):
        raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Pass:
    """The pass and the car: the same height, slope and speed up and down; the most power the battery takes in."""

    height_m: float = 1000.0
    grade_pct: float = 8.0
    speed_km_h: float = 60.0
    mass_kg: float = CAR_KG
    limit_kw: float = 60.0

    def __post_init__(self) -> None:
        _within("the height in metres", self.height_m, HEIGHTS_M)
        _within("the slope in per cent", self.grade_pct, GRADES_PCT)
        _within("the speed in km/h", self.speed_km_h, SPEEDS_KM_H)
        _within("the mass in kilograms", self.mass_kg, MASSES_KG)
        _within("the most the battery takes in kilowatts", self.limit_kw, LIMITS_KW)


@dataclass(frozen=True)
class PassFigures:
    #: One side of the pass: the road's length and the time for it.
    way_km: float
    minutes: float
    #: What pulls the car down the slope, and what holds it back, N.
    slope_n: float
    tyres_n: float
    air_n: float
    #: What the battery gives going up and gains going down (below naught where the motor pulls downhill too), kWh.
    up_kwh: float
    down_kwh: float
    #: What the whole pass costs.
    net_kwh: float
    #: The gain's share of the climb, and how much height it would pay for; naught where nothing is gained.
    share: float
    again_m: float
    #: Going down: what the wheels give (below naught: take), and what the battery gets (gives).
    wheels_kw: float
    battery_kw: float
    #: Where everything the battery gave has gone, up and down together, kWh.
    back_kwh: float
    tyres_kwh: float
    air_kwh: float
    drive_kwh: float
    friction_kwh: float


def air_n(speed_km_h: float) -> float:
    """The air's force on the car, N."""
    speed = speed_km_h / 3.6
    return 0.5 * AIR_KG_M3 * DRAG_M2 * speed * speed


def figures(trip: Pass) -> PassFigures:
    """Everything the page shows of one pass, up and down."""
    angle = math.atan(trip.grade_pct / 100)
    weight = trip.mass_kg * GRAVITY
    way = trip.height_m / math.sin(angle)
    speed = trip.speed_km_h / 3.6
    seconds = way / speed
    slope = weight * math.sin(angle)
    tyres = ROLLING * weight * math.cos(angle)
    air = air_n(trip.speed_km_h)
    climb = (slope + tyres + air) * way / KWH_J
    up = climb / PASSAGE
    # What is left of the slope's pull for the generator, W; below naught the motor has to add it.
    wheels = (slope - tyres - air) * speed
    given = PASSAGE * wheels if wheels > 0 else wheels / PASSAGE
    battery = min(given, trip.limit_kw * 1000)
    # What the battery does not take never reaches the generator: the friction brakes have it.
    friction = wheels - battery / PASSAGE if battery < given else 0.0
    down = battery * seconds / KWH_J
    back = max(down, 0.0)
    return PassFigures(
        way_km=way / 1000,
        minutes=seconds / 60,
        slope_n=slope,
        tyres_n=tyres,
        air_n=air,
        up_kwh=up,
        down_kwh=down,
        net_kwh=up - down,
        share=back / up,
        again_m=back / up * trip.height_m,
        wheels_kw=wheels / 1000,
        battery_kw=battery / 1000,
        back_kwh=back,
        tyres_kwh=2 * tyres * way / KWH_J,
        air_kwh=2 * air * way / KWH_J,
        drive_kwh=up - climb + (wheels - friction - battery) * seconds / KWH_J,
        friction_kwh=friction * seconds / KWH_J,
    )


def stop_share(speed_km_h: float, apart_km: float) -> float:
    """On the level: what comes back of the energy drawn for one start, the way at an even speed and the stop."""
    _within("the speed between the stops in km/h", speed_km_h, CRUISES_KM_H)
    _within("the way between the stops in km", apart_km, APART_KM)
    speed = speed_km_h / 3.6
    motion = 0.5 * CAR_KG * speed * speed
    held = (ROLLING * CAR_KG * GRAVITY + air_n(speed_km_h)) * apart_km * 1000
    return PASSAGE * PASSAGE * motion / (motion + held)
