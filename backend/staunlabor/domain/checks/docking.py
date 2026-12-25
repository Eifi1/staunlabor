"""The ship that brakes to catch up: its checks. The station's angular speed, the height and the way lost after a push forwards,
the brake reckoned from the two orbits themselves, a push upwards, and the ten minutes' hurry.

The expected values are the source's own or worked out here from the sources' formulas, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import orbital_rendezvous as engine

_WIKI = "https://en.wikipedia.org/wiki/Clohessy%E2%80%93Wiltshire_equations"
_RATE = Source(
    cite="Wikipedia, “Clohessy–Wiltshire equations”, §System definition",
    url=_WIKI,
    quote="For a satellite in low Earth orbit, μ = 3.986 × 10¹⁴ m³/s² and a = 6,793,137 m, implying n = 0.00113 s⁻¹, "
    "corresponding to an orbital period of about 93 minutes.",
)
_MATRIX = Source(
    cite="Wikipedia, “Clohessy–Wiltshire equations”, §Solution",
    url=_WIKI,
    quote="Φ_rv(t) = [ (1/n) sin nt, (2/n)(1 − cos nt), 0 ; (2/n)(cos nt − 1), (1/n)(4 sin nt − 3nt), 0 ; "
    "0, 0, (1/n) sin nt ]",
)
_MIT = Source(
    cite="MIT OpenCourseWare 16.346 Astrodynamics (Fall 2008), Lecture 26, “General Solution of the C-W Equations”",
    url="https://ocw.mit.edu/courses/16-346-astrodynamics-fall-2008/e4f0632a9f1c98f7e9b25492e1a30eb1_lec_26.pdf",
    quote="0 4 − 3 cos τ 2 − 2 cos τ sin τ",
)
_PHASING = Source(
    cite="Wikipedia, “Orbit phasing”",
    url="https://en.wikipedia.org/wiki/Orbit_phasing",
    quote="T₂ = T₁ − t … a₂ = (√μ T₂ / 2π)^(2/3) … Total change of velocity required for the phasing maneuver is equal to "
    "two times ∆V.",
)
_TWO = Source(
    cite="Wikipedia, “Clohessy–Wiltshire equations”, §Rendezvous and impulsive solutions",
    url=_WIKI,
    quote="First, an initial velocity change Δv₀ is applied so that the subsequent ballistic trajectory satisfies "
    "δr(t_f) = 0, which yields δv₀⁺ = −Φ_rv(t_f)⁻¹ Φ_rr(t_f) δr₀. … A second impulse at t_f removes the residual "
    "relative velocity Δv_f = −δv(t_f).",
)

_MU = 3.986004418e14
_A = 6_778_137.0
_N = math.sqrt(_MU / _A**3)
_PAGE = engine.Approach()
_LAP = engine.figures(_PAGE).lap_min * 60
_AT_400 = {"height_km": 400.0, "gap_km": 5.0, "push_m_s": 0.3, "laps": 1.0}


def _braked() -> float:
    """Two orbits touch where the ship brakes; the lower one's lap is shorter by the time the station takes for the gap."""
    lap = 2 * math.pi / _N - 5000 / (_N * _A)
    half_length = (math.sqrt(_MU) * lap / (2 * math.pi)) ** (2 / 3)
    return math.sqrt(_MU / _A) - math.sqrt(_MU * (2 / _A - 1 / half_length))


def _hurried() -> float:
    """The source's two pushes for 600 s and 5 km; both are the same size, since the way there is as the way back."""
    turn = _N * 600
    s, c = math.sin(turn), math.cos(turn)
    m = ((s / _N, 2 * (1 - c) / _N), (2 * (c - 1) / _N, (4 * s - 3 * turn) / _N))
    both = m[0][0] * m[1][1] - m[0][1] * m[1][0]
    return 2 * math.hypot(-m[0][1] * 5000 / both, m[0][0] * 5000 / both)


CASES: tuple[Case, ...] = (
    Case(
        key="rate",
        unit="1/s",
        expected=lambda: 0.00113,
        # The page 0.0011276.
        measured=lambda: 2 * math.pi / (60 * engine.figures(engine.Approach(height_km=415.0)).lap_min),
        # The source gives three digits.
        tolerance=0.0045,
        sources=(_RATE,),
        setting=_AT_400 | {"height_km": 415.0},
    ),
    Case(
        key="above",
        unit="m",
        # (2 − 2·cos π)·0.3/n = 1.2/0.00113137 = 1060.7 m.
        expected=lambda: 4 * 0.3 / _N,
        measured=lambda: engine.fly(_PAGE, (engine.Push(0.0, 0.3, 0.0),), _LAP / 2)[1],
        tolerance=1e-9,
        sources=(_MIT, _MATRIX),
        derived=True,
        setting=_AT_400 | {"way": "ahead", "flown": 0.5},
    ),
    Case(
        key="behind",
        unit="m",
        # 5000 m, and 6π·0.3/n = 4998.3 m on top.
        expected=lambda: -5000 - 6 * math.pi * 0.3 / _N,
        measured=lambda: engine.fly(_PAGE, (engine.Push(0.0, 0.3, 0.0),), _LAP)[0],
        tolerance=1e-9,
        sources=(_MATRIX,),
        derived=True,
        setting=_AT_400 | {"way": "ahead", "flown": 1.0},
    ),
    Case(
        key="phasing",
        unit="m/s",
        # 0.30014 against the page's 0.30010.
        expected=_braked,
        measured=lambda: engine.figures(_PAGE).brake_m_s,
        # The page's equations hold to first order in the distance.
        tolerance=0.0002,
        sources=(_PHASING,),
        derived=True,
        setting=_AT_400 | {"way": "fit", "flown": 0.5},
    ),
    Case(
        key="upwards",
        unit="m",
        # 5000 m, and 4·0.3/n = 1060.7 m on top.
        expected=lambda: -5000 - 4 * 0.3 / _N,
        measured=lambda: engine.fly(_PAGE, (engine.Push(0.0, 0.0, 0.3),), _LAP / 2)[0],
        tolerance=1e-9,
        sources=(_MATRIX,),
        derived=True,
        setting=_AT_400 | {"way": "up", "flown": 0.5},
    ),
    Case(
        key="hurry",
        unit="m/s",
        expected=_hurried,
        measured=lambda: engine.figures(_PAGE).hurry_m_s,
        tolerance=1e-9,
        sources=(_TWO,),
        derived=True,
        setting=_AT_400,
    ),
)
