"""The planet that turns back, checked: how often the earth overtakes Mars; the
standstill's angle and the length of the way back on circles; and, on Kepler's
ellipses, the loop of 2027 against an almanac: the hour of the opposition, the
nearest approach, and how far Mars goes back among the stars.

The task's references were written from memory. JPL's page holds the elements
the engine uses. "Opposition of Mars" is no article of Wikipedia's but leads to
"Mars", read instead; the almanac is J. D. Beish's page for the Association of
Lunar and Planetary Observers, its days of standstill the same as those of
in-the-sky.org. Cambridge's almanac ("Turn Left at Orion") answered 403 and was
left alone.

The page draws the browser port (``simulate/retrograde.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' numbers,
or their formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import retrograde_loop as engine

_ALPO = "J. D. Beish, “The 2026-2027 Aphelic Apparition of Mars”, Association of Lunar and Planetary Observers"
_URL_ALPO = "https://alpo-astronomy.org/jbeish/2027_MARS.htm"

_PERIOD = Source(
    cite="Wikipedia, “Mars”, §Orbital motion",
    url="https://en.wikipedia.org/wiki/Mars",
    quote="Mars has its closest approach to Earth (opposition) in a synodic period of 779.94 days.",
)
_STATION = Source(
    cite="J. B. Tatum, Celestial Mechanics, ch. 8 “Planetary Motions”, § 8.4, eq. (8.4.5)",
    url="https://www.astro.uvic.ca/~tatum/celmechs/celm8.pdf",
    quote="we find that the planet is at a stationary point when its angular distance from the opposition point is "
    "given by tan ε = a/√(1 + a).",
)
_TABLE = Source(
    cite="Wikipedia, “Apparent retrograde motion”, table “Planetary retrograde constants”",
    url="https://en.wikipedia.org/wiki/Apparent_retrograde_motion",
    quote="Planet; Synodic period (days); Synodic period (mean months); Days in retrogradation … Mars; 780; 25.6; 72",
)
_OPPOSITION = Source(
    cite=_ALPO,
    url=_URL_ALPO,
    quote="Opposition will occur at 1545 UT on February 19, 2027 (65.4° Ls), with an apparent planetary disk diameter "
    "of 13.8 arcsec.",
)
_CLOSEST = Source(
    cite=_ALPO,
    url=_URL_ALPO,
    quote="Closest approach ooccurs at 0014 UT on February 20 (65.5° Ls) with an apparent planetary disk diameter of "
    "13.8’’ at a distance of 0.6779190 astronomical units (AU) or 63,016,511 miles (101,415,244 km).",
)
_BACKWARDS = Source(
    cite=_ALPO,
    url=_URL_ALPO,
    quote="The 2026-2027 Mars apparition begins retrogression, or retrograde motion against the background stars just "
    "over a year after conjunction from January 10, 2027 (47.5° Ls) through April 01, 2027 (83° Ls).",
)
_PLACES = Source(
    cite="D. Ford, “Mars ends retrograde motion”, In-The-Sky.org, table of the apparition",
    url="https://in-the-sky.org/news.php?id=20270401_12_100",
    quote="08 Jan 2027 10h51m40s 11°04'N … 02 Apr 2027 09h36m00s 17°38'N",
)

#: Noon of 1 January 2000 to 0h of 1 January 2027.
_NEW_YEAR_2027 = 9861.5


def _loop() -> engine.Loop:
    return engine.loop_near("mars", engine.EXHIBIT_DAY)


def _longitude(hours: float, degrees: float) -> float:
    """Right ascension and declination to longitude, by the textbook's formula, tilt 23.44°."""
    ra, dec, tilt = math.radians(15 * hours), math.radians(degrees), math.radians(23.44)
    return math.degrees(math.atan2(math.sin(ra) * math.cos(tilt) + math.tan(dec) * math.sin(tilt), math.cos(ra)))


def _setting(day: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Mars, the loop near this day, the clock at it."""
    return {"planet": "mars", "day": day}


CASES: tuple[Case, ...] = (
    Case(
        key="synodic",
        unit="d",
        expected=lambda: 779.94,
        measured=lambda: engine.circles("mars").synodic,
        # Printed to a hundredth of a day.
        tolerance=0.00002,
        sources=(_PERIOD,),
        setting=_setting(9911.0),
    ),
    Case(
        key="standstill",
        unit="°",
        # tan ε = 1.5237 / √2.5237 = 0.9591.
        expected=lambda: math.degrees(math.atan(1.5237 / math.sqrt(2.5237))),
        measured=lambda: engine.circles("mars").at_earth,
        tolerance=0.0001,
        sources=(_STATION,),
        setting=_setting(9871.0),
    ),
    Case(
        key="ten_weeks",
        unit="d",
        expected=lambda: 72.0,
        measured=lambda: engine.circles("mars").lasts,
        # Given in whole days.
        tolerance=0.015,
        sources=(_TABLE,),
        setting=_setting(9871.0),
    ),
    Case(
        key="opposition",
        unit="d",
        # 19 February, 15.45 h: 31 + 18 days and 15.75 hours into the year.
        expected=lambda: 49 + 15.75 / 24,
        measured=lambda: _loop().middle - _NEW_YEAR_2027,
        # The elements hold Mars's longitude to 40″, the earth's to 20″: a minute of arc is 52 minutes
        # of the 0.46° a day by which the earth gains, 0.07 % of 49.7 days.
        tolerance=0.001,
        sources=(_OPPOSITION, _BACKWARDS),
        setting=_setting(9911.0),
    ),
    Case(
        key="nearest",
        unit="au",
        expected=lambda: 0.677919,
        measured=lambda: _loop().nearest_au,
        # The elements hold the distances from the sun to 25 000 km (Mars) and 6000 km (the earth).
        tolerance=0.0004,
        sources=(_CLOSEST,),
        setting=_setting(9911.0),
    ),
    Case(
        key="way_back",
        unit="°",
        # The table's places two days before the first standstill and one after the second.
        expected=lambda: _longitude(10 + 51 / 60 + 40 / 3600, 11 + 4 / 60) - _longitude(9 + 36 / 60, 17 + 38 / 60),
        measured=lambda: _loop().arc,
        # The places are printed to 10 seconds of time, 0.04°, and are days off the standstills.
        tolerance=0.005,
        sources=(_PLACES, _BACKWARDS),
        setting=_setting(9952.0),
    ),
)
