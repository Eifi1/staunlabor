"""The puppet that speaks, checked: the eye's weight and what is left of the scatter, against the two equations of Meijer and
others with the spreads Körding and others fitted; the middle, where neither sense dominates (Alais and Burr); and derived, the
same place and spread from the two bell curves multiplied and summed by hand, the weight that scatters least found by trying,
and eye and ear changed about.

Read on 2026-12-25. Alais and Burr's paper itself was not open to us (its copy in Florence's repository stands behind a check
for robots): only its abstract is quoted. No case holds the model against a measured person; Meijer and others found people's
eyes to weigh more than this, and the page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cue_combination as engine

_MEIJER = (
    "D. Meijer, S. Veselič, C. Calafiore, U. Noppeney, “Integration of audiovisual spatial signals is not consistent with "
    "maximum likelihood estimation”, Cortex 119, 74 (2019)"
)
_MEIJER_URL = "https://doi.org/10.1016/j.cortex.2019.03.026"
_KOERDING = "K. P. Körding et al., “Causal inference in multisensory perception”, PLoS ONE 2(9), e943 (2007)"
_KOERDING_URL = "https://doi.org/10.1371/journal.pone.0000943"

_WEIGHTS = Source(
    cite=f"{_MEIJER}, §2.1, eq. (1)",
    url=_MEIJER_URL,
    quote="First, an observer should integrate the unisensory location estimates ŜA and ŜV weighted in proportion to their "
    "relative sensory reliabilities: … where wV and wA are the sensory weights and reliability (r) is the inverse of the "
    "sensory variance (σ2).",
)
_VARIANCE = Source(
    cite=f"{_MEIJER}, §2.1, eq. (2)",
    url=_MEIJER_URL,
    quote="Second, the sensory variance of the integrated estimate is predicted to be lower than the sensory variance of "
    "either of the unisensory estimates: (2) σAV2 = σA2 σV2 / (σA2 + σV2) < min(σA2, σV2)",
)
_LEAST = Source(
    cite=f"{_MEIJER}, §1",
    url=_MEIJER_URL,
    quote="In order to obtain the most reliable and unbiased estimate (i.e., an estimate that is associated with the least "
    "variance or uncertainty) an observer should integrate redundant sensory information weighted in proportion to their "
    "relative reliabilities according to maximum likelihood estimation (MLE)",
)
_REPLICATION = Source(
    cite=f"{_MEIJER}, abstract",
    url=_MEIJER_URL,
    quote="The current pre-registered, large-scale (N = 36) replication study investigated the extent to which human "
    "behaviour for audiovisual localization is in line with maximum likelihood estimation. The acquired psychophysics data "
    "show that while observers were able to reduce their multisensory variance relative to the unisensory variances in "
    "accordance with MLE, they weighed the visual signals significantly stronger than predicted by MLE.",
)
_SPREADS = Source(
    cite=f"{_KOERDING}, Results, experiment 1",
    url=_KOERDING_URL,
    quote="We found the visual system to be relatively precise (σV = 2.14±0.22°) and the auditory system to be much less "
    "precise (σA = 9.2±1.1°).",
)
_PRODUCT = Source(
    cite=f"{_KOERDING}, Methods, “Optimally estimating the position”",
    url=_KOERDING_URL,
    quote="These conditionalized solutions are obtained by linearly weighing the different cues proportional to their inverse "
    "variances, as follows from the fact that the posterior is a product of Gaussians and thus a Gaussian itself.",
)
_ALAIS = Source(
    cite="D. Alais, D. Burr, “The ventriloquist effect results from near-optimal bimodal integration”, Current Biology 14, 257 "
    "(2004), abstract",
    url="https://doi.org/10.1016/j.cub.2004.01.029",
    quote="When visual localization is good, vision does indeed dominate and capture sound. However, for severely blurred "
    "visual stimuli (that are poorly localized), the reverse holds: sound captures vision. For less blurred stimuli, neither "
    "sense dominates and perception follows the mean position.",
)

#: The sources' spreads, and the page's two mouths, degrees.
_EYE, _EAR, _APART = 2.14, 9.2, 8.0


def _setting(eye: float = _EYE, ear: float = _EAR) -> dict[str, float | str]:
    return {"eye_deg": eye, "ear_deg": ear, "apart_deg": _APART}


def _page(eye: float = _EYE, ear: float = _EAR) -> engine.Figures:
    return engine.figures(engine.Stage(eye, ear, _APART))


def _summed() -> float:
    """The middle of the two bell curves' product, summed in steps of a hundredth of a degree from −80 to 80."""
    places = [k / 100 for k in range(-8000, 8001)]
    heights = [math.exp(-(x**2) / (2 * _EAR**2) - (x - _APART) ** 2 / (2 * _EYE**2)) for x in places]
    return sum(x * h for x, h in zip(places, heights, strict=True)) / sum(heights)


def _least() -> float:
    """The smallest spread any fixed weight ``w`` of the eye leaves, ``√((1 − w)²σ_A² + w²σ_V²)``, by narrowing in from both
    sides."""

    def spread(w: float) -> float:
        return math.hypot((1 - w) * _EAR, w * _EYE)

    low, high = 0.0, 1.0
    for _ in range(80):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        low, high = (low, b) if spread(a) < spread(b) else (a, high)
    return spread((low + high) / 2)


CASES: tuple[Case, ...] = (
    Case(
        key="weight",
        unit="",
        # 84.64/(84.64 + 4.5796) = 0.9487.
        expected=lambda: _EAR**2 / (_EAR**2 + _EYE**2),
        measured=lambda: _page().share,
        tolerance=1e-9,
        sources=(_WEIGHTS, _SPREADS),
        setting=_setting(),
    ),
    Case(
        key="spread",
        unit="°",
        # 2.14·9.2/√(4.5796 + 84.64) = 2.084.
        expected=lambda: _EYE * _EAR / math.sqrt(_EYE**2 + _EAR**2),
        measured=lambda: _page().spread_deg,
        tolerance=1e-9,
        sources=(_VARIANCE, _SPREADS, _REPLICATION),
        setting=_setting(),
    ),
    Case(
        key="middle",
        unit="°",
        # "the mean position": half of 8°.
        expected=lambda: _APART / 2,
        measured=lambda: _page(eye=_EAR).heard_deg,
        tolerance=1e-9,
        sources=(_ALAIS, _SPREADS),
        setting=_setting(eye=_EAR),
    ),
    Case(
        key="product",
        unit="°",
        expected=_summed,
        measured=lambda: _page().heard_deg,
        tolerance=1e-9,
        sources=(_PRODUCT, _SPREADS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="least",
        unit="°",
        expected=_least,
        measured=lambda: _page().spread_deg,
        tolerance=1e-9,
        sources=(_LEAST, _SPREADS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="swapped",
        unit="°",
        # What was the ear's weight is now the eye's: 8·4.5796/89.2196 = 0.411.
        expected=lambda: _APART * _EYE**2 / (_EYE**2 + _EAR**2),
        measured=lambda: _page(eye=_EAR, ear=_EYE).heard_deg,
        tolerance=1e-9,
        sources=(_WEIGHTS, _ALAIS),
        derived=True,
        setting=_setting(eye=_EAR, ear=_EYE),
    ),
)
