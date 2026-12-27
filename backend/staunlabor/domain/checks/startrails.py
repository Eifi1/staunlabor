"""Circles round the pole star, checked: the pole's height from 35 degrees south, against the latitude; a turn in three
hours, against the sidereal day; the length of a trail at 60 degrees from the celestial equator, against the cosine of that angle;
the latitude from which Vega never sets; how steeply the celestial equator meets the horizon; and how long Vega is up over
47 degrees, from the sunrise equation (derived).

Everything here is a closed form; what is measured is the engine's :func:`figures`, the numbers the page
shows. The expected values are the sources' sentences worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_trails as engine

_CIRCUMPOLAR = "https://en.wikipedia.org/wiki/Circumpolar_star"

_POLE = Source(
    cite="Wikipedia, “Circumpolar star”, §Definition",
    url=_CIRCUMPOLAR,
    quote="Since the altitude of the north or south celestial pole (whichever is visible) equals the absolute value of "
    "the observer's latitude, any star whose angular distance from the visible celestial pole is less than the absolute "
    "latitude will be circumpolar. For example, if the observer's latitude is 50° N, any star will be circumpolar if it "
    "is less than 50° from the north celestial pole. If the observer's latitude is 35° S, then all stars within 35° of "
    "the south celestial pole are circumpolar.",
)
_DAY = Source(
    cite="Wikipedia, “Sidereal time”",
    url="https://en.wikipedia.org/wiki/Sidereal_time",
    quote="A sidereal day on Earth is approximately 86164.0905 seconds (23 h 56 min 4.0905 s or 23.9344696 h).",
)
_SPEED = Source(
    cite="Wikipedia, “Diurnal motion”, §Apparent speed",
    url="https://en.wikipedia.org/wiki/Diurnal_motion",
    quote="Thus, the speed of the diurnal motion of a celestial object equals this cosine times 15° per hour, 15 "
    "arcminutes per minute, or 15 arcseconds per second.",
)
_VEGA = Source(
    cite="Wikipedia, “Circumpolar star”, §Definition",
    url=_CIRCUMPOLAR,
    quote="Vega (+38° 47′) is technically circumpolar north of latitude 51° 13′ N (just south of London)",
)
_TILT = Source(
    cite="Wikipedia, “Star trail”, §Earth's rotation",
    url="https://en.wikipedia.org/wiki/Star_trail",
    quote="Aiming the camera eastward or westward shows straight streaks on the celestial equator, which is tilted at "
    "angle with respect to the horizon. The angular measure of this tilt depends on the photographer's latitude (L), and "
    "is equal to 90° − L.",
)
_SUNRISE = Source(
    cite="Wikipedia, “Sunrise equation”",
    url="https://en.wikipedia.org/wiki/Sunrise_equation",
    quote="The time at which a celestial object crosses the horizon can be calculated by converting its coordinates from "
    "the equatorial coordinate system to the horizontal coordinate system, and then solving the equation for an altitude "
    "of zero. We then obtain cos H₀ = −tan φ tan δ",
)

#: Vega's declination, 38° 47′; the sidereal day in seconds; both written out again from the sources.
_VEGA_DEG = 38 + 47 / 60
_DAY_S = 86_164.0905


def _setting(latitude_deg: float, open_h: float, declination_deg: float) -> dict[str, float | str]:
    return {"latitude_deg": latitude_deg, "open_h": open_h, "declination_deg": declination_deg}


def _figures(latitude_deg: float, open_h: float, declination_deg: float) -> engine.WatchFigures:
    return engine.figures(engine.Watch(latitude_deg, open_h, declination_deg))


CASES: tuple[Case, ...] = (
    Case(
        key="pole",
        unit="°",
        expected=lambda: 35.0,
        # The pole is the middle of a circle that never sets: half the sum of its highest and its lowest place.
        measured=lambda: (_figures(-35.0, 6.0, -55.0).highest_deg + _figures(-35.0, 6.0, -55.0).lowest_deg) / 2,
        tolerance=1e-9,
        sources=(_POLE,),
        setting=_setting(-35.0, 6.0, -55.0),
    ),
    Case(
        key="turn",
        unit="°",
        # 3 h · 3600 s · 360° / 86164.0905 s = 45.12°.
        expected=lambda: 3 * 3600 * 360 / _DAY_S,
        measured=lambda: _figures(47.0, 3.0, 0.0).turned_deg,
        # The source rounds the hours to seven decimals.
        tolerance=1e-7,
        sources=(_DAY,),
        setting=_setting(47.0, 3.0, 0.0),
    ),
    Case(
        key="trail",
        unit="°",
        # Two hours at 15° an hour and half of it at 60°: 15°.
        expected=lambda: 2 * 15 * math.cos(math.radians(60)),
        measured=lambda: _figures(47.0, 2.0, 60.0).trail_deg,
        # The source's 15° an hour is rounded: 360° in 23.934 h are 15.041°, 0.27 % more.
        tolerance=0.003,
        sources=(_SPEED,),
        setting=_setting(47.0, 2.0, 60.0),
    ),
    Case(
        key="vega",
        unit="°",
        expected=lambda: 51 + 13 / 60,
        measured=lambda: _figures(52.0, 6.0, _VEGA_DEG).never_sets_deg,
        tolerance=1e-9,
        sources=(_VEGA,),
        setting=_setting(52.0, 6.0, _VEGA_DEG),
    ),
    Case(
        key="tilt",
        unit="°",
        expected=lambda: 90.0 - 47.0,
        measured=lambda: _figures(47.0, 6.0, 0.0).steep_deg or 0.0,
        tolerance=1e-9,
        sources=(_TILT,),
        setting=_setting(47.0, 6.0, 0.0),
    ),
    Case(
        key="up",
        unit="h",
        # cos H₀ = −tan 47° · tan 38.783°: H₀ = 149.5°; twice that at 15.041° an hour is 19.88 h.
        expected=lambda: (
            2
            * math.degrees(math.acos(-math.tan(math.radians(47)) * math.tan(math.radians(_VEGA_DEG))))
            / (360 / (_DAY_S / 3600))
        ),
        measured=lambda: _figures(47.0, 12.0, _VEGA_DEG).up_h,
        tolerance=1e-7,
        sources=(_SUNRISE, _DAY),
        derived=True,
        setting=_setting(47.0, 12.0, _VEGA_DEG),
    ),
)
