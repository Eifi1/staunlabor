"""Which thread snaps, checked: the ball's own swing on its thread; the pull that is just quick enough and the slower one that snaps the
lower thread once more, both against Baek's conditions, which leave the weight out (so with the lightest ball, and 2 % allowed); when the
upper thread snaps and where the border lies, against the equation of motion stepped through in time (derived); and the mass and the
border at their best (derived).

The task's references were Wikipedia's "Inertia" and "Newton's laws of motion". The first has one line on the demonstration, in a picture's caption;
the second was not needed. The model rests on two open papers instead, Shima's and Baek's. The older ones they cite (LeCorbeiller 1945, Karioris 1978, Heald
and Caplan 1996, Caplan and Heald 2004) are behind paywalls and were not read. No measurement of the border was found.

There is no time loop: the page draws the browser port (``simulate/whichthread.ts``), held to this engine by ``simulate/cases``. The
expected values are worked by hand from the sources, never by the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import two_threads as engine

_SHIMA_URL = "https://arxiv.org/abs/1408.6393"
_SHIMA = (
    "H. Shima, “Analytic expression for pull-or-jerk experiment”, European Journal of Physics (2014), arXiv:1408.6393"
)
_BAEK_URL = "https://arxiv.org/abs/1808.08668"
_BAEK = "S. K. Baek, “Which part of a chain breaks”, arXiv:1808.08668 (2018)"

_SEWING = Source(
    cite=f"{_SHIMA}, §6",
    url=_SHIMA_URL,
    quote="the author has found a sewing thread with fmax = 12 N and a fishing line of fmax = 30 N in a DIY store nearby",
)
_STIFF = Source(
    cite=f"{_SHIMA}, §6",
    url=_SHIMA_URL,
    quote="the sewing thread of 50 cm in length has the spring constants of k = 170 N/m and the fishing line of 1 m has k = 120 N/m",
)
_HOOKE = Source(
    cite=f"{_SHIMA}, §2",
    url=_SHIMA_URL,
    quote="We further assume that each string is massless and obeys Hooke’s law up to the failure at the maximum tension fmax.",
)
_UPPER = Source(
    cite=f"{_SHIMA}, §1",
    url=_SHIMA_URL,
    quote="The tension in the upper string is a sum of the restoring force plus the gravitational force on the weight",
)
_PULL = Source(
    cite=f"{_BAEK}, §I",
    url=_BAEK_URL,
    quote="Suppose that the force has constant jerkiness α so that F = αt for t > 0.",
)
_JERK = Source(
    cite=f"{_BAEK}, §I (α_c = ω₀·T_c/π; the weight is left out)",
    url=_BAEK_URL,
    quote="According to Eq. (1), the lower string will break if α > αc",
)
_AGAIN = Source(
    cite=f"{_BAEK}, §I (between a third and a half of α_c; the weight is left out)",
    url=_BAEK_URL,
    quote="it also predicts the existence of “anomalous” breaking, which means that the force can break the lower string with even "
    "smaller jerkiness",
)
_SWING = Source(
    cite="Wikipedia, “Simple harmonic motion” (the formula: T = 2π·√(m/k))",
    url="https://en.wikipedia.org/wiki/Simple_harmonic_motion",
    quote="The above equation is also valid in the case when an additional constant force is being applied on the mass, i.e. the "
    "additional constant force cannot change the period of oscillation.",
)

_G = 9.80665
#: The page's ball and thread; the lightest ball on the fishing line.
_M, _K, _F = 0.5, 170.0, 12.0
_LIGHT_OMEGA = math.sqrt(120.0 / 0.05)
_LIGHT: dict[str, float | str] = {"thread": "fishing", "mass_kg": 0.05, "length_m": 1.0}


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {**asdict(engine.Pull()), **changed}


def _shown(pull_s: float = 1.0) -> engine.ThreadFigures:
    return engine.figures(engine.Pull(pull_s=pull_s), 1)


def _light() -> engine.ThreadFigures:
    return engine.figures(engine.Pull("fishing", 1.0, 0.05, 1.0), 1)


def _upper_snaps(pull_s: float) -> float:
    """When the upper thread carries 12 N: ``m·x'' = F − k·x`` from rest, 4000 steps of Runge and Kutta for the whole pull, the last one
    shortened; past the pull's end the force would go on growing."""

    def push(t: float, x: float) -> float:
        return (_F * t / pull_s - _K * x) / _M

    t = x = v = 0.0
    step = pull_s / 4000
    while step > 1e-14:
        k1, l1 = v, push(t, x)
        k2, l2 = v + step / 2 * l1, push(t + step / 2, x + step / 2 * k1)
        k3, l3 = v + step / 2 * l2, push(t + step / 2, x + step / 2 * k2)
        k4, l4 = v + step * l3, push(t + step, x + step * k3)
        further = x + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if _M * _G + _K * further > _F:
            step /= 2
        else:
            t, x, v = t + step, further, v + step / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
    return t


def _border_by_steps() -> float:
    """The pull at whose very end the upper thread snaps too, halved between 0.05 and 0.2 s."""
    low, high = 0.05, 0.2
    for _ in range(30):
        middle = (low + high) / 2
        low, high = (middle, high) if _upper_snaps(middle) > middle else (low, middle)
    return (low + high) / 2


def _best_by_hand() -> float:
    """``√(u·sin u)·√(F/(k·g))`` at its largest: ``tan u = −u``, by Newton's rule from 2."""
    u = 2.0
    for _ in range(20):
        u -= (math.sin(u) + u * math.cos(u)) / (2 * math.cos(u) - u * math.sin(u))
    return math.sqrt(u * math.sin(u) * _F / (_K * _G))


CASES: tuple[Case, ...] = (
    Case(
        key="swing",
        unit="s",
        expected=lambda: 2 * math.pi * math.sqrt(_M / _K),
        measured=lambda: _shown().swing_s,
        tolerance=1e-9,
        sources=(_SWING, _STIFF),
        setting=_setting(),
    ),
    Case(
        key="jerk",
        unit="s",
        # F_b/τ > ω·F_b/π.
        expected=lambda: math.pi / _LIGHT_OMEGA,
        measured=lambda: _light().border_s,
        # The source leaves the weight out; the ball's is 1.6 % of what the line holds.
        tolerance=0.02,
        sources=(_JERK, _PULL, _SEWING, _STIFF),
        setting=_setting(**_LIGHT, pull_s=0.06),
    ),
    Case(
        key="again",
        unit="s",
        # From half of the critical rate: τ = 2π/ω.
        expected=lambda: 2 * math.pi / _LIGHT_OMEGA,
        measured=lambda: _light().windows_s[0][0],
        tolerance=0.02,
        sources=(_AGAIN, _PULL, _SEWING, _STIFF),
        setting=_setting(**_LIGHT, pull_s=0.15),
    ),
    Case(
        key="slow",
        unit="s",
        expected=lambda: _upper_snaps(1.0),
        measured=lambda: _shown().break_s,
        tolerance=1e-6,
        sources=(_UPPER, _HOOKE, _PULL, _SEWING, _STIFF),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="border",
        unit="s",
        expected=_border_by_steps,
        measured=lambda: _shown().border_s,
        tolerance=1e-6,
        sources=(_UPPER, _HOOKE, _PULL, _SEWING, _STIFF),
        derived=True,
        setting=_setting(pull_s=0.11),
    ),
    Case(
        key="best",
        unit="s",
        expected=_best_by_hand,
        measured=lambda: _shown().best_border_s,
        tolerance=1e-9,
        sources=(_UPPER, _HOOKE, _PULL, _SEWING, _STIFF),
        derived=True,
        setting=_setting(pull_s=0.11, mass_kg=0.54),
    ),
)
