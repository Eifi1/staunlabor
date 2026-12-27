"""The screw is a ramp (the page ``screwthread``): why a screw presses so hard and does not turn back by itself.

Unroll one turn of a thread, and it is a ramp: as long as the way round the screw, as high as the screw moves in one turn. Tightening
pushes a load up that ramp; the load would slide back down if the ramp were steeper than friction can hold.

**The ramp** (:func:`figures`). ``tan φ = l/(π·d₂)`` with the lead ``l``, the pitch times the number of starts, and the thread's middle
(pitch) diameter ``d₂ = d − (3√3/8)·P`` of an ISO metric thread (Wikipedia, "ISO metric screw thread"; the lead angle also in W. Eccles's thesis,
*Tribological Aspects of the Self-Loosening of Threaded Fasteners*, University of Central Lancashire, 2010, equation 6.8).

**The torque** (:func:`figures`). ``T = F·(½·d₂·tan(φ + ρ) + 0.625·μ·d)``, the formula of NASA's *Fastener Design Manual* (R. T. Barrett,
RP-1228, 1990, "Alternative Torque Formula") with its bracket written as the tangent of a sum. ``tan ρ = μ/cos 30°``: the flanks of the
thread lean by 30°, which makes friction count for more. The second part is the friction under the head, on a ring 1.25·d across. The same
friction is taken in the thread and under the head.

**Backwards** (derived). Loosening pushes the load down the ramp, so friction changes sides: ``T' = F·(½·d₂·tan(ρ − φ) + 0.625·μ·d)``.
Is it below naught, the screw turns back by itself. For the thread alone that is where the ramp is steeper than the friction angle, the
condition for a self-locking screw (Wikipedia, "Leadscrew").

**The joint slides.** When the clamped parts slide to and fro across the screw, thread and head slide with them, and next to nothing resists
turning; G. Junker (1969), as Eccles tells it, took the fastener to be momentarily free from friction. Here friction is naught then, and the ramp
alone, ``F·l/(2π)``, turns the screw back. Sakai (2001, told there too) gives 0.00 to 0.02; the loosening pull of the sliding itself is left out.

**The page's numbers.** The coarse pitches are ISO 261's. More than one start on such a pitch is no fastener one buys: the page uses it to make
the ramp steeper. 0.35 N·m is close to what 60 dentists reached with a small driver held in the fingers, 0.34 N·m on average (Singh et
al., *Bioinformation* 19, 221, 2023).

**What it leaves out.** That friction at rest is larger than in motion, whether thread or bolt bears the force, how the parts give, and how
far the screw turns back.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

GRAVITY = 9.81
#: ISO metric coarse threads: the nominal diameter and its pitch, mm.
PITCH_MM = {4: 0.7, 6: 1.0, 8: 1.25, 12: 1.75}
#: Half the angle between a thread's flanks, degrees.
FLANK_DEG = 30.0
#: The friction under the head acts at this share of the nominal diameter from the axis.
HEAD_ARM = 0.625

STARTS = (1, 8)
FRICTION = (0.0, 0.3)
TORQUE_NM = (0.05, 1.0)

Head = Literal["rubs", "rolls"]
Joint = Literal["still", "slides"]


@dataclass(frozen=True)
class Setup:
    #: The thread's nominal diameter, mm, and how many threads wind side by side.
    size: int = 6
    starts: int = 1
    #: The coefficient of friction, in the thread and under the head.
    friction: float = 0.15
    #: The torque the fingers tighten with, N·m.
    torque_nm: float = 0.35
    #: The head rubs on what it presses, or runs on a ball bearing without friction.
    head: Head = "rubs"
    #: The clamped parts lie still, or slide to and fro across the screw once it is tight.
    joint: Joint = "still"

    def __post_init__(self) -> None:
        if self.size not in PITCH_MM:
            raise ValueError("the screw is an M4, M6, M8 or M12")
        if self.starts not in range(STARTS[0], STARTS[1] + 1):
            raise ValueError("the screw has 1 to 8 threads")
        if self.head not in ("rubs", "rolls"):
            raise ValueError("the head rubs or rolls")
        if self.joint not in ("still", "slides"):
            raise ValueError("the joint is still or slides")
        for value, (low, high), message in (
            (self.friction, FRICTION, "the friction is 0 to 0.3"),
            (self.torque_nm, TORQUE_NM, "the torque is 0.05 to 1 N·m"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class ScrewFigures:
    #: The lead and the way once round the thread at its middle, mm: the ramp's height and length.
    lead_mm: float
    round_mm: float
    #: The ramp's angle, and the steepest one friction holds now, degrees.
    ramp_deg: float
    friction_deg: float
    #: What the screw presses with, N, and the mass that weighs as much, kg.
    clamp_n: float
    clamp_kg: float
    #: Where the torque goes: up the ramp, into friction in the thread and under the head, N·m; and the ramp's share of it all.
    ramp_nm: float
    thread_nm: float
    head_nm: float
    share: float
    #: What friction in the thread and under the head can hold back with as the joint is now, N·m.
    thread_holds_nm: float
    head_holds_nm: float
    #: The torque it takes to loosen the screw, N·m; below naught it turns back by itself.
    loosen_nm: float
    #: The least friction at which the thread alone holds.
    least_friction: float


def figures(setup: Setup) -> ScrewFigures:
    """The page's numbers for one screw."""
    pitch = PITCH_MM[setup.size]
    flank = math.cos(math.radians(FLANK_DEG))
    middle = setup.size - 3 * math.sqrt(3) / 8 * pitch
    lead = setup.starts * pitch
    ramp = math.atan(lead / (math.pi * middle))
    rough = math.atan(setup.friction / flank)
    under = HEAD_ARM * setup.friction * setup.size if setup.head == "rubs" else 0.0
    clamp = 1000 * setup.torque_nm / (middle / 2 * math.tan(ramp + rough) + under)

    slides = setup.joint == "slides"
    now = 0.0 if slides else rough
    head = clamp * under / 1000
    climb = clamp * lead / (2 * math.pi) / 1000
    head_holds = 0.0 if slides else head
    # What the thread's middle turns: the force times its radius, N·m.
    turn = clamp * middle / 2 / 1000
    return ScrewFigures(
        lead_mm=lead,
        round_mm=math.pi * middle,
        ramp_deg=math.degrees(ramp),
        friction_deg=math.degrees(now),
        clamp_n=clamp,
        clamp_kg=clamp / GRAVITY,
        ramp_nm=climb,
        thread_nm=turn * (math.tan(ramp + rough) - math.tan(ramp)),
        head_nm=head,
        share=climb / setup.torque_nm,
        thread_holds_nm=turn * (math.tan(now - ramp) + math.tan(ramp)),
        head_holds_nm=head_holds,
        loosen_nm=turn * math.tan(now - ramp) + head_holds,
        least_friction=flank * math.tan(ramp),
    )
