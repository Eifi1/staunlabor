"""The door that shuts gently, checked: a plate turned about its edge, the critical amount of oil, and a quarter of a swing without
oil, each by the English Wikipedia's formula; how far a swing door goes past the middle, by its percentage overshoot; and derived, the
oil at which a swing door rests soonest, that formula turned round against a search through the page's own times, and the long wait
with much oil, by the slower of the two roots.

Read on 2026-12-26 in the English Wikipedia: "List of moments of inertia", "Damping", "Harmonic oscillator", "Settling time".
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import critical_damping as engine

_DAMPING = "Wikipedia, 'Damping'"
_DAMPING_URL = "https://en.wikipedia.org/wiki/Damping"

_PLATE = Source(
    cite="Wikipedia, 'List of moments of inertia'",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin rectangular plate of mass m, length of side adjacent to side containing axis of rotation is r (Axis of rotation along "
    "a side of the plate) … I = (1/3) m r²",
)
_CRITICAL = Source(
    cite=f"{_DAMPING}, section 'Damping ratio'",
    url=_DAMPING_URL,
    quote="Taking the simple example of a mass-spring-damper model with mass m, damping coefficient c, and spring constant k … The "
    "corresponding critical damping coefficient is: c_c = 2√(km) and the natural frequency of the system is: ω_n = √(k/m)",
)
_PERIOD = Source(
    cite="Wikipedia, 'Harmonic oscillator'",
    url="https://en.wikipedia.org/wiki/Harmonic_oscillator",
    quote="the motion of a simple harmonic oscillator is characterized by its period T = 2π/ω, the time for a single oscillation",
)
_OVERSHOOT = Source(
    cite=f"{_DAMPING}, section 'Percentage overshoot'",
    url=_DAMPING_URL,
    quote="The percentage overshoot (PO) is related to damping ratio (ζ) by: PO = 100 exp(−ζπ/√(1 − ζ²)) Conversely, the damping "
    "ratio (ζ) that yields a given percentage overshoot is given by: ζ = −ln(PO/100)/√(π² + ln²(PO/100))",
)
_SETTLING = Source(
    cite="Wikipedia, 'Settling time'",
    url="https://en.wikipedia.org/wiki/Settling_time",
    quote="the time required for the response curve to reach and stay within a range of certain percentage (usually 5% or 2%) of the "
    "final value",
)
_ROOTS = Source(
    cite=f"{_DAMPING}, section 'Damping ratio'",
    url=_DAMPING_URL,
    quote="If s is a pair of real values, then the solution is simply a sum of two decaying exponentials with no oscillation.",
)

#: The page's door by hand: 60 kg, 0.9 m, 12 N·m a radian.
_INERTIA = 60 * 0.9**2 / 3
_SPRING = 12.0
_CRITICAL_NMS = 2 * math.sqrt(_SPRING * _INERTIA)


def _page(kind: engine.Kind, oil: float) -> engine.Figures:
    return engine.figures(engine.Door(kind, 60.0, _SPRING, oil))


def _setting(kind: engine.Kind, oil: float) -> dict[str, float | str]:
    return {"kind": kind, "mass_kg": 60.0, "spring_nm": _SPRING, "oil_nms": oil}


def _overshoot() -> float:
    zeta = 14 / _CRITICAL_NMS
    return 90 * math.exp(-math.pi * zeta / math.sqrt(1 - zeta**2))


def _quickest() -> float:
    near = math.log(1 / 90)
    return _CRITICAL_NMS * -near / math.hypot(math.pi, near)


def _searched() -> float:
    """The oil with the shortest wait for the swing door, tried out from 20 to 28 in steps of a hundredth."""
    waits = {oil: _page("swing", oil).shut_s or math.inf for oil in (k / 100 for k in range(2000, 2801))}
    return min(waits, key=lambda oil: waits[oil])


def _creep() -> float:
    """The slow root alone: the fast one has long died away."""
    spread = math.sqrt(100**2 - 4 * _SPRING * _INERTIA)
    slow, fast = (100 - spread) / (2 * _INERTIA), (100 + spread) / (2 * _INERTIA)
    return math.log(90 * fast / (fast - slow)) / slow


CASES: tuple[Case, ...] = (
    Case(
        key="plate",
        unit="kg·m²",
        # 60·0.81/3 = 16.2.
        expected=lambda: _INERTIA,
        measured=lambda: _page("frame", 6.0).inertia_kgm2,
        tolerance=1e-9,
        sources=(_PLATE,),
        setting=_setting("frame", 6.0),
    ),
    Case(
        key="critical",
        unit="N·m·s",
        # 2·√(12·16.2) = 27.885.
        expected=lambda: _CRITICAL_NMS,
        measured=lambda: _page("frame", 27.9).critical_nms,
        tolerance=1e-9,
        sources=(_CRITICAL,),
        setting=_setting("frame", 27.9),
    ),
    Case(
        key="quarter",
        unit="s",
        # A quarter of 2π·√(16.2/12) = 1.825.
        expected=lambda: math.pi / 2 * math.sqrt(_INERTIA / _SPRING),
        measured=lambda: _page("frame", 0.0).slam_s or math.nan,
        tolerance=1e-9,
        sources=(_PERIOD,),
        setting=_setting("frame", 0.0),
    ),
    Case(
        key="overshoot",
        unit="°",
        # 90·e^(−π·0.502/0.8648) = 14.5.
        expected=_overshoot,
        measured=lambda: _page("swing", 14.0).over_deg,
        tolerance=1e-9,
        sources=(_OVERSHOOT,),
        setting=_setting("swing", 14.0),
    ),
    Case(
        key="quickest",
        unit="N·m·s",
        # 27.885·4.4998/√(π² + 4.4998²) = 22.864.
        expected=_quickest,
        measured=_searched,
        # Tried in steps of a hundredth: the first one past the value is 22.87.
        tolerance=5e-4,
        sources=(_OVERSHOOT, _SETTLING),
        derived=True,
        setting=_setting("swing", 22.87),
    ),
    Case(
        key="creep",
        unit="s",
        expected=_creep,
        measured=lambda: _page("frame", 100.0).shut_s or math.nan,
        tolerance=1e-6,
        sources=(_ROOTS,),
        derived=True,
        setting=_setting("frame", 100.0),
    ),
)
