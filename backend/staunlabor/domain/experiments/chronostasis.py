"""The hand that stands still (the page ``eyejump``): look over at a clock, and its first second seems too long.

K. Yarrow, P. Haggard, R. Heal, P. Brown and J. C. Rothwell measured it in 2001 (*Nature* 414, 302–305; the authors' own
version was read whole). Thirty people jumped with their eyes to a counter that changed during the jump and said whether its
first figure stood longer or shorter than the next ones, which stood for a second each.

**The jump** (:func:`jump_ms`). It takes the longer, the wider it is: 21 ms and 2.2 ms for every degree. The line is Carpenter's
as Jayawardena, Michalek and Jayarathna (2019) give it; his book was not read. Other lines in print are steeper (Baloh and
others 1975: 37 ms and 2.7 ms a degree, as Duchowski and others 2017 give it).

**Filling in** (:func:`figures`). While the eye jumps one sees next to nothing. In the model the brain sets what it finds after
the landing back to ``L`` before the jump began. The first step then seems longer by the jump and by ``L``, and by the same
amount whatever its length. Yarrow and others put ``L`` at "approximately 50 ms", and at up to 120 ms in single conditions.
With an eye that stays there is nothing to fill in; and where the clock was moved during the jump and the people noticed, the
effect was gone, so the model fills in nothing there either.

**The rival** (:func:`faster_ms`). An inner clock that runs faster after the jump would make a long step seem longer by more
than a short one. Yarrow, Haggard and Rothwell (2004, *Consciousness and Cognition* 13, 373–390) let the length vary from 333 to
1333 ms and set four predictions of such a clock beside the four measured excesses (:data:`MEASURED_MS`). Their predictions are those
of a clock 12 % faster, which is worked out here; the paper gives the four numbers only.

**The reader's clock** (:func:`ticking`). A hand that goes on once a second, and a cross to look at that goes out 200 ms before
one of its steps. The page cannot see the eye, so it measures nothing.

**What it leaves out.** How single judgements scatter; that the effect was partly there when the clock was moved and nobody
noticed; that first intervals seem long after a press of a key or in hearing too. The explanation is disputed: Melcher and others
(2020) and a study of 2025 speak for a stretching of the time after the jump and for attention.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How long a jump takes: so many ms, and so many more for every degree.
JUMP_LEAST_MS = 21.0
JUMP_MS_PER_DEG = 2.2
#: The clock that runs faster after a jump, in the rival explanation: this many times as fast.
FASTER = 1.12

#: What the eye and the clock do: the eye jumps; it rests on the clock; it jumps and sees that the clock was moved meanwhile.
WAYS = ("jump", "still", "moved")
#: The bounds: the jump, °; how far before its start the brain sets the picture back, the first step and the next one, ms.
ANGLES_DEG = (5.0, 55.0)
LEADS_MS = (0.0, 120.0)
FIRSTS_MS = (200.0, 1600.0)
NEXTS_MS = (500.0, 1400.0)

#: Yarrow, Haggard and Rothwell (2004), experiment 1, jumps of 20°: how much shorter than the reference the first step had to
#: be to seem as long, against a resting eye, ms, by the reference's length, ms.
MEASURED_DEG = 20.0
MEASURED_MS = ((333.0, 87.0), (667.0, 95.0), (1000.0, 126.0), (1333.0, 119.0))

#: The reader's clock: a step a second; in every round of five the cross goes out 200 ms before the third, about as long as an
#: eye takes to set off.
TICK_MS = 1000.0
ROUND_TICKS = 5
SIGNAL_TICK = 3
SIGNAL_MS = 200.0


@dataclass(frozen=True)
class Look:
    #: A: how wide the eye jumps, °.
    angle_deg: float = 22.0
    #: L: how far before the jump's start the brain sets the picture back, ms.
    lead_ms: float = 50.0
    #: S: how long the hand really stands after the eye has landed, ms.
    first_ms: float = 1000.0
    #: R: how long it stands at the next step, ms.
    next_ms: float = 1000.0
    #: One of :data:`WAYS`.
    way: str = "jump"

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError(f"the eye and the clock do one of {', '.join(WAYS)}")
        for name, value, (low, high) in (
            ("the eye jumps", self.angle_deg, ANGLES_DEG),
            ("the picture is set back by", self.lead_ms, LEADS_MS),
            ("the first step lasts", self.first_ms, FIRSTS_MS),
            ("the next step lasts", self.next_ms, NEXTS_MS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g}")


def jump_ms(angle_deg: float) -> float:
    """``D = 21 ms + 2.2 ms/° · A``."""
    return JUMP_LEAST_MS + JUMP_MS_PER_DEG * angle_deg


def faster_ms(step_ms: float) -> float:
    """By how much a step may be shorter and yet seem ``step_ms`` long to a clock :data:`FASTER` times as fast."""
    if not (math.isfinite(step_ms) and step_ms >= 0):
        raise ValueError("a step lasts naught or longer")
    return step_ms * (1 - 1 / FASTER)


@dataclass(frozen=True)
class EyejumpFigures:
    #: D: how long the eye is under way, ms; naught for one that rests.
    jump_ms: float
    #: E: by how much the first step seems longer than it is, ms.
    effect_ms: float
    #: How long the first step seems, ms.
    felt_ms: float
    #: How long it would have to last to seem as long as the next, ms.
    equal_ms: float
    #: Of all looks at a moment left to chance, the share after which the rest of a step seems longer than a whole one.
    chance: float


def figures(look: Look) -> EyejumpFigures:
    jump = 0.0 if look.way == "still" else jump_ms(look.angle_deg)
    effect = jump + look.lead_ms if look.way == "jump" else 0.0
    return EyejumpFigures(
        jump_ms=jump,
        effect_ms=effect,
        felt_ms=look.first_ms + effect,
        equal_ms=look.next_ms - effect,
        chance=effect / look.next_ms,
    )


@dataclass(frozen=True)
class Tick:
    #: How often the hand has gone on.
    steps: int
    #: Whether the cross to look at is there.
    cross: bool


def ticking(t_ms: float) -> Tick:
    """The reader's clock ``t_ms`` after its start."""
    if not (math.isfinite(t_ms) and t_ms >= 0):
        raise ValueError("the clock's time is naught or later")
    into = t_ms % (ROUND_TICKS * TICK_MS)
    return Tick(steps=math.floor(t_ms / TICK_MS), cross=into < SIGNAL_TICK * TICK_MS - SIGNAL_MS)
