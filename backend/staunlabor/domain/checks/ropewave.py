"""The wave at the rope's end, checked: a rope's wave speed against OpenStax's ``√(F_T/μ)``; the share a rope four times
as heavy sends back, on Russell's two strings; the share of the energy that goes on, against Wikipedia's balance; the hump
back from a wall, against Russell's "same amplitude, upside down"; the loose ring's jump to twice the height and the rope
that lies straight in the middle of the turn, both derived from the two waves added.

OpenStax's text says of the loose ring that it "travels up to the maximum height equal to the amplitude of the wave".
That does not go with its own reflected wave of full height: at the ring both add up, to twice the amplitude. The ring's
case is derived from the wave that Russell describes, and says so.

There is no time loop: the page draws the browser port (``simulate/ropewave.ts``), held to this engine by
``simulate/cases``. The expected values are worked from the sources' formulas, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rope_reflection as engine

_URL_WAVE = "https://en.wikipedia.org/wiki/Wave_equation"
_URL_RUSSELL = "https://www.acs.psu.edu/drussell/Demos/reflect/reflect.html"
_CITE_RUSSELL = "D. A. Russell, “Reflection of Waves from Boundaries”, Acoustics and Vibration Animations, Penn State"

_SPEED = Source(
    cite="W. Moebs, S. J. Ling, J. Sanny, University Physics Volume 1 (OpenStax), 16.3 Wave Speed on a Stretched String",
    url="https://openstax.org/books/university-physics-volume-1/pages/16-3-wave-speed-on-a-stretched-string",
    quote="The speed of a wave on a string depends on the square root of the tension divided by the mass per length, "
    "the linear density.",
)
_SHARE = Source(
    cite=f"{_CITE_RUSSELL}, §Reflection from an impedance discontinuity",
    url=_URL_RUSSELL,
    quote="The characteristic impedance of a material is the product of mass density and wave speed, Z = ρc. If a wave "
    "with amplitude ξ₁ in medium 1 encounters a boundary with medium 2, the amplitudes of the reflected wave is given "
    "by ξr = (Z₁ − Z₂)/(Z₁ + Z₂) ξ₁",
)
_FOUR = Source(
    cite=f"{_CITE_RUSSELL}, §Reflection from an impedance discontinuity",
    url=_URL_RUSSELL,
    quote="In the animations below, two strings of different densities are connected so that they have the same tension. "
    "The density μℓ of the thick string is 4 times that of the thin string.",
)
_HARD = Source(
    cite=f"{_CITE_RUSSELL}, §Reflection from a HARD boundary",
    url=_URL_RUSSELL,
    quote="This new force creates a wave pulse that propagates from right to left, with the same speed and amplitude as "
    "the incident wave, but with opposite polarity (upside down).",
)
_SOFT = Source(
    cite=f"{_CITE_RUSSELL}, §Reflection from a SOFT boundary",
    url=_URL_RUSSELL,
    quote="The reflected wave pulse propagates from right to left, with the same speed and amplitude as the incident "
    "wave, and with the same polarity (right-side up).",
)
_KNOT = Source(
    cite="Wikipedia, “Wave equation”, §Reflection and transmission at the boundary of two media",
    url=_URL_WAVE,
    quote="and we have the reflectivity and transmissivity B/A = (c₂ − c₁)/(c₂ + c₁), C/A = 2c₂/(c₂ + c₁). … The energy "
    "conservation can be verified by B²/c₁ + C²/c₂ = A²/c₁.",
)
_SUM = Source(
    cite="Wikipedia, “Wave equation”, §General solution",
    url=_URL_WAVE,
    quote="In words, the solution is the sum of a right-traveling function F and a left-traveling function G.",
)

_LENGTH_M = 6.0
_HEIGHT_M = 0.1


def _speed(tension_n: float, kg_m: float) -> float:
    return math.sqrt(tension_n / kg_m)


def _russell() -> float:
    """``(Z₁ − Z₂)/(Z₁ + Z₂)`` with ``Z = μ·c`` on the page's 0.1 kg/m and a rope four times as heavy, at 10 N."""
    z1, z2 = 0.1 * _speed(10.0, 0.1), 0.4 * _speed(10.0, 0.4)
    return (z1 - z2) / (z1 + z2)


def _gone_on() -> float:
    """``(C²/c₂)/(A²/c₁)`` with ``C/A = 2c₂/(c₂ + c₁)``."""
    c1, c2 = _speed(10.0, 0.1), _speed(10.0, 0.4)
    return (2 * c2 / (c2 + c1)) ** 2 / c2 * c1


def _at(setup: engine.Setup, x_m: float, t_s: float) -> float:
    return engine.displacement_m(setup, x_m, t_s)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start and what the case changes; ``time_s`` is the moment shown."""
    out: dict[str, float | str] = {
        "end": "wall",
        "tension_n": 10.0,
        "rope_g_m": 100.0,
        "second_g_m": 400.0,
        "flick_s": 0.15,
        "time_s": 1.08,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        # √(20 N / 0.1 kg/m) = 14.14 m/s.
        expected=lambda: _speed(20.0, 0.1),
        measured=lambda: engine.figures(engine.Setup(tension_n=20.0)).speed_m_s,
        tolerance=1e-9,
        sources=(_SPEED,),
        setting=_setting(tension_n=20.0, time_s=0.35),
    ),
    Case(
        key="heavier",
        unit="",
        # Z₁ = 1 kg/s, Z₂ = 2 kg/s: (1 − 2)/(1 + 2) = −1/3.
        expected=_russell,
        measured=lambda: engine.figures(engine.Setup(end="rope")).back,
        tolerance=1e-9,
        sources=(_SHARE, _FOUR),
        setting=_setting(end="rope"),
    ),
    Case(
        key="energy",
        unit="",
        # C/A = 2·5/(5 + 10) = 2/3; (4/9)/5 · 10 = 8/9.
        expected=_gone_on,
        measured=lambda: engine.figures(engine.Setup(end="rope")).energy_on,
        tolerance=1e-9,
        sources=(_KNOT, _FOUR),
        setting=_setting(end="rope"),
    ),
    Case(
        key="wall",
        unit="m",
        # The same height upside down: −0.1 m, at the middle of the returning hump: 10.05 m of way at 1.08 s, so 1.95 m from the hand.
        expected=lambda: -_HEIGHT_M,
        measured=lambda: _at(engine.Setup(), 2 * _LENGTH_M - 10.0 * (1.08 - 0.075), 1.08),
        tolerance=1e-9,
        sources=(_HARD,),
        setting=_setting(),
    ),
    Case(
        key="ring",
        unit="m",
        # The arriving 0.1 m and the returning 0.1 m at the ring at once: 0.2 m, at 0.6 s + 0.075 s.
        expected=lambda: _HEIGHT_M + _HEIGHT_M,
        measured=lambda: _at(engine.Setup(end="ring"), _LENGTH_M, 0.675),
        tolerance=1e-9,
        sources=(_SOFT, _SUM),
        derived=True,
        setting=_setting(end="ring", time_s=0.675),
    ),
    Case(
        key="straight",
        unit="m",
        # Half a hump before the end and its upside-down twin on top of it: naught everywhere.
        expected=lambda: 0.0,
        measured=lambda: max(abs(_at(engine.Setup(), 0.01 * k, 0.675)) for k in range(601)),
        # Compared absolutely: rounding leaves some 1e-17 m.
        tolerance=1e-9,
        sources=(_HARD, _SUM),
        derived=True,
        setting=_setting(time_s=0.675),
    ),
)
