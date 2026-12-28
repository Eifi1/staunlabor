"""Pins that are music (the page ``musicbox``): a tune as pins on a drum, the comb it plucks, and how many teeth the tune asks for.

**The drum** (:class:`Box`). One turn is the whole tune; it is divided into :data:`STEPS` places round the drum, and along the
drum there is a track for each of :data:`NOTES` notes. A pin is numbered ``step · 8 + note``, so a tune is a sorted list of
numbers, and the drum is a table of 128 places with a pin or none. The drum's speed changes when a note comes, never how high
it is.

**The comb** (:func:`comb`). A tooth plucked again while it still swings is stopped by the pin; makers give a note that comes back
within "about one second" (The Music House, on Sankyo's 18-note movement) a second tooth of the same pitch, the Encyclopædia
Britannica of 1911 speaks of three or four. Here each note gets the fewest teeth with which no tooth is plucked twice within
``rest_s``, round the seam where the tune begins again too. Two pins of a note clash if fewer than ``rest_s`` lie between them; to
share them out among teeth is to colour a graph of arcs on a circle, done by trying, one pin after the other (:func:`_shared`).

**The teeth** (:func:`length_mm`). Each a beam held at one end, ``ω₁ = 3.5160/L²·√(E·I/μ)`` (Wikipedia's "Euler–Bernoulli beam
theory"), so ``L`` goes with ``1/√f``: an octave up is ``1/√2`` of the length. The pitches are equal temperament's on A4 = 440 Hz,
a major scale from C5.

**The air brake.** The gears are those Bill Hammack counts out in a modern 18-note movement: 5.75 · 6.3 · 24 turns of the fly for
one of the drum.

**Ours:** the 16 places, the eight notes and their pitch, teeth 0.5 mm thick of plain steel, and that a tooth is quiet after one
sharp time, the same for all of them.

**What it leaves out.** The weights under the low teeth, the dampers as a spring of their own, how hard a pin plucks, the spring
running down, the box that makes the comb loud; the time a pin needs to lift a tooth.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: The places round the drum, and the notes along it: a major scale, in semitones over the lowest.
STEPS = 16
SCALE = (0, 2, 4, 5, 7, 9, 11, 12)
NOTES = len(SCALE)
#: A4, and the lowest note, C5, three semitones over it.
A4_HZ = 440.0
LOWEST = 3
#: A turn of the drum, s, and how long a tooth must be left alone, s: the sliders' ends.
TURN_S = (8.0, 30.0)
REST_S = (0.25, 1.5)
#: The cantilever's number, ``(β₁·L)²``.
CANTILEVER = 3.5160
#: Steel, as the tuning fork's page takes it, and a tooth's thickness, chosen.
YOUNGS_PA = 200e9
DENSITY_KG_M3 = 7900.0
THICK_M = 0.0005
#: The fly's turns for one of the drum (Hammack: 5.75, 6.3 and 24 times).
GEARS = 5.75 * 6.3 * 24
#: A gap this much short of the rest, a share of it, is rounding, no clash.
_ROUNDING = 1e-9


def _row(*notes: int | None) -> tuple[int, ...]:
    """A tune with one note at most in each place."""
    return tuple(step * NOTES + note for step, note in enumerate(notes) if note is not None)


#: The page's tunes. The first two are old songs without an author's right; the last is one note in every place.
TUNES: dict[str, tuple[int, ...]] = {
    "twinkle": _row(0, 0, 4, 4, 5, 5, 4, None, 3, 3, 2, 2, 1, 1, 0, None),
    "jacques": _row(0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, None, 2, 3, 4, None),
    "scale": _row(0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, None),
    "roll": _row(*[4] * STEPS),
}


@dataclass(frozen=True)
class Box:
    #: One turn of the drum, s: the whole tune.
    turn_s: float = 15.0
    #: So long a tooth must be left alone after a pluck, s.
    rest_s: float = 1.0
    #: Whether a note that comes back too soon gets spare teeth.
    spare: bool = True

    def __post_init__(self) -> None:
        for name, value, (low, high) in (("turn_s", self.turn_s, TURN_S), ("rest_s", self.rest_s, REST_S)):
            if not low <= value <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Comb:
    #: How many teeth each note has, one at least.
    teeth: tuple[int, ...]
    #: Which of its note's teeth each pin plucks, counted from naught.
    plucks: tuple[int, ...]
    #: Whether each pin finds its tooth still swinging.
    caught: tuple[bool, ...]


@dataclass(frozen=True)
class MusicBoxFigures:
    #: From one place on the drum to the next, s.
    step_s: float
    pins: int
    #: The comb's teeth, those beyond one for each note, and the pins that find their tooth still swinging.
    teeth: int
    spare: int
    caught: int
    #: The shortest time between two pins of one note, s; None if no note comes twice.
    soonest_s: float | None
    #: The air brake's turns a minute.
    fly_rpm: float
    tones_hz: tuple[float, ...]
    lengths_mm: tuple[float, ...]


def _tracks(pins: tuple[int, ...]) -> list[list[int]]:
    """For each note the places its pins stand in, in the drum's order."""
    if any(isinstance(pin, bool) or not isinstance(pin, int) for pin in pins):
        raise ValueError("a pin's place is a whole number")
    if any(not 0 <= pin < STEPS * NOTES for pin in pins):
        raise ValueError(f"a pin's place is 0 to {STEPS * NOTES - 1}")
    if any(b <= a for a, b in itertools.pairwise(pins)):
        raise ValueError("the pins are listed in order, each once")
    return [[pin // NOTES for pin in pins if pin % NOTES == note] for note in range(NOTES)]


def _reach(box: Box) -> int:
    """How many places apart two pins still come too soon after one another."""
    return math.ceil(box.rest_s * STEPS / box.turn_s * (1 - _ROUNDING)) - 1


def _apart(a: int, b: int) -> int:
    """The places between two pins, the shorter way round the drum."""
    ahead = abs(a - b)
    return min(ahead, STEPS - ahead)


def _shared(track: list[int], reach: int, teeth: int) -> list[int] | None:
    """The pins of one note shared out among ``teeth`` teeth so that no two on one tooth come too soon; None if it cannot be done.
    A pin tries the teeth in use and one new one: which of the unused ones it is makes no difference."""
    chosen: list[int] = []

    def place(pin: int) -> bool:
        if pin == len(track):
            return True
        for tooth in range(min(teeth, max(chosen, default=-1) + 2)):
            if all(t != tooth or _apart(at, track[pin]) > reach for at, t in zip(track, chosen, strict=False)):
                chosen.append(tooth)
                if place(pin + 1):
                    return True
                chosen.pop()
        return False

    return chosen if place(0) else None


def comb(box: Box, pins: tuple[int, ...]) -> Comb:
    """The comb for a tune: with spare teeth the fewest that never meet a pin too soon, without them one tooth a note."""
    reach = _reach(box)
    teeth, plucks, caught = [], {}, {}
    for note, track in enumerate(_tracks(pins)):
        shares: list[int] | None = [0] * len(track)
        many = 1
        if box.spare:
            while (shares := _shared(track, reach, many)) is None:
                many += 1
        assert shares is not None
        teeth.append(many)
        for at, tooth in zip(track, shares, strict=True):
            pin = at * NOTES + note
            plucks[pin] = tooth
            # The way back to the pin before it on the same tooth, round the seam.
            caught[pin] = any(
                0 < (at - other) % STEPS <= reach for other, t in zip(track, shares, strict=True) if t == tooth
            )
    return Comb(tuple(teeth), tuple(plucks[pin] for pin in pins), tuple(caught[pin] for pin in pins))


def tone_hz(note: int) -> float:
    """``f = 440 Hz · 2^(k/12)``, ``k`` semitones over A4."""
    return A4_HZ * 2.0 ** ((LOWEST + SCALE[note]) / 12)


def length_mm(f_hz: float) -> float:
    """``L = √(3.5160/(2π·f) · d·√(E/(12ρ)))``: the cantilever's formula turned round."""
    stiff = THICK_M * math.sqrt(YOUNGS_PA / (12 * DENSITY_KG_M3))
    return 1000 * math.sqrt(CANTILEVER / (2 * math.pi * f_hz) * stiff)


def figures(box: Box, pins: tuple[int, ...]) -> MusicBoxFigures:
    """The page's numbers for a tune on the drum."""
    made = comb(box, pins)
    step = box.turn_s / STEPS
    gaps = [
        (after - at) % STEPS
        for track in _tracks(pins)
        if len(track) > 1
        for at, after in zip(track, track[1:] + track[:1], strict=True)
    ]
    tones = tuple(tone_hz(note) for note in range(NOTES))
    return MusicBoxFigures(
        step_s=step,
        pins=len(pins),
        teeth=sum(made.teeth),
        spare=sum(made.teeth) - NOTES,
        caught=sum(made.caught),
        soonest_s=min(gaps) * step if gaps else None,
        fly_rpm=60 / box.turn_s * GEARS,
        tones_hz=tones,
        lengths_mm=tuple(length_mm(f) for f in tones),
    )
