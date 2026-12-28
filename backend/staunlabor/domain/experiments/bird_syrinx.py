"""The bird that sings with two voices (the page ``birdduet``): a songbird's vocal organ, the syrinx, sits where the windpipe forks,
with a sound source in each branch. Two tones at once, each with a course of its own, or one long glide shared between the sides.

**What is known** (the page's sources). Each bronchus holds a pair of labia that swing in the stream of breath, "two independently
controlled sound sources, one in each bronchus" (Zollinger, Riede and Suthers 2008, after Suthers 1990). An Australian magpie was
recorded with 1538 Hz from the left and 1775 Hz from the right (Suthers, Wild and Kaplan 2011), a northern mockingbird with 2145 Hz
from the left and 2695 Hz from the right (Zollinger and others, Fig. 7). A cardinal sings a glide from 6 or 7 kHz down to 2 kHz first with the right side, from 3.5 to 4 kHz on
with the left (Wikipedia, "Lateralization of bird song").

**The model.** Every side sings one pure tone, both equally loud. Within a syllable of :data:`SYLLABLE_S` a pitch glides evenly to the
ear: equal steps in equal times, ``f(t) = f₀·2^(g·t/(12·T))`` with the glide ``g`` in semitones (:func:`pitch_hz`). The turns of the
swing are its integral (:func:`turns`), the sound is the sum of the two sines (:func:`pressure`), and that sum swells and fades
(:func:`swell`) as often a second as the pitches differ. What tells two sources from one voice with overtones: overtones are fixed
multiples of one pitch, so the interval between any two of them stays; two sources can change theirs (:func:`figures`).

**Left out.** The overtones of each side, what the windpipe and the beak make of the sound, any influence of one side on the other, the
breath, and the second tone that a single side can sometimes give by itself, which the mockingbird's study found too. The length of the
syllable is the page's choice, and so are the glides.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

WAYS = ("duet", "relay")
OPEN = ("both", "left", "right")
#: How long the page's syllable lasts, s: chosen.
SYLLABLE_S = 0.5
#: The sliders: a tone's start, Hz, and its glide, semitones; the shared glide's two ends and where the sides change over, Hz.
PITCH_HZ = (500.0, 4000.0)
GLIDE = (-12.0, 12.0)
HIGH_HZ = (5000.0, 8000.0)
LOW_HZ = (1000.0, 3000.0)
SWITCH_HZ = (3200.0, 4800.0)


@dataclass(frozen=True)
class Setup:
    """How the bird sings: both sides at once (``duet``) or one after the other (``relay``), and which sides are open. For the duet each
    side's pitch at the start, Hz, and its glide, semitones; for the relay the glide's ends and the pitch of the change, Hz."""

    way: str = "duet"
    open: str = "both"
    left_hz: float = 1500.0
    left_glide: float = 5.0
    right_hz: float = 3000.0
    right_glide: float = -4.0
    high_hz: float = 7000.0
    low_hz: float = 2000.0
    switch_hz: float = 3750.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError("the sides sing at once or one after the other")
        if self.open not in OPEN:
            raise ValueError("both sides are open, or the left, or the right")
        for name, bounds in (
            ("left_hz", PITCH_HZ),
            ("left_glide", GLIDE),
            ("right_hz", PITCH_HZ),
            ("right_glide", GLIDE),
            ("high_hz", HIGH_HZ),
            ("low_hz", LOW_HZ),
            ("switch_hz", SWITCH_HZ),
        ):
            if not bounds[0] <= getattr(self, name) <= bounds[1]:
                raise ValueError(f"{name} must be {bounds[0]:g} to {bounds[1]:g}")


@dataclass(frozen=True)
class Voice:
    """One side's tone: from when to when it sounds, s, its pitch at both ends, Hz, and the turns its swing begins with."""

    side: str
    start_s: float
    end_s: float
    from_hz: float
    to_hz: float
    from_turns: float = 0.0


@dataclass(frozen=True)
class SongFigures:
    """What the page shows: each side's pitch at the moment, Hz, their difference, Hz, and the time from swell to swell, ms, where there
    is one; over the syllable how far the right tone lies above the left at the start and at the end, semitones; and the share of the
    syllable after which the sides change over, one in a duet."""

    left_hz: float | None
    right_hz: float | None
    difference_hz: float | None
    swell_ms: float | None
    interval_start: float
    interval_end: float
    change_share: float


def _semitones(low_hz: float, high_hz: float) -> float:
    return 12.0 * math.log2(high_hz / low_hz)


def _change_share(setup: Setup) -> float:
    """The share of the glide's time until it has come down to the pitch of the change."""
    return math.log(setup.high_hz / setup.switch_hz) / math.log(setup.high_hz / setup.low_hz)


def _at(voice: Voice, time_s: float) -> float:
    return voice.from_hz * (voice.to_hz / voice.from_hz) ** ((time_s - voice.start_s) / (voice.end_s - voice.start_s))


def turns(voice: Voice, time_s: float) -> float:
    """How often the side has swung to and fro by ``time_s``: its pitch summed up over the time."""
    since = time_s - voice.start_s
    bend = math.log(voice.to_hz / voice.from_hz) / (voice.end_s - voice.start_s)
    if bend == 0.0:
        return voice.from_turns + voice.from_hz * since
    return voice.from_turns + voice.from_hz * math.expm1(bend * since) / bend


def voices(setup: Setup) -> tuple[Voice, ...]:
    """The tones of the open sides, the left first."""
    if setup.way == "duet":
        both = (
            Voice("left", 0.0, SYLLABLE_S, setup.left_hz, setup.left_hz * 2 ** (setup.left_glide / 12)),
            Voice("right", 0.0, SYLLABLE_S, setup.right_hz, setup.right_hz * 2 ** (setup.right_glide / 12)),
        )
    else:
        change_s = _change_share(setup) * SYLLABLE_S
        first = Voice("right", 0.0, change_s, setup.high_hz, setup.switch_hz)
        # The left side takes the swing over where the right one leaves it.
        both = (Voice("left", change_s, SYLLABLE_S, setup.switch_hz, setup.low_hz, turns(first, change_s)), first)
    return tuple(voice for voice in both if setup.open in ("both", voice.side))


def pitch_hz(voice: Voice, time_s: float) -> float | None:
    """The side's pitch at ``time_s``, or none while it is silent; at the change itself the left one sounds."""
    last = voice.end_s == SYLLABLE_S
    sounding = voice.start_s <= time_s and (time_s <= voice.end_s if last else time_s < voice.end_s)
    return _at(voice, time_s) if sounding else None


def pressure(sung: tuple[Voice, ...], time_s: float) -> float:
    """The sound at ``time_s``: each sounding side adds a sine of amplitude one."""
    heard = [voice for voice in sung if pitch_hz(voice, time_s) is not None]
    return sum((math.sin(2 * math.pi * turns(voice, time_s)) for voice in heard), 0.0)


def swell(sung: tuple[Voice, ...], time_s: float) -> float:
    """How far the sound swings out about ``time_s``, 0 to 2: two equal sines out of step by ``d`` turns reach ``2·|cos(π·d)|``."""
    heard = [voice for voice in sung if pitch_hz(voice, time_s) is not None]
    if len(heard) < 2:
        return float(len(heard))
    return 2.0 * abs(math.cos(math.pi * (turns(heard[1], time_s) - turns(heard[0], time_s))))


def figures(setup: Setup, time_s: float) -> SongFigures:
    """What the page shows of ``setup`` at ``time_s`` of its syllable."""
    if not 0.0 <= time_s <= SYLLABLE_S:
        raise ValueError(f"the time is 0 to {SYLLABLE_S:g} s")
    now = {voice.side: pitch_hz(voice, time_s) for voice in voices(setup)}
    left, right = now.get("left"), now.get("right")
    difference = abs(right - left) if left is not None and right is not None else None
    interval = _semitones(setup.left_hz, setup.right_hz)
    return SongFigures(
        left_hz=left,
        right_hz=right,
        difference_hz=difference,
        swell_ms=1000.0 / difference if difference else None,
        interval_start=interval,
        interval_end=interval + setup.right_glide - setup.left_glide,
        change_share=_change_share(setup) if setup.way == "relay" else 1.0,
    )
