"""Two songs in one line, checked: Dowling's tempo, his F sharp six semitones over middle C, and the distance between the ranges at
which his listeners had named both songs, against the first shift that sets every pair right; van Noorden's boundary at that tempo by
his own equation; and derived, the shift at which the lamb's tones are all on top, counted by hand from the two songs, and the least
leaps, found by trying both ways at every pair.

Read on 2026-12-26: Dowling (1973) in the copy on his laboratory's own site, van Noorden's thesis in the university's open one.
"""

from __future__ import annotations

import itertools

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import interleaved_songs as engine

_DOWLING = "W. J. Dowling, The perception of interleaved melodies, Cognitive Psychology 5, 322-337 (1973)"
_DOWLING_URL = "https://labs.utdallas.edu/mpac/files/2021/03/1973-2.pdf"
_NOORDEN = (
    "L. P. A. S. van Noorden, Temporal Coherence in the Perception of Tone Sequences, thesis, TH Eindhoven (1975)"
)
_NOORDEN_URL = "https://pure.tue.nl/ws/files/3389175/152538.pdf"

_RATE = Source(
    cite=f"{_DOWLING}, p. 325",
    url=_DOWLING_URL,
    quote="The tones were .125 sec in duration so that the presentation rate of interleaved stimuli was 8 tones/sec.",
)
_SHARP = Source(
    cite=f"{_DOWLING}, p. 328",
    url=_DOWLING_URL,
    quote="middle-C (262 Hz, the same as the comparison, shown in Fig. 3a), the F# 6 semitones above middle-C (370 Hz shown in "
    "Fig. 3b), or the C 12 semitones above middle-C (524 Hz)",
)
_APART = Source(
    cite=f"{_DOWLING}, p. 327",
    url=_DOWLING_URL,
    quote="The median amount of overlap of the melodies’ ranges at identification was -1.2 (IQR: -4.2, 0.8) semitones. (The negative "
    "overlap signifies a separation of ranges.)",
)
_REPEATED = Source(
    cite=f"{_DOWLING}, p. 325",
    url=_DOWLING_URL,
    quote="Repeated tones occurred wherever the familiar form of the melody had a sustained note",
)
_LINE = Source(
    cite=f"{_NOORDEN}, §2.4, p. 16",
    url=_NOORDEN_URL,
    quote="This part of the temporal coherence boundary can be approximated to by the equation Ic = 0.15 (T-100), where the tone "
    "interval is expressed in semitones and T in ms.",
)
_SMALL = Source(
    cite=f"{_NOORDEN}, §1.1",
    url=_NOORDEN_URL,
    quote="Small tone intervals (1 to 3 semitones) give strong melodic coherence, while larger intervals give more “tension”.",
)


def _setting(song: engine.Song, shift: float) -> dict[str, float | str]:
    return {"song": song, "shift_st": shift, "gap_ms": 125.0}


def _page(song: engine.Song, shift: float) -> engine.Figures:
    return engine.figures(engine.Setup(song, shift, 125.0))


def _first_right(song: engine.Song) -> float:
    """The first shift, moving up a semitone at a time as Dowling did, at which the second song is on top in every pair."""
    shift = 0.0
    while _page(song, shift).right < engine.BEATS:
        shift += 1
    return shift


def _least_leaps() -> float:
    """The mean leap of the best two lines at a shift of 4, with both ways tried at every pair: the engine's rule is not used."""
    tones = engine.played(engine.Setup("twinkle", 4.0))
    pairs = list(zip(tones[::2], tones[1::2], strict=True))
    # The least sum so far with the pair as it stands, and turned over.
    straight, crossed = 0.0, 0.0
    for (a, b), (c, d) in itertools.pairwise(pairs):
        along, across = abs(c - a) + abs(d - b), abs(d - a) + abs(c - b)
        straight, crossed = min(straight + along, crossed + across), min(crossed + along, straight + across)
    return min(straight, crossed) / (2 * (len(pairs) - 1))


CASES: tuple[Case, ...] = (
    Case(
        key="rate",
        unit="1/s",
        expected=lambda: 8.0,
        measured=lambda: _page("twinkle", 0.0).per_s,
        tolerance=1e-9,
        sources=(_RATE,),
        setting=_setting("twinkle", 0.0),
    ),
    Case(
        key="sharp",
        unit="Hz",
        expected=lambda: 370.0,
        # The second song begins on its keynote, C4 moved up by six.
        measured=lambda: engine.hz(engine.played(engine.Setup("twinkle", 6.0))[1]),
        # Printed in whole hertz: 369.99.
        tolerance=0.001,
        sources=(_SHARP,),
        setting=_setting("twinkle", 6.0),
    ),
    Case(
        key="apart",
        unit="",
        expected=lambda: 1.2,
        measured=lambda: _page("twinkle", _first_right("twinkle")).apart_st,
        # 1 against 1.2: the page moves by whole semitones, and half of his trials lay between -0.8 and 4.2.
        tolerance=0.2,
        sources=(_APART,),
        setting=_setting("twinkle", 8.0),
    ),
    Case(
        key="line",
        unit="",
        # 0.15·(125 − 100) = 3.75.
        expected=lambda: 0.15 * (125 - 100),
        measured=lambda: _page("twinkle", 0.0).holds_st,
        tolerance=1e-9,
        sources=(_LINE,),
        setting=_setting("twinkle", 0.0),
    ),
    Case(
        key="lamb",
        unit="",
        # In the 11th and 12th pair "Frère Jacques" is on G, 7, and the lamb on D, 2: five apart, so six up puts it on top.
        expected=lambda: 7 - 2 + 1,
        measured=lambda: _first_right("lamb"),
        tolerance=1e-9,
        sources=(_REPEATED,),
        derived=True,
        setting=_setting("lamb", 6.0),
    ),
    Case(
        key="leaps",
        unit="",
        expected=_least_leaps,
        measured=lambda: _page("twinkle", 4.0).leap_near_st,
        tolerance=1e-9,
        sources=(_SMALL,),
        derived=True,
        setting=_setting("twinkle", 4.0),
    ),
)
