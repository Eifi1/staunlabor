"""Grover's search, checked: four boxes and one round, which is certain; eight boxes and one round, 78.125 %, and what
the same one question gives without quantum mechanics; a million boxes after the best number of rounds, after too few
and after too many.

All six are the sources' own figures or formulas, so none is derived. Boyer, Brassard, Høyer and Tapp were read as
arXiv:quant-ph/9605034, Figgatt and others as arXiv:1703.10535; their text layers lose the roots and set fractions over
several lines, which the quotes write out again.

The page draws the browser port (``simulate/grover.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import grover_search as engine

_BOYER = (
    "M. Boyer, G. Brassard, P. Høyer, A. Tapp, “Tight bounds on quantum searching”, Fortschr. Phys. 46, 493 (1998), "
    "arXiv:quant-ph/9605034"
)
_URL_BOYER = "https://arxiv.org/abs/quant-ph/9605034"
_FIGGATT = (
    "C. Figgatt, D. Maslov, K. A. Landsman, N. M. Linke, S. Debnath, C. Monroe, “Complete 3-Qubit Grover Search on a "
    "Programmable Quantum Computer” (2017), arXiv:1703.10535"
)
_URL_FIGGATT = "https://arxiv.org/abs/1703.10535"

_CERTAIN = Source(
    cite=f"{_BOYER}, §3.1, the case t = N/4",
    url=_URL_BOYER,
    quote="In other words, a solution is found with certainty after a single iteration.",
)
_EIGHT = Source(
    cite=f"{_FIGGATT}, p. 1",
    url=_URL_FIGGATT,
    quote="For a single-solution algorithm (t = 1), the algorithmic probability of measuring the correct state after "
    "one iteration is t · ([(N − 2t)/N + 2(N − t)/N] · 1/√N)² = (5/(4√2))² = 78.125%",
)
_BLIND = Source(
    cite=f"{_FIGGATT}, p. 1",
    url=_URL_FIGGATT,
    quote="the probability of measuring one of the two correct answers is 100% for the quantum case, as compared to "
    "13/28 ≈ 46.4% for the classical case.",
)
_MILLION = Source(
    cite=f"{_BOYER}, §3",
    url=_URL_BOYER,
    quote="For a numerical example, consider the case N = 2²⁰ and t = 1. In this case, we achieve almost certainty of "
    "success after 804 iterations.",
)
_EARLY = Source(
    cite=f"{_BOYER}, §3",
    url=_URL_BOYER,
    quote="If, instead, we stop at 596 iterations, the probability of success is only 0.8442",
)
_LATE = Source(
    cite=f"{_BOYER}, §2",
    url=_URL_BOYER,
    quote="By the time you have performed √(2N) iterations, the probability of success has dropped down to less than "
    "9.5% and it becomes vanishingly small after about 11% more iterations before it picks up again.",
)
_FORMULA = Source(
    cite="Wikipedia, “Grover's algorithm”, §Geometric proof",
    url="https://en.wikipedia.org/wiki/Grover%27s_algorithm",
    quote="The exact probability of measuring the correct answer is sin²((r + 1/2)θ), where r is the (integer) number "
    "of Grover iterations. […] sin(θ/2) = 1/√N.",
)

_N = 2**20
#: √(2N) for a million boxes, to the whole round: 1448.15.
_TOO_MANY = 1448


def _setting(qubits: int, hits: int, box: int, rounds: int) -> dict[str, float | str]:
    return {"qubits": qubits, "hits": hits, "box": box, "rounds": rounds}


def _after(rounds: int, **setup: int) -> engine.GroverFigures:
    return engine.figures(engine.Setup(**setup), 2 * rounds)


CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _after(1, qubits=2, box=3).chance,
        tolerance=1e-12,
        sources=(_CERTAIN,),
        setting=_setting(2, 1, 3, 1),
    ),
    Case(
        key="eight",
        unit="",
        # (5/(4√2))² = 25/32.
        expected=lambda: 25 / 32,
        measured=lambda: _after(1, qubits=3, box=3).chance,
        tolerance=1e-12,
        sources=(_EIGHT,),
        setting=_setting(3, 1, 3, 1),
    ),
    Case(
        key="blind",
        unit="",
        expected=lambda: 13 / 28,
        measured=lambda: _after(1, qubits=3, hits=2, box=3).classical,
        tolerance=1e-12,
        sources=(_BLIND,),
        setting=_setting(3, 2, 3, 1),
    ),
    Case(
        key="million",
        unit="",
        expected=lambda: 804.0,
        measured=lambda: float(_after(804, qubits=20).best),
        tolerance=1e-12,
        sources=(_MILLION,),
        setting=_setting(20, 1, 11, 804),
    ),
    Case(
        key="early",
        unit="",
        expected=lambda: 0.8442,
        measured=lambda: _after(596, qubits=20).chance,
        # The paper gives four digits.
        tolerance=1e-4,
        sources=(_EARLY,),
        setting=_setting(20, 1, 11, 596),
    ),
    Case(
        key="late",
        unit="",
        # The formula at √(2N) rounds; the paper's "less than 9.5 %" is the bound it must keep.
        expected=lambda: math.sin((_TOO_MANY + 0.5) * 2 * math.asin(1 / math.sqrt(_N))) ** 2,
        measured=lambda: _after(_TOO_MANY, qubits=20).chance,
        tolerance=1e-9,
        sources=(_FORMULA, _LATE),
        setting=_setting(20, 1, 11, _TOO_MANY),
    ),
)
