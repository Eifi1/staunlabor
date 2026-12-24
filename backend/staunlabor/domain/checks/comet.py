"""The comet's two tails, checked: how much of the sun's pull the light takes off a
grain of a micrometre, against Krivov's 0.574; the ion tail's angle on three
days of comet Erasmus, against the angles Li, Kim and Jewitt measured, with the wind
they found for them; the same angle at Halley's nearest point from the speed there
(derived); and how far a grain gets from its comet in sixty days, by the textbook's
two orbits, an ellipse and a hyperbola (derived).

**What the three days of Erasmus say and do not say.** The authors worked their wind out
of the angle by the formula the page uses. That page and paper agree within a degree
therefore checks the comet's path and the formula, not whether the wind really blew so;
no other measurement of it was at the comet.

The task's row named Wikipedia and ESA or NASA. ESA's overview was read; it says which way
the tails point and gives no figure. The angles come from the paper instead.

There is no route: what is measured is the engine's :func:`figures`, which the browser port
(``simulate/comet.ts``) is held to.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import comet_tails as engine

_TAIL = Source(
    cite="Wikipedia, “Comet tail”, §Dust tail structure",
    url="https://en.wikipedia.org/wiki/Comet_tail",
    quote="Both of the forces vary as the inverse square of the distance from the Sun. The net effect is that an "
    "emitted dust particle experiences and effective reduction in the force of gravity parameterized by "
    "β = F_rad/F_grav and on leaving the neighborhood of the comet nucleus follows its own individual Keplerian orbit.",
)
_BETA = Source(
    cite="A. V. Krivov, “Debris Disks: Seeing Dust, Thinking of Planetesimals and Planets”, Res. Astron. Astrophys. "
    "(2010), eq. 3, after Burns et al. (1979)",
    url="https://arxiv.org/abs/1003.5229",
    quote="An ideal absorber’s radiation pressure efficiency equals unity. In that case, the β-ratio is given by "
    "(Burns et al., 1979) β = 0.574 (L⋆/L⊙) (M⊙/M⋆) (1 g cm−3/ρ) (1 µm/s)",
)
_ANGLE = Source(
    cite="J. Li, Y. Kim, D. Jewitt, “The Wagging Plasma Tail of Comet C/2020 S3 (Erasmus)”, Astron. J. 166, 270 "
    "(2023), eq. 1",
    url="https://arxiv.org/abs/2310.16219",
    quote="In the comet orbital plane, the angle is simply written as [1] in the present of solar wind, "
    "ε = tan⁻¹(v_t/(w_r − v_r)) (1) where v_t and v_r represent the perpendicular and radial components of the comet "
    "orbital velocities; w_r represents the solar wind radial velocity.",
)
_ORBIT = Source(
    cite="J. Li, Y. Kim, D. Jewitt, Astron. J. 166, 270 (2023), abstract and §1",
    url="https://arxiv.org/abs/2310.16219",
    quote="Long-period comet C/2020 S3 (Erasmus) reached perihelion at 0.398 au on UT 2020 December 12.67 … It has "
    "osculating semimajor axis a = 194.9 au, eccentricity e = 0.998 and inclination i = 19.9°.",
)


def _row(table: str, quote: str) -> Source:
    return Source(
        cite=f"J. Li, Y. Kim, D. Jewitt, Astron. J. 166, 270 (2023), {table} (date, …, aberration angle ε in degrees, "
        "inferred solar wind radial velocity in km/s)",
        url="https://arxiv.org/abs/2310.16219",
        quote=quote,
    )


_INBOUND = _row("Table 2", "2020-12-05 19:44 … 20.9 138.7 ± 9.3")
_SLOW = _row("Table 4", "2020-12-18 23:45 … 39.7 91.9 ± 6.9")
_LATE = _row("Table 4", "2020-12-29 18:59 … 11.9 240.5 ± 33.2")
_WINDSOCK = Source(
    cite="J. C. Brandt and E. D. Rothe, “The wind-sock theory of comet tails”, International Astronomical Union Colloquium "
    "(1976), p. 878, eq. 1",
    url="https://doi.org/10.1017/S0252921100034321",
    quote="Mathematically, the direction of the tail T is given by the vector equation T = w − V (1) where w is the "
    "solar wind velocity and V is the comet's orbital velocity.",
)
_HALLEY = Source(
    cite="JPL Horizons, osculating elements of 1P/Halley about the Sun's centre (500@10), as quoted in the checks of "
    "the page on equal areas",
    url="https://ssd.jpl.nasa.gov/horizons/app.html",
    quote="Keplerian GM : 2.9591220828411951E-04 au^3/d^2 … 2446470.950000000 = A.D. 1986-Feb-09 10:48:00.0000 TDB "
    "EC= 9.672789993062739E-01 QR= 5.871034491031212E-01",
)
_KEPLER = Source(
    cite="Wikipedia, “Kepler's equation”",
    url="https://en.wikipedia.org/wiki/Kepler%27s_equation",
    quote="The hyperbolic Kepler equation is used for hyperbolic trajectories (e > 1).",
)

#: The sources' numbers, written out again, not taken from the engine.
_GM = 2.9591220828411951e-04
_Q, _E = 0.5871, 0.9673
_AU_KM = 149_597_870.7
_PERIHELION = 12.67
_WIND = 400.0
_DAYS = 60.0


def _erasmus(date: int, hour: int, minute: int, wind: float) -> engine.Setup:
    """A row's date in December 2020 as the day from the nearest point."""
    return engine.Setup("erasmus", date + (hour + minute / 60) / 24 - _PERIHELION, 2.0, wind)


_IN, _OUT, _LAST = _erasmus(5, 19, 44, 138.7), _erasmus(18, 23, 45, 91.9), _erasmus(29, 18, 59, 240.5)
_NEAREST = engine.Setup("halley", 0.0, 2.0, _WIND)
_GRAIN = engine.Setup("halley", _DAYS, 1.0, _WIND)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {"comet": setup.comet, "day": setup.day, "grain_um": setup.grain_um, "wind_km_s": setup.wind_km_s}


def _root(rise: Callable[[float], float], low: float, high: float) -> float:
    """Where a rising function passes naught, by halving."""
    for _ in range(200):
        middle = (low + high) / 2
        low, high = (low, middle) if rise(middle) > 0 else (middle, high)
    return low


def _apart_au() -> float:
    """Comet and grain sixty days after both stood at the nearest point: the comet on its ellipse, the grain, with
    the same speed there and a weaker sun, on a hyperbola."""
    a = _Q / (1 - _E)
    mean = math.sqrt(_GM / a**3) * _DAYS
    angle = _root(lambda v: v - _E * math.sin(v) - mean, 0.0, math.pi)
    comet = (a * (math.cos(angle) - _E), a * math.sqrt(1 - _E**2) * math.sin(angle))
    left = 1 - engine.light_share(1.0)
    e = (1 + _E) / left - 1
    a = _Q / (e - 1)
    mean = math.sqrt(_GM * left / a**3) * _DAYS
    angle = _root(lambda v: e * math.sinh(v) - v - mean, 0.0, 20.0)
    grain = (a * (e - math.cosh(angle)), a * math.sqrt(e**2 - 1) * math.sinh(angle))
    return math.dist(comet, grain)


CASES: tuple[Case, ...] = (
    Case(
        key="light",
        unit="",
        expected=lambda: 0.574,
        measured=lambda: engine.figures(_GRAIN).beta,
        # The source rounds to three figures: 0.5 in 574.
        tolerance=1e-3,
        sources=(_BETA, _TAIL),
        setting=_setting(_GRAIN),
    ),
    Case(
        key="inbound",
        unit="°",
        expected=lambda: 20.9,
        measured=lambda: engine.figures(_IN).ion_lag_deg,
        # The authors' own uncertainty of the angle, 1.1° (that of the tail's position angle), is 5 %.
        tolerance=0.05,
        sources=(_INBOUND, _ORBIT, _ANGLE),
        setting=_setting(_IN),
    ),
    Case(
        key="slow",
        unit="°",
        expected=lambda: 39.7,
        measured=lambda: engine.figures(_OUT).ion_lag_deg,
        # ± 2.6° of 39.7°.
        tolerance=0.065,
        sources=(_SLOW, _ORBIT, _ANGLE),
        setting=_setting(_OUT),
    ),
    Case(
        key="late",
        unit="°",
        expected=lambda: 11.9,
        measured=lambda: engine.figures(_LAST).ion_lag_deg,
        # ± 1.8° of 11.9°.
        tolerance=0.15,
        sources=(_LATE, _ORBIT, _ANGLE),
        setting=_setting(_LAST),
    ),
    Case(
        key="nearest",
        unit="°",
        # 54.52 km/s square to a wind of 400 km/s: arctan(54.52/400) = 7.76°.
        expected=lambda: math.degrees(math.atan(math.sqrt(_GM * (1 + _E) / _Q) * _AU_KM / 86_400 / _WIND)),
        measured=lambda: engine.figures(_NEAREST).ion_lag_deg,
        tolerance=1e-6,
        derived=True,
        sources=(_WINDSOCK, _HALLEY),
        setting=_setting(_NEAREST),
    ),
    Case(
        key="grain",
        unit="au",
        expected=_apart_au,
        measured=lambda: engine.figures(_GRAIN).dust_au,
        tolerance=1e-6,
        derived=True,
        sources=(_TAIL, _KEPLER, _HALLEY),
        setting=_setting(_GRAIN),
    ),
)
