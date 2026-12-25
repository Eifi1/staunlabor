"""Why coffee spills, checked: the coffee's own swing in a mug and in a flat bowl by the formula of two sources; the
steady wave of the steps' beat, by the first term of Reclari's elevation with the damping put in as Dodge says; the wave
of the second beat where it is the coffee's own, by the same; and a moment of the walk from rest, by the sum over all the
pushes before it (the last three derived).

No case holds the model against a measured mug. Mayer and Krechetnikov's paper (Phys. Rev. E 85, 046117, 2012) is not
free to read; its abstract was read. Han's own example does not follow from his formula: for a mug 8.2 cm across he states
3.95 Hz, the formula gives 3.34 Hz (3.36 Hz with water's surface tension), so it is no case.

The run is the engine's own; the browser port (``simulate/coffeespill.ts``) is held to it by ``simulate/cases``. The
expected values are worked by hand from the sources' formulas, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sloshing_cup as engine

_RECLARI = (
    "M. Reclari, M. Dreyer, S. Tissot, D. Obreschkow, F. M. Wurm and M. Farhat, Surface wave dynamics in orbital shaken "
    "cylindrical containers, Physics of Fluids 26, 052104 (2014), "
)
_RECLARI_URL = "https://arxiv.org/abs/1412.0919"
_DODGE = (
    'F. T. Dodge, The New "Dynamic Behavior of Liquids in Moving Containers", Southwest Research Institute (2000), '
)
_DODGE_URL = "https://www2.swri.org/www2/fluid-slosh/dodge-sp-106-update.pdf"

_OWN = Source(
    cite=_RECLARI + "eq. (3)",
    url=_RECLARI_URL,
    quote="ε_1n are the n roots of the derivative of J_1, and ω_1n are the natural frequencies calculated according to: "
    "ω²_1n = (2gε_1n/D) tanh(2ε_1n H_0/D)",
)
_WAVE = Source(
    cite=_RECLARI + "eq. (4)",
    url=_RECLARI_URL,
    quote="ξ(r, θ, t) = (d_s Ω²/2g) cos(Ωt − θ) × {r + Σ D/(ε²_1n − 1) · Ω²/(ω²_1n − Ω²) · J_1(2ε_1n r/D)/J_1(ε_1n)}",
)
_TANK = Source(
    cite=_DODGE + "eq. (1.40) and (1.41)",
    url=_DODGE_URL,
    quote="ω²_mn = (gλ_mn/a) tanh(λ_mn h/a) where r and θ are the radial and angular coordinates, a is the tank radius, "
    "and λ_mn is a root of the eigenvalue equation dJ_1(λr/a)/dr = 0 for r = a. … ξ_1 = 1.841",
)
_DAMPED = Source(
    cite=_DODGE + "section 2.1",
    url=_DODGE_URL,
    quote="the usual procedure is to determine the damping by a separate analysis or test and insert it in the inviscid "
    "relations by analogy to a linear vibrating system",
)
_DIES = Source(
    cite="J. Han, A Study on the Coffee Spilling Phenomena in the Low Impulse Regime, Achievements in the Life Sciences "
    "10, 87 (2016), “Liquid Oscillation Properties”",
    url="https://www.scipedia.com/public/Han_2016a",
    quote="γ is determined by using an exponential curve fit of the enveloped curve of the damping oscillation. The "
    "damping coefficient is revealed to be approximately 0.674 rad/s",
)

#: The page's mug and walk, written out again: metres, a second.
_G, _K = 9.81, 1.84118
_ACROSS, _DEPTH, _PACE, _SWAY, _SECOND, _DYING = 0.082, 0.08, 1.7, 0.005, 0.0007, 0.67
#: The steps a second whose second beat is the mug's own, and when the walk is looked at, s.
_FITS_HZ = 1.669
_AT_S = 1.0


def _own(across: float, depth: float) -> float:
    return math.sqrt(2 * _G * _K / across * math.tanh(2 * _K * depth / across))


def _push(way: float, omega: float) -> float:
    """The first term's own share of the push: of ``d_s Ω²/2g · D/(ε² − 1)``, times ``ω²``; ``d_s/2`` is the way."""
    return way * omega**2 / _G * _ACROSS / (_K**2 - 1) * _own(_ACROSS, _DEPTH) ** 2


def _steady(way: float, omega: float) -> float:
    """The wave's height once settled: Reclari's ``1 + Ω²/(ω² − Ω²) = ω²/(ω² − Ω²)``, damped."""
    own = _own(_ACROSS, _DEPTH)
    return _push(way, omega) / abs(complex(own**2 - omega**2, 2 * _DYING * omega))


def _summed() -> float:
    """The wave at ``_AT_S``: every push before it, swung on freely until then, added up by Simpson's rule."""
    own, pace = _own(_ACROSS, _DEPTH), 2 * math.pi * _PACE
    free = math.sqrt(own**2 - _DYING**2)
    n = 4000

    def part(s: float) -> float:
        push = _push(_SWAY, pace) * math.cos(pace * s) + _push(_SECOND, 2 * pace) * math.cos(2 * pace * s)
        return push * math.exp(-_DYING * (_AT_S - s)) * math.sin(free * (_AT_S - s)) / free

    weights = (1 if k in (0, n) else 4 if k % 2 else 2 for k in range(n + 1))
    return sum(w * part(_AT_S * k / n) for k, w in enumerate(weights)) * _AT_S / (3 * n)


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "across_cm": 8.2,
        "depth_cm": 8.0,
        "steps_hz": _PACE,
        "sway_mm": 5.0,
        "second_mm": 0.7,
        "dying": _DYING,
    }
    return out | changes


_MUG = engine.Walk()

CASES: tuple[Case, ...] = (
    Case(
        key="mug",
        unit="Hz",
        # √(2 · 9.81 · 1.841/0.082 · 0.9985) = 20.97 rad/s.
        expected=lambda: _own(_ACROSS, _DEPTH) / (2 * math.pi),
        measured=lambda: engine.slosh_hz(_MUG),
        # The root to five digits.
        tolerance=1e-5,
        sources=(_OWN,),
        setting=_setting(),
    ),
    Case(
        key="bowl",
        unit="Hz",
        # √(9.81 · 1.841/0.1 · tanh(0.7365)) = 10.65 rad/s.
        expected=lambda: _own(0.2, 0.04) / (2 * math.pi),
        measured=lambda: engine.slosh_hz(engine.Walk(across_cm=20.0, depth_cm=4.0)),
        tolerance=1e-5,
        sources=(_TANK,),
        setting=_setting(across_cm=20.0, depth_cm=4.0),
    ),
    Case(
        key="steps",
        unit="mm",
        expected=lambda: 1000 * _steady(_SWAY, 2 * math.pi * _PACE),
        measured=lambda: engine.figures(_MUG).steps_mm,
        # The root to five digits.
        tolerance=2e-5,
        sources=(_WAVE, _DAMPED, _DIES),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="fits",
        unit="mm",
        # At the coffee's own beat only the damping holds the wave.
        expected=lambda: 1000 * _steady(_SECOND, 4 * math.pi * _FITS_HZ),
        measured=lambda: engine.figures(engine.Walk(steps_hz=_FITS_HZ)).second_mm,
        # The root to five digits.
        tolerance=2e-5,
        sources=(_WAVE, _DAMPED, _DIES),
        setting=_setting(steps_hz=_FITS_HZ),
        derived=True,
    ),
    Case(
        key="moment",
        unit="mm",
        expected=lambda: 1000 * _summed(),
        measured=lambda: engine.wave_mm(_MUG, _AT_S),
        # The root to five digits, twenty radians into the swing.
        tolerance=1e-4,
        sources=(_WAVE, _DAMPED, _DIES),
        setting=_setting(),
        derived=True,
    ),
)
