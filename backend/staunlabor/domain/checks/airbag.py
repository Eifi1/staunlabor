"""Stopping in a tenth of a second, checked: HyperPhysics' three drivers from 30 miles per
hour, the height of a fall that ends at 50 km/h, what a loose belt costs, and the
unbelted dummy who is down to the car's speed before the car stands.

What is measured is the engine's :func:`figures`; what is expected is written out by
hand here, from the sources' numbers or from one line of arithmetic the engine does
not use.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crash_crumple as engine

_CITE = "R. Nave, HyperPhysics, Georgia State University, “Seatbelt Physics”"
_URL = "https://hyperphysics.gsu.edu/hbase/seatb.html"
_FOOT = Source(
    cite=_CITE + ", §Non-Stretching Seatbelt",
    url=_URL,
    quote="For the example car crash scenario the stopping distance is one foot, the force on a 160 lb driver is "
    "about 4800 lb or 2.4 tons, and the deceleration about 30 g's.",
)
_STRETCH = Source(
    cite=_CITE + ", §Stretching Seatbelt",
    url=_URL,
    quote="If the belt stretched 0.5 ft in the example car crash scenario , it would reduce the deceleration to 20 g's",
)
_FREE = Source(
    cite=_CITE + ", §No Seatbelt!",
    url=_URL,
    quote="The stopping distance is estimated to be about one fifth of that with a seatbelt, causing the average "
    "impact force to be about five times as great.",
)
_FALL = Source(
    cite="ISB Bayern, AK “Neue Schwerpunkte im Physikunterricht”, “Crashtest - Dummy”",
    url="https://www.gym8-lehrplan.bayern.de/contentserv/3.1.neu/g8.de/data/media/26487/crashtest.pdf",
    quote="Bei einem Sturz aus 10 m Höhe erreicht man beim Aufprall in etwa eine Geschwindigkeit von 50 km/h.",
)
_WORK = Source(
    cite="Wikipedia, “Knautschzone”",
    url="https://de.wikipedia.org/wiki/Knautschzone",
    quote="Gleichsetzen liefert die (negative) Beschleunigung bei gegebener Länge der Knautschzone und "
    "Geschwindigkeit: a = −v²/(2s).",
)
#: 30 miles per hour and one foot.
_MILES = 48.28032
_ONE_FOOT = 0.3048


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's crash, and what the case changes."""
    out: dict[str, float | str] = {"kmh": 50.0, "crumple_m": 0.45, "slack_m": 0.0, "hold": "belt"}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="foot",
        unit="g",
        expected=lambda: 30.0,
        measured=lambda: engine.figures(engine.Crash(kmh=_MILES, crumple_m=_ONE_FOOT)).car_g,
        # "about 30 g's"; the page has 30.09.
        tolerance=5e-3,
        sources=(_FOOT,),
        setting=_setting(kmh=_MILES, crumple_m=_ONE_FOOT),
    ),
    Case(
        key="stretch",
        unit="g",
        expected=lambda: 20.0,
        measured=lambda: engine.figures(engine.Crash(kmh=_MILES, crumple_m=_ONE_FOOT)).person_g,
        # Half a foot is 15.24 cm, the page's belt gives by 15: 20.16.
        tolerance=1e-2,
        sources=(_STRETCH,),
        setting=_setting(kmh=_MILES, crumple_m=_ONE_FOOT),
    ),
    Case(
        key="unbelted",
        unit="g",
        expected=lambda: 5 * 30.0,
        measured=lambda: engine.figures(engine.Crash(kmh=_MILES, crumple_m=_ONE_FOOT, hold="none")).person_g,
        # The page has 150.3.
        tolerance=5e-3,
        sources=(_FREE, _FOOT),
        setting=_setting(kmh=_MILES, crumple_m=_ONE_FOOT, hold="none"),
    ),
    Case(
        key="fall",
        unit="m",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(engine.Crash()).fall_m,
        # "in etwa"; the page has 9.835.
        tolerance=2e-2,
        sources=(_FALL,),
        setting=_setting(),
    ),
    Case(
        key="slack",
        unit="m",
        # 45 + 5 + 15 − 2·√(45·5) = 65 − 30 cm.
        expected=lambda: 0.35,
        measured=lambda: engine.figures(engine.Crash(slack_m=0.05)).way_m,
        tolerance=1e-9,
        sources=(_WORK,),
        derived=True,
        setting=_setting(slack_m=0.05),
    ),
    Case(
        key="early",
        unit="g",
        # Against the car u = 50·√(30.5/45) km/h, stopped within 6.1 cm, and the car's own.
        expected=lambda: (
            (50 / 3.6 * math.sqrt(30.5 / 45)) ** 2 / (2 * 0.061) / 9.80665 + (50 / 3.6) ** 2 / (2 * 0.45) / 9.80665
        ),
        measured=lambda: engine.figures(engine.Crash(hold="none")).person_g,
        tolerance=1e-9,
        sources=(_WORK,),
        derived=True,
        setting=_setting(hold="none"),
    ),
)
