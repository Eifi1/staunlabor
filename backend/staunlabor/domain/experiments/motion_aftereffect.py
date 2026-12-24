"""The rock that seems to climb (the page ``waterfall``): the motion aftereffect, told
by two crowds of nerve cells that tire and get fresh again.

Look at falling water for half a minute, then at something that stands still in the
same place: it seems to climb, and yet does not get any higher. Robert Addams described
it at the Falls of Foyers (*London and Edinburgh Philosophical Magazine* 5, 1834, p.
373); Aristotle had already noted that things at rest seem to move after a look at a
swift stream.

**The balance.** The explanation is Wikipedia's ("Motion aftereffect"): a thing at rest
is "coded as the balance among the baseline responses of neurons coding all possible
directions of motion"; those stimulated by downward movement tire, "tilting the balance
in favor of upward movement". Here there are two directions only, down and up, each
with a tiredness ``a`` from 0, fresh, to 1, as tired as it gets.

**The tiring** (:func:`tiredness`). First order, the simplest law with a limit:
``τ·da/dt = m − a``, ``m = 1`` while the cells' own direction is seen and 0 otherwise.
So ``a = 1 − e^(−T/τ)`` after ``T`` seconds of falling water, and ``a·e^(−t/τ)`` after
``t`` seconds without. One ``τ`` for tiring and for resting, and the same for both
crowds: an assumption.

**What is seen** (:func:`lasts_s`). At a still picture the balance is ``B = a↓ − a↑``:
above a least difference ``s`` the rock climbs, below ``−s`` it sinks, between them it
stands. Both crowds rest with the same ``τ``, so ``B`` shrinks as ``e^(−t/τ)`` and the
illusion lasts ``τ·ln(|B₀|/s)``.

**The two numbers** ``τ = 15 s`` and ``s = 1/4`` are chosen, not measured: they meet
Wohlgemuth's averages with his spiral slide (*On the after-effect of seen movement*,
Cambridge 1911, experiments 25 and 26, pp. 74-75): no after-effect after 2 s, 2 to 3 s
after 5 s, 7 after 10, 17 (in another series 16) after 20, and 20 after 120. The model
gives none, 1.9, 10.0, 16.2 and 20.8 s: for 10 s it is 3 s too long.

**What the model misses.** It has a ceiling, ``τ·ln(1/s)`` = 20.8 s; Hershenson (1993)
found the duration still growing with the square root of the viewing time from 30 to
180 s when the trials lay 22 hours apart, so four times as long a look would last twice
as long. Kept in the dark behind closed eyes the after-effect waits: Wohlgemuth's
observer S. shut his eyes for 28 s, longer than any of his after-effects, and still saw
one for 11 s. Tiredness that passes by itself does not do that. And 20 s of one
direction followed at once by 5 s of the other gave Wohlgemuth 2 s of rest and then
10 s of after-effect; the model gives nothing at all.

**The picture** (:data:`SPEED`, :data:`PERIOD`, :data:`FLECKS`). The page's water is
irregular flecks, not stripes, and slow enough that no place brightens more than twice
within a second (W3C's WCAG 2.1, criterion 2.3.1, allows three flashes):
:func:`nearest_third` for water that runs one way, the unit test, with the page's own
pattern, for the start, the turn and the change to rock. The turn sets the speed: at 90
units a second some places met three flecks within 0.97 s.

**What it leaves out.** All directions but two; the water's speed, contrast and size;
where one looks; attention; how fast the rock seems to climb; how much passes to the
other eye (65 % on average, Vilidaité and Baker 2015).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The longest look at either direction, and the bounds of the two chosen numbers.
MOST_LOOK_S = 600.0
TIRE_S = (1.0, 200.0)
NOTICE = (0.01, 0.9)

#: The picture: flecks in each column of a pattern that repeats, each somewhere in a part
#: of the column of its own; how high the pattern is, how high a fleck at the least, and
#: how far the water falls a second, in the drawing's own units.
FLECKS = 4
PERIOD = 300.0
LEAST_FLECK = 24.0
SPEED = 85.0

#: Wohlgemuth's averages, his own eyes and a spiral slide: seconds looked, seconds of
#: after-effect (5 s: "2—3"; 20 s: 17 in experiment 26, 16 in experiment 25).
WOHLGEMUTH = ((2.0, 0.0), (5.0, 2.5), (10.0, 7.0), (20.0, 17.0), (120.0, 20.0))


@dataclass(frozen=True)
class Look:
    #: T: how long the water falls.
    down_s: float = 30.0
    #: U: how long it climbs right afterwards; naught for a plain waterfall.
    up_s: float = 0.0
    #: τ: how fast the cells tire and get fresh again.
    tire_s: float = 15.0
    #: s: the least difference in tiredness that is seen as motion.
    notice: float = 0.25

    def __post_init__(self) -> None:
        for name, value in (("falls", self.down_s), ("climbs", self.up_s)):
            if not (math.isfinite(value) and 0 <= value <= MOST_LOOK_S):
                raise ValueError(f"the water {name} for naught to {MOST_LOOK_S:g} s")
        if not (math.isfinite(self.tire_s) and TIRE_S[0] <= self.tire_s <= TIRE_S[1]):
            raise ValueError(f"the cells tire in {TIRE_S[0]:g} to {TIRE_S[1]:g} s")
        if not (math.isfinite(self.notice) and NOTICE[0] <= self.notice <= NOTICE[1]):
            raise ValueError(f"the least difference seen is {NOTICE[0]:g} to {NOTICE[1]:g}")


def tiredness(look: Look, at_s: float) -> tuple[float, float]:
    """``(a↓, a↑)`` ``at_s`` seconds after the water began to fall: it falls for
    ``down_s``, climbs for ``up_s`` and then stands."""
    if not (math.isfinite(at_s) and at_s >= 0):
        raise ValueError("the time runs from the water's start")
    tau = look.tire_s
    fell = min(at_s, look.down_s)
    climbed = min(max(0.0, at_s - look.down_s), look.up_s)
    stood = max(0.0, at_s - look.down_s - look.up_s)
    down = -math.expm1(-fell / tau) * math.exp(-(climbed + stood) / tau)
    up = -math.expm1(-climbed / tau) * math.exp(-stood / tau)
    return down, up


def balance(look: Look) -> float:
    """``B₀ = a↓ − a↑`` as the picture comes to a stand: above naught the rock climbs."""
    down, up = tiredness(look, look.down_s + look.up_s)
    return down - up


def lasts_s(look: Look) -> float:
    """``τ·ln(|B₀|/s)``: how long the still picture seems to move; naught where the
    difference is never seen."""
    b = abs(balance(look))
    return look.tire_s * math.log(b / look.notice) if b > look.notice else 0.0


def least_look_s(look: Look) -> float:
    """``−τ·ln(1 − s)``: the shortest look at one direction that leaves something to see."""
    return -look.tire_s * math.log1p(-look.notice)


def most_s(look: Look) -> float:
    """``τ·ln(1/s)``: the longest after-effect the model has, after an endless look."""
    return look.tire_s * math.log(1 / look.notice)


def fallen(look: Look, at_s: float) -> float:
    """How far the flecks hang below their start ``at_s`` seconds in, in the drawing's
    units: down while the water falls, back up while it climbs, then no further."""
    if not (math.isfinite(at_s) and at_s >= 0):
        raise ValueError("the time runs from the water's start")
    fell = min(at_s, look.down_s)
    climbed = min(max(0.0, at_s - look.down_s), look.up_s)
    return SPEED * (fell - climbed)


def nearest_third() -> float:
    """How close three flecks of a column can follow one another, the first's edge to the
    third's: two parts of the column less the room a fleck has in its own. Further than
    the water falls in a second, so while it runs one way no place meets three in one."""
    room = PERIOD / FLECKS
    return 2 * room - (room - LEAST_FLECK)


@dataclass(frozen=True)
class LookFigures:
    #: a↓, a↑ and B₀ as the picture comes to a stand.
    down: float
    up: float
    balance: float
    #: Which way the still picture seems to move: "up", "down" or "none".
    way: str
    #: How long, and the two limits of a look at one direction.
    lasts_s: float
    least_look_s: float
    most_s: float


def figures(look: Look) -> LookFigures:
    """The page's numbers for one look."""
    down, up = tiredness(look, look.down_s + look.up_s)
    lasts = lasts_s(look)
    return LookFigures(
        down=down,
        up=up,
        balance=down - up,
        way="none" if lasts == 0 else "up" if down > up else "down",
        lasts_s=lasts,
        least_look_s=least_look_s(look),
        most_s=most_s(look),
    )
