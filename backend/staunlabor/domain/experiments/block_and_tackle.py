"""The pulley block: one rope to and fro between two blocks, the load on many strands.

The exhibit (the page ``pulleys``) is a tackle under a ceiling: an upper block,
a lower block with the load, and one rope reeved between them, its free end led
down from the upper block to the hand ("rove to disadvantage", English
Wikipedia's "Block and tackle"). A hand that could never lift 100 kg lifts it
over enough strands, and pays with rope.

**Without friction** the rope's tension is the same everywhere, ``n`` strands
carry the load, so the hand pulls ``W/n`` and draws ``n`` metres of rope for
each metre of lift; the work ``W/n · n·h = W·h`` stays (Wikipedia's "Block and
tackle" and "Pulley"; German Wikipedia's "Flaschenzug": "``s = n·h``", "``E = m·g·h``").

**With friction** (:func:`lifted_strands`, :func:`lowered_strands`). Behind every
sheave the rope is a little less taut than before it, on the side it runs to:
by the sheave friction factor ``K``, tension on one side over the other. While
the load rises, the strands carry ``T/K, T/K², … T/Kⁿ``; their sum is the load, so
``T = W/(K⁻¹ + … + K⁻ⁿ)``. That is the oil industry's formula as English
Wikipedia quotes it from API RP 9B, ``eff = (Kᴺ − 1)/(Kˢ·N·(K − 1))``, with as many
sheaves ``S`` as strands ``N``; its ``K`` are 1.04 for roller bearings and 1.09 for
plain ones (wire rope). While the load sinks, friction helps the hand and the
strands carry ``T·K … T·Kⁿ``. In between the tackle stands by itself. The Crosby
Group's catalogue tabulates both sums for its own sheaves; the tables are met
with ``K`` = 1.045 (bronze bushed) and 1.02 (anti-friction, lifting), so ``K``
is the sheave's, not a constant.

**The limit.** The sum never passes ``1/(K − 1)``: at ``K`` = 1.09 no number of
strands makes the load more than 11.1 times lighter. Every further strand still
helps a little, though, as long as the sheaves weigh nothing. It is the lower
block's own weight (:func:`best_parts`) that turns the curve: from some number of
strands on the hand has to pull harder again. Derived; no source read states it.

**The exhibit's tackle** (:class:`Tackle`): 100 kg on four strands, ``K`` = 1.09,
sheaves of 0.5 kg and a hand that pulls 250 N, as much as 25 kg weigh (the last
two assumed). Ceiling and hand hold the load together (:func:`figures`,
``ceiling_n``): pulling down, the ceiling bears the load, the blocks *and* the pull.

**What it leaves out.** The rope's weight, stretch and stiffness (the last sits
in ``K``); strands that do not hang plumb; a ``K`` that changes with the load or
the rope; the effort of starting and any acceleration (the rope runs at a steady
:data:`ROPE_M_S`); that who pulls down cannot pull harder than he weighs;
tackles hooked onto tackles, which multiply and pass the limit above.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: The most strands the engine looks through.
MOST_PARTS = 2_000
#: How high the page lifts the load, and how fast the rope runs through the hand (assumed).
TOP_M = 1.0
ROPE_M_S = 0.6


@dataclass(frozen=True)
class Tackle:
    #: n: the strands that carry the lower block; as many sheaves, half of them (rounded down) below.
    parts: int = 4
    load_kg: float = 100.0
    #: K − 1: how much tauter the rope is before a sheave than behind it.
    friction: float = 0.09
    #: One sheave with its share of the block.
    sheave_kg: float = 0.5
    #: The hand's pull.
    hand_n: float = 250.0

    def __post_init__(self) -> None:
        if isinstance(self.parts, bool) or not isinstance(self.parts, int) or not 1 <= self.parts <= MOST_PARTS:
            raise ValueError(f"a tackle has 1 to {MOST_PARTS} whole strands")
        if not (math.isfinite(self.load_kg) and 1 <= self.load_kg <= 10_000):
            raise ValueError("the load is 1 to 10000 kg")
        if not (math.isfinite(self.friction) and 0 <= self.friction <= 0.25):
            raise ValueError("a sheave's friction is naught to a quarter")
        if not (math.isfinite(self.sheave_kg) and 0 <= self.sheave_kg <= 100):
            raise ValueError("a sheave weighs naught to 100 kg")
        if not (math.isfinite(self.hand_n) and 0 <= self.hand_n <= 1e6):
            raise ValueError("the hand pulls naught to a million newtons")


def hung_n(t: Tackle, parts: int) -> float:
    """What ``parts`` strands carry: the load and the lower block's sheaves, one for every two strands."""
    return (t.load_kg + parts // 2 * t.sheave_kg) * G0


def lifted_strands(friction: float, parts: int) -> float:
    """``K⁻¹ + K⁻² + … + K⁻ⁿ``: how many times the hand's pull the strands carry while the load rises."""
    total, share = 0.0, 1.0
    for _ in range(parts):
        share /= 1 + friction
        total += share
    return total


def lowered_strands(friction: float, parts: int) -> float:
    """``K + K² + … + Kⁿ``: the same while the load sinks."""
    total, share = 0.0, 1.0
    for _ in range(parts):
        share *= 1 + friction
        total += share
    return total


def pulls_n(t: Tackle) -> list[float]:
    """The pull that lifts the load on 1, 2, … :data:`MOST_PARTS` strands."""
    out, total, share = [], 0.0, 1.0
    for parts in range(1, MOST_PARTS + 1):
        share /= 1 + t.friction
        total += share
        out.append(hung_n(t, parts) / total)
    return out


def needed_parts(t: Tackle) -> int | None:
    """The fewest strands on which the hand lifts the load; ``None`` where it never does."""
    return next((n for n, pull in enumerate(pulls_n(t), start=1) if pull <= t.hand_n), None)


def best_parts(t: Tackle) -> int | None:
    """The strands on which the pull is least. ``None`` where there are none: without
    friction, or with sheaves that weigh nothing, ever more strands take it ever lower."""
    if t.friction == 0 or t.sheave_kg == 0:
        return None
    pulls = pulls_n(t)
    best = pulls.index(min(pulls)) + 1
    return best if best < MOST_PARTS else None


def strands_n(t: Tackle, sinks: bool) -> list[float]:
    """The tension in the rope at the hand and in every strand after it, while the load rises or sinks."""
    k = 1 + t.friction
    if sinks:
        pull = hung_n(t, t.parts) / lowered_strands(t.friction, t.parts)
        return [pull * k**i for i in range(t.parts + 1)]
    pull = hung_n(t, t.parts) / lifted_strands(t.friction, t.parts)
    return [pull / k**i for i in range(t.parts + 1)]


def moves(t: Tackle) -> int:
    """What the hand does with the hanging load: 1 it rises, −1 it sinks, 0 friction holds it."""
    if t.hand_n >= strands_n(t, False)[0]:
        return 1
    return -1 if t.hand_n < strands_n(t, True)[0] else 0


def height_after(t: Tackle, height_m: float, seconds: float) -> float:
    """Where the load is ``seconds`` later: ``n`` metres of rope for each metre, between floor and top."""
    if not (math.isfinite(height_m) and 0 <= height_m <= TOP_M and math.isfinite(seconds) and seconds >= 0):
        raise ValueError(f"the load hangs from naught to {TOP_M:g} m up, and time runs on")
    return min(TOP_M, max(0.0, height_m + moves(t) * ROPE_M_S * seconds / t.parts))


@dataclass(frozen=True)
class PulleysFigures:
    #: The load's weight, and what the strands carry with the lower block's sheaves.
    load_n: float
    hung_n: float
    #: The least pull that lifts, W/n, and the least that keeps the load from sinking.
    pull_n: float
    ideal_n: float
    hold_n: float
    #: How many times lighter the load gets, and the most any number of weightless sheaves gives.
    gain: float
    most_gain: float | None
    #: What the ceiling bears while the load rises.
    ceiling_n: float
    #: For one metre of lift: the hand's work, the load's share of it.
    work_j: float
    efficiency: float
    needed_parts: int | None
    best_parts: int | None


def figures(t: Tackle) -> PulleysFigures:
    """The page's numbers for ``t``."""
    pull = strands_n(t, False)[0]
    load, hung = t.load_kg * G0, hung_n(t, t.parts)
    return PulleysFigures(
        load_n=load,
        hung_n=hung,
        pull_n=pull,
        ideal_n=load / t.parts,
        hold_n=strands_n(t, True)[0],
        gain=load / pull,
        most_gain=1 / t.friction if t.friction > 0 else None,
        ceiling_n=hung + (t.parts + 1) // 2 * t.sheave_kg * G0 + pull,
        work_j=pull * t.parts,
        efficiency=load / (pull * t.parts),
        needed_parts=needed_parts(t),
        best_parts=best_parts(t),
    )
