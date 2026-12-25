"""The boat that weighs nothing, checked: the water and boats of the Falkirk Wheel's two gondolas, 500 t whatever floats
in them; two tonnes for a centimetre of water; the time of a half-turn, from its power and its energy (derived); the
extra foot of water that drives the Peterborough Lift Lock; the energy the wheel's own limit on the levels can cost
(derived); and a boat lowered in with the gates shut (derived).

The task's references were written from memory; Wikipedia's "Falkirk Wheel", "Boat lift", "Peterborough Lift Lock" and
"Archimedes' principle", the German "Falkirk Wheel" and the ASME's page on Peterborough were read on 2026-12-25. They
disagree on how far the two levels may differ at Falkirk: 37 mm (English), 1.7 cm "nach anderen Quellen: 7,5 cm"
(German); the page takes the English one and says whose it is.

No time loop: closed forms, worked here by hand from the sources' numbers.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import boat_lift as engine

_URL_WHEEL = "https://en.wikipedia.org/wiki/Falkirk_Wheel"
_URL_WHEEL_DE = "https://de.wikipedia.org/wiki/Falkirk_Wheel"
_URL_ARCHIMEDES = "https://en.wikipedia.org/wiki/Archimedes%27_principle"
_CITE_WHEEL = "Wikipedia, “Falkirk Wheel”"
_CITE_WHEEL_DE = "Wikipedia (de), “Falkirk Wheel”"

_WEIGHT = Source(
    cite=_CITE_WHEEL,
    url=_URL_WHEEL,
    quote="The caissons, or gondolas, always carry a combined weight of 500 tonnes (490 long tons; 550 short tons) of "
    "water and boats, with the gondolas themselves each weighing 50 tonnes (49 long tons; 55 short tons).",
)
_DISPLACED = Source(
    cite=_CITE_WHEEL,
    url=_URL_WHEEL,
    quote="According to Archimedes' principle, floating objects displace their own weight in water, so when the boat "
    "enters, the amount of water leaving the caisson weighs exactly the same as the boat.",
)
_LEVELS = Source(
    cite=_CITE_WHEEL,
    url=_URL_WHEEL,
    quote="Site-wide computer control system maintain the water levels on each side to within a difference of 37 mm "
    "(1.5 in) with water level sensors, automated sluices and pumps.",
)
_POWER = Source(
    cite=_CITE_WHEEL,
    url=_URL_WHEEL,
    quote="It takes 22.5 kilowatts (30.2 hp) to power ten hydraulic motors, which consume 1.5 kilowatt-hours "
    "(5,100 BTU) per half-turn, roughly the same as boiling eight kettles of water.",
)
_RISE = Source(cite=_CITE_WHEEL, url=_URL_WHEEL, quote="The wheel raises boats by 24 metres (79 ft)")
_SURFACE = Source(
    cite=_CITE_WHEEL_DE,
    url=_URL_WHEEL_DE,
    quote="Jede der Gondeln umfasst rund 200 m² Wasserfläche, damit entspricht ein Zentimeter Wasserhöhe einer Masse "
    "von etwa zwei Tonnen.",
)
_MINUTES = Source(
    cite=_CITE_WHEEL_DE,
    url=_URL_WHEEL_DE,
    quote="Eine Halbdrehung des Rades tauscht die Positionen der zwei Tröge innerhalb von etwa vier Minuten.",
)
_FLOATING = Source(
    cite="Wikipedia, “Archimedes' principle”",
    url=_URL_ARCHIMEDES,
    quote="Any floating object displaces its own weight of fluid.",
)
_FOOT = Source(
    cite="ASME, “#205 Peterborough Hydraulic (Canal) Lift Lock”",
    url="https://www.asme.org/about-asme/engineering-history/landmarks/205-peterborough-hydraulic-canal-lift-lock",
    quote="In operation, the upper boat chamber is filled with an extra 30 cm (1 ft.) of water which weighs 130.6 t "
    "(144 tons). When the valve is opened, this added weight causes the upper chamber to descend and the lower to rise.",
)
_BASIN = Source(
    cite="Wikipedia, “Peterborough Lift Lock”, §Description and operation",
    url="https://en.wikipedia.org/wiki/Peterborough_Lift_Lock",
    quote="The caissons are 140 ft (43 m) long, 33 ft (10 m) wide, and 7 ft (2.1 m) deep",
)

_FOOT_M = 0.3048
_BASIN_M2 = 140 * _FOOT_M * 33 * _FOOT_M
#: Standard gravity by the wheel's 24 m, J a kilogram.
_PER_KG = 9.80665 * 24


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    start: dict[str, float | str] = {
        "rising_t": 20.0,
        "sinking_t": 0.0,
        "gates": "open",
        "extra_cm": 0.0,
        "area_m2": 200.0,
        "height_m": 24.0,
    }
    return {**start, **values}


def _carried_t(lift: engine.Lift) -> float:
    """The water and boats of both troughs."""
    shown = engine.figures(lift)
    return shown.rising.boat_t + shown.rising.water_t + shown.sinking.boat_t + shown.sinking.water_t


def _half_turn_s() -> float:
    shown = engine.figures(engine.Lift())
    return shown.motor_kwh * 3600 / shown.mean_kw


CASES: tuple[Case, ...] = (
    Case(
        key="same_weight",
        unit="t",
        # The source's 500 t, whatever floats: here 35 t in one trough and 10 t in the other.
        expected=lambda: 500.0,
        measured=lambda: _carried_t(engine.Lift(rising_t=35.0, sinking_t=10.0)),
        tolerance=1e-12,
        sources=(_WEIGHT, _DISPLACED),
        setting=_setting(rising_t=35.0, sinking_t=10.0),
    ),
    Case(
        key="centimetre",
        unit="t",
        # "ein Zentimeter Wasserhöhe" is "etwa zwei Tonnen": 200 m² · 1 cm = 2 m³.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Lift(extra_cm=1.0)).excess_t,
        # The difference of two troughs of 300 t: rounding only.
        tolerance=1e-9,
        sources=(_SURFACE,),
        setting=_setting(extra_cm=1.0),
    ),
    Case(
        key="half_turn",
        unit="s",
        # 1.5 kWh · 3600 / 22.5 kW = 240 s, the German article's "etwa vier Minuten".
        expected=lambda: 1.5 * 3600 / 22.5,
        measured=_half_turn_s,
        tolerance=1e-12,
        sources=(_POWER, _MINUTES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="peterborough",
        unit="t",
        # The ASME's 130.6 t; 140 ft · 33 ft · 1 ft of water at 1000 kg/m³ is 130.8 t.
        expected=lambda: 130.6,
        measured=lambda: engine.figures(engine.Lift(extra_cm=100 * _FOOT_M, area_m2=_BASIN_M2)).excess_t,
        # Rounded feet, and tonnes made from 144 short tons.
        tolerance=5e-3,
        sources=(_FOOT, _BASIN),
        setting=_setting(extra_cm=100 * _FOOT_M, area_m2=_BASIN_M2, height_m=19.8),
    ),
    Case(
        key="level_limit",
        unit="kWh",
        # 37 mm on 200 m² are 7400 kg; raised 24 m they cost 0.484 kWh over the 1.5.
        expected=lambda: 1.5 + 0.037 * 200 * 1000 * _PER_KG / 3.6e6,
        measured=lambda: engine.figures(engine.Lift(extra_cm=-3.7)).motor_kwh,
        tolerance=1e-9,
        sources=(_LEVELS, _SURFACE, _RISE, _POWER),
        derived=True,
        setting=_setting(extra_cm=-3.7),
    ),
    Case(
        key="gates_shut",
        unit="kWh",
        # Nothing leaves: 20 t more to raise by 24 m, 1.308 kWh over the 1.5.
        expected=lambda: 1.5 + 20_000 * _PER_KG / 3.6e6,
        measured=lambda: engine.figures(engine.Lift(gates="shut")).motor_kwh,
        tolerance=1e-9,
        sources=(_FLOATING, _DISPLACED, _RISE, _POWER),
        derived=True,
        setting=_setting(gates="shut"),
    ),
)
