"""Steel on steel rolls on, checked: the X 2000's force from the report's own three numbers, the car's from Wikipedia's rule, a slow
roll that hardly meets any air, the car's way and time and the train's way.

The expected values are the sources' numbers or their formulas worked by hand, never the engine's. The page rounds the train's first
number to 0.65 thousandths of its weight, 0.7 per cent less than the report's 2350 N.

There is no time loop to check: the page draws the browser port (``simulate/rollingtyre.ts``), held to this engine by
``simulate/cases``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rolling_resistance as engine

_TRAIN = Source(
    cite="P. Lukaszewicz and E. Andersson, “Green Train energy consumption”, KTH Railway Group, Stockholm 2009, Section 3.2.4 and Table 3",
    url="https://www.kth.se/polopoly_fs/1.179876.1600689818!/Menu/general/column-content/attachment/"
    "GT%20Energy%20consumption%20slutl.pdf",
    quote="Generally and somewhat simplified the running resistance FR of a train on level straight track can be written as "
    "FR = A + B v + C v2 … X 2000-6 366 165 9-11 0.42 3.2 - 4.0 55 310 2350 43 7.5",
)
_TONNE = Source(
    cite="Wikipedia, “Rolling resistance”, §Rolling resistance coefficient examples",
    url="https://en.wikipedia.org/wiki/Rolling_resistance",
    quote="a car of 1000 kg on asphalt will need a force of around 100 newtons for rolling (1000 kg × 9.81 m/s2 × "
    "0.01 = 98.1 N).",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m3.",
)
_COASTING = Source(
    cite="Wikipedia, “Rail vehicle resistance”, §Davis equation",
    url="https://en.wikipedia.org/wiki/Rail_vehicle_resistance",
    quote="a coasting experiments (the rail vehicle is set in motion at a certain speed and then the traction is disengaged, "
    "causing the vehicle to stop due to resistance)",
)

_PAGE = engine.Setup()
_SLOW = engine.Setup(speed_km_h=10.0)
#: Long after both have come to rest, s.
_LATER = 10_000.0
#: 50 km/h in m/s; the car's force from its tyres, N, and its air, N·s²/m²; the train's force from its wheels, N.
_V = 50 / 3.6
_CAR_N = 0.010 * 1800 * 9.81
_CAR_K = 0.5 * 1.2041 * 0.65
_TRAIN_N = 0.00065 * 366_000 * 9.81


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return asdict(s)


def _train_m() -> float:
    """The train's way: the logarithm less what the linear part takes, with its time from the arc tangent."""
    root = math.sqrt(4 * 7.5 * _TRAIN_N - 43**2)
    seconds = 2 * 366_000 / root * (math.atan((2 * 7.5 * _V + 43) / root) - math.atan(43 / root))
    return 366_000 / 15 * math.log(1 + (43 * _V + 7.5 * _V**2) / _TRAIN_N) - 43 / 15 * seconds


CASES: tuple[Case, ...] = (
    Case(
        key="report",
        unit="N",
        # 2350 + 43 · 13.89 + 7.5 · 192.9 = 4394 N; the page has 4378 N.
        expected=lambda: 2350 + 43 * _V + 7.5 * _V**2,
        measured=lambda: engine.figures(_PAGE).train.rolling_n + engine.figures(_PAGE).train.air_n,
        tolerance=0.005,
        sources=(_TRAIN,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="tyres",
        unit="N",
        expected=lambda: 1.8 * 98.1,
        measured=lambda: engine.figures(_PAGE).car.rolling_n,
        tolerance=1e-9,
        sources=(_TONNE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="slow",
        unit="m",
        # v²/(2·c·g) = 39.3 m; the little air there is takes 0.8 % off.
        expected=lambda: (10 / 3.6) ** 2 / (2 * 0.010 * 9.81),
        measured=lambda: engine.figures(_SLOW).car.metres,
        tolerance=0.01,
        sources=(_TONNE,),
        setting=_setting(_SLOW),
        derived=True,
    ),
    Case(
        key="way",
        unit="m",
        expected=lambda: 1800 / (2 * _CAR_K) * math.log(1 + _CAR_K * _V**2 / _CAR_N),
        measured=lambda: engine.at(_PAGE, _LATER).car_m,
        tolerance=1e-9,
        sources=(_TONNE, _AIR),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="time",
        unit="s",
        expected=lambda: 1800 / math.sqrt(_CAR_N * _CAR_K) * math.atan(_V * math.sqrt(_CAR_K / _CAR_N)),
        measured=lambda: engine.figures(_PAGE).car.seconds,
        tolerance=1e-9,
        sources=(_TONNE, _AIR),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="train",
        unit="m",
        expected=_train_m,
        measured=lambda: engine.at(_PAGE, _LATER).train_m,
        tolerance=1e-9,
        sources=(_TRAIN, _COASTING),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
