"""The wave that does not spread, checked: the lone wave's speed, against John Scott Russell's own rule from his
tank; its length, against the width the Korteweg-de Vries equation gives it; its speed once more, against that
equation read at the crest (derived); how high the water stands when the tall wave passes the low one, against the
equation's N-soliton solution written out for two (derived); how far the meeting puts the tall one on, against the
shift of two solitons (derived, in metres); and when the front stands upright without the spreading, against the
breaking time of Burgers' equation (derived).

Russell's wave itself is no case: he does not say how deep the canal was, and the page's 1.2 m are chosen to meet his
"eight or nine miles an hour".

The page has no time loop: the port (``simulate/soliton.ts``) is held to this engine by ``simulate/cases``; what is
measured here is the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import canal_soliton as engine

_URL_CNOIDAL = "https://en.wikipedia.org/wiki/Cnoidal_wave"

_RUSSELL = Source(
    cite="W. Hereman, “Shallow Water Waves and Solitary Waves”, Encyclopedia of Complexity and Systems Science (2009), "
    "arXiv 1308.5383, §III",
    url="https://arxiv.org/abs/1308.5383",
    quote="According to Russell’s empirical formula the speed equals √(g(h + k)), where k is the height of the peak of the "
    "solitary wave above the surface of undisturbed water.",
)
_SHAPE = Source(
    cite="Wikipedia, “Cnoidal wave”, §Solitary-wave limit",
    url=_URL_CNOIDAL,
    quote="Consequently, in terms of the width parameter Δ, the solitary wave solution to both the KdV and BBM equation "
    "is: η(x,t) = H sech²((x − c t)/Δ). … Δ = h √(4h/(3H)) : KdV equation",
)
_EQUATION = Source(
    cite="Wikipedia, “Cnoidal wave”, §Korteweg–de Vries equation",
    url=_URL_CNOIDAL,
    quote="The Korteweg–de Vries equation (KdV equation), as used for water waves and in dimensional form, is: "
    "∂ₜη + √(gh) ∂ₓη + 3/2 √(g/h) η ∂ₓη + 1/6 h² √(gh) ∂ₓ³η = 0",
)
_TWO = Source(
    cite="Wikipedia, “Korteweg–De Vries equation”, §N-soliton solution",
    url="https://en.wikipedia.org/wiki/Korteweg%E2%80%93De_Vries_equation",
    quote="The solution is given in the form φ(x,t) = −2 ∂²/∂x² log[det A(x,t)] where the components of the matrix "
    "A(x,t) are A_nm(x,t) = δ_nm + β_n e^{8χ_n³t} e^{−(χ_n + χ_m)x}/(χ_n + χ_m).",
)
_NOT_THE_SUM = Source(
    cite="N. Benes, A. Kasman, K. Young, “On Decompositions of the KdV 2-Soliton”, J. Nonlinear Sci. 16, 179 (2006), "
    "arXiv nlin/0602036, introduction",
    url="https://arxiv.org/abs/nlin/0602036",
    quote="That it is not a linear combination of two different 1-solitons is clear from the fact that the maximum "
    "height at time t = 0 is not the sum of the heights of the peaks at other times.",
)
_SHIFT = Source(
    cite="P. Suret et al., “Soliton Gas: Theory, Numerics and Experiments”, arXiv 2304.06541 (2023), eq. (4)",
    url="https://arxiv.org/abs/2304.06541",
    quote="The collision of two solitons with spectral parameters ηi and ηj, i ≠ j results in the asymptotic shifts of "
    "their positions at t → +∞ relative to the respective free propagation trajectories from t → −∞. … "
    "Δij ≡ Δ(ηi, ηj) = sgn(ηi − ηj)/ηi · log |(ηi + ηj)/(ηi − ηj)|",
)
_BREAKING = Source(
    cite="Wikipedia, “Burgers' equation”, §Inviscid Burgers' equation",
    url="https://en.wikipedia.org/wiki/Burgers%27_equation",
    quote="In fact, the breaking time before a shock wave can be formed is given by t_b = −1/inf_x(f′(x)).",
)

#: The page's canal and its two waves, written out again by hand.
_G = 9.81
_DEEP = 1.2
_TALL = 0.4
_LOW = 0.12
_CALM = math.sqrt(_G * _DEEP)
_PAGE = engine.Setup()


def _width(height: float) -> float:
    """The source's ``Δ = h·√(4h/3H)``."""
    return _DEEP * math.sqrt(4 * _DEEP / (3 * height))


def _at_the_crest() -> float:
    """The source's equation for a shape that runs at ``c``, summed up once along the wave and read at the crest:
    ``(c₀ − c)·H + (3c₀/4h)·H² + (c₀h²/6)·η'' = 0``, with sech²'s ``η'' = −2H/Δ²`` there."""
    bend = -2 / _width(_TALL) ** 2
    return _CALM + 3 * _CALM / (4 * _DEEP) * _TALL + _CALM * _DEEP**2 / 6 * bend


def _midway() -> float:
    """The source's determinant for two solitons at ``x = t = 0``, both ``β/2χ`` the same, so that they meet there:
    ``F = 1 + s·e^(−2χ₁x) + s·e^(−2χ₂x) + e^(−2(χ₁+χ₂)x)``; its derivatives by hand, in metres of water."""
    a, b = 1 / _width(_TALL), 1 / _width(_LOW)
    s = (a + b) / (a - b)
    f = 2 + 2 * s
    first = -2 * s * (a + b) - 2 * (a + b)
    second = 4 * s * (a * a + b * b) + 4 * (a + b) ** 2
    return 4 * _DEEP**3 / 3 * (second / f - (first / f) ** 2)


def _breaking() -> float:
    """The source's ``−1/inf f′`` for ``f = (3c₀/2h)·H·sech²(x/Δ)``, the slope looked for over 20 000 places."""
    wide = _width(_TALL)
    steepest = max(math.tanh(z) / math.cosh(z) ** 2 for z in (i / 10_000 for i in range(20_000)))
    return wide / (3 * _CALM / (2 * _DEEP) * _TALL * 2 * steepest)


def _setting(kind: str) -> dict[str, float | str]:
    return {"depth_m": _DEEP, "height_m": _TALL, "share": 0.3, "kind": kind}


CASES: tuple[Case, ...] = (
    Case(
        key="russell",
        unit="m/s",
        # √(9.81·1.6) = 3.962 m/s; the page's wave runs at 4.003.
        expected=lambda: math.sqrt(_G * (_DEEP + _TALL)),
        measured=lambda: engine.figures(_PAGE).speed_m_s,
        # Two rules that agree for low waves: they part by an eighth of (H/h)², here 1.0 %.
        tolerance=1.2e-2,
        sources=(_RUSSELL,),
        setting=_setting("alone"),
    ),
    Case(
        key="length",
        unit="m",
        # Half the height where cosh = √2, 0.8814 widths of 2.4 m from the crest: 4.231 m from side to side.
        expected=lambda: 2 * math.log(1 + math.sqrt(2)) * _width(_TALL),
        measured=lambda: engine.figures(_PAGE).length_m,
        tolerance=1e-9,
        sources=(_SHAPE,),
        setting=_setting("alone"),
    ),
    Case(
        key="balance",
        unit="m/s",
        # 3.431·(1 + 0.25 − 0.0833) = 4.003 m/s.
        expected=_at_the_crest,
        measured=lambda: engine.figures(_PAGE).speed_m_s,
        tolerance=1e-9,
        sources=(_EQUATION, _SHAPE),
        derived=True,
        setting=_setting("alone"),
    ),
    Case(
        key="meeting",
        unit="m",
        # 0.28 m, the difference of 0.40 and 0.12.
        expected=_midway,
        measured=lambda: engine.pair(_PAGE, 0.0, 0.0),
        tolerance=1e-9,
        sources=(_TWO, _NOT_THE_SUM),
        derived=True,
        setting=_setting("two"),
    ),
    Case(
        key="jump",
        unit="m",
        # 2.4 m · ln((2.4 + 4.382)/(4.382 − 2.4)) = 2.953 m.
        expected=lambda: (
            _width(_TALL) * math.log((1 / _width(_TALL) + 1 / _width(_LOW)) / (1 / _width(_TALL) - 1 / _width(_LOW)))
        ),
        measured=lambda: engine.figures(_PAGE).jump_m,
        tolerance=1e-9,
        sources=(_SHIFT,),
        derived=True,
        setting=_setting("two"),
    ),
    Case(
        key="breaking",
        unit="s",
        # 2.4 m over 1.716 m/s · 0.7698 = 1.817 s.
        expected=_breaking,
        measured=lambda: engine.figures(engine.Setup(kind="steep")).run_s,
        # The steepest place is found on a grid of a ten-thousandth of the width.
        tolerance=1e-7,
        sources=(_BREAKING, _EQUATION, _SHAPE),
        derived=True,
        setting=_setting("steep"),
    ),
)
