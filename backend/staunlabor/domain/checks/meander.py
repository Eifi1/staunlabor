"""Why a river winds, checked: how far downstream a bend is felt, against the
formula in the source of ``meanderpy``; the bends that grow fastest, against
Leopold and Langbein's average of eleven channel widths; the sinuosity of a
sine, against Wikipedia's 1.216; and how fast slight, even bends grow, fade and
move down the valley, against the model's rule worked out for a sine wave
(derived: no source read gives it).

Read were: the abstract of Howard and Knutson (1984) in Crossref's record of
it, the source and the description of ``meanderpy``, the abstract of Sylvester
and others (2019) in OpenAlex's record, and English Wikipedia's "Meander",
"Oxbow lake" and "Sinuosity". Howard and Knutson's paper itself is behind a
paywall and was not read; Leopold and Wolman's (USGS 282-B) was refused.

The two bends that grow and fade are the engine's time loop at the page's step;
the other cases are its figures.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import river_meander as engine

_URL_CODE = "https://github.com/zsylvester/meanderpy/blob/master/meanderpy/meanderpy.py"
_URL_README = "https://github.com/zsylvester/meanderpy"
_URL_MEANDER = "https://en.wikipedia.org/wiki/Meander"

_ALPHA = Source(
    cite="Z. Sylvester, meanderpy, meanderpy.py, migrate_one_step",
    url=_URL_CODE,
    quote="alpha = k*2*Cf/D # exponent for convolution function G … k : float Constant for calculating the exponent "
    "alpha (= 1.0). … Cf : float Dimensionless Chezy friction factor. … D : float Channel depth.",
)
_RULE = Source(
    cite="Z. Sylvester, meanderpy, meanderpy.py, migrate_one_step and compute_migration_rate",
    url=_URL_CODE,
    quote="curv = W*curv # dimensionless curvature … R0 = kl*curv # simple linear relationship between curvature and "
    "nominal migration rate … G = np.exp(-alpha * si2) # convolution vector … R1[i] = omega * R0[i] + gamma * "
    "np.sum(R0[i::-1] * G) / np.sum(G) # main equation … omega : float Constant in Howard & Knutson equation "
    "(= -1.0). … gamma : float Constant in Howard & Knutson equation (= 2.5).",
)
_EXAMPLE = Source(
    cite="Z. Sylvester, meanderpy, README, Usage",
    url=_URL_README,
    quote="W = 200.0 # channel width (m) … D = 6.0 # channel depth (m) … Cfs = 0.011 * np.ones((nit,)) # "
    "dimensionless Chezy friction factor … kl = 60.0/(365*24*60*60.0) # migration rate constant (m/s)",
)
_HOWARD = Source(
    cite="A. D. Howard, T. R. Knutson, “Sufficient conditions for river meandering: A simulation approach”, Water "
    "Resources Research 20 (1984), 1659-1667, abstract",
    url="https://doi.org/10.1029/WR020i011p01659",
    quote="However, it is also necessary to assume that local migration rates are a weighted average of local and "
    "upstream nominal rates, with the weighting decreasing upstream.",
)
_WIDTHS = Source(
    cite="Wikipedia, “Meander”, §Geometry, after L. B. Leopold, W. B. Langbein, “River "
    "meanders”, Scientific American 214 (1966), 60-73",
    url=_URL_MEANDER,
    quote="In general the meander length is 10–14 times, with an average 11 times, the fullbank channel width",
)
_SINE = Source(
    cite="Wikipedia, “Sinuosity”, §Notable values",
    url="https://en.wikipedia.org/wiki/Sinuosity",
    quote="a sine function (over a whole number n of half-periods), which can be calculated by computing the sine "
    "curve's arclength on those periods, is S = 1/(nπ) ∫₀^nπ √(1 + (cos x)²) dx ≈ 1.216...",
)
_SINUOSITY = Source(
    cite="Wikipedia, “Meander”, the introduction",
    url=_URL_MEANDER,
    quote="The sinuosity of a watercourse is the ratio of the length of the channel to the straight line down-valley "
    "distance. Streams or rivers with a single channel and sinuosities of 1.5 or more are defined as meandering "
    "streams or rivers.",
)

#: meanderpy's example river, written out again by hand.
_WIDTH, _DEPTH, _FRICTION, _RATE = 200.0, 6.0, 0.011, 60.0
_HERE, _UPSTREAM = -1.0, 2.5
_MEMORY = _DEPTH / (2 * _FRICTION)
_VALLEY = 12_000.0


def _upstream_means(wave_m: float) -> tuple[float, float]:
    """The mean upstream of ``cos(qξ)`` and ``sin(qξ)`` with the weight ``e^(-ξ/ℓ)``, by
    Simpson's rule over forty memories: what is left of a sine wave's bend, in step and a quarter behind."""
    n = 20_000
    h = 40 * _MEMORY / n
    q = 2 * math.pi / wave_m
    cosine = sine = 0.0
    for k in range(n + 1):
        weight = (1 if k in (0, n) else 4 if k % 2 else 2) * h / 3 * math.exp(-k * h / _MEMORY) / _MEMORY
        cosine += weight * math.cos(q * k * h)
        sine += weight * math.sin(q * k * h)
    return cosine, sine


def _belt(bends: int, size_m: float, years: float) -> float:
    """Twice the height of slight even bends after ``years``: ``2a·e^(σt)``, ``σ = k·W·q²·(Ω + Γ·⟨cos⟩)``."""
    q = 2 * math.pi * bends / _VALLEY
    grows = _RATE * _WIDTH * q * q * (_HERE + _UPSTREAM * _upstream_means(_VALLEY / bends)[0])
    return 2 * size_m * math.exp(grows * years)


def _drift(wave_m: float) -> float:
    """``c = k·W·q·Γ·⟨sin⟩``: the bends felt a quarter wave behind push the wave downstream."""
    return _RATE * _WIDTH * 2 * math.pi / wave_m * _UPSTREAM * _upstream_means(wave_m)[1]


def _sine_sinuosity() -> float:
    """The source's integral over half a period, by Simpson's rule."""
    n = 1000
    weights = (1 if k in (0, n) else 4 if k % 2 else 2 for k in range(n + 1))
    return sum(w * math.sqrt(1 + math.cos(math.pi * k / n) ** 2) for k, w in enumerate(weights)) / (3 * n)


#: A sine as high as its wavelength over 2π is the source's ``sin x``, here with five bends.
_SINE_M = _VALLEY / 5 / (2 * math.pi)
_PAGE = engine.Setup()


def _figures(setup: engine.Setup, years: float = 0.0) -> engine.Figures:
    """The page's figures after ``years`` of its time loop."""
    river = engine.run(setup, engine.start(setup), round(years / engine.STEP_YR))
    return engine.figures(setup, river)


def _setting(start: str = "one", size_m: float = 100.0, bends: int = 5, years: float = 0.0) -> dict:
    """What the page's "Set it up" sets."""
    return {
        "start": start,
        "size_m": size_m,
        "bends": float(bends),
        "width_m": _WIDTH,
        "depth_m": _DEPTH,
        "years": years,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="memory",
        unit="m",
        # 6 m over twice 0.011: 273 m.
        expected=lambda: 1 / (1.0 * 2 * 0.011 / 6.0),
        measured=lambda: _figures(_PAGE).memory_m,
        tolerance=1e-9,
        sources=(_ALPHA, _EXAMPLE, _HOWARD),
        setting=_setting(),
    ),
    Case(
        key="widths",
        unit="",
        # Leopold and Langbein's average, eleven widths.
        expected=lambda: 11.0,
        measured=lambda: _figures(_PAGE).fastest_widths,
        # 11.24: it stands on the example river's friction and depth, so 5 % is no measure of the model's worth.
        tolerance=0.05,
        sources=(_WIDTHS, _EXAMPLE),
        setting=_setting(),
    ),
    Case(
        key="sine",
        unit="",
        expected=_sine_sinuosity,
        measured=lambda: _figures(engine.Setup("even", _SINE_M, 5)).sinuosity,
        # The river's line is drawn through points 50 m apart: a little shorter than the curve.
        tolerance=1e-3,
        sources=(_SINE, _SINUOSITY),
        setting=_setting("even", _SINE_M, 5),
    ),
    Case(
        key="grows",
        unit="m",
        # σ = 0.0539 a year, 5.5 % from one year to the next: 10 m become 29 in twenty years.
        expected=lambda: _belt(5, 5.0, 20.0),
        measured=lambda: _figures(engine.Setup("even", 5.0, 5), 20.0).belt_m,
        # The rule holds for ever slighter bends and ever closer points; these are 5 m high, the points 50 m apart.
        tolerance=0.01,
        sources=(_RULE, _EXAMPLE),
        derived=True,
        setting=_setting("even", 5.0, 5, 20.0),
    ),
    Case(
        key="fades",
        unit="m",
        # σ = -0.173 a year, 15.9 % less from one year to the next: 40 m become 7 in ten years.
        expected=lambda: _belt(12, 20.0, 10.0),
        measured=lambda: _figures(engine.Setup("even", 20.0, 12), 10.0).belt_m,
        # Closer bends have fewer points each: twenty.
        tolerance=0.03,
        sources=(_RULE, _EXAMPLE),
        derived=True,
        setting=_setting("even", 20.0, 12, 10.0),
    ),
    Case(
        key="drift",
        unit="m/a",
        # The fastest growing bends, 2248 m: 40 m a year downstream.
        expected=lambda: _drift(2 * math.pi * _MEMORY / math.sqrt(math.sqrt(_UPSTREAM) - 1)),
        measured=lambda: _figures(_PAGE).drift_m_yr,
        tolerance=1e-6,
        sources=(_RULE, _EXAMPLE),
        derived=True,
        setting=_setting(),
    ),
)
