"""Applause that finds one beat, checked: the least heed for a common beat against the Kuramoto model's own formula
(Wikipedia) and, with the numbers of Néda and others' simulation, against their equation (4); how much the crowd agrees
in the end against the model's equation for it, solved here in another way; just above the limit against the model's
formula for there; the page's thousand, stepped, against the same end; and, derived, that at half the pace half as many
claps are heard.

Read on 2026-12-28: Z. Néda, E. Ravasz, T. Vicsek, Y. Brechet, A.-L. Barabási, "Physics of the rhythmic applause",
Phys. Rev. E 61, 6987 (2000), as arXiv cond-mat/0006423, and "The sound of many hands clapping", Nature 403, 849 (2000),
as arXiv cond-mat/0003001; Wikipedia, "Kuramoto model". The task's "Applause" of Wikipedia has no word on how a beat
comes about and is not used.

What is measured is the engine's :func:`figures`, the numbers the page shows, held to the port by ``simulate/cases``.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import clapping_rhythm as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Kuramoto_model"
_CITE_PAPER = (
    "Z. Néda, E. Ravasz, T. Vicsek, Y. Brechet, A.-L. Barabási, “Physics of the rhythmic applause”, Phys. Rev. E 61, "
    "6987 (2000), arXiv:cond-mat/0006423"
)
_URL_PAPER = "https://arxiv.org/abs/cond-mat/0006423"

_LIMIT = Source(
    cite="Wikipedia, “Kuramoto model”, §Solutions for the large N limit",
    url=_URL_WIKI,
    quote="As coupling increases, there is a critical value Kc = 2/πg(0) such that when K < Kc, the long-term average "
    "of r = 0",
)
_SETTLED = Source(
    cite="Wikipedia, “Kuramoto model”, §Solutions for the large N limit",
    url=_URL_WIKI,
    quote="When g is unimodal and symmetric, then a stable state solution for the system is "
    "r = rK ∫_{−π/2}^{π/2} cos²θ g(Kr sin θ) dθ",
)
_NEAR = Source(
    cite="Wikipedia, “Kuramoto model”, §Solutions for the large N limit",
    url=_URL_WIKI,
    quote="but when K = Kc(1+μ), where μ > 0 is small, then r ≈ √(16/(πKc³)) √(μ/(−g″(0)))",
)
_EQUATION_4 = Source(
    cite=f"{_CITE_PAPER}, § II",
    url=_URL_PAPER,
    quote="For a Gaussian distribution of the oscillators natural frequencies, characterized by a D dispersion they "
    "got [7]: Kc = √(2/π³) D (4)",
)
_SIMULATION = Source(
    cite=f"{_CITE_PAPER}, § V",
    url=_URL_PAPER,
    quote="Considering an ensemble of N = 70 globally coupled rotators with a Gaussian distribution of their natural "
    "frequencies (ω = 2πs⁻¹, D = 2π/6.9s⁻¹ and K = 0.8s⁻¹) … In the given setup we have K < Kc, and thus no "
    "synchronization should appear. However, at t1 = 21s time moment we double the natural oscillation period of each "
    "oscillators, and as observable in Fig. 6a synchronization gradually evolves.",
)
_QUIETER = Source(
    cite="Z. Néda, E. Ravasz, Y. Brechet, T. Vicsek, A.-L. Barabási, “The sound of many hands clapping”, Nature 403, "
    "849 (2000), arXiv:cond-mat/0003001",
    url="https://arxiv.org/abs/cond-mat/0003001",
    quote="Thus, the decrease in the average noise intensity is a consequence of the period doubling, since there is "
    "less clapping in unit time.",
)

#: The page's start, written out again: claps a second, their spread, the heed.
_RATE = 4.0
_SIGMA = 0.145 * _RATE
_HEED = 0.65
#: The paper's simulation: one clap a second, a spread of 1/6.9 of it, K = 0.8 rad/s.
_PAPER_SPREAD = 100 / 6.9
_PAPER_HEED = 0.8 / (2 * math.pi)
#: This far above the limit the third formula is asked.
_MU = 0.01
#: The run: so many draws, each for so long, s.
_DRAWS = (1, 2, 3)
_SETTLED_S = 20.0


def _bell(pace: float, sigma: float) -> float:
    """The bell curve ``g`` over the paces, both in claps a second."""
    return math.exp(-((pace / sigma) ** 2) / 2) / (sigma * math.sqrt(2 * math.pi))


def _settled_by_hand(heed: float, sigma: float) -> float:
    """The source's equation, put in again and again: ``r`` from the last ``r``, the integral by Simpson's rule."""
    r, n = 1.0, 400
    h = math.pi / n
    for _ in range(200):
        total = 0.0
        for k in range(n + 1):
            weight = 1 if k in (0, n) else 4 if k % 2 else 2
            angle = -math.pi / 2 + k * h
            total += weight * math.cos(angle) ** 2 * _bell(heed * r * math.sin(angle), sigma)
        r = r * heed * total * h / 3
    return r


def _just_above(sigma: float, mu: float) -> float:
    """The source's formula just above the limit; ``g″(0) = −g(0)/σ²``."""
    limit = 2 / (math.pi * _bell(0, sigma))
    return math.sqrt(16 / (math.pi * limit**3)) * math.sqrt(mu * sigma**2 / _bell(0, sigma))


def _shown(hall: engine.Hall) -> engine.ApplauseFigures:
    """The page's figures that do not hang on the run."""
    return engine.figures(engine.begin(hall.count, 1), hall)


@cache
def _after(seed: int) -> tuple[float, float]:
    """The page's thousand at half the pace after twenty seconds: the agreement and the claps a second and person."""
    hall = engine.Hall(mode="half")
    run = engine.advance(engine.begin(hall.count, seed), hall, round(_SETTLED_S / engine.STEP_S))
    shown = engine.figures(run, hall)
    return shown.order, shown.claps_hz


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "count": 1000.0,
        "rate_hz": _RATE,
        "spread_pct": 14.5,
        "heed_hz": _HEED,
        "mode": "half",
        "seed": 1.0,
    }
    out.update(values)
    return out


_NEAR_HEED = (1 + _MU) * 2 / (math.pi * _bell(0, _SIGMA / 2))

CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="1/s",
        # 2/(π·g(0)) with g(0) = 1/(0.58·√(2π)) = 0.6878 s: 0.9255 claps a second, more than the 0.65 there are.
        expected=lambda: 2 / (math.pi * _bell(0, _SIGMA)),
        measured=lambda: _shown(engine.Hall(mode="fast")).limit_hz,
        tolerance=1e-12,
        sources=(_LIMIT,),
        setting=_setting(mode="fast"),
    ),
    Case(
        key="paper",
        unit="1/s",
        # √(2/π³)·2π/6.9 = 0.2313 a second, above their 0.8/2π = 0.1273; half of it, 0.1156, is below.
        expected=lambda: math.sqrt(2 / math.pi**3) * 2 * math.pi / 6.9,
        measured=lambda: _shown(engine.Hall(70, 1.0, _PAPER_SPREAD, _PAPER_HEED, "half")).fast_limit_hz,
        tolerance=1e-12,
        sources=(_EQUATION_4, _SIMULATION),
        setting=_setting(count=70.0, rate_hz=1.0, spread_pct=_PAPER_SPREAD, heed_hz=_PAPER_HEED),
    ),
    Case(
        key="settled",
        unit="",
        # 0.8119, the equation's only solution above naught with a heed of 0.65 and a spread of 0.29.
        expected=lambda: _settled_by_hand(_HEED, _SIGMA / 2),
        measured=lambda: _shown(engine.Hall(mode="half")).settles,
        tolerance=1e-9,
        sources=(_SETTLED,),
        setting=_setting(),
    ),
    Case(
        key="near",
        unit="",
        # One per cent above the limit; the formula is the first term of a series, whose next is about as small as μ.
        expected=lambda: _just_above(_SIGMA / 2, _MU),
        measured=lambda: _shown(engine.Hall(heed_hz=_NEAR_HEED, mode="half")).settles,
        tolerance=0.02,
        sources=(_NEAR, _LIMIT),
        setting=_setting(heed_hz=_NEAR_HEED),
    ),
    Case(
        key="crowd",
        unit="",
        # The equation is of a crowd without end; a drawn thousand has a spread and a mean of its own, some per cent off.
        expected=lambda: _settled_by_hand(_HEED, _SIGMA / 2),
        measured=lambda: sum(_after(seed)[0] for seed in _DRAWS) / len(_DRAWS),
        tolerance=0.03,
        sources=(_SETTLED,),
        setting=_setting(),
    ),
    Case(
        key="quieter",
        unit="1/s",
        # Half of four claps a second. The mean of a thousand drawn paces is off by 0.5 per cent, and three seconds end
        # in the middle of a clap.
        expected=lambda: _RATE / 2,
        measured=lambda: _after(1)[1],
        tolerance=0.02,
        sources=(_QUIETER, _SIMULATION),
        derived=True,
        setting=_setting(),
    ),
)
