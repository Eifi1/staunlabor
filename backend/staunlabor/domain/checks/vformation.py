"""The geese's wedge, checked: the goose behind at a gap of a whole span, against Blake and Multhopp's closed formula for the
other kind of wake, two rolled-up vortices; five geese in a wedge, against their matrix of a formation; how much of a pair's
saving falls to the one two spans behind, against their 98.5 %; the best gap, against the 10 % overlap a NASA paper reports of
King's calculation; the most a goose can be spared, against twice Hainsworth's 36 %, which he calls about half the maximum
(derived); and a goose exactly behind another, against Munk's theorem (derived).

Blake and Multhopp's formulas were read from the page's image, since the PDF's text loses their fractions. Hainsworth's paper
was read in its abstract alone. No case holds the page against geese weighed in flight: what a goose really spares was found
in none of the sources in terms of induced drag, only worked out from where it flies.

What is measured is the engine's :func:`figures`, the numbers the page shows; the expected values are the sources' formulas
written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import formation_flight as engine

_URL_BLAKE = (
    "https://ocw.mit.edu/courses/16-886-air-transportation-systems-architecting-spring-2004/"
    "ab208a8f2d9631cd6acb5f2d8e29d713_01_blakemulthopp.pdf"
)
_CITE_BLAKE = "W. Blake, D. Multhopp, “Design, Performance and Modeling Considerations for Close Formation Flight”, AIAA-98-4343 (1998)"
_HORSESHOE = Source(
    cite=f"{_CITE_BLAKE}, Appendix, p. 485",
    url=_URL_BLAKE,
    quote="Each wing's lift is represented as a single horseshoe vortex system, with the bound vortex at the wing quarter chord "
    "(Fig 1). If the wing lift is equivalent to that obtained from an elliptic load, the trailing vortex legs are separated by "
    "(π/4)b … (π²/2)σjk = ln[1 − ((π/4)/η)²]² − (2√(ξ² + η²) − √(ξ² + (η − π/4)²) − √(ξ² + (η + π/4)²))/ξ − "
    "ln[(ξ + √(ξ² + (η − π/4)²))(ξ + √(ξ² + (η + π/4)²))/(ξ + √(ξ² + η²))²]",
)
_MATRIX = Source(
    cite=f"{_CITE_BLAKE}, eq. (1), (2) and (4), pp. 476–477",
    url=_URL_BLAKE,
    quote="The total induced drag of a formation of aircraft can be written in matrix form … The mutual induced drag between a "
    "given pair of aircraft is given by the term σi. … For a single aircraft with an elliptic lift distribution, the self "
    "induced drag factor σ11 is unity.",
)
_SHARE = Source(
    cite=f"{_CITE_BLAKE}, p. 478",
    url=_URL_BLAKE,
    quote="… at least two wing spans of downstream separation are required for conventional aircraft. … At this spacing, 98.5 percent "
    "of the benefit is realized at the trail aircraft.",
)
_MUNK = Source(
    cite=f"{_CITE_BLAKE}, p. 477",
    url=_URL_BLAKE,
    quote="For a given vertical and lateral spacing of aircraft, the mutual induced drag between any pair of aircraft σjk+σkj is "
    "independent of longitudinal spacing, although the individual values vary. This is Munk's stagger theorem",
)
_SQUARE = Source(
    cite="Wikipedia, “Lift-induced drag”, §Calculation of induced drag",
    url="https://en.wikipedia.org/wiki/Lift-induced_drag",
    quote="From this equation it is clear that the induced drag varies with the square of the lift; and inversely with the square "
    "of the equivalent airspeed; and inversely with the square of the wingspan.",
)
_KING = Source(
    cite="“An Initial Flight Investigation of Formation Flight for Drag Reduction on the C-17 Aircraft”, AIAA 2012-4802, NASA Technical Reports Server, Introduction",
    url="https://ntrs.nasa.gov/api/citations/20205006743/downloads/AIAA20124802.pdf",
    quote="King used ideally loaded wings to show that the optimum lateral separation corresponds to approximately a 10% span "
    "overlap of wing tips.",
)
_HAINSWORTH = Source(
    cite="F. R. Hainsworth, “Precision and Dynamics of Positioning by Canada Geese Flying in Formation”, Journal of Experimental "
    "Biology 128 (1987), abstract",
    url="https://doi.org/10.1242/jeb.128.1.445",
    quote="The median WTS for 55 geese corresponded to an induced power saving of 36%, about half the maximum possible.",
)

_SPAN = 1.5
_LEG = math.pi / 4


def _horseshoe(behind: float, side: float) -> float:
    """The appendix's ``−σ_jk``, lengths in spans."""

    def way(y: float) -> float:
        return math.hypot(behind, y)

    near, far, middle = way(side - _LEG), way(side + _LEG), way(side)
    total = math.log((1 - (_LEG / side) ** 2) ** 2) - (2 * middle - near - far) / behind
    total -= math.log((behind + near) * (behind + far) / (behind + middle) ** 2)
    return -2 / math.pi**2 * total


def _five() -> float:
    """The mean saving of five in a row two spans apart: ``−(2/n)·Σ (n − k)·σ_k``, ``σ_k`` of eq. (4) at one height."""
    return -2 / 5 * sum((5 - k) * 2 / math.pi**2 * math.log(1 - (_LEG / (2 * k)) ** 2) for k in range(1, 5))


def _flock(geese: int, gap_m: float, behind_m: float) -> engine.Flock:
    return engine.Flock(geese, gap_m, behind_m, _SPAN)


def _setting(geese: int, gap_m: float, behind_m: float) -> dict[str, float | str]:
    return {"geese": float(geese), "gap_m": gap_m, "behind_m": behind_m, "span_m": _SPAN}


def _trailing() -> float:
    f = engine.figures(_flock(2, 0.0, 3.0))
    return f.rear / (f.rear + f.front)


CASES: tuple[Case, ...] = (
    Case(
        key="wide",
        unit="%",
        expected=lambda: 100 * _horseshoe(2 / _SPAN, 2.0),
        measured=lambda: 100 * engine.figures(_flock(2, _SPAN, 2.0)).rear,
        # The source's wake is rolled up into two lines, the page's a flat sheet: at this gap they are 2.5 % apart.
        tolerance=0.04,
        sources=(_HORSESHOE,),
        setting=_setting(2, _SPAN, 2.0),
    ),
    Case(
        key="five",
        unit="%",
        expected=lambda: 100 * _five(),
        measured=lambda: 100 * engine.figures(_flock(5, _SPAN, 2.0)).mean,
        # The two kinds of wake again.
        tolerance=0.03,
        sources=(_MATRIX,),
        setting=_setting(5, _SPAN, 2.0),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 98.5,
        measured=lambda: 100 * _trailing(),
        # The source reads it off for its own wake and does not say at which gap; the page's stands at wing tip to wing tip.
        tolerance=0.02,
        sources=(_SHARE,),
        setting=_setting(2, 0.0, 3.0),
    ),
    Case(
        key="sweet",
        unit="%",
        expected=lambda: 10.0,
        measured=lambda: -100 * engine.figures(_flock(2, -0.14, 6.0)).best_gap_m / _SPAN,
        # "Approximately": the source gives one digit.
        tolerance=0.12,
        sources=(_KING,),
        setting=_setting(2, -0.14, 6.0),
    ),
    Case(
        key="most",
        unit="%",
        expected=lambda: 2 * 36.0,
        measured=lambda: 100 * engine.figures(_flock(2, -0.14, 6.0)).best,
        # "About half": and his model is another.
        tolerance=0.1,
        sources=(_HAINSWORTH,),
        setting=_setting(2, -0.14, 6.0),
        derived=True,
    ),
    Case(
        key="behind",
        unit="%",
        expected=lambda: -200.0,
        measured=lambda: 100 * engine.figures(_flock(2, -_SPAN, 6.0)).straight_behind,
        # The derivation is for a goose far behind; at 6 m the wing ahead still adds two thousandths.
        tolerance=0.005,
        sources=(_MUNK, _MATRIX, _SQUARE),
        setting=_setting(2, -_SPAN, 6.0),
        derived=True,
    ),
)
