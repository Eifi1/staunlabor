"""The string of lights with a gap, checked: four lamps on 12 volts, twenty on 120, the current of a mini-light string, and what
a fifth too much voltage does to a lamp's light and life; and (derived) that a string with one lamp fewer shines brighter.

What is measured is the engine's :func:`series_parallel.figures`, which the browser port (``simulate/lightstring.ts``) is held to. Three
tolerances are the difference to a source's round words and are not to be tightened: 4.5 % for the mini-lights, made for 2.5 V where
fifty on 120 V get 2.4; 7.5 % for the light, which "doubles"; 8.5 % for the life, "reduced by 95 %".
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import series_parallel as engine

_FOUR = Source(
    cite="Wikipedia, “Series and parallel circuits”",
    url="https://en.wikipedia.org/wiki/Series_and_parallel_circuits",
    quote="If the four light bulbs are connected in series, the same current flows through all of them and the voltage drop is 3 volts "
    "across each bulb, which may not be sufficient to make them glow.",
)
_TWENTY = Source(
    cite="US patent 4,340,841, “Internal shunt for series connected lamps” (filed 1980)",
    url="https://patents.google.com/patent/US4340841A/en",
    quote="the voltage on the shunt member is approximately the nominal voltage of the lamp, that is, 6 volts for a 20-lamp string.",
)
_MINI = Source(
    cite="Wikipedia, “Holiday lighting technology”",
    url="https://en.wikipedia.org/wiki/Holiday_lighting_technology",
    quote="Incandescent miniatures now usually come in sets of 50 or 100 (which contains two circuits of 50) 2.5 V 170 mA bulbs",
)
_FIFTH = Source(
    cite="Wikipedia (German), “Glühlampe”, Lebensdauer",
    url="https://de.wikipedia.org/wiki/Gl%C3%BChlampe",
    quote="Wie das Diagramm zeigt, verdoppelt sich die Helligkeit, wenn man die Betriebsspannung um 20 % erhöht. Gleichzeitig reduziert "
    "sich die Lebensdauer um 95 %.",
)
_POWERS = Source(
    cite="Wikipedia, “Incandescent light bulb”, Light output and lifetime, after Fink and Beaty, Standard Handbook for Electrical "
    "Engineers (1978)",
    url="https://en.wikipedia.org/wiki/Incandescent_light_bulb",
    quote="Light output is approximately proportional to V 3.4",
)

_BATTERY = engine.Setup(supply_v=12.0, lamps=4, failed=0)
_PATENT = engine.Setup(supply_v=120.0, failed=0)
#: 2.5 V times 0.17 A.
_MINIS = engine.Setup(supply_v=120.0, lamps=50, failed=0, lamp_w=0.425)
#: Two of twelve burnt out: the ten left get a fifth more.
_MORE = engine.Setup(lamps=12, failed=2)
_PAGE = engine.Setup()

CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="V",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_BATTERY).lamp_v,
        tolerance=1e-9,
        sources=(_FOUR,),
        setting=asdict(_BATTERY),
    ),
    Case(
        key="twenty",
        unit="V",
        expected=lambda: 6.0,
        measured=lambda: engine.figures(_PATENT).lamp_v,
        tolerance=1e-9,
        sources=(_TWENTY,),
        setting=asdict(_PATENT),
    ),
    Case(
        key="mini",
        unit="A",
        expected=lambda: 0.17,
        measured=lambda: engine.figures(_MINIS).whole_a,
        tolerance=0.045,
        sources=(_MINI,),
        setting=asdict(_MINIS),
    ),
    Case(
        key="brighter",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_MORE).light,
        tolerance=0.075,
        sources=(_FIFTH,),
        setting=asdict(_MORE),
    ),
    Case(
        key="shorter",
        unit="",
        expected=lambda: 0.05,
        measured=lambda: engine.figures(_MORE).life,
        tolerance=0.085,
        sources=(_FIFTH,),
        setting=asdict(_MORE),
    ),
    Case(
        key="whole",
        unit="",
        expected=lambda: (20 / 19) ** 2.4,
        measured=lambda: engine.figures(_PAGE).string_light,
        tolerance=1e-9,
        sources=(_POWERS,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
