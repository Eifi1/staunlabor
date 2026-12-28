"""Four weights for forty loads, checked: how far 1, 3, 9 and 27 kg reach with both pans and 1, 2, 4 and 8 kg with one, against E. O'Shea's
article on Bachet's problem; his weighing of 20 and Wikipedia's of 60; the reach of five weights by his formula; and, derived, how many loads
are left if the powers of three stand on the right pan alone.

What is measured is the engine's :func:`reach`, :func:`solve`, :func:`figures` and :func:`ladder`, the numbers the page shows. The sources
weigh pounds and grams; the page's kilograms are the same whole numbers. Fibonacci, Bachet, and Hardy and Wright were not read, only what
O'Shea says of them.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import balanced_ternary as engine

_OSHEA = "E. O'Shea, 'Bachet's Problem: As Few Weights to Weigh Them All', arXiv 1010.5486 (2010)"
_OSHEA_URL = "https://arxiv.org/abs/1010.5486"

_FOUR = Source(
    cite=f"{_OSHEA}, p. 2",
    url=_OSHEA_URL,
    quote="Bachet’s problem needs no more than four weights and these (unique) pound weights are 1,3,9 and 27.",
)
_TWENTY = Source(
    cite=f"{_OSHEA}, p. 2",
    url=_OSHEA_URL,
    quote="he noticed [12] that 1, 3, 9, 27 can be used to uniquely weigh every integer weight between 1 and 40. For example, the figure "
    "displays that 20 = −1 + 3 − 9 + 27",
)
_ONE_PAN = Source(
    cite=f"{_OSHEA}, p. 12",
    url=_OSHEA_URL,
    quote="The one-scale variant is that of minimal (0, 1)-partitions. Note that for m = 15, there is a unique solution given by "
    "15 = 1 + 2 + 4 + 8.",
)
_FORMULA = Source(
    cite=f"{_OSHEA}, p. 5",
    url=_OSHEA_URL,
    quote="1 + 3 + 3² + · · · + 3ⁿ is the unique Bachet partition for m = ½(3ⁿ⁺¹ − 1).",
)
_SIXTY = Source(
    cite="Wikipedia, “Balanced ternary”, §Other applications",
    url="https://en.wikipedia.org/wiki/Balanced_ternary",
    quote="with weights for each power of 3 through 81, a 60-gram object (60dec = 1T1T0bal3) will be balanced perfectly with an 81 gram "
    "weight in the other pan, the 27 gram weight in its own pan, the 9 gram weight in the other pan, the 3 gram weight in its own pan, "
    "and the 1 gram weight set aside.",
)

_THREES = engine.SETS["threes"]


def _right_kg(load_kg: int, weights: tuple[int, ...]) -> float:
    """What the right pan carries once the engine has laid the weights and the pans are level."""
    places = engine.solve(load_kg, weights)
    assert places is not None
    shown = engine.figures(engine.Weighing(load_kg, weights, places))
    assert shown.over_kg == 0
    return shown.right_kg


CASES: tuple[Case, ...] = (
    Case(
        key="forty",
        unit="kg",
        expected=lambda: 40,
        measured=lambda: engine.reach(_THREES).both_to_kg,
        tolerance=1e-9,
        sources=(_FOUR, _TWENTY),
        setting={"set": "threes", "load_kg": 40},
    ),
    Case(
        key="twenty",
        unit="kg",
        # 20 = −1 + 3 − 9 + 27: 27 and 3 on the right.
        expected=lambda: 27 + 3,
        measured=lambda: _right_kg(20, _THREES),
        tolerance=1e-9,
        sources=(_TWENTY,),
        setting={"set": "threes", "load_kg": 20},
    ),
    Case(
        key="fifteen",
        unit="kg",
        expected=lambda: 15,
        measured=lambda: engine.reach(engine.SETS["twos"]).right_only_to_kg,
        tolerance=1e-9,
        sources=(_ONE_PAN,),
        setting={"set": "twos", "load_kg": 15},
    ),
    Case(
        key="sixty",
        unit="kg",
        expected=lambda: 81 + 9,
        measured=lambda: _right_kg(60, (*_THREES, 81)),
        tolerance=1e-9,
        sources=(_SIXTY,),
        # Nothing to set: the page has no fifth weight.
        setting={},
    ),
    Case(
        key="five",
        unit="kg",
        expected=lambda: (3**5 - 1) / 2,
        measured=lambda: engine.ladder(5)[-1].most_kg,
        tolerance=1e-9,
        sources=(_FORMULA,),
        setting={},
    ),
    Case(
        key="alone",
        unit="",
        # Every load has one way only, so no two of the 2⁴ choices weigh the same; the empty pan weighs nothing.
        expected=lambda: 2**4 - 1,
        measured=lambda: len(engine.reach(_THREES).right_only),
        tolerance=1e-9,
        sources=(_TWENTY,),
        derived=True,
        setting={"set": "threes", "load_kg": 13},
    ),
)
