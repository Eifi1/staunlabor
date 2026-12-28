"""The sea in the shell, checked: Helmholtz's formula for a short cup nearly shut; a long, slender shell held wide open, whose
second tone is the octave of its first; a long tube shut at one end; the threshold in quiet at 1 kHz; what a cup does to a
tone of 500 Hz, worked out once more with real numbers in place of complex ones (derived); and a room without noise, in which
nothing is heard.

The task named the Wikipedia articles "Seashell resonance" and "Helmholtz resonance". The first has no formula; the second
calls a shell a Helmholtz resonator, which holds for its lowest tone at most. No measured spectrum of a shell held to an ear
was found. What is measured here is the engine's :func:`figures`, :func:`tones`, :func:`bands` and :func:`boost_db`, the
numbers the page shows; the expected values are worked out here from the sources' formulas.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shell_resonance as engine

_URL_HELMHOLTZ = "https://en.wikipedia.org/wiki/Helmholtz_resonance"
_URL_TUBES = "https://en.wikipedia.org/wiki/Acoustic_resonance"
_THEORY = (
    "N. H. Fletcher, L. C. L. Hollenberg, J. Smith, A. Z. Tarnopolsky, J. Wolfe, “Vocal tract resonances and the sound of "
    "the Australian didjeridu (yidaki) II. Theory”, J. Acoust. Soc. Am. 119 (2006) 1205–1213"
)
_URL_THEORY = "https://www.phys.unsw.edu.au/jw/reprints/Fletcheretal.pdf"
_LIVE = "J. Phelan, “Why do seashells sound like the ocean?”, Live Science (2011, rewritten 2022)"
_URL_LIVE = "https://www.livescience.com/33041-why-do-seashells-sound-like-the-ocean.html"

_HELMHOLTZ = Source(
    cite="Wikipedia, “Helmholtz resonance”, §Resonant frequency",
    url=_URL_HELMHOLTZ,
    quote="f_H = (v/2π) √(A/(V_0 L_eq)) … L_eq is the equivalent length of the neck with end correction, which can be "
    "calculated as: L_eq = L_n + 0.3 D, where L_n is the actual length of the neck and D is the hydraulic diameter of the neck",
)
_CONE = Source(
    cite="Wikipedia, “Acoustic resonance”, §Cones",
    url=_URL_TUBES,
    quote="In other words, a complete conical pipe behaves approximately like an open cylindrical pipe of the same length, "
    "and to first order the behaviour does not change if the complete cone is replaced by a closed frustum of that cone.",
)
_HORN = Source(
    cite="S. K. Rath, P. C. Naik, “A study on acoustics of conch shell”, Current Science 97 (2009) 521–528, p. 521",
    url="https://www.currentscience.ac.in/Volumes/97/04/0521.pdf",
    quote="It turns out that a coiled tunnel in structure, the conch shell cavity, effectively behaves as a straight "
    "conical horn and hence the theory of propagation of sound in conical horns has been applied to this case.",
)
_CLOSED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Closed at one end",
    url=_URL_TUBES,
    quote="A more accurate equation considering an end correction is given below: f = nv/(4(L+0.3d)). … where v is the speed "
    "of sound, L is the length of the resonant tube, d is the diameter of the tube, f is the resonant sound frequency",
)
_QUIET = Source(
    cite="T. Painter, A. Spanias, “Perceptual coding of digital audio”, Proc. IEEE 88(4), 451–515 (2000), §II-A, eq. (1)",
    url="https://doi.org/10.1109/5.842996",
    quote="The quiet (absolute) threshold is well approximated [46] by the nonlinear function T_q(f) = "
    "3.64(f/1000)^−0.8 − 6.5e^(−0.6(f/1000−3.3)²) + 10^−3(f/1000)⁴ (dB SPL) which is representative of a young "
    "listener with acute hearing.",
)
_WALLS = Source(
    cite=f"{_THEORY}, eqs. (3) and (4)",
    url=_URL_THEORY,
    quote="Z11 = Z22 = −jZ0 cot kL … where Z0 = 4ρc/πd² is the characteristic impedance of the tube, assumed to have "
    "diameter d, and k ≈ ω/c − jα. … α ≈ 10⁻⁵ β ω^(1/2)/d in SI units. The numerical parameter β is about 2.4 for "
    "perfectly smooth walls",
)
_END = Source(
    cite=f"{_THEORY}, eq. (6)",
    url=_URL_THEORY,
    quote="ZR ≈ 7×10⁻⁴ω² + 0.5j ω/d2 if kd2 ≪ 1, ≈ ρc/A2 ≈ 500/d2² if kd2 ≫ 1 in SI units.",
)
_SILENT = Source(
    cite=f"{_LIVE}: T. Cox, University of Salford",
    url=_URL_LIVE,
    quote="If I go into Salford University's anechoic chamber, which is a completely silent room, I'd hear nothing, because "
    "there is no ambient sound",
)
_CHAMBER = Source(
    cite="Wikipedia, “Sound pressure”, §Examples of sound pressure",
    url="https://en.wikipedia.org/wiki/Sound_pressure",
    quote="Anechoic chamber, University of Salford, A-weighted: … −12.4",
)

_SOUND = 343.0
_AIR = 1.2
#: The hole in the first and the third case, m²; a hole's width follows from its area.
_NARROW, _WIDE = 0.5e-4, 6e-4


def _across(area_m2: float) -> float:
    return 2 * math.sqrt(area_m2 / math.pi)


def _helmholtz_hz() -> float:
    """5 cm deep, 7 cm wide, a hole of 0.5 cm² and 3 mm depth, 0.3 diameters added at each of its two ends."""
    volume = math.pi * 0.07**2 / 4 * 0.05
    return _SOUND / math.tau * math.sqrt(_NARROW / (volume * (0.003 + 2 * 0.3 * _across(_NARROW))))


def _by_hand_db() -> float:
    """The cup of 10 cm and 7 cm with 3 cm² open, at 500 Hz: real and imaginary parts kept apart, the tangent of a complex
    number by its double angle."""
    omega, width, area = math.tau * 500, 0.07, math.pi * 0.07**2 / 4
    turned, lost = omega / _SOUND * 0.10, 1e-5 * 2.4 * math.sqrt(omega) / width * 0.10
    below = math.cos(2 * turned) + math.cosh(2 * lost)
    # j·tan(a − jb) = (sinh 2b + j·sin 2a)/(cos 2a + cosh 2b); the skin takes a tenth, a quarter of which counts.
    real = area / (_AIR * _SOUND) * (math.sinh(2 * lost) / below + 0.10 / 4)
    imaginary = area / (_AIR * _SOUND) * math.sin(2 * turned) / below
    across = _across(3e-4)
    mass, wide = 0.5 * omega / across, 500 / across**2
    resistance = wide * mass**2 / (mass**2 + wide**2)
    reactance = _AIR * omega * 0.003 / 3e-4 + mass + mass * wide**2 / (mass**2 + wide**2)
    first = 1 + real * resistance - imaginary * reactance
    second = real * reactance + imaginary * resistance
    return -10 * math.log10(first**2 + second**2)


def _setting(**changed: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "vessel": "shell",
        "length_cm": 45.0,
        "mouth_cm": 4.5,
        "opening_cm2": 3.0,
        "skin_percent": 10.0,
        "room_db": 40.0,
    }
    return {**page, **changed}


def _second_over_first() -> float:
    first, second, *_ = engine.tones(engine.Held(length_cm=60, mouth_cm=3, opening_cm2=6))
    return second.hz / first.hz


CASES: tuple[Case, ...] = (
    Case(
        key="helmholtz",
        unit="Hz",
        expected=_helmholtz_hz,
        measured=lambda: engine.figures(engine.Held("cup", 5, 7, 0.5)).lowest_hz,
        # The formula takes the cup's air as one spring; the page lets the sound run through it, and adds a little more at the ends.
        tolerance=0.05,
        sources=(_HELMHOLTZ,),
        setting=_setting(vessel="cup", length_cm=5.0, mouth_cm=7.0, opening_cm2=0.5),
        derived=True,
    ),
    Case(
        key="octave",
        unit="",
        # An open pipe has 1, 2, 3 …
        expected=lambda: 2.0,
        measured=_second_over_first,
        # "Approximately": the hole is a little narrower than the mouth.
        tolerance=0.03,
        sources=(_CONE, _HORN),
        setting=_setting(length_cm=60.0, mouth_cm=3.0, opening_cm2=6.0),
    ),
    Case(
        key="quarter",
        unit="Hz",
        expected=lambda: _SOUND / (4 * (0.60 + 0.3 * 0.03)),
        measured=lambda: engine.figures(engine.Held("cup", 60, 3, 6)).lowest_hz,
        # As above: the hole takes up 6 of the tube's 7.1 cm² and has a depth.
        tolerance=0.04,
        sources=(_CLOSED,),
        setting=_setting(vessel="cup", length_cm=60.0, mouth_cm=3.0, opening_cm2=6.0),
    ),
    Case(
        key="threshold",
        unit="dB",
        expected=lambda: 3.64 - 6.5 * math.exp(-0.6 * 2.3**2) + 0.001,
        measured=lambda: next(band.quiet_db for band in engine.bands(engine.Held()) if band.hz == 1000),
        # The same formula.
        tolerance=1e-9,
        sources=(_QUIET,),
        setting=_setting(),
    ),
    Case(
        key="by_hand",
        unit="dB",
        expected=_by_hand_db,
        measured=lambda: engine.boost_db(engine.Held("cup", 10, 7, 3), 500),
        # The same model by another way: rounding only.
        tolerance=1e-6,
        sources=(_WALLS, _END),
        setting=_setting(vessel="cup", length_cm=10.0, mouth_cm=7.0),
        derived=True,
    ),
    Case(
        key="silent",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(engine.figures(engine.Held(room_db=-12.4)).heard),
        # A count.
        tolerance=1e-9,
        sources=(_SILENT, _CHAMBER),
        setting=_setting(room_db=-12.4),
    ),
)
