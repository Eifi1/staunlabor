"""Ten kilos in the hand, over a hundred in the arm (the page ``forearm``): the forearm as a lever, how hard the muscle
beside the elbow has to pull and what it gets for that.

The upper arm hangs down, the elbow is a hinge, and the forearm is a rigid bar at the angle ``θ`` to the upper arm:
straight at 180°, level at 90°. A load hangs at ``L`` from the joint, the weight of forearm and hand at 16 cm. One
muscle holds both. It is hooked on at ``a`` from the joint and runs in a straight line to a point of the upper arm
``h`` above it.

**The muscle's pull** (:func:`figures`). Both sides must turn the elbow equally hard: ``F·r = M``, the law of the lever,
as OpenStax's *College Physics 2e* reckons its Example 9.4 (section 9.6: 4.00 kg at 38.0 cm, a forearm of 2.50 kg with
its centre of gravity at 16.0 cm, the biceps at 4.00 cm: 470 N, and 407 N in the elbow). The weights turn with
``M = (m·L + m_A·c)·g·sin θ``; the muscle's lever arm is the distance of its line from the joint,
``r = a·h·sin θ/ℓ`` with its length ``ℓ = √(a² + h² − 2·a·h·cos θ)``. The sine drops out: ``F = (m·L + m_A·c)·g·ℓ/(a·h)``.
So in this model the bent arm needs a little less pull than the straighter one, and the greatest lever arm is ``a``
itself. That fits what was measured: over 95° the lever arms of the muscles at the elbow change by at least 30 %
(Murray, Delp and Buchanan 1995), and their greatest is set by the shorter distance between the elbow's axis and the
muscle's origin and insertion (Murray, Buchanan and Delp 2002).

**The joint** bears what is left over: the bones push the forearm with the muscle's pull less the weights, as vectors.

**What it buys.** From 150° to 30° the muscle shortens by ``Δℓ = ℓ(150°) − ℓ(30°)`` while the load goes ``L·2π/3`` along
its arc. The work is the same on both sides (the page works it out), so what the muscle loses in force it gains in way.
The fibres of the biceps' long head are 12.8 cm long (Murray, Buchanan and Delp 2000): hooked on much farther out, the
muscle would have to shorten by more than that.

**Assumed**: ``h`` = 30 cm, about a humerus (the means of 114 men and 114 women from Thailand are 308 and 281 mm). The
forearm's 2.5 kg and 16 cm are OpenStax's.

**Left out**: that several muscles share the pull (of the turning in four men the biceps had 34 %, the brachialis 47 %,
the brachioradialis 19 %; Kawakami et al. 1994), the tendon's bend round the joint near the straight arm, the muscles
that hold the joint from the other side, how hard a muscle can pull at each length, and every swing: the arm is held
still or moved slowly.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: From the elbow up to where the muscle is hung, cm.
ANCHOR_CM = 30.0
#: From the elbow to the centre of gravity of forearm and hand, cm (OpenStax, Example 9.4).
ARM_CENTRE_CM = 16.0
#: The bend the page goes through, degrees between upper arm and forearm.
ANGLES = (30.0, 150.0)
#: How long the fibres of the biceps' long head are, cm (Murray et al. 2000).
FIBRE_CM = 12.8

#: The sliders' ends.
LOADS_KG = (0.0, 25.0)
REACHES_CM = (15.0, 40.0)
ATTACHES_CM = (2.0, 20.0)
ARMS_KG = (0.0, 4.0)


@dataclass(frozen=True)
class Setup:
    """An arm and what it holds; the page's start is ten kilos in the hand of OpenStax's level forearm."""

    #: The load, kg.
    load_kg: float = 10.0
    #: How far from the elbow the load hangs, along the forearm, cm.
    reach_cm: float = 38.0
    #: How far from the elbow the muscle is hooked on, along the forearm, cm.
    attach_cm: float = 4.0
    #: Forearm and hand, kg.
    arm_kg: float = 2.5
    #: The angle between upper arm and forearm, degrees.
    angle_deg: float = 90.0


@dataclass(frozen=True)
class Figures:
    #: The horizontal distances from the elbow to the load and from the joint to the muscle's line, cm.
    load_lever_cm: float
    lever_cm: float
    #: How hard the weights turn the elbow, N·m.
    torque_nm: float
    #: The muscle's pull, N, and the mass that weighs as much, kg.
    muscle_n: float
    muscle_kg: float
    #: The bones' push on the forearm at the elbow, N: outwards, upwards, and altogether.
    joint_x_n: float
    joint_y_n: float
    joint_n: float
    #: From 150° to 30°: how much shorter the muscle gets and how far the load goes along its arc, cm; the work, J.
    shorten_cm: float
    path_cm: float
    work_j: float


def _check(setup: Setup) -> None:
    for value, (low, high), words in (
        (setup.load_kg, LOADS_KG, "the load is 0 to 25 kg"),
        (setup.reach_cm, REACHES_CM, "the load hangs 15 to 40 cm from the elbow"),
        (setup.attach_cm, ATTACHES_CM, "the muscle is hooked on 2 to 20 cm from the elbow"),
        (setup.arm_kg, ARMS_KG, "forearm and hand are 0 to 4 kg"),
        (setup.angle_deg, ANGLES, "the elbow is bent to 30 to 150 degrees"),
    ):
        if not low <= value <= high:
            raise ValueError(words)


def _length_cm(attach_cm: float, angle_deg: float) -> float:
    """The muscle's line from the forearm to the upper arm, by the law of cosines."""
    across = 2 * attach_cm * ANCHOR_CM * math.cos(math.radians(angle_deg))
    return math.sqrt(attach_cm**2 + ANCHOR_CM**2 - across)


def figures(setup: Setup) -> Figures:
    """The pull, the push in the joint and what the way costs, for one arm held still."""
    _check(setup)
    a = setup.attach_cm
    theta = math.radians(setup.angle_deg)
    length = _length_cm(a, setup.angle_deg)
    lever = a * ANCHOR_CM * math.sin(theta) / length
    level_nm = (setup.load_kg * setup.reach_cm + setup.arm_kg * ARM_CENTRE_CM) * G0 / 100
    torque = level_nm * math.sin(theta)
    pull = 100 * torque / lever
    joint_x = pull * a * math.sin(theta) / length
    joint_y = (setup.load_kg + setup.arm_kg) * G0 - pull * (ANCHOR_CM - a * math.cos(theta)) / length
    bent, straight = ANGLES
    return Figures(
        load_lever_cm=setup.reach_cm * math.sin(theta),
        lever_cm=lever,
        torque_nm=torque,
        muscle_n=pull,
        muscle_kg=pull / G0,
        joint_x_n=joint_x,
        joint_y_n=joint_y,
        joint_n=math.hypot(joint_x, joint_y),
        shorten_cm=_length_cm(a, straight) - _length_cm(a, bent),
        path_cm=setup.reach_cm * math.radians(straight - bent),
        work_j=level_nm * (math.cos(math.radians(bent)) - math.cos(math.radians(straight))),
    )
