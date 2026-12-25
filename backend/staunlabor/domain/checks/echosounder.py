"""Hearing the sea floor, checked: the time for the mean depth of the oceans by the rule of thumb of 1.5 km/s;
the speed at the surface by Mackenzie's equation with its terms of the salt, worked by hand; the beam's spot
against TU Delft's figure; the echo over a slope by Shalowitz's relation; the slope the echoes show and the
nearest wall of a trough, both derived.

Read on 2026-12-25: Wikipedia's "Echo sounding", "Multibeam echosounder" and "Speed of sound"; NOAA's "How deep
is the ocean?"; the National Physical Laboratory's guide on the speed of sound in sea water (the range Mackenzie's
equation is good for); Shalowitz, "Slope corrections for echo sounding", in the International Hydrographic Review;
Simons and Snellen's lecture notes "Seafloor mapping", part 2, §6.2. Mackenzie's paper itself was not read.

The page draws the browser port (``simulate/echosounder.ts``), held to this engine by ``simulate/cases``. The
expected values are the sources' formulas worked by hand, never the engine's code.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sea_sounding as engine

_DELFT_CITE = "D. G. Simons, M. Snellen, “Seafloor mapping”, part 2, lecture notes, TU Delft, "
_DELFT_URL = "https://ocw.tudelft.nl/wp-content/uploads/seafloor_mapping.pdf"

_ROUND = Source(
    cite="Wikipedia, “Echo sounding”, §Technique",
    url="https://en.wikipedia.org/wiki/Echo_sounding",
    quote="Distance is measured by multiplying half the time from the signal's outgoing pulse to its return by the "
    "speed of sound in water, which is approximately 1.5 kilometres per second",
)
_OCEAN = Source(
    cite="NOAA, National Ocean Service, “How deep is the ocean?”",
    url="https://oceanservice.noaa.gov/facts/oceandepth.html",
    quote="The average depth of the ocean is about 3,682 meters (12,080 feet).",
)
_MACKENZIE = Source(
    cite="Wikipedia, “Speed of sound”, §Seawater, after K. V. Mackenzie, J. Acoust. Soc. Am. 70, 801 (1981)",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="c(T, S, z) = a1 + a2 T + a3 T² + a4 T³ + a5 (S − 35) + a6 z + a7 z² + a8 T(S − 35) + a9 T z³",
)
_SPOT = Source(
    cite=_DELFT_CITE + "§6.2.6",
    url=_DELFT_URL,
    quote="A beam of 10 degrees aperture yields a horizontal resolution of 1.7 m at 10 m depth, 17 m at 100 m depth "
    "and 175 m at 1000 m",
)
_TROUGH = Source(
    cite=_DELFT_CITE + "§6.2.6",
    url=_DELFT_URL,
    quote="A local trough in the seafloor will not be detected if its width along the track of the vessel is smaller "
    "than the beam footprint, since the edges of the trough will reflect a masking echo",
)
_NORMAL = Source(
    cite="A. L. Shalowitz, “Slope Corrections for Echo Sounding”, International Hydrographic Review",
    url="https://journals.lib.unb.ca/index.php/ihr/article/download/28335/1882521090/1882521338",
    quote="But when the bottom is not horizontal, the echo distance will not represent the true depth under the "
    "vessel, but will be the perpendicular from the vessel to the sea bottom.",
)
_COSINE = Source(
    cite="A. L. Shalowitz, “Slope Corrections for Echo Sounding”, International Hydrographic Review",
    url="https://journals.lib.unb.ca/index.php/ihr/article/download/28335/1882521090/1882521338",
    quote="h = e / cos θ where h is the true depth under the vessel, e the echo distance as obtained by the echo "
    "sounding machine, and θ the slope of the bottom.",
)

_LEVEL = engine.Sounding(ground="slope", tilt_deg=0.0, depth_m=3682.0, place=0.0)
_SALTY = engine.Sounding(surface_c=25.0, salt=38.0)
_TEN = engine.Sounding(ground="slope", tilt_deg=0.0, depth_m=1000.0, beam_deg=10.0, place=0.0)
_SLOPE = engine.Sounding(ground="slope", tilt_deg=25.0, beam_deg=60.0, place=0.0)
_PAGE = engine.Sounding(place=0.0)


def _found(s: engine.Sounding) -> engine.SoundingFigures:
    return engine.figures(s, engine.across(s))


def _top_ms() -> float:
    """Mackenzie at the surface, 25 °C and 38 parts per thousand: the terms with ``z`` are naught."""
    pure = 1448.96 + 4.591 * 25 - 5.304e-2 * 25**2 + 2.374e-4 * 25**3
    return pure + 1.340 * 3 - 1.025e-2 * 25 * 3


def _nearest_wall_m() -> float:
    """The nearest ground over the trough's middle (derived), by looking at 200,001 places on its bottom that
    lie within 15° of straight down."""
    best = math.inf
    for k in range(200_001):
        x = k / 200_000 / 2
        z = 1 + 0.3 * math.exp(-x * x / (2 * 0.15**2))
        if x <= z * math.tan(math.radians(15)):
            best = min(best, math.hypot(x, z))
    return 3700 * best


CASES: tuple[Case, ...] = (
    Case(
        key="time",
        unit="s",
        # 2·3682/1500 = 4.909 s; the page 4.923 s, its water 4 m/s slower than the round figure.
        expected=lambda: 2 * 3682 / 1500,
        measured=lambda: _found(_LEVEL).now.time_s,
        # "Approximately 1.5 km/s": two digits; a hundredth is less than they promise.
        tolerance=0.01,
        sources=(_ROUND, _OCEAN),
        setting=asdict(_LEVEL),
    ),
    Case(
        key="top",
        unit="m/s",
        expected=_top_ms,
        measured=lambda: _found(_SALTY).top_ms,
        tolerance=1e-6,
        sources=(_MACKENZIE,),
        setting=asdict(_SALTY),
    ),
    Case(
        key="spot",
        unit="m",
        expected=lambda: 175.0,
        measured=lambda: _found(_TEN).spot_m,
        # The source rounds to the metre.
        tolerance=0.003,
        sources=(_SPOT,),
        setting=asdict(_TEN),
    ),
    Case(
        key="slope",
        unit="m",
        # 3700 m · cos 25° = 3353.3 m.
        expected=lambda: 3700 * math.cos(math.radians(25)),
        measured=lambda: _found(_SLOPE).now.echo_m,
        tolerance=1e-6,
        sources=(_NORMAL, _COSINE),
        setting=asdict(_SLOPE),
    ),
    Case(
        key="shown",
        unit="°",
        # The echo grows by sin θ per metre sailed: atan(sin 25°) = 22.9°.
        expected=lambda: math.degrees(math.atan(math.sin(math.radians(25)))),
        measured=lambda: _found(_SLOPE).steepest_echo_deg,
        tolerance=1e-6,
        sources=(_COSINE,),
        derived=True,
        setting=asdict(_SLOPE),
    ),
    Case(
        key="wall",
        unit="m",
        expected=_nearest_wall_m,
        measured=lambda: _found(_PAGE).now.echo_m,
        # The places looked at lie 9 mm apart, and the beam's edge falls between two of them.
        tolerance=1e-5,
        sources=(_NORMAL, _TROUGH),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
