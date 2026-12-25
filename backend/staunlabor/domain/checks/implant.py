"""Hearing with 20 wires, checked: the length of four bands on the inner ear's membrane, against Greenwood's map (derived); how
many of the healthy ear's filters fit into the processor's range, against the ERB-number scale; the tune's highest note,
against the piano's; the changes of pitch that 20 channels keep, counted by hand (derived); how far the first note of the page
comes out from its pitch (derived); and the share of an a's power in the second of four bands, against the sound itself, sampled
through one period (derived: Parseval).

Greenwood's paper of 1990 and Glasberg and Moore's were not read (both sold): their formulas are Wikipedia's. Of Kong and
others 2004, Friesen and others 2001 and Shannon and others 1995 the abstracts were read; what they found stands in the page's
text and is not what the model computes, so no case is held to it.

There is no time loop: the page draws the browser port (``simulate/implant.ts``), held to this engine by ``simulate/cases``;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cochlear_implant as engine
from staunlabor.domain.experiments import vowel_tubes

_MAP = Source(
    cite="Wikipedia, “Greenwood function”, §Applications of the Greenwood function",
    url="https://en.wikipedia.org/wiki/Greenwood_function",
    quote="For humans, the recommended values for the constants are f = 165.4(10^(2.1x) − 0.88) (Greenwood 1990).",
)
_LENGTH = Source(
    cite="Wikipedia, “Greenwood function”, §Greenwood function applied",
    url="https://en.wikipedia.org/wiki/Greenwood_function",
    quote="using the mean value of 35 mm for the length of a standard human cochlea",
)
_RANGE = Source(
    cite="F.-G. Zeng, S. Rebscher, W. Harrison, X. Sun, H. Feng, “Cochlear implants: system design, integration, and "
    "evaluation”, IEEE Rev. Biomed. Eng. 1 (2008) 115, Table I (Nucleus Freedom)",
    url="https://doi.org/10.1109/RBME.2008.2008250",
    quote="Freq range: 100-8000 Hz",
)
_ENVELOPE = Source(
    cite="F.-G. Zeng et al., IEEE Rev. Biomed. Eng. 1 (2008) 115, on the CIS strategy",
    url="https://doi.org/10.1109/RBME.2008.2008250",
    quote="The sound is first subject to a number of bandpass filters with the number being as few as 5 in the original CIS "
    "implementation [6] and as many as 20 in the Nucleus Freedom device [46]. The temporal envelope from each band is "
    "extracted by either half-wave (shown in the figure) or full-wave rectification followed by a low-pass filter",
)
_CAMS = Source(
    cite="Wikipedia, “Equivalent rectangular bandwidth”, §ERB-rate scale",
    url="https://en.wikipedia.org/wiki/Equivalent_rectangular_bandwidth",
    quote="a function ERBS(f) which returns the number of equivalent rectangular bandwidths below the given frequency f … "
    "ERBS(f) = 21.4 · log₁₀(1 + 4.37 · f) where f is in kHz.",
)
_PIANO = Source(
    cite="Wikipedia, “Piano key frequencies”",
    url="https://en.wikipedia.org/wiki/Piano_key_frequencies",
    quote="the fifth A is 440 Hz and the sixth A is 880 Hz … f(n) = (¹²√2)^(n−49) × 440 Hz",
)
_TUNE = Source(
    cite="Wikipedia, “Twinkle, Twinkle, Little Star”, §Melody (its notes, in LilyPond)",
    url="https://en.wikipedia.org/wiki/Twinkle,_Twinkle,_Little_Star",
    quote="c4 c4 g'4 g4 a4 a4 g2 | f4 f4 e4 e4 d4 d4 c2",
)
_PARSEVAL = Source(
    cite="Wikipedia, “Parseval's theorem”",
    url="https://en.wikipedia.org/wiki/Parseval%27s_theorem",
    quote="the sum (or integral) of the square of a function is equal to the sum (or integral) of the square of its transform",
)

#: The page's first note, and the C of the piano, three semitones above the A of 440 Hz.
_FIRST_HZ = 523.3
_C5_HZ = 440 * 2 ** (3 / 12)
_VOICE_HZ = 120.0
#: The tune's notes, semitones above its first, read off the source: c g a g f e d c, without the repeats.
_STEPS = (0, 7, 9, 7, 5, 4, 2, 0)


def _setting(sound: str, channels: int, note_hz: float = _FIRST_HZ) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"sound": sound, "channels": float(channels), "note_hz": note_hz, "voice_hz": _VOICE_HZ}


def _figures(channels: int, note_hz: float = _FIRST_HZ) -> engine.ImplantFigures:
    return engine.figures(engine.Setup(channels, note_hz, _VOICE_HZ))


def _x(hz: float) -> float:
    """Greenwood's map turned round: the place of ``hz``, as a share of the membrane from its far end."""
    return math.log10(hz / 165.4 + 0.88) / 2.1


def _band(hz: float, channels: int) -> int:
    """Which of ``channels`` equal pieces between 100 and 8000 Hz ``hz`` lies in, by counting the edges below it."""
    wide = (_x(8000) - _x(100)) / channels
    return sum(_x(100) + i * wide <= _x(hz) for i in range(1, channels))


def _middle_hz(band: int, channels: int) -> float:
    x = _x(100) + (band + 0.5) * (_x(8000) - _x(100)) / channels
    return 165.4 * (10 ** (2.1 * x) - 0.88)


def _changes(channels: int) -> int:
    bands = [_band(_FIRST_HZ * 2 ** (s / 12), channels) for s in _STEPS]
    return sum(a != b for a, b in itertools.pairwise(bands))


def _sampled_share() -> float:
    """The mean square of an a's harmonics between the first and the second of four bands' edges, over that of the whole
    sound, from 400 samples of one period."""
    sound = vowel_tubes.speed_of_sound_m_s(20.0)
    formants = vowel_tubes.formants_hz(vowel_tubes.preset("mri", "a"), sound, True)
    strengths = vowel_tubes.harmonics(_VOICE_HZ, formants)
    whole = part = 0.0
    for sample in range(400):
        waves = [a * math.sin(2 * math.pi * (h + 1) * sample / 400) for h, a in enumerate(strengths)]
        whole += sum(waves) ** 2
        part += sum(wave for h, wave in enumerate(waves) if _band((h + 1) * _VOICE_HZ, 4) == 1) ** 2
    return part / whole


CASES: tuple[Case, ...] = (
    Case(
        key="wide",
        unit="mm",
        # 35 mm/2.1 · log₁₀((8000/165.4 + 0.88)/(100/165.4 + 0.88))/4 = 6.337 mm.
        expected=lambda: 35 * (_x(8000) - _x(100)) / 4,
        measured=lambda: _figures(4).wide_mm,
        # The same map by another hand.
        tolerance=1e-9,
        sources=(_MAP, _LENGTH, _RANGE),
        derived=True,
        setting=_setting("tune", 4),
    ),
    Case(
        key="ear",
        unit="",
        # 21.4 · log₁₀(35.96/1.437) = 29.92.
        expected=lambda: 21.4 * math.log10((1 + 4.37 * 8) / (1 + 4.37 * 0.1)),
        measured=lambda: _figures(20).ear_filters,
        # The source rounds 21.33 up to 21.4.
        tolerance=0.004,
        sources=(_CAMS, _RANGE),
        setting=_setting("vowels", 20),
    ),
    Case(
        key="sixth",
        unit="Hz",
        expected=lambda: 880.0,
        measured=lambda: max(_figures(20, _C5_HZ).notes_hz),
        # Powers of two to the last bits.
        tolerance=1e-9,
        sources=(_PIANO, _TUNE),
        setting=_setting("tune", 20, _C5_HZ),
    ),
    Case(
        key="changes",
        unit="",
        # c | g | a | g f | e d | c: g–f and e–d share a band, so 5 of 7 changes are left.
        expected=lambda: float(_changes(20)),
        measured=lambda: float(_figures(20).changes_kept),
        # A count.
        tolerance=1e-9,
        sources=(_TUNE, _MAP, _RANGE),
        derived=True,
        setting=_setting("tune", 20),
    ),
    Case(
        key="off",
        unit="",
        # The second of four bands has its middle at 767.4 Hz: 12·log₂(767.4/523.3) = 6.63 semitones above the first note.
        expected=lambda: 12 * math.log2(_middle_hz(1, 4) / _FIRST_HZ),
        measured=lambda: _figures(4).off_semitones,
        # The same map by another hand.
        tolerance=1e-9,
        sources=(_MAP, _PIANO),
        derived=True,
        setting=_setting("tune", 4),
    ),
    Case(
        key="power",
        unit="",
        # The fourth to the tenth harmonic of 120 Hz lie between 444 and 1269 Hz: 0.899 of the a's power.
        expected=_sampled_share,
        measured=lambda: _figures(4).vowel_shares[0][1],
        # Sampled more than twice a period of the highest harmonic, the sum is exact but for rounding.
        tolerance=1e-9,
        sources=(_ENVELOPE, _PARSEVAL),
        derived=True,
        setting=_setting("vowels", 4),
    ),
)
