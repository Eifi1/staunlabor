"""The Sun that has already set, checked: how deep the Sun truly stands as the last of it is seen, against the U.S. Naval
Observatory's 50 minutes of arc; how much the air flattens it, against Wikipedia's 5; the lift at −20 °C, against the correction for
temperature worked by hand; the latitude from which the Sun is seen all night, against Wikipedia's 65° 44′; and how much later the
Sun is seen to set, at the equator from the earth's turning alone and at 60° in midsummer from the sunrise equation (both derived).

The task's references were Wikipedia's "Atmospheric refraction" and "Sunset"; both were read on 2026-12-26. Bennett's paper and
Meeus's book were not, only as the first quotes them. The Observatory's page on the equinoxes has the day "about 7 minutes longer
than the night" at low latitudes; with its own 50′ the day is that much longer than 12 hours, and twice as much longer than the
night, so it is not used here.

The measured side is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import horizon_refraction as engine

_URL_REFRACTION = "https://en.wikipedia.org/wiki/Atmospheric_refraction"
_URL_SUNRISE = "https://en.wikipedia.org/wiki/Sunrise_equation"

_USNO = Source(
    cite="U.S. Naval Observatory, “Rise, Set, and Twilight Definitions”",
    url="https://aa.usno.navy.mil/faq/RST_defs",
    quote="The 50-arcminute geometric depression of the Sun's center used for the computations is obtained by adding the "
    "average apparent radius of the Sun (16 arcminutes) to the average amount of atmospheric refraction at the horizon "
    "(34 arcminutes).",
)
_FLAT = Source(
    cite="Wikipedia, “Atmospheric refraction”, §Astronomical refraction",
    url=_URL_REFRACTION,
    quote="Because atmospheric refraction is nominally 34′ on the horizon, but only 29′ at 0.5° above it, the setting or rising "
    "sun seems to be flattened by about 5′ (about 1/6 of its apparent diameter).",
)
_BENNETT = Source(
    cite="Wikipedia, “Atmospheric refraction”, §Calculating refraction",
    url=_URL_REFRACTION,
    quote="Bennett developed another simple empirical formula for calculating refraction from the apparent altitude which gives "
    "the refraction R in arcminutes: R = cot(ha + 7.31/(ha + 4.4)).",
)
_WEATHER = Source(
    cite="Wikipedia, “Atmospheric refraction”, §Calculating refraction",
    url=_URL_REFRACTION,
    quote="The formulas of Bennet and Sæmundsson assume an atmospheric pressure of 101.0 kPa and a temperature of 10 °C; for "
    "different pressure P and temperature T, refraction calculated from these formulas is multiplied by P/101 · 283/(273 + T)",
)
_MIDNIGHT = Source(
    cite="Wikipedia, “Midnight sun”",
    url="https://en.wikipedia.org/wiki/Midnight_sun",
    quote="This occurs at latitudes ranging from approximately 65°44' to exactly 90° north or south, and does not stop exactly at "
    "the Arctic Circle or the Antarctic Circle, due to refraction.",
)
_SUNRISE = Source(
    cite="Wikipedia, “Sunrise equation”",
    url=_URL_SUNRISE,
    quote="The times of the rising and the setting of the upper solar limb as given in astronomical almanacs correct for this by "
    "using the more general equation: cos H₀ = (sin h₀ − sin φ sin δ)/(cos φ cos δ)",
)

#: Minutes of arc in a radian, the Sun's half width and the earth's tilt, as the sources have them.
_MINUTES = 60 * 180 / math.pi
_HALF_SUN = 16.0
_TILT = 23.44


def _horizon() -> float:
    """Bennett's formula at the horizon, minutes of arc: the cotangent of 7.31/4.4 degrees."""
    return 1 / math.tan(math.radians(7.31 / 4.4))


def _setting(latitude_deg: float, season: str, air_c: float = 10.0) -> dict[str, float | str]:
    return {"latitude_deg": latitude_deg, "season": season, "air_c": air_c}


def _later_at_60() -> float:
    """The sunrise equation at 60° with δ = 23.44°, at the two depths of the Sun's middle; four minutes of time a degree."""
    here, tilt = math.radians(60.0), math.radians(_TILT)

    def turned(depth: float) -> float:
        top = math.sin(-depth / _MINUTES) - math.sin(here) * math.sin(tilt)
        return math.degrees(math.acos(top / (math.cos(here) * math.cos(tilt))))

    return 4 * (turned(_HALF_SUN + _horizon()) - turned(_HALF_SUN))


CASES: tuple[Case, ...] = (
    Case(
        key="depth",
        unit="′",
        # 34 + 16: the engine's middle stands at −50.5′.
        expected=lambda: 50.0,
        measured=lambda: -engine.figures(engine.Setup()).gone_arcmin,
        # The Observatory's average is a round 34′, Bennett's formula gives 34.5′.
        tolerance=0.02,
        sources=(_USNO, _BENNETT),
        setting=_setting(47.0, "equinox"),
    ),
    Case(
        key="flat",
        unit="′",
        expected=lambda: 5.0,
        measured=lambda: 2 * _HALF_SUN - engine.figures(engine.Setup()).tall_arcmin,
        # "About 5′", from two rounded numbers.
        tolerance=0.1,
        sources=(_FLAT, _BENNETT),
        setting=_setting(47.0, "equinox"),
    ),
    Case(
        key="cold",
        unit="′",
        # 34.478 · 283/253 = 38.566.
        expected=lambda: _horizon() * 283 / (273 - 20),
        measured=lambda: engine.figures(engine.Setup(air_c=-20.0)).lift_arcmin,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_BENNETT, _WEATHER),
        setting=_setting(47.0, "equinox", -20.0),
    ),
    Case(
        key="all_night",
        unit="°",
        expected=lambda: 65 + 44 / 60,
        measured=lambda: engine.figures(engine.Setup(latitude_deg=66.0, season="summer")).all_night_deg,
        # "Approximately": half a minute of arc more lift here, and the source is rounded to a minute; 0.0005 of it are 2′.
        tolerance=0.0005,
        sources=(_MIDNIGHT,),
        setting=_setting(66.0, "summer"),
    ),
    Case(
        key="equator",
        unit="min",
        # At the equator on the equinox the Sun sinks straight down, 15′ a minute: 34.478/15 = 2.299.
        expected=lambda: _horizon() / 15,
        measured=lambda: engine.figures(engine.Setup(latitude_deg=0.0)).late_min or 0.0,
        # Straight down the sine of the height is the cosine of the angle turned: rounding only.
        tolerance=1e-9,
        sources=(_BENNETT, _SUNRISE),
        derived=True,
        setting=_setting(0.0, "equinox"),
    ),
    Case(
        key="sixty",
        unit="min",
        expected=_later_at_60,
        measured=lambda: engine.figures(engine.Setup(latitude_deg=60.0, season="summer")).late_min or 0.0,
        # The same equation by another hand.
        tolerance=1e-9,
        sources=(_SUNRISE, _BENNETT),
        derived=True,
        setting=_setting(60.0, "summer"),
    ),
)
