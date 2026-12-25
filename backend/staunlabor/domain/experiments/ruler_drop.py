"""A falling ruler as a clock: how far it falls before the fingers close, and why a banknote slips through.

The page is ``rulerdrop``. One person holds a ruler, another holds two fingers open at its zero; the ruler is let go
without a word, and the centimetre at which the fingers close says how long that took.

**The model.** Free fall from rest (Wikipedia, "Equations for a falling body"): ``s = g·t²/2``, so ``t = √(2s/g)`` and at the
catch the ruler runs at ``v = g·t``. ``g`` is the standard 9.80665 m/s². The reader says what a real ruler showed him
**on Earth** (:class:`Drop`); the time that gives is then used for a banknote and, if he likes, on the Moon (1.622 m/s²,
Wikipedia, "Moon"). A banknote held at its middle is gone once half its length has passed: ``√(L/g)``, 118 ms for the 137 mm
of a 50-franc note (Swiss National Bank). A reading half a centimetre off (:data:`READING_MM`, assumed) shifts the time.

**What people do.** The mean of 2584 American student athletes who caught a falling stick was 202.0 ms, with a standard
deviation of 25.0 between them (Caccese and others, Journal of Athletic Training 55, 2020, 601): 20.0 cm.
Pressing a mouse button at a picture took 1469 adults 231 ms on average, 213 without the 17.8 ms of the
screen and the mouse (Woods and others, Frontiers in Human Neuroscience 9, 2015, 131); they threw out what came before
110 ms (:data:`EARLIEST_MS`).

**The visitor's run** on the page: five tries with a metre stick, the wait before each drawn (:func:`wait_ms`,
Mulberry32's draws as in ``stroop_effect.py``: a change to that module unchecks this exhibit too). The middle one of the
five counts, a stick that fell through as longer than any other (:func:`outcome`).

**Left out.** The air, the ruler's tilting and rubbing, the time the other hand takes to open, the fingers' width. The time read off
holds everything from the eye to the closed fingers; the ruler cannot tell the parts apart.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: How fast things fall, m/s²: standard gravity, and the Moon's at its surface.
GRAVITY: dict[str, float] = {"earth": 9.80665, "moon": 1.622}
#: The students who caught a falling stick: the mean of their times and its spread between them, ms (Caccese and others
#: 2020), and how far things fall in the mean, to the millimetre: the page's start.
STUDENTS_MS = (202.0, 25.0)
START_MM = float(round(GRAVITY["earth"] * STUDENTS_MS[0] ** 2 / 2000))
#: The bounds of the reading and of the banknote's length, mm.
FELL_MM = (10.0, 500.0)
NOTE_MM = (100.0, 200.0)
#: A school ruler, and the stick of the visitor's run, mm.
RULER_MM = 300.0
STICK_MM = 1000.0
#: How far off a reading may be, mm: assumed.
READING_MM = 5.0
#: What comes sooner than this after the signal was begun before it, ms (Woods and others 2015).
EARLIEST_MS = 110.0
#: The visitor's run: how many tries, and the shortest and longest wait before the stick falls, ms.
TRIES = 5
WAIT_MS = (1000.0, 3000.0)


@dataclass(frozen=True)
class Drop:
    #: How far the ruler fell on Earth before the fingers closed, mm.
    fell_mm: float = START_MM
    #: How long the banknote is, mm; the fingers wait at its middle.
    note_mm: float = 137.0
    #: Where both fall for the drawing.
    place: str = "earth"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.fell_mm) and FELL_MM[0] <= self.fell_mm <= FELL_MM[1]):
            raise ValueError("the ruler falls 1 to 50 cm")
        if not (math.isfinite(self.note_mm) and NOTE_MM[0] <= self.note_mm <= NOTE_MM[1]):
            raise ValueError("the banknote is 10 to 20 cm long")
        if self.place not in GRAVITY:
            raise ValueError("things fall on the earth or on the moon")


@dataclass(frozen=True)
class DropFigures:
    #: The time the reading on Earth stands for, and with it half a centimetre less and more, ms.
    time_ms: float
    low_ms: float
    high_ms: float
    #: In that time, at the place chosen: how far things fall, mm, and how fast they are then, m/s.
    fallen_mm: float
    speed_m_s: float
    #: How long half the banknote and a school ruler take to pass there, ms.
    note_ms: float
    ruler_ms: float
    #: Whether the fingers still get the note, and whether they must have started before the fall.
    caught: bool
    early: bool


@dataclass(frozen=True)
class Outcome:
    """The visitor's five tries: the middle and the quickest time, ms, ``None`` for a stick that fell through; how far
    the middle one let the stick fall, mm; and how often it fell through."""

    middle_ms: float | None
    best_ms: float | None
    middle_mm: float | None
    through: int


def _fall_ms(mm: float, gravity: float) -> float:
    return 1000 * math.sqrt(2 * mm / 1000 / gravity)


def _fallen_mm(ms: float, gravity: float) -> float:
    return 1000 * gravity * (ms / 1000) ** 2 / 2


def fallen_mm(ms: float) -> float:
    """How far a thing let go on Earth has fallen after ``ms``, mm."""
    if not (math.isfinite(ms) and ms >= 0):
        raise ValueError("a time is naught or more")
    return _fallen_mm(ms, GRAVITY["earth"])


def figures(drop: Drop) -> DropFigures:
    """The model's numbers for the page."""
    earth, here = GRAVITY["earth"], GRAVITY[drop.place]
    time = _fall_ms(drop.fell_mm, earth)
    note = _fall_ms(drop.note_mm / 2, here)
    return DropFigures(
        time_ms=time,
        low_ms=_fall_ms(drop.fell_mm - READING_MM, earth),
        high_ms=_fall_ms(drop.fell_mm + READING_MM, earth),
        fallen_mm=_fallen_mm(time, here),
        speed_m_s=here * time / 1000,
        note_ms=note,
        ruler_ms=_fall_ms(RULER_MM, here),
        caught=time <= note,
        early=time < EARLIEST_MS,
    )


def wait_ms(seed: int, index: int) -> float:
    """The drawn wait ``index`` of a run, ms."""
    low, high = WAIT_MS
    return low + (high - low) * draw(seed, index)


def outcome(times: Sequence[float | None]) -> Outcome:
    """What the visitor's five tries come to."""
    if len(times) != TRIES or not all(t is None or (math.isfinite(t) and t >= 0) for t in times):
        raise ValueError(f"a run is {TRIES} times, each naught or more")
    caught = sorted(t for t in times if t is not None)
    middle = caught[TRIES // 2] if len(caught) > TRIES // 2 else None
    return Outcome(
        middle_ms=middle,
        best_ms=caught[0] if caught else None,
        middle_mm=None if middle is None else fallen_mm(middle),
        through=TRIES - len(caught),
    )
