"""Steel on steel rolls on (the page ``rollingtyre``): a car and a train are let go at the same speed on a level line, out of gear and
without brakes, and roll until they stand; either can be put on the other's wheels.

Three things hold a vehicle back: ``F = c·m·g + b·v + k·v²``.

* **The wheels** give way under the load and do not get all of that work back: a force of ``c`` times the weight at any speed (Wikipedia,
  "Rolling resistance"). ``c`` is 0.0062 to 0.0150 for measured car tyres there and 0.0010 to 0.0024 for steel wheels on rails (0.0003 to
  0.0004 for their pure rolling alone).
* **The air** has to be pushed aside, with the square of the speed, ``k = ½·ρ·c_w·A``.
* **The train's linear part**, ``b``: mostly the air it takes in to cool and to breathe (Lukaszewicz and Andersson, "Green Train energy
  consumption", KTH Railway Group 2009, Section 3.2.4).

**The train** is the Swedish X 2000 with six cars of that report's Table 3: 366 t, ``A = 2350 N``, ``B = 43 Ns/m``, ``C = 7.5 Ns²/m²``. Its A is
0.00065 of its weight, bearings and all; the page takes that as the coefficient of steel on steel, which lies between Wikipedia's two rows.
**The car** is the one of the page ``cruising``: 1800 kg, ``c_w·A = 0.65 m²``, tyres of 0.010.

``m·dv/dt = −F(v)`` and ``m·v·dv/dx = −F(v)`` have closed forms, an arc tangent and a logarithm (:func:`_seconds`, :func:`_metres`), so
nothing is stepped.

Left out: the wheels' own turning (they carry some energy more, so both roll a little further), slopes, bends, wind, the drag of a
gearbox and of brakes that rub, tyres that roll harder when cold, and the linear part of the car. A loaded Polish freight train of 2903 t
let go at 60 km/h stood after 5050 m (Sawczuk et al., Combustion Engines 197(2), 2024), sooner than this train would in the model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Wheels = Literal["tyres", "steel"]

#: Dry air at 20 °C, kg/m³ (Wikipedia, "Density of air").
AIR_KG_M3 = 1.2041
GRAVITY = 9.81
#: The car: its mass, kg, and drag area, m².
CAR_KG = 1800.0
CAR_DRAG_M2 = 0.65
#: The X 2000 with six cars: its mass, kg, and what grows with the speed, N·s/m, and with its square, N·s²/m².
TRAIN_KG = 366_000.0
TRAIN_LINEAR = 43.0
TRAIN_SQUARE = 7.5
#: The bounds: the speed at which both are let go, km/h; the two coefficients in thousandths of the weight.
SPEED_KM_H = (10.0, 160.0)
TYRES_PERMILLE = (6.0, 15.0)
STEEL_PERMILLE = (0.4, 2.5)


@dataclass(frozen=True)
class Setup:
    """The speed at which both are let go, what tyres and steel wheels cost, and which of them each vehicle stands on."""

    speed_km_h: float = 50.0
    tyres_permille: float = 10.0
    steel_permille: float = 0.65
    car_wheels: Wheels = "tyres"
    train_wheels: Wheels = "steel"

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("speed_km_h", self.speed_km_h, SPEED_KM_H),
            ("tyres_permille", self.tyres_permille, TYRES_PERMILLE),
            ("steel_permille", self.steel_permille, STEEL_PERMILLE),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        for name, wheels in (("car_wheels", self.car_wheels), ("train_wheels", self.train_wheels)):
            if wheels not in ("tyres", "steel"):
                raise ValueError(f"{name} must be tyres or steel")


@dataclass(frozen=True)
class Vehicle:
    """What holds a vehicle back: its mass, kg, the wheels' force, N, and what grows with the speed and with its square."""

    mass_kg: float
    rolling_n: float
    linear: float
    square: float


@dataclass(frozen=True)
class Roll:
    """A vehicle let go: the wheels' and the air's force at the start, N, what that is on a tonne, N, and in thousandths of its weight
    (the slope that would keep its speed), what a tonne costs over a kilometre at that speed, Wh; how far and how long it rolls."""

    rolling_n: float
    air_n: float
    n_per_tonne: float
    slope_permille: float
    wh_per_tkm: float
    metres: float
    seconds: float


@dataclass(frozen=True)
class RollingtyreFigures:
    car: Roll
    train: Roll
    #: How far either would roll on either wheels, m.
    car_tyres_m: float
    car_steel_m: float
    train_tyres_m: float
    train_steel_m: float


@dataclass(frozen=True)
class Moment:
    """Where the two are and how fast, some time after they were let go."""

    car_m: float
    car_km_h: float
    train_m: float
    train_km_h: float


def _car(s: Setup, wheels: Wheels) -> Vehicle:
    return Vehicle(CAR_KG, _rolling_n(s, wheels, CAR_KG), 0.0, 0.5 * AIR_KG_M3 * CAR_DRAG_M2)


def _train(s: Setup, wheels: Wheels) -> Vehicle:
    return Vehicle(TRAIN_KG, _rolling_n(s, wheels, TRAIN_KG), TRAIN_LINEAR, TRAIN_SQUARE)


def _rolling_n(s: Setup, wheels: Wheels, mass_kg: float) -> float:
    return (s.tyres_permille if wheels == "tyres" else s.steel_permille) / 1000 * mass_kg * GRAVITY


def _air_n(vehicle: Vehicle, speed: float) -> float:
    return vehicle.linear * speed + vehicle.square * speed**2


def _root(v: Vehicle) -> float:
    """``√(4·k·c·m·g − b²)``, real within the bounds: the wheels' force is never small enough to make it otherwise."""
    return math.sqrt(4 * v.square * v.rolling_n - v.linear**2)


def _angle(v: Vehicle, speed: float) -> float:
    return math.atan((2 * v.square * speed + v.linear) / _root(v))


def _seconds(v: Vehicle, start: float, end: float) -> float:
    """How long it takes from ``start`` to ``end``, m/s: the integral of ``m/F`` over the speed."""
    return 2 * v.mass_kg / _root(v) * (_angle(v, start) - _angle(v, end))


def _metres(v: Vehicle, start: float, end: float) -> float:
    """How far it rolls from ``start`` to ``end``, m/s: the integral of ``m·v/F`` over the speed."""
    force = [v.rolling_n + _air_n(v, speed) for speed in (start, end)]
    return (v.mass_kg * math.log(force[0] / force[1]) - v.linear * _seconds(v, start, end)) / (2 * v.square)


def _roll(vehicle: Vehicle, start: float) -> Roll:
    air = _air_n(vehicle, start)
    per_tonne = (vehicle.rolling_n + air) / vehicle.mass_kg * 1000
    return Roll(
        rolling_n=vehicle.rolling_n,
        air_n=air,
        n_per_tonne=per_tonne,
        slope_permille=per_tonne / GRAVITY,
        wh_per_tkm=per_tonne / 3.6,
        metres=_metres(vehicle, start, 0.0),
        seconds=_seconds(vehicle, start, 0.0),
    )


def figures(s: Setup) -> RollingtyreFigures:
    """The page's figures for one start."""
    start = s.speed_km_h / 3.6
    car, train = _roll(_car(s, s.car_wheels), start), _roll(_train(s, s.train_wheels), start)
    return RollingtyreFigures(
        car=car,
        train=train,
        car_tyres_m=_metres(_car(s, "tyres"), start, 0.0),
        car_steel_m=_metres(_car(s, "steel"), start, 0.0),
        train_tyres_m=_metres(_train(s, "tyres"), start, 0.0),
        train_steel_m=_metres(_train(s, "steel"), start, 0.0),
    )


def _after(v: Vehicle, start: float, t_s: float) -> tuple[float, float]:
    """How far it has come, m, and its speed, km/h: the arc tangent turned round."""
    if t_s == 0:
        return 0.0, 3.6 * start
    if t_s >= _seconds(v, start, 0.0):
        return _metres(v, start, 0.0), 0.0
    root = _root(v)
    turned = math.tan(_angle(v, start) - root * t_s / (2 * v.mass_kg))
    speed = (root * turned - v.linear) / (2 * v.square)
    return _metres(v, start, speed), 3.6 * speed


def at(s: Setup, t_s: float) -> Moment:
    """Where the two are ``t_s`` seconds after they were let go."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("t_s must be 0 or more")
    start = s.speed_km_h / 3.6
    car, train = _after(_car(s, s.car_wheels), start, t_s), _after(_train(s, s.train_wheels), start, t_s)
    return Moment(car[0], car[1], train[0], train[1])
