"""The highest possible mountain, checked: Melosh's eight kilometres for the Earth and fifty for the Moon, Olympus Mons as it was measured, the
size from which asteroids are round, and by hand from the sources' numbers the stress under thirty kilometres and Mars against the Earth.

Read on 2026-12-28: chapter 3 of H. J. Melosh's *Planetary Surface Processes* (2011), C. H. Lineweaver and M. Norman's preprint of 2010, NASA's
fact sheets, Wikipedia's list of the tallest mountains.

Olympus Mons is what a volcano has come to, not what rock can bear: that it stands near the limit supports the estimate, it does not prove it.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mountain_height_limit as engine

_MELOSH_CITE = "H. J. Melosh, Planetary Surface Processes, Cambridge University Press (2011), chapter 3, “Strength versus gravity”, § 3.3.3"
_MELOSH_URL = "https://doi.org/10.1017/CBO9780511977848.004"
_EARTH = Source(
    cite=_MELOSH_CITE,
    url=_MELOSH_URL,
    quote="taking Y ≈ 100 MPa, which is about the crushing strength of granite, we see that the earth can support abut 8 km of topography",
)
_MOON = Source(
    cite=_MELOSH_CITE,
    url=_MELOSH_URL,
    quote="if Y is the same for all the terrestrial planets, we should expect 8 km high mountains on Venus, 24 km high mountains on Mars and "
    "50 km high mountains on the Moon.",
)
_THEOREM = Source(
    cite="H. J. Melosh, Planetary Surface Processes, Cambridge University Press (2011), § 3.3.2",
    url=_MELOSH_URL,
    quote="Jeffreys’ Theorem: The minimum stress difference required to support a surface load of ρgh is (1/2 to 1/3) ρgh.",
)
_OLYMPUS = Source(
    cite="Wikipedia, “List of tallest mountains in the Solar System”",
    url="https://en.wikipedia.org/wiki/List_of_tallest_mountains_in_the_Solar_System",
    quote="The Solar System's tallest mountain is possibly the Olympus Mons on Mars with an altitude of 21.9 to 26 km.",
)
_NASA = Source(
    cite="NASA, NSSDCA, “Mars Fact Sheet”, columns Mars and Earth",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
    quote="Surface gravity (mean) (m/s2) 3.73 9.82",
)
_ROUND = Source(
    cite="C. H. Lineweaver, M. Norman, “The Potato Radius: a Lower Minimum Size for Dwarf Planets” (2010), Fig. 2",
    url="https://arxiv.org/abs/1004.1091",
    quote="The potato-to-sphere transition occurs when the mean radius of an asteroid is ~ 300 km and when the mean radius of an icy moon is "
    "~ 200 km.",
)
_WARM = Source(
    cite="C. H. Lineweaver, M. Norman, “The Potato Radius: a Lower Minimum Size for Dwarf Planets” (2010), before Eq. 6",
    url="https://arxiv.org/abs/1004.1091",
    quote="The compressive strength (= pressure needed to make material plastically deform) of the typical silicate mantle of a rocky body "
    "such as an asteroid is σy ~ 10 MPa.",
)


def _setting(s: engine.Setup) -> dict[str, float]:
    return {"height": s.height, "gravity": s.gravity, "strength": s.strength}


_GRANITE = engine.Setup(height=7.5)
_ON_THE_MOON = engine.Setup(height=45.0, gravity=1.62)
_ON_MARS = engine.Setup(height=21.9, gravity=3.73)
_WARM_ROCK = engine.Setup(height=1.0, strength=10.0)
_THIRTY = engine.Setup(height=30.0)
_MARS = engine.Setup(height=15.0, gravity=3.73)

CASES: tuple[Case, ...] = (
    Case(
        key="granite",
        unit="km",
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_GRANITE).limit_km,
        # Melosh rounds, and reckons with a mean density and radius that make gravity 9.2 m/s².
        tolerance=0.08,
        sources=(_EARTH, _NASA),
        setting=_setting(_GRANITE),
    ),
    Case(
        key="moon",
        unit="km",
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_ON_THE_MOON).limit_km,
        # A round number of the source's, scaled from its Earth.
        tolerance=0.1,
        sources=(_MOON,),
        setting=_setting(_ON_THE_MOON),
    ),
    Case(
        key="olympus",
        unit="km",
        expected=lambda: 21.9,
        measured=lambda: engine.figures(_ON_MARS).limit_km,
        # A measured mountain against an estimate; its foot alone leaves 21.9 to 26 km.
        tolerance=0.15,
        sources=(_OLYMPUS, _NASA),
        setting=_setting(_ON_MARS),
    ),
    Case(
        key="round",
        unit="km",
        expected=lambda: 300.0,
        measured=lambda: engine.figures(_WARM_ROCK).round_km,
        # “~ 300 km”, read off the pictures of ten asteroids.
        tolerance=0.1,
        sources=(_ROUND, _WARM),
        setting=_setting(_WARM_ROCK),
    ),
    Case(
        key="thirty",
        unit="MPa",
        expected=lambda: 0.5 * 2700 * 9.82 * 30000 / 1e6,
        measured=lambda: engine.figures(_THIRTY).stress_mpa,
        tolerance=1e-6,
        sources=(_THEOREM, _NASA),
        setting=_setting(_THIRTY),
        derived=True,
    ),
    Case(
        key="mars",
        unit="",
        expected=lambda: 9.82 / 3.73,
        measured=lambda: engine.figures(_MARS).times_earth,
        tolerance=1e-6,
        sources=(_NASA,),
        setting=_setting(_MARS),
        derived=True,
    ),
)
