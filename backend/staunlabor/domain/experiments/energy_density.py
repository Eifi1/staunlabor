"""A kilo of petrol, 23 kilos of battery (the page ``batterycar``): what an electric car's battery weighs, and why it hardly flies.

**A kilogram's work.** A store gives ``J = w·η`` for each kilogram: the energy it holds times the share that reaches the wheels or the
propeller. Petrol holds 11.7 kWh a kilogram (:data:`PETROL_WH_KG`: the lower heating value of the U.S. Alternative Fuels Data Center,
112,114 to 116,090 Btu a gallon, the middle, at the European reference density of 0.755 kg a litre), kerosene 11.8 (M. Hepperle,
"Electric Flight – Potential and Limitations", DLR, 2012), the battery of a Volkswagen ID.3 Pro S 77 kWh in 495 kg, 0.156. The electric
drive's share is that of :mod:`driving_energy`. **The petrol engine's, 0.25, is assumed**; the U.S. Department of Energy has "about 30%"
for a petrol car over its drive cycle, and real ones change with the load. The aeroplane's two shares, 0.73 and 0.39, are Hepperle's.

**The way.** At a steady speed on the level a car is held back by its air, ``F``, and by its tyres, ``c·g`` for each kilogram, whatever
that kilogram is. An aeroplane in level flight pays ``g`` over its glide ratio for each kilogram, its air and all. So the store must also
carry itself:

* a battery weighs the same full and empty: ``m·J = s·(F + c·g·(M + m))`` (:func:`battery_kg`), and beyond ``J/(c·g)`` none is enough;
* fuel is gone once it is burnt: ``dm/ds = −(F + c·g·(M + m))/J``, whose solution is an exponential (:func:`fuel_kg`); without ``F`` it is
  Breguet's range equation.

**The vehicles.** ``M`` is everything but the store. The car: the ID.3 Pro S without its battery, its driver included, for petrol too. The
aeroplane: an empty Dornier 328 with 30 people of 90 kg, for the battery too.

**Left out:** speeding up, braking and what a car gets back of it, hills, heating, cold and worn batteries, losses in charging, reserves,
an aeroplane's climb, the tank, the lighter motor, and the stronger frame and wings that a heavier store asks for.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.driving_energy import AIR_KG_M3, DRIVE, GRAVITY, ROLLING

#: What a kilogram of the two fuels holds, Wh, and a litre of petrol's mass, kg.
PETROL_WH_KG = 11_700.0
KEROSENE_WH_KG = 11_800.0
PETROL_KG_L = 0.755
#: Everything but the store, kg: the car with its driver, the aeroplane with 30 people.
CAR_KG = 1435.0
PLANE_KG = 11_600.0
#: The car's drag area, m².
DRAG_M2 = 0.65
#: A person, kg, as the European Union's kerb weight counts the driver.
PERSON_KG = 75.0
J_WH = 3600.0

VEHICLES = ("car", "plane")
#: The sliders' ends.
RANGE_KM = (50.0, 2000.0)
BATTERY_WH_KG = (50.0, 1000.0)
ELECTRIC = (0.5, 0.95)
ENGINE = (0.1, 0.5)
SPEED_KM_H = (30.0, 180.0)
GLIDE = (8.0, 40.0)


@dataclass(frozen=True)
class Setup:
    """The vehicle and its range; the battery's Wh a kilogram; what reaches the wheels or the propeller of battery and fuel; the car's
    speed; the aeroplane's glide ratio."""

    vehicle: str = "car"
    range_km: float = 500.0
    battery_wh_kg: float = 156.0
    electric: float = DRIVE
    engine: float = 0.25
    speed_km_h: float = 90.0
    glide: float = 16.0

    def __post_init__(self) -> None:
        if self.vehicle not in VEHICLES:
            raise ValueError("the vehicle is a car or a plane")
        for name, value, (low, high) in (
            ("the range in km", self.range_km, RANGE_KM),
            ("the battery's Wh a kilogram", self.battery_wh_kg, BATTERY_WH_KG),
            ("the electric drive's share", self.electric, ELECTRIC),
            ("the engine's share", self.engine, ENGINE),
            ("the speed in km/h", self.speed_km_h, SPEED_KM_H),
            ("the glide ratio", self.glide, GLIDE),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


#: The page's aeroplane: 300 km, on the shares of Hepperle's two chains; its speed does not count.
FLIGHT = Setup(vehicle="plane", range_km=300.0, electric=0.73, engine=0.39)


@dataclass(frozen=True)
class BatterycarFigures:
    #: Everything but the store, kg.
    rest_kg: float
    #: What a kilogram gives at the wheels or the propeller, Wh, and how many kilograms of battery do one of fuel's work.
    battery_gives_wh: float
    fuel_gives_wh: float
    kilos_for_one: float
    #: The battery for the range, its part that only carries the battery, kg, its energy, kWh, and that for 100 km;
    #: none where none is enough.
    battery_kg: float | None
    carries_itself_kg: float | None
    battery_kwh: float | None
    battery_kwh_100km: float | None
    #: The same battery in people.
    people: float | None
    #: The fuel for the range, kg, and as petrol for 100 km, litres.
    fuel_kg: float
    petrol_l_100km: float
    #: Beyond this not even a vehicle that is all battery comes.
    furthest_km: float


def _rest_kg(setup: Setup) -> float:
    return CAR_KG if setup.vehicle == "car" else PLANE_KG


def _air_n(setup: Setup) -> float:
    """The car's air, N; an aeroplane's is in its glide ratio."""
    if setup.vehicle == "plane":
        return 0.0
    return 0.5 * AIR_KG_M3 * DRAG_M2 * (setup.speed_km_h / 3.6) ** 2


def _drag_n_kg(setup: Setup) -> float:
    """What each kilogram adds to the force that holds the vehicle back, N."""
    return GRAVITY * ROLLING if setup.vehicle == "car" else GRAVITY / setup.glide


def _fuel_wh_kg(setup: Setup) -> float:
    return PETROL_WH_KG if setup.vehicle == "car" else KEROSENE_WH_KG


def battery_kg(setup: Setup) -> float | None:
    """The battery for the range, which carries itself all the way; None where none is enough."""
    way = 1000 * setup.range_km
    left = setup.battery_wh_kg * setup.electric * J_WH - way * _drag_n_kg(setup)
    if left <= 0:
        return None
    return way * (_air_n(setup) + _drag_n_kg(setup) * _rest_kg(setup)) / left


def fuel_kg(setup: Setup, way_km: float) -> float:
    """The fuel that is needed for so much of the way, and so what is left in the tank with that much still to go."""
    if not (math.isfinite(way_km) and 0 <= way_km <= RANGE_KM[1]):
        raise ValueError(f"the way is naught to {RANGE_KM[1]:g} km")
    each = _drag_n_kg(setup)
    gives = _fuel_wh_kg(setup) * setup.engine * J_WH
    return (_rest_kg(setup) + _air_n(setup) / each) * math.expm1(1000 * way_km * each / gives)


def figures(setup: Setup) -> BatterycarFigures:
    """All the page shows of a setup."""
    battery = battery_kg(setup)
    fuel = fuel_kg(setup, setup.range_km)
    battery_gives = setup.battery_wh_kg * setup.electric
    fuel_gives = _fuel_wh_kg(setup) * setup.engine
    furthest = battery_gives * J_WH / _drag_n_kg(setup) / 1000
    return BatterycarFigures(
        rest_kg=_rest_kg(setup),
        battery_gives_wh=battery_gives,
        fuel_gives_wh=fuel_gives,
        kilos_for_one=fuel_gives / battery_gives,
        battery_kg=battery,
        # Its share of the whole is the way's share of the furthest one.
        carries_itself_kg=None if battery is None else battery * setup.range_km / furthest,
        battery_kwh=None if battery is None else battery * setup.battery_wh_kg / 1000,
        battery_kwh_100km=None if battery is None else battery * setup.battery_wh_kg / 10 / setup.range_km,
        people=None if battery is None else battery / PERSON_KG,
        fuel_kg=fuel,
        petrol_l_100km=100 * fuel / PETROL_KG_L / setup.range_km,
        furthest_km=furthest,
    )
