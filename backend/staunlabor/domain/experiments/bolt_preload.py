"""The long spanner (the page ``boltstretch``): how tight a bolt must be, and how tight it may be.

A nut turned on a bolt pulls the bolt longer, by a tenth of a millimetre or less. The bolt is a stiff spring; it pulls back and presses the
plates together. Too little of that, and the load the joint is there for opens it; too much, and the bolt stretches for good or snaps.

**From the hand to the clamping force** (:func:`figures`). ``T = hand · spanner`` and ``F = T/(K·d)`` with ``K = d₂/(2d)·tan(φ + ρ) + 0.625·μ``,
the formula of NASA's *Fastener Design Manual* (R. T. Barrett, RP-1228, 1990, "Alternative Torque Formula") as the page ``screwthread`` has it:
``tan φ = P/(π·d₂)``, ``tan ρ = μ/cos 30°``, one coefficient of friction for the thread and under the nut.

**What the bolt bears** (:func:`figures`). Tightening pulls and twists it. ``σ = F/A`` and ``τ = (3/2)·(d₂/d₀)·tan(φ + ρ)·σ``, joined to
``√(σ² + 3τ²)``: equation 230 of the FVA Workbench's documentation, which follows the guideline VDI 2230, with its ``P/(π·d₂) + 1.155·μ`` as the
tangent of the sum. ``A = π/4·d₀²`` with ``d₀ = d − 0.9382·P`` is the stress area. The yield and tensile stress are read off the property class (Wikipedia,
"Screw"): 8.8 is 800 MPa, and 0.8 of it is 640.

**The load** (:func:`figures`). Bolt and plates are two springs side by side; the plates are taken five times as stiff (NASA's manual: "R = 5.0
for steel bolt and flanges"). So a sixth of the load goes to the bolt, five sixths take pressure off the plates, and the joint opens at ``1.2·F``
(Wikipedia, "Bolted joint"). Once it is open, the bolt carries the whole load.

**The window** (:func:`figures`, derived). The least torque with which the load does not open the joint; the most before the bolt stretches for
good, and before it snaps, each with the load on it. The twist from tightening is taken to stay in the bolt whole; guideline VDI 2230 lets half of
it go, so the page errs on the careful side.

**Assumed.** Between the yield and the tensile stress the clamping force goes on growing with the torque as before. The grip is 40 mm long and the
bolt threaded all along it. **What it leaves out**: that threads can strip, that seats settle and lose force, that the plates may be soft, tiredness
under a load that comes and goes, and how far a bolt stretches for good.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

GRAVITY = 9.81
#: ISO metric coarse threads: the nominal diameter and its pitch, mm.
PITCH_MM = {6: 1.0, 8: 1.25, 10: 1.5, 12: 1.75}
#: The property classes: the stress at which the bolt stretches for good, and at which it snaps, MPa.
GRADES = {"4.6": (240.0, 400.0), "8.8": (640.0, 800.0), "10.9": (900.0, 1000.0)}
#: Half the angle between a thread's flanks, degrees.
FLANK_DEG = 30.0
#: The friction under the nut acts at this share of the nominal diameter from the axis.
NUT_ARM = 0.625
#: The stress area's diameter is the nominal one less this share of the pitch.
STRESS_DEPTH = 0.9382
#: The clamped plates are this many times as stiff as the bolt.
STIFFER = 5.0
#: The length of bolt that is stretched, mm, and steel's modulus of elasticity, MPa.
GRIP_MM = 40.0
STEEL_MPA = 210_000.0

FRICTION = (0.08, 0.3)
HAND_N = (10.0, 400.0)
SPANNER_CM = (10.0, 100.0)
LOAD_KN = (0.0, 30.0)

Grade = Literal["4.6", "8.8", "10.9"]
Verdict = Literal["holds", "opens", "gives", "snaps", "none", "weak"]


@dataclass(frozen=True)
class Setup:
    #: The thread's nominal diameter, mm, and the property class stamped on the bolt's head.
    size: int = 8
    grade: Grade = "8.8"
    #: The coefficient of friction, in the thread and under the nut.
    friction: float = 0.12
    #: How hard the hand pulls at the spanner's end, N, and how far from the bolt, cm.
    hand_n: float = 150.0
    spanner_cm: float = 15.0
    #: The load that pulls the plates apart, kN.
    load_kn: float = 10.0

    def __post_init__(self) -> None:
        if self.size not in PITCH_MM:
            raise ValueError("the bolt is an M6, M8, M10 or M12")
        if self.grade not in GRADES:
            raise ValueError("the class is 4.6, 8.8 or 10.9")
        for value, (low, high), message in (
            (self.friction, FRICTION, "the friction is 0.08 to 0.3"),
            (self.hand_n, HAND_N, "the hand pulls with 10 to 400 N"),
            (self.spanner_cm, SPANNER_CM, "the spanner is 10 to 100 cm long"),
            (self.load_kn, LOAD_KN, "the load is 0 to 30 kN"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class BoltFigures:
    #: The torque on the nut, N·m, and the share of it that stretches the bolt; the rest is friction.
    torque_nm: float
    share: float
    #: What the bolt presses the plates together with before the load comes, kN, and the mass that weighs as much, t; naught once it has snapped.
    clamp_kn: float
    clamp_t: float
    #: How much longer the bolt is while it is tight, as a spring, mm.
    stretch_mm: float
    #: With the load on: what the bolt pulls with, what still presses the plates together, and the load at which they would part, kN.
    bolt_kn: float
    joint_kn: float
    open_kn: float
    #: Pull and twist together, with the load on, as a share of what the bolt bears before it stretches for good.
    used: float
    #: The least torque that keeps the joint closed; from which the bolt stretches for good; from which it snaps, N·m, all with the load on.
    least_nm: float
    give_nm: float
    snap_nm: float
    #: The torque that snaps the bolt without any load, N·m.
    bare_snap_nm: float
    verdict: Verdict


def _limit_n(stress: float, area: float, twist: float, load: float) -> float:
    """The clamping force, N, at which pull and twist together reach a stress, MPa, with the load, N, on the joint; naught if the load alone does."""
    bears = stress * area
    if load >= bears:
        return 0.0
    share = 1 / (1 + STIFFER)
    # The joint is still open there: the bolt carries the whole load, and only the twist grows.
    open_n = math.sqrt(bears**2 - load**2) / twist
    if open_n <= (1 - share) * load:
        return open_n
    # It is closed: (F + share·load)² + (twist·F)² = bears².
    a, half_b, c = 1 + twist**2, share * load, (share * load) ** 2 - bears**2
    return (math.sqrt(half_b**2 - a * c) - half_b) / a


def _verdict(torque: float, least: float, give: float, snap: float) -> Verdict:
    """What becomes of the joint: snapped, a bolt too weak for the load, stretched for good, no torque right, opened, or held."""
    if snap > 0 and torque >= snap:
        return "snaps"
    if give == 0:
        return "weak"
    if torque >= give:
        return "gives"
    if least >= give:
        return "none"
    return "opens" if torque < least else "holds"


def figures(setup: Setup) -> BoltFigures:
    """The page's numbers for one bolt, one spanner and one load."""
    pitch = PITCH_MM[setup.size]
    yields, breaks = GRADES[setup.grade]
    middle = setup.size - 3 * math.sqrt(3) / 8 * pitch
    core = setup.size - STRESS_DEPTH * pitch
    area = math.pi / 4 * core**2
    slope = math.tan(
        math.atan(pitch / (math.pi * middle)) + math.atan(setup.friction / math.cos(math.radians(FLANK_DEG)))
    )
    # The arm, mm, from the clamping force to the torque, and the twist as a share of the pull, both in terms of stress.
    arm = middle / 2 * slope + NUT_ARM * setup.friction * setup.size
    twist = math.sqrt(3) * 1.5 * middle / core * slope

    load = 1000 * setup.load_kn
    torque = setup.hand_n * setup.spanner_cm / 100
    tight = 1000 * torque / arm
    least = STIFFER / (1 + STIFFER) * load
    give, snap = (_limit_n(stress, area, twist, load) * arm / 1000 for stress in (yields, breaks))
    pulled = max(tight + load / (1 + STIFFER), load)

    left = 0.0 if torque >= snap else tight
    return BoltFigures(
        torque_nm=torque,
        share=pitch / (2 * math.pi) / arm,
        clamp_kn=left / 1000,
        clamp_t=left / GRAVITY / 1000,
        stretch_mm=left * GRIP_MM / (STEEL_MPA * area),
        bolt_kn=max(left + load / (1 + STIFFER), load) / 1000 if left else 0.0,
        joint_kn=max(0.0, left - least) / 1000,
        open_kn=left * (1 + STIFFER) / STIFFER / 1000,
        used=math.hypot(pulled, twist * tight) / area / yields,
        least_nm=least * arm / 1000,
        give_nm=give,
        snap_nm=snap,
        bare_snap_nm=_limit_n(breaks, area, twist, 0.0) * arm / 1000,
        verdict=_verdict(torque, least * arm / 1000, give, snap),
    )
