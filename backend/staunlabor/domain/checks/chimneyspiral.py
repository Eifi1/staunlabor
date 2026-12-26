"""The chimney with the spiral, checked: the wind that meets the chimney's own beat and its Scruton number, against EN 1991-1-4;
what a spiral over the top 30 % leaves of the push, against EN 1993-3-2; what the top half pushes, against the wind standard's
correlation factor (derived); the sway at the critical wind, against the wind standard's estimate; and the time loop, begun
with the chimney at rest, against the oscillator's equations solved for one common beat (derived).

The sway is no close match and not told as one: the standard's Expression (E.7) is a cautious design value, 60 mm, the
wake oscillator, fitted to swings in the laboratory, gives 44 mm. A measured sway of a chimney like the page's was not found.
Scruton and Walshe's own measurement (US patent 3,076,533: 0.75 diameters without strakes, 0.05 with them) is of a model stack
far lighter damped than the page's sliders go, and stands in the page's text, not here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vortex_lock_in as engine

_URL_WIND = "https://structuraldynamics.ulb.be/DOS/en.1991.1.4.2005.pdf"
_CITE_WIND = "EN 1991-1-4:2005+A1:2010, Eurocode 1, Wind actions"
_OWN = Source(
    cite=f"{_CITE_WIND}, F.2 (3), Expression (F.3)",
    url=_URL_WIND,
    quote="The fundamental flexural frequency n1, of chimneys can be estimated by Expression (F.3): n1 = ε1·b/heff²·√(Ws/Wt) "
    "[Hz] … ε1 is equal to 1000 for steel chimneys, and 700 for concrete and masonry chimneys.",
)
_CRITICAL = Source(
    cite=f"{_CITE_WIND}, E.1.3.1 (1), Expression (E.2)",
    url=_URL_WIND,
    quote="The critical wind velocity for bending vibration mode i is defined as the wind velocity at which the frequency of "
    "vortex shedding equals the natural frequency (mode i) of the structure or the structural element and is given in "
    "Expression (E.2)",
)
_SCRUTON = Source(
    cite=f"{_CITE_WIND}, E.1.3.3 (1), Expression (E.4)",
    url=_URL_WIND,
    quote="The susceptibility of vibrations depends on the structural damping and the ratio of structural mass to fluid mass. "
    "This is expressed by the Scruton number Sc, which is given in Expression (E.4)",
)
_LARGEST = Source(
    cite=f"{_CITE_WIND}, E.1.5.2.1, Expression (E.7)",
    url=_URL_WIND,
    quote="The largest displacement yF,max can be calculated using Expression (E.7). yF,max/b = 1/St² · 1/Sc · K · KW · clat",
)
_CORRELATION = Source(
    cite=f"{_CITE_WIND}, Table E.5, first row (a chimney, mode shape ζ = 2,0)",
    url=_URL_WIND,
    quote="KW = 3·(Lj/b)/λ·[1 − (Lj/b)/λ + 1/3·((Lj/b)/λ)²]",
)
_STRAKES = Source(
    cite="EN 1993-3-2:2006, Eurocode 3, Chimneys, Annex B.2 (2), Expression (B.1)",
    url="https://www.phd.eng.br/wp-content/uploads/2015/12/en.1993.3.2.2006.pdf",
    quote="If helical strakes are arranged at the top of the chimney, the basic value of the lift coefficient, clat, over the "
    "total chimney height may be multiplied by a factor α obtained from: α = (1 − ls/h)³",
)
_OSCILLATOR = Source(
    cite="M. L. Facchinetti, E. de Langre, F. Biolley, “Vortex-induced travelling waves along a cable”, European Journal of "
    "Mechanics B/Fluids 23 (2004) 199–208, doi:10.1016/j.euromechflu.2003.04.004",
    url="https://yakari.polytechnique.fr/Django-pub/documents/matteo2004rp-1pp.pdf",
    quote="For cylinders, we assume St = 0.2 in the sub-critical range, 300 < Re < 1.5 × 10⁵, and CLo = 0.3 over a large range "
    "of Re … we assume here a constant drag coefficient CD = 2.0, from which we deduce γ = 0.8. … The value of A/ε = 40 is "
    "proposed from a least squares interpolation",
)
_BOTH = Source(
    cite="P. Han, Q. Huang, G. Pan, D. Qin, W. Wang, R. T. Gonçalves, J. Zhao, “Optimal energy harvesting efficiency from "
    "vortex-induced vibration of a circular cylinder under flow”, arXiv:2302.09975 (2023), after its equation (5)",
    url="https://arxiv.org/abs/2302.09975",
    quote="In this equation, ε = 0.3 and A = 12 are constant coefficients derived from experimental data of forced vibrations, "
    "see Facchinetti et al. (2004)",
)

#: The page's chimney: 0.5 m across, 5 mm of steel, 80 kg a metre, 18 m high; the insulated stack's decrement.
_B, _M, _H, _DECREMENT = 0.5, 80.0, 18.0, 0.02
_STEEL = math.pi * _B * 0.005 * 7850
_HERTZ = 1000 * _B / _H**2 * math.sqrt(_STEEL / _M)
_WIND = _B * _HERTZ / 0.2


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"wind_m_s": 3.4, "spiral_pct": 0.0, "decrement": _DECREMENT, "height_m": _H, **values}


def _shown(**values: float) -> engine.ChimneyFigures:
    return engine.figures(engine.Setup(**values))


def _norm_mm() -> float:
    """(E.7) for a circular chimney: St = 0.18 (Table E.1), K = 0.13, c_lat = 0.7 at a Reynolds number of a hundred thousand
    (Figure E.2), and the correlation length of Table E.4, which grows with the swing itself."""
    scruton = 2 * _DECREMENT * _M / (1.25 * _B**2)
    swing = 0.0
    for _ in range(100):
        length = min(12.0, max(6.0, 4.8 + 12 * swing)) / (_H / _B)
        swing = 1 / 0.18**2 / scruton * 0.13 * min(0.6, 3 * length * (1 - length + length**2 / 3)) * 0.7
    return 1000 * _B * swing


def _common_beat_mm() -> float:
    """At the critical wind all three beats are one: ``q₀ = 2·√(1 + A·β·M/(ε·λ))``, ``y₀ = M·q₀/λ``, the bend's 5/3 in ``M``
    and its ``β = 3/5``."""
    ratio = _M / (1.25 * _B**2)
    number = 5 / 3 * 0.3 / (16 * math.pi**2 * 0.2**2 * ratio)
    drag = _DECREMENT / math.pi + 2.0 / (4 * math.pi * 0.2) / ratio
    return 1000 * _B * number / drag * 2 * math.sqrt(1 + 12 * 0.6 * number / (0.3 * drag))


def _from_rest_mm() -> float:
    setup = engine.Setup(wind_m_s=_WIND)
    return engine.reach_mm(setup, engine.advance(setup, engine.CALM, 300.0))


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="m/s",
        # 1000·0.5/18²·√(61.65/80) = 1.355 Hz; 0.5·1.355/0.2 = 3.387 m/s.
        expected=lambda: _WIND,
        measured=lambda: _shown().critical_m_s,
        tolerance=1e-9,
        sources=(_CRITICAL, _OWN, _OSCILLATOR),
        setting=_setting(wind_m_s=_WIND),
    ),
    Case(
        key="scruton",
        unit="",
        # 2·0.02·80/(1.25·0.5²) = 10.24.
        expected=lambda: 2 * _DECREMENT * _M / (1.25 * _B**2),
        measured=lambda: _shown().scruton,
        tolerance=1e-9,
        sources=(_SCRUTON,),
        setting=_setting(),
    ),
    Case(
        key="spiral",
        unit="",
        # (1 − 0.3)³ = 0.343.
        expected=lambda: (1 - 0.3) ** 3,
        measured=lambda: _shown(spiral_pct=30.0).push,
        tolerance=1e-9,
        sources=(_STRAKES,),
        setting=_setting(spiral_pct=30.0),
    ),
    Case(
        key="upper_half",
        unit="",
        # 3·½·(1 − ½ + 1/12) = 0.875.
        expected=lambda: 3 * 0.5 * (1 - 0.5 + 0.5**2 / 3),
        measured=lambda: 1 - _shown(spiral_pct=50.0).push,
        tolerance=1e-9,
        sources=(_CORRELATION, _STRAKES),
        derived=True,
        setting=_setting(spiral_pct=50.0),
    ),
    Case(
        key="standard",
        unit="mm",
        expected=_norm_mm,
        measured=lambda: _shown(wind_m_s=_WIND).sway_mm,
        # A cautious design value beside a model of laboratory swings: a quarter below it.
        tolerance=0.3,
        sources=(_LARGEST, _CORRELATION),
        setting=_setting(wind_m_s=_WIND),
    ),
    Case(
        key="from_rest",
        unit="mm",
        expected=_common_beat_mm,
        measured=_from_rest_mm,
        # The formula keeps the wake's main beat only; the time loop has its overtones too.
        tolerance=0.01,
        sources=(_OSCILLATOR, _BOTH),
        derived=True,
        setting=_setting(wind_m_s=_WIND),
    ),
)
