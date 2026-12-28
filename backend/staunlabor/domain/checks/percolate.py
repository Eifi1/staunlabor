"""The water through the layer, checked: the outflow at one grain in ten against the formula that fitted a punched wire mesh; how many
layers let water through at the threshold and how many of their pores carry a current, against Grassberger's 100 million layers and
more; and derived, by hand: the flow round a single grain, and a straight way with a dead end on either side.

The page draws the browser port (``simulate/percolate.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import percolation as engine

_MESH = Source(
    cite="B. P. Watson, P. L. Leath, Conductivity in the two-dimensional-site percolation problem, Phys. Rev. B 9, 4893 (1974), abstract",
    url="https://doi.org/10.1103/PhysRevB.9.4893",
    quote="A new effective medium theory, which includes overlap effects of adjacent removed sites, is derived, which gives "
    "σ(x)/σ(0) = 1 − πx + πx²/2, in agreement with the experiment, except within the critical region.",
)
_GRASSBERGER = "https://arxiv.org/abs/cond-mat/9808095"
_TABLE = Source(
    cite="P. Grassberger, Conductivity Exponent and Backbone Dimension in 2-d Percolation (1998), table 1, site percolation, "
    "columns L, P_span and N",
    url=_GRASSBERGER,
    quote="16 … 0.518070 82.7607",
)
_BACKBONE = Source(
    cite="P. Grassberger, Conductivity Exponent and Backbone Dimension in 2-d Percolation (1998), section 2",
    url=_GRASSBERGER,
    quote="these are also those sites which carry non-zero current if the lattice is made of a finite resistance conductor, and a "
    "potential difference is applied between A and B",
)
_BARS = Source(
    cite="P. Grassberger, Conductivity Exponent and Backbone Dimension in 2-d Percolation (1998), introduction",
    url=_GRASSBERGER,
    quote="In a bus bar geometry two opposite sides of a quadratic lattice are connected to superconductors, while the other two "
    "sides are open.",
)
#: The side at the threshold, and how many layers are drawn for an average there.
_SIDE = 16
_LAYERS = 1000


def _setting(share: float, side: int, seed: int) -> dict[str, float | str]:
    return {"open": share, "side": side, "seed": seed}


def _outflow(share: float, seed: int) -> float:
    """The outflow of one small layer of three cells a side."""
    return engine.stream(3, engine.layer(engine.Setup(open=share, side=3, seed=seed))).outflow


@cache
def _carrying() -> float:
    """The pores that carry a current, on average over the drawn layers that let water through."""
    counts = []
    for k in range(_LAYERS):
        flow = engine.stream(_SIDE, engine.layer(engine.Setup(engine.THRESHOLD, _SIDE, engine.Setup().seed + k)))
        if flow.outflow > 0:
            counts.append(sum(share > 0 for share in flow.through))
    return sum(counts) / len(counts)


CASES: tuple[Case, ...] = (
    Case(
        key="mesh",
        unit="",
        expected=lambda: 1 - math.pi * 0.1 + math.pi * 0.1**2 / 2,
        measured=lambda: engine.average(0.9, 40, 20, engine.Setup().seed).outflow,
        # Twenty random layers: their mean strays by 0.007, 1 %; three times that.
        tolerance=3e-2,
        sources=(_MESH,),
        setting=_setting(0.9, 40, engine.Setup().seed),
    ),
    Case(
        key="span",
        unit="",
        expected=lambda: 0.518070,
        measured=lambda: engine.average(engine.THRESHOLD, _SIDE, _LAYERS, engine.Setup().seed).through,
        # A share of a thousand random layers strays by 0.016, 3 %; three times that.
        tolerance=9e-2,
        sources=(_TABLE,),
        setting=_setting(engine.THRESHOLD, _SIDE, engine.Setup().seed),
    ),
    Case(
        key="carrying",
        unit="",
        expected=lambda: 82.7607,
        measured=_carrying,
        # Some 500 layers, each straying by 29 %: 1.3 % for their mean; three times that.
        tolerance=4e-2,
        sources=(_TABLE, _BACKBONE),
        setting=_setting(engine.THRESHOLD, _SIDE, engine.Setup().seed),
    ),
    Case(
        key="ring",
        unit="",
        expected=lambda: (4 / 7) / (3 / 4),
        measured=lambda: _outflow(0.9, 19),
        tolerance=1e-9,
        sources=(_BARS,),
        derived=True,
        setting=_setting(0.9, 3, 19),
    ),
    Case(
        key="cross",
        unit="",
        expected=lambda: (1 / 4) / (3 / 4),
        measured=lambda: _outflow(0.5, 520),
        tolerance=1e-9,
        sources=(_BARS, _BACKBONE),
        derived=True,
        setting=_setting(0.5, 3, 520),
    ),
)
