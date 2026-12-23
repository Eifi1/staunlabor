"""Three gears in one hub (the page ``planetary``): a sun wheel, planets on a
carrier and a ring with its teeth inside, always in mesh; which of the three is
held still, which is driven and which is taken as the output decides whether
the same gear is slow, fast or runs backwards.

**The speeds** (:func:`speeds`). At the sun a planet rolls on ``N_s`` teeth, at
the ring on ``N_r``, without slipping: "N_s ω_s + N_r ω_r = (N_s + N_r) ω_c"
(Wikipedia, "Epicyclic gearing"; tec-science calls it the Willis equation). One of the three speeds naught and one given, the third follows: with the sun
held the ring turns ``1 + N_s/N_r`` times as fast as the carrier, with the ring
held the sun ``1 + N_r/N_s`` times, with the carrier held sun and ring turn
against each other, ``−N_r/N_s``. A planet turns about its own axle, seen from
the carrier, ``N_s(ω_c − ω_s)/N_p`` (the same article's first equation).

**A bicycle's three gears** (:data:`GEARS`). The sun sits fast on the axle. Low:
"the sprocket driving the gear ring, while the planet cage drives the hub";
high: the sprocket on the cage, the ring on the hub; middle: the sprocket
drives the ring and "the gear ring drives the hub", past the gearing (Sheldon
Brown, "Internal-Gear Hubs"). So the output may be the driver itself.

**The teeth.** Sun and ring share the carrier's circle, so with teeth of one
size and a planet between them ``N_r = N_s + 2N_p`` (the same article). The
page's 20, 20 and 60 are chosen: they are one way to the 3:4 Sheldon Brown
gives for the basic three-speed hubs; the counts in a real AW hub no source
read gives. Real hubs shift the tooth's form and depart from the rule: the
Sturmey-Archer SW has 20 and 52 with planets of 15, where 16 "would normally"
belong (sheldonbrown.com on the SW). The speeds do not ask for ``N_p``.

**Evenly spaced planets** (:func:`places`). A planet fits in where sun and ring
both offer it a gap: every ``1/(N_s + N_r)`` of a turn, when sun and ring stand
still. So ``n`` planets stand evenly only if ``(N_s + N_r)/n`` is whole; else
each goes to the nearest such place. Two neighbours clear each other while
their centres, a chord ``(N_s + N_p)·sin(gap/2)`` apart in modules, are more
than a planet's tip circle, ``N_p + 2``, apart (a standard tooth stands one
module over its pitch circle). Derived; the page says so.

**The torques** (:func:`figures`). No friction and an even pace: what goes in
comes out, so the output's torque is the driver's divided by the speed ratio,
and the held part must be held with the difference (Wikipedia's torques:
"τ_r = τ_s N_r/N_s", "τ_c = −τ_s (N_r + N_s)/N_s").

**The drawing's angles** (:func:`angles`). The parts turn from a start where
every tooth stands in a gap; the planets' and the ring's angles follow from the
sun's by counting teeth along the contacts.

What it leaves out: friction and every loss, play between the teeth, the
tooth's true form (the drawing's are plain wedges), the pawls and the clutch
that choose the parts in a real hub, the freewheel, stepped planets and hubs of
more than one stage.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The three parts that share the axis.
PARTS = ("sun", "carrier", "ring")
#: The page's limits for the teeth of sun and planet, and the number of planets.
SUN_TEETH = (12, 40)
PLANET_TEETH = (12, 30)
MOST_PLANETS = 8
LEAST_PLANETS = 2
#: A tooth's tip stands one module over its pitch circle, on each side.
TIP_MODULES = 2
#: A three-speed hub's gears: held, driver, output.
GEARS = {
    "low": ("sun", "ring", "carrier"),
    "middle": ("sun", "ring", "ring"),
    "high": ("sun", "carrier", "ring"),
}


@dataclass(frozen=True)
class Gear:
    #: Teeth of the sun and of each planet, and how many planets.
    sun: int = 20
    planet: int = 20
    planets: int = 4
    #: The part held still, the part driven, the part that drives on.
    held: str = "sun"
    driver: str = "ring"
    output: str = "carrier"

    def __post_init__(self) -> None:
        _whole("the sun", self.sun, SUN_TEETH)
        _whole("a planet", self.planet, PLANET_TEETH)
        _whole("the carrier", self.planets, (LEAST_PLANETS, MOST_PLANETS))
        if self.held not in PARTS or self.driver not in PARTS or self.output not in PARTS:
            raise ValueError("a part is the sun, the carrier or the ring")
        if self.held in (self.driver, self.output):
            raise ValueError("the part held still neither drives nor is driven")


def _whole(what: str, n: int, bounds: tuple[int, int]) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not bounds[0] <= n <= bounds[1]:
        raise ValueError(f"{what} has {bounds[0]} to {bounds[1]}")


def ring_teeth(g: Gear) -> int:
    """``N_r = N_s + 2·N_p``: a planet between sun and ring, on both sides."""
    return g.sun + 2 * g.planet


def weights(g: Gear) -> dict[str, int]:
    """The relation as ``Σ w·ω = 0``: ``N_s``, ``−(N_s + N_r)``, ``N_r``."""
    ring = ring_teeth(g)
    return {"sun": g.sun, "carrier": -(g.sun + ring), "ring": ring}


def speeds(g: Gear) -> dict[str, float]:
    """Each part's turns for one turn of the driver."""
    w = weights(g)
    third = next(p for p in PARTS if p not in (g.held, g.driver))
    return {p: 0.0 if p == g.held else 1.0 if p == g.driver else -w[g.driver] / w[third] for p in PARTS}


def spin(g: Gear) -> float:
    """``N_s·(ω_c − ω_s)/N_p``: a planet's turns about its own axle, seen from
    the carrier, for one turn of the driver."""
    v = speeds(g)
    return g.sun * (v["carrier"] - v["sun"]) / g.planet


def even(g: Gear) -> bool:
    """Whether the planets stand evenly: ``(N_s + N_r)/n`` whole."""
    return (g.sun + ring_teeth(g)) % g.planets == 0


def places(g: Gear) -> list[int]:
    """Where the planets stand, in steps of ``1/(N_s + N_r)`` of a turn, each at
    the step nearest its even place (a half rounded up)."""
    total = g.sun + ring_teeth(g)
    return [(2 * k * total + g.planets) // (2 * g.planets) for k in range(g.planets)]


def clear(g: Gear) -> bool:
    """Whether every planet clears its neighbour."""
    total = g.sun + ring_teeth(g)
    at = places(g)
    gap = min(b - a for a, b in zip(at, [*at[1:], total], strict=True))
    return (g.sun + g.planet) * math.sin(math.pi * gap / total) > g.planet + TIP_MODULES


def most_planets(sun: int, planet: int) -> int:
    """The most planets up to which every number finds room."""
    n = LEAST_PLANETS
    while n < MOST_PLANETS and clear(Gear(sun=sun, planet=planet, planets=n + 1)):
        n += 1
    return n


def angles(g: Gear, turns: float) -> dict[str, float | list[float]]:
    """The parts' angles in radians after ``turns`` of the driver, and each
    planet's own, so that a tooth stands in a gap at every contact. Sun and
    carrier start at naught, a tooth of each wheel at its own angle."""
    if not math.isfinite(turns):
        raise ValueError("the driver's turns are a number")
    v = speeds(g)
    ring = ring_teeth(g)
    full = 2 * math.pi
    sun, carrier = full * v["sun"] * turns, full * v["carrier"] * turns
    # An odd planet has a gap opposite each tooth: the ring starts half a tooth on.
    start = math.pi * (g.planet % 2) / ring
    wheels = []
    for place in places(g):
        at = full * place / (g.sun + ring)
        rolled = g.sun * (carrier + at - sun) / g.planet
        wheels.append(carrier + at + math.pi - math.pi / g.planet + rolled)
    return {"sun": sun, "carrier": carrier, "ring": start + full * v["ring"] * turns, "planets": wheels}


@dataclass(frozen=True)
class PlanetaryFigures:
    #: The ring's teeth.
    ring: int
    #: Turns of sun, carrier, ring for one of the driver, and a planet's about its axle.
    sun_turns: float
    carrier_turns: float
    ring_turns: float
    spin: float
    #: The output's turns for one of the driver.
    ratio: float
    #: The output's torque and the torque that holds the held part, for one of the driver.
    torque: float
    hold: float
    #: Whether the planets stand evenly, whether they clear each other, the most that do.
    even: bool
    clear: bool
    most_planets: int


def figures(g: Gear) -> PlanetaryFigures:
    """The page's numbers for ``g``."""
    v = speeds(g)
    ratio = v[g.output]
    return PlanetaryFigures(
        ring=ring_teeth(g),
        sun_turns=v["sun"],
        carrier_turns=v["carrier"],
        ring_turns=v["ring"],
        spin=spin(g),
        ratio=ratio,
        torque=1 / ratio,
        hold=1 / ratio - 1,
        even=even(g),
        clear=clear(g),
        most_planets=most_planets(g.sun, g.planet),
    )
