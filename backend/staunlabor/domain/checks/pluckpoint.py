"""The string plucked and touched, checked: Helmholtz's two silences (plucked and
touched in the middle, and at a third); his third partial, struck in the node of
the fourth and touched in its own; UNSW's touch at a quarter, the fourth
harmonic; the finger's damping of the fundamental at a third, worked out from its
power loss (derived); and the same in the middle against the waves passing the
finger to and fro, which needs no light finger (derived).

The task's references were written from memory: Wikipedia's "String harmonic" says
nothing about where to pluck, and "Plucked string" only leads to the instruments,
so Helmholtz's chapter IV and UNSW's page took their place. No source read gives
the damping of a partial by a light finger as a formula, nor how hard a finger
damps: that is derived, and the finger's 0.2 is the page's assumption.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import touched_string as engine

_URL_HELMHOLTZ = "https://www.saltire.com/helmholtz/dev/Chapter4.html"
_CITE_HELMHOLTZ = "H. Helmholtz, On the Sensations of Tone, transl. A. J. Ellis, Ch. IV"
_URL_UNSW = "https://newt.phys.unsw.edu.au/jw/strings.html"
_CITE_UNSW = "J. Wolfe, UNSW Music Acoustics, “Strings, standing waves and harmonics”"

_SILENCED = Source(
    cite=_CITE_HELMHOLTZ,
    url=_URL_HELMHOLTZ,
    quote="Pluck the string at its middle point, and immediately touch it there. The string will be completely "
    "silenced, shewing that plucking it in its middle excited none of the evenly numbered partials of its compound "
    "tone.",
)
_THIRD = Source(
    cite=_CITE_HELMHOLTZ,
    url=_URL_HELMHOLTZ,
    quote="Pluck it at 1/3 or 2/3 its length, and immediately touch it in the same place; the string will be silent, "
    "proving the absence of the third partial tone.",
)
_DAMPED = Source(
    cite=_CITE_HELMHOLTZ,
    url=_URL_HELMHOLTZ,
    quote="If we, namely, touch a vibrating string gently for a moment with the finger or a camel's-hair pencil, we "
    "damp all those simple vibrations which have no node at the point touched. Those vibrations, however, which have a "
    "node there are not damped, and hence will continue to sound without the others.",
)
_CONVERSELY = Source(
    cite=_CITE_HELMHOLTZ,
    url=_URL_HELMHOLTZ,
    quote="Of course, in order to hear the third partial, we must strike the string in the node of the fourth, and "
    "conversely.",
)
_QUARTER = Source(
    cite=_CITE_UNSW,
    url=_URL_UNSW,
    quote="This position is one quarter of the way along the string, so it produces the fourth harmonic of the stopped "
    "note.",
)
_MERSENNE = Source(
    cite="Wikipedia, “String vibration”, §Frequency of the wave",
    url="https://en.wikipedia.org/wiki/String_vibration",
    quote="Hence one obtains Mersenne's laws: f = v/(2L) = (1/(2L))√(T/μ)",
)
_DASHPOT = Source(
    cite="J. O. Smith, Physical Audio Signal Processing (CCRMA, Stanford), “Dashpot”",
    url="https://ccrma.stanford.edu/~jos/pasp/Dashpot.html",
    quote="A constant impedance means that the velocity produced is always linearly proportional to the force applied, "
    "or f(t) = μv(t), where μ is the dashpot impedance",
)
_IMPEDANCE = Source(
    cite="J. O. Smith, Physical Audio Signal Processing (CCRMA, Stanford), “Wave Impedance”",
    url="https://ccrma.stanford.edu/~jos/pasp/Wave_Impedance.html",
    quote="The newly defined positive constant R = √(Kε) is called the wave impedance of the string for transverse "
    "waves. It is always real and positive for the ideal string.",
)

#: The page's string and finger, written out again by hand: a metre, 121 N, 2.5 g a metre, a fifth of the impedance.
_LENGTH_M = 1.0
_TENSION_N = 121.0
_DENSITY_KG_M = 0.0025
_GRIP = 0.2


def _mersenne_hz(n: int) -> float:
    """``n/(2L)·√(T/μ)``."""
    return n * math.sqrt(_TENSION_N / _DENSITY_KG_M) / (2 * _LENGTH_M)


def _power_over_energy() -> float:
    """The finger's ``R = g·√(Tμ)`` at a third takes ``½·R·(ω·a)²·sin²(π/3)`` of the
    fundamental's ``¼·μ·L·(ω·a)²``; the swing dies half as fast as the energy."""
    resistance = _GRIP * math.sqrt(_TENSION_N * _DENSITY_KG_M)
    power = resistance * math.sin(math.pi / 3) ** 2 / 2
    energy = _DENSITY_KG_M * _LENGTH_M / 4
    return power / energy / 2


def _passes() -> float:
    """At the middle both halves mirror each other: each time ``L/v`` a wave of
    the fundamental passes the finger, what gets through, ``2/(2 + g)``, less
    what is thrown back, ``g/(2 + g)``."""
    speed = math.sqrt(_TENSION_N / _DENSITY_KG_M)
    return -speed / _LENGTH_M * math.log((2 - _GRIP) / (2 + _GRIP))


def _finger_s_part(touch_at: float) -> float:
    """The finger's damping of the fundamental out of the time the page shows for
    its fall to 1/e, which holds the string's own 2 s as well."""
    return 1 / engine.figures(engine.Setup(1 / 2, touch_at)).fundamental_fades_s - 1 / 2


def _setting(pluck_at: float, touch_at: float) -> dict[str, float | str]:
    """What "Set it up" sets: both places, the finger resting, the string plucked anew."""
    return {"pluck_at": pluck_at, "touch_at": touch_at}


CASES: tuple[Case, ...] = (
    Case(
        key="middle",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Setup(1 / 2, 1 / 2)).left_share,
        # Half a second under the finger leaves e^−22 of the fundamental, 2·10⁻¹⁰.
        tolerance=1e-9,
        sources=(_SILENCED,),
        setting=_setting(1 / 2, 1 / 2),
    ),
    Case(
        key="third",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Setup(1 / 3, 1 / 3)).left_share,
        # At a third the finger damps by three quarters of that: e^−16.75, 5·10⁻⁸.
        tolerance=1e-7,
        sources=(_THIRD,),
        setting=_setting(1 / 3, 1 / 3),
    ),
    Case(
        key="twelfth",
        unit="Hz",
        # 3/(2·1 m)·√(121 N/0.0025 kg/m) = 330 Hz.
        expected=lambda: _mersenne_hz(3),
        measured=lambda: engine.figures(engine.Setup(1 / 4, 1 / 3)).tone_hz or 0.0,
        tolerance=1e-9,
        sources=(_CONVERSELY, _DAMPED, _MERSENNE),
        setting=_setting(1 / 4, 1 / 3),
    ),
    Case(
        key="quarter",
        unit="Hz",
        # 4/(2·1 m)·√(121 N/0.0025 kg/m) = 440 Hz.
        expected=lambda: _mersenne_hz(4),
        measured=lambda: engine.figures(engine.Setup(1 / 3, 1 / 4)).tone_hz or 0.0,
        tolerance=1e-9,
        sources=(_QUARTER, _CONVERSELY, _MERSENNE),
        setting=_setting(1 / 3, 1 / 4),
    ),
    Case(
        key="power",
        unit="1/s",
        # 0.11 N·s/m · 0.75/2 over 0.0025 kg/4, halved: 33 a second.
        expected=_power_over_energy,
        measured=lambda: _finger_s_part(1 / 3),
        tolerance=1e-9,
        sources=(_DASHPOT, _IMPEDANCE),
        derived=True,
        setting=_setting(1 / 4, 1 / 3),
    ),
    Case(
        key="passes",
        unit="1/s",
        # 220 · ln(2.2/1.8) = 44.15 a second; the page's light finger gives 44.
        expected=_passes,
        measured=lambda: _finger_s_part(1 / 2),
        # The page's formula is the first term for a light finger; the next is g²/12 = 0.33 % of it.
        tolerance=0.004,
        sources=(_DASHPOT, _IMPEDANCE),
        derived=True,
        setting=_setting(1 / 2, 1 / 2),
    ),
)
