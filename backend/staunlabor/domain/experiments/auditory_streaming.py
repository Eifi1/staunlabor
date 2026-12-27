"""One tune becomes two (the page ``twostreams``): a high tone, a low one, the high one again and a rest, over and over; slowly
one hears a gallop, quickly two voices, each keeping its own time.

**The model** is the chart L. P. A. S. van Noorden measured (*Temporal Coherence in the Perception of Tone Sequences*, thesis,
Eindhoven 1975, chapter 2; read in the university's open copy). Two things decide: the time ``T`` from the start of one tone to
the start of the next, and the interval ``I`` between them in semitones. Two boundaries cut the chart into three:

* Above the **temporal coherence boundary** the tones fall apart whatever the listener tries. From about 0.1 s to 0.2 s he gives it
  as ``I_c = 0.15·(T − 100)``, ``T`` in milliseconds; below that it is "more or less horizontal". How high it lies there he
  does not write; read off his figure 2.9 it is about 3 semitones, where the single settings lie between 2 and 3.5. The model takes
  the larger of the two, so the line begins to climb at 120 ms.
* Below the **fission boundary**, "about 1 semitone", no two voices can be made out however one listens.
* In between it depends on the listener: whether he follows the whole or one of the voices.

He drew the upper boundary to 200 ms and 15 semitones and no farther, so beyond that :func:`figures` gives none. In
preliminary trials with slower tones the high one had to be set so high that it left "the region of musical pitch"; the model therefore
assumes that beyond 200 ms the whole can be held up to 15 semitones.

**Left out**: that the two voices take a few seconds to form, and that one hearing gives way to the other by itself when one
listens long; that the fission boundary rises a little below 0.1 s and again above 0.4 s; how much people differ (two observers
stand behind the figure); loudness, timbre and the ear a tone comes to, which part voices too. The two observers heard plain
high-low-high-low there; van Noorden found the same shape, not the same numbers, for the gallop.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

#: The page's ends: ms from the start of a tone to the start of the next, and semitones between the two.
GAP_MS = (60.0, 400.0)
INTERVAL_ST = (0.0, 15.0)
#: The low tone, Hz, and a tone's length, ms: van Noorden's.
LOW_HZ = 1000.0
TONE_MS = 40.0
#: The places in one gallop: high, low, high, rest.
SLOTS = 4
#: The coherence boundary's climb, semitones a millisecond, from this time on; where it lies flat (read off the figure); and how
#: far it was measured, ms.
SLOPE_ST_MS = 0.15
FOOT_MS = 100.0
FLAT_ST = 3.0
DRAWN_MS = 200.0
#: The fission boundary, semitones.
FISSION_ST = 1.0

Listen = Literal["whole", "voice"]
Heard = Literal["gallop", "voices"]
Region = Literal["gallop", "either", "voices"]


@dataclass(frozen=True)
class Tune:
    """The time from tone to tone, ms, the interval, semitones, and what the listener follows: the whole, or one voice."""

    gap_ms: float = 250.0
    interval_st: float = 7.0
    listen: Listen = "whole"

    def __post_init__(self) -> None:
        for name, (low, high) in {"gap_ms": GAP_MS, "interval_st": INTERVAL_ST}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.listen not in ("whole", "voice"):
            raise ValueError("one follows the whole or one voice")


@dataclass(frozen=True)
class Figures:
    #: Tones a second, the rest counted as one: 1000/T.
    per_s: float
    #: How often the low tone comes, a second: once in high, low, high and rest, half as often as the high one.
    low_per_s: float
    #: The high tone, Hz.
    high_hz: float
    #: The largest interval that can still be heard as one, semitones; None beyond 200 ms, where none was measured.
    holds_st: float | None
    #: Faster than this, ms, the interval falls apart for certain; None where it never does.
    splits_ms: float | None
    region: Region
    heard: Heard


def holds_st(gap_ms: float) -> float | None:
    """The temporal coherence boundary, ``max(3, 0.15·(T − 100))`` semitones, as far as it was drawn."""
    return max(FLAT_ST, SLOPE_ST_MS * (gap_ms - FOOT_MS)) if gap_ms <= DRAWN_MS else None


def splits_ms(interval_st: float) -> float | None:
    """The boundary read the other way, ``100 + I/0.15`` ms; None up to the flat part, which no tempo here crosses."""
    return FOOT_MS + interval_st / SLOPE_ST_MS if interval_st > FLAT_ST else None


def region(gap_ms: float, interval_st: float) -> Region:
    """Where in van Noorden's chart the tones lie; a boundary itself still leaves the choice."""
    if interval_st < FISSION_ST:
        return "gallop"
    most = holds_st(gap_ms)
    return "voices" if most is not None and interval_st > most else "either"


def fits(tune: Tune, heard: Heard) -> bool:
    """Whether the chart allows what a listener says he heard; in the middle it allows both."""
    return region(tune.gap_ms, tune.interval_st) in ("either", heard)


def figures(tune: Tune) -> Figures:
    """The page's numbers, and what is heard in this model."""
    where = region(tune.gap_ms, tune.interval_st)
    chosen: Heard = "gallop" if tune.listen == "whole" else "voices"
    return Figures(
        per_s=1000 / tune.gap_ms,
        low_per_s=1000 / (SLOTS * tune.gap_ms),
        high_hz=LOW_HZ * 2 ** (tune.interval_st / 12),
        holds_st=holds_st(tune.gap_ms),
        splits_ms=splits_ms(tune.interval_st),
        region=where,
        heard=chosen if where == "either" else where,
    )
