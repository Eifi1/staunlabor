"""The lightning in the ground, checked: the ground's potential 20 m from an average stroke, by English Wikipedia's formula
for a point outside an electrode; both feet on a circle round the strike, where the VDE has the smallest step voltage and
the model none; and, derived, the voltage of a stride, of a cow, of a stride on rocky ground 100 m away, and of one at
45 degrees, for which the field is added up along the ground from foot to foot.

No source with a worked number for a person at a distance was found that could be opened, so these four are the page's own
reckoning from the sources' formula and values. A cow's 1.5 m between front and hind hooves is assumed.

There is no time loop: the page draws the browser port (``simulate/stepvoltage.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand from the sources' rules, never the engine's.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import step_voltage as engine

_POTENTIAL = Source(
    cite="Wikipedia, “Earth potential rise”",
    url="https://en.wikipedia.org/wiki/Earth_potential_rise",
    quote="The simplest case of the potential at a distance is the analysis of a driven rod electrode in homogeneous earth. "
    "The voltage profile is given by the following equation. V_r = ρI/(2πr_x)",
)
_STEP = Source(
    cite="Wikipedia, “Earth potential rise”",
    url="https://en.wikipedia.org/wiki/Earth_potential_rise",
    quote="“Step voltage” is the voltage between the feet of a person standing near an energized grounded object. It is equal "
    "to the difference in voltage, given by the voltage distribution curve, between two points at different distances from "
    "the “electrode”.",
)
_STROKE = Source(
    cite="Wikipedia, “Lightning”",
    url="https://en.wikipedia.org/wiki/Lightning",
    quote="An average bolt of negative lightning creates an electric current of 30,000 amperes (30 kA)",
)
_GROUND = Source(
    cite="German Wikipedia, “Erdungswiderstand”, table of the ground’s resistivity in Ωm",
    url="https://de.wikipedia.org/wiki/Erdungswiderstand",
    quote="Bodenbeschaffenheit | Wertebereich | Mittelwert … Schwemmsand, Humus, Lehmsandboden | 20–260 | 100 … steiniger und "
    "felsiger Boden | 100–8000 | 2000",
)
_SPHERE = Source(
    cite="German Wikipedia, “Erdungswiderstand”, §Stromverteilung und Potentialverlauf",
    url="https://de.wikipedia.org/wiki/Erdungswiderstand",
    quote="Bei einem Halbkugelerder breitet sich der Strom vom Kugelmittelpunkt ausgehend radialsymmetrisch im Erdreich aus. "
    "Dies ist jedoch nur dann möglich, wenn das Erdreich homogen ist.",
)
_VDE = "https://www.vde.com/de/blitzschutz/infos/reiten-fahren-saeumen-bei-gewitter"
_VDE_CITE = "VDE, “Reiten, Fahren, Säumen bei Gewitter”, §Schrittspannung: Wie wirkt sie, Schutzmaßnahmen"
_CIRCLE = Source(
    cite=_VDE_CITE,
    url=_VDE,
    quote="Ein Schritt auf der Kreislinie rund um den Eintrittspunkt erzeugt eine minimale Schrittspannung.",
)
_RANGE = Source(
    cite=_VDE_CITE,
    url=_VDE,
    quote="Dies ist im Umkreis von einigen 10 m rund um den Eintrittspunkt gefährlich. Bei hohem spezifischem Bodenwiderstand, "
    "z.B. in gebirgigem Gelände mit felsigem Untergrund, ist dieser Bereich deutlich größer (bis zu 100 m Entfernung vom "
    "Eintrittspunkt).",
)
_FEET = Source(
    cite="US National Weather Service, “Understanding Lightning: Ground Current”",
    url="https://www.weather.gov/safety/lightning-science-ground-currents",
    quote="the greatest distance between contact points (usually between the head and feet) is greater than the distance of the "
    "contact points (2 feet) if the person was standing up",
)
_FARM = Source(
    cite="US National Weather Service, “Understanding Lightning: Ground Current”",
    url="https://www.weather.gov/safety/lightning-science-ground-currents",
    quote="Farm animals have a long span between their front and back legs making them more vulnerable to ground current from a "
    "nearby lightning strike.",
)
_HERD = Source(
    cite="N. Kitagawa, M. Ohashi, T. Ishikawa, “Investigation of the lightning accident which involved 30 cows”, Journal of "
    "Atmospheric Electricity 22, 53 (2002), abstract",
    url="https://doi.org/10.1541/jae.22.53",
    quote="This paper investigates the lightning accident in 1999 which killed 19 cows out of 30. … It is presumed that the "
    "lightning current, once reached the tree, flowed into the nearest cows and spread into other touching cows, finally "
    "flowing into the ground through the cows situated outer side of the group. As opposed to the step voltage effect, this "
    "account of the current flow is particularly supported by the unique habit of cows that they gather closely",
)

_PAGE = engine.Stance()
_COW = replace(_PAGE, span_m=engine.COW_M)
_ROCK = replace(_PAGE, resistivity_ohm_m=2000.0, distance_m=100.0)
_CIRCLING = replace(_PAGE, angle_deg=90.0)
_SLANTING = replace(_PAGE, angle_deg=45.0)


def _by_hand(rho: float, near: float, far: float) -> float:
    """``ρI/2π·(1/near − 1/far)`` for the average stroke."""
    return rho * 30_000 / (2 * math.pi) * (1 / near - 1 / far)


def _along_the_ground() -> float:
    """The field's part along the line from foot to foot, added up over it by Simpson's rule: at every point the current has
    spread over the half-sphere ``2πr²``, and Ohm's law makes the density times ``ρ`` the field."""
    parts, c = 200, math.sqrt(0.5)

    def along(s: float) -> float:
        x, y = 20 + s * c, s * c
        r = math.hypot(x, y)
        return 100 * 30_000 / (2 * math.pi * r * r) * (x * c + y * c) / r

    h = 0.6 / parts
    inner = sum((4 if i % 2 else 2) * along(-0.3 + i * h) for i in range(1, parts))
    return h / 3 * (along(-0.3) + inner + along(0.3))


CASES: tuple[Case, ...] = (
    Case(
        key="potential",
        unit="V",
        # 100·30 000/(2π·20) = 23 873 V.
        expected=lambda: 100 * 30_000 / (2 * math.pi * 20),
        measured=lambda: engine.potential_v(_PAGE, _PAGE.distance_m),
        tolerance=1e-9,
        sources=(_POTENTIAL, _STROKE, _GROUND),
        setting=asdict(_PAGE),
    ),
    Case(
        key="circle",
        unit="V",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_CIRCLING).step_v,
        tolerance=1e-6,
        sources=(_CIRCLE,),
        setting=asdict(_CIRCLING),
    ),
    Case(
        key="stride",
        unit="V",
        # The feet at 19.7 and 20.3 m: 716.4 V.
        expected=lambda: _by_hand(100, 19.7, 20.3),
        measured=lambda: engine.figures(_PAGE).step_v,
        tolerance=1e-9,
        sources=(_POTENTIAL, _STEP, _FEET),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="cow",
        unit="V",
        # The hooves at 19.25 and 20.75 m: 1793 V.
        expected=lambda: _by_hand(100, 19.25, 20.75),
        measured=lambda: engine.figures(_COW).step_v,
        tolerance=1e-9,
        sources=(_POTENTIAL, _FARM, _HERD),
        derived=True,
        setting=asdict(_COW),
    ),
    Case(
        key="rock",
        unit="V",
        # The feet at 99.7 and 100.3 m on 2000 Ωm: 573 V.
        expected=lambda: _by_hand(2000, 99.7, 100.3),
        measured=lambda: engine.figures(_ROCK).step_v,
        tolerance=1e-9,
        sources=(_POTENTIAL, _GROUND, _RANGE),
        derived=True,
        setting=asdict(_ROCK),
    ),
    Case(
        key="slant",
        unit="V",
        # 506.4 V.
        expected=_along_the_ground,
        measured=lambda: engine.figures(_SLANTING).step_v,
        tolerance=1e-6,
        sources=(_SPHERE, _STEP),
        derived=True,
        setting=asdict(_SLANTING),
    ),
)
