"""The wind that goes round, checked: the time of one swing, the wind along
straight isobars and round a low, and the angle the drag turns it by, against
worked examples of R. Stull's *Practical Meteorology*; and, with one step of
reckoning, how near the middle a parcel without drag can come, and how fast air
on the equator falls in.

The task's references were written from memory. The American Meteorological
Society's glossary and the U.S. Weather Service's pages answered with a block
and were not got round; Stull's textbook, free at his university, has the same
balances with numbers. Wikipedia's "Balanced flow" compares them too, but gives
0.000115 1/s for 45 degrees of latitude, where 2Ω·sin φ is 0.000103 (0.000115
belongs to 52 degrees), so its table is not used.

Stull's examples give the slope of the pressure; a check sets the low's depth so
that the slope is his where the parcel starts, 500 km out, and the latitude so
that ``f`` is his. The page draws the browser port (``simulate/lows.ts``), held
to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geostrophic_wind as engine

_URL_STULL = "https://www.eoas.ubc.ca/books/Practical_Meteorology/prmet102/Ch10-forces_winds-v102b.pdf"
_STULL = "R. Stull, Practical Meteorology (University of British Columbia, 2017, v1.02b), ch. 10"

_SWING = Source(
    cite=f"{_STULL}, INFO “Approach to Geostrophy”, p. 304",
    url=_URL_STULL,
    quote="Surprisingly, the winds never reach geostrophic equilibrium, but instead rotate around the geostrophic wind. "
    "This is called an inertial oscillation, with period of 2·π/fc. For our case, the period is 17.45 h.",
)
_CIRCLE = Source(
    cite="Wikipedia, “Coriolis force”, §Inertial circles",
    url="https://en.wikipedia.org/wiki/Coriolis_force",
    quote="The time taken for the mass to complete a full circle is therefore 2π/f. The Coriolis parameter typically has "
    "a mid-latitude value of about 10⁻⁴ s⁻¹",
)
_PARAMETER = Source(
    cite=f"{_STULL}, §10.5.1, p. 302",
    url=_URL_STULL,
    quote="where fc = (1.4584x10⁻⁴ s⁻¹)·sin(latitude) is the Coriolis parameter, ρ is air density, and ∆P/∆x and ∆P/∆y "
    "are the horizontal pressure gradients.",
)
_STRAIGHT = Source(
    cite=f"{_STULL}, §10.5.1, sample application, p. 302",
    url=_URL_STULL,
    quote="Find geostrophic wind components at a location where ρ = 1.2 kg m⁻³ and fc = 1.1x10⁻⁴ s⁻¹. Pressure decreases "
    "by 2 kPa for each 800 km of distance north. … Ug = … = 18.9 m s⁻¹",
)
_ROUND = Source(
    cite=f"{_STULL}, §10.5.2, eq. (10.34a) and sample application, pp. 306–307",
    url=_URL_STULL,
    quote="One solution is for the gradient wind Mtan around a cyclone (i.e., a low): Mtan = 0.5·fc·R·[−1 + √(1 + "
    "4·G/(fc·R))] … If G = 10 m s⁻¹, find the gradient wind speed & Roc, given fc = 10⁻⁴ s⁻¹ and a radius of curvature "
    "of 500 km? … = 8.54 m s⁻¹",
)
_DRAG = Source(
    cite=f"{_STULL}, §10.5.3, eq. (10.42) and sample application, p. 308",
    url=_URL_STULL,
    quote="For statically unstable conditions, find winds in the ABL given Vg = 0, Ug = 5 m s⁻¹, wB = 50 m s⁻¹, zi = 1.5 "
    "km, bD = 1.83x10⁻³, and fc = 10⁻⁴ s⁻¹. What is the cross-isobar wind angle? … α = tan⁻¹(VABL/UABL) = tan⁻¹(2.2/3.6) "
    "= 31.4°",
)
_LAND = Source(
    cite="S. Seman, METEO 3: Introductory Meteorology (Penn State), “Getting a Handle on the Wind”",
    url="https://courses.ems.psu.edu/meteo3/meteo3/node/2226",
    quote="Over land, the wind crosses the isobars at approximately 30 degrees, on average. Over the ocean and Great "
    "Lakes, the crossing angle … is generally less than 30 degrees, owing to less friction over usually smoother water",
)
_EULER = Source(
    cite="R. K. Smith, Dynamical Meteorology lectures (University of Munich, 2007), ch. 5, “Vortex flows”",
    url="https://www.meteo.physik.uni-muenchen.de/~roger/Lectures/Dm_Lectures/DM_L06_2007.pdf",
    quote="The radial and tangential components of Euler's equation may be written ∂u/∂t + u ∂u/∂r + (v/r) ∂u/∂θ + "
    "w ∂u/∂z − v²/r − fv = −(1/ρ) ∂p/∂r, ∂v/∂t + u ∂v/∂r + (v/r) ∂v/∂θ + w ∂v/∂z + uv/r + fu = −(1/ρr) ∂p/∂θ",
)
_STILL = Source(
    cite="Wikipedia, “Coriolis force”, §Flow around a low-pressure area",
    url="https://en.wikipedia.org/wiki/Coriolis_force",
    quote="On a non-rotating planet, fluid would flow along the straightest possible line, quickly eliminating pressure "
    "gradients.",
)

_WIDTH_M = 500e3
_RHO = 1.2


def _latitude(f: float) -> float:
    """Where on the earth ``f`` is this: Stull's 1.4584·10⁻⁴·sin φ, turned round."""
    return math.degrees(math.asin(f / 1.4584e-4))


def _depth_hpa(slope_pa_m: float) -> float:
    """How deep a low is whose pressure rises this fast 500 km from its middle,
    where ``Δp·r/a²·exp(−r²/2a²)`` is ``Δp/a·exp(−½)``."""
    return slope_pa_m * _WIDTH_M / math.exp(-0.5) / 100


def _weather(low_hpa: float, latitude_deg: float, drag_per_h: float, start_km: float) -> engine.Weather:
    return engine.Weather(low_hpa=low_hpa, latitude_deg=latitude_deg, drag_per_h=drag_per_h, start_km=start_km)


def _setting(weather: engine.Weather) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "low_hpa": weather.low_hpa,
        "latitude_deg": weather.latitude_deg,
        "drag_per_h": weather.drag_per_h,
        "start_km": weather.start_km,
    }


_FREE = _weather(20.0, _latitude(1e-4), 0.0, 600.0)
# 2 kPa in 800 km, 2.5 hPa in 100 km.
_STEEP = _weather(_depth_hpa(2000 / 800e3), _latitude(1.1e-4), 0.0, 500.0)
# The slope that makes 10 m/s along straight isobars, ρ·f·G.
_BEND = _weather(_depth_hpa(_RHO * 1e-4 * 10), _latitude(1e-4), 0.0, 500.0)
# b_D·w_B/z_i = 1.83·10⁻³ · 50/1500 = 6.1·10⁻⁵ 1/s, in an hour 0.2196.
_THERMALS = _weather(20.0, _latitude(1e-4), 1.83e-3 * 50 / 1500 * 3600, 600.0)
_ALOFT = _weather(20.0, 47.5, 0.0, 600.0)
_EQUATOR = _weather(20.0, 0.0, 0.0, 600.0)


def _work(near: float, far: float) -> float:
    """The square of the speed that the page's low, 20 hPa deep, gives from ``far`` to ``near``, m²/s²."""
    return 2 * 2000 / _RHO * (math.exp(-(near**2) / (2 * _WIDTH_M**2)) - math.exp(-(far**2) / (2 * _WIDTH_M**2)))


def _nearest_km() -> float:
    """Where the speed round the middle that the turning asks for, ``f·(R² − r²)/2r``,
    is all that the pressure can give, by halving."""
    f, far = 1.4584e-4 * math.sin(math.radians(47.5)), 600e3
    low, high = 1e3, far - 1.0
    for _ in range(100):
        r = (low + high) / 2
        if (f * (far**2 - r**2) / (2 * r)) ** 2 > _work(r, far):
            low = r
        else:
            high = r
    return low / 1000


def _arrival_ms() -> float:
    way = engine.path(_EQUATOR)
    assert way.arrived_s is not None
    return math.hypot(*engine.state_at(way, way.arrived_s)[2:])


CASES: tuple[Case, ...] = (
    Case(
        key="swing",
        unit="h",
        expected=lambda: 2 * math.pi / 1e-4 / 3600,
        measured=lambda: engine.figures(_FREE).swing_h or 0.0,
        # The same two factors by another hand.
        tolerance=1e-9,
        sources=(_SWING, _CIRCLE, _PARAMETER),
        setting=_setting(_FREE),
    ),
    Case(
        key="straight",
        unit="m/s",
        # 2000 Pa / 800 km / (1.2 · 1.1·10⁻⁴) = 18.94 m/s.
        expected=lambda: 2000 / 800e3 / (1.2 * 1.1e-4),
        measured=lambda: engine.figures(_STEEP).geostrophic_ms or 0.0,
        tolerance=1e-9,
        sources=(_STRAIGHT, _PARAMETER),
        setting=_setting(_STEEP),
    ),
    Case(
        key="round",
        unit="m/s",
        # 0.5 · 10⁻⁴ · 500,000 · (−1 + √(1 + 4·10/50)) = 8.54 m/s.
        expected=lambda: 0.5 * 1e-4 * 500e3 * (math.sqrt(1 + 4 * 10 / (1e-4 * 500e3)) - 1),
        measured=lambda: engine.figures(_BEND).gradient_ms or 0.0,
        tolerance=1e-9,
        sources=(_ROUND, _PARAMETER),
        setting=_setting(_BEND),
    ),
    Case(
        key="drag",
        unit="°",
        expected=lambda: math.degrees(math.atan(1.83e-3 * 50 / (1e-4 * 1500))),
        measured=lambda: engine.figures(_THERMALS).crossing_deg,
        tolerance=1e-9,
        sources=(_DRAG, _LAND),
        setting=_setting(_THERMALS),
    ),
    Case(
        key="nearest",
        unit="km",
        expected=_nearest_km,
        measured=lambda: engine.figures(_ALOFT).nearest_km,
        # The page's parcel is read every 300 s, and may pass its nearest point between two of them.
        tolerance=1e-3,
        sources=(_EULER,),
        setting=_setting(_ALOFT),
        derived=True,
    ),
    Case(
        key="equator",
        unit="m/s",
        # √(2/1.2 · 2000 · (0.995 − 0.487)) = 41.2 m/s.
        expected=lambda: math.sqrt(_work(50e3, 600e3)),
        measured=_arrival_ms,
        # Read off straight between two steps of 300 s.
        tolerance=1e-3,
        sources=(_EULER, _STILL),
        setting=_setting(_EQUATOR),
        derived=True,
    ),
)
