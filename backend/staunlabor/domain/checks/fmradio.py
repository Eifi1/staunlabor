"""Noise one does not hear, checked: the width a wave needs when the music is in its beat; the formula's lead of the beat over
the height at the least and at radio's swing; both receivers' readings, sample by sample, in an even hiss against the
textbook's noise; and the most a disturbance half as strong turns the station's hand (derived).

The two readings are random runs with fixed seeds over 0.6 s of the tune, 18,000 values, so they meet the formulas but for
chance and, in the beat, for the low-pass, which does not cut off as sharply as the formula's.

Read on 2026-12-25: Armstrong's paper on the pages scanned, the lecture's slides, the two Wikipedia articles.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import frequency_modulation as engine

_ARMSTRONG = (
    "E. H. Armstrong, “A Method of Reducing Disturbances in Radio Signaling by a System of Frequency Modulation”, "
    "Proc. IRE 24, 689 (1936)"
)
_ARMSTRONG_URL = "https://www.worldradiohistory.com/Archive-IRE/30s/IRE-1936-05.pdf"
_MIT = "MIT OpenCourseWare 6.661, Receivers, Antennas, and Signals (2003), lecture 17"
_MIT_URL = (
    "https://ocw.mit.edu/courses/6-661-receivers-antennas-and-signals-spring-2003/"
    "54de375b98a8b8ebcae34e090fac4abd_lecture17.pdf"
)

_CARSON = Source(
    cite="Wikipedia, “Carson bandwidth rule”",
    url="https://en.wikipedia.org/wiki/Carson_bandwidth_rule",
    quote="CBR = 2(Δf + fm) where: CBR is the bandwidth requirement; Δf is the peak frequency deviation; and fm is the "
    "highest frequency in the modulating signal.",
)
_RADIO = Source(
    cite="Wikipedia, “FM broadcasting”",
    url="https://en.wikipedia.org/wiki/FM_broadcasting",
    quote="For a monophonic broadcast, the most common permitted maximum deviation is ±75 kHz … The (L+R) signal is limited "
    "from 0 Hz to 15 kHz to protect a 19 kHz pilot signal.",
)
_ACADEMIC = Source(
    cite=f"{_ARMSTRONG}, p. 709",
    url=_ARMSTRONG_URL,
    quote="If the academic comparison be made between a frequency modulated system having a deviation of ten kilocycles and an "
    "amplitude modulated one of similar band width and the same carrier level (also same fidelity), it will be found that the "
    "signal-to-noise voltage ratio as measured by a root-mean-square meter will favor the frequency modulation system by about "
    "1.7 to 1, and that the corresponding power ratio will be about 3 to 1.",
)
_NINETEEN = Source(
    cite=f"{_MIT}, slide 11",
    url=_MIT_URL,
    quote="FM advantage for β* ≅ 5 (FM radio, 2(β* + 1)W ≅ 200 kHz); 3β*² ≅ 19 dB!",
)
_ENVELOPE = Source(
    cite=f"{_MIT}, slide 3",
    url=_MIT_URL,
    quote="Sout/Nout ≅ Ac²m²s²(t)/nc²(t) = Ac²m²s²(t)/4WNo",
)
_THIRTY = Source(
    cite=f"{_ARMSTRONG}, p. 728",
    url=_ARMSTRONG_URL,
    quote="Since, under the conditions, this cross modulation produces less than a thirty-degree phase shift and since the "
    "characteristics of the wide band receiver are such that, at least within the range of good audibility, thousands of degrees "
    "of phase shift are necessary to produce full modulation, it is clear that a thirty-degree phase shift will not produce very "
    "much of a rectified output.",
)

_RADIO_HISS = engine.Broadcast(kind="hiss", strength=0.1, spread=5)
_NARROW = engine.Broadcast(kind="hiss", strength=0.1, spread=1)
_HALF = engine.Broadcast(kind="station", strength=0.5, spread=5)
_NOTHING = engine.Read([], [], [], None)


def _setting(b: engine.Broadcast) -> dict[str, float | str]:
    return {"kind": b.kind, "strength": b.strength, "spread": b.spread}


def _figures(b: engine.Broadcast) -> engine.RadioFigures:
    """The figures that need no reading of the wave."""
    return engine.figures(b, _NOTHING, _NOTHING)


def _envelope_db(strength: float) -> float:
    """The tune's mean square over the noise's part along the hand, half its power: the partials' squares over two, and a
    note that rises for 20 ms, holds for 180 and falls for 100."""
    partials = (1 + 0.5**2 + 0.25**2) / 2 / 1.75**2
    loud = (0.02 / 3 + 0.18 + 0.1 / 3) / 0.3
    return 10 * math.log10(partials * loud / (strength**2 / 2))


def _widest_turn(strength: float) -> float:
    """The small hand set to a hundred thousand directions in turn, and the most the sum of both leans."""
    n = 100_000
    turns = (2 * math.pi * i / n for i in range(n))
    return math.degrees(max(math.atan2(strength * math.sin(a), 1 + strength * math.cos(a)) for a in turns))


CASES: tuple[Case, ...] = (
    Case(
        key="width",
        unit="kHz",
        # 2 · (75 + 15) = 180 kHz.
        expected=lambda: 2 * (75 + 15),
        measured=lambda: _figures(_RADIO_HISS).beat_khz,
        # The same sum by another hand.
        tolerance=1e-9,
        sources=(_CARSON, _RADIO),
        setting=_setting(_RADIO_HISS),
    ),
    Case(
        key="least",
        unit="dB",
        # 10 · lg 3 = 4.77 dB.
        expected=lambda: 10 * math.log10(3),
        measured=lambda: _figures(_NARROW).gain_db,
        # Armstrong's "about 3 to 1", taken as the three it is in the formula.
        tolerance=1e-9,
        sources=(_ACADEMIC,),
        setting=_setting(_NARROW),
    ),
    Case(
        key="radio",
        unit="dB",
        expected=lambda: 19.0,
        measured=lambda: _figures(_RADIO_HISS).gain_db,
        # 10 · lg 75 = 18.75 dB; the slide rounds to whole decibels.
        tolerance=0.02,
        sources=(_NINETEEN,),
        setting=_setting(_RADIO_HISS),
    ),
    Case(
        key="height",
        unit="dB",
        # 0.1571 over 0.005: 14.97 dB.
        expected=lambda: _envelope_db(0.1),
        measured=lambda: engine.height(_RADIO_HISS, 0).clear_db or 0.0,
        # 18,000 chance values: a hundredth of the power or so either way, 0.05 dB.
        tolerance=0.01,
        sources=(_ENVELOPE,),
        setting=_setting(_RADIO_HISS),
    ),
    Case(
        key="beat",
        unit="dB",
        # 14.97 + 18.75 = 33.72 dB.
        expected=lambda: _envelope_db(0.1) + 10 * math.log10(3 * 5**2),
        measured=lambda: engine.beat(_RADIO_HISS, 0).clear_db or 0.0,
        # The low-pass dampens the highest tones, where the beat's noise is strongest: 0.6 dB less of it.
        tolerance=0.03,
        sources=(_NINETEEN, _ENVELOPE),
        setting=_setting(_RADIO_HISS),
    ),
    Case(
        key="thirty",
        unit="°",
        expected=lambda: _widest_turn(0.5),
        measured=lambda: _figures(_HALF).turn_deg or 0.0,
        # The hundred thousand directions miss the widest one by less than a millionth.
        tolerance=1e-6,
        sources=(_THIRTY,),
        derived=True,
        setting=_setting(_HALF),
    ),
)
