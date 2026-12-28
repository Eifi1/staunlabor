"""The three kinds of lever, checked: a nutcracker's squeeze and the pull in its joint against a solution of Den Hartog's problem published on the web,
scissors against OpenStax's law of the lever, a lever of advantage one half and its ways against a school worksheet; and, derived, the
force a hand would need to break a measured walnut with tweezers.

What is measured is the engine's :func:`figures`, the numbers the page shows. That solution reckons in pounds and inches; both are
turned into newtons and centimetres here, exactly.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lever_classes as engine

_HARTOG_CITE = "D. Drang, Den Hartog’s Mechanics, a web-based solutions manual, problem 18"
_HARTOG_URL = "https://leancrew.com/mechanics/problem018.html"
_CP_URL = "https://openstax.org/books/college-physics-2e/pages/9-5-simple-machines"
_MISP_CITE = "Hofstra University, MiSP Simple Machines/Levers, worksheet 2, L3"
_MISP_URL = (
    "https://www.hofstra.edu/pdf/academics/colleges/seas/ctl/misp/misp_simplmach.levers.worksheet_2_l3_jul11.pdf"
)

_NUT = Source(
    cite=_HARTOG_CITE,
    url=_HARTOG_URL,
    quote="which we solve to find N = 138 lb … because we get 138 lbs of nutcracking force out of an applied force of just 18 lbs, the "
    "nutcracker is said to provide a mechanical advantage of 138/18 = 5.75/0.75 = 7.67.",
)
_LINK = Source(
    cite=_HARTOG_CITE,
    url=_HARTOG_URL,
    quote="to solve for the link force, L = 120 lb to the left. This is the answer to part b).",
)
_LAW = Source(
    cite="OpenStax, College Physics 2e, 9.5, equation 9.32",
    url=_CP_URL,
    quote="For the nail puller, MA = Fo/Fi = li/lo. This equation is true for levers in general.",
)
_HALF = Source(
    cite=_MISP_CITE,
    url=_MISP_URL,
    quote="Remember, a mechanical advantage of 0.5 means that you will need twice the effort force to move a resistance.",
)
_WAYS = Source(
    cite=_MISP_CITE,
    url=_MISP_URL,
    quote="Another way to calculate mechanical advantage is: Mechanical advantage = Distance effort moves (cm) / Distance resistance "
    "moves (cm)",
)
_WALNUT = Source(
    cite="A. M. Kermani, E. Mohamadi Abdevand, A. Rajabipour, 'Investigating the Fracture Properties of Walnut Shell under Uniaxial "
    "Compressive Loading in the Situation of being enclosed in a Transverse Plane', Agricultural Mechanization (2023), abstract",
    url="https://doi.org/10.22034/jam.2023.55024.1218",
    quote="The breaking force of the hard shell walnut was 273.96 and 441.47 N for free and enclosed loading states, respectively.",
)

_NEWTON_PER_POUND = 4.4482216152605
_CM_PER_INCH = 2.54

_BOOK = engine.Lever(hand_cm=5.75 * _CM_PER_INCH, load_cm=0.75 * _CM_PER_INCH, hand_n=18 * _NEWTON_PER_POUND)
_SCISSORS = engine.Lever(*engine.TOOLS["scissors"])
_ONE_HALF = engine.Lever(hand_cm=5.0, load_cm=10.0, hand_n=20.0)
_TWEEZERS = engine.Lever(*engine.TOOLS["tweezers"])


def _setting(lever: engine.Lever) -> dict[str, float | str]:
    """What "Set it up" sets: the whole lever; the load's side as a word."""
    return {
        "side": "across" if lever.across else "same",
        "hand_cm": lever.hand_cm,
        "load_cm": lever.load_cm,
        "hand_n": lever.hand_n,
        "way_mm": lever.way_mm,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="nut",
        unit="N",
        expected=lambda: 138 * _NEWTON_PER_POUND,
        measured=lambda: engine.figures(_BOOK).load_n,
        tolerance=1e-9,
        sources=(_NUT,),
        setting=_setting(_BOOK),
    ),
    Case(
        key="joint",
        unit="N",
        expected=lambda: 120 * _NEWTON_PER_POUND,
        measured=lambda: engine.figures(_BOOK).joint_n,
        tolerance=1e-9,
        sources=(_LINK, _NUT),
        setting=_setting(_BOOK),
    ),
    Case(
        key="scissors",
        unit="N",
        expected=lambda: 70.0 * 8.0 / 4.0,
        measured=lambda: engine.figures(_SCISSORS).load_n,
        tolerance=1e-9,
        sources=(_LAW,),
        setting=_setting(_SCISSORS),
    ),
    Case(
        key="half",
        unit="N",
        # Twice the effort: 20 N of the hand for 10 N at the load.
        expected=lambda: 20.0 / 2,
        measured=lambda: engine.figures(_ONE_HALF).load_n,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(_ONE_HALF),
    ),
    Case(
        key="way",
        unit="mm",
        # The advantage from the arms' lengths, 5 cm over 10 cm, is the advantage from the ways, 8 mm over this.
        expected=lambda: 8.0 / (5.0 / 10.0),
        measured=lambda: engine.figures(_ONE_HALF).load_mm,
        tolerance=1e-9,
        sources=(_WAYS,),
        setting=_setting(_ONE_HALF),
    ),
    Case(
        key="walnut",
        unit="N",
        # F·a = N·b for the hand: 273.96 N times 10 cm over 4 cm.
        expected=lambda: 273.96 * 10.0 / 4.0,
        measured=lambda: engine.figures(_TWEEZERS).need_n,
        tolerance=1e-9,
        sources=(_WALNUT, _LAW),
        derived=True,
        setting=_setting(_TWEEZERS),
    ),
)
