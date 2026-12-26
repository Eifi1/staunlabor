"""Two songs in one line (the page ``splittune``): one instrument plays two songs at once, a tone of the one, a tone of the other.
While they lie at the same height one hears a jumble; the second song moved up, each stands by itself.

**The songs** are sixteen beats each, a held note struck again on every beat, as W. J. Dowling set his (*The perception of
interleaved melodies*, Cognitive Psychology 5, 322-337, 1973, read in the author's own copy): the first is always "Frère Jacques",
the second one of three. He started with the ranges on top of each other and moved one song up a semitone at a time until his six
listeners had named both.

**Two rules, and neither of them knows a song.**

* *Nearness*: the ear is taken to follow two lines, each of which gets one tone of every pair, and to join them so that the leaps
  along both add up to the least. Whatever the pairs are, that is the higher tone of each to the upper line and the lower one to the
  lower: two leaps between two pairs are shortest when they do not cross. So each song comes out whole exactly when its tone is the
  higher one in *every* pair. This step is the site's own; Dowling measured, he gives no such rule.
* *Tempo*: whether the zigzag from tone to tone can be held together at all. A step wider than L. P. A. S. van Noorden's temporal
  coherence boundary (1975, :mod:`auditory_streaming`, the page ``twostreams``) falls apart whatever one tries. He measured it with
  two sines in turn; here it is laid on every step of a tune.

**Left out**: what a listener knows (Dowling's six found a song they had been told the name of in the middle of the jumble),
timbre, loudness, metre and key, the seconds the lines take to form, and how people differ. The rule of nearness says which lines are
nearest, not that anybody hears them.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import auditory_streaming

Song = Literal["twinkle", "lamb", "joy"]
#: How many of Dowling's trials had ended at such a distance: fewer than a quarter, more than three quarters, or between.
Named = Literal["few", "middle", "most"]

#: The first song, and the three to choose from, semitones over C, a tone a beat: "Frère Jacques", its first four bars; "Ah ! vous
#: dirai-je, maman" (Twinkle, twinkle); "Mary had a little lamb"; the theme of Beethoven's "Ode to Joy", its first line, the dotted beat evened out.
FIRST = (0, 2, 4, 0, 0, 2, 4, 0, 4, 5, 7, 7, 4, 5, 7, 7)
SONGS: dict[Song, tuple[int, ...]] = {
    "twinkle": (0, 0, 7, 7, 9, 9, 7, 7, 5, 5, 4, 4, 2, 2, 0, 0),
    "lamb": (4, 2, 0, 2, 4, 4, 4, 4, 2, 2, 2, 2, 4, 7, 7, 7),
    "joy": (4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, 2),
}
BEATS = len(FIRST)

#: How far the second song can be moved up, semitones, and the time from tone to tone, ms: as far as the boundary was measured.
SHIFT_ST = (0.0, 18.0)
GAP_MS = (80.0, auditory_streaming.DRAWN_MS)
#: C4 with A4 at 440 Hz.
C4_HZ = 440 * 2 ** (-9 / 12)
#: Where Dowling's listeners had named both songs: how far the ranges lay apart, semitones, at the first quartile, the median and the
#: third (he gives the overlap: 0.8, -1.2 and -4.2).
NAMED_ST = (-0.8, 1.2, 4.2)


@dataclass(frozen=True)
class Setup:
    """The second song, how far it is moved up, semitones, and the time from tone to tone, ms (Dowling's 125)."""

    song: Song = "twinkle"
    shift_st: float = 0.0
    gap_ms: float = 125.0

    def __post_init__(self) -> None:
        if self.song not in SONGS:
            raise ValueError("the second song is one of " + ", ".join(SONGS))
        for name, (low, high) in {"shift_st": SHIFT_ST, "gap_ms": GAP_MS}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Figures:
    #: Tones a second, both songs together.
    per_s: float
    #: From the first song's highest tone up to the second's lowest, semitones; negative while the ranges overlap.
    apart_st: float
    named: Named
    #: The pairs in which the second song has the higher tone, and those in which both have the same.
    right: int
    level: int
    #: The least shift, whole semitones, from which on that holds for every pair.
    clear_st: int
    #: The widest step that can still be held together at this tempo, semitones, and the steps wider than that.
    holds_st: float
    torn: int
    #: The mean leap, semitones: from tone to tone as played, and along the two nearest lines.
    leap_played_st: float
    leap_near_st: float


def hz(semitones: float) -> float:
    """A tone's frequency, ``semitones`` above C4 in equal temperament."""
    return C4_HZ * 2 ** (semitones / 12)


def played(setup: Setup) -> list[float]:
    """All the tones in their order, semitones over C4: one of the first song, one of the second."""
    second = SONGS[setup.song]
    return [tone for low, high in zip(FIRST, second, strict=True) for tone in (float(low), high + setup.shift_st)]


def near_lines(tones: list[float]) -> tuple[list[float], list[float]]:
    """The upper and the lower of the two lines with the least leaps, one tone of every pair each."""
    pairs = list(zip(tones[::2], tones[1::2], strict=True))
    return [max(pair) for pair in pairs], [min(pair) for pair in pairs]


def _leaps(line: list[float]) -> list[float]:
    return [abs(b - a) for a, b in itertools.pairwise(line)]


def _named(apart_st: float) -> Named:
    first, _, third = NAMED_ST
    return "few" if apart_st < first else "most" if apart_st > third else "middle"


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    second = SONGS[setup.song]
    tones = played(setup)
    steps = _leaps(tones)
    near = [leap for line in near_lines(tones) for leap in _leaps(line)]
    holds = auditory_streaming.holds_st(setup.gap_ms)
    assert holds is not None  # GAP_MS ends where the boundary does
    apart = min(second) + setup.shift_st - max(FIRST)
    return Figures(
        per_s=1000 / setup.gap_ms,
        apart_st=apart,
        named=_named(apart),
        right=sum(high > low for low, high in zip(tones[::2], tones[1::2], strict=True)),
        level=sum(high == low for low, high in zip(tones[::2], tones[1::2], strict=True)),
        clear_st=max(low - high for low, high in zip(FIRST, second, strict=True)) + 1,
        holds_st=holds,
        torn=sum(step > holds for step in steps),
        leap_played_st=sum(steps) / len(steps),
        leap_near_st=sum(near) / len(near),
    )
