"""The Sun brought down to the sea (the page ``sextant``): a sextant at noon, and the ship's place from it and a clock.

**The two mirrors** (:func:`image_deg`). The eye looks along a fixed line at the horizon. The horizon mirror stands in that line,
the index mirror sits on the arm. Light from the Sun meets the index mirror, then the horizon mirror, then the eye; here the
direction is reflected in both, one after the other. Out comes the direction it had, turned by twice the angle between the mirrors
(N. Bowditch, *American Practical Navigator*, art. 1601), so the scale on the sixth of a circle is written from 0° to 120°.

**The noon sight.** At true noon the Sun stands ``90° − |φ − δ|`` high, ``φ`` the ship's latitude and ``δ`` the latitude over which
the Sun stands overhead, which the almanac gives. The sextant measures from the visible horizon to the Sun's lower edge. Three
corrections make the height of its middle out of that: the horizon lies ``1.75′·√H`` below the level at an eye ``H`` metres up
(A. T. Young, SDSU, after the Explanatory Supplement), the air lifts the Sun by Bennett's ``cot(h + 7.31/(h + 4.4))`` minutes, and
its middle is half its width, 16′, above its edge. Then ``φ = δ ± (90° − h)``, plus while the Sun stands in the south.

**The clock.** The earth turns 15° an hour, so noon comes at ``12 h − λ/15`` by Greenwich's sundial time. A clock that is wrong by
four seconds puts the ship one minute of arc east or west, a nautical mile at the equator and ``cos φ`` of it elsewhere.

**What it leaves out.** The earth is a ball on which a minute of arc is 1852 m (really 1843 to 1862 m along a meridian); the Sun's
half width is 16′ all year; its parallax, under 0.15′; the ship's own way; an instrument out of adjustment; heat, cold and pressure
in the air, which move the horizon most; the difference between sundial time and an even clock (the page ``analemma``), which the
clock here has already taken off; and that the moment of noon is hard to see, since the Sun hangs at its highest for minutes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The horizon's dip, minutes of arc for the root of a metre.
DIP_MIN = 1.75
#: The Sun's half width, minutes of arc.
HALF_SUN_MIN = 16.0
#: Bennett's two numbers for the refraction.
BENNETT = (7.31, 4.4)
#: The earth's turn in an hour.
DEG_PER_HOUR = 15.0
#: A nautical mile, km.
MILE_KM = 1.852
#: What navigators manage at sea under fair conditions, nautical miles (Wikipedia, "Celestial navigation").
PRACTICE_MILES = 1.5
#: How far the horizon mirror leans, degrees: any angle does, only the angle between the mirrors counts.
HORIZON_MIRROR_DEG = 65.0
#: The bounds: the noon Sun is always up between them.
LATITUDE_DEG = (-60.0, 60.0)
LONGITUDE_DEG = (-180.0, 180.0)
DECLINATION_DEG = (-23.44, 23.44)
EYE_M = (0.0, 30.0)
READING_DEG = (0.0, 120.0)
CLOCK_S = (-120.0, 120.0)
#: How often the bracket round the Sun's apparent height is halved.
HALVINGS = 60


@dataclass(frozen=True)
class Sight:
    """Where the ship is, where the Sun stands overhead, and how the visitor has set sextant and clock."""

    #: φ, north positive.
    latitude_deg: float = 40.0
    #: λ, east positive.
    longitude_deg: float = -30.0
    #: δ, north positive.
    declination_deg: float = 10.0
    #: The eye above the water.
    eye_m: float = 3.0
    #: What the scale and the drum read, together.
    reading_deg: float = 40.0
    #: How far the clock is ahead, seconds.
    clock_s: float = 0.0

    def __post_init__(self) -> None:
        _within("the ship's latitude", self.latitude_deg, LATITUDE_DEG)
        _within("the ship's longitude", self.longitude_deg, LONGITUDE_DEG)
        _within("the Sun's declination", self.declination_deg, DECLINATION_DEG)
        _within("the eye's height", self.eye_m, EYE_M)
        _within("the reading", self.reading_deg, READING_DEG)
        _within("the clock's error", self.clock_s, CLOCK_S)


@dataclass(frozen=True)
class SightFigures:
    """What the sextant shows and what follows from its reading."""

    #: The Sun's middle over the true level, the reading at which its lower edge touches the visible horizon, and
    #: the same as the drum can be set, to a tenth of a minute.
    altitude_deg: float
    touch_deg: float
    drum_deg: float
    #: How far the arm is turned.
    arm_deg: float
    #: The Sun's lower edge in the telescope, minutes of arc over the horizon.
    image_min: float
    #: The three corrections at this reading, as sizes.
    dip_min: float
    refraction_min: float
    half_sun_min: float
    #: The height worked out from the reading, its distance from overhead, and the latitude.
    observed_deg: float
    zenith_deg: float
    found_latitude_deg: float
    #: Greenwich's time as the clock shows it at the ship's noon, and the longitude from it.
    clock_h: float
    found_longitude_deg: float
    #: How far off the place is: north, east, and altogether, nautical miles.
    north_miles: float
    east_miles: float
    off_miles: float
    off_km: float
    #: Whether that is as good as navigators manage at sea.
    as_at_sea: bool
    #: What leaving out the three corrections would cost, nautical miles.
    uncorrected_miles: float


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    low, high = bounds
    if not low <= value <= high:
        raise ValueError(f"{name} is from {low:g} to {high:g}")


def image_deg(altitude_deg: float, arm_deg: float) -> float:
    """How high over the line of sight an object ``altitude_deg`` above it is seen after both mirrors, the arm turned by ``arm_deg``:
    a direction is reflected in a line at ``m`` as ``2m − θ``."""
    after_index = 2 * (HORIZON_MIRROR_DEG + arm_deg) - altitude_deg
    return 2 * HORIZON_MIRROR_DEG - after_index


def refraction_min(apparent_deg: float) -> float:
    """Bennett's refraction, minutes of arc, at a height as seen."""
    return 1 / math.tan(math.radians(apparent_deg + BENNETT[0] / (apparent_deg + BENNETT[1])))


def _apparent_deg(edge_deg: float) -> float:
    """The height at which the air shows an edge that stands ``edge_deg`` high: Bennett's formula turned round by halving."""
    low, high = edge_deg - 0.1, edge_deg + 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle - refraction_min(middle) / 60 < edge_deg:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(sight: Sight) -> SightFigures:
    """What the telescope shows, and the place that follows from reading and clock."""
    latitude, declination = sight.latitude_deg, sight.declination_deg
    side = 1.0 if latitude >= declination else -1.0
    altitude = 90 - abs(latitude - declination)
    dip = DIP_MIN * math.sqrt(sight.eye_m)
    touch = _apparent_deg(altitude - HALF_SUN_MIN / 60) + dip / 60
    arm = sight.reading_deg / 2

    apparent = sight.reading_deg - dip / 60
    refraction = refraction_min(apparent)
    observed = apparent + (HALF_SUN_MIN - refraction) / 60
    zenith = 90 - observed
    found = declination + side * zenith
    north = 60 * (found - latitude)

    clock = (12 - sight.longitude_deg / DEG_PER_HOUR + sight.clock_s / 3600) % 24
    # A clock that is ahead puts the ship too far west.
    turned = 0.0 - sight.clock_s / 3600 * DEG_PER_HOUR
    east = 60 * turned * math.cos(math.radians(latitude))
    off = math.hypot(north, east)
    return SightFigures(
        altitude_deg=altitude,
        touch_deg=touch,
        drum_deg=math.floor(600 * touch + 0.5) / 600,
        arm_deg=arm,
        image_min=60 * image_deg(touch, arm),
        dip_min=dip,
        refraction_min=refraction,
        half_sun_min=HALF_SUN_MIN,
        observed_deg=observed,
        zenith_deg=zenith,
        found_latitude_deg=found,
        clock_h=clock,
        found_longitude_deg=(sight.longitude_deg + turned + 180) % 360 - 180,
        north_miles=north,
        east_miles=east,
        off_miles=off,
        off_km=MILE_KM * off,
        as_at_sea=off <= PRACTICE_MILES,
        uncorrected_miles=abs(HALF_SUN_MIN - refraction - dip),
    )
