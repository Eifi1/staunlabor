"""The arm that reckons backwards, checked: the hand's place from the angles, the elbow and the shoulder of a cup by the formulas of
"Modern Robotics" and by the example worked out in Columbia's class notes, and the ring the arm can reach; derived, the elbow's turn over
the last centimetre by the half-angle formula in place of the arccosine, and its rate from the determinant of the Jacobian matrix.

Read on 2026-12-26: K. M. Lynch and F. C. Park, "Modern Robotics", the authors' preprint of May 2017; P. Allen's class notes CS 4733
(Columbia University), "2 Link Planar Revolute Manipulator" and "Kinematic Singularities and Jacobians"; the English Wikipedia's
"Inverse kinematics", "Robot kinematics", "Robotic arm", "SCARA" and "Law of cosines".
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import robot_kinematics as engine

_BOOK = "K. M. Lynch and F. C. Park, 'Modern Robotics: Mechanics, Planning, and Control' (2017, preprint), chapter 6"
_BOOK_URL = "https://hades.mech.northwestern.edu/images/7/7f/MR.pdf"
_NOTES = "CS 4733 Class Notes, Columbia University"

_FORWARD = Source(
    cite=f"{_NOTES}, '2 Link Planar Revolute Manipulator', p. 1",
    url="https://www.cs.columbia.edu/~allen/F15/NOTES/twolinkmanipulator.pdf",
    quote="P = L1cosθ1 + L2cos(θ1 + θ2), L1sinθ1 + L2sin(θ1 + θ2)",
)
_COSINES = Source(
    cite=f"{_BOOK}, p. 220",
    url=_BOOK_URL,
    quote="Referring to Figure 6.1(b), angle β, restricted to lie in the interval [0, π], can be determined from the law of cosines, "
    "L1² + L2² − 2L1L2 cos β = x² + y² … the righty solution to the inverse kinematics is θ1 = γ − α, θ2 = π − β and the lefty solution "
    "is θ1 = γ + α, θ2 = β − π.",
)
_EXAMPLE = Source(
    cite=f"{_NOTES}, 'Planar 2-Link Manipulator Inverse Kinematics', p. 3",
    url="https://www.cs.columbia.edu/~allen/F15/NOTES/twolinkmanipulator.pdf",
    quote="P = (√2/2, 1 + √2/2) … L1 = 1 … L2 = 1 … IF θ2 = +45°, θ1 = +45° IF θ2 = −45°, θ1 = +90°",
)
_RING = Source(
    cite=f"{_BOOK}, p. 219",
    url=_BOOK_URL,
    quote="Assuming L1 > L2, the set of reachable points, or the workspace, is an annulus of inner radius L1 − L2 and outer radius "
    "L1 + L2. Given some end-effector position (x, y), it is not hard to see that there will be either zero, one, or two solutions "
    "depending on whether (x, y) lies in the exterior, boundary, or interior of this annulus, respectively.",
)
_SIX = Source(
    cite="Wikipedia, 'Robot kinematics', section 'Inverse kinematics'",
    url="https://en.wikipedia.org/wiki/Robot_kinematics",
    quote="The case of a general 6R serial manipulator (a serial chain with six revolute joints) yields 16 different IK solutions, "
    "which are solutions of a 16th degree polynomial.",
)
_DETERMINANT = Source(
    cite=f"{_NOTES}, 'Kinematic Singularities and Jacobians', section 4",
    url="https://www.cs.columbia.edu/~allen/F15/NOTES/jacobians.pdf",
    quote="det(J) = L1 L2 SΘ2 … if S2 = 0, arm is at full extension (θ2 = 0), or looped back onto link 1 (θ2 = 180) - again, we cannot "
    "move radially in Cartesian space.",
)


def _setting(**change: float | str) -> dict[str, float | str]:
    return asdict(engine.Setup(**change))  # type: ignore[arg-type]


def _page(**change: float | str) -> engine.Figures:
    return engine.figures(engine.Setup(**change))  # type: ignore[arg-type]


_TRIED: dict[str, float | str] = {"who": "you", "shoulder_deg": 20.0, "elbow_deg": 40.0}
_RIGHT_ANGLE: dict[str, float | str] = {"who": "arm", "side": "left"}
#: The notes' example, one of their lengths taken as 40 cm.
_NOTED: dict[str, float | str] = {
    "who": "arm",
    "side": "right",
    "upper_cm": 40.0,
    "fore_cm": 40.0,
    "x_cm": 40 * math.sqrt(2) / 2,
    "y_cm": 40 * (1 + math.sqrt(2) / 2),
}
_CLOSE: dict[str, float | str] = {"who": "arm", "upper_cm": 45.0, "fore_cm": 20.0, "x_cm": 15.0, "y_cm": 0.0}
_LAST: dict[str, float | str] = {"who": "arm", "side": "right", "x_cm": 0.0, "y_cm": 69.0}
_OUTWARDS: dict[str, float | str] = {"who": "arm", "side": "right", "x_cm": 36.0, "y_cm": 48.0}

CASES: tuple[Case, ...] = (
    Case(
        key="forward",
        unit="cm",
        # 40·cos 20° + 30·cos 60° = 37.588 + 15.
        expected=lambda: 40 * math.cos(math.radians(20)) + 30 * math.cos(math.radians(20 + 40)),
        measured=lambda: _page(**_TRIED).hand_x_cm,
        tolerance=1e-9,
        sources=(_FORWARD,),
        setting=_setting(**_TRIED),
    ),
    Case(
        key="elbow",
        unit="°",
        # 40² + 30² = 50²: β is a right angle, and 90 − 180 = −90.
        expected=lambda: math.degrees(math.acos((40**2 + 30**2 - 30**2 - 40**2) / (2 * 40 * 30))) - 180,
        measured=lambda: _page(**_RIGHT_ANGLE).pose.elbow_deg,
        tolerance=1e-9,
        sources=(_COSINES,),
        setting=_setting(**_RIGHT_ANGLE),
    ),
    Case(
        key="shoulder",
        unit="°",
        expected=lambda: 45.0,
        measured=lambda: _page(**_NOTED).pose.shoulder_deg,
        tolerance=1e-9,
        sources=(_EXAMPLE,),
        setting=_setting(**_NOTED),
    ),
    Case(
        key="ring",
        unit="cm",
        # The inner rim at 45 − 20 = 25, the cup at 15.
        expected=lambda: (45 - 20) - 15.0,
        measured=lambda: _page(**_CLOSE).miss_cm,
        tolerance=1e-9,
        sources=(_RING, _SIX),
        setting=_setting(**_CLOSE),
    ),
    Case(
        key="last",
        unit="°",
        # 2·arctan √((70² − 69²)/(69² − 10²)) = 2·arctan √(139/4661) = 19.6.
        expected=lambda: 2 * math.degrees(math.atan(math.sqrt((70**2 - 69**2) / (69**2 - 10**2)))),
        measured=lambda: _page(**_LAST).pose.elbow_deg,
        tolerance=1e-9,
        sources=(_COSINES,),
        setting=_setting(**_LAST),
        derived=True,
    ),
    Case(
        key="rate",
        unit="°/cm",
        # At 60 cm: 60/√(1200² − 550²) in radians, 3.223 degrees.
        expected=lambda: math.degrees(60 / math.sqrt((40 * 30) ** 2 - ((60**2 - 40**2 - 30**2) / 2) ** 2)),
        measured=lambda: _page(**_OUTWARDS).turn_deg_cm or math.nan,
        tolerance=1e-9,
        sources=(_DETERMINANT, _COSINES),
        setting=_setting(**_OUTWARDS),
        derived=True,
    ),
)
