"""Why thunder rolls, checked: the speed of sound at 20 °C and the counting
rule's seconds a mile; a five-kilometre bolt three kilometres away, whose
thunder A. Glassner works out in print; the height under which its lowest piece
falls silent, by his circle against the page's parabola; A. A. Few's 25 km
beyond which none of it is heard; and, worked by hand, the same bolt from 10 km.

The task's references were written from memory. Few's "Thunder" (Scientific
American, 1975) and H. S. Ribner and D. Roy's paper of 1982 were not read; the
first's content is in Few's own chapter of *The Earth's Electrical Environment*
(1986), read in the scan NASA hands out (the publisher's site answered 403 and
was left alone), which cites the second. MeteoSwiss's page of advice could not
be read (its text is not in the page as sent), so the page quotes the US
National Weather Service alone.

The page draws the browser port (``simulate/thunder.ts``), held to this engine
by ``engine-cases.json``. The expected values are the sources' numbers, or
their formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thunder_roll as engine

_FEW = (
    "A. A. Few, Jr., “Acoustic Radiations from Lightning”, in The Earth's Electrical Environment (National Academy "
    "Press, 1986)"
)
_URL_FEW = "https://ntrs.nasa.gov/citations/19870008839"
_GLASSNER = "A. Glassner, “The Digital Ceraunoscope: Synthetic Thunder and Lightning, Part 2”, IEEE CG&A 20(3), 2000"
_URL_GLASSNER = (
    "https://www.glassner.com/wp-content/uploads/2014/04/CG-CGA-PDF-00-05-The-Digital-Ceraunoscope-2-May00.pdf"
)

_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Tables",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="T₂₀ is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s (= 1126.0 ft/s = 1236 km/h = 767.8 mph = "
    "667.2 kn)",
)
_MILE = Source(
    cite="US National Weather Service, “Understanding Lightning: Thunder”",
    url="https://www.weather.gov/safety/lightning-science-thunder",
    quote="Since you see lightning immediately and it takes the sound of thunder about 5 seconds to travel a mile, you "
    "can calculate the distance between you and the lightning.",
)
_PIECES = Source(
    cite="US National Weather Service, “Understanding Lightning: Thunder”",
    url="https://www.weather.gov/safety/lightning-science-thunder",
    quote="When you listen to thunder, you'll first hear the thunder created by that portion of the lightning channel "
    "that is nearest you. As you continue to listen, you'll hear the sound created from the portions of the channel "
    "farther and farther away.",
)
_BOLT = Source(
    cite=f"{_GLASSNER}, p. 94",
    url=_URL_GLASSNER,
    quote="Consider a typical lightning bolt that spans about 5 km from ground to cloud, and an observer about 3 km "
    "away—the distance from the observer to the top of the stroke is about 5.8 km. At the speed of sound (343m per "
    "second), it will take about 8.25 seconds for the acoustic wave at the top of the bolt to reach the listener, so "
    "this is about how long the thunder will last.",
)
_CIRCLE = Source(
    cite=f"{_GLASSNER}, p. 94",
    url=_URL_GLASSNER,
    quote="Normally, the radius of curvature due to refraction in air is about 80 km without wind, though this "
    "decreases to about 55 km during thunderstorms. This means that for a ground observer at a distance of about 3 km "
    "from the stroke, the sounds waves generated for the lowest 82m are inaudible.",
)
_PARABOLA = Source(
    cite=f"{_FEW}, p. 55, eq. (4.8)",
    url=_URL_FEW,
    quote="If we assume no wind, a constant lapse rate (Γ = −∂T/∂z), and ΔT/T₀ ≪ 1 …, then the ray path may be "
    "described as a segment of a parabola l² = (4T₀/Γ)·h.",
)
_REACH = Source(
    cite=f"{_FEW}, p. 56",
    url=_URL_FEW,
    quote="For T₀ = 30 °C, Γ = 9.8 K/km, and h = 5 km we find that l = 25 km; as noted by Fleagle (1949) thunder is "
    "seldom heard beyond 25 km.",
)


def _setting(distance_m: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a flash straight up at this distance."""
    return {"distance_m": distance_m, "cloud_m": 0.0, "seed": engine.EXHIBIT_SEED}


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 343.2,
        measured=engine.sound_ms,
        # Printed to a tenth of a metre a second.
        tolerance=0.0005,
        sources=(_SPEED,),
        setting=_setting(3000.0),
    ),
    Case(
        key="mile",
        unit="s",
        expected=lambda: 5.0,
        # The statute mile, 1609.344 m.
        measured=lambda: 1609.344 / engine.sound_ms(),
        # "About 5 seconds", rounded to the whole second.
        tolerance=0.1,
        sources=(_MILE,),
        setting=_setting(1609.344),
    ),
    Case(
        key="bolt",
        unit="s",
        expected=lambda: 8.25,
        measured=lambda: engine.straight_s(3000.0, 0.0),
        # He takes 343 m/s and lets the lowest 75 m be heard: a thousandth between them.
        tolerance=0.002,
        sources=(_BOLT, _PIECES),
        setting=_setting(3000.0),
    ),
    Case(
        key="lowest",
        unit="m",
        # l²/(2R) = 3000² / (2 · 55 000) = 81.8 m, printed as 82.
        expected=lambda: 82.0,
        measured=lambda: engine.lowest_m(3000.0),
        # Another approximation of the same bending, its radius "about 55 km".
        tolerance=0.1,
        sources=(_CIRCLE, _PARABOLA),
        setting=_setting(3000.0),
    ),
    Case(
        key="silence",
        unit="km",
        expected=lambda: 25.0,
        measured=lambda: engine.reach_m(5000.0) / 1000,
        # He has 30 °C at the ground and rounds 24.9 to whole kilometres; the page's 20 °C take off 1.7 %.
        tolerance=0.03,
        sources=(_REACH, _PARABOLA),
        setting=_setting(25_000.0),
    ),
    Case(
        key="farther",
        unit="s",
        # Heard from 10² · 0.0098 / (4 · 293.15) = 0.8357 km up: (√(10² + 5²) − √(10² + 0.8357²)) km / 343.2 m/s.
        expected=lambda: (math.sqrt(125) - math.sqrt(100 + 0.8357**2)) * 1000 / 343.2,
        measured=lambda: engine.straight_s(10_000.0, 0.0),
        tolerance=0.001,
        sources=(_BOLT, _PARABOLA),
        setting=_setting(10_000.0),
        derived=True,
    ),
)
