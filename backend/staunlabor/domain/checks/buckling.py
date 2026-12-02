"""The buckling ruler, checked: the grid's critical load for each of the three
ways the ruler is held against Euler's ``π²EI/(KL)²``, a coarse grid against
the discrete second derivative's eigenvalue exactly, the second mode of a
ruler clamped at its foot against nine times the first, and the bent ruler's
reach where its top turns square against the elastica's closed form.

What is measured is what the page computes, the port's line for line: the
grid's eigenvalues (``grid_loads_n``, its finest grid of 200 pieces unless
the case says) and the elastica (``posture``). What is expected is worked out
here from the ruler's width, thickness, length and Young's modulus: the
second moment of area again, the elliptic integral by a plain sum
(``_hand.py``), not by the engine's arithmetic-geometric mean.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import elliptic_k_by_sum
from staunlabor.domain.experiments import buckling as engine

_FORMULA = (
    "The formula derived by Euler for long slender columns is F_c = π²EI/(KL)² … K, column effective length factor, "
    "whose value depends on the conditions of end support of the column, as follows."
)
_BUCKLING = "https://en.wikipedia.org/wiki/Buckling"
_CITE = "Wikipedia, “Buckling”, §Columns"

_FIXED_FREE = Source(
    cite=_CITE,
    url=_BUCKLING,
    quote=f"{_FORMULA} … For one end fixed and the other end free to move laterally, K = 2.0.",
)
_PINNED = Source(
    cite=_CITE,
    url=_BUCKLING,
    quote=f"{_FORMULA} For both ends pinned (hinged, free to rotate), K = 1.0.",
)
_FIXED = Source(
    cite=_CITE,
    url=_BUCKLING,
    quote=f"{_FORMULA} … For both ends fixed, K = 0.50.",
)
_EIGENVALUE = Source(
    cite="Wikipedia, “Euler’s critical load”, §Mathematical derivation, General approach",
    url="https://en.wikipedia.org/wiki/Euler%27s_critical_load",
    quote="For a column with axial load only, the lateral load q(x) vanishes and substituting λ² = P/EI, we get: "
    "d⁴w/dx⁴ + λ² d²w/dx² = 0 … Pinned end: w = 0 and M = 0 → d²w/dx² = 0 … Free end: M = 0 → d²w/dx² = 0 and "
    "V = 0 → d³w/dx³ + λ² dw/dx = 0 … For each combination of these boundary conditions, an eigenvalue problem is "
    "obtained.",
)
_DISCRETE = Source(
    cite="Wikipedia, “Eigenvalues and eigenvectors of the second derivative”, §The discrete case, Pure Dirichlet "
    "boundary conditions",
    url="https://en.wikipedia.org/wiki/Eigenvalues_and_eigenvectors_of_the_second_derivative",
    quote="In the discrete case, the standard central difference approximation of the second derivative is used on "
    "a uniform grid. … Both i and j go from 1 to n, where the matrix is size n x n. … Pure Dirichlet boundary "
    "conditions λ_j = −(4/h²) sin²(πj/(2(n + 1)))",
)
_MIXED = Source(
    cite="Wikipedia, “Eigenvalues and eigenvectors of the second derivative”, §The continuous case, Mixed "
    "Neumann-Dirichlet boundary conditions",
    url="https://en.wikipedia.org/wiki/Eigenvalues_and_eigenvectors_of_the_second_derivative",
    quote="The index j represents the jth eigenvalue or eigenvector and runs from 1 to ∞. … Mixed Neumann-Dirichlet "
    "boundary conditions λ_j = −(2j − 1)²π²/(4L²) v_j(x) = √(2/L) cos((2j − 1)πx/(2L))",
)
_ELASTICA = Source(
    cite="R. Levien, “The elastica: a mathematical history”, Technical Report UCB/EECS-2008-103 (University of "
    "California, Berkeley, 2008), §13.1 Inflectional solutions, eqs. (28), (29), (31)",
    url="https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-103.pdf",
    quote="The intrinsic form, curvature as a function of arclength, is fairly simple: dθ/ds = κ = 2√m cn(s, m), "
    "Expressing the curve in the form of angle as a function of arclength is also straightforward: "
    "sin ½θ = √m sn(s, m) … x(s) = s − 2E(am(s, m), m) y(s) = −2√m cn(s, m)",
)

#: The page's ruler: steel of 200 GPa, 30 cm free, 25 mm wide, 0.8 mm thick.
_RULER = engine.Ruler()
#: The page's finest grid, and the coarse one the exact case sets.
_FINE = engine.MOST_PIECES
_COARSE = 10


def _stiffness_hand() -> float:
    """E·I with I = b·h³/12, the ruler bending about its thin side."""
    r = _RULER
    return r.youngs_gpa * 1e9 * r.width_m * r.thickness_m**3 / 12


def _euler_hand(k: float) -> float:
    """F_c = π²EI/(KL)²."""
    return math.pi**2 * _stiffness_hand() / (k * _RULER.length_m) ** 2


def _grid(ends: str, pieces: int = _FINE, mode: int = 1) -> float:
    """The page's eigenvalue: the grid's ``mode``-th critical load, N."""
    return engine.grid_loads_n(_RULER, ends, pieces, count=mode)[mode - 1]


def _discrete_hand() -> float:
    """Two pinned ends on a grid of N pieces: n = N − 1 nodes move, h = L/N.
    The beam's matrix is the square of the second difference's, the load's the
    second difference itself, so P = −EI·λ₁ = (4EI/h²)·sin²(π/(2N))."""
    n = _COARSE - 1
    h = _RULER.length_m / _COARSE
    return _stiffness_hand() * 4 / h**2 * math.sin(math.pi / (2 * (n + 1))) ** 2


def _second_mode_ratio() -> float:
    """The grid's second critical load of the ruler clamped at its foot, over its first."""
    loads = engine.grid_loads_n(_RULER, "clamped_free", _FINE, count=2)
    return loads[1] / loads[0]


def _modes_hand() -> float:
    """u = δ − w turns the clamped and free ruler into EI·u'' + P·u = 0 with
    u'(0) = 0 at the clamp and u(L) = 0 at the top: Neumann–Dirichlet, so
    P_j = EI·(2j − 1)²π²/(4L²), and P₂/P₁ = 3²/1²."""
    return (2 * 2 - 1) ** 2 / (2 * 1 - 1) ** 2


#: A square turn at the top: θ = 90°, sin ½θ = √m, m = ½.
_SQUARE_M = 0.5


def _square_load_n() -> float:
    """The free end is where the curvature, cn(s, m), first vanishes: s = K(m),
    and s counts in √(EI/P), so L·√(P/EI) = K(m), P = EI·K(m)²/L²."""
    big_k = elliptic_k_by_sum(math.sqrt(_SQUARE_M))
    return _stiffness_hand() * big_k**2 / _RULER.length_m**2


def _square_reach_hand_cm() -> float:
    """y runs from −2√m at the clamp (s = 0) to 0 at the free end: the top
    stands 2√m·√(EI/P) = 2√m·L/K(m) out."""
    big_k = elliptic_k_by_sum(math.sqrt(_SQUARE_M))
    return 2 * math.sqrt(_SQUARE_M) * _RULER.length_m / big_k * 100


def _square_reach_page_cm() -> float:
    """The page's figure "sideways" under that load: the elastica's reach."""
    return engine.posture(_RULER, "clamped_free", _square_load_n()).sideways_m * 100


def _setting(ends: str, pieces: int = _FINE) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ends and the grid's pieces, no load."""
    return {"ends": ends, "pieces": float(pieces), "load_n": 0.0}


CASES: tuple[Case, ...] = (
    Case(
        key="clamped_free",
        unit="N",
        expected=lambda: _euler_hand(2.0),
        measured=lambda: _grid("clamped_free"),
        # The grid's error falls with 1/N²: 5.1 · 10⁻⁶ at 200 pieces.
        tolerance=1e-5,
        sources=(_FIXED_FREE,),
        setting=_setting("clamped_free"),
    ),
    Case(
        key="pinned_pinned",
        unit="N",
        expected=lambda: _euler_hand(1.0),
        measured=lambda: _grid("pinned_pinned"),
        # 2.1 · 10⁻⁵ at 200 pieces: a pinned column of length L bends over
        # all of it, where the clamped one's quarter wave has twice the pieces.
        tolerance=3e-5,
        sources=(_PINNED,),
        setting=_setting("pinned_pinned"),
    ),
    Case(
        key="clamped_clamped",
        unit="N",
        expected=lambda: _euler_hand(0.5),
        measured=lambda: _grid("clamped_clamped"),
        # 8.2 · 10⁻⁵ at 200 pieces: four quarter waves share them.
        tolerance=1e-4,
        sources=(_FIXED,),
        setting=_setting("clamped_clamped"),
    ),
    Case(
        key="grid",
        unit="N",
        expected=_discrete_hand,
        measured=lambda: _grid("pinned_pinned", _COARSE),
        # Exact but for rounding: the bisection's last bits, 10⁻¹⁴.
        tolerance=1e-12,
        sources=(_DISCRETE, _EIGENVALUE),
        derived=True,
        setting=_setting("pinned_pinned", _COARSE),
    ),
    Case(
        key="second_mode",
        unit="",
        expected=_modes_hand,
        measured=_second_mode_ratio,
        # The second mode's wave is three times shorter, its grid error nine
        # times larger: 4.1 · 10⁻⁵ at 200 pieces.
        tolerance=1e-4,
        sources=(_MIXED, _EIGENVALUE),
        derived=True,
        setting=_setting("clamped_free"),
    ),
    Case(
        key="elastica",
        unit="cm",
        expected=_square_reach_hand_cm,
        measured=_square_reach_page_cm,
        # The engine's modulus is halved to the last bit and its integrals
        # are Carlson's; the hand's sum is exact to 10⁻¹⁵ here.
        tolerance=1e-9,
        sources=(_ELASTICA,),
        derived=True,
        setting={"ends": "clamped_free", "pieces": float(engine.PIECES), "load_n": _square_load_n()},
    ),
)
