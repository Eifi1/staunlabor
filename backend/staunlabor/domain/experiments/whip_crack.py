"""The whip that outruns sound (the page ``whipcrack``): a loop runs along a cord that grows ever thinner, less and less
of the cord still moves, and what moves gets faster, until the loop itself outruns sound.

**The sources.** A. Goriely and T. McMillen, *Shape of a Cracking Whip* (Phys. Rev. Lett. 88, 244301, 2002), read whole.
It names the argument this model is built on, W. Bragg's of 1920: "a wave runs down the cord and carries energy to the
lash at the end, which is so light that it is set into most violent motion"; "If the energy is conserved, the velocity of
this section must increase." It says too that the argument is not enough: "a simplistic approach based on a single
conservation principle fails to provide insight". Its own model is an elastic rod, solved on a computer. Two things of it
stand here: "the velocity of a material point at the top of the loop is exactly twice the velocity of the loop itself",
and hence what cracks: "the shock wave is emitted by the loop rather than by the tip of the whip."

**The model.** The cord is folded back over itself. From the hand to the fold it lies still; from the fold to the tip,
the length ``x`` (``left_m``), it all moves alike. While the fold goes ``ds`` forward, ``ds`` of the moving strand comes
to rest beyond it, so the tip goes ``2·ds``: the fold runs half as fast as the tip. The hand that holds still does no
work, so the moving strand keeps all the energy, ``½·m(x)·w² = ½·M·w₀²``, and ``w = w₀·√(M/m)``. Its momentum
``m·w`` falls as ``√(m/M)``: the hand takes it up.

**The cord** is a cone of one material, its thickness falling evenly from the grip to the tip (:func:`moving_share`).

**The pull.** A hand that draws back at a steady ``u`` is a hand at rest for whoever goes with it: seen so, the strand
starts with ``w₀ = v₀ + u``, and in the room the tip has ``w − u``, the fold ``w/2 − u``. (The paper's hand pulls with a
steady force instead; it calls the pull "the principal cause of loop acceleration in the downward snap".)

**Where it ends.** With nothing left to move the speed would be without bound. A real loop has a size. Here it runs until
the cord left is as long as the loop is high. That rule is ours, chosen because it lands near the paper's rod: an even
cord gains 2.2 to 3.2 times for loops of a fifth and a tenth of its length (the paper: "between 2 and 3"), one that tapers
to a twentieth of its cross-section 4.8 to 7.8 times (the paper: "up to 9"). For smaller loops nothing here checks it.

**What it leaves out.** The air's drag, the cord's stiffness, stretch and friction, gravity, the loop's changing shape,
the energy of the bend, and the last flick in which the end turns over.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Sound in air at 20 °C, m/s (Wikipedia, "Speed of sound").
SOUND_M_S = 343.0
#: The steps the fold's way is cut into for the clock.
STEPS = 400

#: The bounds: the cord's length, m, the tip's thickness over the grip's, the hand's speed and its pull back, m/s, and
#: how high the loop is, m.
LENGTH_M = (1.0, 5.0)
TIP_SHARE = (0.05, 1.0)
HAND_M_S = (5.0, 15.0)
PULL_M_S = (0.0, 10.0)
LOOP_M = (0.05, 0.4)


@dataclass(frozen=True)
class Whip:
    length_m: float = 3.0
    #: The tip's thickness as a share of the grip's: 1 is an even cord.
    tip_share: float = 0.05
    #: v₀: how fast the hand throws the cord forward.
    hand_m_s: float = 10.0
    #: u: how fast the hand draws back while the loop runs.
    pull_m_s: float = 5.0
    #: How high the loop is, and so how much cord is left when it opens.
    loop_m: float = 0.1

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("length, m,", self.length_m, LENGTH_M),
            ("tip's share of the thickness", self.tip_share, TIP_SHARE),
            ("hand's speed, m/s,", self.hand_m_s, HAND_M_S),
            ("pull, m/s,", self.pull_m_s, PULL_M_S),
            ("loop's height, m,", self.loop_m, LOOP_M),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.pull_m_s > self.hand_m_s:
            raise ValueError("the hand draws back no faster than it threw")


def moving_share(whip: Whip, left_m: float) -> float:
    """``m/M = (r³ − τ³)/(1 − τ³)``: the share of the cord's mass in its last ``left_m``, ``r`` the thickness there."""
    if not (math.isfinite(left_m) and 0 < left_m <= whip.length_m):
        raise ValueError("what still moves is a piece of the cord")
    k, tip = left_m / whip.length_m, whip.tip_share
    # r³ − τ³ and 1 − τ³ both hold the factor 1 − τ: divided out, an even cord needs no case of its own.
    r = tip + (1 - tip) * k
    return k * (r * r + r * tip + tip * tip) / (1 + tip + tip * tip)


def strand_m_s(whip: Whip, left_m: float) -> float:
    """``w = (v₀ + u)·√(M/m)``: how fast the moving strand goes, seen from the hand."""
    return (whip.hand_m_s + whip.pull_m_s) / math.sqrt(moving_share(whip, left_m))


def left_at_share(whip: Whip, share: float) -> float:
    """:func:`moving_share` turned round: how much cord is left when ``share`` of the mass still moves."""
    tip = whip.tip_share
    if tip == 1:
        return share * whip.length_m
    r = math.cbrt(tip**3 + share * (1 - tip**3))
    return whip.length_m * (r - tip) / (1 - tip)


def left_at_strand(whip: Whip, strand: float) -> float | None:
    """How much cord is left when the strand has the speed ``strand``; None where the loop opens before."""
    share = ((whip.hand_m_s + whip.pull_m_s) / strand) ** 2
    left = left_at_share(whip, share)
    return left if left >= whip.loop_m else None


def clock(whip: Whip) -> list[float]:
    """When the fold has gone 0, 1, … :data:`STEPS` equal parts of its way: ``t = ∫ 2·ds/w``, Simpson's rule on each."""
    step = (whip.length_m - whip.loop_m) / STEPS
    slow = [2 / strand_m_s(whip, whip.length_m - k * step / 2) for k in range(2 * STEPS + 1)]
    times = [0.0]
    for k in range(STEPS):
        times.append(times[-1] + step / 6 * (slow[2 * k] + 4 * slow[2 * k + 1] + slow[2 * k + 2]))
    return times


@dataclass(frozen=True)
class WhipFigures:
    #: With ``left_m`` of cord still moving, in the room: the tip's and the loop's speed.
    tip_m_s: float
    loop_m_s: float
    #: The share of the mass that still moves, and the share of the start's momentum it still has, seen from the hand.
    share: float
    momentum: float
    #: As the loop opens: both speeds, and how many times the strand has outdone its start.
    end_tip_m_s: float
    end_loop_m_s: float
    gain: float
    #: How much cord is left when the tip, and when the loop, reaches the speed of sound; None where it does not.
    tip_sound_m: float | None
    crack_m: float | None


def figures(whip: Whip, left_m: float) -> WhipFigures:
    """The page's numbers for ``whip`` with ``left_m`` of its cord still moving."""
    if not (math.isfinite(left_m) and whip.loop_m <= left_m <= whip.length_m):
        raise ValueError("the loop runs until what is left is as long as it is high")
    pull = whip.pull_m_s
    strand, end = strand_m_s(whip, left_m), strand_m_s(whip, whip.loop_m)
    share = moving_share(whip, left_m)
    return WhipFigures(
        tip_m_s=strand - pull,
        loop_m_s=strand / 2 - pull,
        share=share,
        momentum=math.sqrt(share),
        end_tip_m_s=end - pull,
        end_loop_m_s=end / 2 - pull,
        gain=end / (whip.hand_m_s + pull),
        tip_sound_m=left_at_strand(whip, SOUND_M_S + pull),
        crack_m=left_at_strand(whip, 2 * (SOUND_M_S + pull)),
    )
