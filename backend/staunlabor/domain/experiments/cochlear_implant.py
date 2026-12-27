"""Hearing with 20 wires (the page ``implant``): a tune and five vowels sent through a cochlear implant's few channels.

An implant's sound processor splits the sound into bands of pitch, one for each channel, and keeps of each band only its
envelope: how strong it is, moment by moment. The fine wave inside the band is dropped; a train of pulses on that channel's
electrode carries the strength to the auditory nerve (Zeng, Rebscher, Harrison, Sun and Feng, IEEE Rev. Biomed. Eng. 1, 2008,
115, §III; the US institute NIDCD, "Cochlear Implants"). Researchers let people with healthy ears hear what is left by
giving every band's strength to a noise or a tone of that band (Shannon and others, Science 270, 1995, 303; Wikipedia,
"Vocoder": "noise and tone vocoding is used to simulate the effects of cochlear implants").

**The bands** (:func:`edges_hz`). From 100 to 8000 Hz, the range of the Nucleus Freedom in Zeng's Table I, cut into pieces of
equal length on the inner ear's membrane by Greenwood's map, ``f = 165.4·(10^(2.1·x) − 0.88)`` (``cochlea_map.py``). Every
real processor has a table of its own; equal lengths are this page's choice. The bands' walls are sharp.

**The tune** (:func:`_tune`). The first two lines of "Ah ! vous dirai-je, maman" (Wikipedia, "Twinkle, Twinkle, Little
Star", §Melody) whistled in pure tones: 14 notes, six pitches, seven changes of pitch. A pure tone lies in one band, so what is
sent is one channel's number: two notes in one band are sent alike. A change of pitch is kept if the channel changes.

**The vowels** (:func:`vowel_partials`). a, e, i, o and u as the exhibit ``vowels`` has them: a voice's harmonics through the
tract of Story's MRI pictures, in air of 20 °C (``vowel_tubes.py``). A band's strength is the root of the mean of its
square; of many harmonics that is the sum of their powers (Parseval), so :func:`_powers` adds them up.

**Telling them apart** (:func:`_nearest`). The page's listener is a calculator that knows the five vowels' smooth spectra. It
compares, in decibels, every channel that got anything with what each vowel would send there, whatever the loudness, and takes
the one whose differences scatter least. It asks what the channels still carry, not what a person hears. With one channel there
is nothing to compare, and it names none.

**What it leaves out.** All that changes in time: consonants, the notes' beginnings, and the beat of a voice's harmonics in
one band, which real envelopes carry and from which a voice's pitch can be guessed up to 300 to 500 Hz (Zeng). The logarithm
that squeezes the strengths into the nerve's narrow range; choosing only the strongest channels at any moment; the current
of one electrode reaching its neighbours' nerve fibres (implant users gained up to seven or eight electrodes only, listeners
with healthy ears up to at least 20 channels: Friesen and others, J. Acoust. Soc. Am. 110, 2001, 1150); that electrodes 25
mm deep reach only to the place of some 513 Hz (Wikipedia, "Greenwood function"), so that what arrives is shifted; and what
a brain learns in months.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from functools import cache

from staunlabor.domain.experiments import cochlea_map, vowel_tubes

#: The pitches the processor takes in, Hz (Nucleus Freedom: Zeng and others 2008, Table I).
RANGE_HZ = (100.0, 8000.0)
#: How many channels the page can have.
CHANNELS = (1, 32)
#: The tune's notes, semitones above its first.
TUNE = (0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0)
#: How often its pitch changes.
CHANGES = 7
#: The tune's first note: the slider's ends, Hz.
NOTE_HZ = (200.0, 2000.0)
#: The voice's pitch: the slider's ends, Hz.
VOICE_HZ = (80.0, 300.0)
#: The step at which a vowel's smooth spectrum is summed, Hz.
GRID_HZ = 20.0
#: The chart's averages: the tune begun on each of 12 semitones from here on, Hz, and the voices, Hz.
CHART_NOTE_HZ = 440 * 2 ** (3 / 12)
CHART_VOICES_HZ = tuple(100.0 + 20 * i for i in range(11))


@dataclass(frozen=True)
class Setup:
    """The number of channels, the tune's first note, Hz (at first the C above the A of 440 Hz), and the voice's pitch, Hz."""

    channels: int = 4
    note_hz: float = 523.3
    voice_hz: float = 120.0

    def __post_init__(self) -> None:
        if self.channels != int(self.channels) or not CHANNELS[0] <= self.channels <= CHANNELS[1]:
            raise ValueError("there are 1 to 32 channels")
        if not NOTE_HZ[0] <= self.note_hz <= NOTE_HZ[1]:
            raise ValueError("the tune starts at 200 to 2000 Hz")
        if not VOICE_HZ[0] <= self.voice_hz <= VOICE_HZ[1]:
            raise ValueError("the voice is 80 to 300 Hz")


@dataclass(frozen=True)
class ImplantFigures:
    """What the page shows: the bands' edges and middles, Hz, their length on the membrane, mm, how many of the healthy ear's
    filters fit side by side into the same range; the tune's notes, Hz, the channel of each, how many of its six pitches and
    seven changes are left, and how far the worst note comes out from its pitch, semitones; every vowel's power in every
    channel as a share of the whole, the vowel the comparison names (none: ""), and how many are right."""

    edges_hz: tuple[float, ...]
    centres_hz: tuple[float, ...]
    wide_mm: float
    ear_filters: float
    notes_hz: tuple[float, ...]
    note_channels: tuple[int, ...]
    pitches_kept: int
    changes_kept: int
    off_semitones: float
    vowel_shares: tuple[tuple[float, ...], ...]
    named: tuple[str, ...]
    right: int


@dataclass(frozen=True)
class CurvePoint:
    """For ``channels``: the share of the tune's changes kept and of the vowels named rightly, per cent, on average."""

    channels: int
    changes_pct: float
    vowels_pct: float


#: The deep end of the range on the membrane and the shallow one, mm from the window.
_DEEP_MM = cochlea_map.place_mm(RANGE_HZ[0])
_SHALLOW_MM = cochlea_map.place_mm(RANGE_HZ[1])


def _at(share: float) -> float:
    """The pitch at ``share`` of the way from the range's low end to its high one, Hz."""
    return cochlea_map.frequency_at(_DEEP_MM + (_SHALLOW_MM - _DEEP_MM) * share)


def edges_hz(channels: int) -> tuple[float, ...]:
    """The bands' edges, Hz: equal lengths of the membrane."""
    return tuple(_at(i / channels) for i in range(channels + 1))


def channel_of(hz: float, channels: int) -> int | None:
    """The band ``hz`` falls into, counted from 0 at the low end; none outside the range."""
    if not RANGE_HZ[0] <= hz <= RANGE_HZ[1]:
        return None
    share = (_DEEP_MM - cochlea_map.place_mm(hz)) / (_DEEP_MM - _SHALLOW_MM)
    return min(channels - 1, int(share * channels))


def _ear_filters() -> float:
    """``∫ df/ERB(f)`` over the range: the healthy ear's filters laid side by side."""
    low, high = (cochlea_map.erb_hz(hz) for hz in RANGE_HZ)
    return math.log(high / low) / (24.7 * 4.37 / 1000)


def _tune(note_hz: float, channels: int) -> tuple[tuple[float, ...], tuple[int, ...], int]:
    """The tune's notes, Hz, the channel of each, and how many changes of pitch also change the channel."""
    notes = tuple(note_hz * 2 ** (semitones / 12) for semitones in TUNE)
    into = tuple(channel_of(hz, channels) or 0 for hz in notes)
    # A repeated note stays in its band, so every change of band is a change of pitch.
    return notes, into, sum(a != b for a, b in itertools.pairwise(into))


@cache
def _formants() -> dict[str, tuple[float, ...]]:
    """Every vowel's formants, Hz: Story's tracts in air of 20 °C, their lips open to the room."""
    sound = vowel_tubes.speed_of_sound_m_s(vowel_tubes.TEMPERATURE_C)
    return {v: vowel_tubes.formants_hz(vowel_tubes.preset("mri", v), sound, True) for v in vowel_tubes.VOWELS}


def vowel_partials(vowel: str, voice_hz: float) -> tuple[tuple[float, float], ...]:
    """The harmonics of ``vowel`` sung at ``voice_hz``: each one's pitch, Hz, and strength over the strongest's."""
    strengths = vowel_tubes.harmonics(voice_hz, _formants()[vowel])
    return tuple(((i + 1) * voice_hz, strength) for i, strength in enumerate(strengths))


def _powers(partials: tuple[tuple[float, float], ...], channels: int) -> list[float]:
    """What of the partials' power falls into each band: the square of its envelope."""
    out = [0.0] * channels
    for hz, strength in partials:
        into = channel_of(hz, channels)
        if into is not None:
            out[into] += strength * strength
    return out


@cache
def _known(channels: int) -> dict[str, list[float]]:
    """What the comparison knows: each vowel's smooth spectrum, its power summed over each band."""
    grid = [RANGE_HZ[0] + (i + 0.5) * GRID_HZ for i in range(int((vowel_tubes.TOP_HZ - RANGE_HZ[0]) / GRID_HZ))]
    return {
        v: _powers(tuple((hz, vowel_tubes.level(hz, formants)) for hz in grid), channels)
        for v, formants in _formants().items()
    }


def _nearest(powers: list[float], channels: int) -> str:
    """The vowel whose known spectrum differs from ``powers`` most evenly, dB, over the bands that got anything."""
    used = [i for i, power in enumerate(powers) if power > 0]
    if len(used) < 2:
        return ""
    best, least = "", math.inf
    for vowel, known in _known(channels).items():
        apart = [10 * math.log10(powers[i] / known[i]) for i in used]
        mean = sum(apart) / len(apart)
        scatter = sum((d - mean) ** 2 for d in apart)
        if scatter < least:
            best, least = vowel, scatter
    return best


def figures(s: Setup) -> ImplantFigures:
    """The page's numbers for ``s``."""
    n = s.channels
    centres = tuple(_at((i + 0.5) / n) for i in range(n))
    notes, into, changes = _tune(s.note_hz, n)
    sent = [_powers(vowel_partials(v, s.voice_hz), n) for v in vowel_tubes.VOWELS]
    named = tuple(_nearest(powers, n) for powers in sent)
    return ImplantFigures(
        edges_hz=edges_hz(n),
        centres_hz=centres,
        wide_mm=(_DEEP_MM - _SHALLOW_MM) / n,
        ear_filters=_ear_filters(),
        notes_hz=notes,
        note_channels=into,
        pitches_kept=len(set(into)),
        changes_kept=changes,
        off_semitones=max(abs(12 * math.log2(centres[c] / hz)) for c, hz in zip(into, notes, strict=True)),
        vowel_shares=tuple(tuple(power / sum(powers) for power in powers) for powers in sent),
        named=named,
        right=sum(a == b for a, b in zip(named, vowel_tubes.VOWELS, strict=True)),
    )


def curve() -> tuple[CurvePoint, ...]:
    """What survives for every number of channels, averaged over the tune's keys and the voices' pitches."""
    out = []
    sung = [(v, vowel_partials(v, voice)) for voice in CHART_VOICES_HZ for v in vowel_tubes.VOWELS]
    for n in range(CHANNELS[0], CHANNELS[1] + 1):
        kept = sum(_tune(CHART_NOTE_HZ * 2 ** (key / 12), n)[2] for key in range(12))
        right = sum(_nearest(_powers(partials, n), n) == v for v, partials in sung)
        out.append(CurvePoint(n, 100 * kept / (12 * CHANGES), 100 * right / len(sung)))
    return tuple(out)
