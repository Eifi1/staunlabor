"""The forearm as a lever, checked: OpenStax's book in the hand, 470 N in the muscle and 407 N in the elbow; its
weightlifter with 50 pounds, 1927 N; how much the lever arms of real muscles change over 95°, at least 30 %; and two
derived cases, the muscle's greatest lever arm and the work on both sides.

Both textbook examples let the muscle pull straight up; the page's runs to a point 30 cm above the elbow and so slants a
little, which makes its pull 1 % greater in the first and 6 % smaller in the second. The tolerances are for that.

There is no time loop: the page draws the browser port (``simulate/forearm.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lever_arm_muscle as engine

_COLLEGE = "OpenStax, College Physics 2e, §9.6 “Forces and Torques in Muscles and Joints”"
_URL_COLLEGE = "https://openstax.org/books/college-physics-2e/pages/9-6-forces-and-torques-in-muscles-and-joints"

_BOOK = Source(
    cite=f"{_COLLEGE}, Example 9.4",
    url=_URL_COLLEGE,
    quote="r2wa + r3wb = r1FB. … FB = [(0.160 m)(2.50 kg)(9.80 m/s²) + (0.380 m)(4.00 kg)(9.80 m/s²)] / 0.0400 m … "
    "FB = 470 N.",
)
_SHARES = Source(
    cite="Y. Kawakami et al., “Specific tension of elbow flexor and extensor muscles based on magnetic resonance "
    "imaging”, Eur. J. Appl. Physiol. 68, 139–147 (1994), abstract",
    url="https://doi.org/10.1007/BF00244027",
    quote="Within flexors, BRA had the greatest contribution to torque (47%), followed by BIC (34%) and BRD (19%).",
)
_ELBOW = Source(
    cite=f"{_COLLEGE}, Example 9.4, discussion",
    url=_URL_COLLEGE,
    quote="In the previous example, the downward force FE exerted by the humerus at the elbow joint equals 407 N, or "
    "6.38 times the total weight supported.",
)
_LIFTER = Source(
    cite="OpenStax, University Physics Volume 1, §12.2 “Examples of Static Equilibrium”, Example 12.4",
    url="https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium",
    quote="A weightlifter is holding a 50.0-lb weight (equivalent to 222.4 N) with his forearm … positioned at β = 60° "
    "with respect to his upper arm. … Assuming that the tension in the biceps acts along the vertical direction given "
    "by gravity … Assume that the forearm’s weight is negligible. … rT = 1.5 in. and rw = 13.0 in. … "
    "T = 433.3 lb = 433.3 (4.448 N) = 1927 N upward.",
)
_VARIES = Source(
    cite="W. M. Murray, S. L. Delp, T. S. Buchanan, “Variation of muscle moment arms with elbow and forearm position”, "
    "J. Biomech. 28, 513–525 (1995), abstract",
    url="https://doi.org/10.1016/0021-9290(94)00114-J",
    quote="calculated from measurements of tendon displacement and joint angle in two anatomic specimens … The anatomical "
    "measurements revealed that the flexion/extension moment arms varied by at least 30% over a 95 degrees range of motion.",
)
_PEAK = Source(
    cite="W. M. Murray, T. S. Buchanan, S. L. Delp, “Scaling of peak moment arms of elbow muscles with upper extremity "
    "bone dimensions”, J. Biomech. 35, 19–26 (2002), abstract",
    url="https://doi.org/10.1016/S0021-9290(01)00173-7",
    quote="We hypothesized that peak moment arms of the elbow flexor and extensor muscles scale with the shorter distance "
    "(D(s)) between the elbow flexion axis and a muscle's origin and insertion. … D(s) accurately reflected the "
    "differences in peak moment arms across different muscles",
)
_REACH = Source(
    cite="W. M. Murray, T. S. Buchanan, S. L. Delp, “The isometric functional capacity of muscles that cross the elbow”, "
    "J. Biomech. 33, 943–952 (2000), abstract",
    url="https://doi.org/10.1016/S0021-9290(00)00051-8",
    quote="measured for the major elbow muscles in 10 upper extremity specimens … long head of biceps brachii operates over a broader range of the force-length curve (length change=56% of "
    "optimal length, 12.8cm) … because of its larger moment arm (4.7cm vs. 2.3cm).",
)
_VIRTUAL = Source(
    cite="Wikipedia, “Mechanical advantage”, §Levers",
    url="https://en.wikipedia.org/wiki/Mechanical_advantage",
    quote="The use of velocity in the static analysis of a lever is an application of the principle of virtual work.",
)

_BOOK_ARM = engine.Setup(load_kg=4.0)
_LIFTER_ARM = engine.Setup(
    load_kg=50 * 0.45359237, reach_cm=13 * 2.54, attach_cm=1.5 * 2.54, arm_kg=0.0, angle_deg=60.0
)
#: Where the muscle's line meets the forearm at a right angle: cos θ = a/h, with a = 4 cm and h = 30 cm.
_SQUARE = engine.Setup(angle_deg=math.degrees(math.acos(4 / 30)))
_START = engine.Setup()


def _varies() -> float:
    """By how many per cent of its greatest the muscle's lever arm changes over 95°, at the least: every such stretch of
    the page's bend, a tenth of a degree apart."""
    levers = [engine.figures(engine.Setup(angle_deg=tenth / 10)).lever_cm for tenth in range(300, 1501)]
    stretches = [levers[i : i + 951] for i in range(len(levers) - 950)]
    return min(100 * (1 - min(s) / max(s)) for s in stretches)


def _pull(length_cm: float) -> float:
    """The pull at a muscle's length, by hand: the weights' turning over a·h, times the length."""
    return (10 * 0.38 + 2.5 * 0.16) * 9.80665 * (length_cm / 100) / (0.04 * 0.30)


def _work() -> float:
    """The mean of the pulls at both ends times the way: exact, since the pull grows evenly with the length."""
    short, long = (math.sqrt(4**2 + 30**2 - 2 * 4 * 30 * c) for c in (math.sqrt(3) / 2, -math.sqrt(3) / 2))
    return (_pull(short) + _pull(long)) / 2 * (long - short) / 100


CASES: tuple[Case, ...] = (
    Case(
        key="book",
        unit="N",
        expected=lambda: 470.0,
        measured=lambda: engine.figures(_BOOK_ARM).muscle_n,
        # The page's muscle slants by 8° and has to pull 0.9 % more; the rest is the source's rounding.
        tolerance=0.015,
        sources=(_BOOK, _SHARES),
        setting=asdict(_BOOK_ARM),
    ),
    Case(
        key="joint",
        unit="N",
        expected=lambda: 407.0,
        measured=lambda: engine.figures(_BOOK_ARM).joint_n,
        # As above: the slanting muscle also pulls the forearm sideways into the joint.
        tolerance=0.015,
        sources=(_ELBOW,),
        setting=asdict(_BOOK_ARM),
    ),
    Case(
        key="lifter",
        unit="N",
        expected=lambda: 1927.0,
        measured=lambda: engine.figures(_LIFTER_ARM).muscle_n,
        # The source lets the muscle pull straight up; at 60° the page's line is 5.7 % shorter than 30 cm.
        tolerance=0.06,
        sources=(_LIFTER,),
        setting=asdict(_LIFTER_ARM),
    ),
    Case(
        key="varies",
        unit="%",
        expected=lambda: 30.0,
        measured=_varies,
        # "At least 30 %", for five real muscles: a lower bound, not one muscle's value.
        tolerance=0.1,
        sources=(_VARIES,),
        setting=asdict(_START),
    ),
    Case(
        key="peak",
        unit="cm",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(_SQUARE).lever_cm,
        tolerance=1e-9,
        sources=(_PEAK, _REACH),
        derived=True,
        setting=asdict(_SQUARE),
    ),
    Case(
        key="work",
        unit="J",
        expected=_work,
        measured=lambda: engine.figures(_START).work_j,
        tolerance=1e-9,
        sources=(_VIRTUAL,),
        derived=True,
        setting=asdict(_START),
    ),
)
