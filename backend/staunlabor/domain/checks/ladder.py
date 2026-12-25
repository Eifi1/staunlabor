"""The leaning ladder, checked: a textbook's ladder at a slippery wall (its friction and the wall's push), another at a
wall with friction, how much more friction climbers were measured to need on a flatter ladder, a lecture demonstration in
which someone climbs a ladder about to slip, and what the rule "one out for four up" leaves for the friction.

Read on 2026-12-25: the OpenStax page, the MIT wiki page (its results are pictures, looked at one by one), the field
study in Europe PMC's full text, the pages of Simon Fraser University and of the Health and Safety Executive. The two
papers of 2004 and 2005 with the measurements themselves were not read: the field study says what they found.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import leaning_ladder as engine

_TEXTBOOK = Source(
    cite="OpenStax, University Physics Volume 1, §12.2, example 12.5 “A Ladder Resting Against a Wall”",
    url="https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium",
    quote="A uniform ladder is L = 5.0 m long and weighs 400.0 N. … F = w/2 cot β = 400.0 N/2 cot 53° = 150.7 N … the "
    "coefficient of static friction is μs = f/N = 150.7/400.0 = 0.377.",
)
_ROUGH = Source(
    cite="A. E. Pawl, “The Ladder Problem”, Modeling Applied to Problem Solving, MIT RELATE wiki (2009), part B",
    url="https://wikis.mit.edu/confluence/display/RELATE/The+Ladder+Problem",
    quote="A 3.0 m long ladder is leaned against a vertical wall at a 70° angle above the horizontal. … If the "
    "coefficient of static friction between the floor and the ladder is only 0.15, what is the minimum coefficient of "
    "static friction needed between the wall and the ladder to prevent the ladder from slipping? … μs,w = "
    "(mg − Ff,y)/Fw,x = 1.19",
)
_MEASURED = Source(
    cite="W.-R. Chang, Y.-H. Huang, C.-C. Chang, C. Brunette, N. Fallentin, “Straight ladder inclined angle in a field "
    "environment”, Ergonomics (2016), on the measurements of Chang et al. of 2004 and 2005",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC5044762/",
    quote="The required friction coefficient at the ladder base increased by 73 to 77% on average when the ladder "
    "inclined angle was decreased from 75° to 65° (Chang, Chang, and Matz 2005; Chang et al. 2004).",
)
_CLIMBED = Source(
    cite="Simon Fraser University, Physics Demonstrations, 1K10.20 “Big Slipping Ladder”",
    url="https://www.sfu.ca/physics/demos/demos-experiments/big-slipping-ladder-burnaby.html",
    quote="A ladder leans against a wall on the verge of slipping. A person can climb the ladder almost up to the "
    "halfway point without falling over.",
)
_RULE = Source(
    cite="Health and Safety Executive (UK), “Types of ladder and using them safely”",
    url="https://www.hse.gov.uk/work-at-height/ladders/types-of-ladder.htm",
    quote="To help make sure the ladder angle is at the safest position to work from- you should use the 1-in-4 rule. "
    "This is where the ladder should be one space or unit of measurement out for every four spaces or units up (a 75° "
    "angle)",
)

#: The textbook's ladder of 400 N, without a climber.
_BOOK = engine.Setup(angle_deg=53.0, friction=0.38, climber_kg=0.0, ladder_kg=400 / engine.G0)
_WIKI = engine.Setup(angle_deg=70.0, friction=0.15, wall_friction=1.19, climber_kg=0.0)
_FLAT = engine.Setup()
_STEEP = engine.Setup(angle_deg=75.0)
_FOUR = engine.Setup(angle_deg=math.degrees(math.atan(4)))
#: At 60° the empty ladder needs just this: it is about to slip.
_VERGE = engine.Setup(angle_deg=60.0, friction=0.5 / math.tan(math.radians(60)))


def _setting(s: engine.Setup, place: float) -> dict[str, float]:
    """What the page's "Set it up" sets: the ladder and where its climber stands."""
    return {
        "angle_deg": s.angle_deg,
        "friction": s.friction,
        "wall_friction": s.wall_friction,
        "climber_kg": s.climber_kg,
        "ladder_kg": s.ladder_kg,
        "place": place,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="friction",
        unit="",
        # ½·cot 53° = 0.3768.
        expected=lambda: 0.377,
        measured=lambda: engine.needed(_BOOK, 0),
        # The book gives three figures.
        tolerance=0.0014,
        sources=(_TEXTBOOK,),
        setting=_setting(_BOOK, 0),
    ),
    Case(
        key="push",
        unit="N",
        expected=lambda: 150.7,
        measured=lambda: engine.push(_BOOK, 0),
        # The book gives one decimal.
        tolerance=0.0004,
        sources=(_TEXTBOOK,),
        setting=_setting(_BOOK, 0),
    ),
    Case(
        key="wall",
        unit="",
        # With the wall's 1.19 the feet must need the 0.15 the example gives them.
        expected=lambda: 0.15,
        measured=lambda: engine.needed(_WIKI, 0),
        # The wiki rounds on its way: worked out without rounding its wall needs 1.17, not 1.19.
        tolerance=0.005,
        sources=(_ROUGH,),
        setting=_setting(_WIKI, 0),
    ),
    Case(
        key="flatter",
        unit="%",
        # The middle of the measured 73 to 77 %; the model: tan 75°/tan 65° = 1.740.
        expected=lambda: 75.0,
        measured=lambda: 100 * (engine.needed(_FLAT, 0.5) / engine.needed(_STEEP, 0.5) - 1),
        # From the middle to either end of the measured range.
        tolerance=2 / 75,
        sources=(_MEASURED,),
        setting=_setting(_FLAT, 0.5),
    ),
    Case(
        key="halfway",
        unit="",
        # What the empty ladder needs is what it needs with anyone at its middle: x = ½.
        expected=lambda: 0.5,
        measured=lambda: engine.furthest(_VERGE) or 0.0,
        tolerance=1e-6,
        sources=(_CLIMBED,),
        derived=True,
        setting=_setting(_VERGE, 0.49),
    ),
    Case(
        key="four",
        unit="",
        # tan α = 4; the climber at the top: (75 + 7.5)/90/4 = 0.229.
        expected=lambda: (75 + 7.5) / 90 / 4,
        measured=lambda: engine.needed(_FOUR, 1),
        tolerance=1e-6,
        sources=(_RULE, _TEXTBOOK),
        derived=True,
        setting=_setting(_FOUR, 1),
    ),
)
