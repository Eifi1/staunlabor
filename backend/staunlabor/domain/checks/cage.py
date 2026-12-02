"""The Faraday cage, checked: the closed shell's empty inside and its doubled
field outside, the weak field a cage of bars lets in against Chapman, Hewett
and Trefethen's formula, its halving when the bars double, the bars' ripple
falling inwards as Feynman's grid has it, and the relaxation settled on the
grid's own exact answer.

What is measured is the page's relaxed grid (``relax``) and what is read from
it; the expected values are worked out here from the sources' formulas: the
bars' Fourier ripple by a sum over the grid's points written here, the grid's
exact answer for the shell from its own two powers of ``λ``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cage as engine

_SHELL_EMPTY = Source(
    cite="S. J. Chapman, D. P. Hewett, L. N. Trefethen, Mathematics of the Faraday Cage, SIAM Review 57 (2015), "
    "p. 398, footnote 1, and Table 3.1, p. 402",
    url="https://people.maths.ox.ac.uk/trefethen/faraday_published.pdf",
    quote="The absence of field inside a continuous metal shell was noted by Benjamin Franklin as early as 1755 … "
    "Entries marked “0” correspond to cases where the wires overlap, so the cage is a continuous shell and the "
    "shielding is perfect.",
)
_TWICE = Source(
    cite="H. A. Haus, J. R. Melcher, Electromagnetic Fields and Energy (MIT, 1989), §5.8, Example 5.8.1, "
    "Equipotential Cylinder in a Uniform Electric Field",
    url="https://web.mit.edu/6.013_book/www/chapter5/5.8.html",
    quote="Field lines tend to concentrate on the surface where φ = 0 and φ = π. At these locations, the field is "
    "maximum and twice the applied field.",
)
_CAGE = Source(
    cite="S. J. Chapman, D. P. Hewett, L. N. Trefethen, Mathematics of the Faraday Cage, SIAM Review 57 (2015), "
    "§5, Eqs. (5.13) and (5.14), p. 406",
    url="https://people.maths.ox.ac.uk/trefethen/faraday_published.pdf",
    quote="Since ε = 2π/n and r/ε = rn/2π, (5.1) becomes α = n/log(1/rn), from which it follows that (5.12) can be "
    "written |∇φ(0)| = (1/|zs|)·1/(1 + n/(2 log(1/rn))).",
)
_DOUBLING = Source(
    cite="S. J. Chapman, D. P. Hewett, L. N. Trefethen, Mathematics of the Faraday Cage, SIAM Review 57 (2015), §3, "
    "p. 401",
    url="https://people.maths.ox.ac.uk/trefethen/faraday_published.pdf",
    quote="Figure 3.2 fixes r = 0.01 and varies n, showing results for n = 10, 20, 40. With each doubling of n, the "
    "field in the cage weakens, but only by approximately a factor of 2.",
)
_POINT = Source(
    cite="J. Cserti, Application of the lattice Green's function for calculating the resistance of an infinite "
    "network of resistors, Am. J. Phys. 68 (2000); arXiv:cond-mat/9909120, Appendix B, Eq. (B9)",
    url="https://arxiv.org/abs/cond-mat/9909120",
    quote="Finally, we find that the lattice Green's function for its large argument, i.e., |r| = a√(n² + m²) → ∞ "
    "becomes G(r) = G(0) − (1/2π)(ln(|r|/a) + γ + ln 8/2).",
)
_RING = Source(
    cite="K. Subbarao, S. Mahajan, Is Feynman's Analysis of Electrostatic Screening Correct?, arXiv:1609.05567, "
    "§3 Row of wires and §4 Ring of wires",
    url="https://arxiv.org/abs/1609.05567",
    quote="The remaining term, can be expanded with e^(−2πy/a) as the small parameter to give an exponential decay "
    "series. The exponents are powers of −2πy/a. … For the region r < R, where R is a characteristic distance of a "
    "cross-section from the origin, we get an expansion in powers of (r/R)^N.",
)
_SETTLES = Source(
    cite="Wikipedia, “Successive over-relaxation”, §Convergence",
    url="https://en.wikipedia.org/wiki/Successive_over-relaxation",
    quote="In 1947, Ostrowski proved that if A is symmetric and positive-definite then ρ(L_ω)<1 for 0<ω<2. Thus, "
    "convergence of the iteration process follows, but we are generally interested in faster convergence rather "
    "than just convergence.",
)

#: The exhibit's cage and field.
_CAGE_DEFAULT = engine.Cage()
#: The grid as the hand formulas take it: its step (120 points round the
#: circle) and the rows from the shell out to where the outside field is held.
#: Where the page's grid is read, its own layout says where to look.
_STEP = 2 * math.pi / 120
_OUTSIDE = 76
#: Euler's γ, for Cserti's constant.
_GAMMA = 0.5772156649015329
#: The ripple's two rows: 10 and 30 steps in from the ring.
_NEAR, _DEEP = 10, 30
#: The shell's potential is read 13 steps out from it, some two radii from the middle.
_OUT = 13


def _cht(bars: int) -> float:
    """Chapman, Hewett and Trefethen's (5.14) for a uniform outside field
    (``|zs|`` taken out as the field the cage stands in), the bars' radius a
    held grid point's: ``e^(−γ)/√8`` grid steps (Cserti's B9), a step being
    ``2π/120`` radii at the ring."""
    r = math.exp(-_GAMMA) / math.sqrt(8) * _STEP
    return 1 / (1 + bars / (2 * math.log(1 / (r * bars))))


def _largest_inside_shell() -> float:
    """The strongest field anywhere inside the closed shell, as a share of the
    outside field: every grid point within the ring."""
    relaxed = engine.relax(engine.SHELL)
    inside = range(engine.RING * engine.COLUMNS)
    return max(math.hypot(relaxed.radial[p], relaxed.turning[p]) for p in inside)


def _ripple(row: int, harmonic: int) -> float:
    """The potential's ``cos(m·θ)`` part along a grid row of the four-bar
    cage: the trapezoid sum over the quarter's points, which picks out an odd
    harmonic exactly on these points."""
    phi = engine.relax(4).phi
    across = engine.QUARTER
    total = 0.0
    for j in range(across + 1):
        weight = 0.5 if j in (0, across) else 1.0
        total += weight * phi[row * engine.COLUMNS + j] * math.cos(harmonic * j * _STEP)
    return 2 * total / across


def _shell_exact_kv() -> float:
    """The grid's own exact potential round the closed shell, on the line
    facing the field, ``_OUT`` steps out: every row's ``(A·λ^k + B·λ^−k)·cos θ``
    with ``cosh(ln λ) = 2 − cos(step)`` solves the grid's five-point mean; nought
    at the shell and the outside field's ``−r·cos θ`` at the outermost row fix
    ``A = −B``. In kV, for the exhibit's field and radius."""
    c = 2 - math.cos(_STEP)
    lam = c + math.sqrt(c * c - 1)
    outer = math.exp(_OUTSIDE * _STEP)
    a = -outer / (lam**_OUTSIDE - lam**-_OUTSIDE)
    return a * (lam**_OUT - lam**-_OUT) * _CAGE_DEFAULT.field_v_m * _CAGE_DEFAULT.radius_m / 1000


def _shell_relaxed_kv() -> float:
    phi = engine.relax(engine.SHELL).phi
    return phi[(engine.RING + _OUT) * engine.COLUMNS] * _CAGE_DEFAULT.field_v_m * _CAGE_DEFAULT.radius_m / 1000


def _setting(bars: int, x_m: float = 0.0) -> dict[str, float | str]:
    return {"bars": bars, "field_kv_m": _CAGE_DEFAULT.field_v_m / 1000, "probe_x_m": x_m, "probe_y_m": 0.0}


CASES: tuple[Case, ...] = (
    Case(
        key="shell_inside",
        unit="",
        expected=lambda: 0.0,
        measured=_largest_inside_shell,
        # The relaxation starts with the outside field inside the shell too;
        # what is left of it is rounding, some 10⁻¹².
        tolerance=1e-9,
        sources=(_SHELL_EMPTY,),
        setting=_setting(engine.SHELL),
    ),
    Case(
        key="shell_surface",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.surface_share(engine.relax(engine.SHELL)),
        # The room's wall 54 radii away and the grid's step move it by 1.2 · 10⁻⁴.
        tolerance=1e-3,
        sources=(_TWICE,),
        setting=_setting(engine.SHELL, -1.0),
    ),
    Case(
        key="cage_centre",
        unit="",
        expected=lambda: _cht(12),
        measured=lambda: engine.centre_share(engine.relax(12)),
        # The continuum formula against the grid: 0.6 % apart.
        tolerance=0.015,
        sources=(_CAGE, _POINT),
        derived=True,
        setting=_setting(12),
    ),
    Case(
        key="doubling",
        unit="",
        expected=lambda: _cht(24) / _cht(12),
        measured=lambda: engine.centre_share(engine.relax(24)) / engine.centre_share(engine.relax(12)),
        tolerance=0.01,
        sources=(_DOUBLING, _CAGE),
        derived=True,
        setting=_setting(24),
    ),
    Case(
        key="ripple",
        unit="",
        expected=lambda: math.exp(-3 * (_DEEP - _NEAR) * _STEP),
        measured=lambda: _ripple(engine.RING - _DEEP, 3) / _ripple(engine.RING - _NEAR, 3),
        # The grid's own ripple falls a little slower than the formula's,
        # cosh(κ·step) = 2 − cos(3·step): 0.7 % over these twenty steps.
        tolerance=0.01,
        sources=(_RING,),
        derived=True,
        setting=_setting(4, 0.5),
    ),
    Case(
        key="settled",
        unit="kV",
        expected=_shell_exact_kv,
        measured=_shell_relaxed_kv,
        tolerance=1e-9,
        sources=(_SETTLES,),
        derived=True,
        setting=_setting(engine.SHELL, round(math.exp(_OUT * _STEP), 3)),
    ),
)
