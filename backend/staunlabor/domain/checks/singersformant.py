"""One voice against the orchestra, checked: the orchestra at 3 kHz, against Sundberg's reckoning of 1972; how far a spoken
vowel's third resonance lies under its first, against his curves of 1995; what drawing two neighbours twice as near does to the
resonance between them, by his rule of 6 dB each (derived); and, worked out a second way, the levels the voice needs with the
resonances as in speech and as sung, and how much of its power lies above 2 kHz (derived).

Read on 2026-12-25, all as the publishers' own files: Sundberg 1970, 1972 and 1995 in the Stockholm laboratory's reports, and his
article in The NATS Journal of 1988. The second way keeps the tube's higher resonances as one closed cosine and the five lowest
as complex poles.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import singers_formant as engine

_ORCHESTRA = Source(
    cite="J. Sundberg, “A perceptual function of the ‘singing formant’”, STL-QPSR 13(2–3), 61–63 (1972), §2",
    url="https://www.speech.kth.se/qpsr/1972/1972_13_2-3_061-063.pdf",
    quote="… a curve with a peak at 450 Hz and an average slope of about 9 dB/octave above this frequency. … Suppose that the "
    "overall sound pressure level of the orchestra is 90 dB in the opera hall. At 3 kHz the sound level of the orchestra has "
    "dropped about 25 dB, i. e. to 65 dB.",
)
_HEARD = Source(
    cite="J. Sundberg, “A perceptual function of the ‘singing formant’”, STL-QPSR 13(2–3), 61–63 (1972), §2",
    url="https://www.speech.kth.se/qpsr/1972/1972_13_2-3_061-063.pdf",
    quote="… every partial that is of the same order of magnitude as the masker spectral level is likely to contribute to the "
    "perceptability of a complex tone.",
)
_SPEECH = Source(
    cite="J. Sundberg, “The singer's formant revisited”, STL-QPSR 36(2–3), 83–96 (1995), §3",
    url="https://www.speech.kth.se/qpsr/1995/1995_36_2-3_083-096.pdf",
    quote="It was further assumed that, normally, F4=3.5 kHz and F5=4.5 kHz … in the absence of a singer's formant, an F1 at "
    ".5 kHz and an F2 at 1 kHz induces a 30 dB difference between L1 and L3.",
)
_NEARER = Source(
    cite="J. Sundberg, “The singer's formant revisited”, STL-QPSR 36(2–3), 83–96 (1995), §3 (after Fant 1960)",
    url="https://www.speech.kth.se/qpsr/1995/1995_36_2-3_083-096.pdf",
    quote="… if the frequency separation between two formants is decreased by one octave, both gain 6 dB and the spectrum "
    "valley between them gains 12 dB, other things being equal.",
)
_VOICE = Source(
    cite="J. Sundberg, “Vocal tract resonance in singing”, The NATS Journal, March/April 1988, 11 ff.",
    url="https://www.nats.org/_Library/Kennedy_JOS_Files_2013/JOS-044-4-1988-011.pdf",
    quote="The spectrum envelope of the voice source slopes off at a constant rate, approximately 12 dB per octave, if measured "
    "in airflow units …",
)

_SPOKEN = engine.Setup()
_SUNG = replace(_SPOKEN, centre_hz=2800.0, span_hz=600.0)

#: By hand: Klatt's widths of the five lowest resonances, Hz, as the talking tubes' page has them.
_WIDTHS = (50, 70, 110, 250, 200)


def _by_hand(tops: tuple[float, float, float]) -> tuple[list[float], list[float]]:
    """The partials of 147 Hz up to 5 kHz: their pitches and their powers, in no unit. A uniform tube's resonances multiply
    to ``1/cos(π·f/1 kHz)``; the five lowest of them are taken out again and the vowel's put in."""
    pitches = [147.0 * n for n in range(1, 35)]
    powers = []
    for hz in pitches:
        tube = 1 / abs(math.cos(math.pi * hz / 1000))
        for odd in (1, 3, 5, 7, 9):
            tube *= abs(1 - (hz / (500 * odd)) ** 2)
        for resonance, width in zip((500, 1000, *tops), _WIDTHS, strict=True):
            pole = complex(-width / 2, resonance)
            tube *= abs(pole) ** 2 / (abs(1j * hz - pole) * abs(1j * hz - pole.conjugate()))
        # 12 dB an octave down at the source and 6 up at the lips.
        powers.append(tube**2 * 10 ** (-0.6 * math.log2(hz)))
    return pitches, powers


def _needed_db(tops: tuple[float, float, float]) -> float:
    """How loud all partials together must be for the first to reach an orchestra of 90 dB."""
    pitches, powers = _by_hand(tops)
    whole = sum(powers)
    lines = [90 - 9 * max(0.0, math.log2(hz / 450)) for hz in pitches]
    return min(line + 10 * math.log10(whole / power) for line, power in zip(lines, powers, strict=True))


def _high_percent(tops: tuple[float, float, float]) -> float:
    pitches, powers = _by_hand(tops)
    return 100 * sum(power for hz, power in zip(pitches, powers, strict=True) if hz >= 2000) / sum(powers)


def _middle_gain_db() -> float:
    """What the fourth resonance gains as its neighbours come from 600 to 300 Hz away."""
    near = engine.resonances_hz(_SUNG.centre_hz, _SUNG.span_hz)
    far = engine.resonances_hz(_SUNG.centre_hz, 2 * _SUNG.span_hz)
    return engine.envelope_db(near[3], near) - engine.envelope_db(far[3], far)


CASES: tuple[Case, ...] = (
    Case(
        key="orchestra",
        unit="dB",
        # 90 − 9·lb(3000/450) = 90 − 24.6 = 65.4 dB.
        expected=lambda: 65.0,
        measured=lambda: engine.orchestra_line_db(_SPOKEN.orchestra_db, 3000.0),
        # He writes "about 25 dB".
        tolerance=0.01,
        sources=(_ORCHESTRA,),
        setting=asdict(_SPOKEN),
    ),
    Case(
        key="speech",
        unit="dB",
        expected=lambda: -30.0,
        measured=lambda: engine.figures(_SPOKEN).third_db,
        # −31.7 dB: read off a curve in the source, and the widths are Klatt's instead of Fant's.
        tolerance=0.08,
        sources=(_SPEECH,),
        setting=asdict(_SPOKEN),
    ),
    Case(
        key="nearer",
        unit="dB",
        # Two neighbours, 6 dB each: 40·lg 2 = 12.04 dB.
        expected=lambda: 40 * math.log10(2),
        measured=_middle_gain_db,
        # The rule holds for neighbours close by; these stand up to a fifth of the frequency away: 12.14 dB.
        tolerance=0.02,
        sources=(_NEARER,),
        derived=True,
        setting=asdict(_SUNG),
    ),
    Case(
        key="spoken",
        unit="dB",
        # The seventh partial, 1029 Hz: 90.01 dB.
        expected=lambda: _needed_db((2500, 3500, 4500)),
        measured=lambda: engine.figures(_SPOKEN).needed_db,
        # The page breaks the product of the tube's higher resonances off after the hundredth: under a ten-thousandth of a decibel.
        tolerance=1e-6,
        sources=(_VOICE, _ORCHESTRA, _HEARD),
        derived=True,
        setting=asdict(_SPOKEN),
    ),
    Case(
        key="sung",
        unit="dB",
        # The seventeenth partial, 2499 Hz: 83.27 dB.
        expected=lambda: _needed_db((2500, 2800, 3100)),
        measured=lambda: engine.figures(_SUNG).needed_db,
        tolerance=1e-6,
        sources=(_VOICE, _ORCHESTRA, _HEARD),
        derived=True,
        setting=asdict(_SUNG),
    ),
    Case(
        key="share",
        unit="%",
        # 5.73 % of the power.
        expected=lambda: _high_percent((2500, 2800, 3100)),
        measured=lambda: 100 * engine.figures(_SUNG).high_share,
        tolerance=5e-5,
        sources=(_VOICE,),
        derived=True,
        setting=asdict(_SUNG),
    ),
)
