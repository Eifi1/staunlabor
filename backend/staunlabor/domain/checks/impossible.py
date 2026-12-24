"""The triangle that cannot be, checked: how far apart its two loose ends are, against a
cube's space diagonal; the corner the eye sees where 90° stand, against the isometric
view's axes; the two places from which the ends line up, against what is told of the
sculpture in Perth; the gap ten degrees off and from an odd place near by, against two
lines of sight cut with a plane (derived); and how much thicker the near end looks,
against the two distances (derived).

There is no route: the page draws the browser port (``simulate/impossible.ts``), held to
this engine by ``engine-cases.json``; what is measured here is the engine's
:func:`figures`, the numbers the page shows. The expected values are worked out here by
other means, never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import impossible_figure as engine

_DIAGONAL = Source(
    cite="Wikipedia, “Space diagonal”, §Axial diagonal",
    url="https://en.wikipedia.org/wiki/Space_diagonal",
    quote="For example, in a cube with edge length a, all four space diagonals are axial diagonals, of common "
    "length a√3.",
)
_ISOMETRIC = Source(
    cite="Wikipedia, “Isometric projection”",
    url="https://en.wikipedia.org/wiki/Isometric_projection",
    quote="It is an axonometric projection in which the three coordinate axes appear equally foreshortened and the "
    "angle between any two of them is 120 degrees.",
)
_BEAMS = Source(
    cite="Wikipedia, “Penrose triangle”, §Description",
    url="https://en.wikipedia.org/wiki/Penrose_triangle",
    quote="The tribar/triangle appears to be a solid object, made of three straight beams of square cross-section that "
    "meet pairwise at right angles at the vertices of the triangle they form.",
)
_GREGORY = Source(
    cite="J. Donaldson, F. Macpherson, “Impossible Triangle”, in F. Macpherson (ed.), The Illusions Index (2017)",
    url="https://www.illusionsindex.org/i/impossible-triangle",
    quote="Richard Gregory (1968) produced a wooden object that, when, and only when, viewed from one position in "
    "space appears to be a real three-dimensional impossible triangle, but it is really just three struts of "
    "conjoined wood as one can see when one views it from other angles",
)
_PERTH = Source(
    cite="Perth Walkabout, “The Impossible Triangle Part One”",
    url="https://perthwalkabout.com/Places-of-Interest/impossible-triangle-part-one",
    quote="The illusion of a triangle occurs when the sculpture is viewed along the privileged axis at only two "
    "locations.",
)

_Vec = tuple[float, float, float]


def _sight_gap(eye_at: _Vec) -> float:
    """The two lines of sight, from the eye to (0, 0, 0) and to (1, 1, 1), cut with the plane through the
    cube's middle square to the eye's own: how far apart they cross it."""
    middle = (0.5, 0.5, 0.5)
    way = tuple(e - m for e, m in zip(eye_at, middle, strict=True))
    crossings = []
    for end in (0.0, 1.0):
        ray = tuple(end - e for e in eye_at)
        share = -sum(w * w for w in way) / sum(r * w for r, w in zip(ray, way, strict=True))
        crossings.append(tuple(e + share * r for e, r in zip(eye_at, ray, strict=True)))
    return math.dist(*crossings)


def _eye_at(turn_deg: float, tilt_deg: float, distance: float) -> _Vec:
    """Where the eye stands: over the middle, out along the diagonal, to the side along (−1, 2, −1), up along (−1, 0, 1)."""
    turn, tilt = math.radians(turn_deg), math.radians(tilt_deg)
    out, side, up = math.cos(tilt) * math.cos(turn), math.cos(tilt) * math.sin(turn), math.sin(tilt)
    return (
        0.5 + distance * (out / math.sqrt(3) - side / math.sqrt(6) - up / math.sqrt(2)),
        0.5 + distance * (out / math.sqrt(3) + 2 * side / math.sqrt(6)),
        0.5 + distance * (out / math.sqrt(3) - side / math.sqrt(6) + up / math.sqrt(2)),
    )


def _setting(turn: float = 0.0, tilt: float = 0.0, distance: float = 60.0) -> dict[str, float | str]:
    return {"turn_deg": turn, "tilt_deg": tilt, "thick_cm": 12.0, "distance_m": distance}


def _seen(turn: float = 0.0, tilt: float = 0.0, distance: float = 60.0) -> engine.ImpossibleFigures:
    return engine.figures(engine.View(turn_deg=turn, tilt_deg=tilt, thick_cm=12.0, distance_m=distance))


CASES: tuple[Case, ...] = (
    Case(
        key="diagonal",
        unit="cm",
        # Three edges of a cube of one metre, one after another: from corner to opposite corner, 173.2 cm.
        expected=lambda: 100 * math.sqrt(3),
        measured=lambda: 100 * _seen().apart_m,
        tolerance=1e-9,
        sources=(_DIAGONAL, _BEAMS),
        setting=_setting(),
    ),
    Case(
        key="corner",
        unit="°",
        # The axes' pictures stand 120° apart; the beams run back along one and on along the next: 60°.
        expected=lambda: 180.0 - 120.0,
        measured=lambda: _seen().corner_deg,
        # The isometric view is one from infinitely far away; sixty metres off the corner opens by half a degree.
        tolerance=1.0,
        sources=(_ISOMETRIC, _BEAMS),
        setting=_setting(),
    ),
    Case(
        key="behind",
        unit="cm",
        # The second place, right behind: the two ends lie on one line again.
        expected=lambda: 0.0,
        measured=lambda: 100 * _seen(turn=180.0).gap_m,
        tolerance=1e-9,
        sources=(_PERTH, _GREGORY),
        setting=_setting(turn=180.0),
    ),
    Case(
        key="ten",
        unit="cm",
        # Ten degrees to the side: 30.08 cm.
        expected=lambda: 100 * _sight_gap(_eye_at(10.0, 0.0, 60.0)),
        measured=lambda: 100 * _seen(turn=10.0).gap_m,
        tolerance=1e-9,
        sources=(_GREGORY,),
        derived=True,
        setting=_setting(turn=10.0),
    ),
    Case(
        key="near",
        unit="cm",
        # From 4 m, 30° aside and 20° up: 103.9 cm.
        expected=lambda: 100 * _sight_gap(_eye_at(30.0, 20.0, 4.0)),
        measured=lambda: 100 * _seen(30.0, 20.0, 4.0).gap_m,
        tolerance=1e-9,
        sources=(_GREGORY,),
        derived=True,
        setting=_setting(30.0, 20.0, 4.0),
    ),
    Case(
        key="thicker",
        unit="%",
        # The far end is 4.866 m from the eye, the near one 3.134 m: what is nearer looks larger by that ratio.
        expected=lambda: 100 * ((4 + math.sqrt(3) / 2) / (4 - math.sqrt(3) / 2) - 1),
        measured=lambda: 100 * _seen(distance=4.0).thicker,
        tolerance=1e-9,
        sources=(_DIAGONAL,),
        derived=True,
        setting=_setting(distance=4.0),
    ),
)
