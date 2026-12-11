"""The plucked string, checked: the open string's tone against Mersenne's laws;
two thirds of it a fifth higher, against the same laws and the fifth's 3 : 2;
a harmonic's swing against the plucked string's Fourier coefficient; plucked in
the middle, the even harmonics missing, as Young's law says; the string after
half a period, the triangle mirrored (derived from d'Alembert's formula and
the parallelogram the source draws); and the drawn string, d'Alembert's
closed form, against the source's series of harmonics summed by hand.

The plan's references were written from memory and held: the coefficient
``aₙ = 2hL²/(n²π²·p(L − p))·sin(nπp/L)`` is Russell's ``Aₙ`` with ``d = p``;
Young's law is quoted as Helmholtz gives it (Ellis's translation), citing
Young's paper in the Philosophical Transactions of 1800, which was not read;
Mersenne's laws as Wikipedia gives them.

There is no time loop: the page draws the browser port
(``simulate/pluck.ts``), held to this engine by ``engine-cases.json``, and
what is measured here is the engine the port copies: :func:`fundamental_hz`,
:func:`swing_m` and :func:`place_m`, through which :func:`corners` draws.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import plucked_string as engine

_URL_STRING = "https://en.wikipedia.org/wiki/String_vibration"
_URL_RUSSELL = "https://www.acs.psu.edu/drussell/Demos/Pluck-Fourier/Pluck-Fourier.html"
_CITE_RUSSELL = "D. A. Russell, “The Plucked Fixed-Fixed String”, Acoustics and Vibration Animations, Penn State"

_SPEED = Source(
    cite="Wikipedia, “String vibration”, §Wave",
    url=_URL_STRING,
    quote="The velocity of propagation of a wave in a string (v) is proportional to the square root of the force of "
    "tension of the string (T) and inversely proportional to the square root of the linear density (μ) of the "
    "string: v = √(T/μ).",
)
_MERSENNE = Source(
    cite="Wikipedia, “String vibration”, §Frequency of the wave",
    url=_URL_STRING,
    quote="If the length of the string is L, the fundamental harmonic is the one produced by the vibration whose "
    "nodes are the two ends of the string, so L is half of the wavelength of the fundamental harmonic. Hence one "
    "obtains Mersenne's laws: f = v/(2L) = (1/(2L))√(T/μ)",
)
_LENGTH = Source(
    cite="Wikipedia, “Mersenne's laws”, §Equations",
    url="https://en.wikipedia.org/wiki/Mersenne%27s_laws",
    quote="The natural frequency is: a) Inversely proportional to the length of the string (the law of Pythagoras), "
    "… Thus, for example, all other properties of the string being equal, to make the note one octave higher (2/1) "
    "one would need either to decrease its length by half (1/2), to increase the tension to the square (4), or to "
    "decrease its mass per length by the inverse square (1/4).",
)
_FIFTH = Source(
    cite="Wikipedia, “Perfect fifth”, the lead",
    url="https://en.wikipedia.org/wiki/Perfect_fifth",
    quote="In Western music theory, a perfect fifth (abbreviated P5) is a musical interval corresponding to a pair "
    "of pitches with a frequency ratio of 3:2, or very nearly so.",
)
_COEFFICIENTS = Source(
    cite=f"{_CITE_RUSSELL}, §Initial Conditions for the Plucked String",
    url=_URL_RUSSELL,
    quote="When a string is plucked, it is pulled aside to a transverse distance h at a distance d from one end, "
    "and then released from rest. The initial shape of the string will be triangular comprised of two straight line "
    "segments. … A_n = (2h/(n²π²)) (L²/(d(L − d))) sin(dnπ/L) … Because of the sin(dnπ/L) term, the coefficients "
    "A_n will be zero when n is an integer multiple of L/d.",
)
_YOUNG = Source(
    cite="H. Helmholtz, On the Sensations of Tone, transl. A. J. Ellis (2nd English ed., 1885; 1912 printing), "
    "Ch. IV, citing T. Young, Philosophical Transactions 1800",
    url="https://www.saltire.com/helmholtz/dev/Chapter4.html",
    quote="Thomas Young first shewed that when a string is plucked or struck, or, as we may add, bowed at any point "
    "in its length which is the node of any of its so-called harmonics, those simple vibrational forms of the string "
    "which have a node in that point are not contained in the compound vibrational form. Hence, if we attack the "
    "string at its middle point, all the simple vibrations due to the evenly numbered partials, … will be absent. "
    "This gives the sound of the string a peculiarly hollow or nasal twang. If we excite the string at 1/3 of its "
    "length, the vibrations corresponding to the third, sixth, and ninth partials will be absent",
)
_SERIES = Source(
    cite=f"{_CITE_RUSSELL}, §Motion of the Plucked String and §An Alternate Approach: d'Alembert's Construction",
    url=_URL_RUSSELL,
    quote="The complete Fourier Series expression for the motion of the plucked string is then y(x,t) = Σ "
    "[(2h/(n²π²)) (L²/(d(L − d))) sin(dnπ/L)] sin(nπx/L) cos(2π (nc/(2L)) t). … This idea may be used as an "
    "alternate way of explaining the motion of the plucked string without having to resort to Fourier Coefficients "
    "and series. The animation below shows that the superposition of two triangle waves, one moving right and the "
    "other moving left, will add up to produce the same resulting net string motion.",
)
_PARALLELOGRAM = Source(
    cite=f"{_CITE_RUSSELL}, §Motion of the Plucked String",
    url=_URL_RUSSELL,
    quote="The shape of the plucked string, in the animation above, follows an envelope formed by the parallelogram "
    "formed by the initial shape and its flipped, mirrored image.",
)
_DALEMBERT = Source(
    cite="Wikipedia, “d'Alembert's formula”, §Details",
    url="https://en.wikipedia.org/wiki/D%27Alembert%27s_formula",
    quote="u(x,t) = F(x+ct) + G(x−ct) … This solution u can be interpreted as two waves with constant velocity c "
    "moving in opposite directions along the x-axis. … d'Alembert's formula becomes: u(x,t) = (1/2)[g(x − ct) + "
    "g(x + ct)] + (1/(2c)) ∫ from x−ct to x+ct of h(ξ) dξ.",
)

#: The page's string: a metre, 121 N, 2.5 g a metre; and its first pluck, a
#: fifth of the length from the bridge, 5 mm high.
_STRING = engine.PluckedString()
_PLUCK = engine.Pluck()

#: The string's numbers written out again from the page's words, not taken
#: from the engine: L, T, μ, and the pluck's d and h.
_L_M = 1.0
_T_N = 121.0
_MU_KG_M = 0.0025
_D_M = 0.2
_H_M = 0.005

#: The fret at two thirds of the length: a fifth.
_TWO_THIRDS = 2 / 3
#: The harmonic whose swing the case reads: the second, the octave.
_SECOND = 2
#: The even harmonics up to the page's twelfth.
_EVEN = (2, 4, 6, 8, 10, 12)
#: Where and when the series and the closed form are compared: 35 cm from the
#: bridge, 0.3 of a period after the pluck; the terms the series is summed to.
_X_M = 0.35
_PERIODS = 0.3
_TERMS = 10_000


def _tone_hand_hz(length_m: float) -> float:
    """f = (1/(2L))·√(T/μ), as the source prints it."""
    return 1 / (2 * length_m) * math.sqrt(_T_N / _MU_KG_M)


def _fifth_measured() -> float:
    stopped = engine.Pluck(stop=_TWO_THIRDS)
    return engine.fundamental_hz(_STRING, stopped) / engine.fundamental_hz(_STRING, _PLUCK)


def _coefficient_hand_m(n: int, d_m: float = _D_M, h_m: float = _H_M, length_m: float = _L_M) -> float:
    """Russell's A_n = (2h/(n²π²))·(L²/(d(L − d)))·sin(dnπ/L)."""
    return (
        2 * h_m / (n * n * math.pi**2) * length_m**2 / (d_m * (length_m - d_m)) * math.sin(d_m * n * math.pi / length_m)
    )


def _even_measured_mm() -> float:
    """Plucked in the middle: the largest swing of the even harmonics."""
    middle = engine.Pluck(at=0.5)
    return max(abs(engine.swing_m(middle, n)) for n in _EVEN) * 1000


def _series_hand_m() -> float:
    """Russell's series, summed to :data:`_TERMS` terms by hand, at
    :data:`_X_M` and :data:`_PERIODS` of a period: c = √(T/μ), t = θ·2L/c."""
    c = math.sqrt(_T_N / _MU_KG_M)
    t = _PERIODS * 2 * _L_M / c
    return sum(
        _coefficient_hand_m(n) * math.sin(n * math.pi * _X_M / _L_M) * math.cos(2 * math.pi * (n * c / (2 * _L_M)) * t)
        for n in range(1, _TERMS + 1)
    )


def _setting(at: float = engine.AT, stop: float = 1.0, cycles: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: where the string is plucked, how high
    and how much of it sounds; with ``cycles``, the string stopped that many
    periods after the pluck."""
    out: dict[str, float | str] = {"at": at, "height_m": engine.HEIGHT_M, "stop": stop}
    if cycles is not None:
        out["cycles"] = cycles
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="open",
        unit="Hz",
        # (1/2 m)·√(121 N / 0.0025 kg/m) = 220/2 = 110 Hz.
        expected=lambda: _tone_hand_hz(_L_M),
        measured=lambda: engine.fundamental_hz(_STRING, _PLUCK),
        # The same square root and division: rounding only.
        tolerance=1e-12,
        sources=(_MERSENNE, _SPEED),
        setting=_setting(),
    ),
    Case(
        key="fifth",
        unit="",
        # f ∝ 1/L: two thirds of the length, 3/2 of the tone, the fifth's 3 : 2.
        expected=lambda: 3 / 2,
        measured=_fifth_measured,
        # As above.
        tolerance=1e-12,
        sources=(_LENGTH, _FIFTH),
        setting=_setting(stop=_TWO_THIRDS),
    ),
    Case(
        key="swing",
        unit="mm",
        # A₂ with d = 0.2 m on 1 m, h = 5 mm: 2·5/(4π²)·1/0.16·sin(0.4π) = 1.5057 mm.
        expected=lambda: _coefficient_hand_m(_SECOND) * 1000,
        measured=lambda: engine.swing_m(_PLUCK, _SECOND) * 1000,
        # As above.
        tolerance=1e-12,
        sources=(_COEFFICIENTS,),
        setting=_setting(),
    ),
    Case(
        key="young",
        unit="mm",
        # Every even harmonic: nothing.
        expected=lambda: 0.0,
        measured=_even_measured_mm,
        # Nought against nought: the deviation is the swing itself, in mm.
        tolerance=1e-12,
        sources=(_YOUNG, _COEFFICIENTS),
        setting=_setting(at=0.5),
    ),
    Case(
        key="mirror",
        unit="mm",
        # Half a period on, where the pluck point's mirror image stands
        # (L − d = 0.8 m from the bridge): the triangle turned over, −h.
        expected=lambda: -_H_M * 1000,
        measured=lambda: engine.place_m(_PLUCK, 1 - _D_M / _L_M, 0.5) * 1000,
        # Straight lines through exact points: rounding only.
        tolerance=1e-12,
        sources=(_PARALLELOGRAM, _DALEMBERT),
        derived=True,
        setting=_setting(cycles=0.5),
    ),
    Case(
        key="series",
        unit="mm",
        expected=lambda: _series_hand_m() * 1000,
        measured=lambda: engine.place_m(_PLUCK, _X_M / _L_M, _PERIODS) * 1000,
        # The series cut after 10,000 terms: there the string is straight, and
        # the sum lands within 6·10⁻¹¹ of the closed form; a wrong drawing
        # would miss by a tenth.
        tolerance=1e-8,
        sources=(_SERIES,),
        setting=_setting(cycles=_PERIODS),
    ),
)
