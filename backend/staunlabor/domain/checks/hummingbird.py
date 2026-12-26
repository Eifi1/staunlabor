"""The bird that stands still, checked: the wingbeats of a swan against the formula's own table; the least power of a hovering hummingbird and the work of a beat in a bird twice as long (derived); the most a flight muscle
gives in one beat, and a wild hummingbird's day.

No case for the hummingbird's beats: there the formula is a fifth too low (25.5 against 31.5 measured), and the page says so.

Read on 2026-12-26: Pennycuick 2001 (the PDF at the Pacific Northwest National Laboratory), Wikipedia's "Disk loading". Powers and Nagy 1988 only as its abstract.

The expected values are the sources' figures or worked by hand, never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hover_flight as engine

_PENNYCUICK = (
    "C. J. Pennycuick, “Speeds and wingbeat frequencies of migrating birds compared with calculated benchmarks”, "
)
_PENNYCUICK_URL = "https://tethys.pnnl.gov/sites/default/files/publications/Pennycuick_2001.pdf"
_SWAN = Source(
    cite=_PENNYCUICK
    + "J. Exp. Biol. 204, 3283 (2001), equation 2 and tables 1 and 2: Cygnus olor, 9.01 kg, 2.31 m, 0.682 m², "
    "observed 3.38±0.0863 Hz, fref 3.37±0.264 Hz",
    url=_PENNYCUICK_URL,
    quote="The benchmark wingbeat frequency (fref) was calculated from the formula: fref = m3/8g1/2b−23/24S−1/3ρSL−3/8",
)
_LIMIT = Source(
    cite=_PENNYCUICK + "J. Exp. Biol. 204, 3283 (2001), equation 12",
    url=_PENNYCUICK_URL,
    quote="if we assume ‘best-guess’ values of 240 kN m−2 for the maximum value of the stress while the muscle is shortening (not "
    "isometric stress) and 0.20 for the maximum strain, then equation 12 gives a maximum value of approximately 45 J kg−1 for the "
    "mass-specific work.",
)
_WAKE = Source(
    cite=_PENNYCUICK + "J. Exp. Biol. 204, 3283 (2001), on the swan's speed",
    url=_PENNYCUICK_URL,
    quote="the value assumed for the induced drag factor (k=1.2)",
)
_LONGER = Source(
    cite="C. J. Pennycuick, “Wingbeat frequency of birds in steady cruising flight”, J. Exp. Biol. 199, 1613 (1996), abstract",
    url="https://doi.org/10.1242/jeb.199.7.1613",
    quote="For allometric comparisons between geometrically similar species, where body mass and wing measurements vary together "
    "(including wing moment of inertia), the expected relationship is f∝m−1/6.",
)
_DISC = Source(
    cite="Wikipedia, “Disk loading”, § Momentum theory",
    url="https://en.wikipedia.org/wiki/Disk_loading",
    quote="For a helicopter that is hovering, the aerodynamic force is vertical and exactly balances the helicopter weight, with no "
    "lateral force.",
)
_FAN = Source(
    cite="D. A. Skandalis and others, “The biomechanical origin of extreme wing allometry in hummingbirds”, Nat. Commun. 8, 1047 "
    "(2017), Methods",
    url="https://doi.org/10.1038/s41467-017-01223-x",
    quote="The induced power can be derived by considering mass flux through the disc area swept out by the wings (A = φR2).",
)
_DAY = Source(
    cite="D. R. Powers, K. A. Nagy, “Field metabolic rate and food consumption by free-living Anna's hummingbirds”, Physiol. Zool. "
    "61, 500 (1988), abstract, in kJ a day",
    url="https://digitalcommons.georgefox.edu/bio_fac/28",
    quote="The estimated field metabolic rate (FMR) of a hummingbird maintaining a constant body mass (mean 4.48 g) is about 32",
)

_PAGE = engine.Bird()
_MUTE_SWAN = engine.Bird(9010.0, 231.0, 29.5)
_TWICE = engine.Bird(8 * 5.03, 23.2, 3.24)
_ANNA = engine.Bird(4.48, 11.6, 1.62)


def _setting(bird: engine.Bird) -> dict[str, float]:
    """What the page's "Set it up" sets."""
    return {"mass_g": bird.mass_g, "span_cm": bird.span_cm, "width_cm": bird.width_cm}


def _least_w() -> float:
    """5.03 g on two fans of 142° and 5.8 cm: the weight times the speed of the air, and a fifth more."""
    weight = 0.00503 * 9.80665
    fans = 142 / 180 * math.pi * 0.058**2
    return 1.2 * weight ** (3 / 2) / math.sqrt(2 * 1.225 * fans)


CASES: tuple[Case, ...] = (
    Case(
        key="swan",
        unit="Hz",
        expected=lambda: 3.37,
        measured=lambda: engine.figures(_MUTE_SWAN).beats_hz,
        # The table's two decimals; it takes 1.23 kg/m³ for the air, the page 1.225.
        tolerance=0.005,
        sources=(_SWAN,),
        setting=_setting(_MUTE_SWAN),
    ),
    Case(
        key="power",
        unit="W",
        expected=_least_w,
        measured=lambda: engine.figures(_PAGE).power_w,
        tolerance=1e-9,
        sources=(_DISC, _FAN, _WAKE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="limit",
        unit="J/kg",
        expected=lambda: 45.0,
        measured=lambda: engine.LIMIT_J_KG,
        # The source rounds 45.28 to "approximately 45".
        tolerance=0.01,
        sources=(_LIMIT,),
        setting=_setting(engine.BIRDS["swan"]),
    ),
    Case(
        key="twice",
        unit="",
        # Power per kilogram grows with the root of the length, the beats fall with it: √2·√2.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_TWICE).work_j_kg / engine.figures(_PAGE).work_j_kg,
        tolerance=1e-9,
        sources=(_LONGER, _DISC),
        derived=True,
        setting=_setting(_TWICE),
    ),
    Case(
        key="day",
        unit="kJ",
        expected=lambda: 32.0,
        measured=lambda: engine.figures(_ANNA).day_kj or 0.0,
        # "About 32"; the line through seventeen species says 32.4.
        tolerance=0.02,
        sources=(_DAY,),
        setting=_setting(_ANNA),
    ),
)
