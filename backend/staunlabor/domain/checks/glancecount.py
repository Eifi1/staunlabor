"""At a glance, checked: the page's engine at Cheyette and Piantadosi's own fitted numbers against what they and others report.

``group`` and ``least`` hold the largest number named right in at least nine glances of ten (the page's reading of a "subitizing
range") to the paper's for its group and for its weakest eye. ``four`` is another laboratory's finding, which the model misses a
little: it names four dots right in 92 of 100 glances, those people nearly always. ``seven`` is how often a number is met. ``spread``
is the paper's average scatter above that range, read as a share of the number shown, 5 to 15. ``by_hand`` solves the paper's
equations for five dots another way: derived.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import subitizing as engine

_PAPER = "S. J. Cheyette, S. T. Piantadosi, “A unified account of numerosity perception”, Nature Human Behaviour 4 (2020) 1265, "
_URL = "https://doi.org/10.1038/s41562-020-00946-0"

_FITTED = Source(
    cite=_PAPER + "p. 1267",
    url=_URL,
    quote="The inferred group-level information rate was 48.6 bits per second (s.d. = 10.8), and the group-level bound was 4.2 bits "
    "(s.d. = 0.6), which corresponds to a subitizing range of about four. The information bound also translates to an average "
    "coefficient of variation of 0.17 for numerosities above the subitizing range. The minimum information bound (2.8 bits) "
    "corresponds to a subitizing range of merely two.",
)
_NEED = Source(
    cite=_PAPER + "p. 1265",
    url=_URL,
    quote="In fact, the ‘need probability’ of number—how often a numerosity n is encountered and represented—robustly follows a "
    "P(n) ∝ 1/n² law. … This means, for instance, that we should expect that organisms need to represent seven about 1/7² = 1/49th "
    "as often as they need to represent one.",
)
_OPTIMAL = Source(
    cite=_PAPER + "p. 1266, equations (4) and (5)",
    url=_URL,
    quote="D_KL[Q(·|n) ‖ P(·)] = Σ_k Q(k|n) log(Q(k|n)/P(k)) ≤ min(B, R t) ∀n. … Q(k|n) ∝ P(k) exp(−(P(n)/λ_n)(n − k)²) for λ_n chosen to "
    "satisfy the bound in equation (4).",
)
_REVKIN = Source(
    cite="S. K. Revkin, M. Piazza, V. Izard, L. Cohen, S. Dehaene, “Does Subitizing Reflect Numerical Estimation?”, Psychological "
    "Science 19 (2008) 607, p. 610",
    url="https://doi.org/10.1111/j.1467-9280.2008.02130.x",
    quote="In the range from 1 through 8, the error rate was essentially zero for numerosities 1 through 4, and began to rise steeply "
    "beginning with numerosity 5",
)

_FIVE = 5


def _shown(shown: int, most_bits: float = 4.2) -> engine.Figures:
    return engine.figures(engine.Setup(shown=shown, time_ms=200.0, most_bits=most_bits))


def _setting(shown: int, most_bits: float = 4.2) -> dict[str, float | str]:
    return {"shown": float(shown), "time_ms": 200.0, "most_bits": most_bits}


def _spread() -> float:
    """The scatter as a share of the number shown, averaged over 5 to 15 dots."""
    return sum(_shown(n).spread for n in range(5, 16)) / 11


def _five_by_hand() -> float:
    """Five dots, 4.2 bits: equation (4) summed as it stands, its λ found by the secant rule and not by halving."""
    whole = sum(k**-2 for k in range(1, 101))
    prior = {k: k**-2 / whole for k in range(1, 101)}

    def share(steep: float) -> dict[int, float]:
        pulled = {k: p * math.exp(-steep * (_FIVE - k) ** 2) for k, p in prior.items()}
        total = sum(pulled.values())
        return {k: v / total for k, v in pulled.items()}

    def over(steep: float) -> float:
        return sum(q * math.log2(q / prior[k]) for k, q in share(steep).items() if q > 0) - 4.2

    a, b = 1.0, 1.2
    for _ in range(50):
        if over(b) == over(a):
            break
        a, b = b, b - over(b) * (b - a) / (over(b) - over(a))
    return share(b)[_FIVE]


CASES: tuple[Case, ...] = (
    Case(
        key="group",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: float(_shown(4).glance),
        # A whole number: the next one would be a quarter off.
        tolerance=0.1,
        sources=(_FITTED,),
        setting=_setting(4),
    ),
    Case(
        key="least",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: float(_shown(2, 2.8).glance),
        tolerance=0.1,
        sources=(_FITTED,),
        setting=_setting(2, 2.8),
    ),
    Case(
        key="four",
        unit="",
        # "Essentially zero" errors: all answers right.
        expected=lambda: 1.0,
        measured=lambda: _shown(4).exact,
        tolerance=0.1,
        sources=(_REVKIN,),
        setting=_setting(4),
    ),
    Case(
        key="seven",
        unit="",
        expected=lambda: 49.0,
        # A bit is a factor of two.
        measured=lambda: 2 ** (_shown(7).need - _shown(1).need),
        tolerance=1e-9,
        sources=(_NEED,),
        setting=_setting(7),
    ),
    Case(
        key="spread",
        unit="",
        expected=lambda: 0.17,
        measured=_spread,
        # The paper gives two digits and does not say over which numbers it averaged.
        tolerance=0.05,
        sources=(_FITTED,),
        setting=_setting(10),
    ),
    Case(
        key="by_hand",
        unit="",
        expected=_five_by_hand,
        measured=lambda: _shown(5).exact,
        # The same equations solved another way: rounding only.
        tolerance=1e-9,
        sources=(_NEED, _OPTIMAL),
        derived=True,
        setting=_setting(5),
    ),
)
