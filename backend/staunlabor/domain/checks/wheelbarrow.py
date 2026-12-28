"""The wheelbarrow, checked: what the hands lift and the ground bears against OpenStax's worked example, a second barrow against
schoolphysics, the push over a step against the formula *Understanding Physics* derives; the push at real handles and the least force
of all, each derived from the balance of forces and moments those sources state.

What is measured is the engine's :func:`figures`, the numbers the page shows. The books reckon with 9.80 and 9.8 m/s², the page with
9.80665: the first three allow for that and for the books' rounding.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wheelbarrow_lever as engine

_CP = "OpenStax, College Physics 2e"
_CP_URL = "https://openstax.org/books/college-physics-2e/pages/"

_BARROW = Source(
    cite=f"{_CP}, 9.5, example 9.3",
    url=_CP_URL + "9-5-simple-machines",
    quote="In the wheelbarrow of Figure 9.22, the load has a perpendicular lever arm of 7.50 cm, while the hands have a perpendicular "
    "lever arm of 1.02 m. (a) What upward force must you exert to support the wheelbarrow and its load if their combined mass is "
    "45.0 kg? (b) What force does the wheelbarrow exert on the ground?",
)
_PIVOT = Source(
    cite=f"{_CP}, 9.5",
    url=_CP_URL + "9-5-simple-machines",
    quote="In the case of the wheelbarrow, the output force or load is between the pivot (the wheel’s axle) and the input or applied "
    "force.",
)
_GROUND = Source(
    cite=f"{_CP}, 9.5, example 9.3, the solution",
    url=_CP_URL + "9-5-simple-machines",
    quote="N is the normal force acting on the wheel; by Newton’s third law, the force the wheel exerts on the ground is 409 N.",
)
_SCHOOL = Source(
    cite="Keith Gibbs, schoolphysics, 'The wheelbarrow'",
    url="https://www.schoolphysics.co.uk/age16-19/Mechanics/Statics/text/Wheel_barrow/index.html",
    quote="A wheelbarrow and its load has a mass of 25 kg and a common centre of gravity 0.5 m from the vertical line through the "
    "axle. If the handles are 1.25 m from the pivot calculate the force needed to keep the wheelbarrow horizontal.",
)
_STEP = Source(
    cite="Understanding Physics (3rd edition), solution to problem 7.2.1, University College Cork",
    url="https://www.ucc.ie/en/media/electronicjournals/understandingphysics/pdfs/solutions/chapter7solutions/7.2.1Solution.pdf",
    quote="What is the minimum horizontal force that should be applied to the axle of a wheel of radius R to raise it over a step of "
    "height h?",
)
_EDGE = Source(
    cite="Understanding Physics (3rd edition), solution to problem 7.2.1, University College Cork",
    url="https://www.ucc.ie/en/media/electronicjournals/understandingphysics/pdfs/solutions/chapter7solutions/7.2.1Solution.pdf",
    quote="At minimum force the wheel is just about to turn and the total moment of forces about the corner of the step S is zero.",
)
_ANY_POINT = Source(
    cite=f"{_CP}, 9.2",
    url=_CP_URL + "9-2-the-second-condition-for-equilibrium",
    quote="Now, the second condition necessary to achieve equilibrium is that the net external torque on a system must be zero.",
)

_BOOK = engine.Barrow(total_kg=45.0, load_m=0.075, hands_m=1.02)
_SECOND = engine.Barrow(total_kg=25.0, load_m=0.5, hands_m=1.25)
#: The load over the axle and the handles as high as the axle: then the whole push goes through the axle, as in the problem.
_AT_AXLE = engine.Barrow(load_m=0.0, handle_m=0.2, way="push")
_PUSHED = engine.Barrow(way="push")
_PULLED = engine.Barrow(load_m=engine.figures(engine.Barrow(way="pull")).best_m, way="pull")


def _setting(barrow: engine.Barrow) -> dict[str, float | str]:
    """What "Set it up" sets: the whole barrow."""
    return {
        "total_kg": barrow.total_kg,
        "load_m": barrow.load_m,
        "hands_m": barrow.hands_m,
        "wheel_m": barrow.wheel_m,
        "handle_m": barrow.handle_m,
        "kerb_m": barrow.kerb_m,
        "way": barrow.way,
    }


def _pushed_by_hand() -> float:
    """The push at the handles, by the moments about the kerb's edge and about the axle, two equations for X and Y."""
    weight = 60.0 * engine.G
    # The axle stands 0.15 m above the edge and this far before it; load 0.4 m and hands 1.25 m behind the axle, 0.6 m up.
    before = math.sqrt(0.2**2 - 0.15**2)
    # About the edge: X·0.55 + Y·(1.25 + before) = weight·(0.4 + before). About the axle: X·0.4 + Y·1.25 = weight·0.4.
    a, b, c = 0.55, 1.25 + before, weight * (0.4 + before)
    d, e, f = 0.4, 1.25, weight * 0.4
    along, up = (c * e - b * f) / (a * e - b * d), (a * f - c * d) / (a * e - b * d)
    return math.sqrt(along**2 + up**2)


CASES: tuple[Case, ...] = (
    Case(
        key="book",
        unit="N",
        # The printed answer.
        expected=lambda: 32.4,
        measured=lambda: engine.figures(_BOOK).up_n,
        # 9.80 for 9.80665 is 0.7 per mil, the third digit's rounding 1.5.
        tolerance=2.3e-3,
        sources=(_BARROW, _PIVOT),
        setting=_setting(_BOOK),
    ),
    Case(
        key="ground",
        unit="N",
        expected=lambda: 409.0,
        measured=lambda: engine.figures(_BOOK).wheel_n,
        # The same two: 0.7 per mil and half of the last digit, 1.2.
        tolerance=2e-3,
        sources=(_GROUND, _BARROW),
        setting=_setting(_BOOK),
    ),
    Case(
        key="school",
        unit="N",
        # Printed: "Force = [25x9.8x0.5]/1.25 = 98 N".
        expected=lambda: 98.0,
        measured=lambda: engine.figures(_SECOND).up_n,
        # 9.8 for 9.80665 only: the source's 98 is exact.
        tolerance=7e-4,
        sources=(_SCHOOL,),
        setting=_setting(_SECOND),
    ),
    Case(
        key="step",
        unit="N",
        # The solution's √(2Rh − h²)/(R − h)·mg for 60 kg, 20 cm and 5 cm.
        expected=lambda: math.sqrt(2 * 0.2 * 0.05 - 0.05**2) / (0.2 - 0.05) * 60.0 * engine.G,
        measured=lambda: engine.figures(_AT_AXLE).hand_n,
        tolerance=1e-9,
        sources=(_STEP, _EDGE),
        setting=_setting(_AT_AXLE),
    ),
    Case(
        key="handles",
        unit="N",
        expected=_pushed_by_hand,
        measured=lambda: engine.figures(_PUSHED).hand_n,
        tolerance=1e-9,
        sources=(_ANY_POINT, _EDGE),
        derived=True,
        setting=_setting(_PUSHED),
    ),
    Case(
        key="least",
        unit="N",
        # m·g·sin α, cos α = 0.15/0.2: the shortest force that will do, at right angles to the line from the edge to the axle.
        expected=lambda: 60.0 * engine.G * math.sqrt(1 - 0.75**2),
        measured=lambda: engine.figures(_PULLED).hand_n,
        tolerance=1e-9,
        sources=(_EDGE, _ANY_POINT),
        derived=True,
        setting=_setting(_PULLED),
    ),
)
