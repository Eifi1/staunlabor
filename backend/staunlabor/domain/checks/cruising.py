"""The car on its way, checked: a tonne's hundred newtons, eight times the power for the air at twice
the speed, a headwind that makes 100 km/h feel like 130, the speed at which air and tyres cost alike, the
one with the least current for the way, and a car's own coasting tests.

The expected values are the sources' numbers or their formulas worked by hand, never the engine's.
The coasting tests carry a part that grows evenly with the speed, which the page leaves out, so they
are allowed five per cent.

There is no time loop to check: the page draws the browser port (``simulate/cruising.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import driving_energy as engine

_DRAG_URL = "https://en.wikipedia.org/wiki/Drag_(physics)"
_ROLLING_URL = "https://en.wikipedia.org/wiki/Rolling_resistance"

_TONNE = Source(
    cite="Wikipedia, “Rolling resistance”, §Rolling resistance coefficient examples",
    url=_ROLLING_URL,
    quote="a car of 1000 kg on asphalt will need a force of around 100 newtons for rolling (1000 kg × 9.81 m/s2 × "
    "0.01 = 98.1 N).",
)
_EIGHT = Source(
    cite="Wikipedia, “Drag (physics)”, §Power",
    url=_DRAG_URL,
    quote="a car cruising on a highway at 50 mph (80 km/h) may require only 10 horsepower (7.5 kW) to overcome "
    "aerodynamic drag, but that same car at 100 mph (160 km/h) requires 80 hp (60 kW).",
)
_WIND = Source(
    cite="Wikipedia, “Drag (physics)”, §Power",
    url=_DRAG_URL,
    quote="a car driving into headwind, the power required to overcome the aerodynamic drag is given by the following "
    "formula: P_D = F_D · v_o = ½ C_D A ρ (v_w + v_o)² v_o. Where v_w is the wind speed and v_o is the object speed "
    "(both relative to ground).",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m3.",
)
_DRIVE = Source(
    cite="US Department of Energy, fueleconomy.gov, “Where the Energy Goes: Electric Cars” (archived 2024)",
    url="https://web.archive.org/web/2024/https://www.fueleconomy.gov/feg/atv-ev.shtml",
    quote="An EV electric drive system is only responsible for a 15% to 20% energy loss compared to 64% to 75% for a "
    "gasoline engine.",
)
_COAST = Source(
    cite="US Environmental Protection Agency, Test Car List, model year 2025 (one of the rows for this model)",
    url="https://www.epa.gov/system/files/documents/2026-01/25-testcar-2026-01-21.xlsx",
    quote="TOYOTA … COROLLA … Equivalent Test Weight (lbs.) 3375 … Target Coef A (lbf) 24.992 … Target Coef B "
    "(lbf/mph) 0.19062 … Target Coef C (lbf/mph**2) 0.018321",
)

#: A pound-force in newtons, a mile an hour in m/s, a pound in kilograms.
_LBF, _MPH, _LB = 4.4482216, 0.44704, 0.45359237

_LIGHT = engine.Car(mass_kg=1000.0)
_FAST = engine.Car(speed_km_h=160.0)
_HEADWIND = engine.Car(speed_km_h=100.0, wind_km_h=30.0)
_PAGE = engine.Car()
_HEATED = engine.Car(aux_kw=3.0)
#: The tested car: its drag area is the one its own C stands for, 2·C/ρ; its mass the test's.
_TESTED = engine.Car(speed_km_h=100.0, drag_m2=0.677, mass_kg=1531.0)


def _setting(car: engine.Car) -> dict[str, float | str]:
    return {key: float(value) for key, value in asdict(car).items()}


def _coasting_n() -> float:
    """The list's own polynomial at 100 km/h, in newtons."""
    mph = 100 / 3.6 / _MPH
    return (24.992 + 0.19062 * mph + 0.018321 * mph**2) * _LBF


CASES: tuple[Case, ...] = (
    Case(
        key="tonne",
        unit="N",
        expected=lambda: 98.1,
        measured=lambda: engine.figures(_LIGHT).tyres_n,
        tolerance=1e-9,
        sources=(_TONNE,),
        setting=_setting(_LIGHT),
    ),
    Case(
        key="eightfold",
        unit="",
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_FAST).air_kw / engine.figures(engine.Car(speed_km_h=80.0)).air_kw,
        tolerance=1e-9,
        sources=(_EIGHT,),
        setting=_setting(_FAST),
    ),
    Case(
        key="headwind",
        unit="kW",
        # ½ · 0.65 · 1.2041 · (30/3.6 + 100/3.6)² · 100/3.6 = 14.175 kW.
        expected=lambda: 0.5 * 0.65 * 1.2041 * (30 / 3.6 + 100 / 3.6) ** 2 * (100 / 3.6) / 1000,
        measured=lambda: engine.figures(_HEADWIND).air_kw,
        tolerance=1e-9,
        sources=(_WIND, _AIR),
        setting=_setting(_HEADWIND),
    ),
    Case(
        key="equal",
        unit="km/h",
        # 176.58 N of the tyres: √(2 · 176.58 / (1.2041 · 0.65)) = 21.24 m/s.
        expected=lambda: 3.6 * math.sqrt(2 * 0.01 * 1800 * 9.81 / (1.2041 * 0.65)),
        measured=lambda: engine.figures(_PAGE).equal_km_h or 0.0,
        tolerance=1e-9,
        sources=(_TONNE, _AIR),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="thrifty",
        unit="km/h",
        # Without wind the best speed is the cube root of η·P/(ρ·c_w·A).
        expected=lambda: 3.6 * (0.825 * 3000 / (1.2041 * 0.65)) ** (1 / 3),
        measured=lambda: engine.figures(_HEATED).best_km_h or 0.0,
        tolerance=1e-9,
        sources=(_DRIVE, _AIR),
        setting=_setting(_HEATED),
        derived=True,
    ),
    Case(
        key="coasting",
        unit="N",
        # 478.5 N by the list; the page's two forces make 464.7, 2.9 % less.
        expected=_coasting_n,
        measured=lambda: engine.figures(_TESTED).tyres_n + engine.figures(_TESTED).air_n,
        tolerance=0.05,
        sources=(_COAST,),
        setting=_setting(_TESTED),
    ),
)
