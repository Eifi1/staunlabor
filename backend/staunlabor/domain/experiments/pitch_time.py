"""A voice played faster: by running the recording faster, which raises it, or by
cutting it into short pieces and laying them over one another, which need not.

The three ways, after J. Driedger and M. Müller, "TSM Toolbox: MATLAB
implementations of time-scale modification algorithms" (DAFx-14, 2014) and
Wikipedia's "Audio time stretching and pitch scaling":

* ``tape``: the recording is run ``speed`` times as fast. Every frequency in it
  is multiplied by ``speed``.
* ``blind``: overlap-add (OLA). Pieces twice the hop ``H`` long, weighted with
  Hann's window, are taken every ``speed * H`` of the recording and laid down
  every ``H``: the seams fall wherever they fall.
* ``matched``: waveform-similarity overlap-add (WSOLA, Verhelst and Roelands
  1993). Each piece may be moved by up to a tolerance either way, to where the
  recording looks most like what would have followed the piece before.

The voice is made here, not recorded: five vowels, four a second (a typical rate
for English after Cruttenden, quoted by Wikipedia's "Speech tempo"), each the talking
tubes' sound (``vowel_tubes``: Story's tracts, Klatt's source and widths) on one
steady pitch, swelling from silence and back.

Left out: consonants, whose clicks the third way stutters or swallows; a pitch
that moves; how well anyone understands the result; the ways that work on the
spectrum (the phase vocoder). A real recording is harder than this voice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise

from staunlabor.domain.experiments import vowel_tubes

METHODS = ("tape", "blind", "matched")
#: The samples of the recording and of what is played, a second.
RATE_HZ = 16000
#: What is said, and how fast.
PHRASE = ("a", "i", "o", "u", "e")
SYLLABLES_S = 4.0
#: How long a vowel swells and fades, s.
EDGE_S = 0.03
#: The voice's effective value while a vowel is full.
LOUDNESS = 0.12
#: A shift further out is taken only if it fits better by more than this, a sample: two places a whole
#: period apart fit alike up to rounding, and the nearer one is meant.
EVEN = 1e-9
#: The pitch is sought between these, Hz, on every `STRIDE`-th sample, and the shortest repeat
#: that is `NEARLY` as good as the best is taken, since two periods repeat as well as one.
SOUGHT_HZ = (36.0, 800.0)
STRIDE = 3
NEARLY = 0.9

SPEED = (0.5, 3.0)
PITCH_HZ = (80.0, 250.0)
PIECE_MS = (10.0, 80.0)
TOLERANCE_MS = (0.0, 10.0)


@dataclass(frozen=True)
class Setup:
    """The way, the speed, the voice's pitch, a piece's length and how far it may be moved."""

    method: str = "tape"
    speed: float = 2.0
    pitch_hz: float = 120.0
    piece_ms: float = 25.0
    tolerance_ms: float = 5.0

    def __post_init__(self) -> None:
        if self.method not in METHODS:
            raise ValueError("the way is tape, blind or matched")
        for value, (low, high), what in (
            (self.speed, SPEED, "the speed is 0.5 to 3"),
            (self.pitch_hz, PITCH_HZ, "the voice is 80 to 250 Hz"),
            (self.piece_ms, PIECE_MS, "a piece is 10 to 80 ms long"),
            (self.tolerance_ms, TOLERANCE_MS, "a piece is moved by 0 to 10 ms"),
        ):
            if not low <= value <= high:
                raise ValueError(what)


@dataclass(frozen=True)
class Played:
    """What is played, and where in the recording each piece's middle was taken (samples; none for ``tape``)."""

    samples: list[float]
    middles: list[int]


@dataclass(frozen=True)
class SpeedFigures:
    """The page's numbers."""

    recording_s: float
    played_s: float
    syllables_s: float
    #: The pitch measured in what is played: how often a second it repeats itself.
    heard_hz: float
    #: The recording passed over at each seam (below naught: played twice), s, and in periods of the voice.
    skipped_s: float
    skipped_periods: float
    #: The cuts a second; the furthest a piece ever has to be moved to fit: half a period, s.
    cuts_hz: float
    enough_s: float
    #: What is left of the lowest tone in the middle of a seam, on average.
    seam: float


def _nearest(value: float) -> int:
    """The nearest whole number, halves upwards, as the browser's ``Math.round``."""
    return math.floor(value + 0.5)


@lru_cache(maxsize=32)
def _strengths(vowel: str, pitch_hz: float) -> tuple[float, ...]:
    """The harmonics' amplitudes of ``vowel``, together `LOUDNESS` strong."""
    tube = vowel_tubes.preset("mri", vowel)
    sound = vowel_tubes.speed_of_sound_m_s(vowel_tubes.TEMPERATURE_C)
    levels = vowel_tubes.harmonics(pitch_hz, vowel_tubes.formants_hz(tube, sound, True))
    size = math.sqrt(sum(v * v for v in levels) / 2)
    return tuple(LOUDNESS * v / size for v in levels)


def spoken(pitch_hz: float, speed: float) -> list[float]:
    """The phrase, the recording run ``speed`` times as fast; tones above half of `RATE_HZ` are left out."""
    syllable = 1 / SYLLABLES_S
    out = []
    for i in range(_nearest(len(PHRASE) * syllable * RATE_HZ / speed)):
        t = i * speed / RATE_HZ
        place = min(len(PHRASE) - 1, int(t / syllable))
        since = t - place * syllable
        edge = min(1.0, since / EDGE_S, (syllable - since) / EDGE_S)
        turn = 2 * math.pi * pitch_hz * t
        kept = _strengths(PHRASE[place], pitch_hz)[: int(RATE_HZ / 2 / (pitch_hz * speed))]
        value = sum(a * math.sin((n + 1) * turn) for n, a in enumerate(kept))
        out.append(math.sin(math.pi / 2 * max(0.0, edge)) ** 2 * value)
    return out


def _best(voice: list[float], before: int, wanted: int, hop: int, reach: int) -> int:
    """The middle within ``reach`` of ``wanted`` whose rise looks most like what follows the middle ``before``."""

    def at(i: int) -> float:
        return voice[i] if 0 <= i < len(voice) else 0.0

    follows = [at(before + j) for j in range(hop)]
    best, chosen = math.inf, wanted
    for step in range(2 * reach + 1):
        middle = wanted + (step + 1) // 2 * (-1 if step % 2 else 1)
        start = middle - hop
        off = sum((follows[j] - at(start + j)) ** 2 for j in range(hop))
        if off < best - EVEN * hop:
            best, chosen = off, middle
    return chosen


def weight(j: int, hop: int) -> float:
    """Hann's window, ``j`` samples from the piece's middle; two of them a hop apart add up to 1."""
    return math.cos(math.pi * j / (2 * hop)) ** 2


def played(setup: Setup) -> Played:
    """What is played at this setting."""
    if setup.method == "tape":
        return Played(spoken(setup.pitch_hz, setup.speed), [])
    voice = spoken(setup.pitch_hz, 1.0)
    hop = _nearest(setup.piece_ms / 2000 * RATE_HZ)
    reach = _nearest(setup.tolerance_ms / 1000 * RATE_HZ) if setup.method == "matched" else 0
    out = [0.0] * _nearest(len(voice) / setup.speed)
    middles: list[int] = []
    for k in range(math.ceil(len(out) / hop) + 1):
        wanted = _nearest(k * hop * setup.speed)
        middle = _best(voice, middles[-1], wanted, hop, reach) if middles and reach else wanted
        middles.append(middle)
        for j in range(-hop, hop):
            to, source = k * hop + j, middle + j
            if 0 <= to < len(out) and 0 <= source < len(voice):
                out[to] += weight(j, hop) * voice[source]
    return Played(out, middles)


def heard(samples: list[float]) -> float:
    """How often a second ``samples`` repeat themselves: their pitch, as long as it is one."""
    first, last = int(RATE_HZ / SOUGHT_HZ[1]), int(RATE_HZ / SOUGHT_HZ[0])
    likeness = []
    for lag in range(first, last + 1):
        both = own = other = 0.0
        for i in range(0, len(samples) - lag, STRIDE):
            a, b = samples[i], samples[i + lag]
            both += a * b
            own += a * a
            other += b * b
        likeness.append(both / math.sqrt(own * other))
    floor = NEARLY * max(likeness[1:-1])
    k = next(
        i
        for i in range(1, len(likeness) - 1)
        if likeness[i] >= floor and likeness[i - 1] <= likeness[i] >= likeness[i + 1]
    )
    before, top, after = likeness[k - 1 : k + 2]
    bend = before - 2 * top + after
    off = 0.0 if bend == 0 else 0.5 * (before - after) / bend
    return RATE_HZ / (first + k + off)


def seam_left(skipped_periods: float) -> float:
    """What is left of a tone in the middle of a seam that passes over so many of its periods: ``|cos(πn)|``."""
    return abs(math.cos(math.pi * skipped_periods))


def _seams(setup: Setup, middles: list[int]) -> float:
    """The lowest tone's rest in the middle of a seam, over all seams of this setting."""
    if not middles:
        return 1.0
    hop = _nearest(setup.piece_ms / 2000 * RATE_HZ)
    rests = [seam_left((after - before - hop) * setup.pitch_hz / RATE_HZ) for before, after in pairwise(middles)]
    return sum(rests) / len(rests)


def figures(setup: Setup) -> SpeedFigures:
    """The page's numbers for this setting."""
    result = played(setup)
    hop_s = setup.piece_ms / 2000
    return SpeedFigures(
        recording_s=len(PHRASE) / SYLLABLES_S,
        played_s=len(PHRASE) / SYLLABLES_S / setup.speed,
        syllables_s=SYLLABLES_S * setup.speed,
        heard_hz=heard(result.samples),
        skipped_s=(setup.speed - 1) * hop_s,
        skipped_periods=(setup.speed - 1) * hop_s * setup.pitch_hz,
        cuts_hz=1 / hop_s,
        enough_s=1 / (2 * setup.pitch_hz),
        seam=_seams(setup, result.middles),
    )
