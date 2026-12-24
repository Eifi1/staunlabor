"""The five Lagrange points, checked: how far L2 of sun and earth is from the earth, and L1 of
earth and moon from the moon, against the roots of Wikipedia's quintic equations; how fast a
deviation grows at L2, against the eigenvalue in Neil Cornish's notes for NASA; the same at L3
(derived); how long a small loop round Jupiter's L4 takes, against Cornish's eigenvalue there;
and the mass ratio from which on L4 and L5 hold, against (25 + 3√69)/2.

The task's "mass ratio limit 0.0385" is the same limit as a share of the mass, 1/25.96 = 0.03852.
At L3 Cornish's notes print the eigenvalue √(3M₁/8M₂) and "roughly 150 years"; the curvatures he
prints just above (−3Ω² and 7M₂/8M₁·Ω²) give √(21M₂/8M₁) in his own matrix, 57 years, and so do
Baldomá, Giralt and Guardia (2021), with whom the case is held.

What is measured is the engine's :func:`figures`, the numbers the page shows; the page draws the
port (``simulate/lagrange.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lagrange_points as engine

_URL = "https://en.wikipedia.org/wiki/Lagrange_point"
_URL_CORNISH = "https://web.archive.org/web/20151123141410/http://map.gsfc.nasa.gov/ContentMedia/lagrange.pdf"
_CITE_CORNISH = "N. J. Cornish, “The Lagrange Points”, notes for NASA's WMAP mission (1998)"

_L2 = Source(
    cite="Wikipedia, “Lagrange point”, §L2",
    url=_URL,
    quote="The corresponding quintic equation is x⁵ + x⁴(3 − μ) + x³(3 − 2μ) − x²(μ) − x(2μ) − μ = 0",
)
_L1 = Source(
    cite="Wikipedia, “Lagrange point”, §L1",
    url=_URL,
    quote="The solution for r is the only real root of the following quintic function x⁵ + (μ − 3)x⁴ + (3 − 2μ)x³ "
    "− (μ)x² + (2μ)x − μ = 0 where μ = M₂/(M₁ + M₂) is the mass fraction of M₂ and x = r/R is the normalized distance.",
)
_TABLE_EARTH = Source(
    cite="Wikipedia, “Lagrange point”, §Solar System values",
    url=_URL,
    quote="Sun–Earth | 149.598 | 148.11 | 0.997 | 151.1 | 1.004 | −149.6 | 0.0001752",
)
_TABLE_MOON = Source(
    cite="Wikipedia, “Lagrange point”, §Solar System values",
    url=_URL,
    quote="Earth–Moon | 0.3844 | 0.32639 | 15.09 | 0.4489 | 16.78 | −0.38168 | 0.7084",
)
_MASS_EARTH = Source(
    cite="Wikipedia, “Earth mass”, §Unit of mass in astronomy",
    url="https://en.wikipedia.org/wiki/Earth_mass",
    quote="M🜨 = 1/(332 946.0487 ± 0.0007) M☉ ≈ 3.003×10⁻⁶ M☉ … M🜨/M_L = 81.3005678 ± 0.0000027",
)
_MASS_JUPITER = Source(
    cite="Wikipedia, “Solar mass”, §Related units",
    url="https://en.wikipedia.org/wiki/Solar_mass",
    quote="332946 M🜨 (Earth mass) … 1047.35 MJ (Jupiter mass)",
)
_WEBB = Source(
    cite="NASA, “Webb's Orbit”",
    url="https://science.nasa.gov/mission/webb/orbit/",
    quote="Webb orbits around L2; it does not sit stationary precisely at L2.",
)
_GROWTH = Source(
    cite=f"{_CITE_CORNISH}, eq. (18) and (19)",
    url=_URL_CORNISH,
    quote="λ± = ±Ω√(1 + 2√7) … Small departures from equilibrium will grow exponentially with a e-folding time of "
    "τ = 1/λ₊ ≈ 2/(5Ω). For the earth-sun system Ω = 2π year⁻¹ and τ ≈ 23 days. In other words, a satellite parked at "
    "L1 or L2 will wander off after a few months unless course corrections are made.",
)
_CURVATURE = Source(
    cite=f"{_CITE_CORNISH}, eq. (20)",
    url=_URL_CORNISH,
    quote="the L3 point is a weak saddle point of the effective potential with curvature d²U/dx² = −3Ω², "
    "d²U/dy² = 7M₂/(8M₁) Ω², d²U/dxdy = d²U/dydx = 0.",
)
_EIGEN_L3 = Source(
    cite="I. Baldomá, M. Giralt, M. Guardia, “Breakdown of homoclinic orbits to L3 in the RPC3BP (I). Complex "
    "singularities and the inner equation” (2021), eq. (1.2)",
    url="https://arxiv.org/abs/2107.09942",
    quote="The eigenvalues of the the Lagrange point L3 satisfy that Spec = {±√μ ρ(μ), ±i ω(μ)}, with "
    "ρ(μ) = √(21/8) + O(μ), ω(μ) = 1 + (7/8)μ + O(μ²), as μ → 0",
)
_LOOP = Source(
    cite=f"{_CITE_CORNISH}, eq. (23)",
    url=_URL_CORNISH,
    quote="where κ = (M₁ − M₂)/(M₁ + M₂). The eigenvalues of the linearised evolution matrix are found to equal "
    "λ± = ±i Ω/2 √(2 − √(27κ² − 23)), σ± = ±i Ω/2 √(2 + √(27κ² − 23)).",
)
_LIMIT = Source(
    cite="T. Greenspan, “Stability of the Lagrange Points, L4 and L5” (2014), theorem 4.1",
    url="https://web.archive.org/web/20180418011225/http://www.math.cornell.edu/~templier/junior/final_paper/"
    "Thomas_Greenspan-Stability_of_Lagrange_points.pdf",
    quote="The Lagrange points, L4 and L5 are stable in all directions if and only if m₁/m₂ ≥ (25 + 3√69)/2 ≈ 24.9599",
)
_LIMIT_WIKI = Source(
    cite="Wikipedia, “Lagrange point”, §Stability",
    url=_URL,
    quote="The triangular points (L4 and L5) are stable equilibria, provided that the ratio of M₁/M₂ is greater than "
    "24.96.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_EARTH, _JUPITER, _MOON = 332_946.0487, 1047.35, 81.3005678
_YEAR_D, _JUPITER_D = 365.256, 4332.59


def _root(poly: Callable[[float], float]) -> float:
    """The quintic's root between naught and a half, by halving; it is negative below the root."""
    low, high = 0.0, 0.5
    for _ in range(100):
        middle = (low + high) / 2
        if poly(middle) < 0:
            low = middle
        else:
            high = middle
    return high


def _l2_km() -> float:
    m = 1 / (1 + _EARTH)
    x = _root(lambda x: x**5 + x**4 * (3 - m) + x**3 * (3 - 2 * m) - x**2 * m - x * 2 * m - m)
    return x * 149.598e6


def _l1_moon_km() -> float:
    m = 1 / (1 + _MOON)
    x = _root(lambda x: x**5 + (m - 3) * x**4 + (3 - 2 * m) * x**3 - m * x**2 + 2 * m * x - m)
    return x * 384_400


def _loop_d() -> float:
    kappa = (_JUPITER - 1) / (_JUPITER + 1)
    return _JUPITER_D / (0.5 * math.sqrt(2 - math.sqrt(27 * kappa**2 - 23)))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    return {"pair": "earth", "ratio": _EARTH, "point": "L2", "offset_pct": 1.0} | values


def _figures(pair: engine.Pair, ratio: float, point: engine.Point) -> engine.LagrangeFigures:
    return engine.figures(engine.Setup(pair, ratio, point, 1.0))


CASES: tuple[Case, ...] = (
    Case(
        key="webb",
        unit="km",
        # x = 0.0100371 of 149.598 million km: the table's 1.004 %, 1.50 million km.
        expected=_l2_km,
        measured=lambda: _figures("earth", _EARTH, "L2").smaller_km,
        # The same balance, once as forces and once as a quintic, both by halving.
        tolerance=1e-9,
        sources=(_L2, _TABLE_EARTH, _MASS_EARTH, _WEBB),
        setting=_setting(),
    ),
    Case(
        key="moon",
        unit="km",
        # x = 0.150934 of 384 400 km: the table's 15.09 %.
        expected=_l1_moon_km,
        measured=lambda: _figures("moon", _MOON, "L1").smaller_km,
        tolerance=1e-9,
        sources=(_L1, _TABLE_MOON, _MASS_EARTH),
        setting=_setting(pair="moon", ratio=_MOON, point="L1"),
    ),
    Case(
        key="growth",
        unit="d",
        # 365.256 d/2π/√(1 + 2√7) = 23.18 d.
        expected=lambda: _YEAR_D / (2 * math.pi) / math.sqrt(1 + 2 * math.sqrt(7)),
        measured=lambda: _figures("earth", _EARTH, "L2").growth_d or 0.0,
        # The source's root is the limit of a planet without mass, off by some μ^(1/3) = 0.014 here.
        tolerance=0.015,
        sources=(_GROWTH,),
        setting=_setting(),
    ),
    Case(
        key="far_side",
        unit="d",
        # 365.256 d/2π/√(21/8 · 3.0035e-6) = 20,703 d, 57 years.
        expected=lambda: _YEAR_D / (2 * math.pi) / math.sqrt(21 / 8 / (1 + _EARTH)),
        measured=lambda: _figures("earth", _EARTH, "L3").growth_d or 0.0,
        # The formula leaves out terms of the size of μ, 3 millionths.
        tolerance=1e-5,
        sources=(_CURVATURE, _EIGEN_L3),
        derived=True,
        setting=_setting(point="L3"),
    ),
    Case(
        key="trojans",
        unit="d",
        # κ = 1046.35/1048.35; 4332.59 d/(½√(2 − √(27κ² − 23))) = 53,845 d, 147 years.
        expected=_loop_d,
        measured=lambda: _figures("jupiter", _JUPITER, "L4").loop_d or 0.0,
        # The source's closed form and the engine's roots; the rounding is magnified by 1/μ.
        tolerance=1e-9,
        sources=(_LOOP, _MASS_JUPITER),
        setting=_setting(pair="jupiter", ratio=_JUPITER, point="L4"),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: (25 + 3 * math.sqrt(69)) / 2,
        measured=lambda: _figures("moon", 25.0, "L4").limit_ratio,
        # The engine halves until its roots stop growing.
        tolerance=1e-9,
        sources=(_LIMIT, _LIMIT_WIKI),
        setting=_setting(pair="moon", ratio=25.0, point="L4"),
    ),
)
