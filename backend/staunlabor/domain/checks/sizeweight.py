"""The small box that feels heavier, checked: the densities of the experiment's widest pair, how much more density counts
between boxes of equal weight, and the largest illusion measured, against Pisu, Graf and Adams's paper; and derived from
their equation (2) that illusion itself, two boxes of one density, and the weight at which both feel alike.

Read on 2026-12-25: the paper and its first supplement. Its data set stands behind a wall that refused the reader (403), so
the measured value was read off its figure 3D.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import size_weight as engine

_CITE = (
    "V. Pisu, E. W. Graf, W. J. Adams, “The size-weight illusion and beyond: A new model of perceived weight”, "
    "PLOS Comput. Biol. 21(9), e1013496 (2025)"
)
_URL = "https://doi.org/10.1371/journal.pcbi.1013496"

_CUBES = Source(
    cite=f"{_CITE}, §2.3",
    url=_URL,
    quote="The middle cube (volume, weight, density: 750 cm3, 375 g, 0.5 g/cm3) was common to all three subsets. Volumes "
    "within each set increased in 100 cm3 steps … Density ratios for stimulus pairs were in the range 0.47–0.97 (less "
    "dense/ denser stimulus), 0.58–0.89 g/cm3 for equal weight (SWI) stimulus pairs.",
)
_THRICE = Source(
    cite=f"{_CITE}, §5.1",
    url=_URL,
    quote="the combined influence of the two densities on perceived weight is approximately three times larger for zero "
    "weight differences than for large weight differences.",
)
_FORMULA = Source(
    cite=f"{_CITE}, eq. (2)",
    url=_URL,
    quote="(w^1−w^2)=(β1−β3)(w1−w2)+β2(d1−d2)+(β4−β5)(d1−d2) N(|w1−w2|,0,σ2)",
)
_FITTED = Source(
    cite=f"{_CITE}, §5.1",
    url=_URL,
    quote="The model (Equation 1) explains 98% of the variance in the full dataset … Perceived weight is positively "
    "correlated with the object’s weight (ß1 = 1.23) and its density (ß2 = 126.43), and with the other object’s weight (ß3 = 0.13). … (ß4 = 27814), whereas the other object’s density has a negative "
    "influence (ß5 = -17919). Sigma for the Gaussian component is 76.44.",
)
_PEOPLE = Source(
    cite=f"{_CITE}, §2.2 and §2.4",
    url=_URL,
    quote="Thirty naïve participants … In each trial, participants simultaneously grasped and lifted both cubes in full "
    "visuo-haptic conditions … and verbally reported both objects’ weights using magnitude estimation.",
)
_MEASURED = Source(
    cite=f"{_CITE}, fig. 3D and its caption",
    url=_URL,
    quote="averaged across participants, error bars show ± 1 SEM. … (C, D) Equal weight (SWI) pairs: … (D) Data re-expressed "
    "as difference in perceived weight as a function of density difference",
)

#: The bell curve's top and what density counts for there, by hand from the source's numbers.
_TOP = 1 / (76.44 * math.sqrt(2 * math.pi))
_PULL = 126.43 + (27814 + 17919) * _TOP
#: Read off figure 3D at its largest difference in density: the mean and its error bar, g.
_READ_G = 111.0
_READ_ERROR_G = 16.0


def _alike_g() -> float:
    """The secant rule on equation (2) for 375 g in 550 cm³ against 950 cm³, starting from 420 and 450 g."""

    def felt(large: float) -> float:
        more = large - 375
        bell = _TOP * math.exp(-(more**2) / (2 * 76.44**2))
        return (1.23 - 0.13) * more + (126.43 + (27814 + 17919) * bell) * (large / 950 - 375 / 550)

    a, b = 420.0, 450.0
    for _ in range(8):
        if felt(a) != felt(b):
            a, b = b, b - felt(b) * (b - a) / (felt(b) - felt(a))
    return b


def _setting(**values: float) -> dict[str, float | str]:
    """The experiment's widest pair of equal weight, and what the case changes."""
    return {"small_cm3": 550.0, "large_cm3": 950.0, "small_g": 375.0, "large_g": 375.0, **values}


def _page(**values: float) -> engine.Figures:
    return engine.figures(engine.Boxes(**values))


CASES: tuple[Case, ...] = (
    Case(
        key="densities",
        unit="",
        expected=lambda: 0.58,
        measured=lambda: _page().large_density / _page().small_density,
        # The source rounds to two digits.
        tolerance=0.005 / 0.58,
        sources=(_CUBES,),
        setting=_setting(),
    ),
    Case(
        key="thrice",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: _page().pull / engine.density_pull(10 * engine.SIGMA_G),
        # "Approximately three times": the fitted numbers give 2.89.
        tolerance=0.05,
        sources=(_THRICE, _FITTED),
        setting=_setting(),
    ),
    Case(
        key="measured",
        unit="g",
        expected=lambda: _READ_G,
        measured=lambda: -_page().felt_g,
        # The error bar of the mean.
        tolerance=_READ_ERROR_G / _READ_G,
        sources=(_MEASURED, _PEOPLE),
        setting=_setting(),
    ),
    Case(
        key="illusion",
        unit="g",
        # 365.1·(375/550 − 375/950) = 104.8 g.
        expected=lambda: _PULL * (375 / 550 - 375 / 950),
        measured=lambda: -_page().felt_g,
        tolerance=1e-9,
        sources=(_FORMULA, _FITTED),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="material",
        unit="g",
        # The same density, so only the weights count: 1.10·200 = 220 g.
        expected=lambda: (1.23 - 0.13) * 200,
        measured=lambda: _page(small_g=275.0, large_g=475.0).felt_g,
        tolerance=1e-9,
        sources=(_FORMULA, _FITTED),
        derived=True,
        setting=_setting(small_g=275.0, large_g=475.0),
    ),
    Case(
        key="alike",
        unit="g",
        expected=_alike_g,
        measured=lambda: _page().balance_g,
        tolerance=1e-9,
        sources=(_FORMULA, _FITTED),
        derived=True,
        setting=_setting(large_g=436.0),
    ),
)
