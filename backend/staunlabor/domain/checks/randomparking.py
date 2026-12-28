"""Random parking, checked: Rényi's constant as Wikipedia prints it, the average street by his formula against drawn ones, how
slowly the last places fill by Talbot and others' law; and derived: the kerb of three car lengths, which always takes two, and
the average on one of four, worked out by hand.

The page draws the browser port (``simulate/randomparking.ts``), held to this engine by ``simulate/cases``. The expected values
are worked from the sources' numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import car_parking_problem as engine

_WIKI = Source(
    cite='Wikipedia, "Random sequential adsorption", introduction',
    url="https://en.wikipedia.org/wiki/Random_sequential_adsorption",
    quote="For the one-dimensional parking-car problem, Renyi has shown that the maximum coverage is equal to "
    "θ₁ = ∫₀^∞ exp(−2 ∫₀^x (1−e^(−y))/y dy) dx = 0.7475979202534…",
)
_MATHWORLD = "https://mathworld.wolfram.com/RenyisParkingConstants.html"
_MEAN = Source(
    cite='E. W. Weisstein, "Rényi\'s Parking Constants", MathWorld, equation 11',
    url=_MATHWORLD,
    quote="In addition, M(x)=mx+m-1+O(x^(-n)) as x->infty for every positive integer n (Rényi 1958)",
)
_RULE = Source(
    cite='E. W. Weisstein, "Rényi\'s Parking Constants", MathWorld, equation 1',
    url=_MATHWORLD,
    quote="its mean M(x)=<N_x> satisfies M(x)={0 for 0<=x<1; 1 for x=1; 1+2/(x-1)int_0^(x-1)M(y)dy for x>1.",
)
_LATE = Source(
    cite="J. Talbot, G. Tarjus, P. R. Van Tassel, P. Viot, From Car Parking to Protein Adsorption (1999), section II A, "
    "equation 10",
    url="https://arxiv.org/abs/cond-mat/9906428",
    quote="The long-time kinetics, during which a small number of adsorption events occurs, can be obtained from Eq. (9) and "
    "are seen to display a power-law behavior. ρ∞σ − ρ(t)σ ≃ (e^(−2γ)/(ka σ²)) (1/t), where γ is the Euler constant.",
)
#: Euler's constant γ.
_EULER = 0.5772156649015329
#: How many streets are drawn for an average.
_STREETS = 1000


def _setting(street: int) -> dict[str, float | str]:
    start = engine.Setup()
    return {"street": street, "way": start.way, "bay": start.bay, "seed": start.seed}


def _mean(street: int) -> float:
    """The cars on average over a thousand drawn streets."""
    return sum(len(engine.park(engine.Setup(street=street, seed=seed))) for seed in range(_STREETS)) / _STREETS


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="",
        expected=lambda: 0.7475979202534,
        measured=lambda: engine.covered(math.inf),
        tolerance=1e-9,
        sources=(_WIKI,),
        # Nothing to set: the constant is that of an endless kerb.
        setting={},
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: 0.7475979202534 * (40 + 1) - 1,
        measured=lambda: _mean(40),
        # A thousand random streets: their mean strays by 0.04 of a car, 0.13 %.
        tolerance=5e-3,
        sources=(_MEAN, _WIKI),
        setting=_setting(40),
    ),
    Case(
        key="late",
        unit="",
        expected=lambda: math.exp(-2 * _EULER) / 100,
        measured=lambda: engine.covered(math.inf) - engine.covered(100),
        tolerance=1e-6,
        sources=(_LATE,),
        setting={},
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: 2,
        measured=lambda: _mean(3),
        tolerance=1e-9,
        sources=(_RULE,),
        derived=True,
        setting=_setting(3),
    ),
    Case(
        key="four",
        unit="",
        expected=lambda: 1 + 2 / 3 * (4 - 2 * math.log(2)),
        measured=lambda: _mean(4),
        # Random again: the mean of a thousand strays by 0.014 of a car, 0.5 %.
        tolerance=1.5e-2,
        sources=(_RULE,),
        derived=True,
        setting=_setting(4),
    ),
)
