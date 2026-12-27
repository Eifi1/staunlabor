"""The still picture that seems to turn, checked: a straight curve adds up to naught whatever the greys; a quarter and three
quarters of white's light cancel; the measured opposite pair turns the opposite way; the opposite direction is as strong as
the usual one at best; an accelerating curve turns the sign round; and the page's start worked out by hand (derived).

The first and the last two of the model's cases are read from Bach and Atala-Gérard's own paper (2020), the opposite pair from
their measurement (2017). All were read in Europe PMC's full text on 2026-12-25. The expected values are worked from the
sources' statements, never from the engine's sums.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import peripheral_drift as engine

_MODEL_CITE = (
    "M. Bach & L. Atala-Gérard, “The Rotating Snakes Illusion Is a Straightforward Consequence of Nonlinearity in Arrays "
    "of Standard Motion Detectors”, i-Perception 11(5) (2020)"
)
_MODEL_URL = "https://doi.org/10.1177/2041669520958025"
_SUM = Source(
    cite=f"{_MODEL_CITE}, First Approximation: Pattern Appearance, equation (2)",
    url=_MODEL_URL,
    quote="the sum d∑ of four detectors, stimulated by a full Snake cycle, will be given by "
    "dΣ = f(gp·gb − gp·g1) + f(gp·g1 − gp·gw) + f(gp·gw − gp·g2) + f(gp·g2 − gp·gb). "
    "Note that d∑ will collapse to zero if f is the identity function.",
)
_VALLEY = Source(
    cite=f"{_MODEL_CITE}, caption of Figure 2",
    url=_MODEL_URL,
    quote="The second (g₁, g2) pair (25%, 75%) is from the “valley” between the two regions (the diagonal), and for "
    "symmetry reasons yields a zero net motion output.",
)
_EQUAL = Source(
    cite=f"{_MODEL_CITE}, Discussion",
    url=_MODEL_URL,
    quote="there is no quantitative prediction, and it predicts equal strength for the “island of opposite rotation” which "
    "perceptually is markedly weaker.",
)
_SIGN = Source(
    cite=f"{_MODEL_CITE}, caption of Figure 4",
    url=_MODEL_URL,
    quote="Accelerating nonlinearities also lead to a net motion output, with an inverted sign (direction) of apparent "
    "motion compared to saturating nonlinearities.",
)
_CURVE = Source(
    cite=f"{_MODEL_CITE}, A New, Simple Computational Model",
    url=_MODEL_URL,
    quote="We tested various sigmoid functions that all share the property of being rotationally symmetric around zero, "
    "including the arc tangent, hyperbolic tangent, and logistic function.",
)
_ISLAND = Source(
    cite="L. Atala-Gérard & M. Bach, “Rotating Snakes Illusion—Quantitative Analysis Reveals a Region in Luminance Space "
    "With Opposite Illusory Rotation”, i-Perception 8(1) (2017), Abstract",
    url="https://doi.org/10.1177/2041669517691779",
    quote="Surprisingly, we detected a second “island” around (70%, 95%) with opposite direction of the illusory rotation "
    "and weaker illusion.",
)


def _setting(first: float, second: float, curve: str = "saturating") -> dict[str, float | str]:
    return {"first_percent": first, "second_percent": second, "curve": curve, "steepness": 3.0}


def _by_hand() -> float:
    """20 and 60 per cent, half of it: 0.1 and 0.4 one way, 0.2 and 0.3 the other, three times as much under the arc tangent."""
    return (math.atan(0.6) + math.atan(0.9) - math.atan(0.3) - math.atan(1.2)) / math.atan(3)


CASES: tuple[Case, ...] = (
    Case(
        key="straight",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Pattern(curve="straight")).net,
        # Rounding only.
        tolerance=1e-12,
        sources=(_SUM,),
        setting=_setting(20.0, 60.0, "straight"),
    ),
    Case(
        key="valley",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Pattern(25.0, 75.0)).net,
        tolerance=1e-12,
        sources=(_VALLEY,),
        setting=_setting(25.0, 75.0),
    ),
    Case(
        key="opposite",
        unit="",
        expected=lambda: -1.0,
        measured=lambda: float(engine.figures(engine.Pattern(70.0, 95.0)).direction),
        tolerance=1e-12,
        sources=(_ISLAND,),
        setting=_setting(70.0, 95.0),
    ),
    Case(
        key="as_strong",
        unit="",
        # Minus one time the most the usual direction gets.
        expected=lambda: -1.0,
        measured=lambda: engine.figures(engine.Pattern(50.0, 100.0)).share or 0.0,
        tolerance=1e-9,
        sources=(_EQUAL,),
        setting=_setting(50.0, 100.0),
    ),
    Case(
        key="accelerating",
        unit="",
        expected=lambda: -1.0,
        measured=lambda: float(engine.figures(engine.Pattern(curve="accelerating")).direction),
        tolerance=1e-12,
        sources=(_SIGN,),
        setting=_setting(20.0, 60.0, "accelerating"),
    ),
    Case(
        key="by_hand",
        unit="",
        expected=_by_hand,
        measured=lambda: engine.figures(engine.Pattern()).net,
        tolerance=1e-9,
        sources=(_SUM, _CURVE),
        derived=True,
        setting=_setting(20.0, 60.0),
    ),
)
