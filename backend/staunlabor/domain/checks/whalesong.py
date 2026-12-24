"""The channel that carries the whale's song, checked: Mackenzie's equation at its own check
value; the depth of the channel's axis and the distance at which sound from near the surface
comes up again, both against Discovery of Sound in the Sea; the time from Heard Island to
the eastern North Atlantic, measured in 1991; the flattest rays that stay in and the gain at
1000 km, both derived.

Read: Wikipedia, "Speed of sound" and "SOFAR channel"; Discovery of Sound in the Sea
(University of Rhode Island), "Sound Travel in the SOFAR Channel"; Munk, Spindel, Baggeroer
and Birdsall 1994, in full; the U.S. Navy's course "Sonar Propagation"; the abstract of
Munk 1974, whose profile has the same shape but which the page does not use. Mackenzie's paper
of 1981 was not read: his coefficients and his check value are Wikipedia's.

The page draws the browser port (``simulate/whalesong.ts``), held to this engine by
``engine-cases.json``; what is measured is the engine's :func:`figures` and, for the first
case, :func:`sound_speed`.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sofar_channel as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_DOSITS = "https://dosits.org/science/movement/sofar-channel/sound-travel-in-the-sofar-channel/"
_NAVY = "https://man.fas.org/dod-101/navy/docs/es310/SNR_PROP/snr_prop.htm"

_MACKENZIE = Source(
    cite="Wikipedia, “Speed of sound”, §Seawater, after K. V. Mackenzie, J. Acoust. Soc. Am. 70, 801 (1981)",
    url=_WIKI + "Speed_of_sound",
    quote="with check value 1550.744 m/s for T = 25 °C, S = 35 parts per thousand, z = 1,000 m.",
)
_TERMS = Source(
    cite="Wikipedia, “Speed of sound”, §Seawater, after K. V. Mackenzie, J. Acoust. Soc. Am. 70, 801 (1981)",
    url=_WIKI + "Speed_of_sound",
    quote="c(T, S, z) = a1 + a2 T + a3 T² + a4 T³ + a5 (S − 35) + a6 z + a7 z² + a8 T(S − 35) + a9 T z³",
)
_AXIS = Source(
    cite="Discovery of Sound in the Sea, “Sound Travel in the SOFAR Channel”",
    url=_DOSITS,
    quote="In the deep ocean at mid-latitudes, the slowest sound speed occurs at a depth of about 800 to 1000 meters.",
)
_ZONE = Source(
    cite="Discovery of Sound in the Sea, “Sound Travel in the SOFAR Channel”",
    url=_DOSITS,
    quote="creating regions of higher sound pressure at about the same depth as the source every 50-60 km away from it.",
)
_HEARD = Source(
    cite="W. H. Munk, R. C. Spindel, A. Baggeroer, T. G. Birdsall, “The Heard Island Feasibility Test”, "
    "J. Acoust. Soc. Am. 96, 2330 (1994), on Fig. 7",
    url="https://staff.washington.edu/dushaw/heard/papers/docs/HIFTArticle.pdf",
    quote="received signal and out-of-band noise on Krylov Seamount in the Eastern North Atlantic 12.5 Mm and 2.32 "
    "acoustic hours from Heard Island",
)
_CRITICAL = Source(
    cite="Wikipedia, “SOFAR channel”, §Principle",
    url=_WIKI + "SOFAR_channel",
    quote="Critical depth is the point below the sound speed minimum axis where sound speed increases to equal the "
    "maximum speed above the axis.",
)
_SNELL = Source(
    cite="Wikipedia, “Snell's law”",
    url=_WIKI + "Snell%27s_law",
    quote="the ratio of the sines of the angle of incidence and angle of refraction is equal to the refractive index",
)
_SPREAD = Source(
    cite="U.S. Navy, ES310 Introduction to Naval Weapons Engineering, “Sonar Propagation”, §Range Effect",
    url=_NAVY,
    quote="Therefore, the energy can no longer spread out like the spherical spreading case, but now becomes "
    "cylindrical spreading.",
)

_NOW = engine.Setup()
_WHALE = replace(_NOW, source_m=30.0, launch_deg=0.0)
_FAR = replace(_NOW, range_km=12_500.0)
_WARM = replace(_NOW, surface_c=25.0)


def _by_hand(depth_m: float) -> float:
    """The page's sea of 15 °C, Mackenzie's coefficients written out."""
    t, z = 2 + 13 * math.exp(-depth_m / 500), depth_m
    return (
        1448.96 + 4.591 * t - 5.304e-2 * t**2 + 2.374e-4 * t**3 + 1.630e-2 * z + 1.675e-7 * z**2 - 7.139e-13 * t * z**3
    )


def _secant(f: Callable[[float], float], a: float, b: float) -> float:
    """A root by the secant's rule, not by the engine's halving."""
    for _ in range(40):
        if f(b) == f(a):
            break
        a, b = b, b - f(b) * (b - a) / (f(b) - f(a))
    return b


def _limit() -> float:
    return math.degrees(math.acos(_by_hand(1000.0) / _by_hand(0.0)))


def _gain() -> float:
    """The channel's height is its critical depth, since it reaches up to the surface."""
    critical_m = _secant(lambda z: _by_hand(z) - _by_hand(0.0), 2500.0, 3000.0)
    return 1_000_000 * 2 * math.sin(math.radians(_limit())) / critical_m


CASES: tuple[Case, ...] = (
    Case(
        key="mackenzie",
        unit="m/s",
        expected=lambda: 1550.744,
        measured=lambda: engine.sound_speed(25.0, 1000.0),
        # The source rounds to a millimetre a second.
        tolerance=1e-6,
        sources=(_MACKENZIE, _TERMS),
        setting=asdict(_WARM),
    ),
    Case(
        key="axis",
        unit="m",
        expected=lambda: 900.0,
        measured=lambda: engine.figures(_NOW).axis_m,
        # The source's own span, 800 to 1000 m.
        tolerance=0.112,
        sources=(_AXIS,),
        setting=asdict(_NOW),
    ),
    Case(
        key="zone",
        unit="km",
        expected=lambda: 55.0,
        measured=lambda: engine.figures(_WHALE).swing_km or 0.0,
        # The source's own span, 50 to 60 km.
        tolerance=0.091,
        sources=(_ZONE,),
        setting=asdict(_WHALE),
    ),
    Case(
        key="heard",
        unit="min",
        expected=lambda: 2.32 * 60,
        measured=lambda: engine.figures(_FAR).travel_min,
        # The way is given to 0.1 Mm, 0.4 % of itself, and led through seas of other warmth.
        tolerance=0.02,
        sources=(_HEARD,),
        setting=asdict(_FAR),
    ),
    Case(
        key="limit",
        unit="°",
        expected=_limit,
        measured=lambda: engine.figures(_NOW).limit_deg,
        tolerance=1e-9,
        sources=(_CRITICAL, _SNELL, _TERMS),
        derived=True,
        setting=asdict(_NOW),
    ),
    Case(
        key="gain",
        unit="×",
        expected=_gain,
        measured=lambda: engine.figures(_NOW).times or 0.0,
        tolerance=1e-9,
        sources=(_SPREAD, _CRITICAL),
        derived=True,
        setting=asdict(_NOW),
    ),
)
