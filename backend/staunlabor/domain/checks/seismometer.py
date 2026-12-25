"""The mass that stays put, checked: the paper's size at a fast floor, against Wielandt's equation 5.21 worked with
complex numbers; at the mass's own period, against his ``ω₀M/D``; at a slow floor, against his equation 5.26, which reads
the paper as acceleration; the swings after a jerk at ``1/√2`` of the critical damping, against his ``e^(−π)``; the string
pendulum of 1 m and nearly two seconds; and how far the mass itself still moves (derived).

The task's references were two Wikipedia articles. "Seismometer" gives the idea and no formula; the formulas are from the
chapter on sensors of the *New Manual of Seismological Observatory Practice*, whose author designed such instruments. He
writes the floor ``x``, the mass ``y`` and the paper ``y − x``; the engine's ``x − y`` is the same line turned over, so
sizes agree.

There is no route: the page asks the port (``simulate/seismometer.ts``), held to this engine by ``simulate/cases``. The
expected values are the source's formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import seismograph as engine

_URL = "https://doi.org/10.2312/GFZ.NMSOP-2_ch5"
_CITE = "E. Wielandt, “Seismic Sensors and their Calibration”, New Manual of Seismological Observatory Practice 2, "

_EQUATION = Source(
    cite=_CITE + "chapter 5 (2011), § 5.2.7, equation 5.17",
    url=_URL,
    quote="The simplest physical model for an inertial seismometer is a mass-and-spring system with viscous damping … "
    "Let the time-dependent ground motion be x(t), the absolute motion of the mass y(t), and its motion relative to the "
    "ground z(t) = y(t) − x(t). … M z̈(t) + D ż(t) + S z(t) = f(t) − M ẍ(t).",
)
_RESPONSE = Source(
    cite=_CITE + "chapter 5 (2011), § 5.2.8, equation 5.21",
    url=_URL,
    quote="Z̃ = (F̃/M + ω²X̃) / (−ω² + jωR/M + S/M). … The imaginary term in the denominator is usually written as "
    "2jωω₀h where h = D/(2ω₀M) is the numerical damping, i.e., the ratio of the actual to the critical damping.",
)
_CORNER = Source(
    cite=_CITE + "chapter 5 (2011), § 5.2.8",
    url=_URL,
    quote="This is at the same time the „eigenfrequency“ or „natural frequency“ with which the mass oscillates when the "
    "damping is negligible. At the angular frequency ω₀, the ground motion X̃ is amplified by a factor ω₀M/R and phase "
    "shifted by π/2.",
)
_SLOW = Source(
    cite=_CITE + "chapter 5 (2011), § 5.3.2, equation 5.26",
    url=_URL,
    quote="At low frequencies and in the absence of an external force, Eq. (5.17) can be simplified to Sz = −Mẍ and "
    "read as follows: A relative displacement −∆z of the seismic mass indicates a ground acceleration "
    "ẍ = (S/M)∆z = ω₀²∆z = (2π/T₀)²∆z",
)
_HALFWAVE = Source(
    cite=_CITE + "chapter 5 (2011), § 5.6.5",
    url=_URL,
    quote="Fig. 5.23 shows the characteristic step responses of second-order high-pass, band-pass, and low-pass filters "
    "with 1/√2 of critical damping. … With the specified damping, the systems are Butterworth filters, and the amplitude "
    "decays to e^(−π) or 4.3% within one half-wave.",
)
_STRING = Source(
    cite=_CITE + "chapter 5 (2011), § 5.3.1",
    url=_URL,
    quote="Its period of oscillation is T = 2π√(ℓ/g) where g is the gravitational acceleration. A mathematical pendulum "
    "of 1 m length has a period of nearly 2 seconds; for a period of 20 seconds the length has to be 100 m.",
)

#: The page's start: a floor of 0.5 s and 5 mm, a mass of 5 s, 0.7 of the critical damping.
_PAGE = engine.Setup()
_OMEGA = 2 * math.pi / 0.5
_OMEGA0 = 2 * math.pi / 5.0


def _z_over_x() -> complex:
    """The source's equation 5.21 without an outer force, its ``Z̃/X̃`` for the page's start."""
    return _OMEGA**2 / complex(_OMEGA0**2 - _OMEGA**2, 2 * _OMEGA * _OMEGA0 * 0.7)


def _swings() -> float:
    """The third turning point of the pen after a jerk of 5 mm over the second, as the page writes them."""
    setup = engine.Setup(shake="hand", damping=math.sqrt(0.5))
    now, written = engine.Moment(), [0.0]
    for _ in range(4000):
        now = engine.advance(setup, now, 1, 5.0)
        written.append(now.written_mm)
    turns = [b for a, b, c in zip(written, written[1:], written[2:], strict=False) if (b - a) * (c - b) < 0]
    return abs(turns[2] / turns[1])


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "shake": "wave",
        "ground_s": 0.5,
        "amplitude_mm": 5.0,
        "own_s": 5.0,
        "damping": 0.7,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="fast",
        unit="mm",
        # 5 mm · 100/√(99² + 14²) = 5.0008 mm: the floor's way, true to two parts in ten thousand.
        expected=lambda: 5.0 * abs(_z_over_x()),
        measured=lambda: engine.figures(_PAGE).written_mm,
        tolerance=1e-9,
        sources=(_EQUATION, _RESPONSE),
        setting=_setting(),
    ),
    Case(
        key="mass",
        unit="mm",
        # Y = X + Z: 5 mm · √(1 + 14²)/√(99² + 14²) … with r = 10 and 2hr = 14: 0.7019 mm.
        expected=lambda: 5.0 * abs(1 + _z_over_x()),
        measured=lambda: engine.figures(_PAGE).mass_mm,
        tolerance=1e-9,
        sources=(_EQUATION, _RESPONSE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="corner",
        unit="",
        # ω₀M/D with h = D/(2ω₀M) = 0.05: 1/(2h) = 10.
        expected=lambda: 1 / (2 * 0.05),
        measured=lambda: engine.figures(engine.Setup(ground_s=5.0, amplitude_mm=1.0, damping=0.05)).paper,
        tolerance=1e-9,
        sources=(_CORNER, _RESPONSE),
        setting=_setting(ground_s=5.0, amplitude_mm=1.0, damping=0.05),
    ),
    Case(
        key="slow",
        unit="m/s²",
        # 10 mm in 10 s: (2π/10)² · 0.01 m = 0.003948 m/s² of the floor; read off the paper as (2π/0.5)²·∆z.
        expected=lambda: (2 * math.pi / 10) ** 2 * 0.01,
        measured=lambda: (
            (2 * math.pi / 0.5) ** 2
            * engine.figures(engine.Setup(ground_s=10.0, amplitude_mm=10.0, own_s=0.5)).written_mm
            / 1000
        ),
        # The source's "at low frequencies": at a twentieth of the own frequency the rest is 5 parts in 100 000.
        tolerance=1e-4,
        sources=(_SLOW,),
        setting=_setting(ground_s=10.0, amplitude_mm=10.0, own_s=0.5),
    ),
    Case(
        key="halfwave",
        unit="",
        expected=lambda: math.exp(-math.pi),
        measured=_swings,
        # The turning points are read at the samples, up to 1 ms beside the true ones.
        tolerance=1e-4,
        sources=(_HALFWAVE,),
        setting=_setting(shake="hand", damping=math.sqrt(0.5)),
    ),
    Case(
        key="string",
        unit="m",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Setup(own_s=2.0)).string_m,
        # The source's "nearly 2 seconds": 1 m takes 2.006 s.
        tolerance=0.01,
        sources=(_STRING,),
        setting=_setting(own_s=2.0),
    ),
)
