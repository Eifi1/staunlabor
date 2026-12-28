"""Chance with stripes, checked: RANDU's 25th number as the encyclopaedia of integer sequences lists it, its fifteen planes and
Marsaglia's bound as Wikipedia gives them, the tiny machine's round by the Hull-Dobell theorem; and derived: the gap from plane to
plane and the turn that shows them from their edge, both from RANDU's rule for three numbers in a row.

The page draws the browser port (``simulate/badrandom.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' numbers and formulas, never the engine's. Marsaglia's own paper (PNAS 61, 25) stood behind a bot check and was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bad_random as engine

_RANDU = "https://en.wikipedia.org/wiki/RANDU"
_OEIS = Source(
    cite="H. Pfoertner, sequence A096555, The On-Line Encyclopedia of Integer Sequences, data and formula",
    url="https://oeis.org/A096555",
    quote="1, 65539, 393225, 1769499, 7077969, 26542323, 95552217, 334432395, 1146624417, 1722371299, 14608041, 1766175739, "
    "1875647473, 1800754131, 366148473, 1022489195, 692115265, 1392739779, 2127401289, 229749723, 1559239569, 845238963, "
    "1775695897, 899541067, 153401569 … a(1)=1, a(n) = 65539*a(n-1) mod 2^31. The sequence is periodic with period length 2^29.",
)
_PLANES = Source(
    cite='Wikipedia, "RANDU", Problems with multiplier and modulus',
    url=_RANDU,
    quote="using RANDU for sampling a unit cube will only sample 15 parallel planes, not even close to the upper limit of "
    "⌊(2³¹×3!)^(1/3)⌋=2344 planes.",
)
_RULE = Source(
    cite='Wikipedia, "RANDU", Problems with multiplier and modulus',
    url=_RANDU,
    quote="allows us to show the correlation between three points as x_(k+2)=6x_(k+1)−9x_k.",
)
_DUAL = Source(
    cite="G. L. Steele, S. Vigna, Computationally easy, spectrally good multipliers for congruential pseudorandom number "
    "generators, section 2",
    url="https://arxiv.org/abs/2001.05304",
    quote="if we call ν_d the length of its shortest vector, the maximum distance between parallel hyperplanes covering Λ_d is "
    "1/ν_d (and, indeed, this is how the figure of merit f_d is computed).",
)
_ROUND = Source(
    cite='Wikipedia, "Linear congruential generator", m a power of 2, c ≠ 0',
    url="https://en.wikipedia.org/wiki/Linear_congruential_generator",
    quote="When c ≠ 0, correctly chosen parameters allow a period equal to m, for all seed values. This will occur if and only if: "
    "m and c are coprime, a−1 is divisible by all prime factors of m, a−1 is divisible by 4 if m is divisible by 4.",
)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"machine": s.machine, "seed": s.seed, "points": s.points, "yaw_deg": s.yaw_deg, "tilt_deg": s.tilt_deg}


_PAGE = engine.Setup()
_EDGE = engine.Setup(yaw_deg=56.31, tilt_deg=0.0)
_TINY = engine.Setup(machine="tiny")

CASES: tuple[Case, ...] = (
    Case(
        key="sequence",
        unit="",
        expected=lambda: 153_401_569,
        measured=lambda: engine.numbers("randu", 1, 25)[-1],
        tolerance=1e-12,
        sources=(_OEIS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="planes",
        unit="",
        expected=lambda: 15,
        measured=lambda: engine.figures(_PAGE).planes_used,
        tolerance=1e-12,
        sources=(_PLANES,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="bound",
        unit="",
        expected=lambda: 2344,
        measured=lambda: engine.figures(_PAGE).most_planes,
        tolerance=1e-12,
        sources=(_PLANES,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="round",
        unit="",
        expected=lambda: 128,
        measured=lambda: engine.figures(_TINY).different,
        tolerance=1e-12,
        sources=(_ROUND,),
        setting=_setting(_TINY),
    ),
    Case(
        key="gap",
        unit="",
        expected=lambda: 1 / math.sqrt(118),
        measured=lambda: engine.figures(_PAGE).gap,
        tolerance=1e-9,
        sources=(_RULE, _DUAL),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="edge",
        unit="°",
        expected=lambda: math.degrees(math.atan(9 / 6)),
        measured=lambda: engine.edge_yaw(_EDGE.machine, _EDGE.yaw_deg, _EDGE.tilt_deg),
        tolerance=1e-9,
        sources=(_RULE,),
        derived=True,
        setting=_setting(_EDGE),
    ),
)
