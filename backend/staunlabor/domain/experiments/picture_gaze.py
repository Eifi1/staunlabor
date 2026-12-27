"""The picture that keeps looking (the page ``followinggaze``): painted eyes follow the visitor, a head of clay's do not.

A portrait whose eyes met the painter's looks at everybody, wherever he stands. The page hangs a flat portrait beside a solid
head with the same face, lets the visitor walk past both and works out what his eye is given.

**The face** is a plan of seven places in millimetres, from the middle between the eyes: ``x`` to the visitor's right as he
stands in front, ``y`` up, ``z`` out of the wall. Each eye has two corners in the plane ``z = 0`` and an eyeball whose centre
lies ``BALL_DEPTH_MM`` behind it; the iris sits on the ball, turned by the gaze ``g``; the nose's tip stands out in front.
:func:`_solid` is the head of clay. The painter put down its view from straight ahead and far away: :func:`_painted` is the
same face with every ``z`` naught.

**The visitor's picture** (:func:`project`) is the central projection for an eye at the distance ``D`` and the angle ``θ``. Of
a flat picture's place there is left ``u = x·cos θ / (1 − (x/D)·sin θ)``: from far away everything shrinks across by the one
factor ``cos θ``. A solid face's places shift against each other as well, ``u ≈ x·cos θ − z·sin θ``.

**The reading** (:func:`_read_deg`). The eye is taken to know the face and to use only *shares* of the picture, never its
width: how far the nose stands from the middle, in halves of the distance between the eyes, says how far the head is turned
from it; where the iris stands between the corners then says where the gaze goes. A squeeze leaves shares as they are, so the
painted gaze reads ``g`` from everywhere, while the solid one reads ``g − θ``. Both hold exactly from far away; the reading
assumes a far view, so from near by it errs a little, and the page shows it with that error. The rule is derived here from the
geometry; that perceived gaze depends on the iris's place in the eye and on the head's turn is Todorović's analysis
(*Vision Research* 46, 2006, 3549, its abstract; the article itself was not read).

**Looked at** one feels within a cone of about 5° to either side (Gamer & Hecht 2007, as Horstmann & Loth 2019 quote them).

**Left out.** The model never breaks down; people do: with real pictures turned by hand the impression ended at 38° on average,
on a screen at up to about 70° (Hecht, Boyarskaya & Kitaoka 2014). It also reads the places that the nose or the cheek covers, uses one eye,
and leaves out light, brows and head outline. The eyes' sizes are Wikipedia's round values, the nose and the ball's depth chosen;
from far away the reading does not depend on any of them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Half the distance between the pupils (63 mm: Wikipedia, "Pupillary distance", has means of 61.7 mm
#: for women and 64.0 for men).
EYE_X_MM = 31.5
#: Half the width of the eye's opening (Wikipedia, "Palpebral fissure": about 30 mm).
HALF_OPENING_MM = 15.0
#: The eyeball's radius (Wikipedia, "Human eye": about 24 mm across).
BALL_MM = 12.0
#: Chosen: how far the ball's centre lies behind the corners, how far the nose's tip stands out, and how far below the eyes.
BALL_DEPTH_MM = 8.0
NOSE_MM = 35.0
NOSE_BELOW_MM = 45.0

#: A gaze this near to one's eye is felt as meeting it, degrees to either side.
CONE_DEG = 5.0
#: Where the impression ended with real pictures turned by hand, on average (Hecht, Boyarskaya & Kitaoka 2014).
BREAKS_DEG = 38.0
#: The same with pictures slanted on a screen, at most (the same paper).
SCREEN_BREAKS_DEG = 70.0
#: How far to the right of someone in front Mona Lisa looks, as 24 people measured it (Horstmann & Loth 2019).
LISA_DEG = 15.4

ANGLE_DEG = (-60.0, 60.0)
GAZE_DEG = (-20.0, 20.0)
DISTANCE_M = (0.5, 5.0)

type Place = tuple[float, float, float]


@dataclass(frozen=True)
class Visit:
    """Where the visitor stands, degrees from straight ahead (positive to his right) and metres away, and where the eyes were
    painted to look, degrees from straight out of the wall (positive to the right of someone in front)."""

    angle_deg: float = 30.0
    gaze_deg: float = 0.0
    distance_m: float = 2.0

    def __post_init__(self) -> None:
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError("the visitor stands at -60 to 60 degrees")
        if not GAZE_DEG[0] <= self.gaze_deg <= GAZE_DEG[1]:
            raise ValueError("the eyes are turned by -20 to 20 degrees")
        if not DISTANCE_M[0] <= self.distance_m <= DISTANCE_M[1]:
            raise ValueError("the visitor stands 0.5 to 5 m away")


@dataclass(frozen=True)
class Face:
    """The seven places the reading uses: the left and the right eye's left corner, iris and right corner, and the nose's tip."""

    left: tuple[Place, Place, Place]
    right: tuple[Place, Place, Place]
    nose: Place


@dataclass(frozen=True)
class Figures:
    """What the visitor sees of both. A gaze is in degrees from the line to his eye, positive past him to his right."""

    #: The picture's width against the one seen from straight ahead, from far away, per cent.
    width_pct: float
    #: The gaze as read from the picture and from the head.
    picture_deg: float
    head_deg: float
    #: Where the irises stand in the eyes, from the left corner to the right one, per cent, both eyes' mean.
    picture_iris_pct: float
    head_iris_pct: float
    #: How far the gaze passes from the visitor's eye, cm.
    picture_past_cm: float
    head_past_cm: float
    #: How far to either side of its line the gaze is still felt as meeting one, cm.
    reach_cm: float


def _solid(gaze_deg: float) -> Face:
    """The head of clay, its eyes turned by the gaze."""
    turn = math.radians(gaze_deg)
    iris = BALL_MM * math.sin(turn), BALL_MM * math.cos(turn) - BALL_DEPTH_MM

    def eye(x: float) -> tuple[Place, Place, Place]:
        return (x - HALF_OPENING_MM, 0.0, 0.0), (x + iris[0], 0.0, iris[1]), (x + HALF_OPENING_MM, 0.0, 0.0)

    return Face(eye(-EYE_X_MM), eye(EYE_X_MM), (0.0, -NOSE_BELOW_MM, NOSE_MM))


def _flat(place: Place) -> Place:
    return place[0], place[1], 0.0


def _painted(face: Face) -> Face:
    """The face on canvas: its view from straight ahead and far away."""
    (a, b, c), (d, e, f) = face.left, face.right
    return Face((_flat(a), _flat(b), _flat(c)), (_flat(d), _flat(e), _flat(f)), _flat(face.nose))


def project(place: Place, visit: Visit) -> tuple[float, float]:
    """Where the visitor sees a place, across and up, in millimetres at the distance of the wall's middle."""
    x, y, z = place
    turn = math.radians(visit.angle_deg)
    nearer = x * math.sin(turn) + z * math.cos(turn)
    scale = 1 / (1 - nearer / (1000 * visit.distance_m))
    return (x * math.cos(turn) - z * math.sin(turn)) * scale, y * scale


def _read_deg(face: Face, visit: Visit) -> tuple[float, float]:
    """The gaze from the line of sight, degrees, and the irises' mean place, from −1 at the left corner to 1 at the right."""
    middles, shares = [], []
    for eye in (face.left, face.right):
        left, iris, right = (project(place, visit)[0] for place in eye)
        middles.append((left + right) / 2)
        shares.append((2 * iris - left - right) / (right - left))
    share = sum(shares) / 2
    nose = (2 * project(face.nose, visit)[0] - middles[0] - middles[1]) / (middles[1] - middles[0])
    # The nose stands out by NOSE_MM and the eyes lie EYE_X_MM to either side: their quotient is tan(turn).
    head = math.atan(nose * EYE_X_MM / NOSE_MM)
    side = (share * HALF_OPENING_MM * math.cos(head) + BALL_DEPTH_MM * math.sin(head)) / BALL_MM
    return math.degrees(math.asin(max(-1.0, min(1.0, side)))), share


def figures(visit: Visit) -> Figures:
    """The page's numbers for one place of the visitor."""
    head = _solid(visit.gaze_deg)
    picture_deg, picture_share = _read_deg(_painted(head), visit)
    head_deg, head_share = _read_deg(head, visit)
    away_cm = 100 * visit.distance_m
    return Figures(
        width_pct=100 * math.cos(math.radians(visit.angle_deg)),
        picture_deg=picture_deg,
        head_deg=head_deg,
        picture_iris_pct=50 * (1 + picture_share),
        head_iris_pct=50 * (1 + head_share),
        picture_past_cm=away_cm * abs(math.sin(math.radians(picture_deg))),
        head_past_cm=away_cm * abs(math.sin(math.radians(head_deg))),
        reach_cm=away_cm * math.sin(math.radians(CONE_DEG)),
    )
