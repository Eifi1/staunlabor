"""The tone nobody plays (the page ``missingtone``): up to twelve partials of one note,
the visitor strikes out the lowest, and the pitch stays where the lowest was.

**The sound.** Partial ``n`` lies at ``n·f₀ + Δ``: whole multiples of the note while the
shift ``Δ`` is naught, and all moved up by the same amount otherwise (Schouten's
experiment). All are equally strong. A loudspeaker plays the partials from its lowest
frequency on and none below it, a sharp edge where a real one fades.

**Which pitch.** The wave is laid over itself, later by a delay ``τ``, and compared: for
equally strong sines the match (their autocorrelation) is the mean of ``cos 2πfτ``
(Wiener–Khinchin; :func:`match`), 1 where the wave repeats exactly. The phases of the
partials do not enter. Longer delays count for less, down to naught at 33 ms: the linear
weight with which Pressnitzer, Patterson and Krumbholz (J. Acoust. Soc. Am. 109, 2001,
2074, the abstract) matched the lowest pitch that still carries a melody, about 30 Hz.
The model's pitch is ``1/τ`` at the peak with the greatest weighted match
(:func:`repeats`). A peak counts from the period of the lowest sounding partial on: the
sought pitch has all partials above it or at it. That bound is this page's own; without
it a narrow band of high partials would answer with its own middle.

**What it reproduces.** The note without its lowest partials; the first effect of the
pitch shift: 890, 1090 and 1290 Hz are heard some 20 Hz above 200 (Cartwright, González
and Piro, arXiv:nlin/0210065, figure 1f), here 17.6 Hz, though neighbours still lie
200 Hz apart. Near a shift of half a note two pitches fit almost equally well.

**What it leaves out.** The ear itself: its filters, which part low partials and run high
ones together, the nerve's firing, noise, loudness, unequal partials. That low partials
count for more than high ones (dominance), that the slope of the shift is a little
steeper than the model's (the second effect), and that listeners differ: with few
partials some hear the partials instead of the common note. With two or three high
partials of a low note the model itself goes astray and answers with a pitch far above
it; nothing says an ear does. How hearing really finds the pitch is still debated; for some
sounds the autocorrelation gives a pitch nobody hears, or none where one is heard.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The partials there are, and the bounds of the note, Hz, of the loudspeaker's lowest frequency, Hz, and of the shift,
#: per cent of the note.
PARTIALS = 12
NOTE_HZ = (60.0, 400.0)
SPEAKER_HZ = (0.0, 1000.0)
SHIFT_PCT = (0.0, 100.0)
#: The longest delay that still counts, s (Pressnitzer et al. 2001: "less than about 33 ms").
LONGEST_S = 0.033
#: The search for the peaks: places per cycle of the highest partial, and halvings of the step that holds one.
PER_CYCLE = 24
HALVINGS = 50
#: The search begins this share before the lowest partial's period, so a peak right on it is found.
MARGIN = 1e-6
#: Two pitches compete when the second's weighted match is this share of the first's.
WAVERS = 0.9
#: A repeat after twice, three times … the best delay says nothing new: within this of a whole multiple it is no rival.
MULTIPLE = 0.05
#: Up to so many partials are "few": there listeners go apart.
FEW = 3


@dataclass(frozen=True)
class Tone:
    """The note, Hz, the partials the visitor lets sound, the loudspeaker's lowest frequency, Hz, and by how much all
    partials are moved up, per cent of the note."""

    note_hz: float = 100.0
    partials: tuple[int, ...] = tuple(range(1, PARTIALS + 1))
    speaker_hz: float = 0.0
    shift_pct: float = 0.0

    def __post_init__(self) -> None:
        if not NOTE_HZ[0] <= self.note_hz <= NOTE_HZ[1]:
            raise ValueError("the note is 60 to 400 Hz")
        if not all(n in range(1, PARTIALS + 1) for n in self.partials) or len(set(self.partials)) < len(self.partials):
            raise ValueError("the partials are whole numbers from 1 to 12, each once")
        if not SPEAKER_HZ[0] <= self.speaker_hz <= SPEAKER_HZ[1]:
            raise ValueError("the loudspeaker plays from 0 to 1000 Hz on")
        if not SHIFT_PCT[0] <= self.shift_pct <= SHIFT_PCT[1]:
            raise ValueError("the shift is 0 to 100 % of the note")


@dataclass(frozen=True)
class Repeat:
    """One delay after which the wave fits itself best among its neighbours: the delay, s, the pitch it stands for, Hz,
    how well it fits, 1 being exactly, and that with the weight."""

    delay_s: float
    pitch_hz: float
    match: float
    score: float


@dataclass(frozen=True)
class ToneFigures:
    """The partials that sound and their frequencies, Hz; the best repeat, none in silence, and its rival, the next best
    that is no multiple of it, if there is one; whether a partial lies at the pitch, whether two pitches compete, and
    whether the partials are few."""

    sounding: tuple[int, ...]
    frequencies: tuple[float, ...]
    best: Repeat | None
    rival: Repeat | None
    there: bool
    wavers: bool
    few: bool


def frequency(tone: Tone, n: int) -> float:
    """Where partial ``n`` lies, Hz."""
    return tone.note_hz * (n + tone.shift_pct / 100)


def match(frequencies: tuple[float, ...], delay_s: float) -> float:
    """How well the wave fits itself ``delay_s`` later: the mean of the partials' cosines, 1 for an exact repeat."""
    return sum(math.cos(2 * math.pi * f * delay_s) for f in frequencies) / len(frequencies)


def weight(delay_s: float) -> float:
    """How much a repeat after ``delay_s`` counts: less in a straight line, naught from 33 ms on."""
    return max(0.0, 1 - delay_s / LONGEST_S)


def _climb(frequencies: tuple[float, ...], delay_s: float) -> float:
    """The slope of the match, but for a positive factor."""
    return -sum(f * math.sin(2 * math.pi * f * delay_s) for f in frequencies)


def repeats(frequencies: tuple[float, ...]) -> list[Repeat]:
    """Every peak of the match from the lowest partial's period to 33 ms, the best weighted first."""
    start = (1 - MARGIN) / min(frequencies)
    steps = math.ceil((LONGEST_S - start) * PER_CYCLE * max(frequencies))
    step = (LONGEST_S - start) / steps
    found = []
    before = _climb(frequencies, start)
    for i in range(1, steps + 1):
        after = _climb(frequencies, start + i * step)
        if before > 0 >= after:
            low, high = start + (i - 1) * step, start + i * step
            for _ in range(HALVINGS):
                middle = (low + high) / 2
                if _climb(frequencies, middle) > 0:
                    low = middle
                else:
                    high = middle
            delay = (low + high) / 2
            fit = match(frequencies, delay)
            found.append(Repeat(delay, 1 / delay, fit, weight(delay) * fit))
        before = after
    return sorted(found, key=lambda repeat: -repeat.score)


def figures(tone: Tone) -> ToneFigures:
    """What sounds, and the pitch the model gives it."""
    sounding = tuple(n for n in sorted(tone.partials) if frequency(tone, n) >= tone.speaker_hz)
    frequencies = tuple(frequency(tone, n) for n in sounding)
    if not sounding:
        return ToneFigures((), (), None, None, False, False, False)
    found = repeats(frequencies)
    best = found[0]
    times = [repeat.delay_s / best.delay_s for repeat in found]
    others = [repeat for repeat, n in zip(found, times, strict=True) if abs(n - round(n)) > MULTIPLE or n < 1]
    rival = others[0] if others else None
    return ToneFigures(
        sounding,
        frequencies,
        best,
        rival,
        there=abs(best.pitch_hz / frequencies[0] - 1) < 1e-4,
        wavers=rival is not None and rival.score > WAVERS * best.score,
        few=len(sounding) <= FEW,
    )
