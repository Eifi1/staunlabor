"""The electric car in winter (the page ``winterrange``): why the same battery takes it less far in the cold, least far on short trips.

A car drives on a level road at an even speed, on trips of one length, and cools down fully between them. What the cold adds to
the current for its way comes in three kinds, and the page is about their difference:

* **By the kilometre.** Cold air is denser, ``rho = p/(R_s·T)``, and pushes harder: ``F_L = 1/2·rho·c_w·A·v^2``. Cold tyres roll
  harder: ``F_R = c_R·m·g/(1 + K·(T - 25 °C))`` with ``K = 0.008`` a kelvin for car tyres (UN Regulation No 117, annex 6). The
  regulation allows this correction between 20 and 30 °C only; that it goes on into the frost is **assumed**.
* **By the hour.** A warm cabin loses heat in step with how much warmer it is than outside, ``k·(T_i - T)``. The slower the car, the
  more hours a kilometre takes.
* **By the trip.** The cabin is one lump of heat: ``C·dT_i/dt = P - k·(T_i - T)``, a first-order equation. The heater gives its full
  power until the cabin is warm, then only what is lost. What a trip costs beyond holding a cabin that was warm from the start is
  ``(P - P_hold)·t`` with ``t`` the time until it is warm, or the trip's end if that comes first.

**The numbers.** The car is that of ``driving_energy``: 1800 kg, 0.65 m², a rolling coefficient of 0.010, a drive that passes on
0.825, 0.5 kW besides; the battery's 60 kWh are made up. ``k`` is from the German automobile club ADAC, which found 1.5 to 2 kW
to hold 20 °C at -10 °C in seven standing cars (the middle, 1.75 kW over 30 K). ``P`` is 4.5 kW: a Canadian study
(Humphries and Loiselle-Lapointe 2026) measured 4 to 5 kW on average during cold starts at the lowest temperatures. ``C`` is
**fitted** here so that warming up at -10 °C takes 1.8 kWh, the middle of what the four of the ADAC's cars needed that got warm
throughout (1.5, 1.5, 2.0 and 2.3 kWh).

**The heat pump** is the middle of the ranges the Canadian study gives at -10, -7 and 0 °C, straight between them and held beyond them.
They are the authors' "quick estimate", not a measurement: the heating energy of a car with a plain heater over that of one with a
heat pump, as if both cabins needed the same heat. The ADAC saw no clear advantage at -10 °C.

Left out: speeding up, braking and what a cold battery refuses to take back then, what a cold battery holds back, warming the
battery, waste heat of the drive, sunshine and passengers, fresh air changing with speed, wet or snowy roads, thicker winter
tyres, losses in charging. A measured car therefore needs more than this one, in summer already.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.driving_energy import DRIVE, GRAVITY, N_PER_KWH, ROLLING

#: The car: mass with the driver, drag area, the power for light and electronics, kW, and what the battery gives, kWh.
MASS_KG = 1800.0
DRAG_M2 = 0.65
AUX_KW = 0.5
BATTERY_KWH = 60.0
#: Air: sea-level pressure, Pa, the specific gas constant of dry air, J/(kg·K), and 0 °C in kelvins.
PRESSURE_PA = 101_325.0
GAS_J_KG_K = 287.05
ZERO_K = 273.15
#: How much a car tyre's force falls per kelvin, and the temperature it is stated for (UN Regulation No 117, annex 6, 6.2).
TYRE_PER_K = 0.008
TYRE_C = 25.0
#: What the cabin loses, W/K: 1.75 kW over 30 K; the heater's full heat, W; the cabin's store of heat, J/K, fitted.
LOSS_W_K = 1750.0 / 30.0
HEATER_W = 4500.0
STORE_J_K = 170_000.0
#: Heat per current of the heat pump: outside, °C, and the middle of the estimated range.
PUMP = ((-10.0, 1.365), (-7.0, 1.595), (0.0, 2.43))
#: The summer's day the winter is held against: no heating, no cooling.
SUMMER_C = 20.0

#: The bounds: outside, °C; one trip, km; the speed, km/h; the cabin, °C.
OUTSIDE_C = (-20.0, 25.0)
TRIP_KM = (1.0, 500.0)
SPEED_KM_H = (20.0, 130.0)
CABIN_C = (15.0, 25.0)


@dataclass(frozen=True)
class Drive:
    """The weather, the trip and how the car is heated; ``preheated``: warm at the start, by current from the socket."""

    outside_c: float = -10.0
    trip_km: float = 30.0
    speed_km_h: float = 80.0
    cabin_c: float = 20.0
    pump: bool = False
    preheated: bool = False

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the air outside in °C", self.outside_c, OUTSIDE_C),
            ("the trip in kilometres", self.trip_km, TRIP_KM),
            ("the speed in km/h", self.speed_km_h, SPEED_KM_H),
            ("the cabin in °C", self.cabin_c, CABIN_C),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Current:
    """What 100 km take from the battery, kWh: by the kilometre, by the hour and by the trip."""

    tyres_kwh: float
    air_kwh: float
    aux_kwh: float
    holding_kwh: float
    warming_kwh: float
    total_kwh: float


@dataclass(frozen=True)
class WinterrangeFigures:
    #: 100 km now, and on the summer's day without heating.
    now: Current
    summer: Current
    #: How far the battery takes the car, km, and the part of the summer's way that is missing.
    range_km: float
    summer_km: float
    loss: float
    #: Whether the battery is empty before the first trip is over.
    one_go: bool
    #: The current that keeps the cabin warm, kW, and the time until it is warm, minutes, however long the trip.
    hold_kw: float
    warm_min: float
    #: At the end of one trip, or of what the battery allows of it: the cabin, °C, and what its warming up took, kWh.
    end_c: float
    trip_warming_kwh: float


def density(outside_c: float) -> float:
    """Dry air at sea level, kg/m³."""
    return PRESSURE_PA / (GAS_J_KG_K * (outside_c + ZERO_K))


def tyre_factor(outside_c: float) -> float:
    """How many times as hard the tyres roll as at 25 °C."""
    return 1 / (1 + TYRE_PER_K * (outside_c - TYRE_C))


def performance(d: Drive) -> float:
    """Heat into the cabin per current from the battery: 1 for a plain heater."""
    if not d.pump:
        return 1.0
    if d.outside_c <= PUMP[0][0]:
        return PUMP[0][1]
    for (cold, low), (mild, high) in ((PUMP[0], PUMP[1]), (PUMP[1], PUMP[2])):
        if d.outside_c <= mild:
            return low + (high - low) * (d.outside_c - cold) / (mild - cold)
    return PUMP[-1][1]


def _hold_w(d: Drive) -> float:
    """The heat a warm cabin loses, W; none where it is as warm outside."""
    return LOSS_W_K * max(0.0, d.cabin_c - d.outside_c)


def warm_s(d: Drive) -> float:
    """How long the heater runs at full power until the cabin is warm, s."""
    return 0.0 if d.preheated else STORE_J_K / LOSS_W_K * math.log(HEATER_W / (HEATER_W - _hold_w(d)))


def _warming_kwh(d: Drive, seconds: float) -> float:
    """What a trip of so many seconds takes beyond holding a cabin warm from the start, kWh of current."""
    return (HEATER_W - _hold_w(d)) * min(seconds, warm_s(d)) / 3.6e6 / performance(d)


def _by_way(d: Drive) -> tuple[float, float, float, float]:
    """Tyres, air, light and electronics, a cabin held warm: kWh for 100 km, however long the trip."""
    speed = d.speed_km_h / 3.6
    tyres = ROLLING * MASS_KG * GRAVITY * tyre_factor(d.outside_c)
    air = 0.5 * density(d.outside_c) * DRAG_M2 * speed * speed
    hours = 100 / d.speed_km_h
    hold_kw = _hold_w(d) / 1000 / performance(d)
    return tyres / N_PER_KWH / DRIVE, air / N_PER_KWH / DRIVE, AUX_KW * hours, hold_kw * hours


def _reach_km(d: Drive) -> float:
    """How far the battery takes the car in one go. It always lasts until the cabin is warm."""
    whole = _warming_kwh(d, warm_s(d))
    return (BATTERY_KWH - whole) / sum(_by_way(d)) * 100


def current(d: Drive) -> Current:
    """What 100 km take on such trips; a trip the battery cannot finish counts as far as it goes."""
    trip = min(d.trip_km, _reach_km(d))
    parts = _by_way(d)
    warming = _warming_kwh(d, trip / d.speed_km_h * 3600) / trip * 100
    return Current(*parts, warming, sum(parts) + warming)


def figures(d: Drive) -> WinterrangeFigures:
    """The page's figures for one weather, trip and heating."""
    now = current(d)
    summer = current(replace(d, outside_c=SUMMER_C, cabin_c=SUMMER_C))
    reach = _reach_km(d)
    seconds = min(d.trip_km, reach) / d.speed_km_h * 3600
    until = warm_s(d)
    end_c = max(d.cabin_c, d.outside_c)
    if seconds < until:
        end_c = d.outside_c + HEATER_W / LOSS_W_K * (1 - math.exp(-LOSS_W_K * seconds / STORE_J_K))
    range_km = BATTERY_KWH / now.total_kwh * 100
    summer_km = BATTERY_KWH / summer.total_kwh * 100
    return WinterrangeFigures(
        now=now,
        summer=summer,
        range_km=range_km,
        summer_km=summer_km,
        loss=1 - range_km / summer_km,
        one_go=d.trip_km >= reach,
        hold_kw=_hold_w(d) / 1000 / performance(d),
        warm_min=until / 60,
        end_c=end_c,
        trip_warming_kwh=_warming_kwh(d, seconds),
    )
