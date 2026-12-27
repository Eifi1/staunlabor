"""The Sun brought down to the sea, checked: Bowditch's two mirrors, his noon sight of 16 May 1995 worked through and his dip,
an observer of Wikipedia's at the equinox, the four seconds that make a mile, and the same four seconds at 60° north (derived).

What is measured is the engine's :func:`sextant_sight.figures`, which the browser port (``simulate/sextant.ts``) is held to.
Bowditch's text and his table differ in the noon sight (45 and 48 feet, 19° 19.3' and 19° 09.2'); the table is the one that adds
up to his latitude, and it is taken.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sextant_sight as engine

_FOOT_M = 0.3048
_BOWDITCH = "The American Practical Navigator (“Bowditch”), edition of 2002, on Wikisource"
_URL = "https://en.wikisource.org/wiki/The_American_Practical_Navigator"

_MIRRORS = Source(
    cite=f"{_BOWDITCH}, article 1601",
    url=f"{_URL}/Chapter_16",
    quote="The angle between the first and final directions of a ray of light that has undergone double reflection in the same "
    "plane is twice the angle the two reflecting surfaces make with each other",
)
_ARC = Source(
    cite=f"{_BOWDITCH}, article 1600",
    url=f"{_URL}/Chapter_16",
    quote="only if its arc was 60° in length, or 1/6 of a circle, permitting measurement of angles from 0° to 120°.",
)
_NOON = Source(
    cite=f"{_BOWDITCH}, article 2010, the table: index correction +2.1', dip (48 ft) -6.7', altitude correction +15.6', true "
    "declination N 19° 09.2', latitude 39° 42.2'",
    url=f"{_URL}/Chapter_20",
    quote="The sextant altitude at LAN is 69° 16.0'. The index correction is +2.1'",
)
_DIP = Source(
    cite=f"{_BOWDITCH}, article 2007, the table: “Dip Correction (18 ft)” −4.1'",
    url=f"{_URL}/Chapter_20",
    quote="The navigator has a height of eye of 18 feet",
)
_OBSERVER = Source(
    cite="Wikipedia, “Meridian altitude”",
    url="https://en.wikipedia.org/wiki/Meridian_altitude",
    quote="His measured altitude would be 70°, and subtracting this from 90° gives a 20° zenith distance, which in turn is his "
    "latitude.",
)
_SECONDS = Source(
    cite="Wikipedia, “Celestial navigation”",
    url="https://en.wikipedia.org/wiki/Celestial_navigation",
    quote="every four seconds of time source (commonly a chronometer or, in aircraft, an accurate “hack watch”) error can lead "
    "to a positional error of one nautical mile.",
)

_WIDE = engine.Sight(reading_deg=120.0)
#: The reading with the index correction already added: 69° 18.1'.
_MAY = engine.Sight(39 + 42.2 / 60, -(157 + 25.2 / 60), 19 + 9.2 / 60, 48 * _FOOT_M, 69 + 18.1 / 60)
_JUNE = engine.Sight(eye_m=18 * _FOOT_M)
_EQUINOX = engine.Sight(latitude_deg=20.0, declination_deg=0.0, reading_deg=70.0)
_EQUATOR = engine.Sight(latitude_deg=0.0, reading_deg=80.0, clock_s=4.0)
_SIXTY = engine.Sight(latitude_deg=60.0, clock_s=4.0)

CASES: tuple[Case, ...] = (
    Case(
        key="mirrors",
        unit="°",
        expected=lambda: 120.0,
        # What stands on the horizon is seen this far below it once the arm is turned.
        measured=lambda: -engine.image_deg(0.0, engine.figures(_WIDE).arm_deg),
        tolerance=1e-9,
        sources=(_MIRRORS, _ARC),
        setting=asdict(_WIDE),
    ),
    Case(
        key="noon",
        unit="°",
        expected=lambda: 39 + 42.2 / 60,
        measured=lambda: engine.figures(_MAY).found_latitude_deg,
        # A tenth of a minute, as far as the table goes.
        tolerance=5e-5,
        sources=(_NOON,),
        setting=asdict(_MAY),
    ),
    Case(
        key="dip",
        unit="′",
        expected=lambda: 4.1,
        measured=lambda: engine.figures(_JUNE).dip_min,
        # The table is rounded to a tenth of a minute.
        tolerance=0.0125,
        sources=(_DIP,),
        setting=asdict(_JUNE),
    ),
    Case(
        key="equinox",
        unit="°",
        expected=lambda: 70.0,
        measured=lambda: engine.figures(_EQUINOX).altitude_deg,
        tolerance=1e-9,
        sources=(_OBSERVER,),
        setting=asdict(_EQUINOX),
    ),
    Case(
        key="seconds",
        unit="nmi",
        expected=lambda: 1.0,
        measured=lambda: -engine.figures(_EQUATOR).east_miles,
        tolerance=1e-9,
        sources=(_SECONDS,),
        setting=asdict(_EQUATOR),
    ),
    Case(
        key="sixty",
        unit="nmi",
        expected=lambda: 0.5,
        measured=lambda: -engine.figures(_SIXTY).east_miles,
        tolerance=1e-9,
        sources=(_SECONDS,),
        derived=True,
        setting=asdict(_SIXTY),
    ),
)
