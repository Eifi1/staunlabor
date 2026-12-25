"""The hill everyone sees differently (the page ``contrastchart``): stripes that get finer to
the right and fainter upwards, and the edge where an eye loses them.

At every height of the chart the contrast is the same from left to right; the hill one sees at
its upper edge is the eye's. The visitor marks the highest place where he still sees stripes,
says how far away he sits, and compares with two averages of 96 adults.

**The chart** (:func:`light_at`). Campbell and Robson's of 1964, as Tardif, Watson, Giaschi and
Gosselin (Frontiers in Neuroscience 15, 2021, 626466) describe it: "a grating which varies
logarithmically in spatial frequency (SF) from left to right and in contrast from bottom to
top". Here from :data:`WAVES` waves across the picture on the left to the last on the right,
and over three powers of ten of contrast. Contrast is Michelson's, "the maximum luminance minus
the minimum luminance divided by twice the mean luminance" (Campbell and Robson, J. Physiol.
197, 1968, 551). The numbers of waves are chosen here, so that a screen can draw the finest.

**The angle** (:func:`waves_per_degree`). What counts for the eye is how many waves lie in one
degree of what it sees: with the picture ``W`` wide and ``D`` away, one degree straight ahead
covers ``D·π/180`` of it. Twice as far, twice as many waves to a degree.

**The hill** (:func:`sensitivity`). Sensitivity is one divided by the faintest contrast seen.
Its curve is Tardif's equation 1, a parabola over the logarithms, cut flat on its left. Two sets
of its four numbers stand here, both the averages of the same 96 adults (their Table 1):
:data:`CURVES` ``measured``, threshold by threshold with single patches of stripes, and
``drawn``, the third time they laid the curve on the chart by hand. The two differ, and the
paper's title says so: "The Curve Visible on the Campbell-Robson Chart Is Not the Contrast
Sensitivity Function". A curve of averaged numbers is not quite the average of the curves.

The paper calls ``β`` the full width at half maximum, in octaves. Its equation 1 as printed has
the curve at ``β/2`` octaves from the top at a **tenth** of its height, not at half (Lesmes's
form has a further factor of ``log10 2``). It is used as printed: so the measured curve reaches
contrast 1 at 59 waves a degree, where the eye's limit is said to be ("about 60 cpd",
Wikipedia); with the further factor it would be some 590. That agreement speaks for the reading, so it
is no wholly independent test of the curve.

**What it leaves out**, and the page says: how bright the picture is (dimmer, and the hill moves
to coarser stripes and down: Campbell and Robson's figure 4), age, glasses, how large the striped
patch is and how many stripes of a kind are in sight (fewer than four raise the threshold), the
screen's 256 greys, and that at the picture's edges one looks at it a little aslant.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.coloured_shadows import encode

#: Bounds: how far away the eye is and how wide the picture, cm.
DISTANCE_CM = (20.0, 600.0)
WIDTH_CM = (5.0, 60.0)
#: Waves to the picture's width, at its left and at its right edge.
WAVES = (2.0, 128.0)
#: The powers of ten of contrast from the picture's foot, 1, to its top, 0.001.
DECADES = 3.0
#: The places a hill is drawn at, less one; the chart's waves a degree, and how many to a doubling.
PLACES = 240
CHART_PER_DEG = (0.25, 64.0)
CHART_STEPS = 10


@dataclass(frozen=True)
class Curve:
    #: y_max: the sensitivity at the top.
    peak: float
    #: f_max: the waves a degree there.
    per_deg: float
    #: β, octaves: how wide the curve is where it has fallen to a tenth.
    octaves: float
    #: δ: how far below the top the left side is cut flat, powers of ten.
    cut: float


#: Tardif et al. (2021), Table 1, adults: "QUEST" and "Campbell-Robson", run 3.
CURVES = {
    "drawn": Curve(peak=722.51, per_deg=2.96, octaves=3.19, cut=1.01),
    "measured": Curve(peak=294.33, per_deg=3.62, octaves=5.13, cut=0.90),
}


@dataclass(frozen=True)
class Setup:
    distance_cm: float = 60.0
    width_cm: float = 16.0
    #: The visitor's mark, shares of the picture's width from the left and of its height from the foot.
    across: float = 0.5
    up: float = 0.5

    def __post_init__(self) -> None:
        if not DISTANCE_CM[0] <= self.distance_cm <= DISTANCE_CM[1]:
            raise ValueError("the eye is 20 cm to 6 m away")
        if not WIDTH_CM[0] <= self.width_cm <= WIDTH_CM[1]:
            raise ValueError("the picture is 5 to 60 cm wide")
        if not 0 <= self.across <= 1:
            raise ValueError("the mark stands on the picture, 0 to 1 across")
        if not 0 <= self.up <= 1:
            raise ValueError("the mark stands on the picture, 0 to 1 up")


def contrast_at(up: float) -> float:
    """``C = 10^(−3u)``: the contrast at a height, 1 at the picture's foot."""
    return 10 ** (-DECADES * up)


def _waves_at(across: float) -> float:
    """``n = n₀·(n₁/n₀)^x``: how many waves of the kind at this place would fill the picture."""
    return WAVES[0] * (WAVES[1] / WAVES[0]) ** across


def light_at(across: float, up: float) -> float:
    """The picture's light, 0 to 1, its mean ½. The phase is ``2π·(n − n₀)/ln(n₁/n₀)``, whose slope is ``2π·n``."""
    phase = 2 * math.pi * (_waves_at(across) - WAVES[0]) / math.log(WAVES[1] / WAVES[0])
    return (1 + contrast_at(up) * math.sin(phase)) / 2


def level_at(across: float, up: float) -> float:
    """The grey that gives this light on a screen (sRGB), 0 to 255, not rounded: the drawing dithers it."""
    return 255 * encode(light_at(across, up))


def waves_per_degree(s: Setup, across: float) -> float:
    """``f = n·D·(π/180)/W``: the stripes at a place as the eye has them, straight ahead."""
    return _waves_at(across) * math.radians(s.distance_cm) / s.width_cm


def place_of(s: Setup, per_deg: float) -> float:
    """Where on the picture so many waves fill a degree, from its left edge; outside 0 to 1 it is off the picture."""
    return math.log(per_deg / waves_per_degree(s, 0.0)) / math.log(WAVES[1] / WAVES[0])


def _log_sensitivity(curve: Curve, per_deg: float) -> float:
    """Equation 1: ``log y_max − (log(f/f_max)/(β·log 2/2))²``, on the left no lower than ``log y_max − δ``."""
    fallen = (math.log10(per_deg / curve.per_deg) / (curve.octaves * math.log10(2) / 2)) ** 2
    if per_deg < curve.per_deg:
        fallen = min(fallen, curve.cut)
    return math.log10(curve.peak) - fallen


def sensitivity(who: str, per_deg: float) -> float:
    """One divided by the faintest contrast at which such stripes are seen."""
    if who not in CURVES:
        raise ValueError("the hill is drawn or measured")
    return 10 ** _log_sensitivity(CURVES[who], per_deg)


@dataclass(frozen=True)
class Hill:
    #: Where on the picture its top stands, from the left edge: outside 0 to 1 it is off the picture.
    place: float
    #: A light and a dark stripe together there, on the picture, mm.
    peak_mm: float
    #: The finest pair still seen at full contrast, mm.
    finest_mm: float


def _hill(s: Setup, who: str) -> Hill:
    curve = CURVES[who]
    finest = curve.per_deg * 2 ** (curve.octaves / 2 * math.sqrt(math.log10(curve.peak)))
    degree_mm = 10 * math.radians(s.distance_cm)
    return Hill(place_of(s, curve.per_deg), degree_mm / curve.per_deg, degree_mm / finest)


@dataclass(frozen=True)
class ContrastchartFigures:
    #: The mark: the waves a degree there, the contrast, and one divided by it.
    per_deg: float
    contrast: float
    sensitivity: float
    #: The 96 adults' measured average for such stripes.
    average: float
    drawn: Hill
    measured: Hill


def figures(s: Setup) -> ContrastchartFigures:
    per_deg, contrast = waves_per_degree(s, s.across), contrast_at(s.up)
    return ContrastchartFigures(
        per_deg=per_deg,
        contrast=contrast,
        sensitivity=1 / contrast,
        average=sensitivity("measured", per_deg),
        drawn=_hill(s, "drawn"),
        measured=_hill(s, "measured"),
    )


def outline(s: Setup, who: str) -> list[tuple[float, float]]:
    """The hill on the picture, from the left: places across and up, as far as it stands above the foot."""
    points = []
    for i in range(PLACES + 1):
        across = i / PLACES
        up = math.log10(sensitivity(who, waves_per_degree(s, across))) / DECADES
        if up >= 0:
            points.append((across, up))
    return points


def both_hills() -> list[tuple[float, float, float]]:
    """The chart: waves a degree, and the sensitivity drawn and measured."""
    low, high = CHART_PER_DEG
    steps = round(CHART_STEPS * math.log2(high / low))
    rates = [low * 2 ** (i / CHART_STEPS) for i in range(steps + 1)]
    return [(f, sensitivity("drawn", f), sensitivity("measured", f)) for f in rates]
