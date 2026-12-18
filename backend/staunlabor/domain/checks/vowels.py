"""The talking tubes, checked: the straight tube's lowest resonance against a
closed tube's ``v/(4L)`` with the speed of sound's formula; the same with the
open end's correction (derived: Levine and Schwinger's ``0.6133·r`` added to the
length); Story's MRI tract of [i] and [ɑ] against the formants his own
calculation gives for the same areas; and Arai's plate tubes for i and a
against the formants Hillenbrand et al. measured in 45 men.

The plan's references were written from memory. Fant (1960) and Peterson &
Barney (1952) were not read: the tubes are Arai's plates (2007, Table 1) and
Story's MRI areas (2008, Table I), the vowel chart Hillenbrand et al.'s data
(1995), which repeat Peterson and Barney's study and add [e] and [o]. Chiba and
Kajiyama's book is 1942, not 1941 (Arai; Wikipedia's "Source–filter model").

There is no time loop: the page draws the browser port (``simulate/vowels.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine the port copies, :func:`formants_hz` on the page's tubes. The expected
values are the sources' formulas and figures, never the engine's chain.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vowel_tubes as engine

_URL_STORY = "https://doi.org/10.1121/1.2805683"
_CITE_STORY = (
    "B. H. Story, “Comparison of magnetic resonance imaging-based vocal tract area functions obtained from the same "
    "speaker in 1994 and 2002”, J. Acoust. Soc. Am. 123 (1), 327–335 (2008), author manuscript PMC2377017"
)
_URL_HILLENBRAND = "https://github.com/santiagobarreda/hillenbrand_et_al_1995"
_CITE_HILLENBRAND = (
    "J. Hillenbrand, L. A. Getty, M. J. Clark, K. Wheeler, “Acoustic characteristics of American English vowels”, "
    "J. Acoust. Soc. Am. 97 (5), 3099–3111 (1995), doi:10.1121/1.411872; data file vowdata.ds"
)
_HEADER = "VOWEL GROUP MEAN SD SD/MEAN N MIN MAX MEASURE"

_CLOSED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at one end",
    url="https://en.wikipedia.org/wiki/Acoustic_resonance",
    quote="A closed tube will have approximate resonances of: f = nv/(4L) where “n” here is an odd number (1, 3, "
    "5...). This type of tube produces only odd harmonics and has its fundamental frequency an octave lower than "
    "that of an open cylinder (that is, half the frequency).",
)
_CORRECTED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at one end",
    url="https://en.wikipedia.org/wiki/Acoustic_resonance",
    quote="A more accurate equation considering an end correction is given below: f = nv/(4(L+0.3d)). … where v is "
    "the speed of sound, L is the length of the resonant tube, d is the diameter of the tube",
)
_LEVINE = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="A finite diameter pipe acts acoustically as though it were somewhat longer than its physical length. … The "
    "end correction for ideal cylindrical tubes was calculated to be 0.6133·r by Levine and Schwinger.",
)
_SPEED = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="In addition, we switch to the Celsius temperature θ = T − 273.15 K, which is useful to calculate air "
    "speed in the region near 0 °C (273.15 K). Then, for dry air, … c_air ≈ 331.32 m/s × √(1 + θ/273.15)",
)
_STORY_AREAS = Source(
    cite=f"{_CITE_STORY}, Table I",
    url=_URL_STORY,
    quote="Table I. Area vectors for each vocal tract shape. Each original area function has been segmented to "
    "consist of 44 area sections given in cm²; the length of each section is given by Δ in cm. The glottal end of "
    "each area vector is at section 1 and the lip end at section 44. The total vocal tract length (VTL) in cm is "
    "computed as 44 Δ.",
)
_STORY_FORMANTS = Source(
    cite=f"{_CITE_STORY}, §I.E and Table II",
    url=_URL_STORY,
    quote="Frequency response functions were calculated for each newly obtained area function as well as for the "
    "ten vowels of STH96. This was performed with a frequency-domain technique … that included energy losses due "
    "to yielding walls, viscosity, heat conduction, and radiation. … Table II. … The calculated formant values are "
    "denoted by “C.” … i ɪ e ε æ ʌ ɑ ɔ o ʊ u … F1C 325 413 484 565 810 593 694 557 499 477 314 F2C 2139 2103 "
    "1887 1595 1655 836 942 709 768 789 702",
)
_ARAI = Source(
    cite="T. Arai, “Education system in acoustics of speech production using physical models of the human vocal "
    "tract”, Acoust. Sci. & Tech. 28 (3), 190–201 (2007), §2.3.2 and Table 1",
    url="https://doi.org/10.1250/ast.28.190",
    quote="Each plate is 75 mm × 75 mm × 10 mm. Table 1 shows the diameters of the holes varying based on the "
    "zeroth-order approximation of the radius curves at a 10 mm resolution. … Table 1 Diameters (in mm) for the "
    "five Japanese vowels used in plate-type model. Vowel Index no. from lips 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 "
    "16 /i/ 24 14 12 10 10 10 16 24 32 32 32 32 32 32 12 12 … /a/ 32 28 30 34 38 38 34 30 26 20 14 12 16 26 12 12",
)
_HILL_I = Source(
    cite=_CITE_HILLENBRAND,
    url=_URL_HILLENBRAND,
    quote=f'VOWEL CODES: … iy="heed" … GROUP CODES: m=man … {_HEADER} … iy m 2322.778 136.311 0.059 45 2049 2600 F2',
)
_HILL_A = Source(
    cite=_CITE_HILLENBRAND,
    url=_URL_HILLENBRAND,
    quote=f'VOWEL CODES: … ah="hod" … GROUP CODES: m=man … {_HEADER} … ah m 756.489 62.285 0.082 45 662 963 F1',
)

#: The straight tube as the page's words give it: 17.5 cm long, 2 cm across, in
#: air at 20 °C; the speed of sound by the source's formula, 331.32 m/s at 0 °C.
_L_M = 0.175
_R_M = 0.01
_SPEED_0C = 331.32
#: Levine and Schwinger's end correction, a share of the radius.
_LEVINE_SHARE = 0.6133
_ROOM_C = 20.0
#: Story's tract taken at body temperature: his paper does not say at which.
_BODY_C = 37.0
#: Story's calculated formants (Table II) and Hillenbrand's men's means and
#: standard deviations (vowdata.ds).
_STORY_I_F2 = 2139.0
_STORY_A_F1 = 694.0
_MEN_I_F2, _MEN_I_F2_SD = 2322.778, 136.311
_MEN_A_F1, _MEN_A_F1_SD = 756.489, 62.285


def _speed_hand(celsius: float) -> float:
    return _SPEED_0C * math.sqrt(1 + celsius / 273.15)


def _formant(kind: str, vowel: str, celsius: float, corrected: bool, n: int) -> float:
    """The page's ``n``-th formant of the tube, as the page computes it."""
    tube = engine.preset(kind, vowel)
    return engine.formants_hz(tube, engine.speed_of_sound_m_s(celsius), corrected)[n - 1]


def _setting(kind: str, vowel: str, celsius: float, end: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tube, the air and the open end."""
    return {"kind": kind, "vowel": vowel, "temperature_c": celsius, "end": end}


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="Hz",
        # 331.32 · √(1 + 20/273.15) = 343.235 m/s; over 4 · 0.175 m: 490.34 Hz.
        expected=lambda: _speed_hand(_ROOM_C) / (4 * _L_M),
        measured=lambda: _formant("straight", "a", _ROOM_C, False, 1),
        # The engine's 331.3 m/s at 0 °C against the formula's 331.32: 6.0·10⁻⁵.
        tolerance=1e-4,
        sources=(_CLOSED, _SPEED),
        setting=_setting("straight", "a", _ROOM_C, "ideal"),
    ),
    Case(
        key="end",
        unit="Hz",
        # 343.235 / (4 · (0.175 + 0.6133 · 0.01)) = 343.235/0.72453 = 473.73 Hz.
        expected=lambda: _speed_hand(_ROOM_C) / (4 * (_L_M + _LEVINE_SHARE * _R_M)),
        measured=lambda: _formant("straight", "a", _ROOM_C, True, 1),
        # The speed's 6.0·10⁻⁵ again, less the plug of air against a longer
        # tube, which differ by 3·10⁻⁵ at k·δ = 0.053.
        tolerance=1e-4,
        sources=(_CORRECTED, _LEVINE, _SPEED),
        derived=True,
        setting=_setting("straight", "a", _ROOM_C, "corrected"),
    ),
    Case(
        key="mri_i",
        unit="Hz",
        expected=lambda: _STORY_I_F2,
        measured=lambda: _formant("mri", "i", _BODY_C, True, 2),
        # Story does not say at which speed of sound he computed: 20 °C instead
        # of 37 °C moves this formant by 2.8 %; and his calculation keeps the
        # losses the page leaves out. Allowed: 5 %.
        tolerance=0.05,
        sources=(_STORY_AREAS, _STORY_FORMANTS),
        setting=_setting("mri", "i", _BODY_C, "corrected"),
    ),
    Case(
        key="mri_a",
        unit="Hz",
        expected=lambda: _STORY_A_F1,
        measured=lambda: _formant("mri", "a", _BODY_C, True, 1),
        # As above: 2.8 % for the unknown air, and Story's losses.
        tolerance=0.05,
        sources=(_STORY_AREAS, _STORY_FORMANTS),
        setting=_setting("mri", "a", _BODY_C, "corrected"),
    ),
    Case(
        key="vowel_i",
        unit="Hz",
        expected=lambda: _MEN_I_F2,
        measured=lambda: _formant("plates", "i", _ROOM_C, True, 2),
        # Another speaker, another language: held within two of the 45 men's
        # standard deviations, 2 · 136.311/2322.778 = 11.7 %.
        tolerance=2 * _MEN_I_F2_SD / _MEN_I_F2,
        sources=(_ARAI, _HILL_I),
        setting=_setting("plates", "i", _ROOM_C, "corrected"),
    ),
    Case(
        key="vowel_a",
        unit="Hz",
        expected=lambda: _MEN_A_F1,
        measured=lambda: _formant("plates", "a", _ROOM_C, True, 1),
        # As above: 2 · 62.285/756.489 = 16.5 %.
        tolerance=2 * _MEN_A_F1_SD / _MEN_A_F1,
        sources=(_ARAI, _HILL_A),
        setting=_setting("plates", "a", _ROOM_C, "corrected"),
    ),
)
