"""Foam that falls by the clock, checked: Leike's own results, found again from his table by this site's search: the lifetimes of
two beers, the χ² of the third law-of-halves fit he calls larger, and the χ² by which he throws the linear law out. Two are derived
from his formulas by another way: the height after six minutes, through the e-function, and the straight line after 200 seconds.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import beer_foam as engine

_LEIKE = "A. Leike, “Demonstration of the exponential decay law using beer froth”, European Journal of Physics 23 (2002) 21, "
_URL = "https://doi.org/10.1088/0143-0807/23/1/304"

_TABLE = Source(
    cite=_LEIKE + "Table 1",
    url=_URL,
    quote="The data h_exp(t_i) and their errors Δh_exp(t_i) for three different beers. The last line contains the best estimates for τ "
    "together with their errors of 68% (95%) confidence. Erdinger Weissbier; Augustinerbräu München; Budweiser Budvar … χ²_min 11.1; "
    "12.5; 24.4 … τ_best ± Δτ 276 ± 7 (±14); 124 ± 6 (±12); 168 ± 4 (±8)",
)
_LAW = Source(
    cite=_LEIKE + "eq. (1)",
    url=_URL,
    quote="The phenomenological theory of exponential decay predicts the height as a function of time h_th(t) = h(0) exp(−t/τ). … "
    "during the time τ the amount 1 − 1/e ≈ 63% of the froth disappears.",
)
_LINEAR = Source(
    cite=_LEIKE + "eq. (5)",
    url=_URL,
    quote="one could test a model of linear decay of the froth h_th(t) = h(0)(1 − t/T) θ(T − t) where T is the time in which all the "
    "froth decays. … The minima of χ² are 129, 86 and 161.",
)


def _best(beer: str, law: str) -> engine.Figures:
    return engine.figures(engine.Setup(beer=beer, law=law))


CASES: tuple[Case, ...] = (
    Case(
        key="erdinger",
        unit="s",
        expected=lambda: 276.0,
        measured=lambda: _best("erdinger", "halves").best_half_s / math.log(2),
        # Whole seconds in the source.
        tolerance=0.5 / 276,
        sources=(_TABLE, _LAW),
        setting={"beer": "erdinger", "law": "halves", "half_s": 191.0},
    ),
    Case(
        key="budvar",
        unit="s",
        expected=lambda: 168.0,
        measured=lambda: _best("budvar", "halves").best_half_s / math.log(2),
        tolerance=0.5 / 168,
        sources=(_TABLE, _LAW),
        setting={"beer": "budvar", "law": "halves", "half_s": 116.0},
    ),
    Case(
        key="misfit",
        unit="",
        expected=lambda: 24.4,
        measured=lambda: _best("budvar", "halves").best_misfit,
        # The last digit he gives.
        tolerance=0.05 / 24.4,
        sources=(_TABLE,),
        setting={"beer": "budvar", "law": "halves", "half_s": 116.0},
    ),
    Case(
        key="straight",
        unit="",
        expected=lambda: 129.0,
        measured=lambda: _best("erdinger", "same").best_misfit,
        tolerance=0.5 / 129,
        sources=(_LINEAR,),
        setting={"beer": "erdinger", "law": "same", "half_s": 207.0},
    ),
    Case(
        key="six_minutes",
        unit="cm",
        # τ = 191 s/ln 2 put into his formula.
        expected=lambda: 17.0 * math.exp(-360.0 * math.log(2) / 191.0),
        measured=lambda: engine.figures(engine.Setup(half_s=191.0, time_s=360.0)).height_cm,
        tolerance=1e-9,
        sources=(_LAW, _TABLE),
        derived=True,
        setting={"beer": "erdinger", "law": "halves", "half_s": 191.0, "time_s": 360.0},
    ),
    Case(
        key="line_height",
        unit="cm",
        # T = 2·133 s: 14 cm less 200 times the 14/266 cm that go each second.
        expected=lambda: 14.0 - 200.0 * 14.0 / 266.0,
        measured=lambda: engine.figures(engine.Setup("budvar", "same", 133.0, 200.0)).height_cm,
        tolerance=1e-9,
        sources=(_LINEAR, _TABLE),
        derived=True,
        setting={"beer": "budvar", "law": "same", "half_s": 133.0, "time_s": 200.0},
    ),
)
