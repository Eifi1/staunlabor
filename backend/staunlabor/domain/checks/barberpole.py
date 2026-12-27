"""Which way do the stripes go, checked: the ends' mean in a window five times as high as wide, against the prediction of
Pack, Gartland and Born; the same at three times, against what they measured in 66 nerve cells of awake monkeys; a round
window, against Wikipedia's "Barberpole illusion"; two sets of stripes, against the plaid equation of Stone, Watson and
Mulligan; a pole that turns once in ten seconds, against the lead of a screw (derived); and the ends as the page draws them,
counted, against the window's diagonal (derived).

There is no time loop: the page draws the browser port (``simulate/barberpole.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import aperture_problem as engine

_URL_PACK = "https://pmc.ncbi.nlm.nih.gov/articles/PMC6730032/"

_PACK = Source(
    cite="C. C. Pack, A. J. Gartland, R. T. Born, Integration of Contour and Terminator Signals in Visual Area MT of Alert "
    "Macaque, J. Neurosci. 24, 3268 (2004), Materials and Methods",
    url=_URL_PACK,
    quote="Thus, for aspect ratios of 1.5:1, 3:1, and 5:1, the values of the “terminator average predictions” are 11.3, "
    "26.6, and 33.7°, respectively.",
)
_CELLS = Source(
    cite="C. C. Pack, A. J. Gartland, R. T. Born, as above, Discussion",
    url=_URL_PACK,
    quote="For a barber pole with an aspect ratio of 3:1, this type of calculation predicts an angular deviation of 26.6° "
    "( Fig. 5 ). Our results yielded an average angular deviation of 23.3° for MT neurons.",
)
_ROUND = Source(
    cite="Wikipedia, “Barberpole illusion”, §Explanation",
    url="https://en.wikipedia.org/wiki/Barberpole_illusion",
    quote="In the case of a circular or square aperture, the perceived direction of movement is usually orthogonal to the "
    "orientation of the stripes (diagonal, in this case).",
)
_PLAID = Source(
    cite="L. S. Stone, A. B. Watson, J. B. Mulligan, Effect of Contrast on the Perception of Direction of a Moving Pattern, "
    "NASA Technical Memorandum 102234 (1989), equation (4): α = arctan[cotan θ (V₁ − V₂)/(V₁ + V₂)]",
    url="https://ntrs.nasa.gov/citations/19900006261",
    quote="where V1 and V2 are the speeds of the two grating components and θ is the plaid angle. Note that, when "
    "V1 = V2 = V, α is zero and the plaid is perceived to move straight up.",
)
_SHARED = Source(
    cite="E. H. Adelson, J. A. Movshon, Phenomenal coherence of moving visual patterns, Nature 300, 523 (1982), Fig. 1",
    url="https://www.cns.nyu.edu/~tony/Publications/adelson-movshon-1982.pdf",
    quote="The lines give the possible motions of each grating alone. Their intersection is the only shared motion, and "
    "corresponds to what is seen.",
)
_LEAD = Source(
    cite="Wikipedia, “Screw thread”, §Lead, pitch, and starts",
    url="https://en.wikipedia.org/wiki/Screw_thread",
    quote="Lead is the distance along the screw's axis that is covered by one complete rotation of the screw "
    "thread (360°).",
)

_PAGE = engine.Setup()
#: 5:1 with the slider's whole height.
_HIGH = engine.Setup(width_cm=4.0, height_cm=20.0)
_ROUND_WINDOW = engine.Setup(window="round", width_cm=10.0, slope_deg=60.0)
_CROSSED = engine.Setup(slope_deg=30.0, way="across", pattern="crossed")
#: A pole 10 cm across that turns once in 10 s: π cm/s at its surface, at 30° half of it across the stripes.
_POLE = engine.Setup(slope_deg=30.0, across_cm_s=math.pi / 2, width_cm=10.0, height_cm=20.0)
#: A window lying down, and stripes far from 45°.
_LYING = engine.Setup(slope_deg=30.0, width_cm=12.0, height_cm=6.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "slope_deg": setup.slope_deg,
        "period_cm": setup.period_cm,
        "across_cm_s": setup.across_cm_s,
        "width_cm": setup.width_cm,
        "height_cm": setup.height_cm,
        "window": setup.window,
        "way": setup.way,
        "pattern": setup.pattern,
    }


def _off_the_normal(setup: engine.Setup) -> float:
    f = engine.figures(setup)
    return f.ends.deg - f.across.deg


def _drawn_mean_deg(setup: engine.Setup) -> float:
    """The ends as drawn at 20 000 moments while one stripe passes: how many stand on either kind of edge, each kind times
    the way one of its ends goes from one moment to the next."""
    moments = 20_000
    step = setup.period_cm / math.sin(math.radians(setup.slope_deg)) / moments
    side, top = setup.width_cm / 2, setup.height_cm / 2
    upright = level = 0
    for k in range(moments):
        drawn = engine.ends(setup, (k + 0.5) * step, 0.0)
        on_side = sum(1 for x, _ in drawn if abs(x) == side)
        upright += on_side
        level += len(drawn) - on_side
    # One end on each kind of edge, a moment apart, while neither leaves its edge.
    before, after = engine.ends(setup, 0.1, 0.0), engine.ends(setup, 0.1 + step, 0.0)
    up = next(b[1] - a[1] for a, b in zip(before, after, strict=True) if a[0] == b[0] == side)
    along = next(b[0] - a[0] for a, b in zip(before, after, strict=True) if a[1] == b[1] == top)
    return math.degrees(math.atan2(upright * up, level * along))


CASES: tuple[Case, ...] = (
    Case(
        key="high",
        unit="°",
        # arctan((5 − 1)/(5 + 1)) = 33.690°, the source's 33.7°.
        expected=lambda: math.degrees(math.atan((5 - 1) / (5 + 1))),
        measured=lambda: _off_the_normal(_HIGH),
        tolerance=1e-9,
        sources=(_PACK,),
        setting=_setting(_HIGH),
    ),
    Case(
        key="cells",
        unit="°",
        expected=lambda: 23.3,
        measured=lambda: _off_the_normal(_PAGE),
        # A measured mean of cells that scatter by some 17° each: the model is 14 % above it.
        tolerance=0.2,
        sources=(_CELLS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="round",
        unit="°",
        # Stripes that fall at 60° have their normal at 90° − 60° above the right.
        expected=lambda: 90.0 - 60.0,
        measured=lambda: engine.figures(_ROUND_WINDOW).ends.deg,
        tolerance=1e-9,
        sources=(_ROUND,),
        setting=_setting(_ROUND_WINDOW),
    ),
    Case(
        key="crossed",
        unit="°",
        # Each normal 60° from the level: V₁ = 2, V₂ = 2·cos 120° = −1; arctan(cot 60° · 3/1) = 60°.
        expected=lambda: math.degrees(math.atan((2 - -1) / (2 + -1) / math.tan(math.radians(60)))),
        measured=lambda: engine.figures(_CROSSED).shared.deg,
        tolerance=1e-9,
        sources=(_PLAID, _SHARED),
        setting=_setting(_CROSSED),
    ),
    Case(
        key="pole",
        unit="cm/s",
        # Once round, 31.42 cm, a stripe at 30° rises by 31.42·tan 30° = 18.14 cm, in 10 s.
        expected=lambda: math.pi * 10 * math.tan(math.radians(30)) / 10,
        measured=lambda: engine.figures(_POLE).climb_cm_s,
        tolerance=1e-9,
        sources=(_LEAD,),
        derived=True,
        setting=_setting(_POLE),
    ),
    Case(
        key="counted",
        unit="°",
        # The diagonal of 12 by 6 cm.
        expected=lambda: math.degrees(math.atan(6 / 12)),
        measured=lambda: _drawn_mean_deg(_LYING),
        # Whole ends counted at 20 000 moments, where the page's figure has the average outright: 1e-4 of a difference.
        tolerance=1e-3,
        sources=(_PACK,),
        derived=True,
        setting=_setting(_LYING),
    ),
)
