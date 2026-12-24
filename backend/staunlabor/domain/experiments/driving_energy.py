"""What a car's own headwind costs (the page ``cruising``): a hundred kilometres at a steady speed.

A car keeps its speed on a level road. Two things hold it back, and the page asks which of them
costs how much.

* **The tyres** knead: ``F_R = c_R·m·g``, the same at any speed (German Wikipedia, "Fahrwiderstand":
  the coefficient is "näherungsweise geschwindigkeitsunabhängig").
* **The air** has to be pushed aside: ``F_L = ½·ρ·c_w·A·(v + w)²`` with the wind ``w`` from ahead
  (Wikipedia, "Drag (physics)", §Power, has the car in a headwind). A wind from behind that is
  faster than the car pushes it.

Force times way is work: over 100 km a force of 36 N costs one kilowatt-hour. The motor and its
electronics take their share, ``η`` is what is left of the battery's current at the wheels, and what
runs besides (heating, light, computers) draws an even power, so it costs by the time: the slower,
the more. From these two come the speed at which air and tyres cost alike (:func:`equal_km_h`) and
the one with the least current for the way (:func:`best_km_h`), which exists only because of what
runs besides.

**The car** is made up, near the middle of what is on the road: 1800 kg with its driver, a drag area
``c_w·A`` of 0.65 m², a rolling coefficient of 0.010 (Wikipedia: ordinary car tyres on concrete 0.010
to 0.015), 0.5 kW besides. The drive's share is assumed at 0.825, the middle of the "15% to 20%
energy loss" the US Department of Energy gives for an electric drive system.

**Held against measured cars**: the forces makers report to the US Environmental Protection Agency
from coasting tests (Test Car List, model year 2025). They have a part that grows evenly with the
speed, which is left out here: Moskalik (SAE 2020-01-1064) finds the part of the 2019 fleet's forces
that is not the air's (the tyres, and some drag of the brakes) 30 % higher at 105 than at 24 km/h.

Left out: speeding up, braking and what a car gets back of it, hills, bends, rain, a side wind, the
drive's share changing with speed and load, losses in charging, and a petrol engine, whose losses
depend too much on its load for one share.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Dry air at 20 °C, kg/m³ (Wikipedia, "Density of air").
AIR_KG_M3 = 1.2041
GRAVITY = 9.81
#: The tyres' force, of the car's weight.
ROLLING = 0.010
#: What reaches the wheels of the current drawn for driving.
DRIVE = 0.825
#: Newtons that cost a kilowatt-hour over 100 km: 3.6 million joules over 100 000 metres.
N_PER_KWH = 36.0
#: The bounds: the speed, the wind from ahead (behind: negative), km/h; drag area, m²; mass, kg; besides, kW.
SPEED_KM_H = (10.0, 200.0)
WIND_KM_H = (-30.0, 60.0)
DRAG_M2 = (0.3, 1.5)
MASS_KG = (500.0, 4000.0)
AUX_KW = (0.0, 8.0)
#: Halvings of the search for the thriftiest speed.
HALVINGS = 50
#: Measured at 5 °C on a level road: where a Renault ZOE drew least, in its thrifty and its normal
#: mode, km/h and kWh/100 km (Mamala et al., Combustion Engines 195(4), 2023, §4).
ZOE_ECO = (37.0, 12.2)
ZOE_NORMAL = (50.0, 14.5)
#: Where the force that grows with the square overtakes the rest for the middle one of the passenger
#: cars in the EPA's Test Car List of 2025 (the median of 563 different settings, worked out here).
EPA_EQUAL_KM_H = 80.0


@dataclass(frozen=True)
class Car:
    """A car on its way: its speed, the wind from ahead, drag area, mass with the driver, the power besides."""

    speed_km_h: float = 50.0
    wind_km_h: float = 0.0
    drag_m2: float = 0.65
    mass_kg: float = 1800.0
    aux_kw: float = 0.5

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the speed in km/h", self.speed_km_h, SPEED_KM_H),
            ("the wind in km/h", self.wind_km_h, WIND_KM_H),
            ("the drag area in square metres", self.drag_m2, DRAG_M2),
            ("the mass in kilograms", self.mass_kg, MASS_KG),
            ("the power besides in kilowatts", self.aux_kw, AUX_KW),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class CruisingFigures:
    #: The air's speed against the car, km/h, below naught if it comes from behind.
    air_km_h: float
    #: The two forces, N, and the air's share of the two (below naught where the wind pushes).
    tyres_n: float
    air_n: float
    air_share: float
    #: The power at the wheels, and the air's part of it, kW.
    wheels_kw: float
    air_kw: float
    #: Over 100 km, kWh: for the tyres, the air, lost in the drive, besides, together.
    tyres_kwh: float
    air_kwh: float
    drive_kwh: float
    aux_kwh: float
    total_kwh: float
    #: What the wind adds to that, kWh, and how long 100 km take, minutes.
    wind_kwh: float
    minutes: float
    #: The speeds at which air and tyres cost alike and at which 100 km cost least; none within the bounds.
    equal_km_h: float | None
    best_km_h: float | None


def tyres_n(car: Car) -> float:
    """The tyres' force, N."""
    return ROLLING * car.mass_kg * GRAVITY


def air_n(car: Car) -> float:
    """The air's force against the car, N; below naught, it pushes."""
    against = (car.speed_km_h + car.wind_km_h) / 3.6
    return 0.5 * AIR_KG_M3 * car.drag_m2 * against * abs(against)


def total_kwh(car: Car) -> float:
    """The current for 100 km, kWh."""
    return (tyres_n(car) + air_n(car)) / N_PER_KWH / DRIVE + car.aux_kw * 100 / car.speed_km_h


def equal_km_h(car: Car) -> float | None:
    """The speed at which the air costs as much as the tyres."""
    speed = 3.6 * math.sqrt(2 * tyres_n(car) / (AIR_KG_M3 * car.drag_m2)) - car.wind_km_h
    return speed if SPEED_KM_H[0] <= speed <= SPEED_KM_H[1] else None


def _steeper(car: Car) -> float:
    """How the current for the way changes with the speed, up to a factor: the air's part against the time's."""
    speed, against = car.speed_km_h / 3.6, abs(car.speed_km_h + car.wind_km_h) / 3.6
    return AIR_KG_M3 * car.drag_m2 * against * speed**2 - DRIVE * 1000 * car.aux_kw


def best_km_h(car: Car) -> float | None:
    """The speed with the least current for the way: the best whole km/h, then halved in on. None where
    the slowest is the best."""
    low, high = round(SPEED_KM_H[0]), round(SPEED_KM_H[1])
    best = min(range(low, high + 1), key=lambda v: total_kwh(replace(car, speed_km_h=v)))
    if best in (low, high):
        return None
    a, b = best - 1.0, best + 1.0
    for _ in range(HALVINGS):
        middle = (a + b) / 2
        if _steeper(replace(car, speed_km_h=middle)) < 0:
            a = middle
        else:
            b = middle
    return (a + b) / 2


def figures(car: Car) -> CruisingFigures:
    """The page's figures for one car on its way."""
    tyres, air = tyres_n(car), air_n(car)
    wheels = tyres + air
    speed = car.speed_km_h / 3.6
    total = total_kwh(car)
    return CruisingFigures(
        air_km_h=car.speed_km_h + car.wind_km_h,
        tyres_n=tyres,
        air_n=air,
        air_share=air / wheels,
        wheels_kw=wheels * speed / 1000,
        air_kw=air * speed / 1000,
        tyres_kwh=tyres / N_PER_KWH,
        air_kwh=air / N_PER_KWH,
        drive_kwh=wheels / N_PER_KWH * (1 / DRIVE - 1),
        aux_kwh=car.aux_kw * 100 / car.speed_km_h,
        total_kwh=total,
        wind_kwh=total - total_kwh(replace(car, wind_km_h=0.0)),
        minutes=6000 / car.speed_km_h,
        equal_km_h=equal_km_h(car),
        best_km_h=best_km_h(car),
    )
