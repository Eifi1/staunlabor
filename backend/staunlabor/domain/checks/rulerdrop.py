"""The ruler that falls through the fingers, checked: the time for 20.0 cm against the mean of 2584 students who caught a
falling stick (the 20.0 cm are that mean by free fall, so this holds the reading to the study and not the study to nature);
how far things fall on the Moon in the same time, against its share of the Earth's gravity; and, derived from the
fall's own formulas, half a 50-franc note on the Earth and on the Moon, the ruler's speed at the catch, and a school
ruler's whole length.

Read on 2026-12-25: Caccese and others 2020 (the abstract, by way of Europe PMC; the paper itself stands behind a
check for robots), Wikipedia "Equations for a falling body", "Moon" and "Standard gravity", and the Swiss National Bank's page of
the ninth series. Every expected value is the source's number or its formula worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ruler_drop as engine

_STUDENTS = Source(
    cite="J. B. Caccese and others, “Clinical Reaction-Time Performance Factors in Healthy Collegiate Athletes”, "
    "Journal of Athletic Training 55 (2020) 601–607, abstract",
    url="https://doi.org/10.4085/1062-6050-164-19",
    quote="The overall RTclin was 202.0 ± 25.0 milliseconds.",
)
_FALL = Source(
    cite="Wikipedia, “Equations for a falling body”, the time taken to fall a distance",
    url="https://en.wikipedia.org/wiki/Equations_for_a_falling_body",
    quote="t = √(2d/g)",
)
_SPEED = Source(
    cite="Wikipedia, “Equations for a falling body”, the speed after falling a distance",
    url="https://en.wikipedia.org/wiki/Equations_for_a_falling_body",
    quote="v_i = √(2gd)",
)
_NOTE = Source(
    cite="Swiss National Bank, “Series 9”, the 50-franc note",
    url="https://www.snb.ch/en/the-snb/mandates-goals/cash/series-9",
    quote="Dimensions: 70 x 137 mm",
)
_MOON = Source(
    cite="Wikipedia, “Moon”, surface gravity",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="On average the Moon's surface gravity is 1.62 m/s² (0.1654 g; 5.318 ft/s²), about half of the surface gravity "
    "of Mars and about a sixth of Earth's.",
)
_MOON_BOX = Source(
    cite="Wikipedia, “Moon”, the table at its side",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Surface gravity 1.622 m/s²",
)

_PAGE = engine.Drop()
_THERE = replace(_PAGE, place="moon")
_WHOLE = replace(_PAGE, fell_mm=300.0)
#: Standard gravity, written out again by hand, m/s².
_G = 9.80665


def _setting(d: engine.Drop) -> dict[str, float | str]:
    return {"fell_mm": d.fell_mm, "note_mm": d.note_mm, "place": d.place}


CASES: tuple[Case, ...] = (
    Case(
        key="students",
        unit="ms",
        expected=lambda: 202.0,
        measured=lambda: engine.figures(_PAGE).time_ms,
        # The reading is a round 20.0 cm: half a millimetre is 0.25 ms.
        tolerance=0.0013,
        sources=(_STUDENTS, _FALL),
        setting=_setting(_PAGE),
    ),
    Case(
        key="moon",
        unit="",
        expected=lambda: 0.1654,
        measured=lambda: engine.figures(_THERE).fallen_mm / engine.figures(_PAGE).fallen_mm,
        # The source gives four digits.
        tolerance=0.0003,
        sources=(_MOON,),
        setting=_setting(_THERE),
    ),
    Case(
        key="note",
        unit="ms",
        expected=lambda: 1000 * math.sqrt(0.137 / _G),
        measured=lambda: engine.figures(_PAGE).note_ms,
        tolerance=1e-9,
        sources=(_NOTE, _FALL),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="moon_note",
        unit="ms",
        expected=lambda: 1000 * math.sqrt(0.137 / 1.622),
        measured=lambda: engine.figures(_THERE).note_ms,
        tolerance=1e-9,
        sources=(_NOTE, _MOON_BOX, _FALL),
        setting=_setting(_THERE),
        derived=True,
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: math.sqrt(2 * _G * 0.2),
        measured=lambda: engine.figures(_PAGE).speed_m_s,
        tolerance=1e-9,
        sources=(_SPEED,),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="whole",
        unit="ms",
        expected=lambda: 1000 * math.sqrt(2 * 0.3 / _G),
        measured=lambda: engine.figures(_WHOLE).time_ms,
        tolerance=1e-9,
        sources=(_FALL,),
        setting=_setting(_WHOLE),
        derived=True,
    ),
)
