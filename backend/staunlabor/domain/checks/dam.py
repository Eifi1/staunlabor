"""The wall that feels only the depth, checked: OpenStax's lake 80 m deep, whose push does not know how long
it is; the slope the US Army's manual says such walls usually have; Grande Dixence's foot, from its height,
crest and depth; and three derived ones: the water under a wall no drain helps, the foot that keeps the sum of
the forces in the middle third, and the depth at which a slim wall tips.

Read on 2026-12-24. The task named Wikipedia's "Gravity dam", "Arch dam", "Grande Dixence Dam" and
"Hydrostatics"; the last has no formula for a wall, so OpenStax stands in for it. None of them says how thick a
dam must be: that is from the manual EM 1110-2-2200 and Table 4-1 of UFC 3-220-20. Grande Dixence was not
reckoned by this rule of thumb: that it fits rests on the assumption that drains take half the pressure away.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dam_pressure as engine

_CITE_EM = "US Army Corps of Engineers, EM 1110-2-2200, Gravity Dam Design (30 June 1995)"
_URL_EM = "https://damtoolbox.org/images/a/af/EM_1110-2-2200.pdf"

_OPENSTAX = Source(
    cite="OpenStax, College Physics 2e, section 11.4, example 11.3",
    url="https://openstax.org/books/college-physics-2e/pages/11-4-variation-of-pressure-with-depth-in-a-fluid",
    quote="The dam is 500 m wide, and the water is 80.0 m deep at the dam. … F = (3.92 × 10⁵ N/m²)(4.00 × 10⁴ m²) = "
    "1.57 × 10¹⁰ N. … Note that the pressure found in part (a) is completely independent of the width and length of "
    "the lake—it depends only on its average depth at the dam.",
)
_SLOPE = Source(
    cite=f"{_CITE_EM}, 4-3 a (1)",
    url=_URL_EM,
    quote="The slope will usually be in the range of 0.7H to 1V, to 0.8H to 1V, depending on uplift and the seismic "
    "zone, to meet the stability requirements.",
)
_CONCRETE = Source(
    cite=f"{_CITE_EM}, 3-3 b and c (2)",
    url=_URL_EM,
    quote="The unit weight of concrete generally should be assumed to be 150 pounds per cubic foot until an exact unit "
    "weight is determined from the concrete materials investigation. … The unit weight [of water] should be taken at "
    "62.5 pounds per cubic foot, even though the weight varies slightly with temperature.",
)
_DRAINS = Source(
    cite=f"{_CITE_EM}, 3-3 d (1) (c)",
    url=_URL_EM,
    quote="Uplift pressures at the base or below the foundation can be reduced by installing foundation drains. … This "
    "effectiveness will be assumed to vary from 25 to 50 percent",
)
_UNDRAINED = Source(
    cite=f"{_CITE_EM}, 3-3 d (1) (a) and (b)",
    url=_URL_EM,
    quote="The uplift pressure will be considered as acting over 100 percent of the base. … Where there have not been "
    "any provisions provided for uplift reduction, the hydraulic gradient will be assumed to vary, as a straight line, "
    "from headwater at the heel to zero or tailwater at the toe.",
)
_THIRD = Source(
    cite=f"{_CITE_EM}, 4-5 b",
    url=_URL_EM,
    quote="When the resultant of all forces acting above any horizontal plane through a dam intersects that plane "
    "outside the middle third, a noncompression zone will result. … For usual loading conditions, it is generally "
    "required that the resultant along the plane of study remain within the middle third to maintain compressive "
    "stresses in the concrete.",
)
_TOE = Source(
    cite=f"{_CITE_EM}, 4-5 a",
    url=_URL_EM,
    quote="The overturning stability is calculated by applying all the vertical forces (ΣV) and lateral forces for each "
    "loading condition to the dam and, then, summing moments (ΣM) caused by the consequent forces about the downstream "
    "toe.",
)
_ROCK = Source(
    cite="UFC 3-220-20, Foundations and Earth Structures (16 January 2025), Table 4-1",
    url="https://www.wbdg.org/FFC/DOD/UFC/ufc_3_220_20_2025.pdf",
    quote="Mass concrete or masonry on the following foundation materials: Clean sound rock … 35 [deg] … 0.7 [tan δ]",
)
_DIXENCE = Source(
    cite="Grande Dixence SA, “Grande Dixence”",
    url="https://www.grande-dixence.ch/en/the-complex/dams/grande-dixence-78",
    quote="At 285 metres, the height of the wall is unrivalled. … At its base, the dam is 200 metres wide. At its peak, "
    "it narrows down to 15 metres.",
)
_DEPTH = Source(
    cite="Wikipedia, “Grande Dixence Dam”",
    url="https://en.wikipedia.org/wiki/Grande_Dixence_Dam",
    quote="At peak capacity, it contains approximately 400,000,000 m3 (1.4×1010 ft3) of water, with depths reaching up "
    "to 284 m (932 ft).",
)

_BOUZEY = Source(
    cite="S. Sajedi, “130th Anniversary of the Bouzey Dam Failure – The Importance of Internal Uplift Pressure in "
    "Stability Design of Gravity Dams”, Association of State Dam Safety Officials (2025), abstract",
    url="https://damsafety.org/node/17245",
    quote="Bouzey Dam was a 74-foot-high (22.7 meters), 1720-foot-long (525 meters), stone masonry gravity dam located "
    "near Epinal, France. The construction of the dam started in 1876 and completed in 1880. On March 14, 1884, when "
    "the water depth reached 63.6 feet (19.4 meters), a large section of the dam slid up to one foot (0.35 meters) "
    "downstream. … On Saturday, April 27, 1895, at 5:45 AM, a 591-foot-long (180 meters) by 33-foot-high (10 meters) "
    "section of the dam collapsed. This was due to the development of horizontal cracks and full internal uplift "
    "pressure within the body of the dam, which led to sudden overturning failure. The resulting flood killed 85 "
    "people and caused extensive downstream damage.",
)

_EXAMPLE = engine.Dam(height_m=80.0, depth_m=80.0, base_m=60.0)
#: Walls that run out to nothing at the crest, as the rules reckon them.
_MANUAL = engine.Dam(crest_m=0.0, base_m=76.0)
_DRY = engine.Dam(crest_m=0.0, base_m=65.0, uplift=0.0)
_SLIM = engine.Dam(crest_m=0.0, base_m=40.0, uplift=0.0, friction=1.0)
_UNDER = engine.Dam(uplift=1.0)
_VALAIS = engine.Dam(height_m=285.0, depth_m=284.0, base_m=200.0, crest_m=15.0, lake_m=5300.0)


def _setting(d: engine.Dam) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole wall and its lake."""
    return {
        "height_m": d.height_m,
        "depth_m": d.depth_m,
        "base_m": d.base_m,
        "crest_m": d.crest_m,
        "uplift": d.uplift,
        "friction": d.friction,
        "lake_m": d.lake_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="push",
        unit="MN",
        expected=lambda: 1.57e10 / 500 / 1e6,
        measured=lambda: engine.figures(_EXAMPLE).push_n / 1e6,
        # Three figures in the source, with g = 9.80 m/s².
        tolerance=2e-3,
        sources=(_OPENSTAX,),
        setting=_setting(_EXAMPLE),
    ),
    Case(
        key="slope",
        unit="m",
        expected=lambda: 75.0,
        measured=lambda: engine.figures(_MANUAL).needed_m,
        # The middle of the manual's range, 70 to 80 m for a wall of 100 m, and half its width.
        tolerance=0.067,
        sources=(_SLOPE, _CONCRETE, _DRAINS, _ROCK),
        setting=_setting(_MANUAL),
    ),
    Case(
        key="dixence",
        unit="m",
        expected=lambda: 200.0,
        measured=lambda: engine.figures(_VALAIS).needed_m,
        # A wall as built against a rule that leaves much out.
        tolerance=0.03,
        sources=(_DIXENCE, _DEPTH, _DRAINS),
        setting=_setting(_VALAIS),
    ),
    Case(
        key="under",
        unit="MN",
        expected=lambda: 1000 * 9.80665 * 100 * 75 / 2 / 1e6,
        measured=lambda: engine.figures(_UNDER).uplift_n / 1e6,
        tolerance=1e-6,
        sources=(_UNDRAINED, _BOUZEY),
        derived=True,
        setting=_setting(_UNDER),
    ),
    Case(
        key="third",
        unit="m",
        expected=lambda: 100 / math.sqrt(150 / 62.5),
        measured=lambda: engine.figures(_DRY).needed_m,
        tolerance=1e-6,
        sources=(_THIRD, _CONCRETE),
        derived=True,
        setting=_setting(_DRY),
    ),
    Case(
        key="tips",
        unit="m",
        expected=lambda: math.cbrt(2 * 150 / 62.5 * 100 * 40**2),
        measured=lambda: engine.figures(_SLIM).gives_way_m or 0.0,
        tolerance=1e-6,
        sources=(_TOE, _CONCRETE),
        derived=True,
        setting=_setting(_SLIM),
    ),
)
