"""What a mirror swaps, checked: the wall mirror turns the nose round, a mirror on the floor the head; after walking round it is
the hand; a mirror makes a right hand a left one (determinant −1); two mirrors at a right angle roll the image by twice the
angle of their joint; and the swapped direction, which turns half as far as you do (derived).

Read on 2026-12-25 as wikitext: Wikipedia's "Mirror image", "Mirror", "Reflection (physics)", "Reflection (mathematics)" and
"Non-reversing mirror".

What is measured is the engine as the page shows it (:func:`mirror_reversal.figures`); the expected values are the sources'
statements in degrees, or their formula worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mirror_reversal as engine

_IMAGE = Source(
    cite="Wikipedia, “Mirror image”, §In three dimensions",
    url="https://en.wikipedia.org/wiki/Mirror_image",
    quote="If a point of an object has coordinates (x, y, z) then the image of this point (as reflected by a mirror in the y, z "
    "plane) has coordinates (−x, y, z). Thus reflection is a reversal of the coordinate axis perpendicular (normal) to the "
    "mirror's surface.",
)
_LAKE = Source(
    cite="Wikipedia, “Mirror”, caption of the lake's picture",
    url="https://en.wikipedia.org/wiki/Mirror",
    quote="the image appears inverted 180° along the vertical (right and left remain on the correct sides, but the image appears "
    "upside down), because the normal angle of incidence points down vertically toward the water.",
)
_COMPARED = Source(
    cite="Wikipedia, “Reflection (physics)”, §Reflection of light",
    url="https://en.wikipedia.org/wiki/Reflection_(physics)",
    quote="Reflection from a flat surface forms a mirror image, which appears to be reversed from left to right because we compare "
    "the image we see to what we would see if we were rotated into the position of the image.",
)
_DETERMINANT = Source(
    cite="Wikipedia, “Reflection (mathematics)”, §Properties",
    url="https://en.wikipedia.org/wiki/Reflection_(mathematics)",
    quote="The matrix for a reflection is orthogonal with determinant −1 and eigenvalues −1, 1, 1, ..., 1.",
)
_ROLLED = Source(
    cite="Wikipedia, “Non-reversing mirror”, §Types",
    url="https://en.wikipedia.org/wiki/Non-reversing_mirror",
    quote="As the mirror assembly rotates once around the line-of-sight axis, the reflected image rotates twice, appearing "
    "upside-down when the joint is horizontal.",
)

_FRONT = engine.Pose()
_FLOOR = engine.Pose(mirror="floor")
_ROUND = engine.Pose(angle_deg=180.0)
_SIDE = engine.Pose(mirror="side")
_CORNER = engine.Pose(mirror="corner", joint_deg=30.0, angle_deg=180.0)
_PART = engine.Pose(angle_deg=60.0)


def _setting(pose: engine.Pose) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"mirror": pose.mirror, "joint_deg": pose.joint_deg, "turn": pose.turn, "angle_deg": pose.angle_deg}


def _half() -> float:
    """Seen from above: your nose points 60° aside from the mirror, the image's straight back at you. A reflection turns round
    the direction in which the two differ."""
    aside = math.radians(60)
    return math.degrees(math.atan2(math.sin(aside) - 0.0, math.cos(aside) - (-1.0)))


CASES: tuple[Case, ...] = (
    Case(
        key="front",
        unit="°",
        expected=lambda: 180.0,
        measured=lambda: engine.figures(_FRONT).nose_deg,
        tolerance=1e-9,
        sources=(_IMAGE,),
        setting=_setting(_FRONT),
    ),
    Case(
        key="lake",
        unit="°",
        expected=lambda: 180.0,
        measured=lambda: engine.figures(_FLOOR).head_deg,
        tolerance=1e-9,
        sources=(_LAKE,),
        setting=_setting(_FLOOR),
    ),
    Case(
        key="round",
        unit="°",
        # "Reversed from left to right": the hands point opposite ways.
        expected=lambda: 180.0,
        measured=lambda: engine.figures(_ROUND).hand_deg,
        tolerance=1e-9,
        sources=(_COMPARED,),
        setting=_setting(_ROUND),
    ),
    Case(
        key="hands",
        unit="",
        expected=lambda: -1.0,
        measured=lambda: engine.figures(_SIDE).determinant,
        tolerance=1e-9,
        sources=(_DETERMINANT,),
        setting=_setting(_SIDE),
    ),
    Case(
        key="rolled",
        unit="°",
        # Twice the joint's 30 degrees.
        expected=lambda: 2 * 30.0,
        measured=lambda: engine.figures(_CORNER).head_deg,
        tolerance=1e-9,
        sources=(_ROLLED,),
        setting=_setting(_CORNER),
    ),
    Case(
        key="half",
        unit="°",
        # atan(sin 60° / (1 + cos 60°)) = 30°.
        expected=_half,
        measured=lambda: engine.figures(_PART).sight_deg or 0.0,
        tolerance=1e-9,
        sources=(_IMAGE, _COMPARED),
        derived=True,
        setting=_setting(_PART),
    ),
)
