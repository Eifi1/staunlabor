"""The echo tube, checked: the echo's delay on a hot day against the speed of
sound's formula (derived: there and back); the walls' damping against
Kirchhoff's formula as Rienstra and Hirschberg give it, with their numbers for
air; the open end's loss and end correction at a low tone against Levine and
Schwinger's limits, ``1 − |R| = (ka)²/2`` and ``0.6133·a``; the first cross
mode's cut-off against ``j′₁₁·c/(2πa)``; and the page's echo at 250 Hz, the
walls' and the open end's losses added (derived).

The task's references were written from memory. Kirchhoff's formula is read in
Rienstra and Hirschberg's lecture notes (its form ``(L_p/(2Ac))·√(πfν)·
(1 + (γ − 1)/√(ν/a))``, and ``k − k₀ = ¼(1 − i)…`` for the slowing); Levine and
Schwinger's paper was not read, its limits are read in Silva et al. (2009),
who fitted the formula the engine uses to its values, and in Wikipedia's "End
correction"; Rienstra and Hirschberg give the end correction as 0.6127, not
0.6133. The cut-off ``1.841·c/(π·d)`` holds (``j′₁₁ = 1.84118``).

There is no time loop: the page draws the browser port (``simulate/echo.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine the port copies: :func:`delay_s`, :func:`wall_np_m`,
:func:`end_reflection`, :func:`end_correction_m`, :func:`cutoff_hz` and
:func:`figures`. The expected values are the sources' formulas and numbers
worked by hand, never the engine's constants.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import echo_tube as engine

_URL_SPEED = "https://en.wikipedia.org/wiki/Speed_of_sound"
_URL_RH = "https://www.win.tue.nl/~sjoerdr/papers/boek.pdf"
_RH = (
    "S. W. Rienstra and A. Hirschberg, “An Introduction to Acoustics”, Eindhoven University of Technology "
    "(the authors' edition of 6 September 2026)"
)
_URL_SILVA = "https://doi.org/10.1016/j.jsv.2008.11.008"
_SILVA = (
    "F. Silva, Ph. Guillemain, J. Kergomard, B. Mallaroni and A. N. Norris, “Approximation formulae for the acoustic "
    "radiation impedance of a cylindrical pipe”, J. Sound Vib. 322 (2009) 255–263 (read in the authors' preprint, "
    "arXiv:0811.3625)"
)

_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url=_URL_SPEED,
    quote="In addition, we switch to the Celsius temperature θ = T − 273.15 K, which is useful to calculate air speed "
    "in the region near 0 °C (273.15 K). Then, for dry air, … c_air ≈ 331.32 m/s × √(1 + θ/273.15)",
)
_SOUND_20 = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air, Tables",
    url=_URL_SPEED,
    quote="T20 is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s (= 1126.0 ft/s = 1236 km/h = 767.8 mph "
    "= 667.2 kn);",
)
_KIRCHHOFF = Source(
    cite=f"{_RH}, §2.1, pp. 12–13, Eq. (2.13) (the formula transcribed from the page)",
    url=_URL_RH,
    quote="In the presence of walls the viscous dissipation and thermal conduction will result into a significant "
    "attenuation of the waves over quite short distances. The amplitude of a plane wave travelling along a tube of "
    "cross-sectional surface area A and perimeter Lp will decrease with the distance x along the tube following an "
    "exponential factor e^(−αx), where the damping coefficient α is given at reasonably high frequencies "
    "(A/Lp ≫ √(ν/ω) but ω√A/c0 < 1) by [185]: α = (Lp/(2Ac))·√(πfν)·(1 + (γ − 1)/√(ν/a)). (2.13) (This equation "
    "will be derived in section 4.5.) For air γ = CP/CV = 1.4 while ν/a = 0.72.",
)
_AIR = Source(
    cite=f"{_RH}, §2.1, p. 12",
    url=_URL_RH,
    quote="For air ν = 1.5·10⁻⁵ m²/s so that for f = 1kHz we have Re_t = 4·10⁷.",
)
_SLOWER = Source(
    cite=f"{_RH}, §4.5.3, p. 95, Eq. (4.80) (the formula transcribed from the page)",
    url=_URL_RH,
    quote="Expanding this expression for small δT and δV (using the fact that δV/δT = √Pr = O(1)) and retaining the "
    "first order term, we obtain the result of Kirchhoff k − k0 = ¼(1 − i)(Lp/A)δV k0 (1 + (γ − 1)δT/δV), (4.80) "
    "which corresponds to equation (2.13).",
)
_LOW = Source(
    cite=f"{_SILVA}, §3.1",
    url=_URL_SILVA,
    quote="The first requirement on the reflection coefficient is satisfaction of the following asymptotic forms in "
    "the low frequency domain: |R|(ω → 0) = 1 − β(ka)² + o(ka)² with β = 1/2 for the unflanged case, 1 for the "
    "flanged case, … Concerning the length correction as defined in Eq. (2), it becomes: L/a(ω → 0) = η = 0.6133 "
    "for the unflanged case, 0.8216 for the flanged case, these static values being the ones given by [1] and [4].",
)
_MODEL = Source(
    cite=f"{_SILVA}, §4.1 and Table 1",
    url=_URL_SILVA,
    quote="The value of A leads to the following expression: R(ω) = −(1 − jka/α)^−(ν+1). … Unflanged case β = 1/2, "
    "η = 0.6133 … α = 1.2266, ν = 0.504 … This table summarises the results for the approximate radiation models "
    "corresponding to time dependency exp(−jωt). For the opposite convention exp(+jωt), complex conjugation of the "
    "expressions is needed.",
)
_END = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="A finite diameter pipe acts acoustically as though it were somewhat longer than its physical length. … "
    "The end correction for ideal cylindrical tubes was calculated to be 0.6133⋅r by Levine and Schwinger.",
)
_MODES = Source(
    cite=f"{_RH}, §7.2, pp. 181–183, Eqs. (7.18) and (7.20)",
    url=_URL_RH,
    quote="All others are greater, the smallest being given by j′11 = 1.84118··· . … we can say that a mode "
    "propagates or decays exponentially depending on the frequency being lower or higher than the cut-off or "
    "resonance frequency fc = j′mµ c0/(2πa). (7.18) … The axial group velocity (C.21) of a cut-on mode is given by "
    "vg = (dkmµ/dω)⁻¹ = kmµ/ω. (7.20)",
)
_TE11 = Source(
    cite="Wikipedia, “Cutoff frequency”, §Waveguides",
    url="https://en.wikipedia.org/wiki/Cutoff_frequency",
    quote="The dominant mode TE11 cutoff frequency is given by ω_c = c χ11/r = c 1.8412/r",
)

#: The page's tube, 50 m long and 40 cm across, at 20 °C, and the narrowest the
#: page allows, 5 cm, for the low tone.
_PAGE = engine.Tube()
_NARROW = replace(_PAGE, diameter_m=0.05)
#: Written out again from the sources: the speed of sound's formula and its
#: table at 20 °C; Rienstra and Hirschberg's air; Levine and Schwinger's limits;
#: Silva et al.'s fit; the first zero of J₁′.
_SPEED_0C = 331.32
_SOUND_20_M_S = 343.2
_NU = 1.5e-5
_GAMMA = 1.4
_PR = 0.72
_BETA = 0.5
_ETA = 0.6133
_FIT_ALPHA = 1.2266
_FIT_NU = 0.504
_J11 = 1.84118
#: A hot summer's day; the low tone; the walls' frequency; the page's chosen one.
_HOT_C = 30.0
_LOW_HZ = 50.0
_WALL_HZ = 1000.0
_CHOSEN_HZ = engine.CHOSEN_HZ


def _ka(tube: engine.Tube, hz: float) -> float:
    return 2 * math.pi * hz / _SOUND_20_M_S * tube.diameter_m / 2


def _delay_hand_s() -> float:
    """There and back at ``331.32·√(1 + θ/273.15)``."""
    return 2 * _PAGE.length_m / (_SPEED_0C * math.sqrt(1 + _HOT_C / 273.15))


def _wall_hand_np_m(tube: engine.Tube, hz: float) -> float:
    """``(L_p/(2Ac))·√(πfν)·(1 + (γ − 1)/√Pr)``, ``L_p/A = 2/a`` for a round tube."""
    a = tube.diameter_m / 2
    perimeter_over_area = 2 / a
    return (
        perimeter_over_area / (2 * _SOUND_20_M_S) * math.sqrt(math.pi * hz * _NU) * (1 + (_GAMMA - 1) / math.sqrt(_PR))
    )


def _fit_size(ka: float) -> float:
    """Silva et al.'s ``|R| = |1 − j·ka/α|^(−(ν + 1))``."""
    return (1 + (ka / _FIT_ALPHA) ** 2) ** (-(_FIT_NU + 1) / 2)


def _damping_hand_db() -> float:
    """The plane wave's echo at 250 Hz: the walls over 2L, ``8.686·α·2L`` dB,
    and the open end's ``−20·log₁₀|R|``."""
    walls = 20 / math.log(10) * _wall_hand_np_m(_PAGE, _CHOSEN_HZ) * 2 * _PAGE.length_m
    return walls - 20 * math.log10(_fit_size(_ka(_PAGE, _CHOSEN_HZ)))


def _setting(tube: engine.Tube, hz: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tube, the air and the chosen frequency."""
    return {"length_m": tube.length_m, "diameter_m": tube.diameter_m, "air_c": tube.air_c, "hz": hz}


CASES: tuple[Case, ...] = (
    Case(
        key="delay",
        unit="s",
        # 100 m at 349.04 m/s: 0.28650 s.
        expected=_delay_hand_s,
        measured=lambda: engine.delay_s(replace(_PAGE, air_c=_HOT_C)),
        # The engine's 331.3 m/s at 0 °C against the formula's 331.32: 6.0·10⁻⁵.
        tolerance=1e-4,
        sources=(_SPEED,),
        derived=True,
        setting=_setting(replace(_PAGE, air_c=_HOT_C), _CHOSEN_HZ),
    ),
    Case(
        key="wall",
        unit="Np/m",
        # (1/(0.2·343.2))·√(π·1000·1.5·10⁻⁵)·(1 + 0.4/√0.72) = 4.6535·10⁻³.
        expected=lambda: _wall_hand_np_m(_PAGE, _WALL_HZ),
        measured=lambda: engine.wall_np_m(_PAGE, _WALL_HZ),
        # The engine's 343.21 m/s against the table's 343.2: 4.3·10⁻⁵.
        tolerance=1e-4,
        sources=(_KIRCHHOFF, _AIR, _SLOWER, _SOUND_20),
        setting=_setting(_PAGE, _WALL_HZ),
    ),
    Case(
        key="reflection",
        unit="",
        # ka = 2π·50/343.2·0.025 = 0.02289: (ka)²/2 = 2.619·10⁻⁴.
        expected=lambda: _BETA * _ka(_NARROW, _LOW_HZ) ** 2,
        measured=lambda: 1 - abs(engine.end_reflection(_NARROW, _LOW_HZ)),
        # The fit's own β, (ν + 1)/(2α²) = 0.49982, 3.6·10⁻⁴ short of ½; the next
        # term, of order (ka)⁴, 3.1·10⁻⁴; the speed of sound, 8.5·10⁻⁵: 7.5·10⁻⁴ in all.
        tolerance=1e-3,
        sources=(_LOW, _MODEL),
        setting=_setting(_NARROW, _LOW_HZ),
    ),
    Case(
        key="end",
        unit="m",
        # 0.6133 · 0.025 m = 15.33 mm.
        expected=lambda: _ETA * _NARROW.diameter_m / 2,
        measured=lambda: engine.end_correction_m(_NARROW, _LOW_HZ),
        # The fit's (ν + 1)/(2α) = 0.61308, 3.6·10⁻⁴ short of 0.6133; at 50 Hz the
        # arc tangent's bend, 1.2·10⁻⁴: 4.8·10⁻⁴ in all.
        tolerance=1e-3,
        sources=(_LOW, _END, _MODEL),
        setting=_setting(_NARROW, _LOW_HZ),
    ),
    Case(
        key="cutoff",
        unit="Hz",
        # 1.84118 · 343.2/(2π · 0.2) = 502.84 Hz.
        expected=lambda: _J11 * _SOUND_20_M_S / (2 * math.pi * _PAGE.diameter_m / 2),
        measured=lambda: engine.cutoff_hz(_PAGE),
        # The speed of sound, 4.3·10⁻⁵; the zero, which the engine finds to the
        # last bit, against the source's six figures: 2·10⁻⁶.
        tolerance=1e-4,
        sources=(_MODES, _TE11, _SOUND_20),
        setting=_setting(_PAGE, 600.0),
    ),
    Case(
        key="damping",
        unit="dB",
        # The walls 2.02 dB, the open end 2.89 dB: 4.91 dB.
        expected=_damping_hand_db,
        measured=lambda: engine.figures(_PAGE, _CHOSEN_HZ).plane_db,
        # The speed of sound, in both shares: 5.8·10⁻⁵.
        tolerance=1e-4,
        sources=(_KIRCHHOFF, _MODEL, _SOUND_20),
        derived=True,
        setting=_setting(_PAGE, _CHOSEN_HZ),
    ),
)
