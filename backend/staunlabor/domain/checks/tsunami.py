"""The wave nobody notices at sea checked: NOAA's 765 km/h over 4600 m of water; a
crest twice as high from 3200 to 200 m on a gentle rise and 1.6 times at an edge, the
example of George, Ketcheson and LeVeque (2019), both read off the page's run; the
speed at sea by the formula for waves of any length; the water's own speed off the
coast (derived); and the 14.8 hours of 1960 from Chile to Hilo (derived).

The task's references were written from memory. Of its numbers the speeds, the
15 hours and the 10,600 km hold. "A few decimetres high" is what the satellites saw
in 2004, 60 cm at most two hours after the earthquake; NOAA has "rarely more than
three feet".

The page draws the browser port (``simulate/tsunami.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`. The
expected values are the sources' numbers worked by hand, never the engine's
functions.
"""

from __future__ import annotations

import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shallow_water_wave as engine

_NOAA = Source(
    cite="NOAA, JetStream, “Tsunami Propagation”",
    url="https://www.noaa.gov/jetstream/tsunamis/tsunami-propagation",
    quote="Tsunami speed can be computed by taking the square root of the product of the acceleration of gravity, "
    "which is 32.2 feet (9.8 meters) per second squared, and water depth. In 15,000 feet (4,600 meters) of water, "
    "this works out to almost 475 mph (765 km/h).",
)
_GREEN = Source(
    cite="J. George, D. I. Ketcheson, R. J. LeVeque, “Shoaling on Steep Continental Slopes” (2019), §1.2",
    url="https://arxiv.org/abs/1901.04148",
    quote="This is valid if the wavelength of the wave is significantly smaller than the width 2ε of the slope. For the "
    "examples, we use hℓ = 3200 m and hr = 200 m, which are realistic values and were chosen to have a ratio of 16, "
    "so that CG = 2.",
)
_SIXTEENTH = Source(
    cite="Wikipedia, “Green's law”, §Description",
    url="https://en.wikipedia.org/wiki/Green%27s_law",
    quote="So, when the depth has decreased by a factor sixteen, the waves become twice as high.",
)
_EDGE = Source(
    cite="J. George, D. I. Ketcheson, R. J. LeVeque, “Shoaling on Steep Continental Slopes” (2019), §1.2, eq. (1.6)",
    url="https://arxiv.org/abs/1901.04148",
    quote="Using the eigenvectors to the left and right of x = 0 and continuity of the solution, we can derive the "
    "standard transmission and reflection coefficients … With our choice of hℓ and hr we have CT = 1.6 and CR = 0.6.",
)
_FULL = Source(
    cite="Wikipedia, “Dispersion (water waves)”, §Dispersion relation",
    url="https://en.wikipedia.org/wiki/Dispersion_(water_waves)",
    quote="The dispersion relation for these waves is: ω² = g k tanh(k h) … an implicit equation with tanh "
    "denoting the hyperbolic tangent function.",
)
_CURRENT = Source(
    cite="J. George, D. I. Ketcheson, R. J. LeVeque, “Shoaling on Steep Continental Slopes” (2019), §1.2",
    url="https://arxiv.org/abs/1901.04148",
    quote="a purely right-going wave on flat bathymetry with h(x) ≡ h0 must have u(x, t) = √(g/h0) η(x, t) for all x "
    "and t",
)
_HILO = Source(
    cite="University of Washington, “1960 Chilean Tsunami”",
    url="https://earthweb.ess.washington.edu/tsunami/general/historic/chilean60.html",
    quote="The tsunami arrived at Hilo 14.8 hrs after the it originated off the coast of South Central Chile.",
)
_PACIFIC = Source(
    cite="Wikipedia, “Pacific Ocean”",
    url="https://en.wikipedia.org/wiki/Pacific_Ocean",
    quote="The Pacific Ocean's mean depth is 4,000 meters (13,000 feet).",
)
_CHILE = Source(
    cite="Wikipedia, “1960 Valdivia earthquake”, the epicentre",
    url="https://en.wikipedia.org/wiki/1960_Valdivia_earthquake",
    quote="38.24°S 73.05°W",
)
_TOWN = Source(
    cite="Wikipedia, “Hilo, Hawaii”, the coordinates",
    url="https://en.wikipedia.org/wiki/Hilo,_Hawaii",
    quote="19°42′20″N 155°5′9″W",
)

#: The seas and waves the cases set.
_NOAAS = engine.Tsunami(sea_m=4600.0)
_GENTLE = engine.Tsunami(3200.0, 200.0, 400.0, 1.0, 10.0)
_ABRUPT = engine.Tsunami(3200.0, 200.0, 0.0, 1.0, 10.0)
_START = engine.Tsunami()
_LONG_RISE = engine.Tsunami(4000.0, 20.0, 400.0, 0.5, 10.0)


@lru_cache(maxsize=8)
def _shown(t: engine.Tsunami) -> engine.TsunamiFigures:
    return engine.figures(t, engine.crossing(t))


def _full_speed() -> float:
    """``c = ω/k``, ``k = ω²/(g·tanh kh)`` put into itself until it stands still."""
    omega = 2 * math.pi / 1200
    k = omega / math.sqrt(9.81 * 4000)
    for _ in range(2000):
        # The mean of the old and the new value: alone, the new one swings to and fro.
        k = (k + omega * omega / (9.81 * math.tanh(4000 * k))) / 2
    return omega / k


def _setting(t: engine.Tsunami) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the two depths, the rise, the crest and the period."""
    return {
        "sea_m": t.sea_m,
        "coast_m": t.coast_m,
        "rise_km": t.rise_km,
        "height_m": t.height_m,
        "period_min": t.period_min,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="km/h",
        # The source's 765.
        expected=lambda: 765.0,
        measured=lambda: 3.6 * _shown(_NOAAS).sea_speed,
        # The source is rounded to whole kilometres an hour, its depth to hundreds of metres.
        tolerance=0.002,
        sources=(_NOAA,),
        setting=_setting(_NOAAS),
    ),
    Case(
        key="green",
        unit="m",
        # The source's factor 2 on a crest of 1 m.
        expected=lambda: 2.0,
        measured=lambda: _shown(_GENTLE).crest_m,
        # Green's law is the limit of an endlessly long rise; 400 km are not quite four wavelengths.
        tolerance=0.01,
        sources=(_GREEN, _SIXTEENTH),
        setting=_setting(_GENTLE),
    ),
    Case(
        key="edge",
        unit="m",
        # The source's 1.6 on a crest of 1 m.
        expected=lambda: 1.6,
        measured=lambda: _shown(_ABRUPT).crest_m,
        # The grid's step is exact at an edge.
        tolerance=1e-9,
        sources=(_EDGE,),
        setting=_setting(_ABRUPT),
    ),
    Case(
        key="long",
        unit="m/s",
        expected=_full_speed,
        measured=lambda: _shown(_START).full_speed,
        tolerance=1e-9,
        sources=(_FULL,),
        setting=_setting(_START),
    ),
    Case(
        key="current",
        unit="m/s",
        # 0.5 m · 200^(1/4) · √(9.81/20) = 1.317.
        expected=lambda: 0.5 * 200**0.25 * math.sqrt(9.81 / 20),
        measured=lambda: _shown(_LONG_RISE).coast_current,
        # The run's crest is 1.4 % below Green's limit.
        tolerance=0.02,
        sources=(_CURRENT, _SIXTEENTH),
        derived=True,
        setting=_setting(_LONG_RISE),
    ),
    Case(
        key="hilo",
        unit="h",
        # The source's 14.8.
        expected=lambda: 14.8,
        measured=lambda: _shown(_START).hilo_h,
        # A sea of one depth stands for the real one: 4000 m, by another count 4280.
        tolerance=0.035,
        sources=(_HILO, _PACIFIC, _CHILE, _TOWN, _NOAA),
        derived=True,
        setting=_setting(_START),
    ),
)
