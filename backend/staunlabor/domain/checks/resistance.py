"""The one that is left, checked: the mutation rate worked out from experiment 23's
empty cultures, against Zheng's figure; the survivors of a culture in the mean and
their variance, against the moments of Lea and Coulson's process; the share of
cultures with five survivors at most, against Lea and Coulson's own algorithm;
the median, against their rule for it; and the cultures of experiment 23 with more
than five, against the model.

Luria and Delbrück's paper itself (*Genetics* 28, 491, 1943) could not be opened:
its free copies stand behind a bot check. Its experiment 23 comes from Zheng's
teaching paper of 2024 and from the points of figure 5 of Holmes et al. (2017),
whose frequencies are the counts over a hundred: they add up to 87 cultures, 29 of
them empty, as Zheng has them. Zheng's review of 1999 was read as the publisher's
scan at Zenodo, whose formulas its text layer garbles; they are written out here in
plain signs, and the moments were worked out again by hand from the model.

There is no time loop: the page draws the browser port (``simulate/resistance.ts``),
held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import drug_resistance as engine

_REVIEW = "Q. Zheng, “Progress of a half century in the study of the Luria–Delbrück distribution”, "
_REVIEW += "Math. Biosci. 162 (1999) 1–32"
_URL_REVIEW = "https://zenodo.org/records/1259661"

_RATE = Source(
    cite="Q. Zheng, “What are we missing in teaching the Luria-Delbrück experiment?”, "
    "J. Microbiol. Biol. Educ. 25 (2024) e00161-23",
    url="https://doi.org/10.1128/jmbe.00161-23",
    quote="Experiment 23 comprised 87 cultures, 29 of which contained no mutants. Thus, m = −log (29/87) = 1.10. "
    "Because each culture had 2.4 × 10⁸ cells, the mutation rate was 4.58 × 10⁻⁹ mutations per cell division.",
)
_START = Source(
    cite="C. M. Holmes, M. Ghafari, A. Abbas, V. Saravanan, I. Nemenman, “Luria-Delbrück, revisited: the classic "
    "experiment does not rule out Lamarckian evolution”, Phys. Biol. 14 (2017) 055004, §4 (arXiv:1701.05627)",
    url="https://arxiv.org/abs/1701.05627",
    quote="Our analysis was based on a very simplified model of the process: we started each colony with a "
    "Poisson-distributed (mean 135) wild-type bacteria and allowed them to replicate synchronously for exactly 21 times",
)
_TAIL = Source(
    cite="C. M. Holmes et al., “Luria-Delbrück, revisited”, Phys. Biol. 14 (2017) 055004, §3.2 and figure 5",
    url="https://arxiv.org/abs/1701.05627",
    quote="This is because the experimental data has a tail that is heavier than typical realizations of even the "
    "Darwinian model would predict. Indeed, Luria and Delbrück themselves noted this excessively heavy tail.",
)
_MOMENTS = Source(
    cite=f"{_REVIEW}, eqs. (52) and (53) for β₁ = β₂ = β (μ here per unit of time)",
    url=_URL_REVIEW,
    quote="E[X(t)] = μ t e^(β₁t), β₁ = β₂ … Var[X(t)] = (2μ/β₁) e^(β₁t) (e^(β₁t) − 1) − μ t e^(β₁t), β₁ = β₂.",
)
_ALGORITHM = Source(
    cite=f"{_REVIEW}, §5.4 with eqs. (88) and (89)",
    url=_URL_REVIEW,
    quote="Lea and Coulson [4] devised the oldest algorithm for computing (approximately) the probability function of "
    "the number of mutants.",
)
_MEDIAN = Source(
    cite="Wikipedia, “Luria–Delbrück experiment”, §Description of the test",
    url="https://en.wikipedia.org/wiki/Luria%E2%80%93Delbr%C3%BCck_experiment",
    quote="The Lea–Coulson method of the median was introduced in 1949. This method is based on the equation "
    "r/m − ln(m) − 1.24 = 0. where: r = median number of colonies on one plate containing the indicator "
    "(e.g. rifampicin, sodium chlorate, streptomycin)",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_CULTURES, _EMPTY, _CELLS, _FROM = 87, 29, 2.4e8, 135
_ZHENG_RATE = 4.58e-9
#: Experiment 23's cultures with 6–20, 21–100 and 101–500 survivors, off Holmes et al.'s figure 5.
_ABOVE_FIVE = (5 + 6) + (7 + 5) + (2 + 4)
#: The first of the engine's bins above five survivors: 6–20.
_SIX_AND_MORE = engine.BINS.index(6)
_PAGE = engine.Culture()
#: Fifteen mutations a culture, for the median.
_FIFTEEN_RATE = 15 / (_CELLS - _FROM)


def _mean() -> float:
    """135 cells' offspring: ``135·μ·t·e^t`` with ``e^t = N/135``."""
    grown = _CELLS / _FROM
    return _FROM * _ZHENG_RATE * math.log(grown) * grown


def _variance() -> float:
    grown = _CELLS / _FROM
    return _FROM * (2 * _ZHENG_RATE * grown * (grown - 1) - _ZHENG_RATE * math.log(grown) * grown)


def _up_to(most: int) -> float:
    """Lea and Coulson's algorithm: ``pₙ = e^(−m)·Σ C_{j,n}·m^j/j!`` with
    ``C_{1,n} = 1/(n(n+1))`` and ``C_{j,n} = j/(j+n)·C_{j−1,n−1} + (n−1)/(j+n)·C_{j,n−1}``."""
    m = _ZHENG_RATE * (_CELLS - _FROM)
    c: dict[tuple[int, int], float] = {}
    total = 1.0
    for n in range(1, most + 1):
        for j in range(1, n + 1):
            c[j, n] = (
                1 / (n * (n + 1))
                if j == 1
                else j / (j + n) * c[j - 1, n - 1] + (n - 1) / (j + n) * c.get((j, n - 1), 0.0)
            )
            total += c[j, n] * m**j / math.factorial(j)
    return math.exp(-m) * total


def _setting(rate: float = _ZHENG_RATE) -> dict[str, float | str]:
    """The page's "Set it up": the cultures, the page's dice, the drug given."""
    return {"rate": rate, "cells": _CELLS, "seed": float(engine.EXHIBIT_SEED), "story": "before"}


CASES: tuple[Case, ...] = (
    Case(
        key="rate",
        unit="",
        expected=lambda: _ZHENG_RATE,
        measured=lambda: engine.rate_from_empty(_EMPTY, _CULTURES, _CELLS) or 0.0,
        # −ln(29/87)/2.4e8 = 4.5776e-9; the source gives three digits.
        tolerance=0.0011,
        sources=(_RATE,),
        setting=_setting(),
    ),
    Case(
        key="up_to_five",
        unit="",
        expected=lambda: _up_to(5),
        measured=lambda: sum(engine.distribution(_PAGE, True)[:6]),
        # Their algorithm lets the culture grow from nothing; from 135 cells the difference is a millionth.
        tolerance=1e-5,
        sources=(_ALGORITHM,),
        setting=_setting(),
    ),
    Case(
        key="average",
        unit="",
        # 4.58e-9 · 2.4e8 · ln(2.4e8/135) = 15.82.
        expected=_mean,
        measured=lambda: engine.figures(_PAGE, True).mean,
        tolerance=1e-9,
        sources=(_MOMENTS, _START),
        setting=_setting(),
    ),
    Case(
        key="variance",
        unit="",
        # 3.91 million, 247,000 times the mean; a Poisson's would be the mean.
        expected=_variance,
        measured=lambda: engine.figures(_PAGE, True).variance,
        tolerance=1e-9,
        sources=(_MOMENTS, _START),
        setting=_setting(),
    ),
    Case(
        key="median",
        unit="",
        # 15·(ln 15 + 1.24) = 59.2; the model's median is a whole number, 60.
        expected=lambda: 15 * (math.log(15) + 1.24),
        measured=lambda: float(engine.figures(engine.Culture(rate=_FIFTEEN_RATE), True).median or 0),
        tolerance=0.02,
        sources=(_MEDIAN,),
        setting=_setting(_FIFTEEN_RATE),
    ),
    Case(
        key="above_five",
        unit="",
        # 29 of 87 cultures; the model has 18.3. Twice the scatter of its own count is 7.6, 26 % of 29:
        # the experiment lies beyond it, as the source says.
        expected=lambda: float(_ABOVE_FIVE),
        measured=lambda: _CULTURES * sum(engine.expected_bins(engine.distribution(_PAGE, True))[_SIX_AND_MORE:]),
        tolerance=0.4,
        sources=(_TAIL, _RATE),
        setting=_setting(),
    ),
)
