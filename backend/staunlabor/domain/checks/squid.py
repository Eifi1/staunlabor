"""Current without a voltage, checked: the field of one flux quantum, against CODATA's; the current a ring with two gaps carries at a
quarter quantum, against the review's interference formula; the largest swing of its voltage, against the same review's
``I₀R``; the frequency under a voltage, against the Josephson constant; the step for a millionth of the Earth's field (derived); and
the current that circles in the ring (derived).

The task named only Wikipedia's "Josephson effect" and "SQUID"; they have the two Josephson equations and the ring in words, but not the
formulas for two gaps without self-induction. Those stand in Granata and Vettoliere's review (arXiv:1505.06887), and in Anlage's lecture notes.
The review's own "486.6 MHz/µV" does not agree with 2e/h, which is exact: 483.6 MHz/µV is what is used.

There is no route: the page asks the port (``simulate/squid.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import squid_ring as engine

_REVIEW = "C. Granata, A. Vettoliere, “Nano Superconducting Quantum Interference device: a powerful tool for nanoscale investigations”"
_REVIEW_URL = "https://arxiv.org/abs/1505.06887"

_QUANTUM = Source(
    cite="NIST, CODATA recommended values 2022, “magnetic flux quantum”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?flxquhs2e",
    quote="magnetic flux quantum … Numerical value 2.067 833 848... x 10⁻¹⁵ Wb … Standard uncertainty (exact)",
)
_FLUX = Source(
    cite="Wikipedia, “Magnetic flux quantum”",
    url="https://en.wikipedia.org/wiki/Magnetic_flux_quantum",
    quote="The magnetic flux through some contour is defined as the magnetic field multiplied by the loop area.",
)
_SUM = Source(
    cite=f"{_REVIEW}, section 1.3, equation 4",
    url=_REVIEW_URL,
    quote="I_c(Φ) = I₁ + I₂ = I₀(sin φ₁ + sin φ₂) = 2I₀ sin φ cos(πΦ/Φ₀)",
)
_NOTES = Source(
    cite="S. Anlage, PHYS 798C, Lecture 24 Summary (University of Maryland, spring 2024), section II",
    url="https://physics.umd.edu/courses/Phys798C/AnlageSpring24/Lecture%2024%20Summary%20Phys798C%20S24.pdf",
    quote="The critical current of the SQUID is a periodic function of flux, repeating every time Φ advances through Φ0. It "
    "ranges in value from 2Ic to zero, periodically as a function of flux in the SQUID loop.",
)
_VOLTAGE = Source(
    cite=f"{_REVIEW}, section 1.3, equation 9",
    url=_REVIEW_URL,
    quote="V(Φ_e, I) = (R/2)·√(I² − [2I₀ cos(πΦ_e/Φ₀)]²)",
)
_SWING = Source(
    cite=f"{_REVIEW}, section 1.3, below equation 10",
    url=_REVIEW_URL,
    quote="The maximum value is obtained for I=2I0, that is ∆VS=I0R.",
)
_TYPICAL = Source(
    cite=f"{_REVIEW}, section 1.3",
    url=_REVIEW_URL,
    quote="considering typical parameters of a dc SQUID (I0=10 µA, R=3 Ω)",
)
_CONSTANT = Source(
    cite="Wikipedia, “Magnetic flux quantum”, § Josephson constant",
    url="https://en.wikipedia.org/wiki/Magnetic_flux_quantum",
    quote="With the 2019 revision of the SI, the Josephson constant has an exact value of K_J = 483597.84841698... GHz⋅V⁻¹.",
)
_SWINGS = Source(
    cite="Wikipedia, “Josephson effect”, § AC Josephson effect",
    url="https://en.wikipedia.org/wiki/Josephson_effect",
    quote="With a fixed voltage V_DC across the junction, the phase will vary linearly with time and the current will be a "
    "sinusoidal AC (alternating current) with amplitude I_c and frequency K_J V_DC.",
)
_EARTH = Source(
    cite="Wikipedia, “Earth's magnetic field”, § Intensity",
    url="https://en.wikipedia.org/wiki/Earth%27s_magnetic_field",
    quote="The 13th International Geomagnetic Reference Field in 2019 recorded approximately 60,000 nT (0.60 G) over Siberia and "
    "30,000 nT (0.30 G) over Brazil",
)
_CIRCLING = Source(
    cite=f"{_REVIEW}, section 1.3",
    url=_REVIEW_URL,
    quote="The circulating current can be expressed as J=(I1-I2)/2.",
)

#: Φ₀ in Wb, by hand from CODATA's digits, and the fields that put a half and a quarter of it through a square millimetre, nT.
_PHI = 2.067833848e-15
_HALF_NT = 1.033916924
_QUARTER_NT = 0.516958462

_AT_HALF = engine.Ring(field_nt=_HALF_NT, area_mm2=1.0, bias_ua=20.0)
_AT_QUARTER = engine.Ring(field_nt=_QUARTER_NT, area_mm2=1.0, bias_ua=10.0)
_AT_NOUGHT = engine.Ring(field_nt=0.0, area_mm2=1.0, bias_ua=20.0)
_FOR_THE_STEP = engine.Ring(field_nt=0.5, area_mm2=1.0, bias_ua=20.0)


def _by_hand_uv(field_nt: float) -> float:
    """Equation 9 at I = 2I₀ = 20 µA, where it is I₀R·|sin(πΦ/Φ₀)|, for a square millimetre."""
    return 30.0 * abs(math.sin(math.pi * field_nt * 1e-15 / _PHI))


def _circling_ua() -> float:
    f = engine.figures(_AT_QUARTER)
    return (f.left_ua - f.right_ua) / 2


def _setting(r: engine.Ring) -> dict[str, float | str]:
    return {"field_nt": r.field_nt, "area_mm2": r.area_mm2, "bias_ua": r.bias_ua}


CASES: tuple[Case, ...] = (
    Case(
        key="quantum",
        unit="nT",
        # Φ₀/A = 2.067833848·10⁻¹⁵ Wb/10⁻⁶ m² = 2.067833848 nT.
        expected=lambda: 2.067833848,
        measured=lambda: engine.figures(_AT_HALF).quantum_nt,
        # CODATA's digits end after the ninth decimal.
        tolerance=1e-9,
        sources=(_QUANTUM, _FLUX),
        setting=_setting(_AT_HALF),
    ),
    Case(
        key="quarter",
        unit="µA",
        # 2 · 10 µA · cos(45°) = 14.14 µA.
        expected=lambda: 20 * math.sqrt(0.5),
        measured=lambda: engine.figures(_AT_QUARTER).critical_ua,
        tolerance=1e-8,
        sources=(_SUM, _NOTES, _TYPICAL),
        setting=_setting(_AT_QUARTER),
    ),
    Case(
        key="swing",
        unit="µV",
        # I₀R = 10 µA · 3 Ω = 30 µV.
        expected=lambda: 30.0,
        measured=lambda: engine.figures(_AT_HALF).voltage_uv - engine.figures(_AT_NOUGHT).voltage_uv,
        tolerance=1e-9,
        sources=(_SWING, _VOLTAGE, _TYPICAL),
        setting=_setting(_AT_HALF),
    ),
    Case(
        key="frequency",
        unit="GHz",
        # 483 597.84841698 GHz/V · 30 µV = 14.508 GHz.
        expected=lambda: 483597.84841698 * 30e-6,
        measured=lambda: engine.figures(_AT_HALF).frequency_ghz,
        tolerance=1e-9,
        sources=(_CONSTANT, _SWINGS),
        setting=_setting(_AT_HALF),
    ),
    Case(
        key="millionth",
        unit="µV",
        # 30 µV · [sin(π · 0.55/2.0678) − sin(π · 0.50/2.0678)] = 22.251 − 20.660 = 1.591 µV.
        expected=lambda: _by_hand_uv(0.55) - _by_hand_uv(0.50),
        measured=lambda: engine.figures(_FOR_THE_STEP).step_uv,
        tolerance=1e-6,
        sources=(_VOLTAGE, _TYPICAL, _EARTH),
        derived=True,
        setting=_setting(_FOR_THE_STEP),
    ),
    Case(
        key="circling",
        unit="µA",
        # sin φ = 10/14.142 = √½, so φ = 45°; the gaps' phases are 90° and 0°: 10 µA and nothing, half their difference is 5 µA.
        expected=lambda: 5.0,
        measured=_circling_ua,
        tolerance=1e-6,
        sources=(_CIRCLING, _SUM),
        derived=True,
        setting=_setting(_AT_QUARTER),
    ),
)
