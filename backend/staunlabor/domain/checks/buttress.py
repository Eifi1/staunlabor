"""The flying buttress, checked: a church in Goa whose buttress Ochsendorf reckons in his MIT lectures, three times (the solid
buttress, the cracked one, and how high the crack reaches); the force's slope under the pinnacle, the straight crack against the
stress law stepped down the stone, and the page's limit against the moments of the stone that still turns, each derived.

What is measured is what :func:`figures` is made of: the same functions the page's pier goes through, for Goa with Goa's numbers,
which the page's sliders cannot set.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flying_buttress as engine

_OCW = "https://ocw.mit.edu/courses/4-448-analysis-of-historic-structures-fall-2004/"
_LECTURE_4 = _OCW + "aa1e9e8eb38dc698f33c66d1dbe205c2_lec4_masonry3.pdf"
_LECTURE_3 = _OCW + "6447591f54b88d0e92df0476fb040b73_lec3_masonry2.pdf"
_CITE_4 = "John Ochsendorf, MIT OpenCourseWare 4.448, Analysis of Historic Structures, lecture 4"

_SOLID = Source(
    cite=_CITE_4 + ", 'Solid Buttress at Goa'",
    url=_LECTURE_4,
    quote="Weight of the buttress is 905 kN (per metre width). Vertical reaction of the arch, V =64 kN. Overturning of solid "
    "buttress, Hs = 112 kN",
)
_FRACTURED = Source(
    cite=_CITE_4 + ", 'Fractured Buttress at Goa'",
    url=_LECTURE_4,
    quote="The maximum horizontal thrust for the vertical buttress is approximately Hu=69 kN, corresponding to a fracture height "
    "of e =8.7 m. (nearly a 40% reduction)",
)
_STRESS = Source(
    cite="John Ochsendorf, MIT OpenCourseWare 4.448, Analysis of Historic Structures, lecture 3, 'Assumed Buttress Stress "
    "Distribution at Collapse'",
    url=_LECTURE_3,
    quote="C-C: Section properties change as fracture occurs and locus moves to 1/3 of the new section.",
)
_MALLORCA = Source(
    cite="Paula Fuentes, Mechanics of flying buttresses: the case of the cathedral of Mallorca, Journal of Mechanics of Materials "
    "and Structures 13 (2018), 617, section 2.1",
    url="https://doi.org/10.2140/jomms.2018.13.617",
    quote="For the present analysis of the flying buttresses, a specific weight of 18 kN/m3 has been assumed. The lower flyer has "
    "been calculated to have a weight of 408 kN.",
)
_PINNACLE = Source(
    cite="Wikipedia, 'Pinnacle'",
    url="https://en.wikipedia.org/wiki/Pinnacle",
    quote="This was done by adding compressive stress (a result of the pinnacle weight) to the thrust vector and thus shifting it "
    "downwards rather than sideways.",
)

#: Goa: 2.7 m deep, 13.4 m high, the arch 12.5 m up, stone of 25 kN/m³, a strip 1 m wide.
_GOA = engine.Block(depth_m=2.7, height_m=12.5, top_m=0.9, stone_kn_m2=25.0, edge_kn=64.0)
_PAGE = engine.Setup()
_SETTING = {
    "thrust_kn": 340.0,
    "foot_m": 15.0,
    "depth_m": 5.0,
    "pinnacle_kn": 100.0,
    "way": "arm",
}


def _goa_crack() -> float:
    height = engine.crack_height(_GOA, 69.0)
    return math.nan if height is None else height


def _bearing_by_steps() -> float:
    """The depth bearing at the pier's foot: the moments about the outer edge followed down the stone in small steps, the stone behind
    the crack left out as soon as the resultant comes within a third of the edge."""
    push, depth, stone = 340.0, 5.0, 27.0
    edge = 204.0 + push * 5 / 9
    step = 1e-4
    weight = stone * depth * 2 + 100 + edge
    moment = (stone * depth * 2 + 100) * depth / 2 + edge * depth
    bears = depth
    for _ in range(round(15 / step)):
        # The slab's own weight at the depth that bears halfway down it.
        halfway = 3 * (moment + (stone * bears**2 / 2 - push) * step / 2) / (weight + stone * bears * step / 2)
        middle = min(bears, halfway)
        weight += stone * middle * step
        moment += (stone * middle**2 / 2 - push) * step
        bears = min(bears, 3 * moment / weight)
    return bears


def _limit_by_moments() -> float:
    """The pier's limit: all its stone but the wedge behind the crack, turning about the outer edge of the foot, against the push."""
    limit = engine.figures(_PAGE).bears_kn
    crack = engine.figures(engine.Setup(thrust_kn=limit)).crack_m
    assert crack is not None
    block = 18 * 1.5 * 5 * 17 * 5 / 2 + 100 * 5 / 2
    wedge = 18 * 1.5 * 5 * crack / 2 * (2 * 5 / 3)
    # The arm brings 204 kN and five ninths of the push, at the inner edge.
    return (block - wedge + 204 * 5) / (15 - 5 * 5 / 9)


CASES: tuple[Case, ...] = (
    Case(
        key="solid",
        unit="kN",
        expected=lambda: 112.0,
        measured=lambda: engine.solid_topples_at(_GOA),
        # Printed to the whole kilonewton: half of one is 4.5 per mil.
        tolerance=4.5e-3,
        sources=(_SOLID,),
        setting={},
    ),
    Case(
        key="cracked",
        unit="kN",
        expected=lambda: 69.0,
        measured=lambda: engine.topples_at(_GOA),
        # Half a kilonewton of 69.
        tolerance=7.3e-3,
        sources=(_FRACTURED, _SOLID),
        setting={},
    ),
    Case(
        key="crack",
        unit="m",
        expected=lambda: 8.7,
        measured=_goa_crack,
        # "Approximately": at 69 kN the crack is 0.11 m higher here, 1.3 per cent.
        tolerance=1.5e-2,
        sources=(_FRACTURED, _STRESS),
        setting={},
    ),
    Case(
        key="turned",
        unit="°",
        # 340 kN across; down: the pinnacle, 2 m of pier, half the arm and five ninths of the push.
        expected=lambda: math.degrees(math.atan(340 / (100 + 18 * 1.5 * 5 * 2 + 408 / 2 + 340 * 5 / 9))),
        measured=lambda: engine.figures(_PAGE).top_deg,
        tolerance=1e-9,
        sources=(_PINNACLE, _MALLORCA),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="bearing",
        unit="m",
        expected=_bearing_by_steps,
        measured=lambda: engine.figures(_PAGE).bearing_m,
        # The slabs are a tenth of a millimetre thick.
        tolerance=1e-4,
        sources=(_STRESS, _MALLORCA),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="limit",
        unit="kN",
        expected=_limit_by_moments,
        measured=lambda: engine.figures(_PAGE).bears_kn,
        tolerance=1e-9,
        sources=(_FRACTURED, _MALLORCA),
        derived=True,
        setting=_SETTING,
    ),
)
