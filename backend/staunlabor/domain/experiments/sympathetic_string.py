"""The string nobody plucks (the page ``pianoanswers``): somebody sings into a piano whose dampers are raised, and which of
its 88 strings answer, by which of their partials, how strongly, and how nearly the pitch must be met.

**The voice** is one steady note: a whistle with a single partial, or a vowel, whose partials are those of the page
``vowels`` (:func:`vowel_tubes.harmonics`: Klatt's source through Arai's plate tubes for a, i and u).

**The strings**, one a key, tuned by the numbers from A4 = 440 Hz, their partials a little too high for their stiffness
(:mod:`stretched_octave`, the grand). The voice shakes the soundboard, the board one end of every string (H. L. F. Helmholtz,
*On the Sensations of Tone*, trans. A. J. Ellis, p. 39). A push that comes back from the far end meets the next one after
``1/f₁``: in step it is carried on, out of step it is undone. So a partial ``δ`` (rad/s) beside the tone, dying away as
``e^(−αt)``, has after ``S`` seconds a swing of ``2f₁·|1 − e^(−(α + iδ)S)|/|α + iδ|`` times the board's (derived: a string with
one end moved, its velocity against the board's, slow against the tone itself). When the voice stops, the swing dies as ``e^(−αt)``.

**How long a string rings** is one number for all strings and partials, the visitor's: the time in which its amplitude falls
to a tenth, 20 dB. It starts at 3.4 s, what K. Wogram measured for D3 on a small upright (*Five lectures on the acoustics
of the piano*, Stockholm 1990); that piano's own notes ran from 0.7 to 3.8 s in his text, one beside the other.

**The levels** are measured against a string tuned exactly to the sung note and pushed by the voice's strongest partial: 0 dB.
That a string "answers" from -20 dB on is the page's own choice.

**What it leaves out.** A voice wavers, this one does not; the soundboard takes all tones alike; high partials die sooner
than low ones; two and three strings to a key, tuned octaves a little wide (``pianostretch``), strings that wake each other;
the treble strings that have no dampers at all; and how loudly each string is heard in the room.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.stretched_octave import equal_hz, partial_hz, stiffness
from staunlabor.domain.experiments.vowel_tubes import (
    TEMPERATURE_C,
    formants_hz,
    harmonics,
    preset,
    speed_of_sound_m_s,
)

VOICES = ("whistle", "a", "i", "u")
#: All dampers up (the pedal), or those of one key held down without a stroke.
FREE = ("pedal", "one")
#: The keyboard, counted from its left end; the keys that can be sung, E2 to A4; how far beside the key, cents.
KEYS = (1, 88)
SUNG = (20, 49)
CENTS = (-50.0, 50.0)
#: How long is sung, and how long a string takes to fall to a tenth of its amplitude, s.
SING_S = (0.5, 10.0)
RING_S = (0.3, 10.0)
STRINGS = "grand"
#: From here on, dB, a string counts as answering; below the floor nothing is told apart.
ANSWERS_DB = -20.0
FLOOR_DB = -60.0


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{name} must be {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Song:
    """What is sung, on which key and how many cents beside it, for how long; which dampers are up, and with ``one`` which key
    is held; and how long a string rings: to a tenth of its amplitude, s."""

    voice: str = "a"
    key: int = 37
    cents: float = 0.0
    sing_s: float = 2.0
    ring_s: float = 3.4
    free: str = "pedal"
    held: int = 40

    def __post_init__(self) -> None:
        if self.voice not in VOICES:
            raise ValueError("the voice is a whistle or sings a, i or u")
        if self.free not in FREE:
            raise ValueError("the dampers are up for all strings or for one")
        for name, key, bounds in (("key", self.key, SUNG), ("held", self.held, KEYS)):
            if key not in range(bounds[0], bounds[1] + 1):
                raise ValueError(f"{name} is a whole number from {bounds[0]} to {bounds[1]}")
        _within("cents", self.cents, CENTS)
        _within("sing_s", self.sing_s, SING_S)
        _within("ring_s", self.ring_s, RING_S)


@dataclass(frozen=True)
class Answer:
    """One string: its key, its swing, dB, and the pair that wakes it most: the voice's partial, the string's own, that one's
    frequency, Hz, and how far it lies above the voice's, cents."""

    key: int
    db: float
    voice_partial: int
    string_partial: int
    hz: float
    gap_cents: float


@dataclass(frozen=True)
class SongFigures:
    """What the page shows: the sung note, Hz; how many strings answer; the string that answers most; the level of the sung
    note's own string, dB; how far beside its string a tone may lie, cents, until a tenth of the intensity is left; and what the
    string that answers most would come to, dB, if its best pair met exactly: below :data:`ANSWERS_DB` the gap is not what keeps
    it still."""

    sung_hz: float
    answering: int
    loudest: Answer
    own_db: float
    tenth_cents: float
    met_db: float


def sung_hz(song: Song) -> float:
    """The sung note: its key by the numbers, and the cents beside it."""
    return equal_hz(song.key) * 2 ** (song.cents / 1200)


@lru_cache(maxsize=len(VOICES))
def _formants(vowel: str) -> tuple[float, ...]:
    return formants_hz(preset("plates", vowel), speed_of_sound_m_s(TEMPERATURE_C), True)


def voice_levels(song: Song) -> tuple[float, ...]:
    """The voice's partials, from the first on, each over the strongest."""
    return (1.0,) if song.voice == "whistle" else harmonics(sung_hz(song), _formants(song.voice))


def _fading(ring_s: float) -> float:
    """``α``, 1/s: the amplitude falls to a tenth in ``ring_s``."""
    return math.log(10) / ring_s


def _gathered(fading: float, beside_hz: float, sing_s: float) -> float:
    """What a partial has gathered after ``sing_s``, s: as many seconds of pushes in step."""
    rate = complex(fading, math.tau * beside_hz)
    return abs(1 - cmath.exp(-rate * sing_s)) / abs(rate)


def _nearest(first_hz: float, b: float, hz: float) -> tuple[int, ...]:
    """The string's partials just below and just above ``hz``; all others lie farther off than one another."""
    ratio = hz / first_hz
    number = math.sqrt((math.sqrt(1 + 4 * b * (1 + b) * ratio * ratio) - 1) / (2 * b))
    below = math.floor(number)
    return (below, below + 1) if below > 0 else (1,)


def _answer(song: Song, key: int, levels: tuple[float, ...], time_s: float) -> Answer:
    first_hz, b = equal_hz(key), stiffness(STRINGS, key)
    fading, voice_hz = _fading(song.ring_s), sung_hz(song)
    sung_s = min(time_s, song.sing_s)
    total, most, pair = 0.0, -1.0, (1, 1, first_hz, 0.0)
    for index, level in enumerate(levels):
        tone_hz = (index + 1) * voice_hz
        for number in _nearest(first_hz, b, tone_hz):
            own_hz = partial_hz(first_hz, b, number)
            swing = level * _gathered(fading, own_hz - tone_hz, sung_s)
            total += swing * swing
            if swing > most:
                most, pair = swing, (index + 1, number, own_hz, 1200 * math.log2(own_hz / tone_hz))
    # 0 dB: a string of the sung pitch, exactly met by the strongest partial for the whole time.
    share = math.sqrt(total) * first_hz / (voice_hz * _gathered(fading, 0.0, song.sing_s))
    share *= math.exp(-fading * (time_s - sung_s))
    db = 20 * math.log10(share) if share > 0 else FLOOR_DB
    return Answer(key, max(FLOOR_DB, db), *pair)


def answers(song: Song, time_s: float) -> tuple[Answer, ...]:
    """Every string whose damper is up, from the lowest on, ``time_s`` after the voice began."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("the time is naught or more")
    levels = voice_levels(song)
    keys = range(KEYS[0], KEYS[1] + 1) if song.free == "pedal" else (song.held,)
    return tuple(_answer(song, key, levels, time_s) for key in keys)


def beside_db(song: Song, cents: float) -> float:
    """How much weaker, dB, the sung key's own string swings after the song by a pure tone ``cents`` beside it than by one that
    meets it."""
    first_hz, fading = equal_hz(song.key), _fading(song.ring_s)
    beside_hz = first_hz * (2 ** (cents / 1200) - 1)
    return 20 * math.log10(_gathered(fading, beside_hz, song.sing_s) / _gathered(fading, 0.0, song.sing_s))


def _tenth_cents(song: Song) -> float:
    """The first place above its string where a pure tone leaves a tenth of the intensity, -10 dB."""
    low, high = 0.0, 0.05
    while beside_db(song, high) > -10:
        low, high = high, high + 0.05
    for _ in range(50):
        middle = (low + high) / 2
        if beside_db(song, middle) > -10:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _met_db(song: Song, answer: Answer) -> float:
    """``answer``'s level as the voice stops, had its best pair met exactly: that pair's share taken out and put in whole."""
    fading, tone_hz = _fading(song.ring_s), answer.voice_partial * sung_hz(song)
    kept = _gathered(fading, answer.hz - tone_hz, song.sing_s) / _gathered(fading, 0.0, song.sing_s)
    whole = voice_levels(song)[answer.voice_partial - 1] * equal_hz(answer.key) / sung_hz(song)
    return 10 * math.log10(10 ** (answer.db / 10) + whole * whole * (1 - kept * kept))


def figures(song: Song) -> SongFigures:
    """What the page shows of ``song`` at the moment the voice stops."""
    found = answers(song, song.sing_s)
    loudest = max(found, key=lambda answer: answer.db)
    return SongFigures(
        sung_hz=sung_hz(song),
        answering=sum(answer.db >= ANSWERS_DB for answer in found),
        loudest=loudest,
        own_db=_answer(song, song.key, voice_levels(song), song.sing_s).db,
        tenth_cents=_tenth_cents(song),
        met_db=_met_db(song, loudest),
    )
