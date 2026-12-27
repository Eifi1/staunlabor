"""One tune becomes two, checked: van Noorden's boundary at 180 ms by his own equation; Miller and Heise's trill threshold, which he
says the mean of his two boundaries agrees with; the high tone a fifth up; a Bach prelude's tempo from his table; and derived, the
tempo at which an octave breaks, found by trying, and the time a voice takes from one of its tones to the next.

Read on 2026-12-25. Miller and Heise (1950) and Dowling (1967) were not read themselves: both are quoted from van Noorden's thesis.
How high the boundary lies below 0.1 s is read off his figure 2.9, not printed as a number, and the trill's case is what holds it.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import auditory_streaming as engine

_NOORDEN = (
    "L. P. A. S. van Noorden, Temporal Coherence in the Perception of Tone Sequences, thesis, TH Eindhoven (1975)"
)
_NOORDEN_URL = "https://pure.tue.nl/ws/files/3389175/152538.pdf"

_LINE = Source(
    cite=f"{_NOORDEN}, §2.4, p. 16",
    url=_NOORDEN_URL,
    quote="At short tone repetition times the temporal coherence boundary is more or less horizontal, while at medium tone "
    "repetition times the boundary slopes sharply upwards towards large tone intervals. This part of the temporal coherence "
    "boundary can be approximated to by the equation Ic = 0.15 (T-100), where the tone interval is expressed in semitones and T "
    "in ms. The slope is thus roughly 15 semitones per 0.1 second.",
)
_FISSION = Source(
    cite=f"{_NOORDEN}, §2.4, p. 15",
    url=_NOORDEN_URL,
    quote="In the medium range the fission boundary is practically independent of T at about 1 semitone.",
)
_ABOVE = Source(
    cite=f"{_NOORDEN}, §2.2, p. 10",
    url=_NOORDEN_URL,
    quote="At tone intervals above the temporal coherence boundary fission is observed no matter what the observer's attentional "
    "set, and at tone intervals below the fission foundary [sic] there is always temporal coherence",
)
_TRILL = Source(
    cite=f"{_NOORDEN}, §1.3, p. 4, on G. A. Miller and G. A. Heise, “The trill threshold” (1950)",
    url=_NOORDEN_URL,
    quote="They called this tone interval the “trill threshold”, and found it to be between 2 and 3 semitones over a wide frequency "
    "range, at a tempo of 10 tones per second.",
)
_MEAN = Source(
    cite=f"{_NOORDEN}, §2.5, p. 16",
    url=_NOORDEN_URL,
    quote="It may be noted that the average of our fission foundary [sic] and temporal coherence boundary is in agreement with "
    "the trill threshold they determined.",
)
_TWICE = Source(
    cite=f"{_NOORDEN}, §2.0, p. 7",
    url=_NOORDEN_URL,
    quote="In the case of fission we then hear two strings which differ in tempo as well as in pitch, the one being twice as fast as "
    "the other. In the case of temporal coherence, we get a very characteristic rhythm which may be called a “gallop”.",
)
_TEMPO = Source(
    cite=f"{_NOORDEN}, §2.0, p. 8",
    url=_NOORDEN_URL,
    quote="From now on, we shall represent the tempo of the tone sequence by the tone repetition time T. The relation between these "
    "two variables is given by: tempo = 1/T.",
)
_TABLE = Source(
    cite=f"{_NOORDEN}, Appendix C, p. 92, after W. J. Dowling (1967)",
    url=_NOORDEN_URL,
    quote="Table of some musical fragments with compound melodic line according to Dowling (1967). … Passacaglia in g … [Tempo] 3.1 … [T ms] 322 [no] 20 … Wohltemp. Klavier, Prel. 3 … BWV "
    "848 … [Tempo] 9.1 … [T ms] 110",
)
_SEMITONE = Source(
    cite="Wikipedia, “Semitone”, §Equal temperament",
    url="https://en.wikipedia.org/wiki/Semitone",
    quote="This is a ratio of 2^(1/12) (approximately 1.05946), or 100 cents",
)


def _setting(gap: float, interval: float = 7.0) -> dict[str, float | str]:
    return {"gap_ms": gap, "interval_st": interval, "listen": "whole"}


def _page(gap: float, interval: float = 7.0) -> engine.Figures:
    return engine.figures(engine.Tune(gap, interval, "whole"))


def _largest_whole(gap: float) -> float:
    """The largest interval still heard as a gallop at ``gap``, by halving the span between none and the page's most."""
    low, high = engine.INTERVAL_ST
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _page(gap, middle).heard == "gallop" else (low, middle)
    return low


def _smallest_voice(gap: float) -> float:
    """The smallest interval of which a single voice can be followed at ``gap``, by the same halving."""
    low, high = engine.INTERVAL_ST
    for _ in range(60):
        middle = (low + high) / 2
        heard = engine.figures(engine.Tune(gap, middle, "voice")).heard
        low, high = (low, middle) if heard == "voices" else (middle, high)
    return high


def _octave_breaks() -> float:
    """The slowest time from tone to tone, ms, at which an octave falls apart for certain, by halving."""
    fast, slow = engine.GAP_MS
    for _ in range(60):
        middle = (fast + slow) / 2
        fast, slow = (middle, slow) if _page(middle, 12.0).region == "voices" else (fast, middle)
    return fast


CASES: tuple[Case, ...] = (
    Case(
        key="line",
        unit="",
        # 0.15·(180 − 100) = 12.
        expected=lambda: 0.15 * (180 - 100),
        measured=lambda: _largest_whole(180.0),
        tolerance=1e-9,
        sources=(_LINE, _ABOVE),
        setting=_setting(180.0, 12.0),
    ),
    Case(
        key="trill",
        unit="",
        # "between 2 and 3 semitones": the middle; the model's (1 + 3)/2 = 2 stands at the lower end.
        expected=lambda: 2.5,
        measured=lambda: (_smallest_voice(100.0) + _largest_whole(100.0)) / 2,
        # Half a semitone either way is the source's own span.
        tolerance=0.201,
        sources=(_TRILL, _MEAN, _FISSION),
        setting=_setting(100.0, 2.0),
    ),
    Case(
        key="prelude",
        unit="1/s",
        expected=lambda: 9.1,
        measured=lambda: _page(110.0).per_s,
        # The table rounds both: 1000/110 = 9.09.
        tolerance=0.005,
        sources=(_TABLE, _TEMPO),
        setting=_setting(110.0),
    ),
    Case(
        key="fifth",
        unit="Hz",
        # Seven semitones on 1000 Hz, step by step: 1498.3 Hz.
        expected=lambda: 1000 * (2 ** (1 / 12)) ** 7,
        measured=lambda: _page(250.0).high_hz,
        tolerance=1e-9,
        sources=(_SEMITONE,),
        setting=_setting(250.0),
    ),
    Case(
        key="octave",
        unit="ms",
        # 12 = 0.15·(T − 100) solved for T: 180 ms.
        expected=lambda: 100 + 12 / 0.15,
        measured=_octave_breaks,
        tolerance=1e-9,
        sources=(_LINE, _ABOVE),
        derived=True,
        setting=_setting(180.0, 12.0),
    ),
    Case(
        key="low_voice",
        unit="1/s",
        # High, low, high, rest: the low voice has one tone in four times 125 ms, 2 a second, the high one 4.
        expected=lambda: 1000 / (4 * 125),
        measured=lambda: _page(125.0).low_per_s,
        tolerance=1e-9,
        sources=(_TWICE, _TEMPO),
        derived=True,
        setting=_setting(125.0),
    ),
)
