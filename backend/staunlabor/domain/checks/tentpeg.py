"""The peg and the shallow line, checked: the line's pull at 60 degrees, by the parts of a force (derived); three of the four pulls
at 45 degrees measured on upright pegs, which the model was not fitted to; what a steeper line costs, by the tent trade's
pocket guide; and the peg square to its line, by the model's own assumption about the ground (derived).

The model takes from the measurements what it needs to draw a peg out along itself and to lever it out sideways; the pulls at
45 degrees are what it answers. They are held to 25 per cent, the largest standard error the source gives for its means.
The guide's figure for a peg leaning by 30 degrees is no case: the model does not meet it, and the page draws both.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tent_guy as engine

_JORDAN = "https://backpackinglight.com/how-do-tent-stakes-interact-with-soils-to-create-holding-power/"
_JORDAN_CITE = "R. Jordan, “How Do Tent Stakes Interact With Soils to Create Holding Power?”, Backpacking Light"

_PARTS = Source(
    cite="OpenStax, “College Physics 2e”, §3.3 “Vector Addition and Subtraction: Analytical Methods”, equations 3.6 and 3.7",
    url="https://openstax.org/books/college-physics-2e/pages/3-3-vector-addition-and-subtraction-analytical-methods",
    quote="To find Ax and Ay, its x- and y-components, we use the following relationships for a right triangle. Ax = A cos θ "
    "and Ay = A sin θ.",
)
_GUY = Source(
    cite="Wikipedia, “Guy-wire”",
    url="https://en.wikipedia.org/wiki/Guy-wire",
    quote="As the tower leans a bit due to the wind force, the increased guy tension is resolved into a compression force in "
    "the tower or mast and a lateral force that resists the wind load.",
)
_CASE_STUDY = Source(
    cite=f"{_JORDAN_CITE}, §Case study",
    url=_JORDAN,
    quote="All stakes were placed vertically. A load tester was used to measure the pulling and levering forces to failure. Each "
    "test was repeated 6 times in different locations. The results represent the average of each test. Standard error "
    "percentages were 15 to 25%.",
)
_TABLE = Source(
    cite=f"{_JORDAN_CITE}, table 1 (pulling failure, lever failure, 45-degree failure)",
    url=_JORDAN,
    quote="9-inch stake, loamy soil: 12.2 pounds, 54.7 pounds, 16.3 pounds; 6-inch stake, loamy soil: 5.5 pounds, 18.7 pounds, "
    "8.5 pounds; 9-inch stake, sandy soil: 8.4 pounds, 24.2 pounds, 13.0 pounds",
)
_DEPTH = Source(
    cite=f"{_JORDAN_CITE}, figure 5",
    url=_JORDAN,
    quote="To accommodate tension forces that are not parallel to the ground surface, a user may place the stake at an angle (1b) "
    "so the tension force is perpendicular to the length of the stake. This results in a loss of anchoring depth (z1), which "
    "increases with the angle of the stake.",
)
_MEYERHOF = Source(
    cite="K. Johnson, “Load-Deformation Behaviour of Foundations Under Vertical and Oblique Loads”, PhD thesis, James Cook "
    "University 2005, §6.2, equation 6.1",
    url="https://researchonline.jcu.edu.au/1313/2/02whole.pdf",
    quote="Meyerhof’s equation is: (Qc/Quc)^n + (Qh/Quh)^n = 1 where n is an unknown power. However, the value of n is not "
    "confidently known at present. With little data available the designers have suggested this value is 2 (Meyerhof et al., 1983).",
)
_GUIDE = Source(
    cite="Industrial Fabrics Association International, “Pullout Capacity of Tent Stakes. Pocket Guide” (2006), correction factor "
    "for load angle",
    url="https://hse.kaust.edu.sa/wp-content/uploads/2024/08/staking-pocket-guide.pdf",
    quote="Angle of Pull (from horizontal): 45 degrees (1H:1V) 1.00; 53 degrees (2H:3V) 0.85",
)

#: The pound-force, written out again by hand.
_LBF = 0.45359237 * 9.80665
#: What the source allows its own means.
_ERROR = 0.25
#: Two along, three up: the guide's steeper line. It writes 53 degrees; the slope it gives is this one.
_STEEP = math.degrees(math.atan(3 / 2))


def _figures(**values: float | str) -> engine.TentpegFigures:
    return engine.figures(engine.Pitch(**values))  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"wind_n": 40.0, "line_deg": 45.0, "lean_deg": 0.0, "peg": "loam_long"}
    return out | values


CASES: tuple[Case, ...] = (
    Case(
        key="pull",
        unit="N",
        # The level part of the pull is the wind's 30 N: 30/cos 60° = 60 N.
        expected=lambda: 30.0 / 0.5,
        measured=lambda: _figures(wind_n=30.0, line_deg=60.0).pull_n,
        tolerance=1e-9,
        sources=(_PARTS, _GUY),
        derived=True,
        setting=_setting(wind_n=30.0, line_deg=60.0),
    ),
    Case(
        key="loam_long",
        unit="N",
        # 16.3 lbf = 72.5 N; the model has 74.9.
        expected=lambda: 16.3 * _LBF,
        measured=lambda: _figures().hold_n,
        tolerance=_ERROR,
        sources=(_CASE_STUDY, _TABLE, _MEYERHOF),
        setting=_setting(),
    ),
    Case(
        key="loam_short",
        unit="N",
        # 8.5 lbf = 37.8 N; the model has 33.2.
        expected=lambda: 8.5 * _LBF,
        measured=lambda: _figures(peg="loam_short").hold_n,
        tolerance=_ERROR,
        sources=(_CASE_STUDY, _TABLE, _MEYERHOF),
        setting=_setting(peg="loam_short", wind_n=20.0),
    ),
    Case(
        key="sand_long",
        unit="N",
        # 13.0 lbf = 57.8 N; the model has 49.9.
        expected=lambda: 13.0 * _LBF,
        measured=lambda: _figures(peg="sand_long").hold_n,
        tolerance=_ERROR,
        sources=(_CASE_STUDY, _TABLE, _MEYERHOF),
        setting=_setting(peg="sand_long", wind_n=30.0),
    ),
    Case(
        key="steeper",
        unit="",
        # The guide's 0.85; the model has 0.861 at the slope the guide gives, 0.893 at the 53 degrees it writes.
        expected=lambda: 0.85,
        measured=lambda: _figures(line_deg=_STEEP).hold_n / _figures().hold_n,
        # Its factors are rounded to a hundredth, and its two ways of giving the slope differ by 4 per cent here.
        tolerance=0.05,
        sources=(_GUIDE,),
        setting=_setting(line_deg=_STEEP, wind_n=30.0),
    ),
    Case(
        key="square",
        unit="N",
        # Square to the line the peg is only levered: 54.7 lbf, less by cos 45° for the lost depth: 172.1 N.
        expected=lambda: 54.7 * _LBF * math.sqrt(0.5),
        measured=lambda: _figures(lean_deg=45.0).hold_n,
        tolerance=1e-9,
        sources=(_TABLE, _DEPTH),
        derived=True,
        setting=_setting(lean_deg=45.0),
    ),
)
