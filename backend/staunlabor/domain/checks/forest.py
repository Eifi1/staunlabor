"""The forest fire, checked: where half of many forests on the square grid
cross, against Newman and Ziff's percolation threshold; how many of them cross
at that threshold, against Cardy's formula for a square; where half of many
forests on the triangular grid cross, against its exact threshold one half;
a Hex board of 4 × 4 places at the density one half, counted over every
planting, against the hex theorem's one in two; and a forest of 2 × 2
places, counted by hand.

The expected values are worked here: Cardy's crossing probability from his
formula, the aspect ratio's modulus by halving and the elliptic integrals by
the checks' own midpoint sums, the hypergeometric series summed term by term;
the 2 × 2 forest by its two rows. A share or a middle taken from random
forests is allowed three of its standard errors, and the case's words say how
large one is.
"""

from __future__ import annotations

import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect, elliptic_k_by_sum
from staunlabor.domain.experiments import forest_fire as engine

_TABLE = Source(
    cite="Wikipedia, “Percolation threshold”, §Thresholds on Archimedean lattices, the table, row “square (4⁴)”",
    url="https://en.wikipedia.org/wiki/Percolation_threshold",
    quote="Lattice: square (4^4) | z: 4 | z̄: 4 | Site percolation threshold: 0.59274(10), 0.59274605079210(2), "
    "0.59274601(2), 0.59274605095(15), 0.59274621(13), 0.592746050786(3), […] | Bond percolation threshold: 1/2",
)
_NEWMAN_ZIFF = Source(
    cite="M. E. J. Newman and R. M. Ziff, “Efficient Monte Carlo algorithm and high-precision results for "
    "percolation”, Phys. Rev. Lett. 85, 4104 (2000), arXiv cond-mat/0005264, abstract and (3)",
    url="https://arxiv.org/abs/cond-mat/0005264",
    quote="We use our algorithm to determine that the percolation transition occurs at pc = 0.59274621(13) for "
    "site percolation on the square lattice […] Our best estimate of pc is therefore pc = 0.59274621 ± "
    "0.00000013, (3)",
)
_TRIANGULATED = Source(
    cite="Wikipedia, “Percolation threshold”, §Percolation in 2D",
    url="https://en.wikipedia.org/wiki/Percolation_threshold",
    quote="Simple duality in two dimensions implies that all fully triangulated lattices (e.g., the triangular, "
    "union jack, cross dual, martini dual and asanoha or 3-12 dual, and the Delaunay triangulation) all have site "
    "thresholds of 1/2, and self-dual lattices (square, martini-B) have bond thresholds of 1/2.",
)
_MEDIAN = Source(
    cite="Wikipedia, “Median”, §Sampling distribution",
    url="https://en.wikipedia.org/wiki/Median",
    quote="The distribution of the sample median from a population with a density function f(x) is asymptotically "
    "normal with mean m and variance \\frac{ 1 }{ 4n f( m )^2 } where m is the median of f(x) and n is the sample "
    "size […] For normal samples, the density is f(m) = 1 / \\sqrt{2\\pi\\sigma^2}, thus for large samples the "
    "variance of the median equals ({\\pi}/{2}) \\cdot(\\sigma^2/n).",
)
_CARDY = Source(
    cite="J. L. Cardy, “Critical percolation in finite geometries”, J. Phys. A 25, L201 (1992), arXiv "
    "hep-th/9111026, abstract, (8) and the rectangle",
    url="https://arxiv.org/abs/hep-th/9111026",
    quote="Specific predictions are presented for the crossing probability between opposite sides of a rectangle, "
    "and are compared with recent numerical work. […] π((x1, x2), (x3, x4)) = (3Γ(2/3)/Γ(1/3)²) η^(1/3) "
    "₂F₁(1/3, 2/3, 4/3; η) (8) […] As an example, consider the case treated in Ref. 3 of the crossing "
    "probability between opposite sides of a rectangle of aspect ratio r. […] the aspect ratio of the rectangle "
    "is given by r = K(1 − k²)/2K(k²), where K(u) is the complete elliptic integral of the first kind. The "
    "prediction is then that the crossing probability is given by Eq. (8), with η = ((1 − k)/(1 + k))².",
)
_LPS = (
    "R. Langlands, P. Pouliot and Y. Saint-Aubin, “Conformal invariance in two-dimensional percolation”, "
    "Bull. Amer. Math. Soc. 30, 1–61 (1994), arXiv math/9401222"
)
_LANGLANDS = Source(
    cite=f"{_LPS}, §2.1 and Table 3.2, row 1",
    url="https://arxiv.org/abs/math/9401222",
    quote="A standard model of percolation is that attached to sites on a square lattice. […] We refer to the set X "
    "with this probability measure as the model M0 of percolation. […] Table 3.2. π̂h, π̂v, π̂hv on M0 for "
    "various values of the aspect ratio r. […] width 1000, height 1000, r 1.000, r⁻¹ 1.0000, πh^cft 0.5000, "
    "π̂h 0.5001, π̂v 0.4999",
)
_CROSSING = Source(
    cite=f"{_LPS}, §2.1",
    url="https://arxiv.org/abs/math/9401222",
    quote="it is convenient to work not with the full graph L but with the sites {(i, j)|1 ≤ i, j ≤ n} in a square "
    "Sn of side n […] The probability π(x) of x is equal to p^k (1 − p)^l if k sites are open for x, and l = n² − k "
    "are closed. […] This configuration admits a horizontal crossing in the sense that it is possible to pass "
    "from the left side of the square to the right one by moving repeatedly from one site open for x to another "
    "open site joined to it by a bond, thus to an open immediate neighbor. […] The probability πhn(p) of a "
    "horizontal crossing is the sum of the probabilities π(x), taken over all configurations x ∈ Xn on Sn that "
    "admit a horizontal crossing.",
)
_HEX = Source(
    cite="Wikipedia, “Hex (board game)”, the introduction and §Mathematical theory, Determinacy",
    url="https://en.wikipedia.org/wiki/Hex_(board_game)",
    quote="Hex […] is a two-player abstract strategy board game in which players attempt to connect opposite sides "
    "of a rhombus-shaped board made of hexagonal cells. […] It is not difficult to convince oneself by "
    'exposition, that hex cannot end in a draw, referred to as the "hex theorem". I.e., no matter how the '
    "board is filled with stones, there will always be one and only one player who has connected their edges.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)

#: The page's middle forest: 32 × 32 places, a thousand of them from the
#: exhibit's seed, on each grid.
_SIZE = 32
_FORESTS = 1000
_SEED = engine.EXHIBIT_SEED
#: Newman and Ziff's threshold for the square grid, as their (3) prints it.
_SQUARE = 0.59274621
#: The S-curve's width at 32 places, rounded up from the forests' spread
#: (0.0386 on the square grid, 0.0389 on the triangular; the tests hold both
#: under it): the scatter the middle's standard error is figured from.
_WIDTH = 0.04
#: The Hex board counted over every planting.
_HEX_SIZE = 4


@cache
def _thresholds(lattice: str) -> tuple[float, ...]:
    return engine.thresholds(_SIZE, lattice, _FORESTS, _SEED)


def _middle_tolerance(p: float) -> float:
    """Three standard errors of the middle of the forests' crossing densities,
    √(π/2)·σ/√N for a scatter close to normal, over the threshold."""
    return 3 * math.sqrt(math.pi / 2) * _WIDTH / math.sqrt(_FORESTS) / p


def _hypergeometric(a: float, b: float, c: float, z: float) -> float:
    """₂F₁(a, b; c; z) by its series, summed until a term no longer counts."""
    total, term, n = 0.0, 1.0, 0
    while abs(term) > 1e-17:
        total += term
        term *= (a + n) * (b + n) / ((c + n) * (n + 1)) * z
        n += 1
    return total


def _aspect(k: float) -> float:
    """Cardy's r = K(1 − k²)/2K(k²), the integrals taken by their parameter:
    K(m) of the parameter m is the midpoint sum's K of the modulus √m."""
    return elliptic_k_by_sum(math.sqrt(1 - k * k)) / (2 * elliptic_k_by_sum(k))


def _cardy_square() -> float:
    """Cardy's crossing probability for a rectangle of aspect ratio 1: the
    modulus whose aspect ratio is 1 by halving, then (8)."""
    k = bisect(lambda x: _aspect(x) > 1, 0.01, 0.99, 32)
    eta = ((1 - k) / (1 + k)) ** 2
    front = 3 * math.gamma(2 / 3) / math.gamma(1 / 3) ** 2
    return front * eta ** (1 / 3) * _hypergeometric(1 / 3, 2 / 3, 4 / 3, eta)


def _two_by_two() -> float:
    """A 2 × 2 forest crosses when its top row or its bottom row is full: one
    minus the chance that neither is, 1 − (1 − p²)² = 2p² − p⁴."""
    p = _SQUARE
    return 1 - (1 - p * p) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="square",
        unit="",
        expected=lambda: _SQUARE,
        measured=lambda: engine.half_point(_thresholds("square")),
        tolerance=_middle_tolerance(_SQUARE),
        sources=(_TABLE, _NEWMAN_ZIFF, _MEDIAN),
        derived=True,
        setting={"lattice": "square", "size": _SIZE, "forests": _FORESTS, "seed": _SEED},
    ),
    Case(
        key="cardy",
        unit="",
        expected=_cardy_square,
        measured=lambda: engine.crossing_share(_thresholds("square"), _SQUARE),
        # Three standard errors of a share near one half, √(1/(4N)), over it.
        tolerance=3 * math.sqrt(0.25 / _FORESTS) / 0.5,
        sources=(_CARDY, _LANGLANDS, _MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={
            "lattice": "square",
            "size": _SIZE,
            "density": _SQUARE,
            "forests": _FORESTS,
            "seed": _SEED,
        },
    ),
    Case(
        key="triangular",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.half_point(_thresholds("triangular")),
        tolerance=_middle_tolerance(0.5),
        sources=(_TRIANGULATED, _MEDIAN),
        derived=True,
        setting={"lattice": "triangular", "size": _SIZE, "forests": _FORESTS, "seed": _SEED},
    ),
    Case(
        key="hex",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.crossing_chance(_HEX_SIZE, "triangular", 0.5),
        # Whole counts over 2¹⁶ plantings, weighed once: rounding's share only.
        tolerance=1e-12,
        sources=(_HEX, _TRIANGULATED),
        derived=True,
        setting={"lattice": "triangular", "size": _HEX_SIZE, "density": 0.5},
    ),
    Case(
        key="two_by_two",
        unit="",
        expected=_two_by_two,
        measured=lambda: engine.crossing_chance(2, "square", _SQUARE),
        tolerance=1e-12,
        sources=(_CROSSING,),
        derived=True,
        setting={"lattice": "square", "size": 2, "density": _SQUARE},
    ),
)
