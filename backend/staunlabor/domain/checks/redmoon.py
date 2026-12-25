"""Every sunset on the moon, checked: how far the air bends a ray that grazes the ground and how much air it crosses; how
low the rays run that light a place half a degree from the shadow's axis; the red left in the shadow's middle against
Mallama's model; the black of an earth without air; and the air crossed by the ray to the middle, from its bend alone
(derived).

The task named three articles of Wikipedia. "Lunar eclipse" and "Danjon scale" have no formula for the colour, so the numbers
come from two papers on arXiv, read there: García Muñoz and others, *Glancing views of the Earth* (1206.4344), and Mallama,
*Lunar Eclipse Phenomena: Modeled and Explained* (2112.08966). Both are models too, not measurements; Mallama compares his
with the brightness observed at eclipses. García Muñoz and Pallé's *Lunar eclipse theory revisited* (2011), from which the
first quotes, was not open and was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lunar_eclipse_colour as engine

_URL_GLANCING = "https://arxiv.org/abs/1206.4344"
_GLANCING = (
    "A. García Muñoz and others, “Glancing views of the Earth. From a lunar eclipse to an exoplanetary transit” (2012)"
)
_URL_MALLAMA = "https://arxiv.org/abs/2112.08966"
_MALLAMA = "A. Mallama, “Lunar Eclipse Phenomena: Modeled and Explained” (2022)"

_BEND = Source(
    cite=f"{_GLANCING}, on the earth in transit",
    url=_URL_GLANCING,
    quote="Sunlight rays crossing the atmosphere and having their closest approach to the Earth’s surface at a tangent "
    "altitude htan are approximately refracted by an angle αrefr ∼(n(htan)−1)×(2πRp/H)^1/2 (Baum & Code 1953; Seager & "
    "Sasselov 2000). For a terrestrial radius Rp ∼6377 km, a constant scale height H∼8 km and a typical refractivity at "
    "sea level in the optical n(htan=0)−1∼2.8×10−4, the end-to-end refracted angle estimated from the above equation is "
    "αrefr ∼1.14◦.",
)
_HEIGHTS = Source(
    cite=f"{_GLANCING}, on the eclipse of 16 August 2008",
    url=_URL_GLANCING,
    quote="For e∼0.5◦ (still in the umbra), the range of altitudes of closest approach is ∼4–16 km, and for e∼0.7◦ (at "
    "the umbra/penumbra edge) it is ∼8–65 km.",
)
_HORIZON = Source(
    cite="Wikipedia, “Air mass (astronomy)”, introduction",
    url="https://en.wikipedia.org/wiki/Air_mass_(astronomy)",
    quote="So, by definition, the relative air mass at the zenith is 1. Air mass increases as the angle between the source "
    "and the zenith increases, reaching a value of approximately 38 at the horizon.",
)
_TWICE = Source(
    cite=f"{_MALLAMA}, §3.1",
    url=_URL_MALLAMA,
    quote="Since a ray of light that just grazes sea level on its way to an eclipsed Moon travels twice as far through the "
    "atmosphere as the setting Sun ray, it is refracted by 70'.",
)
_RED = Source(
    cite=f"{_MALLAMA}, §4 and table B.1, the shadow's middle (position 1.000)",
    url=_URL_MALLAMA,
    quote="Red light is down by 11 magnitudes, or 20,000 times. … [Shadow Pos'n] 1.000 [Magnitudes lost: Blue] 22.24 "
    "[Green] 15.44 [Red] 11.02 [IR] 8.02",
)
_AIRLESS = Source(
    cite="Wikipedia, “Lunar eclipse”, on the total eclipse",
    url="https://en.wikipedia.org/wiki/Lunar_eclipse",
    quote="The Moon does not completely darken as it passes through the umbra because of the refraction of sunlight by "
    "Earth's atmosphere into the shadow cone; if Earth had no atmosphere, the Moon would be completely dark during the "
    "eclipse.",
)

#: The numbers written out again by hand, km: the earth's radius, the moon's and the sun's distance; the refractivity.
_R = 6371.0
_D = 384_400.0
_DS = 149_597_870.7
_N = 2.8e-4


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's clear air, the moon in the middle of the shadow, and what the case changes."""
    return {"air": "with", "dust": 0.0, "cloud_km": 0.0, "miss_arcmin": 0.0, "hours": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="bend",
        unit="°",
        # 2.8e-4 · √(2π · 6377/8) = 0.0198 rad = 1.14°.
        expected=lambda: 1.14,
        measured=lambda: math.degrees(engine.bend_rad(0.0)),
        # The source rounds to three figures.
        tolerance=0.005,
        sources=(_BEND,),
        setting=_setting(),
    ),
    Case(
        key="horizon",
        unit="",
        # In to the ground and out again: twice the setting sun's 38.
        expected=lambda: 2 * 38.0,
        measured=lambda: engine.air_masses(0.0),
        # The real air is not the model's one temperature: 70.7 against 76.
        tolerance=0.08,
        sources=(_HORIZON, _TWICE),
        setting=_setting(),
    ),
    Case(
        key="height",
        unit="km",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(engine.Eclipse(miss_arcmin=30.0)).lowest_km,
        # The source gives whole kilometres, "∼4", from an air with real temperatures: 3.65.
        tolerance=0.1,
        sources=(_HEIGHTS,),
        setting=_setting(miss_arcmin=30.0),
    ),
    Case(
        key="red",
        unit="mag",
        expected=lambda: 11.02,
        measured=lambda: -2.5 * math.log10(engine.figures(engine.Eclipse(miss_arcmin=0.0)).middle.red),
        # Another model, with other air: 10.2 against 11.0, twice as much light.
        tolerance=0.1,
        sources=(_RED,),
        setting=_setting(),
    ),
    Case(
        key="airless",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Eclipse(there=False, miss_arcmin=0.0)).moon_bright,
        tolerance=1e-12,
        sources=(_AIRLESS,),
        setting=_setting(air="without"),
    ),
    Case(
        key="deep",
        unit="",
        # The way from the edge to the middle, R/D + R/D_s = 0.016617 rad, over 2.8e-4: 59.34 times the air overhead.
        expected=lambda: (_R / _D + _R / _DS) / _N,
        measured=lambda: engine.figures(engine.Eclipse(miss_arcmin=0.0)).ray_masses,
        # By hand the ray's own height, 1.4 km of 6371, is left out.
        tolerance=5e-4,
        sources=(_BEND,),
        derived=True,
        setting=_setting(),
    ),
)
