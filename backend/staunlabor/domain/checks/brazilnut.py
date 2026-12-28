"""The Brazil nut in the shaken jar, checked: that the big one comes to the top, also when it is only twice as wide as the grains; from
what width on grains would merely trickle through; and derived: a nut alone in the jar, and one held up by a single grain.

The page draws the browser port (``simulate/brazilnut.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' statements by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shaken_nuts as engine

_ROSATO = Source(
    cite='A. Rosato, K. J. Strandburg, F. Prinz, R. H. Swendsen, "Why the Brazil nuts are on top: Size segregation of particulate '
    'matter by shaking", Physical Review Letters 58, 1038 (1987), abstract',
    url="https://doi.org/10.1103/PhysRevLett.58.1038",
    quote="When a can containing one large ball and a number of smaller ones is shaken, the large ball rises to the top",
)
_REVIEW = "https://arxiv.org/abs/cond-mat/0402205"
_NO_LIMIT = Source(
    cite='A. Kudrolli, "Size separation in vibrated granular matter" (2004), section 4.3.1',
    url=_REVIEW,
    quote="One also notes that there is no critical size required for the rise of the large particles.",
)
_RULE = Source(
    cite='A. Kudrolli, "Size separation in vibrated granular matter" (2004), section 4.3.1',
    url=_REVIEW,
    quote="In this step, a particle were allowed to either move down or horizontally through a random displacement provided it did "
    "not overlap with the position of other particles.",
)
_GAPS = Source(
    cite='T. Schwager, T. Pöschel, "Efficient numerical simulation of granular matter using the Bottom-To-Top Reconstruction '
    'method" (2006), introduction to the method',
    url="https://arxiv.org/abs/cond-mat/0611596",
    quote="does not exceed the Apollonian ratio r_A ≡ R_max/R_min = √3/(2 − √3) ≈ 6.46. Otherwise the smaller particles can fall "
    "into the gaps between the larger particles",
)
#: Heaps shaken anew for a check, and the most shakes each gets.
_SEEDS = (1, 2, 3)
_SHAKES = 100
#: Rounds a nut falls alone, one try each.
_TRIES = 40_000


def _setting(size: float) -> dict[str, float | str]:
    return {"size": size, "lift": 1.0, "seed": 1}


def _risen(size: float) -> float:
    """The share of three heaps whose nut comes to lie on top within a hundred shakes."""
    risen = 0
    for seed in _SEEDS:
        setup = engine.Setup(size, 1.0, seed)
        heap = engine.start(setup)
        while heap.top is None and heap.shakes < _SHAKES:
            engine.shake(heap, setup)
        risen += engine.figures(heap, setup).on_top
    return risen / len(_SEEDS)


def _alone() -> float:
    """How far a nut sinks a try on average, high up and with no grain in the jar."""
    setup = engine.Setup(3.0)
    high = 1e6
    heap = engine.Heap([engine.BOX / 2], [high], setup.seed)
    engine.advance(heap, setup, _TRIES)
    # Each round that happens to lower it by next to nothing counts as a rest, and the next one lifts it again.
    return (high + heap.shakes * setup.lift - heap.y[0]) / _TRIES


def _lowest(size: float, aside: float) -> float:
    """The lowest place the engine's own test of a try still allows a nut beside a grain on the floor."""
    heap = engine.Heap([0.0, 5.0 + aside], [0.0, 0.5], 1)
    blocked, free = size / 2, size / 2 + 2
    for _ in range(60):
        middle = (blocked + free) / 2
        if engine.is_free(heap, size, 0, 5.0, middle, {}):
            free = middle
        else:
            blocked = middle
    return free - size / 2


CASES: tuple[Case, ...] = (
    Case(
        key="top",
        unit="",
        expected=lambda: 1,
        measured=lambda: _risen(3.0),
        tolerance=1e-9,
        sources=(_ROSATO,),
        setting=_setting(3.0),
    ),
    Case(
        key="double",
        unit="",
        expected=lambda: 1,
        measured=lambda: _risen(2.0),
        tolerance=1e-9,
        sources=(_NO_LIMIT,),
        setting=_setting(2.0),
    ),
    Case(
        key="sieve",
        unit="",
        expected=lambda: 6.46,
        measured=engine.sieve_size,
        # The source prints two decimals.
        tolerance=1e-3,
        sources=(_GAPS,),
        # Nothing to set: the page's nuts stay below it.
        setting={},
    ),
    Case(
        key="alone",
        unit="",
        expected=lambda: 0.25 * (1 - 0.5 / (2 * (10 - 3))),
        measured=_alone,
        # Forty thousand random tries: their mean strays by 0.3 %.
        tolerance=1.5e-2,
        sources=(_RULE,),
        derived=True,
        setting={},
    ),
    Case(
        key="held",
        unit="",
        expected=lambda: 0.5 + math.sqrt(2**2 - 1**2) - 1.5,
        measured=lambda: _lowest(3.0, 1.0),
        tolerance=1e-9,
        sources=(_RULE,),
        derived=True,
        setting={},
    ),
)
