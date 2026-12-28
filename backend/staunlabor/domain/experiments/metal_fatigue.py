"""Metal fatigue: a paper clip's wire bent to and fro until it breaks, though no single bend was too much for it.

The page is ``paperclip``. A straight piece of steel wire is bent to and fro at one place; what is reckoned is how much of its life each
bend uses up.

**The strain** (:func:`strain`). The bend is an arc of a circle, all of it on a stretch ``L`` of the wire. Turned by an angle ``Δφ`` (in
radians) its curvature changes by ``Δφ/L``, and the wire's outermost layer, ``d/2`` from the middle, is stretched or pressed together by
``Δε = (d/2)·Δφ/L`` (Wikipedia, "Euler–Bernoulli beam theory": "the strain of this fiber is z/ρ"). From one turning point to the next is
one **reversal**, here one bend; fatigue is reckoned with half its range, the amplitude ``ε = Δε/2``.

**The life** (:func:`strain_at`, :func:`reversals`). The strain-life relation of Basquin, Coffin and Manson, as Wikipedia ("Fatigue
(material)", "Low-cycle fatigue") writes it, ``ε = σ'_f/E·(2N)^b + ε'_f·(2N)^c``, where ``2N`` is the number of reversals to failure. The four
constants are the University of Waterloo's fit (F.D.+E. committee's fatigue data files) to S. Keshevan's tests of 1967 on normalized SAE 1015,
a soft steel with 0.14 % carbon: 31 bars pulled and pressed at strains from 35 % down to 0.085 %, which held 5 to 16 million reversals
(:data:`MEASURED`). It is solved for ``2N`` by bisection.

**The sum** (:func:`bend`). Palmgren and Miner's rule: a bend at a strain that breaks the wire after ``n`` of them uses up ``1/n`` of its life,
whatever came before, and at 1 the wire is broken.

**Chosen, not measured:** a wire 1 mm thick, bent on 6 mm of its length by 90° to either side. A clip's wire is drawn cold and is harder than the
bars, its steel is not known, and how short the bend is depends on the fingers. So the counts are this model's, not a clip's.

**What it leaves out.** The scatter from piece to piece; the order of large and small bends; that the middle layer moves in a sharp bend and the
wire flattens; that bent to one side only a layer is only ever stretched or only ever pressed (the bars were strained evenly to either side: such a
bend counts as one to both sides with the same swing); the wire growing warm and hard; where the crack begins and how it grows; a limit below which some steels are said to last for
ever. Two failure analysts (P. R. Ritchie and H. C. Iwand, IMAT 2024) hold that a clip bent to pieces is no fatigue at all but a ductile
overload after cold working: with twenty bends one is at the very edge of what the word means.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: SAE 1015, normalized: Young's modulus, ksi, and the fit's fatigue strength coefficient, ksi, its exponent, the ductility coefficient and its
#: exponent. Only the ratio of the two stresses counts, so they stay in the source's unit.
E_KSI = 29979.0
STRENGTH_KSI = 128.2
STRENGTH_EXPONENT = -0.1235
DUCTILITY = 0.7290
DUCTILITY_EXPONENT = -0.5814

#: Keshevan's 31 bars: the strain's amplitude and the reversals to failure.
MEASURED = (
    (0.35, 5.0),
    (0.25, 9.0),
    (0.23, 7.0),
    (0.21, 11.0),
    (0.2, 11.0),
    (0.15, 17.0),
    (0.14, 21.0),
    (0.1, 28.0),
    (0.1, 37.0),
    (0.052, 104.0),
    (0.051, 132.0),
    (0.0264, 294.0),
    (0.0209, 484.0),
    (0.0188, 400.0),
    (0.0182, 640.0),
    (0.0158, 642.0),
    (0.0125, 1010.0),
    (0.0125, 3300.0),
    (0.0075, 2000.0),
    (0.0054, 4400.0),
    (0.005, 4706.0),
    (0.005, 6680.0),
    (0.0037, 30040.0),
    (0.003, 33700.0),
    (0.0025, 42000.0),
    (0.00175, 122700.0),
    (0.0015, 280000.0),
    (0.00125, 654000.0),
    (0.001, 800000.0),
    (0.0009, 2428000.0),
    (0.00085, 16000000.0),
)

#: The bounds: the angle from the straight wire, degrees, the wire's thickness and the bend's length along it, mm. Within them every bend's strain
#: lies between the smallest and the largest measured.
ANGLE_DEG = (10.0, 90.0)
WIRE_MM = (0.5, 1.6)
LENGTH_MM = (4.0, 20.0)
#: To either side, or to one side and straight again.
SIDES = ("both", "one")
#: The bisection for the life runs between these powers of ten, down to the last bit.
POWERS = (-2.0, 14.0)
HALVINGS = 60
#: Two angles closer than this are one, degrees; and what a count of bends may be off by rounding.
SAME = 1e-9


@dataclass(frozen=True)
class Setup:
    #: How far the wire is bent from straight.
    angle_deg: float = 90.0
    #: d: its thickness.
    wire_mm: float = 1.0
    #: L: the length of wire that the bend takes up.
    length_mm: float = 6.0
    sides: str = "both"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("angle_deg", self.angle_deg, ANGLE_DEG),
            ("wire_mm", self.wire_mm, WIRE_MM),
            ("length_mm", self.length_mm, LENGTH_MM),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.sides not in SIDES:
            raise ValueError("sides must be both or one")


@dataclass(frozen=True)
class Clip:
    """The wire as it is now."""

    #: Where it stands: its angle from straight, to the one side positive.
    at_deg: float = 0.0
    bends: int = 0
    #: How much of its life is used up; at 1 it is broken.
    used: float = 0.0


def strain(s: Setup, turn_deg: float) -> float:
    """``ε = Δφ·d/(4·L)``: half the range by which a turn of so many degrees stretches the wire's outermost layer."""
    return math.radians(turn_deg) * s.wire_mm / (4 * s.length_mm)


def elastic_at(count: float) -> float:
    """``σ'_f/E·(2N)^b``: the part of the strain that springs back."""
    return STRENGTH_KSI / E_KSI * count**STRENGTH_EXPONENT


def strain_at(count: float) -> float:
    """The strain's amplitude at which the steel breaks after ``count`` reversals."""
    return elastic_at(count) + DUCTILITY * count**DUCTILITY_EXPONENT


def reversals(amplitude: float) -> float:
    """``2N``: how many reversals of that amplitude the steel lasts; :func:`strain_at` the other way round."""
    low, high = POWERS
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if strain_at(10**middle) > amplitude:
            low = middle
        else:
            high = middle
    return float(10 ** ((low + high) / 2))


def _steady_deg(s: Setup) -> float:
    """The turn from one end of the bending to the other."""
    return 2 * s.angle_deg if s.sides == "both" else s.angle_deg


def _next_deg(s: Setup, at_deg: float) -> float:
    """Where the next bend ends: on the other side, or, to one side only, straight if it is bent."""
    if s.sides == "both":
        return -s.angle_deg if at_deg > SAME else s.angle_deg
    return 0.0 if abs(at_deg) > SAME else s.angle_deg


def left(s: Setup, clip: Clip) -> int:
    """How many more bends to break it, the last one counted, all as the setup has them."""
    if clip.used >= 1:
        return 0
    first = 1 / reversals(strain(s, abs(_next_deg(s, clip.at_deg) - clip.at_deg)))
    rest = 1 - clip.used - first
    return 1 + max(0, math.ceil(rest * reversals(strain(s, _steady_deg(s))) - SAME))


def bend(s: Setup, clip: Clip, count: int) -> Clip:
    """The wire after ``count`` more bends, or after the one that breaks it."""
    if isinstance(count, bool) or not isinstance(count, int) or count < 1:
        raise ValueError("count must be a whole number from 1")
    if not (
        math.isfinite(clip.at_deg) and abs(clip.at_deg) <= ANGLE_DEG[1] and 0 <= clip.used <= 1 and clip.bends >= 0
    ):
        raise ValueError("no such wire")
    if clip.used >= 1:
        return clip
    to = _next_deg(s, clip.at_deg)
    most = left(s, clip)
    done = min(count, most)
    first = 1 / reversals(strain(s, abs(to - clip.at_deg)))
    used = clip.used + first + (done - 1) / reversals(strain(s, _steady_deg(s)))
    end = to if done % 2 else _next_deg(s, to)
    return Clip(end, clip.bends + done, 1.0 if done == most else min(used, 1.0))


@dataclass(frozen=True)
class ClipFigures:
    #: ε: the outermost layer's strain, to and fro by so much.
    strain: float
    #: The part of it that does not spring back, as a share.
    plastic: float
    #: How round the bend is: the radius of the wire's middle.
    radius_mm: float
    #: The share of the wire's life that a bend from end to end uses up.
    share: float
    #: A new wire's bends, the one that breaks it counted.
    bends: int


def figures(s: Setup) -> ClipFigures:
    """The page's numbers that do not change with the bends."""
    amplitude = strain(s, _steady_deg(s))
    count = reversals(amplitude)
    return ClipFigures(
        strain=amplitude,
        plastic=1 - elastic_at(count) / amplitude,
        radius_mm=s.length_mm / math.radians(s.angle_deg),
        share=1 / count,
        bends=left(s, Clip()),
    )
