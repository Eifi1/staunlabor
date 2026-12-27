"""More balls than hands: how high two hands must throw, and which rows of throws come out even (the page ``juggling``).

**The clock.** Two hands throw in turn, on beats equally spaced in time; each hand throws ``rate`` times a second and holds a
ball for the share ``dwell`` of its cycle. A throw is a whole number: after so many beats the ball is thrown again (the
notation "siteswap": P. J. Beek and A. Lewbel, "The Science of Juggling", Scientific American 273/5 (1995) 92; B. Tiemann and
B. Magnusson, "A Notation for Juggling Tricks", Juggler's World 43/2 (1991) 31). Before that it lies in the hand for the hold, so
it flies for ``n`` beats less the hold, and as high as a free fall of that time asks, ``g·F²/8``. With all throws alike this is
Shannon's theorem ``(F + D)·H = (V + D)·N``. The rate and the hold the page begins with are Tiemann and Magnusson's "typical or
representative values": 2.5 throws a second out of each hand, a catch just as the other hand lets go, so half the cycle held.

**The row.** Throw ``i`` of a row lands on beat ``i + a_i``. If two land on one beat the row crashes; otherwise it goes on for ever
with as many balls as its mean. The engine does not use the mean: it plays the row from an empty start, takes a new ball whenever
none has landed, and counts.

**The conventions** (both sources'): 0 is an empty hand, 1 is handed straight to the other hand, 2 is held. How long the
handing over takes is this page's assumption (``PASS_BEATS``), as is where the hands throw and catch.

**Left out:** the air, the balls' size and their collisions on the way, a juggler's scatter and corrections, the hands' own mechanics,
and throws of two balls at once. Hands and rhythm are perfectly even here; a person's never are.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

HANDS = 2
#: The longest row and the most beats of one run.
MOST_THROWS = 7
RUN_BEATS = 240
#: How long handing a ball straight across takes, in beats (assumed).
PASS_BEATS = 0.3
#: Where a hand lets go and where it catches, metres from the middle, and how far it dips with a ball (assumed).
THROW_X_M = 0.15
CATCH_X_M = 0.4
DIP_M = 0.1
#: The throws of the ladder: so many beats before and after the moment shown.
LADDER_BACK = 20
LADDER_AHEAD = 12


@dataclass(frozen=True)
class Setup:
    #: The row of throws, a digit each.
    pattern: str = "3"
    #: Throws a second out of each hand.
    rate: float = 2.5
    #: The share of a hand's cycle in which it holds a ball.
    dwell: float = 0.5

    def __post_init__(self) -> None:
        digits = self.pattern.isascii() and self.pattern.isdigit()
        if not (digits and len(self.pattern) <= MOST_THROWS):
            raise ValueError(f"a row is 1 to {MOST_THROWS} digits")
        if not (math.isfinite(self.rate) and 1 <= self.rate <= 6):
            raise ValueError("a hand throws 1 to 6 times a second")
        if not (math.isfinite(self.dwell) and 0.1 <= self.dwell <= 0.9):
            raise ValueError("a hand holds a ball for 0.1 to 0.9 of its cycle")


@dataclass(frozen=True)
class Throw:
    """A throw of the run: its beat, its number and the ball."""

    beat: int
    number: int
    ball: int
    #: Whether the ball had waited in the hand since the start.
    fresh: bool


@dataclass(frozen=True)
class Crash:
    """Where the row breaks: the beat, the throws that all land on it, and the moment (in beats) the last of them arrives."""

    beat: int
    throws: list[int]
    at: float


@dataclass(frozen=True)
class Ball:
    """A ball at the moment shown: in the air or not, its place in the hand (0 is thrown next) and where it is, metres."""

    ball: int
    flying: bool
    slot: int
    x_m: float
    y_m: float


@dataclass(frozen=True)
class JugglingFigures:
    #: One beat, one hand's cycle, and its two parts, seconds.
    beat_s: float
    cycle_s: float
    hold_s: float
    empty_s: float
    #: The beat, within the row, on which each throw lands.
    landings: list[int]
    mean: float
    crash: Crash | None
    #: How many balls the run has needed; None if it crashes.
    balls: int | None
    #: The highest number of the row, its flight, height, speed at the start, and how far 1° beside it lands off.
    top: int
    flight_s: float
    height_m: float
    launch_ms: float
    aim_m: float
    #: The height of every throw from 0 to 9; the 2 as if it were tossed.
    heights_m: list[float]
    #: The last moment of the run, beats.
    end: float
    #: The run around the moment shown.
    throws: list[Throw]
    now: list[Ball]
    hands: list[list[float]]


def _flight_s(s: Setup, number: int) -> float:
    """``F = n·τ − D``: the beats of the throw less the hold; naught where the ball does not fly."""
    return max(0.0, number / (HANDS * s.rate) - s.dwell / s.rate) if number >= 2 else 0.0


def _height_m(s: Setup, number: int) -> float:
    """``h = g·F²/8``: half the flight up, half of it down."""
    return G * _flight_s(s, number) ** 2 / 8


def _arrives(s: Setup, beat: int, number: int) -> float:
    """The moment, in beats, a throw reaches the hand: the hold before it is thrown again, or at once if it was never let go."""
    if number == 1:
        return beat + PASS_BEATS
    return float(beat) if number == 2 else beat + number - HANDS * s.dwell


def _crash(s: Setup) -> Crash | None:
    """The first beat on which two throws land, from an empty start. A throw of 0 "lands" on its own beat: the hand must be empty."""
    row = [int(digit) for digit in s.pattern]
    landed: dict[int, list[int]] = {}
    for beat in range(len(row) + 10):
        landed.setdefault(beat + row[beat % len(row)], []).append(beat)
    # Every crash there is shows by this beat: a row is at most 9 beats behind itself.
    twice = sorted(beat for beat, throws in landed.items() if len(throws) > 1)
    if not twice:
        return None
    throws = landed[twice[0]]
    at = max(_arrives(s, beat, row[beat % len(row)]) for beat in throws if row[beat % len(row)] > 0)
    return Crash(twice[0], throws, at)


def _run(s: Setup, crash: Crash | None, until: int) -> list[Throw]:
    """The throws up to beat ``until`` or up to the crash, each with its ball: the one that has landed, or else a new one."""
    row = [int(digit) for digit in s.pattern]
    last = until if crash is None else min(until, crash.beat - 1)
    lands: dict[int, int] = {}
    throws: list[Throw] = []
    balls = 0
    for beat in range(last + 1):
        number = row[beat % len(row)]
        if number == 0:
            continue
        fresh = beat not in lands
        ball = balls if fresh else lands.pop(beat)
        balls += fresh
        lands[beat + number] = ball
        throws.append(Throw(beat, number, ball, fresh))
    return throws


def _hand(s: Setup, hand: int, at: float) -> list[float]:
    """Where hand 0 (right) or 1 (left) is: outwards while it is empty, inwards and through a dip with a ball."""
    side = 1 if hand == 0 else -1
    phase = ((at - hand) / HANDS) % 1.0
    empty = 1 - s.dwell
    if phase < empty:
        share = phase / empty
        return [side * (THROW_X_M + (CATCH_X_M - THROW_X_M) * share), 0.0]
    share = (phase - empty) / s.dwell
    return [side * (CATCH_X_M + (THROW_X_M - CATCH_X_M) * share), -DIP_M * math.sin(math.pi * share)]


def _in_hand(s: Setup, at: float, hand: int, ball: int, slot: int) -> Ball:
    x, y = _hand(s, hand, at)
    return Ball(ball, False, slot, x, y)


def _on_its_way(s: Setup, throw: Throw, at: float) -> Ball:
    """A ball between two hands: a parabola from where one lets go to where one catches, or straight across to the other hand."""
    side = 1 if throw.beat % HANDS == 0 else -1
    if throw.number == 1:
        share = (at - throw.beat) / PASS_BEATS
        x, y = _hand(s, 1 - throw.beat % HANDS, at)
        return Ball(throw.ball, True, 0, side * THROW_X_M * (1 - share) + x * share, y * share)
    flight = _flight_s(s, throw.number)
    t = (at - throw.beat) / (HANDS * s.rate)
    to = side * CATCH_X_M * (-1 if throw.number % HANDS else 1)
    x = side * THROW_X_M + (to - side * THROW_X_M) * t / flight
    return Ball(throw.ball, True, 0, x, G * t * (flight - t) / 2)


def _balls(s: Setup, throws: list[Throw], at: float) -> list[Ball]:
    """Every ball at the moment ``at``: waiting for its first throw, on its way, or in the hand that throws it next."""
    flying: list[Ball] = []
    held: list[tuple[int, int]] = [(throw.beat, throw.ball) for throw in throws if throw.fresh and throw.beat > at]
    for throw in throws:
        if throw.beat <= at < throw.beat + throw.number:
            if at < _arrives(s, throw.beat, throw.number):
                flying.append(_on_its_way(s, throw, at))
            else:
                held.append((throw.beat + throw.number, throw.ball))
    held.sort()
    taken = [0] * HANDS
    resting: list[Ball] = []
    for beat, ball in held:
        hand = beat % HANDS
        resting.append(_in_hand(s, at, hand, ball, taken[hand]))
        taken[hand] += 1
    return sorted(flying + resting, key=lambda one: one.ball)


def figures(s: Setup, at: float) -> JugglingFigures:
    """The page's numbers for ``s``, and the run ``at`` beats after its first throw."""
    row = [int(digit) for digit in s.pattern]
    crash = _crash(s)
    end = float(RUN_BEATS) if crash is None else crash.at
    if not (math.isfinite(at) and 0 <= at <= RUN_BEATS):
        raise ValueError(f"a run lasts naught to {RUN_BEATS} beats")
    now = min(at, end)
    # Ten beats on, the last ball that waits has been thrown.
    throws = _run(s, crash, math.floor(now) + LADDER_AHEAD)
    top = max(row)
    flight = _flight_s(s, top) if top > 2 else 0.0
    height = _height_m(s, top) if top > 2 else 0.0
    return JugglingFigures(
        beat_s=1 / (HANDS * s.rate),
        cycle_s=1 / s.rate,
        hold_s=s.dwell / s.rate,
        empty_s=(1 - s.dwell) / s.rate,
        landings=[(i + number) % len(row) for i, number in enumerate(row)],
        mean=sum(row) / len(row),
        crash=crash,
        balls=sum(throw.fresh for throw in throws) if crash is None else None,
        top=top,
        flight_s=flight,
        height_m=height,
        launch_ms=G * flight / 2,
        aim_m=2 * height * math.sin(math.radians(2)),
        heights_m=[_height_m(s, number) for number in range(10)],
        end=end,
        throws=[throw for throw in throws if throw.beat >= math.floor(now) - LADDER_BACK],
        now=_balls(s, throws, now),
        hands=[_hand(s, hand, now) for hand in range(HANDS)],
    )
