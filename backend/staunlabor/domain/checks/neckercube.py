"""The cube that flips by itself, checked: the page's own run of the model against what was measured at the Necker cube
(the mean wait of five observers, the gamma shape over three displays) by the authors whose model it is; the model
without noise, which must stay with one reading; noise without fatigue, whose waits must scatter as much as they last;
the peak of the gamma distribution against Wikipedia's formula; and a reading twice as slow to tire, whose waits must
last twice as long (derived).

The runs are random ones, so two cases are held to a measurement's own error and one to the error of some 75 waits; the
seed is the page's. ``τ_a`` = 3 s is chosen, so the mean wait proves little; the shape is not adjusted to anything.
Pastukhov et al. were read whole in Europe PMC's open copy; the original of Laing and Chow (2002) was not.
"""

from __future__ import annotations

import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bistable_cube as engine

_PASTUKHOV = (
    "A. Pastukhov et al., “Multi-stable perception balances stability and sensitivity”, Frontiers in Computational "
    "Neuroscience 7 (2013) 17, "
)
_PASTUKHOV_URL = "https://doi.org/10.3389/fncom.2013.00017"

_MEAN = Source(
    cite=_PASTUKHOV + "Table 1, mean dominance period, NC (Necker cube)",
    url=_PASTUKHOV_URL,
    quote="6.6 ± 5 s",
)
_SHAPE = Source(
    cite=_PASTUKHOV + "Materials and Methods, Dominance distribution",
    url=_PASTUKHOV_URL,
    quote="Human dominance distributions were fitted well by Gamma distributions (shape parameter α = 3.7 ± 0.7), but "
    "not by either exponential or normal distributions",
)
_STILL = Source(
    cite=_PASTUKHOV + "Figure 3",
    url=_PASTUKHOV_URL,
    quote="Without neural noise, activities r1,2 approach one of two steady-states with disparate activity levels (one "
    "high, one low). With noise, transitions between the two steady-states occur at irregular intervals.",
)
_PLACE = Source(
    cite=_PASTUKHOV + "Figure 3 (F)",
    url=_PASTUKHOV_URL,
    quote="Dependence on I0, showing a central bistable regime flanked by oscillatory and stationary regimes on either "
    "side (β = 1.75, ϕa = 0.25).",
)
_CHANCE = Source(
    cite=_PASTUKHOV + "Results, Dynamical regimes of LC-model",
    url=_PASTUKHOV_URL,
    quote="A typical bistable dynamics is dominated by noise, resulting in irregular trajectories through state space, "
    "aperiodic dominance reversals, and an approximately exponential distribution of dominance times",
)
_EXPONENTIAL = Source(
    cite="Wikipedia, “Exponential distribution”, §Mean, variance, moments, and median",
    url="https://en.wikipedia.org/wiki/Exponential_distribution",
    quote="so the standard deviation is equal to the mean.",
)
_MODE = Source(
    cite="Wikipedia, “Gamma distribution”, table: mean, mode, variance",
    url="https://en.wikipedia.org/wiki/Gamma_distribution",
    quote="Mean αθ … Mode (α − 1)θ for α ≥ 1, 0 for α < 1 … Variance αθ²",
)
_TIRES = Source(
    cite=_PASTUKHOV + "equation 8",
    url=_PASTUKHOV_URL,
    quote="τa ȧ1,2 = −a1,2 + r1,2",
)

#: The page's first draw.
SEED = 2

_START = engine.Rivalry()
_QUIET = engine.Rivalry(noise=0.0)
_CHANCE_ONLY = engine.Rivalry(fatigue=0.0, noise=0.2)
_CLOCK = engine.Rivalry(fatigue=1.0, noise=0.0, recover_s=4.0)
_SLOW_CLOCK = engine.Rivalry(fatigue=1.0, noise=0.0, recover_s=8.0)


def _setting(r: engine.Rivalry) -> dict[str, float | str]:
    return {"fatigue": r.fatigue, "noise": r.noise, "grip": r.grip, "recover_s": r.recover_s}


@lru_cache(maxsize=8)
def _late_waits(r: engine.Rivalry) -> tuple[float, ...]:
    flips = engine.run(r, SEED, engine.RUN_S).flips
    return engine.waits([t for t in flips if t > engine.EARLY_S])


@lru_cache(maxsize=8)
def _reading(r: engine.Rivalry) -> engine.Reading:
    return engine.read(_late_waits(r))


def _known(value: float | None) -> float:
    assert value is not None
    return value


def _peak() -> float:
    """The run's waits summed by hand: αθ = m, αθ² = s², so θ = s²/m and the peak lies at m − θ."""
    row = _late_waits(_START)
    m = math.fsum(row) / len(row)
    return m - math.fsum((w - m) ** 2 for w in row) / (len(row) - 1) / m


CASES: tuple[Case, ...] = (
    Case(
        key="still",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(len(engine.run(_QUIET, SEED, engine.RUN_S).flips)),
        tolerance=0.0,
        sources=(_STILL, _PLACE),
        setting=_setting(_QUIET),
    ),
    Case(
        key="shape",
        unit="",
        expected=lambda: 3.7,
        measured=lambda: _known(_reading(_START).shape),
        # The source's own ± 0.7 is 19 %.
        tolerance=0.19,
        sources=(_SHAPE,),
        setting=_setting(_START),
    ),
    Case(
        key="mean",
        unit="s",
        expected=lambda: 6.6,
        measured=lambda: _known(_reading(_START).mean_s),
        # Five people whose means differ by 5 s: their mean is known to 5/√5 = 2.2 s, 34 %.
        tolerance=0.34,
        sources=(_MEAN,),
        setting=_setting(_START),
    ),
    Case(
        key="chance",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _known(_reading(_CHANCE_ONLY).scatter_s) / _known(_reading(_CHANCE_ONLY).mean_s),
        # Some 75 waits give the ratio to 1/√75 = 12 %.
        tolerance=0.12,
        sources=(_CHANCE, _EXPONENTIAL),
        setting=_setting(_CHANCE_ONLY),
    ),
    Case(
        key="peak",
        unit="s",
        expected=_peak,
        measured=lambda: _known(_reading(_START).likely_s),
        tolerance=1e-9,
        sources=(_MODE,),
        setting=_setting(_START),
    ),
    Case(
        key="twice",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: _known(_reading(_SLOW_CLOCK).mean_s) / _known(_reading(_CLOCK).mean_s),
        # The flip itself takes its 10 ms steps whatever τ_a is, so the shorter waits are a little too long: 2.1 %.
        tolerance=0.03,
        sources=(_TIRES,),
        derived=True,
        setting=_setting(_SLOW_CLOCK),
    ),
)
