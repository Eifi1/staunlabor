"""The tone nobody plays, checked: a man's voice of 150 Hz over a telephone that plays
nothing below 300 Hz, and the even partials alone, against English Wikipedia's "Missing
fundamental"; 200 and 300 Hz together, against German Wikipedia's "Residualton"; three
partials 200 Hz apart and moved up by 90 Hz, against the pitch Cartwright, González and
Piro give for them; three high ones moved up by 40 Hz, against the rule that the pitch
moves by the shift over the middle partial's number (derived); and how much a repeat after
10 ms counts, against the straight line to 33 ms of Pressnitzer and others (derived).

Not read: Schouten, Ritsma and Cardozo's "Pitch of the residue" (1962, sold), of which the
two papers of Cartwright's group report the experiment; of Pressnitzer, Patterson and
Krumbholz the abstract only, which states the line but no formula.

There is no time loop: the page draws the browser port (``simulate/missingtone.ts``), held
to this engine by ``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import missing_fundamental as engine

_URL_EN = "https://en.wikipedia.org/wiki/Missing_fundamental"

_TELEPHONE = Source(
    cite="Wikipedia, “Missing fundamental”, §Examples",
    url=_URL_EN,
    quote="Most common telephones cannot reproduce sounds lower than 300 Hz, but a male voice has a fundamental "
    "frequency of approximately 150 Hz. Because of the missing fundamental effect, the fundamental frequencies of male "
    "voices are still perceived as their pitches over the telephone.",
)
_DIVISOR = Source(
    cite="Wikipedia, “Missing fundamental”, §Explanation",
    url=_URL_EN,
    quote="The pitch of the missing fundamental, usually at the greatest common divisor of the frequencies present, is "
    "not, however, always perceived.",
)
_RESIDUE_DE = Source(
    cite="Wikipedia (de), “Residualton”, §Erklärung",
    url="https://de.wikipedia.org/wiki/Residualton",
    quote="Beispielsweise ergibt die Überlagerung der Sinustöne von 200 Hz und 300 Hz periodische Schalldruckmaxima mit "
    "der Frequenz des Residualtons von 100 Hz",
)
_SHIFTED = Source(
    cite="J. H. E. Cartwright, D. L. González, O. Piro, “Pitch perception: A dynamical-systems perspective”, "
    "arXiv:nlin/0210065, figure 1",
    url="https://arxiv.org/abs/nlin/0210065",
    quote="(e) Complex tone produced by amplitude modulation of a 1 kHz pure tone carrier by a 200 Hz pure tone "
    "modulant; the pitch coincides with the difference combination tone ω0. (f) Result of shifting the partials of the "
    "previous tone in frequency by ∆ω = 90 Hz; the pitch shifts by ∆ω0 ≈ 20 Hz, although the difference combination "
    "tone does not.",
)
_SLOPE = Source(
    cite="J. H. E. Cartwright, D. L. González, O. Piro, arXiv:chao-dyn/9505001, §2",
    url="https://arxiv.org/abs/chao-dyn/9505001",
    quote="A first attempt to model qualitatively the behaviour of the pitch shift shows that the slope depends roughly "
    "on the inverse of the harmonic number of the central partial of the complex, say k.",
)
_LINE = Source(
    cite="D. Pressnitzer, R. D. Patterson, K. Krumbholz, “The lower limit of melodic pitch”, J. Acoust. Soc. Am. 109 "
    "(2001) 2074, abstract",
    url="https://doi.org/10.1121/1.1359797",
    quote="A computational auditory model that extracts pitch information with autocorrelation can reproduce all of the "
    "observed effects, provided the contribution of longer time intervals is progressively reduced by a linear "
    "weighting function that limits the mechanism to time intervals of less than about 33 ms.",
)

_ALL = "1 2 3 4 5 6 7 8 9 10 11 12"


def _pitch(tone: engine.Tone) -> float:
    best = engine.figures(tone).best
    return best.pitch_hz if best else 0.0


def _score(tone: engine.Tone) -> float:
    best = engine.figures(tone).best
    return best.score if best else 0.0


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole note of 100 Hz through a large loudspeaker, and what the case changes."""
    out: dict[str, float | str] = {"note_hz": 100.0, "partials": _ALL, "speaker_hz": 0.0, "shift_pct": 0.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="telephone",
        unit="Hz",
        # The voice's own 150 Hz, though the telephone begins at its second partial.
        expected=lambda: 150.0,
        measured=lambda: _pitch(engine.Tone(note_hz=150.0, speaker_hz=300.0)),
        # The peak of an exact repeat: rounding only.
        tolerance=1e-6,
        sources=(_TELEPHONE,),
        setting=_setting(note_hz=150.0, speaker_hz=300.0),
    ),
    Case(
        key="fifth",
        unit="Hz",
        expected=lambda: 100.0,
        measured=lambda: _pitch(engine.Tone(partials=(2, 3))),
        tolerance=1e-6,
        sources=(_RESIDUE_DE,),
        setting=_setting(partials="2 3"),
    ),
    Case(
        key="evens",
        unit="Hz",
        # The greatest common divisor of 200, 400 and 600 Hz.
        expected=lambda: 200.0,
        measured=lambda: _pitch(engine.Tone(partials=(2, 4, 6))),
        tolerance=1e-6,
        sources=(_DIVISOR,),
        setting=_setting(partials="2 4 6"),
    ),
    Case(
        key="shifted",
        unit="Hz",
        # 200 Hz and the "≈ 20 Hz" the pitch moves by: 220 Hz. The model says 217.6 Hz.
        expected=lambda: 200.0 + 20.0,
        measured=lambda: _pitch(engine.Tone(note_hz=200.0, partials=(4, 5, 6), shift_pct=45.0)),
        # The source's 20 Hz is a rounded value.
        tolerance=0.02,
        sources=(_SHIFTED,),
        setting=_setting(note_hz=200.0, partials="4 5 6", shift_pct=45.0),
    ),
    Case(
        key="slope",
        unit="Hz",
        # 1840, 2040 and 2240 Hz: 40 Hz above the partials 9, 10, 11 of 200 Hz; 200 + 40/10 = 204 Hz.
        expected=lambda: 200.0 + 40.0 / 10,
        measured=lambda: _pitch(engine.Tone(note_hz=200.0, partials=(9, 10, 11), shift_pct=20.0)),
        # The rule takes the middle partial alone; its neighbours pull the peak back by 0.03 Hz.
        tolerance=1e-3,
        sources=(_SLOPE,),
        derived=True,
        setting=_setting(note_hz=200.0, partials="9 10 11", shift_pct=20.0),
    ),
    Case(
        key="line",
        unit="",
        # An exact repeat after 10 ms, on a straight line from 1 to naught at 33 ms: 1 − 10/33 = 0.697.
        expected=lambda: 1 - 10 / 33,
        measured=lambda: _score(engine.Tone(speaker_hz=300.0)),
        tolerance=1e-6,
        sources=(_LINE,),
        derived=True,
        setting=_setting(speaker_hz=300.0),
    ),
)
