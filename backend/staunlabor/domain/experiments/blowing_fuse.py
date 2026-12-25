"""A wire that gives itself up (the page ``fuse``): a thin copper wire and the cable behind it carry the same current,
and the question is which of the two gets too hot first.

**The heat balance** (:func:`warmth`, :func:`time_to`). Per metre of conductor the current brings ``I²·R₀·(1 + α·θ)``,
more the hotter the copper already is, and the surroundings take ``G·θ`` away; ``θ`` is how far it is above the room.
What is left warms the copper: ``C·θ′ = I²·R₀·(1 + α·θ) − G·θ``. This is linear, so it is solved in closed form and no
step is taken in time. Without the loss it is the derivation D. G. Brooks and J. Adam give for Onderdonk's equation
("Who Were Preece and Onderdonk?", 2015).

**The wire** is bare copper in air. Its loss is set so that the current it just bears for ever is the one W. H. Preece
found in 1888, ``10244·d^(3/2)`` with ``d`` in inches: a loss in proportion to the surface gives that power of itself.
It counts as gone when it reaches copper's melting point, as in both sources; melting it through takes more
(:data:`FUSION`, :func:`figures`' ``melting_more``).

**The cable** has two sizes of the table in HD 603 S1 as Bayerische Kabelwerke print it: 19.5 A in 1.5 mm² and 25 A in
2.5 mm² bring the copper to the 70 °C its PVC bears for good, in air at 30 °C. That sets its loss. At 160 °C, the same
data sheet's highest temperature in a short circuit, it counts as damaged.

**Left out:** the heat the cable's insulation takes up (a real cable warms more slowly than this one); the ends that cool
a short wire; the arc after the melting; the notches, the sand and the solder of a real fuse, which make it slower at a
small overload and quicker in a short circuit than a bare wire; an alternating current's course within a period.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Copper (Wikipedia's data): kg/m³, J/(kg·K) from 24.440 J/(mol·K), the annealed metal's Ω·m at 20 °C and its rise a
#: kelvin, the melting point, °C, and the heat of fusion, J/kg from 13.26 kJ/mol.
DENSITY = 8935.0
HEAT = 24.440 / 0.063546
RESISTIVITY = 1 / 58.0e6
RISE = 0.00393
MELTS_C = 1084.62
FUSION = 13_260 / 0.063546
#: The room, °C.
ROOM_C = 20.0
#: Preece's constant for copper, A over inches^(3/2), and the inch, m.
PREECE = 10_244.0
INCH_M = 0.0254
#: The cable's copper, mm², with the current that brings it to 70 °C in air at 30 °C, A.
CABLES = {1.5: 19.5, 2.5: 25.0}
RATED_AIR_C = 30.0
LASTING_C = 70.0
SHORT_C = 160.0
#: The settings' ends: the wire's diameter, mm, and the current, A.
THINNEST_MM = 0.3
THICKEST_MM = 1.5
LEAST_A = 5.0
MOST_A = 1000.0


@dataclass(frozen=True)
class Setup:
    #: The wire's diameter, mm.
    wire_mm: float = 0.5
    #: The cable's copper cross-section, mm².
    cable_mm2: float = 1.5
    current_a: float = 60.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.wire_mm) and THINNEST_MM <= self.wire_mm <= THICKEST_MM):
            raise ValueError(f"the wire is {THINNEST_MM:g} to {THICKEST_MM:g} mm thick")
        if self.cable_mm2 not in CABLES:
            raise ValueError("the cable has 1.5 or 2.5 mm² of copper")
        if not (math.isfinite(self.current_a) and LEAST_A <= self.current_a <= MOST_A):
            raise ValueError(f"the current is {LEAST_A:g} to {MOST_A:g} A")


@dataclass(frozen=True)
class Body:
    """A metre of conductor: the heat a kelvin takes, J/K, its resistance at room temperature, Ω, and what it loses
    for every kelvin above the room, W/K."""

    heat: float
    ohm: float
    loss: float


def _copper(area_m2: float) -> tuple[float, float]:
    return DENSITY * HEAT * area_m2, RESISTIVITY / area_m2


def preece_a(wire_mm: float) -> float:
    """``a·d^(3/2)``: the current that just melts a bare copper wire in air, given all the time it wants, A."""
    return PREECE * (wire_mm / 1000 / INCH_M) ** 1.5


def wire(setup: Setup) -> Body:
    """The wire, its loss set by Preece's current: that one holds it at the melting point."""
    heat, ohm = _copper(math.pi / 4 * (setup.wire_mm / 1000) ** 2)
    top = MELTS_C - ROOM_C
    return Body(heat, ohm, preece_a(setup.wire_mm) ** 2 * ohm * (1 + RISE * top) / top)


def cable(setup: Setup) -> Body:
    """The cable, its loss set by the table's current: that one holds it at 70 °C in air at 30 °C."""
    heat, ohm = _copper(setup.cable_mm2 / 1e6)
    hot = 1 + RISE * (LASTING_C - ROOM_C)
    return Body(heat, ohm, CABLES[setup.cable_mm2] ** 2 * ohm * hot / (LASTING_C - RATED_AIR_C))


def _rates(body: Body, current_a: float) -> tuple[float, float]:
    """``θ′ = a − b·θ``: the first warming, K/s, and how fast it slackens, 1/s; ``b`` below naught runs away."""
    power = current_a * current_a * body.ohm
    return power / body.heat, (body.loss - power * RISE) / body.heat


def warmth(body: Body, current_a: float, seconds: float) -> float:
    """The temperature so long after switching on, °C."""
    a, b = _rates(body, current_a)
    if abs(b * seconds) < 1e-9:
        return ROOM_C + a * seconds
    return ROOM_C - a * math.expm1(-b * seconds) / b


def time_to(body: Body, current_a: float, celsius: float) -> float | None:
    """How long the current needs to bring it to a temperature, s; ``None`` where it never does."""
    a, b = _rates(body, current_a)
    share = b * (celsius - ROOM_C) / a
    if share >= 1:
        return None
    if abs(share) < 1e-9:
        return (celsius - ROOM_C) / a
    return -math.log1p(-share) / b


def rest_c(body: Body, current_a: float) -> float | None:
    """Where the temperature would come to rest, °C; ``None`` where it runs away."""
    a, b = _rates(body, current_a)
    return ROOM_C + a / b if b > 0 else None


def bears_a(body: Body, celsius: float) -> float:
    """The current that holds it at a temperature for ever, A."""
    top = celsius - ROOM_C
    return math.sqrt(body.loss * top / (body.ohm * (1 + RISE * top)))


def temperatures(setup: Setup, seconds: float) -> tuple[float, float]:
    """The wire's and the cable's temperature so long after switching on, °C. The run stands still when it is over: at
    the first end, or, where nothing gives way, with both at rest."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    shown = figures(setup)
    if shown.first == "none" and seconds >= shown.over_s and shown.wire_rest_c and shown.cable_rest_c:
        return shown.wire_rest_c, shown.cable_rest_c
    at = min(seconds, shown.over_s)
    return warmth(wire(setup), setup.current_a, at), warmth(cable(setup), setup.current_a, at)


@dataclass(frozen=True)
class FuseFigures:
    #: The current the wire just bears for ever, A, and those that hold the cable at 70 and at 160 °C.
    wire_bears_a: float
    cable_lasting_a: float
    cable_bears_a: float
    #: The time to the wire's melting point and to the cable's 160 °C, s.
    melt_s: float | None
    cable_s: float | None
    #: Current squared times time up to there, A²s.
    melt_a2s: float | None
    cable_a2s: float | None
    #: Where each would come to rest if it bore it, °C; none where the heat runs away.
    wire_rest_c: float | None
    cable_rest_c: float | None
    #: Which comes to its end first: "wire", "cable" or "none".
    first: str
    #: When the run is over: at the first end, or once both have come to rest within a hundredth, s.
    over_s: float
    #: The share of the time to the melting point that melting it through would take on top, in a short circuit.
    melting_more: float


def figures(setup: Setup) -> FuseFigures:
    fuse, line, amps = wire(setup), cable(setup), setup.current_a
    melt = time_to(fuse, amps, MELTS_C)
    burnt = time_to(line, amps, SHORT_C)
    if melt is not None and (burnt is None or melt <= burnt):
        first, over = "wire", melt
    elif burnt is not None:
        first, over = "cable", burnt
    else:
        first, over = "none", 5 / min(_rates(fuse, amps)[1], _rates(line, amps)[1])
    grown = RISE * (MELTS_C - ROOM_C)
    return FuseFigures(
        wire_bears_a=preece_a(setup.wire_mm),
        cable_lasting_a=bears_a(line, LASTING_C),
        cable_bears_a=bears_a(line, SHORT_C),
        melt_s=melt,
        cable_s=burnt,
        melt_a2s=None if melt is None else amps * amps * melt,
        cable_a2s=None if burnt is None else amps * amps * burnt,
        wire_rest_c=rest_c(fuse, amps),
        cable_rest_c=rest_c(line, amps),
        first=first,
        over_s=over,
        melting_more=FUSION * RISE / (HEAT * (1 + grown) * math.log1p(grown)),
    )
