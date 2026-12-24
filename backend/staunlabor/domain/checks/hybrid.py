"""The picture that changes with distance, checked: the filters' cut-off against the definition
Oliva, Torralba and Schyns give it; the eye's curve at its peak against Matković's account of
Mannos and Sakrison; the angle of a centimetre a metre away; the curve at the near layer's
cut-off, worked by hand (derived); a picture twice as wide that changes twice as far out
(derived); and the seen picture's contrast, counted point by point instead of wave by wave
(derived, Parseval).

Mannos and Sakrison (1974) was not read; their formula stands in Matković's thesis as a picture
(``img72.gif``), written out here. Campbell and Robson (1968) stood behind a browser check; what
the page says of them is Wikipedia's. The distance of the change itself has no source: the paper
says "a few meters" and gives no size of picture for it.

There is no time loop: the page draws the browser port (``simulate/hybrid.ts``), held to this
engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hybrid_image as engine

_CUT = Source(
    cite="A. Oliva, A. Torralba, P. G. Schyns, “Hybrid images”, ACM Transactions on Graphics 25 (2006) 527–532, §2",
    url="https://doi.org/10.1145/1141911.1141919",
    quote="We use gaussian filters (G1 and G2) for the low-pass and the high-pass filters. We define the cut-off "
    "frequency of each filter as the frequency for with the amplitude gain of the filter is 1/2.",
)
_FAR = Source(
    cite="A. Oliva, A. Torralba, P. G. Schyns, “Hybrid images”, ACM Transactions on Graphics 25 (2006) 527–532, §2",
    url="https://doi.org/10.1145/1141911.1141919",
    quote="The distance at which each component of a hybrid image is best seen and the distance at which the hybrid "
    "percept alternates can be fully determined as a function of the image size and the cut-off frequencies of the "
    "filters (expressed in cycles/image). … Note that the larger you display the images, the farther you will have to "
    "go in order to see the alternative image interpretation.",
)
_EYE = Source(
    cite="K. Matković, Tone Mapping Techniques and Color Image Difference in Global Illumination (thesis, TU Wien "
    "1998), “Contrast Sensitivity Function”, eq. 2.23, after J. L. Mannos, D. J. Sakrison (1974)",
    url="https://web.archive.org/web/20110912101320/http://www.cg.tuwien.ac.at/research/theses/matkovic/node20.html",
    quote="The contrast sensitivity function proposed by Manos and Sakrison is A(f) = 2.6·(0.0192 + 0.114·f)·"
    "e^(−(0.114·f)^1.1) … f in equation 2.23 is the spatial frequency of the visual stimuli given in cycles/degree. "
    "The function has a peak of value 1 aproximately at f=8.0 cycles/degree, and is meaningless for frequencies above "
    "60 cycles/degree.",
)
_ANGLE = Source(
    cite="Wikipedia, “Visual angle”, §Measuring and computing and §Examples",
    url="https://en.wikipedia.org/wiki/Visual_angle",
    quote="V = 2 arctan(S/(2D)). … If one looks at a one-centimeter object at a distance of one meter and a "
    "two-centimeter object at a distance of two meters, both subtend the same visual angle of about 0.01 rad or 0.57°.",
)
_PARSEVAL = Source(
    cite="Wikipedia, “Parseval's theorem”, lead",
    url="https://en.wikipedia.org/wiki/Parseval%27s_theorem",
    quote="In mathematics, Parseval's theorem usually refers to the result that the Fourier transform is unitary; "
    "loosely, that the sum (or integral) of the square of a function is equal to the sum (or integral) of the square "
    "of its transform.",
)

_PAGE = engine.Setup()
#: Where the page's 8 cm fill one degree, so that 8 waves across are 8 to a degree.
_ONE_DEGREE_M = 0.08 / (2 * math.tan(math.radians(1.0) / 2))


def _eye_by_hand(cpd: float) -> float:
    """The source's formula, its numbers written out again."""
    return 2.6 * (0.0192 + 0.114 * cpd) * math.exp(-((0.114 * cpd) ** 1.1))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "pair": "fish_cat",
        "distance_m": 0.5,
        "width_cm": 8.0,
        "low_cut": 8.0,
        "high_cut": 24.0,
        "show": "both",
    }
    out.update(values)
    return out


def _points() -> float:
    """The near layer's contrast from the picture the eye's curve leaves: the root of the points' mean square."""
    seen = engine.pictures(engine.Setup(distance_m=2.0, show="near"))[1]
    return math.sqrt(sum(value * value for value in seen) / len(seen))


CASES: tuple[Case, ...] = (
    Case(
        key="cut",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.gain(_PAGE.low_cut, _PAGE.low_cut),
        tolerance=1e-12,
        sources=(_CUT,),
        setting=_setting(show="far"),
    ),
    Case(
        key="peak",
        unit="",
        # The source's "peak of value 1 aproximately at f=8.0": its own formula gives 0.981 there.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Setup(distance_m=_ONE_DEGREE_M)).low_sensitivity,
        tolerance=0.03,
        sources=(_EYE,),
        setting=_setting(distance_m=_ONE_DEGREE_M),
    ),
    Case(
        key="angle",
        unit="°",
        # 4 cm from 4 m is 1 cm from 1 m: the source's 0.57°, rounded there to two places.
        expected=lambda: 0.57,
        measured=lambda: engine.figures(engine.Setup(distance_m=4.0, width_cm=4.0)).angle_deg,
        # Half of the last place given, 0.005 of 0.57.
        tolerance=0.009,
        sources=(_ANGLE,),
        setting=_setting(distance_m=4.0, width_cm=4.0),
    ),
    Case(
        key="lines",
        unit="",
        # V = 2·arctan(0.04/2) = 2.2915°; 24/2.2915 = 10.473 waves a degree; A = 0.936.
        expected=lambda: _eye_by_hand(24 / math.degrees(2 * math.atan(0.04 / 2.0))),
        measured=lambda: engine.figures(engine.Setup(distance_m=2.0)).high_sensitivity,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_EYE, _ANGLE),
        derived=True,
        setting=_setting(distance_m=2.0),
    ),
    Case(
        key="double",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Setup(width_cm=16.0)).swap_m / engine.figures(_PAGE).swap_m,
        # The same angle, twice the width: rounding only.
        tolerance=1e-9,
        sources=(_FAR, _ANGLE),
        derived=True,
        setting=_setting(width_cm=16.0),
    ),
    Case(
        key="points",
        unit="",
        expected=_points,
        measured=lambda: engine.figures(engine.Setup(distance_m=2.0)).contrast_near,
        # 65,536 points against 182 sums of squared waves: rounding only.
        tolerance=1e-9,
        sources=(_PARSEVAL, _EYE),
        derived=True,
        setting=_setting(distance_m=2.0, show="near"),
    ),
)
