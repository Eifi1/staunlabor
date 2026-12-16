"""The random walk, checked: the chance to stand at home after ten steps on a
line, by the binomial, and on a street grid, by Durrett's count of the ways
home; the chance ever to come home in space, against Pólya's constant as
Watson's integral gives it; the chance to have come home by the thousandth
step on the grid, counted exactly; the share of a thousand walkers in space
home by then, against that exact count; and their typical distance on the
grid after a thousand steps, against √N.

The expected values are worked here, from the sources' formulas in whole
numbers: the walks home of ``2n`` steps counted (Durrett's sums, Novak's
shuffle of a line's walk with a grid's), the first returns from them by Novak's
loop decomposition in whole numbers too, and divided by the number of all walks
only at the end; Pólya's constant from MathWorld's product of four gamma
functions. A share or a distance taken from random walkers is allowed three of
its standard errors, and the case's words say how large one is.
"""

from __future__ import annotations

import math
from fractions import Fraction
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import random_walk as engine

_DURRETT = (
    "R. Durrett, Probability: Theory and Examples, 5th ed., Cambridge University Press (2019), §5.4, "
    "quoted from the author’s version of 11 January 2019"
)
_NOVAK = (
    "J. Novak, “Pólya’s Random Walk Theorem”, Amer. Math. Monthly 121, 711–716 (2014), quoted from arXiv 1301.3916v2"
)
_LINE = Source(
    cite="Wikipedia, “Random walk”, §Lattice random walk, One-dimensional random walk",
    url="https://en.wikipedia.org/wiki/Random_walk",
    quote="the number of walks which satisfy S_n=k equals the number of ways of choosing (n + k)/2 elements from an "
    "n element set, denoted n \\choose (n+k)/2. […] Therefore, the probability that S_n=k is equal to "
    "2^{-n}{n\\choose (n+k)/2}.",
)
_LINE_MATHWORLD = Source(
    cite="E. W. Weisstein, “1-Dimensional Random Walk”, MathWorld, (9)",
    url="https://mathworld.wolfram.com/1-DimensionalRandomWalk.html",
    quote="For a random walk with p=1/2, the probability P_N(d) of traveling a given distance d after N steps is "
    "given in the following table. […] The coefficients in this triangle are given by P_N(d)=1/(2^N)(N; (d+N)/2) "
    "(9)",
)
_GRID = Source(
    cite=f"{_DURRETT}, Example 5.4.2 and the proof of Theorem 5.4.4 (the sums written on one line)",
    url="https://doi.org/10.1017/9781108591034",
    quote="Simple random walk on Z^d. P(Xi = ej) = P(Xi = −ej) = 1/2d for each of the d unit vectors ej. […] "
    "Simple random walk is recurrent in two dimensions. Note that in order for S2n = 0 we must for some 0 ≤ m ≤ n "
    "have m up steps, m down steps, n − m to the left and n − m to the right so ρ2(2n) = 4^−2n Σ_{m=0}^{n} "
    "2n!/(m! m! (n − m)! (n − m)!) = 4^−2n (2n n) Σ_{m=0}^{n} (n m)(n n−m) = 4^−2n (2n n)² = ρ1(2n)²",
)
_SPACE_SUM = Source(
    cite=f"{_DURRETT}, the proof of Theorem 5.4.4 (the sum written on one line)",
    url="https://doi.org/10.1017/9781108591034",
    quote="Simple random walk is transient in three dimensions. Intuitively, this holds since the probability of "
    "being back at 0 after 2n steps is ∼ cn^−3/2 and this is summable. […] Again, since the number of steps in "
    "the directions ±ei must be equal for i = 1, 2, 3 ρ3(2n) = 6^−2n Σ_{j,k} (2n)!/(j!k!(n − j − k)!)²",
)
_VISITS = Source(
    cite=f"{_DURRETT}, Theorems 5.4.3 and 5.4.4 (the sums written on one line)",
    url="https://doi.org/10.1017/9781108591034",
    quote="Let V = Σ_{m=0}^∞ 1(Sm=0) = Σ_{n=0}^∞ 1(τn<∞) be the number of visits to 0, counting the visit at time "
    "0. Taking expected value and using Fubini’s theorem to put the expected value inside the sum: EV = "
    "Σ_{m=0}^∞ P(Sm = 0) = Σ_{n=0}^∞ P(τn < ∞) = Σ_{n=0}^∞ P(τ1 < ∞)^n = 1/(1 − P(τ1 < ∞)) […] Theorem 5.4.4. "
    "Simple random walk is recurrent in d ≤ 2 and transient in d ≥ 3. To steal a joke from Kakutani (U.C.L.A. "
    "colloquium talk): “A drunk man will eventually find his way home, but a drunk bird may get lost forever.”",
)
_POLYA = Source(
    cite="E. W. Weisstein, “Pólya’s Random Walk Constants”, MathWorld, (1)–(3), (8) and (9)",
    url="https://mathworld.wolfram.com/PolyasRandomWalkConstants.html",
    quote="For each positive integer d, Pólya's random walk constant p(d) is the probability that a simple "
    "symmetric random walk on the integer lattice Z^d returns to its starting point at the origin after at least "
    "one step. Each step independently chooses one of the 2d nearest neighbors with equal probability. Pólya "
    "(1921) proved that p(1)=p(2)=1, (1) but p(d)<1 (2) for d>2. Watson (1939), McCrea and Whipple (1940), Domb "
    "(1954), and Glasser and Zucker (1977) showed that p(3)=1-1/(u(3))=0.3405373295... (3) […] = "
    "(sqrt(6))/(32pi^3)Gamma(1/(24))Gamma(5/(24))Gamma(7/(24))Gamma((11)/(24)) (8) = 1.5163860592... (9)",
)
_ROUGHLY = Source(
    cite="Wikipedia, “Random walk”, §Lattice random walk, Higher dimensions",
    url="https://en.wikipedia.org/wiki/Random_walk",
    quote="In 1921 George Pólya proved that the person almost surely would in a 2-dimensional random walk, but for 3 "
    "dimensions or higher, the probability of returning to the origin decreases as the number of dimensions "
    "increases. In 3 dimensions, the probability decreases to roughly 34%.",
)
_RENEWAL = Source(
    cite=f"{_NOVAK}, §2",
    url="https://doi.org/10.4169/amer.math.monthly.121.08.711",
    quote="Since any non-trivial loop is the concatenation of an indecomposable loop followed by a (possibly "
    "trivial) loop, the counts ℓn and rn are related by ℓn = Σ_{k=0}^{n} rk ℓn−k for all n ≥ 1. Dividing both "
    "sides of this equation by (2d)^n, the total number of length n walks emanating from a given point of Z^d, we "
    "obtain the relation qn = Σ_{k=0}^{n} pk qn−k for all n ≥ 1, where as above pn is the probability that the "
    "random walk returns to its initial position for the first time after n steps, while qn is the probability "
    "that the random walk is located at its original position after n steps.",
)
_SHUFFLE = Source(
    cite=f"{_NOVAK}, §3 (the sums written on one line)",
    url="https://doi.org/10.4169/amer.math.monthly.121.08.711",
    quote="Thus, the number of length n loops on Z2 which take k horizontal and n − k vertical steps is (n k) "
    "ℓ(1)_k ℓ(1)_{n−k}, since specifying the times at which the k horizontal steps occur uniquely determines the "
    "times at which the n − k vertical steps occur. […] The same reasoning applies for any d […] Counting loops "
    "in one dimension is easy, ℓ(1)_n = (2k k), if n = 2k is even, 0, if n is odd.",
)
_SQUARE = Source(
    cite="Wikipedia, “Random walk”, §Lattice random walk, One-dimensional random walk",
    url="https://en.wikipedia.org/wiki/Random_walk",
    quote="A similar calculation, using the independence of the random variables and the fact that E(Z_n^2)=1, "
    "shows that: E(S_n^2)=\\sum_{i=1}^n E(Z_i^2)+2\\sum_{1 \\le i < j \\le n}E(Z_i Z_j)=n.",
)
_RMS = Source(
    cite="Wikipedia, “Random walk”, §Gaussian random walk",
    url="https://en.wikipedia.org/wiki/Random_walk",
    quote="For steps distributed according to any distribution with zero mean and a finite variance (not "
    "necessarily just a normal distribution), the root mean square translation distance after n steps is "
    "\\sqrt{Var(S_n)} = \\sqrt{E[S_n^2]} = \\sigma \\sqrt{n}.",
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

#: The short walk counted by hand: ten steps, five out and five back.
_SHORT = 10
#: The exhibit's walk and crowd: a thousand steps, a thousand walkers.
_STEPS = engine.EXHIBIT_STEPS
_WALKERS = engine.EXHIBIT_WALKERS
_SEED = engine.EXHIBIT_SEED
#: The share of walkers in space home by the thousandth step, rounded: what the
#: tolerance of the crowd's share is figured from.
_ABOUT_A_THIRD = 0.33


def _line_loops(half: int) -> list[int]:
    """The walks of ``2n`` steps on a line that end at home: ``C(2n, n)``,
    choosing the ``n`` steps forward (Novak's ``ℓ(1)_2n``)."""
    return [math.comb(2 * n, n) for n in range(half + 1)]


def _binomials(n: int) -> list[int]:
    """``C(n, k)`` for ``k`` from 0 to ``n``, each from the one before."""
    row = [1]
    for k in range(n):
        row.append(row[k] * (n - k) // (k + 1))
    return row


def _grid_loops(half: int) -> list[int]:
    """The walks of ``2n`` steps on the grid that end at home, Durrett's sum
    as he writes it a second time: ``C(2n, n)·Σ_m C(n, m)·C(n, n − m)``, ``m``
    steps up and as many down, ``n − m`` left and as many right."""
    return [math.comb(2 * n, n) * sum(c * c for c in _binomials(n)) for n in range(half + 1)]


@cache
def _space_loops(half: int) -> list[int]:
    """The walks of ``2n`` steps in space that end at home: Novak's shuffle of
    a walk home on a line, ``2k`` steps, with one on a grid, the other
    ``2n − 2k``, at the ``C(2n, 2k)`` choices of the line's times."""
    line, grid = _line_loops(half), _grid_loops(half)
    return [sum(c * line[k] * grid[n - k] for k, c in enumerate(_binomials(2 * n)[::2])) for n in range(half + 1)]


def _returned_by(loops: list[int], dimension: int) -> float:
    """The chance to have come home by step ``2·half``, ``half`` the last index
    of ``loops``: Novak's decomposition solved for the first returns in whole
    numbers, ``r(2n) = ℓ(2n) − Σ r(2k)·ℓ(2n − 2k)``, then ``Σ r(2n)/(2d)^(2n)``."""
    half = len(loops) - 1
    first = [0] * (half + 1)
    for n in range(1, half + 1):
        first[n] = loops[n] - sum(first[k] * loops[n - k] for k in range(1, n))
    walks = (2 * dimension) ** 2
    return float(Fraction(sum(first[n] * walks ** (half - n) for n in range(1, half + 1)), walks**half))


def _home_short(loops: list[int], dimension: int) -> float:
    """The chance to stand at home after the short walk: its walks home over
    all ``(2d)^10`` walks."""
    return float(Fraction(loops[_SHORT // 2], (2 * dimension) ** _SHORT))


def _polya() -> float:
    """``p(3) = 1 − 1/u(3)``, ``u(3)`` by MathWorld's (8)."""
    gammas = math.gamma(1 / 24) * math.gamma(5 / 24) * math.gamma(7 / 24) * math.gamma(11 / 24)
    return 1 - 1 / (math.sqrt(6) / (32 * math.pi**3) * gammas)


@cache
def _space_by() -> float:
    """The exact chance to have come home in space by the exhibit's step."""
    return _returned_by(_space_loops(_STEPS // 2), 3)


def _share_tolerance() -> float:
    """Three standard errors of the crowd's share home, √(F(1 − F)/N), over F,
    for F near a third (the count gives 0.3315; the tests hold it to the
    rounding), so the module costs no count when it is imported."""
    f = _ABOUT_A_THIRD
    return 3 * math.sqrt(f * (1 - f) / _WALKERS) / f


def _distance_tolerance() -> float:
    """Three standard errors of the crowd's root-mean-square distance on the
    grid: the squared distance after ``N`` steps scatters by
    ``√((2/d)·N·(N − 1))`` about its mean ``N``; the mean of the walkers' by
    that over ``√W``, and its root by half that share."""
    d, n = 2, _STEPS
    return 3 * 0.5 * math.sqrt(2 / d * n * (n - 1)) / n / math.sqrt(_WALKERS)


CASES: tuple[Case, ...] = (
    Case(
        key="line",
        unit="",
        expected=lambda: math.comb(_SHORT, _SHORT // 2) / 2**_SHORT,
        measured=lambda: engine.home_chances(1, _SHORT)[_SHORT],
        tolerance=1e-12,
        sources=(_LINE, _LINE_MATHWORLD),
        setting={"dimension": 1, "steps": _SHORT},
    ),
    Case(
        key="grid",
        unit="",
        expected=lambda: _home_short(_grid_loops(_SHORT // 2), 2),
        measured=lambda: engine.home_chances(2, _SHORT)[_SHORT],
        tolerance=1e-12,
        sources=(_GRID,),
        setting={"dimension": 2, "steps": _SHORT},
    ),
    Case(
        key="space",
        unit="",
        expected=_polya,
        measured=lambda: engine.return_limit(3),
        # The sum's rest, taken by its leading term, is off by some 10⁻⁹.
        tolerance=1e-7,
        sources=(_POLYA, _ROUGHLY, _VISITS),
        setting={"dimension": 3},
    ),
    Case(
        key="town",
        unit="",
        expected=lambda: _returned_by(_grid_loops(_STEPS // 2), 2),
        measured=lambda: engine.returned_by(2, _STEPS)[_STEPS],
        tolerance=1e-9,
        sources=(_GRID, _RENEWAL),
        derived=True,
        setting={"dimension": 2, "steps": _STEPS},
    ),
    Case(
        key="walkers",
        unit="",
        expected=_space_by,
        measured=lambda: engine.crowd(3, _STEPS, _WALKERS, _SEED).home,
        tolerance=_share_tolerance(),
        sources=(_SHUFFLE, _SPACE_SUM, _GRID, _RENEWAL, _MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={"dimension": 3, "steps": _STEPS, "walkers": _WALKERS, "seed": _SEED},
    ),
    Case(
        key="distance",
        unit="",
        expected=lambda: math.sqrt(_STEPS),
        measured=lambda: engine.crowd(2, _STEPS, _WALKERS, _SEED).rms,
        tolerance=_distance_tolerance(),
        sources=(_SQUARE, _RMS, _STANDARD_ERROR),
        derived=True,
        setting={"dimension": 2, "steps": _STEPS, "walkers": _WALKERS, "seed": _SEED},
    ),
)
