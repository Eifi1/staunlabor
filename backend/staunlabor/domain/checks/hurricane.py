"""The storm with an eye, checked: the ring's speed by the angular momentum kept;
the nearest point without friction, by energy and angular momentum together
(derived); what friction leaves of the angular momentum, by its budget stepped
anew (derived); the fall straight into the middle on the equator by Bernoulli's
equation; the free middle against the eyes one sees; and Emanuel's bound against
the value Wikipedia calls characteristic.

Read on 2026-12-25: Emanuel 1991 as MIT's PDF, Smith and Vogl 2008 as the
University of Munich's PDF, Chen and Chavas 2022 on arXiv, Vigh 2006 as the AMS's
PDF, and Wikipedia's "Eye (cyclone)", "Tropical cyclone", "Maximum potential
intensity" and "Bernoulli's principle". NOAA's own pages on the eye refused the
reader (403) and are not quoted.

The time loop runs in the browser (``simulate/hurricane.ts``), held to this
engine by ``simulate/cases``. The expected values are the sources' formulas worked
by hand, never the engine's code; the low's shape, the drag and the density are the
page's settings and written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hurricane_eye as engine

_MOMENTUM = Source(
    cite="K. A. Emanuel, “The Theory of Hurricanes”, Annu. Rev. Fluid Mech. 23, 179 (1991), p. 184, equation (12)",
    url="https://texmex.mit.edu/pub/emanuel/PAPERS/Ann_rev_1991.pdf",
    quote="It may be estimated from conservation of absolute angular momentum (M) about the storm center: "
    "M = rV + ½ f r², (12) where V is the azimuthal velocity, and f is twice the local vertical component of the "
    "Earth's angular velocity.",
)
_RINGS = Source(
    cite="R. K. Smith, S. Vogl, “A simple model of the hurricane boundary layer revisited”, Q. J. R. Meteorol. Soc. "
    "134, 337 (2008), doi:10.1002/qj.216",
    url="https://www.meteo.physik.uni-muenchen.de/~roger/Publications/QJ_2008_Smith&Vogl.pdf",
    quote="In the absence of frictional stresses, converging rings of air would conserve their absolute angular "
    "momentum, rv + ½ f r², and spin faster (here v is the tangential component of wind speed). In the boundary "
    "layer, they still spin faster, but the rate at which vb increases is reduced by the frictional torque.",
)
_DRAG = Source(
    cite="R. K. Smith, S. Vogl, “A simple model of the hurricane boundary layer revisited”, Q. J. R. Meteorol. Soc. "
    "134, 337 (2008), §§2-3",
    url="https://www.meteo.physik.uni-muenchen.de/~roger/Publications/QJ_2008_Smith&Vogl.pdf",
    quote="we take CD0 = 0.7 × 10−3 and CD1 = 6.5 × 10−5 for wind speeds less than 20 m s−1 and CD = 2.0 × 10−3, a "
    "constant, for larger wind speeds. … The boundary-layer depth is 550 m",
)
_BUDGET = Source(
    cite="J. Chen, D. R. Chavas, “A Model for the Tropical Cyclone Wind Field Response to Idealized Landfall”, "
    "arXiv:2207.07154 (2022), equation (4)",
    url="https://arxiv.org/abs/2207.07154",
    quote="in this steady-state slab boundary layer with a depth of h, the angular momentum M budget is given by "
    "hu ∂M/∂r = −Cd|V|(rV), (4) where V is the near surface wind velocity and V is the azimuthal component.",
)
_BERNOULLI = Source(
    cite="Wikipedia, “Bernoulli's principle”, §Incompressible flow equation",
    url="https://en.wikipedia.org/wiki/Bernoulli%27s_principle",
    quote="v²/2 + gz + p/ρ = constant",
)
_EYE = Source(
    cite="Wikipedia, “Eye (cyclone)”",
    url="https://en.wikipedia.org/wiki/Eye_(cyclone)",
    quote="The eye of a storm is a roughly circular area, typically 30–65 kilometers (19–40 mi; 16–35 nmi) in diameter.",
)
_BOUND = Source(
    cite="Wikipedia, “Maximum potential intensity”",
    url="https://en.wikipedia.org/wiki/Maximum_potential_intensity",
    quote="On Earth, a characteristic temperature for Ts is 300 K and for To is 200 K, corresponding to a Carnot "
    "efficiency of ε = 1/3. The ratio of the surface exchange coefficients, Ck/Cd, is typically taken to be 1. … A "
    "characteristic value of the maximum potential intensity, vp, is 80 metres per second",
)

#: The page's low, its air and its start, written out again: Pa, m, kg/m³, m; ``f`` at 15°; ``C_D/δ``, 1/m.
_LOW, _WIDTH, _RHO, _START = 6000.0, 1.0e5, 1.15, 5.0e5
_F = 2 * 7.292e-5 * math.sin(math.radians(15))
_RUB = 2.0e-3 / 550


def _fall(r: float) -> float:
    """How much lower the pressure is at ``r`` than where the ring starts, Pa."""
    return _LOW / (1 + r / _WIDTH) - _LOW / (1 + _START / _WIDTH)


def _nearest_km() -> float:
    """Where ``½·((f/2)(R²/r − r))²`` is ``(p(R) − p(r))/ρ``, by halving (derived)."""
    low, high = 1.0e3, _START
    for _ in range(80):
        mid = (low + high) / 2
        if (_F / 2 * (_START**2 / mid - mid)) ** 2 / 2 > _fall(mid) / _RHO:
            low = mid
        else:
            high = mid
    return low / 1000


def _kept_pct() -> float:
    """The angular momentum left, %, by its own budget (derived): ``M`` itself is
    stepped, ``dM/dt = −K·V·r·v``, with the speed inwards beside it, 5 s a step by Heun."""

    def rates(r: float, u: float, m: float) -> tuple[float, float, float]:
        v = m / r - _F * r / 2
        rub = _RUB * math.hypot(u, v)
        push = _LOW * _WIDTH / (_RHO * (_WIDTH + r) ** 2)
        return u, v * v / r + _F * v - push - rub * u, -rub * r * v

    r, u, m = _START, 0.0, _F * _START**2 / 2
    first = m
    while u <= 0:
        a = rates(r, u, m)
        b = rates(r + 5 * a[0], u + 5 * a[1], m + 5 * a[2])
        r, u, m = (r + 2.5 * (a[0] + b[0]), u + 2.5 * (a[1] + b[1]), m + 2.5 * (a[2] + b[2]))
    return 100 * m / first


def _found(storm: engine.Storm) -> engine.HurricaneFigures:
    return engine.figures(storm, engine.way(storm))


def _shown(value: float | None) -> float:
    assert value is not None  # The cases below all stop short of the middle.
    return value


def _by_momentum_ms() -> float:
    """``v = M/r − f·r/2`` with ``M = f·R²/2``, where the page's ring stops."""
    r = _shown(_found(_SMOOTH).closest_km) * 1000
    return _F * _START**2 / 2 / r - _F * r / 2


def _setting(storm: engine.Storm) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "latitude_deg": storm.latitude_deg,
        "low_hpa": storm.low_hpa,
        "drag": storm.drag,
        "start_km": storm.start_km,
        "sea_c": storm.sea_c,
    }


_PAGE = engine.Storm()
_SMOOTH = engine.Storm(drag=0.0)
_EQUATOR = engine.Storm(latitude_deg=0.0, drag=0.0)
_TYPICAL_SEA = engine.Storm(sea_c=26.85)


CASES: tuple[Case, ...] = (
    Case(
        key="spin",
        unit="m/s",
        # 9.44 m/s·500 km = 4.72·10⁶ m²/s; at 69.7 km 67.7 m/s, less the earth's own 1.3.
        expected=_by_momentum_ms,
        measured=lambda: _found(_SMOOTH).round_ms,
        # Runge–Kutta over 1145 steps.
        tolerance=1e-6,
        sources=(_MOMENTUM, _RINGS),
        setting=_setting(_SMOOTH),
    ),
    Case(
        key="nearest",
        unit="km",
        expected=_nearest_km,
        measured=lambda: _shown(_found(_SMOOTH).closest_km),
        # The steps' end against a root: 1·10⁻⁸ apart.
        tolerance=1e-6,
        sources=(_MOMENTUM, _BERNOULLI),
        derived=True,
        setting=_setting(_SMOOTH),
    ),
    Case(
        key="friction",
        unit="%",
        expected=_kept_pct,
        measured=lambda: _shown(_found(_PAGE).kept_pct),
        # Heun's 5 s a step, and it stops up to one step after the turn.
        tolerance=1e-3,
        sources=(_BUDGET, _DRAG),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="equator",
        unit="m/s",
        # 5 km from the middle the pressure is 47.14 hPa lower than at 500 km: √(2·4714/1.15).
        expected=lambda: math.sqrt(2 * _fall(5000.0) / _RHO),
        measured=lambda: _found(_EQUATOR).top_ms,
        tolerance=1e-6,
        sources=(_BERNOULLI,),
        setting=_setting(_EQUATOR),
    ),
    Case(
        key="eye",
        unit="km",
        # The middle of 30 to 65 km; the page's free middle is 54.0 km across.
        expected=lambda: (30 + 65) / 2,
        measured=lambda: _shown(_found(_PAGE).eye_km),
        # From the middle to the range's ends.
        tolerance=17.5 / 47.5,
        sources=(_EYE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="bound",
        unit="m/s",
        # 300 K, that is 26.85 °C, and 200 K; the page 84.8 m/s with air at 75 %.
        expected=lambda: 80.0,
        measured=lambda: _found(_TYPICAL_SEA).bound_ms,
        # "Characteristic", one digit; the humidity is the page's setting.
        tolerance=0.1,
        sources=(_BOUND,),
        setting=_setting(_TYPICAL_SEA),
    ),
)
