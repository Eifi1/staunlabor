"""The endless scale, checked: a key's partials an octave apart, a step
shifting each a semitone, twelve steps giving the first spectrum again, the
envelope's weights as a raised cosine, Wikipedia's example of two partials
equally loud half an octave either side of the peak, and two tones half an
octave apart whose spectra stand equally high.

The plan named a Gaussian envelope "centred near 500 Hz"; Shepard's was a
cosine (as Wikipedia quotes him), and the engine takes a raised cosine over
log frequency, peaking at C5, 523.25 Hz. Wikipedia's construction names its
example's peak "B4", but has F♯4 and F♯5 equally loud, which a raised cosine
gives only centred between them, at C5; the case ``middle`` takes it so.

The page draws the browser port (``simulate/shepard.ts``), held to this
engine by ``engine-cases.json``. What is measured here is the engine the port
copies: the partials the page draws as bars and plays, :func:`partials`, and
the spectrum's centre, :func:`centre_hz`.
"""

from __future__ import annotations

import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shepard as engine

_WIKI_URL = "https://en.wikipedia.org/wiki/Shepard_tone"
_DEUTSCH_URL = "https://acousticstoday.org/wp-content/uploads/2017/09/Article_1of3_from_ATCODK_6_3.pdf"
_DEUTSCH_CITE = "Deutsch, “The paradox of pitch circularity”, Acoustics Today 6(3), 8–14 (2010)"

_LEAD = Source(
    cite="Wikipedia, “Shepard tone”, the lead, citing Shepard, J. Acoust. Soc. Am. 36, 2346 (1964)",
    url=_WIKI_URL,
    quote="A Shepard tone, named after Roger Shepard, is a sound consisting of a superposition of sine waves "
    "separated by octaves. When played with the bass pitch of the tone moving upward or downward, it is referred "
    "to as the Shepard scale. This creates the auditory illusion of a tone that seems to continually ascend or "
    "descend in pitch, yet which ultimately gets no higher or lower.",
)
_TEN_PARTIALS = Source(
    cite=f"{_DEUTSCH_CITE}, p. 8",
    url=_DEUTSCH_URL,
    quote="Shepard synthesized a bank of complex tones, each of which consisted of 10 partials that were separated "
    "by octaves. The amplitudes of the partials were scaled by a fixed, bell-shaped spectral envelope, so that those "
    "in the middle of the musical range were highest, while the amplitudes of the others fell off gradually along "
    "either side of the log frequency continuum, sinking below the threshold of audibility at the extremes (Fig. 3).",
)
_SEMITONE = Source(
    cite="Slaney, The Correlogram Museum (Stanford CCRMA), “ASA 27 – Circularity in pitch judgment”, the "
    "description of the Acoustical Society of America's Auditory Demonstrations, No. 27",
    url="https://ccrma.stanford.edu/~malcolm/correlograms/text/52%20Circularity%20In%20Pitch%20Judgment.html",
    quote="The demonstration uses a cyclic set of complex tones, each composed of 10 partials separated by octave "
    "intervals. The tones are cosinusoidally filtered to produce the sound level distribution shown below, and the "
    "frequencies of the partials are shifted upward in steps corresponding to a musical semitone (approx. 6%).",
)
_SHIFT = Source(
    cite=f"{_DEUTSCH_CITE}, p. 9 and Fig. 3",
    url=_DEUTSCH_URL,
    quote="When the pitch class circle is repeatedly traversed in clockwise steps, one obtains the impression of a "
    "scale that ascends endlessly in pitch: C# sounds higher than C; D as higher than C#, D# as higher than D; A# as "
    "higher than A; B as higher than A#; C as higher than B; and so on endlessly. … Fig. 3. Spectral representation "
    "of Shepard’s algorithm for generating pitch circularity. Circularity is obtained by rigidly shifting the "
    "partials up or down in log frequency, while the spectral envelope is held fixed.",
)
_THIRTEENTH = Source(
    cite="Wikipedia, “Shepard tone”, §Construction",
    url=_WIKI_URL,
    quote="As a conceptual example of an ascending Shepard scale, the first tone could be an almost inaudible C4 "
    "(middle C) and a loud C5 (an octave higher). The next would be a slightly louder C♯4 and a slightly quieter "
    "C♯5; the next would be a still louder D4 and a still quieter D5. The two frequencies would be equally loud at "
    "the middle of the octave (F♯4 and F♯5), and the twelfth tone would be a loud B4 and an almost inaudible B5 "
    "with the addition of an almost inaudible B3. The thirteenth tone would then be the same as the first, and the "
    "cycle could continue indefinitely.",
)
_RAISED_COSINE = Source(
    cite="Wikipedia, “Shepard tone”, §Construction, quoting Shepard (1964)",
    url=_WIKI_URL,
    quote="(In other words, each tone consists of two sine waves with frequencies separated by octaves; the "
    "intensity of each is e.g. a raised cosine function of its separation in semitones from a peak frequency, which "
    'in the above example would be B4. According to Shepard, "almost any smooth distribution that tapers off to '
    'subthreshold levels at low and high frequencies would have done as well as the cosine curve actually employed."',
)
_HALF_OCTAVE = Source(
    cite=f"{_DEUTSCH_CITE}, p. 9, reporting Shepard (1964)",
    url=_DEUTSCH_URL,
    quote="To demonstrate that such tones have circular properties when the position of the spectral envelope "
    "remains fixed, Shepard presented listeners with ordered pairs of such tones, and they judged for each pair "
    "whether it formed an ascending or a descending pattern. When the tones within a pair were separated by a small "
    "distance along the pitch class circle, judgments of relative height were determined entirely by proximity. As "
    "the distance between the tones increased, the tendency to follow by proximity lessened, and when the tones were "
    "separated by a half-octave, averaging across pitch classes and across a large group of subjects, ascending and "
    "descending judgments occurred equally often.",
)
_BISTABLE = Source(
    cite="Wikipedia, “Shepard tone”, §Tritone paradox",
    url=_WIKI_URL,
    quote="A sequentially played pair of Shepard tones separated by an interval of a tritone (half an octave) "
    "produces the tritone paradox. Shepard had predicted that the two tones would constitute a bistable figure, the "
    "auditory equivalent of the Necker cube, that could be heard ascending or descending, but never both at the same "
    "time.",
)

#: The page's envelope: six octaves, peaking at C5.
_ENVELOPE = engine.Envelope()
#: Wikipedia's example: two partials, the envelope two octaves wide round C5.
_TWO = engine.Envelope(octaves=2)

#: The keys, as steps from C: A, F♯.
_A = 9
_F_SHARP = 6
#: A semitone and an octave, written out again rather than taken from the engine.
_SEMITONE_RATIO = 2 ** (1 / 12)
_OCTAVE_RATIO = 2.0
#: C4, an octave below the page's peak, C5; the envelope reaches 36 semitones
#: either side of its peak.
_C4_FROM_PEAK = -12
_HALF_WIDTH = 36


def _farthest(values: list[float], target: float) -> float:
    """The value farthest from ``target``: one off is all a case needs."""
    return max(values, key=lambda v: abs(v - target))


def _octave_ratios() -> float:
    """The A key's partials, each over the one below it."""
    tone = engine.partials(_ENVELOPE, _A)
    return _farthest([hi.hz / lo.hz for lo, hi in itertools.pairwise(tone)], _OCTAVE_RATIO)


def _semitone_ratios() -> float:
    """Every partial of the C♯ key over the C key's in its place: at C each
    stands on a whole octave above the envelope's bottom, so none has left."""
    before, after = engine.partials(_ENVELOPE, 0), engine.partials(_ENVELOPE, 1)
    return _farthest([b.hz / a.hz for a, b in zip(before, after, strict=True)], _SEMITONE_RATIO)


def _cycle_difference() -> float:
    """The twelfth step's spectrum against the first's: the largest share by
    which a partial's frequency differs, or its weight."""
    first, twelfth = engine.partials(_ENVELOPE, 0), engine.partials(_ENVELOPE, 12)
    if len(first) != len(twelfth):
        return math.inf
    return max(max(abs(b.hz / a.hz - 1), abs(b.weight - a.weight)) for a, b in zip(first, twelfth, strict=True))


def _weight_c4() -> float:
    """C4's bar under the C key: the partial nearest 261.63 Hz."""
    c4 = engine.C0_HZ * 2**4
    return min(engine.partials(_ENVELOPE, 0), key=lambda p: abs(p.hz - c4)).weight


def _raised_cosine(semitones_from_peak: float, half_width: float) -> float:
    """The source's raised cosine of the separation from the peak:
    ½·(1 + cos(π·d/D)), nothing beyond ``D``."""
    if abs(semitones_from_peak) >= half_width:
        return 0.0
    return 0.5 * (1 + math.cos(math.pi * semitones_from_peak / half_width))


def _middle_ratio() -> float:
    """Wikipedia's two partials at F♯: F♯5's weight over F♯4's."""
    lower, upper = engine.partials(_TWO, _F_SHARP)
    return upper.weight / lower.weight


def _half_octave_ratio() -> float:
    """The F♯ key's spectrum's centre over the C key's."""
    return engine.centre_hz(_ENVELOPE, _F_SHARP) / engine.centre_hz(_ENVELOPE, 0)


def _setting(step: int, envelope: engine.Envelope = _ENVELOPE) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the key and the envelope."""
    return {"step": float(step), "octaves": float(envelope.octaves), "peak_hz": envelope.peak_hz}


CASES: tuple[Case, ...] = (
    Case(
        key="octaves",
        unit="",
        expected=lambda: _OCTAVE_RATIO,
        measured=_octave_ratios,
        # Powers of two times one frequency: rounding only.
        tolerance=1e-12,
        sources=(_LEAD, _TEN_PARTIALS),
        setting=_setting(_A),
    ),
    Case(
        key="semitone",
        unit="",
        expected=lambda: _SEMITONE_RATIO,
        measured=_semitone_ratios,
        # As above.
        tolerance=1e-12,
        sources=(_SEMITONE, _SHIFT),
        setting=_setting(1),
    ),
    Case(
        key="cycle",
        unit="",
        # The same spectrum: no difference at all.
        expected=lambda: 0.0,
        measured=_cycle_difference,
        # Twelve semitones are one whole octave, which the engine counts
        # exactly: the difference is none, not merely small.
        tolerance=1e-12,
        sources=(_THIRTEENTH, _SHIFT),
        setting=_setting(12),
    ),
    Case(
        key="weights",
        unit="",
        expected=lambda: _raised_cosine(_C4_FROM_PEAK, _HALF_WIDTH),
        measured=_weight_c4,
        # A cosine at a third of π: rounding only.
        tolerance=1e-12,
        sources=(_RAISED_COSINE, _TEN_PARTIALS),
        setting=_setting(0),
    ),
    Case(
        key="middle",
        unit="",
        # Equally loud.
        expected=lambda: 1.0,
        measured=_middle_ratio,
        # As above.
        tolerance=1e-12,
        sources=(_THIRTEENTH, _RAISED_COSINE),
        setting=_setting(_F_SHARP, _TWO),
    ),
    Case(
        key="half_octave",
        unit="",
        # Neither stands higher: the raised cosine is symmetric about its peak,
        # and half an octave puts the F♯ key's partials exactly between the
        # C key's, mirrored about C5.
        expected=lambda: 1.0,
        measured=_half_octave_ratio,
        # As above.
        tolerance=1e-12,
        sources=(_HALF_OCTAVE, _BISTABLE),
        derived=True,
        setting=_setting(_F_SHARP),
    ),
)
