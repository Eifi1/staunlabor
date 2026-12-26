"""The aerial, checked: half a wavelength at 100 MHz; the resistance and the reactance of a rod of exactly half a wave, 73.1 Ω and
twice the quarter-wave monopole's 21.25 Ω; a tenth of a wave against the short rod's ``20π²(ℓ/λ)²``; the length that resonates
against the trade's ``143/f``; and what a coil's wire costs on that short rod (derived).

Found on the way: Wikipedia's "Monopole antenna" gives the quarter wave's reactance as ``η/4π·[2Si(π/2) − ½Si(π)]``, which is 54 Ω,
not the 21.25 Ω it prints beside it. Its own formula (2) gives ``η/8π·Si(2π) = 21.26 Ω``. The number is used here, not the bracket.

There is no time loop: the page draws the browser port (``simulate/antenna.ts``), held to this engine by ``simulate/cases``. The
expected values are worked from the sources' numbers, never from the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dipole_antenna as engine

_URL_DIPOLE = "https://en.wikipedia.org/wiki/Dipole_antenna"
_URL_MONOPOLE = "https://en.wikipedia.org/wiki/Monopole_antenna"
_URL_RADIATION = "https://en.wikipedia.org/wiki/Radiation_resistance"

_HALF = Source(
    cite="Wikipedia, “Dipole antenna”, §Impedance of dipoles of various lengths",
    url=_URL_DIPOLE,
    quote="A true half-wave dipole is one half of the wavelength λ in length, where λ = c/f in free space. Such a dipole has a "
    "feedpoint impedance consisting of 73 Ω resistance and +43 Ω reactance, thus presenting a slightly inductive reactance.",
)
_FM = Source(
    cite="Wikipedia, “FM broadcast band”",
    url="https://en.wikipedia.org/wiki/FM_broadcast_band",
    quote="In Europe and Africa (defined as International Telecommunication Union (ITU) region 1) and in Australia and New "
    "Zealand, it spans from 87.5 to 108 megahertz (MHz)",
)
_RADIATED = Source(
    cite="Wikipedia, “Dipole antenna”, §Half-wave dipole",
    url=_URL_DIPOLE,
    quote="the real part of the driving point impedance can also be written in terms of the cosine integral, obtaining the same "
    "result: R_radiation = ζ₀/(4π) Cin(2π) = ζ₀/(4π) ∫₀^{2π} (1 − cos θ)/θ dθ ≈ 73.1 Ω .",
)
_QUARTER = Source(
    cite="Wikipedia, “Monopole antenna”, §End effects",
    url=_URL_MONOPOLE,
    quote="a thin monopole exactly one-quarter free space wavelength long, h = .25λ, fed at bottom, has an inductive input "
    "impedance of … 36.54 + j21.25 ohms",
)
_TWICE = Source(
    cite="Wikipedia, “Monopole antenna”, §Input impedance",
    url=_URL_MONOPOLE,
    quote="Over a perfectly conducting infinite ground plane, the input impedance of a monopole is half that of a center-fed "
    "dipole twice the length.",
)
_SHORT = Source(
    cite="Wikipedia, “Radiation resistance”, the table: a short dipole of length λ/50 < ℓ < λ/10",
    url=_URL_RADIATION,
    quote="20π²(ℓ/λ)²",
)
_CUT = Source(
    cite="Wikipedia, “Dipole antenna”, §Impedance of dipoles of various lengths",
    url=_URL_DIPOLE,
    quote="For a typical k of about 0.95, the above formula for the corrected antenna length can be written, for a length in "
    "meters as 143/f, … where f is the frequency in megahertz.",
)
_REACTANCE = Source(
    cite="Wikipedia, “Monopole antenna”, §Input impedance, for rods up to a quarter wave high, h, of radius b",
    url=_URL_MONOPOLE,
    quote="X_R = −(60/kh)(ln(h/b) − 1)",
)
_EFFICIENCY = Source(
    cite="Wikipedia, “Radiation resistance”, §Radiation resistance and loss resistance",
    url=_URL_RADIATION,
    quote="The ratio of the radiation resistance to the total feedpoint impedance is equal to the efficiency (η) of the antenna.",
)
_QUALITY = Source(
    cite="Wikipedia, “Inductor”, §Q factor",
    url="https://en.wikipedia.org/wiki/Inductor",
    quote="The quality factor (or Q) of an inductor is the ratio of its inductive reactance to its resistance at a given "
    "frequency, and is a measure of its efficiency.",
)

#: The sources' numbers, written out again by hand.
_C = 299_792_458.0
_FREQUENCY = 100.0
_WAVE_M = _C / 1e8
_TENTH_M = _WAVE_M / 10


def _cosine_integral(steps: int = 2000) -> float:
    """``∫₀^{2π} (1 − cos θ)/θ dθ`` by Simpson's rule; the integrand is naught at 0."""
    h = 2 * math.pi / steps
    total = 0.0
    for k in range(1, steps + 1):
        weight = 1 if k == steps else 4 if k % 2 else 2
        total += weight * (1 - math.cos(k * h)) / (k * h)
    return total * h / 3


def _coil_heat() -> float:
    """``R_c/(R + R_c)`` of a tenth of a wave: ``R = 20π²·0.01``, the reactance twice the source's for ``h = λ/20`` and
    ``b = λ/2000``, the coil's wire a hundredth of it."""
    radiation = 20 * math.pi**2 * 0.1**2
    reactance = 2 * 60 / (2 * math.pi / 20) * (math.log(100) - 1)
    wire = reactance / 100
    return wire / (radiation + wire)


def _figures(length_m: float, coil: bool = False) -> engine.AntennaFigures:
    return engine.figures(engine.Setup(_FREQUENCY, length_m, coil))


def _setting(length_m: float, coil: str = "off") -> dict[str, float | str]:
    return {"frequency_mhz": _FREQUENCY, "length_m": length_m, "coil": coil}


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="m",
        # 299,792,458 m/s over 100 MHz, halved: 1.499 m.
        expected=lambda: _WAVE_M / 2,
        measured=lambda: _figures(_WAVE_M / 2).half_m,
        tolerance=1e-12,
        sources=(_HALF, _FM),
        setting=_setting(_WAVE_M / 2),
    ),
    Case(
        key="resistance",
        unit="Ω",
        # 376.73/(4π) · 2.4377 = 73.08 Ω, the integral by Simpson's rule.
        expected=lambda: 376.730313668 / (4 * math.pi) * _cosine_integral(),
        measured=lambda: _figures(_WAVE_M / 2).radiation_ohm or 0.0,
        tolerance=1e-8,
        sources=(_RADIATED,),
        setting=_setting(_WAVE_M / 2),
    ),
    Case(
        key="reactance",
        unit="Ω",
        # Twice the quarter-wave monopole's 21.25 Ω.
        expected=lambda: 2 * 21.25,
        measured=lambda: _figures(_WAVE_M / 2).reactance_ohm or 0.0,
        # The source rounds to a hundredth of an ohm; the rod's thickness counts for nothing at just half a wave.
        tolerance=1e-3,
        sources=(_QUARTER, _TWICE),
        setting=_setting(_WAVE_M / 2),
    ),
    Case(
        key="short",
        unit="Ω",
        # 20π² · 0.01 = 1.974 Ω.
        expected=lambda: 20 * math.pi**2 * 0.1**2,
        measured=lambda: _figures(_TENTH_M).radiation_ohm or 0.0,
        # The source takes the current as falling evenly to the ends, the engine as a piece of a sine: 1.3 % more.
        tolerance=0.02,
        sources=(_SHORT,),
        setting=_setting(_TENTH_M),
    ),
    Case(
        key="cut",
        unit="m",
        # 143/100 = 1.43 m.
        expected=lambda: 143 / _FREQUENCY,
        measured=lambda: _figures(143 / _FREQUENCY).resonant_m,
        # The rule is for a typical thickness, k about 0.95; this rod, a thousandth of the wave thick, comes to 0.96.
        tolerance=0.01,
        sources=(_CUT,),
        setting=_setting(143 / _FREQUENCY),
    ),
    Case(
        key="coil",
        unit="",
        # R = 1.974 Ω, X = 120/0.31416 · 3.605 = 1377 Ω, the wire 13.77 Ω: 0.8746.
        expected=_coil_heat,
        measured=lambda: _figures(_TENTH_M, coil=True).heat,
        # Both of the sources' formulas are approximations for short rods; the engine's X is 1326 Ω.
        tolerance=0.01,
        sources=(_SHORT, _REACTANCE, _TWICE, _QUALITY, _EFFICIENCY),
        derived=True,
        setting=_setting(_TENTH_M, "on"),
    ),
)
