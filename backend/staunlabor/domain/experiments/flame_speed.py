"""The flame that cannot get in (the page ``fireflame``): a flame runs through a
mixture of methane and air towards a wire net and is stopped there, because the
holes are too narrow for it.

**The burning speed** (:func:`burning_cm_s`). A flame eats its way into the
resting gas ahead of it at a speed that depends on the mixture alone. Measured
with a flat flame at 25 °C and one atmosphere from 0.65 to 1.5 times the methane
the air can burn (Hermanns, thesis, Eindhoven 2007, table E.3): 12 to 37 cm/s,
the fastest just above the exact mixture. Straight lines between his points.

**The limits.** Methane in air burns from 5 to 15 % by volume (Zabetakis, Bureau
of Mines Bulletin 627, 1965), and near the limits the speed is "a few
centimeters a second" (the same): ``LIMIT_CM_S`` at both, an assumption, joined
to the measured points by straight lines.

**The narrowest way** (:func:`figures`). A flame lives on its own heat, and near
a wall it loses some. The faster it burns the thinner it is and the narrower the
way it gets through: ``d = Pe·α/S``, with the thermal diffusivity ``α`` of the
cold gas and a number ``Pe`` that Gutkowski and Parra-Santos (Prague 2014) found
nearly constant, 51 to 54, for propane in round ducts from 0.55 to 1.2 times the
exact mixture; in richer ones it falls to 33 and then rises to 60. The page takes the middle of it for methane, over the whole range, and
the diffusivity of plain air. Hayashi's measured diameters for methane
(``MEASURED``, Tokyo 1983, fig. 3) lie within 24 % of it: near the fastest mixture
the model is 12 % too narrow, at 7.2 % of methane 24 % too wide.

**The net** (:func:`gauze_opening_mm`). Davy's coarsest safe gauze had 625 holes
to the square inch in wire of 1/70 inch: 0.65 mm of open hole.

**What it leaves out.** The gas rests and the burnt gas escapes backwards; in a
closed room it pushes the flame along, much faster than ``S``, and a flame that
is driven gets through narrower holes. The net stays cold. The holes of a net are
square and as short as its wire is thick; ``Pe`` was measured in long round tubes.
"""

from __future__ import annotations

from dataclasses import dataclass

#: Equivalence ratio (methane to what the air can burn) and burning speed in cm/s (Hermanns 2007, table E.3, no hydrogen).
SPEEDS: tuple[tuple[float, float], ...] = (
    (0.65, 12.0),
    (0.70, 16.7),
    (0.75, 21.5),
    (0.80, 25.8),
    (0.85, 29.6),
    (0.90, 32.7),
    (0.95, 34.9),
    (1.00, 36.4),
    (1.05, 37.2),
    (1.10, 37.0),
    (1.15, 35.6),
    (1.20, 32.7),
    (1.25, 28.3),
    (1.30, 23.0),
    (1.35, 18.9),
    (1.40, 15.6),
    (1.45, 13.3),
    (1.50, 11.6),
)
#: Methane in air burns between these shares, percent by volume, and there at about this speed (assumed).
LIMITS_PCT = (5.0, 15.0)
LIMIT_CM_S = 5.0
#: The share of oxygen in dry air; methane takes two molecules of it.
AIR_OXYGEN = 0.20946
OXYGEN_PER_METHANE = 2
#: The critical Péclet number, the middle of 51 to 54, and the thermal diffusivity of air at 25 °C, mm²/s.
PECLET = 52.5
DIFFUSIVITY_MM2_S = 22.39
#: Hayashi's measured quenching diameters (1983): methane in air, percent by volume, and millimetres.
MEASURED: tuple[tuple[float, float], ...] = ((7.2, 4.6), (8.5, 3.85), (9.8, 3.6), (11.0, 3.85), (12.5, 6.0))
#: Davy's coarsest safe gauze: holes to the inch, and the wire's thickness in inches.
DAVY_PER_INCH = 25
DAVY_WIRE_INCH = 1 / 70
INCH_MM = 25.4
#: What the page offers: methane in percent by volume, the hole's width, and the time passed.
METHANE_PCT = (3.0, 17.0)
HOLES_MM = (0.3, 8.0)
LONGEST_S = 2.0
#: From the lamp to the net, and from the net to the far end, millimetres.
ROOM_MM = 40.0


@dataclass(frozen=True)
class Setup:
    """The mixture, the net and how long the gas has burnt."""

    methane_pct: float = 9.5
    hole_mm: float = 0.65
    passed_s: float = 0.0

    def __post_init__(self) -> None:
        if not METHANE_PCT[0] <= self.methane_pct <= METHANE_PCT[1]:
            raise ValueError("the gas holds 3 to 17 percent of methane")
        if not HOLES_MM[0] <= self.hole_mm <= HOLES_MM[1]:
            raise ValueError("the holes are 0.3 to 8 mm wide")
        if not 0 <= self.passed_s <= LONGEST_S:
            raise ValueError("the time passed is 0 to 2 s")


@dataclass(frozen=True)
class FlameFigures:
    """What the page shows: ``ratio`` is the methane to what the air can burn; ``speed_cm_s`` and ``quench_mm`` (the
    widest hole that still stops the flame) are ``None`` where the gas does not burn; ``front_mm`` is how far the flame
    has come from the lamp, ``end_s`` when it has come as far as it gets."""

    ratio: float
    speed_cm_s: float | None
    quench_mm: float | None
    passes: bool
    front_mm: float
    end_s: float


def equivalence(methane_pct: float) -> float:
    """The methane in the mixture, as a share of what its air can burn: CH₄ + 2 O₂ → CO₂ + 2 H₂O."""
    if not 0 <= methane_pct < 100:
        raise ValueError("a share of methane is 0 to below 100 percent")
    return methane_pct / (100 - methane_pct) * OXYGEN_PER_METHANE / AIR_OXYGEN


def burning_cm_s(methane_pct: float) -> float | None:
    """How fast the flame eats into the resting gas, cm/s; ``None`` where the mixture does not burn."""
    ratio = equivalence(methane_pct)
    if not LIMITS_PCT[0] <= methane_pct <= LIMITS_PCT[1]:
        return None
    points = ((equivalence(LIMITS_PCT[0]), LIMIT_CM_S), *SPEEDS, (equivalence(LIMITS_PCT[1]), LIMIT_CM_S))
    k = 1
    while k < len(points) - 1 and points[k][0] < ratio:
        k += 1
    (r0, s0), (r1, s1) = points[k - 1], points[k]
    return s0 + (s1 - s0) * (ratio - r0) / (r1 - r0)


def quench_mm(speed_cm_s: float) -> float:
    """The widest round hole that still stops a flame of this speed: ``Pe·α/S``."""
    if not speed_cm_s > 0:
        raise ValueError("a flame's speed is above zero")
    return PECLET * DIFFUSIVITY_MM2_S / (10 * speed_cm_s)


def gauze_opening_mm(per_inch: float, wire_inch: float) -> float:
    """The open width of a net's holes: the inch shared out, less the wire."""
    if not (per_inch > 0 and 0 < wire_inch * per_inch < 1):
        raise ValueError("the wires leave holes between them")
    return INCH_MM * (1 / per_inch - wire_inch)


def figures(setup: Setup) -> FlameFigures:
    """The speed, the widest hole that stops the flame, and where the flame is."""
    ratio = equivalence(setup.methane_pct)
    speed = burning_cm_s(setup.methane_pct)
    if speed is None:
        return FlameFigures(ratio, None, None, False, 0.0, 0.0)
    quench = quench_mm(speed)
    passes = setup.hole_mm > quench
    way = 2 * ROOM_MM if passes else ROOM_MM
    return FlameFigures(ratio, speed, quench, passes, min(way, 10 * speed * setup.passed_s), way / (10 * speed))
