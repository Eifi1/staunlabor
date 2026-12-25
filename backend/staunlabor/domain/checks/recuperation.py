"""The pass that fills the battery, checked: three cars on the Kesselberg, driven up and down on the ADAC's test bench,
and the round trip through a Nissan Leaf's battery against their readings; the most a battery takes in; and a slope too
gentle to give anything back (derived).

The bench's height is not in the reports. The pass stands 253 m over Kochel am See, and the road's limit is 60 km/h; both
are the German Wikipedia's, and the two readings of one car do not fit this height equally well. So the three cases say
how far a car of one shape and one share for the drive gets, not that the model foretells a car. The Leaf's 70 % is where
the drive's share comes from. Expected values are the sources' readings or their formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import regenerative_braking as engine

_BENCH = Source(
    cite="ÖAMTC, “Studie zu der Rekuperation von Elektroautos 2024” (with the ADAC), the table of the test bench",
    url="https://www.oeamtc.at/thema/elektromobilitaet/studie-zu-der-rekuperation-von-elektroautos-2024-69769772",
    quote="Dacia Spring Tesla Model Y BMW i7; Leergewicht 1180 kg 2186 kg 2830 kg […] Verbrauch bergauf (ohne "
    "Ladeverluste) 26,35 kWh / 100 km 48,74 kWh / 100 km 59,34 kWh / 100 km […] Verbrauch bergab (ohne Ladeverluste) "
    "-7,05 kWh / 100 km -17,6 kWh / 100 km -26,27 kWh / 100 km",
)
_ROUTE = Source(
    cite="ADAC, “Rekuperation: So viel Bremsenergie holen Elektroautos wirklich zurück” (18 March 2024)",
    url="https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/rekuperation-elektroauto/",
    quote="Die 5,5 Kilometer lange Strecke wurde bergauf und dann wieder bergab gefahren, mit Abschnitten von bis zu "
    "zehn Prozent Steigung beziehungsweise Gefälle.",
)
_ROAD = Source(
    cite="Wikipedia (German), “Kesselberg (Pass)”",
    url="https://de.wikipedia.org/wiki/Kesselbergstra%C3%9Fe",
    quote="Als Konsequenz gilt eine durchgehende Geschwindigkeitsbegrenzung auf 60 km/h sowie ein Überholverbot auf der "
    "gesamten Strecke.",
)
_LEAF = Source(
    cite="A. Boretti, “Analysis of the Regenerative Braking Efficiency of a Latest Electric Vehicle”, SAE 2013-01-2872, "
    "abstract",
    url="https://doi.org/10.4271/2013-01-2872",
    quote="While the propulsion efficiency approaches 90%, the round trip regenerative braking efficiency reaches the 70%",
)
_MOST = Source(
    cite="ADAC, “Rekuperation: So viel Bremsenergie holen Elektroautos wirklich zurück” (18 March 2024)",
    url="https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/rekuperation-elektroauto/",
    quote="Der leichte Spring mit seinem kleinen Motor lädt die Batterie bei der Passfahrt bergab mit maximal 15,9 kW.",
)
_DRAG = Source(
    cite="Wikipedia, “Drag (physics)”, §Power",
    url="https://en.wikipedia.org/wiki/Drag_(physics)",
    quote="P_D = F_D · v_o = ½ C_D A ρ (v_w + v_o)² v_o. Where v_w is the wind speed and v_o is the object speed (both "
    "relative to ground).",
)
_ROLLING = Source(
    cite="Wikipedia, “Rolling resistance”, §Rolling resistance coefficient examples",
    url="https://en.wikipedia.org/wiki/Rolling_resistance",
    quote="a car of 1000 kg on asphalt will need a force of around 100 newtons for rolling (1000 kg × 9.81 m/s2 × "
    "0.01 = 98.1 N).",
)

#: The bench's way and the pass's height over Kochel (858 m less 605 m), m.
_WAY_M, _HEIGHT_M = 5500.0, 253.0
_PAGE = engine.Pass()


def _bench(mass: float) -> engine.Pass:
    grade = 100 * math.tan(math.asin(_HEIGHT_M / _WAY_M))
    return engine.Pass(height_m=_HEIGHT_M, grade_pct=grade, mass_kg=mass)


_SPRING, _MODEL_Y, _I7 = _bench(1180.0), _bench(2186.0), _bench(2830.0)
_LIMITED = engine.Pass(grade_pct=12.0, limit_kw=15.9)
_GENTLE = engine.Pass(grade_pct=2.0, speed_km_h=100.0)


def _setting(trip: engine.Pass) -> dict[str, float | str]:
    return dict(asdict(trip))


def _round_trip() -> float:
    """What comes back of one kilowatt-hour that went from the battery to the wheels, tyres and air counted out."""
    f = engine.figures(_PAGE)
    return f.share * (f.slope_n + f.tyres_n + f.air_n) / (f.slope_n - f.tyres_n - f.air_n)


def _filled_kwh() -> float:
    """15.9 kW for as long as 1000 m of height at 12 % take at 60 km/h."""
    way_km = math.hypot(1.0, 1 / 0.12)
    return 15.9 * way_km / 60


def _gentle_kwh() -> float:
    """1000 m down at 2 % and 100 km/h: tyres and air against the weight's pull, and the motor adds what is missing."""
    way = math.hypot(1000.0, 1000.0 / 0.02)
    weight = 1800 * 9.81
    air = 1.2041 * 0.65 * (100 / 3.6) ** 2 / 2
    # The weight times the height, the tyres' hundredth of it on the level way of 50 km, the air on the road's.
    return (weight * 1000 - 0.01 * weight * 50_000 - air * way) / 3.6e6 / 0.84


CASES: tuple[Case, ...] = (
    Case(
        key="spring",
        unit="%",
        expected=lambda: 100 * 7.05 / 26.35,
        measured=lambda: 100 * engine.figures(_SPRING).share,
        # A car half as heavy as the others in the model's one shape, on a height the reports do not name.
        tolerance=0.1,
        sources=(_BENCH, _ROUTE, _ROAD),
        setting=_setting(_SPRING),
    ),
    Case(
        key="model_y",
        unit="%",
        expected=lambda: 100 * 17.6 / 48.74,
        measured=lambda: 100 * engine.figures(_MODEL_Y).share,
        tolerance=0.1,
        sources=(_BENCH, _ROUTE, _ROAD),
        setting=_setting(_MODEL_Y),
    ),
    Case(
        key="i7",
        unit="kWh/100 km",
        expected=lambda: 59.34,
        measured=lambda: 100 * engine.figures(_I7).up_kwh / engine.figures(_I7).way_km,
        tolerance=0.1,
        sources=(_BENCH, _ROUTE, _ROAD),
        setting=_setting(_I7),
    ),
    Case(
        key="leaf",
        unit="%",
        expected=lambda: 70.0,
        measured=lambda: 100 * _round_trip(),
        # The abstract's round figure; the page's share for the drive is chosen after it.
        tolerance=0.02,
        sources=(_LEAF,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="limit",
        unit="kWh",
        expected=_filled_kwh,
        measured=lambda: engine.figures(_LIMITED).down_kwh,
        tolerance=1e-9,
        sources=(_MOST,),
        setting=_setting(_LIMITED),
        derived=True,
    ),
    Case(
        key="gentle",
        unit="kWh",
        expected=_gentle_kwh,
        measured=lambda: engine.figures(_GENTLE).down_kwh,
        tolerance=1e-9,
        sources=(_ROLLING, _DRAG),
        setting=_setting(_GENTLE),
        derived=True,
    ),
)
