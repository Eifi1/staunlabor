"""The asteroid's shadow, checked: times, lengths and sizes from real occultations.

``diomedes`` is a chord measured in 2020, its time against its length; ``central`` the planning of the Arrokoth campaign of
2017; ``clock`` an error of time turned into one of place, from the same campaign; ``mathilde`` the mean diameter of a measured
outline; ``band`` how wide the shadow's band is; ``slid`` that wrong clocks leave the size alone: derived, from
Cavalieri's principle. The stones stand in for the real ones: a round one as wide as the chord, an ellipse as large as the
one fitted. The seconds and kilometres are the sources', worked by hand here, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stellar_occultation as engine

_DIOMEDES = (
    "H. Dutra et al., “Physical Characteristics of Jupiter's Trojan (1437) Diomedes from a Tri-chord Stellar Occultation in "
    "2020 and Dimensionless 3D Model”, arXiv:2412.01568, "
)
_DIOMEDES_URL = "https://arxiv.org/abs/2412.01568"
_ARROKOTH = (
    "M. W. Buie et al., “Size and Shape Constraints of (486958) Arrokoth from Stellar Occultations”, arXiv:2001.00125, "
)
_ARROKOTH_URL = "https://arxiv.org/abs/2001.00125"
_HERALD = (
    "D. Herald et al., “Precise astrometry and diameters of asteroids from occultations – a data-set of observations and their "
    "interpretation”, arXiv:2010.06086, "
)
_HERALD_URL = "https://arxiv.org/abs/2010.06086"

_BENDER = Source(
    cite=_DIOMEDES + "table 3",
    url=_DIOMEDES_URL,
    quote="K. Bender 55:53.084 0.058 55:59.241 0.056 101.504 ± 1.879",
)
_SPEED = Source(
    cite=_DIOMEDES + "sect. 2",
    url=_DIOMEDES_URL,
    quote="the geocentric velocity of the shadow, which crossed the United States - see figure 1 - was -16.49 km s−1",
)
_FRAMES = Source(
    cite=_ARROKOTH + "sect. 4",
    url=_ARROKOTH_URL,
    quote="All stations used a 0.5-sec exposure time. The shadow speed of 20 km/sec meant a central chord on a D=40 km body "
    "would be four frames.",
)
_TRACK = Source(
    cite=_ARROKOTH + "sect. 5.1",
    url=_ARROKOTH_URL,
    quote="The in-track error (timing) was 21 km (0.86 sec).",
)
_TRACK_SPEED = Source(cite=_ARROKOTH + "figure 5", url=_ARROKOTH_URL, quote="Shadow velocity was 25.0 km s−1.")
_MATHILDE = Source(
    cite=_HERALD + "sect. 9.1.2",
    url=_HERALD_URL,
    quote="the ellipse fitted to the chords has axes of 68.1 ±1.5 x 44.0 ±1.4 km, for a mean diameter of 54.7 ±2.1 km",
)
_BAND = Source(
    cite="G. Viscome, “Occultation Observing Primer”, International Occultation Timing Association",
    url="https://www.occultations.org/documents/OccultationObservingPrimer.pdf",
    quote="This shadow moves across the surface of the Earth in a narrow band (the width of which is the diameter of the "
    "asteroid), often crossing thousands of miles of the Earth's surface.",
)
_CAVALIERI = Source(
    cite="Wikipedia, “Cavalieri's principle”",
    url="https://en.wikipedia.org/wiki/Cavalieri%27s_principle",
    quote="Suppose two regions in a plane are included between two parallel lines in that plane. If every line parallel to these "
    "two lines intersects both regions in line segments of equal length, then the two regions have equal areas.",
)
_SHIFTED = Source(
    cite="J. Ďurech et al., “Combining asteroid models derived by lightcurve inversion with asteroidal occultation silhouettes”, "
    "arXiv:1104.4227, sect. 2.1",
    url="https://arxiv.org/abs/1104.4227",
    quote="In many cases, the lengths of visual chords are correct, but they are significantly shifted in time with respect to "
    "the other chords.",
)


def _setting(length: float, ratio: float, speed: float, count: int, clock: float = 0.0) -> dict[str, float | str]:
    return {
        "shape": "ellipse",
        "length_km": length,
        "ratio": ratio,
        "tilt_deg": 30.0,
        "speed_km_s": speed,
        "count": float(count),
        "clock_s": clock,
        "press_s": 0.0,
    }


def _figures(length: float, ratio: float, speed: float, count: int, clock: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Setup("ellipse", length, ratio, 30.0, speed, count, clock))


def _band_km() -> float:
    shown = _figures(100.0, 1.0, 20.0, 40)
    return shown.hits * shown.strip_km


def _from_lengths() -> float:
    """A round stone of 100 km, twenty chords 7.5 km apart, each worked out by Pythagoras, their clocks unasked."""
    chords = [math.sqrt(max(0.0, 100**2 - (2 * 7.5 * (i - 9.5)) ** 2)) for i in range(20)]
    return 2 * math.sqrt(7.5 * sum(chords) / math.pi)


CASES: tuple[Case, ...] = (
    Case(
        key="diomedes",
        unit="s",
        expected=lambda: 59.241 - 53.084,
        measured=lambda: _figures(101.504, 1.0, 16.49, 1).longest_s,
        # The speed is that at the earth's middle, to four figures; the observer moves with the ground.
        tolerance=5e-4,
        sources=(_BENDER, _SPEED),
        setting=_setting(101.504, 1.0, 16.49, 1),
    ),
    Case(
        key="central",
        unit="s",
        expected=lambda: 4 * 0.5,
        measured=lambda: _figures(40.0, 1.0, 20.0, 1).longest_s,
        tolerance=1e-9,
        sources=(_FRAMES,),
        setting=_setting(40.0, 1.0, 20.0, 1),
    ),
    Case(
        key="clock",
        unit="km",
        expected=lambda: 21.0,
        measured=lambda: _figures(40.0, 1.0, 25.0, 20, 0.86).shift_km,
        # The source's 21 km and 0.86 s are both rounded, the first to 2.4 %.
        tolerance=0.025,
        sources=(_TRACK, _TRACK_SPEED),
        setting=_setting(40.0, 1.0, 25.0, 20, 0.86),
    ),
    Case(
        key="mathilde",
        unit="km",
        expected=lambda: 54.7,
        measured=lambda: _figures(68.1, 44.0 / 68.1, 10.0, 40).measured_km or 0.0,
        # Forty chords have gaps between them: 0.2 % here.
        tolerance=5e-3,
        sources=(_MATHILDE,),
        setting=_setting(68.1, 44.0 / 68.1, 10.0, 40),
    ),
    Case(
        key="band",
        unit="km",
        expected=lambda: 100.0,
        measured=_band_km,
        # Counted in whole strips of 3.75 km.
        tolerance=0.0375,
        sources=(_BAND,),
        setting=_setting(100.0, 1.0, 20.0, 40),
    ),
    Case(
        key="slid",
        unit="km",
        expected=_from_lengths,
        measured=lambda: _figures(100.0, 1.0, 20.0, 20, 1.0).measured_km or 0.0,
        tolerance=1e-9,
        sources=(_CAVALIERI, _SHIFTED),
        derived=True,
        setting=_setting(100.0, 1.0, 20.0, 20, 1.0),
    ),
)
