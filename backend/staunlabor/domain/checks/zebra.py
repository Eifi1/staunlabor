"""How the zebra gets its stripes, checked: Turing's ring of cells at equal
speeds settling back to Khudhair, Zhang and Fukawa's even state; the least
ratio of the two speeds at which a pattern grows, against their Turing space;
the cheetah's chemical wave-length, the largest root of Turing's (6.8) found
by a scan; one wave on the ring growing under the engine's steps at that root;
the ring's peaks against Turing's rule, the circumference divided by the
chemical wave-length; and the widest tail that only rings can grow on, from
Woolley, Baker and Maini's band.

The task's references were written from memory. Turing (1952) holds and was
read from the scan of the JSTOR copy that English Wikipedia links (Caltech's
course page; the publisher answers automated readers with 403). Murray's
"How the leopard gets its spots" (1988) sits behind Scientific American's
paywall and his book behind Springer's; the tail's prediction is quoted from
Woolley, Baker and Maini's chapter of 2017, read on Maini's own pages at
Oxford. The model's form and its Turing space are Khudhair, Zhang and
Fukawa's (arXiv, 2021). Kondo and Miura's review (2010) was read as its
abstract only and is cited for no number.

What is measured is the engine's :func:`~staunlabor.domain.experiments.turing_patterns.figures`,
its ring and its steps, the numbers the page shows through its port
(``simulate/zebra.ts``, held to the engine by ``engine-cases.json``). The
expected values are the sources' formulas worked by hand, the marginal
reaction rates from Khudhair et al.'s Jacobian, not the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import turing_patterns as engine

_URL_TURING = "https://doi.org/10.1098/rstb.1952.0012"
_CITE_TURING = (
    "A. M. Turing, “The chemical basis of morphogenesis”, Phil. Trans. R. Soc. Lond. B 237 (1952) 37–72, read "
    "from the scan of the JSTOR copy English Wikipedia links"
)
_URL_KHUDHAIR = "https://arxiv.org/abs/2106.10263"
_CITE_KHUDHAIR = (
    "H. K. Khudhair, Y. Zhang, N. Fukawa, “Pattern selection in the Schnakenberg equations: from normal to "
    "anomalous diffusion”, arXiv:2106.10263 (2021)"
)
_URL_WOOLLEY = "https://people.maths.ox.ac.uk/maini/PKM%20publications/428.pdf"
_CITE_WOOLLEY = (
    "T. E. Woolley, R. E. Baker, P. K. Maini, “Turing's theory of morphogenesis: where we started, where we are "
    "and where we want to go”, in The Incomputable, Springer (2017) 219–235, read on Maini's pages at Oxford"
)

_RING = Source(
    cite=_CITE_TURING + ", §6, p. 47, eq. (6.1)",
    url=_URL_TURING,
    quote="One can then say that for each r satisfying 1 ≤ r ≤ N cell r exchanges material by diffusion with cells "
    "r − 1 and r + 1. The cell-to-cell diffusion constant for X will be called μ, and that for Y will be called ν. "
    "This means that for unit concentration difference of X, this morphogen passes at the rate μ from the cell with "
    "the higher concentration to the (neighbouring) cell with the lower concentration. … dX_r/dt = f(X_r, Y_r) + "
    "μ(X_{r+1} − 2X_r + X_{r−1}), dY_r/dt = g(X_r, Y_r) + ν(Y_{r+1} − 2Y_r + Y_{r−1}) (r = 1, …, N). (6·1)",
)
_ROOTS = Source(
    cite=_CITE_TURING + ", §6, p. 48, eqs. (6.8) and (6.9)",
    url=_URL_TURING,
    quote="Let p_s and p′_s be the roots of the equation (p − a + 4μ sin² πs/N)(p − d + 4ν sin² πs/N) = bc (6·8) "
    "(with ℛp_s ≥ ℛp′_s for definiteness), then the solution of the equations is of the form ξ_s = A_s e^{p_s t} + "
    "B_s e^{p′_s t}, η_s = C_s e^{p_s t} + D_s e^{p′_s t}, (6·9)",
)
_CHEMICAL = Source(
    cite=_CITE_TURING + ", §8, p. 51",
    url=_URL_TURING,
    quote="There is a sense, however, in which there is a ‘chemical wave-length’ which does not depend on the "
    "dimensions of the ring. This may be described as the limit to which the wave-lengths tend when the rings are "
    "made successively larger. Alternatively (at any rate in the case of continuous tissue), it may be described as "
    "the wave-length when the radius is chosen to give the largest possible instability I.",
)
_PEAKS = Source(
    cite=_CITE_TURING + ", §11, p. 67, case (d)",
    url=_URL_TURING,
    quote="The peaks of the waves will be uniformly spaced round the ring. The number of such peaks can be obtained "
    "approximately by dividing the so-called ‘chemical wave-length’ of the system into the circumference of the "
    "ring. … This formula for the number of peaks of course does not give a whole number, but the actual number of "
    "peaks will always be one of the two whole numbers nearest to it, and will usually be the nearest.",
)
_MODEL = Source(
    cite=_CITE_KHUDHAIR + ", §1, eq. (1.1), and §2, eq. (2.1)",
    url=_URL_KHUDHAIR,
    quote="∂_t u(x, t) = −κ₁(−Δ)^{γ₁/2} u + A − u + u²v, ∂_t v(x, t) = −κ₂(−Δ)^{γ₂/2} v + B − u²v, (1.1) … In the "
    "special case of γ₁ = γ₂ = 2, the system (1.1) reduces to the classical Schnakenberg equation … denote a = B − A "
    "and b = B + A … In the absence of diffusion (i.e., κ₁ = κ₂ = 0), the system (2.1) has a unique stationary state "
    "u_s ≡ (b, (a + b)/2b²)ᵀ. Furthermore, the Jacobian matrix of system (2.1) at u_s is given by J|u=u_s = "
    "((a/b, b²), (−(1 + a/b), −b²)). It is evident that the steady state u_s is stable, if the trace and "
    "determinant of J satisfy tr(J) = a/b − b² < 0, det(J) = b² > 0, equivalently, we require a < b³.",
)
_SPACE = Source(
    cite=_CITE_KHUDHAIR + ", §2, eqs. (2.5) and (2.6)",
    url=_URL_KHUDHAIR,
    quote="In the special case of γ := γ₁ = γ₂, we have σ = 1 and ϑ = b/√(κ₁κ₂), and thus the critical values in "
    "(2.4) reduce to a_cr = b² r(br + 2), k_cr = (b/√(κ₁κ₂))^{1/γ}, (2.5) where we denote r = √(κ₁/κ₂), i.e., the "
    "square root of the diffusion coefficient ratio. … the conditions for the Turing instability (also known as "
    "diffusion-driven instability) are given by a_cr < a < min{b, b³}, (2.6) … the necessary condition of Turing "
    "instability is κ₁ < κ₂, i.e., the inhibitor v should diffuse faster.",
)
_STABLE = Source(
    cite=_CITE_WOOLLEY + ", §2.1, eqs. (12) and (13)",
    url=_URL_WOOLLEY,
    quote="First, we consider the linear stability in the case where there is no diffusion, D_φ = D_ψ = k_m = 0. For "
    "the homogeneous steady state to be linearly stable, the real parts of both eigenvalues need to be negative. Thus "
    "f_φ + g_ψ < 0, (12) and h(0) = f_φ g_ψ − f_ψ g_φ > 0. (13)",
)
_BAND = Source(
    cite=_CITE_WOOLLEY + ", §2.1, eqs. (15) and (16)",
    url=_URL_WOOLLEY,
    quote="⇒ k₋² < k_m² < k₊², (15) where 2D_φD_ψ k±² = D_φ g_ψ + D_ψ f_φ ± √((D_φ g_ψ + D_ψ f_φ)² − "
    "4D_φD_ψ(f_φ g_ψ − f_ψ g_φ)). (16)",
)
_TAIL = Source(
    cite=_CITE_WOOLLEY + ", §3.1, eq. (20)",
    url=_URL_WOOLLEY,
    quote="One prediction that immediately springs from the theory concerns tapered domains, for example a tail. By "
    "rearranging inequality (15), we obtain a bound on m, Lk₋/π < m < Lk₊/π. (20) … This result can be extended to "
    "the second dimension, where spot and stripe patterns are available. Once again, as the domain shrinks, we would "
    "expect a transition from spots to stripes, and finally to homogeneity, if the domain is small enough (Fig. 2a). "
    "This is excellently exemplified on the tail of the cheetah (Fig. 2b).",
)

#: The page's reactions, by hand: A, the zebra's B and the cheetah's B; the
#: two rates cell to cell.
_A = 0.05
_ZEBRA_B = 1.55
_CHEETAH_B = 1.0
_DU = 0.25
_DV = 5.0
#: The ring of the peaks' case, and the wave and ring of the growth's.
_PEAK_CELLS = 40
_WAVE = 4
_WAVE_CELLS = 20
_WAVE_T = 60.0


def _rates(supply_b: float) -> tuple[float, float, float, float]:
    """Turing's marginal reaction rates ``a, b, c, d`` from Khudhair et al.'s
    Jacobian, their ``a = B − A`` and ``b = B + A``."""
    a, b = supply_b - _A, supply_b + _A
    return a / b, b * b, -1 - a / b, -b * b


def _root(supply_b: float, mu: float, nu: float, q: float) -> float:
    """The real part of the larger root of (6.8), ``4 sin²(πs/N)`` written ``q``."""
    a, b, c, d = _rates(supply_b)
    # (p − a + μq)(p − d + νq) = bc: p² − (a' + d')p + a'd' − bc = 0.
    a2, d2 = a - mu * q, d - nu * q
    disc = (a2 - d2) ** 2 + 4 * b * c
    return (a2 + d2 + math.sqrt(disc)) / 2 if disc >= 0 else (a2 + d2) / 2


def _chemical(supply_b: float) -> float:
    """The chemical wave-length in cells: the ``λ`` whose wave, ``q =
    4 sin²(π/λ)``, has the largest root, by a scan a thousandth of a cell
    apart, then one ten-millionth apart about the best."""

    def best(lo: float, hi: float, step: float) -> float:
        count = round((hi - lo) / step)
        return max((lo + k * step for k in range(count + 1)), key=lambda lam: _root(supply_b, _DU, _DV, _q(lam)))

    coarse = best(2.5, 15.0, 1e-3)
    return best(coarse - 2e-3, coarse + 2e-3, 1e-7)


def _q(lam: float) -> float:
    return 4 * math.sin(math.pi / lam) ** 2


def _critical_ratio() -> float:
    """``D_v/D_u`` where the zebra's ``a`` is ``a_cr``: ``b³r² + 2b²r − a = 0``
    for ``r = √(D_u/D_v)``, then ``1/r²``."""
    a, b = _ZEBRA_B - _A, _ZEBRA_B + _A
    r = (-2 * b * b + math.sqrt(4 * b**4 + 4 * b**3 * a)) / (2 * b**3)
    return 1 / (r * r)


def _ring_width() -> float:
    """The zebra's ``k₊²`` by (16), then the widest strip whose slowest wave
    across, ``4 sin²(π/(2w))``, still lies above it."""
    a, b, c, d = _rates(_ZEBRA_B)
    p = _DU * d + _DV * a
    top = (p + math.sqrt(p * p - 4 * _DU * _DV * (a * d - b * c))) / (2 * _DU * _DV)
    return math.pi / (2 * math.asin(math.sqrt(top) / 2))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the zebra, its rates, Turing's twenty
    cells, and what the case changes."""
    out: dict[str, float | str] = {"d_u": _DU, "d_v": _DV, "supply_b": _ZEBRA_B, "ring_cells": 20.0}
    out.update(values)
    return out


_ZEBRA = engine.Coat()
_STILL = engine.Coat(d_v=_DU)


def _still_top() -> float:
    u, _ = engine.ring_run(_STILL, 40.0)
    return max(u)


def _peaks() -> float:
    coat = engine.Coat(ring_cells=_PEAK_CELLS)
    u, _ = engine.ring_run(coat, 200.0)
    return float(engine.peaks(coat, u))


def _wavelength(coat: engine.Coat) -> float:
    shown = engine.figures(coat).wavelength
    assert shown is not None
    return shown


def _width(coat: engine.Coat) -> float:
    shown = engine.figures(coat).ring_width
    assert shown is not None
    return shown


CASES: tuple[Case, ...] = (
    Case(
        key="still",
        unit="",
        # b = A + B = 0.05 + 1.55 = 1.6: the even state, where the ring's stirring dies away.
        expected=lambda: _A + _ZEBRA_B,
        measured=_still_top,
        # Every wave dies at least as fast as e^(−0.81 t): after 40 time units nothing is left but rounding.
        tolerance=1e-9,
        sources=(_MODEL, _STABLE, _SPACE, _RING),
        setting=_setting(d_v=_DU),
    ),
    Case(
        key="critical",
        unit="",
        # a = 1.5, b = 1.6: 4.096 r² + 5.12 r − 1.5 = 0, r = 0.24497, 1/r² = 16.665.
        expected=_critical_ratio,
        measured=lambda: engine.figures(_ZEBRA).critical,
        # The same equality solved another way: rounding only.
        tolerance=1e-9,
        sources=(_SPACE, _MODEL),
        setting=_setting(),
    ),
    Case(
        key="fastest",
        unit="",
        # The largest root of (6.8) for the cheetah: at λ = 5.967 cells.
        expected=lambda: _chemical(_CHEETAH_B),
        measured=lambda: _wavelength(engine.Coat(supply_b=_CHEETAH_B)),
        # The scan's last step is a ten-millionth of a cell; the top is flat, so allow a millionth.
        tolerance=1e-6,
        sources=(_CHEMICAL, _ROOTS, _MODEL),
        setting=_setting(supply_b=_CHEETAH_B),
    ),
    Case(
        key="growth",
        unit="",
        # s = 4 of N = 20: q = 4 sin²(36°) = 1.382, the larger root 0.07220 a time unit.
        expected=lambda: _root(_ZEBRA_B, _DU, _DV, 4 * math.sin(math.pi * _WAVE / _WAVE_CELLS) ** 2),
        measured=lambda: engine.ring_growth(_ZEBRA, _WAVE, _WAVE_T),
        # Euler's steps of 0.04 grow by 1 + 0.04 p a step, not e^(0.04 p): 0.14 % slow. Allowed 0.5 %.
        tolerance=0.005,
        sources=(_ROOTS, _RING, _MODEL),
        setting=_setting(),
    ),
    Case(
        key="ring",
        unit="",
        # 40 cells over a chemical wave-length of 4.833: 8.28 peaks, so 8 or 9.
        expected=lambda: _PEAK_CELLS / _chemical(_ZEBRA_B),
        measured=_peaks,
        # One of the two whole numbers nearest 8.28 is at most one off: 1 in 8.28, 12 %.
        tolerance=0.12,
        sources=(_PEAKS, _CHEMICAL, _ROOTS),
        setting=_setting(ring_cells=float(_PEAK_CELLS)),
    ),
    Case(
        key="tail",
        unit="",
        # k₊² = 2.380 by (16); 4 sin²(π/(2w)) = 2.380 at w = 1.785 cells.
        expected=_ring_width,
        measured=lambda: _width(_ZEBRA),
        # The same band by another hand: rounding only.
        tolerance=1e-9,
        sources=(_TAIL, _BAND, _RING),
        derived=True,
        setting=_setting(),
    ),
)
