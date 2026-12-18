"""Vortices in the gap, checked: Couette's flow between the cylinders against
the profile the source gives; Rayleigh's line, the outer cylinder at ``η²``
times the inner's rate; the radius inside which the water breaks Rayleigh's
rule when the cylinders turn against each other; the onset with the outer
cylinder still in a wide gap against Esser & Grossmann's formula; and in a
narrow gap the onset's Taylor number and the rings' height against the
classical 1708 and 3.117.

The plan's references were written from memory. Taylor's paper (*Phil. Trans.
R. Soc. A* 223, 1923) could not be read: the publisher refuses automated reads.
What it found is quoted as Wikipedia's "Taylor–Couette flow" states it. The
narrow gap's 1708 there is a Taylor number of the thin gap, ``Ta = −(2AΩ₁R₂⁴/ν²)
(1 − η)⁴(1 + μ)``, and its precise value as ``μ → 1`` is 1707.76; the critical
wavenumber, 3.117 in the same limit, is Bian, Grenier, Iooss & Yang's (2026),
who give both as the classical values. Esser & Grossmann's ``Re_c(η)`` is their
eq. (7), a physical argument with one constant matched to the narrow gap, not
a fit to linear theory: it stands 3 % above the page in a wide gap.

What is measured is what the page shows through its port
(``simulate/couette.ts``): Couette's speed, Rayleigh's bound, the nodal radius
and the onset the page finds by its Runge–Kutta shooting and Brent's search.
The expected values are worked here from the sources' formulas, never from the
engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import taylor_couette as engine

_URL_TC = "https://en.wikipedia.org/wiki/Taylor%E2%80%93Couette_flow"
_EG_CITE = (
    "A. Esser & S. Grossmann, “Analytic expression for Taylor–Couette stability boundary”, Phys. Fluids 8 (7), "
    "1814–1819 (1996), read from arXiv cond-mat/9509136v3"
)
_EG_URL = "https://doi.org/10.1063/1.868963"

_PROFILE = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Flow description (after Davey 1962)",
    url=_URL_TC,
    quote="If the inner cylinder with radius R_1 is rotating at constant angular velocity Ω_1 and the outer cylinder "
    "with radius R_2 is rotating at constant angular velocity Ω_2 as shown in figure, then the azimuthal velocity "
    "component is given by v_θ = Ar + B/r, A = Ω_1 (μ−η²)/(1−η²), B = Ω_1 R_1² (1−μ)/(1−η²) where μ = Ω_2/Ω_1, "
    "η = R_1/R_2.",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Rayleigh's criterion",
    url=_URL_TC,
    quote="The criterion states that in the absence of viscosity the necessary and sufficient condition for "
    "distribution of azimuthal velocity v_θ(r) to be stable is Φ ≡ (1/r³) d/dr (rv_θ)² ≥ 0 everywhere in the "
    "interval; and, further, that the distribution is unstable if (rv_θ)² should decrease anywhere in the interval. "
    "[…] Applying this criterion to the Taylor-Couette flow indicates that the flow is stable if μ > η², i.e., for "
    "stability, the outer cylinder must rotate (in the same sense) with an angular speed greater than η²-times that "
    "of the inner cylinder.",
)
_COUNTER = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Rayleigh's criterion",
    url=_URL_TC,
    quote="On the other hand, when the cylinders rotate in opposite directions, i.e., when μ<0, Rayleigh's criterion "
    "is violated only in the inner region, i.e., Φ(r)<0 for η<r/R_2<η_0 where η_0 = η [(1+|μ|)/(η²+|μ|)]^{1/2}.",
)
_EG_FORMULA = Source(
    cite=f"{_EG_CITE}, §2, eq. (7)",
    url=_EG_URL,
    quote="This fluid flow is characterized by the Reynolds numbers Ri = ωi ri d/ν (i = 1, 2), where d = r2 − r1 is "
    "the gap size between the cylinders. […] Let us first evaluate the critical Reynolds number for resting outer "
    "cylinder defined as R1,c = R1(R2 = 0). […] R1,c(η) = (1/α²) (1 + η)²/(2η √((1 − η)(3 + η))), (7) […] Thus we "
    "have α = 0.1556 corresponding to ℓ = d/6.427",
)
_EG_LIMIT = Source(
    cite=f"{_EG_CITE}, §3",
    url=_EG_URL,
    quote="Also the prefactor comes out remarkably well. We find ηR1,c = 11.9 in the limit η → 0, whereas "
    "ηR1,c ≈ 11 from linear stability theory [6]",
)
_THIN = Source(
    cite="Wikipedia, “Taylor–Couette flow”, §Taylor's criterion (after Taylor 1923)",
    url=_URL_TC,
    quote="Taylor obtained explicit criterion for the narrow gap in which the annular gap R_2−R_1 is small compared "
    "with the mean radius (R_1+R_2)/2 […]. A better definition of Taylor number in the thin-gap approximation is "
    "Ta = −(2AΩ_1R_2⁴/ν²)(1−η)⁴(1+μ). In terms of this Taylor number, the critical condition for same-sense "
    "rotation was found to be Ta_c = 1708, 0 ≤ μ ≤ 1. As μ → 1, the critical Taylor number is given by "
    "Ta_c = 1707.76 [1 − 0.00761 ((1−μ)/(1+μ))²].",
)
_SMALL_GAP = Source(
    cite="D. Bian, E. Grenier, G. Iooss & Z. Yang, “Couette Taylor instabilities in the small-gap regime”, "
    "arXiv 2601.14806v1 (2026), §1",
    url="https://arxiv.org/abs/2601.14806",
    quote="In this article, we focus on the small-gap limit, where the ratio of the cylinder radii approaches unity "
    "and the rotation rates of the cylinders are nearly identical. […] Our calculations reveal that the global "
    "minimum Tc ≈ 1708 is achieved at only two wavenumbers, α = ±αc ≈ ±3.117, in agreement with classical results "
    "[2].",
)

#: The page's cylinders, written out again from the page's words: the glass 5 cm
#: in radius inside, the inner cylinder 4 cm; water at 20 °C, 1.0016 mPa·s over
#: 998.2 kg/m³.
_R2_M = 0.05
_R1_M = 0.04
_NU_M2_S = 1.0016e-3 / 998.2
#: The speeds the profile's and Rayleigh's cases set, turns a minute.
_INNER_RPM = 3.0
_HALF_RPM = 1.5
#: The wide gap: the inner cylinder 2.5 cm in radius, η = 0.5.
_WIDE_R1_M = 0.025
#: The narrow gap: the inner cylinder 4.95 cm in radius, η = 0.99, the outer
#: turning at 365 turns a minute, so the two turn at μ = 0.900 at the onset.
_NARROW_R1_M = 0.0495
_NARROW_OUTER_RPM = 365.0
_TA_C = 1707.76
_ALPHA_C = 3.117


def _rate(rpm: float) -> float:
    return rpm * 2 * math.pi / 60


def _speed_hand_m_s() -> float:
    """``v = A·r + B/r`` halfway across the page's gap, with the source's ``A``
    and ``B``: the inner cylinder at 3 turns a minute, the outer at 1.5."""
    w1, mu, eta = _rate(_INNER_RPM), _HALF_RPM / _INNER_RPM, _R1_M / _R2_M
    a = w1 * (mu - eta**2) / (1 - eta**2)
    b = w1 * _R1_M**2 * (1 - mu) / (1 - eta**2)
    r = 0.5 * (_R1_M + _R2_M)
    return a * r + b / r


def _onset_inner_rpm(inner_m: float, outer_rpm: float) -> float:
    """The inner cylinder's turns a minute at the page's onset."""
    cylinders = engine.Cylinders(inner_radius_m=inner_m)
    return engine.figures(cylinders, 0.0, outer_rpm).onset_rpm


def _narrow_onset() -> tuple[float, float]:
    """The page's onset in the narrow gap: the inner rate and ``μ`` there."""
    inner = _onset_inner_rpm(_NARROW_R1_M, _NARROW_OUTER_RPM)
    return _rate(inner), _NARROW_OUTER_RPM / inner


def _thin_taylor() -> float:
    """The source's thin-gap Taylor number at the page's onset in the narrow gap:
    ``−(2AΩ₁R₂⁴/ν²)(1 − η)⁴(1 + μ)``, ``A = Ω₁(μ − η²)/(1 − η²)``."""
    w1, mu = _narrow_onset()
    eta = _NARROW_R1_M / _R2_M
    a = w1 * (mu - eta**2) / (1 - eta**2)
    return -(2 * a * w1 * _R2_M**4 / _NU_M2_S**2) * (1 - eta) ** 4 * (1 + mu)


def _thin_taylor_hand() -> float:
    """``1707.76·[1 − 0.00761·((1 − μ)/(1 + μ))²]`` at the onset's ``μ``."""
    _, mu = _narrow_onset()
    return _TA_C * (1 - 0.00761 * ((1 - mu) / (1 + mu)) ** 2)


def _setting(inner_m: float, outer_rpm: float, inner_rpm: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the inner cylinder's radius, the outer
    cylinder's speed and the inner's, or the inner at the onset."""
    out: dict[str, float | str] = {"inner_radius_m": inner_m, "outer_rpm": outer_rpm}
    if inner_rpm is None:
        out["inner"] = "onset"
    else:
        out["inner_rpm"] = inner_rpm
    return out


_PAGE = engine.Cylinders()

CASES: tuple[Case, ...] = (
    Case(
        key="profile",
        unit="m/s",
        # A = 0.31416·(0.5 − 0.64)/0.36 = −0.12217 1/s, B = 0.31416·0.0016·0.5/0.36
        # = 6.981·10⁻⁴ m²/s; at r = 4.5 cm: −0.0054977 + 0.0155135 = 0.010016 m/s.
        expected=_speed_hand_m_s,
        measured=lambda: engine.speed_m_s(_PAGE, _INNER_RPM, _HALF_RPM, 0.045),
        # The same formula, written without μ: only rounding apart.
        tolerance=1e-12,
        sources=(_PROFILE,),
        setting=_setting(_R1_M, _HALF_RPM, _INNER_RPM),
    ),
    Case(
        key="rayleigh",
        unit="1/min",
        # η² = 0.64: the outer at 1.92 turns a minute holds the inner up to 3.
        expected=lambda: _INNER_RPM,
        measured=lambda: engine.inner_rpm_at(
            _PAGE, engine.rayleigh_bound(engine.radius_ratio(_PAGE), engine.reynolds(_PAGE, 0.0, 1.92)[1])
        ),
        # Rayleigh's line in Reynolds numbers, Re₁ = Re₂/η, against μ = η²: only
        # rounding apart.
        tolerance=1e-12,
        sources=(_RAYLEIGH,),
        setting=_setting(_R1_M, 1.92, _INNER_RPM),
    ),
    Case(
        key="counter",
        unit="cm",
        # μ = −1: η₀ = 0.8·√(2/1.64) = 0.88345, r = η₀·R₂ = 4.4173 cm.
        expected=lambda: _R1_M / _R2_M * math.sqrt(2 / ((_R1_M / _R2_M) ** 2 + 1)) * _R2_M * 100,
        measured=lambda: (engine.nodal_radius_m(_PAGE, _INNER_RPM, -_INNER_RPM) or 0.0) * 100,
        # √(−B/A) against the source's η₀: only rounding apart.
        tolerance=1e-12,
        sources=(_COUNTER, _PROFILE),
        derived=True,
        setting=_setting(_R1_M, -_INNER_RPM, _INNER_RPM),
    ),
    Case(
        key="wide_gap",
        unit="",
        # η = 0.5: (1/0.1556²)·2.25/(1·√(0.5·3.5)) = 41.303·1.7008 = 70.25.
        expected=lambda: (1 / 0.1556**2) * (1.5**2) / (2 * 0.5 * math.sqrt(0.5 * 3.5)),
        measured=lambda: engine.onset(0.5, 0.0).re_inner,
        # Not a fit: one constant matched in the narrow gap. Their own figure as
        # η → 0, 11.9 against linear theory's 11, is 8 % off; allowed that.
        tolerance=0.082,
        sources=(_EG_FORMULA, _EG_LIMIT),
        setting=_setting(_WIDE_R1_M, 0.0),
    ),
    Case(
        key="narrow_gap",
        unit="",
        # μ = 0.900: 1707.76·(1 − 0.00761·(0.1/1.9)²) = 1707.72.
        expected=_thin_taylor_hand,
        measured=_thin_taylor,
        # The thin gap drops terms of order 1 − η, 1 % at η = 0.99.
        tolerance=0.01,
        sources=(_THIN, _SMALL_GAP),
        derived=True,
        setting=_setting(_NARROW_R1_M, _NARROW_OUTER_RPM),
    ),
    Case(
        key="ring_height",
        unit="mm",
        # π·d/α_c = π·0.5 mm/3.117 = 0.50394 mm.
        expected=lambda: math.pi * (_R2_M - _NARROW_R1_M) * 1000 / _ALPHA_C,
        measured=lambda: (
            engine.figures(engine.Cylinders(inner_radius_m=_NARROW_R1_M), 0.0, _NARROW_OUTER_RPM).ring_m * 1000
        ),
        # As the Taylor number: terms of order 1 − η, 1 %.
        tolerance=0.01,
        sources=(_SMALL_GAP, _THIN),
        derived=True,
        setting=_setting(_NARROW_R1_M, _NARROW_OUTER_RPM),
    ),
)
