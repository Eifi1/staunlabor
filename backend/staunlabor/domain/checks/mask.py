"""The hollow face, checked: where the mask's nose appears in the true picture,
the hollow mask's picture from one side that is the raised face's from the
other, the face turned twice as far as the visitor walks, the same from the
true picture close up, and the shading that a lamp below turns into a lamp
above.

What is measured is what the page computes through its port
(``simulate/mask.ts``): a point's true picture, :func:`perspective_picture`;
the picture from far off, :func:`parallel_picture`; the face's turn the eye
reads, :func:`seen`; each cell's brightness, :func:`normals` and
:func:`brightness`. The expected values are the sources' statements, or
worked here by hand from the rotation and the projections, never through the
engine's own least squares.

The sources were fetched on 2026-12-13: Wikipedia's articles from their
wikitext, Gregory's paper and Bach's page as published, the two abstracts from
PubMed.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hollow_face as engine

_PINHOLE = Source(
    cite="Wikipedia, “Pinhole camera model”, §Formulation and §Rotated image and the virtual image plane",
    url="https://en.wikipedia.org/wiki/Pinhole_camera_model",
    quote="the relative size of projected objects depends on their distance to the focal point … In both cases, the "
    "resulting mapping from 3D coordinates to 2D image coordinates is given by the expression above, but without the "
    "negation, thus (y_1, y_2) = (f / x_3) (x_1, x_2)",
)
_ROTATION = Source(
    cite="Wikipedia, “Rotation matrix”, §Basic 3D rotations",
    url="https://en.wikipedia.org/wiki/Rotation_matrix",
    quote="The following three basic rotation matrices rotate vectors by an angle θ about the x-, y-, or z-axis, in "
    "three dimensions, using the right-hand rule—which codifies their alternating signs. … R_y(θ) = [cos θ, 0, sin θ; "
    "0, 1, 0; −sin θ, 0, cos θ]",
)
_ORTHOGRAPHIC = Source(
    cite="Wikipedia, “Orthographic projection”, §Geometry",
    url="https://en.wikipedia.org/wiki/Orthographic_projection",
    quote="A simple orthographic projection onto the plane z = 0 can be defined by the following matrix … For each "
    "point v = (v_x, v_y, v_z), the transformed point Pv would be … (v_x, v_y, 0)",
)
_BACH_AMBIGUOUS = Source(
    cite="M. Bach, “Rotating face mask”, Optical Illusions & Visual Phenomena, §Comments",
    url="https://michaelbach.de/ot/fcs-hollowFace/",
    quote="The hollow face is a case in point: if we cannot rely on shadows (and in the computer images above, we "
    "have, of course, different lighting conditions than in your room), there is nothing that can tell us if the "
    "face is really hollow or normal.",
)
_CONVEXITY = Source(
    cite="H. Hill & A. Johnston, “The hollow-face illusion: object-specific knowledge, general assumptions or "
    "properties of the stimulus?”, Perception 36 (2007) 199, abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/17402664/",
    quote="There was no difference between perspective and orthographic projection. … We argue that the illusion "
    "arises owing to a convexity preference when the raw data have ambiguous interpretations.",
)
_GREGORY = Source(
    cite="R. L. Gregory, “Knowledge in perception and illusion”, Phil. Trans. R. Soc. Lond. B 352 (1997) 1121, §2",
    url="https://www.richardgregory.org/papers/knowl_illusion/knowledge-in-perception.htm",
    quote="If the mask is rotated, or the observer moves, it appears to rotate in the opposite to normal direction, "
    "at twice the speed; because distances are reversed motion parallax becomes effectively reversed.",
)
_TWICE = Source(
    cite="Wikipedia, “Hollow-Face illusion”",
    url="https://en.wikipedia.org/wiki/Hollow-Face_illusion",
    quote="a hollow face can appear to move its eyes faster than the viewer: looking forward when the viewer is "
    "directly ahead, but looking at an extreme angle when the viewer is only at a moderate angle. … Keen observers "
    "will note that the head doesn't actually follow them, but appears to turn twice as fast around its center than "
    "they do themselves.",
)
_LIT_FROM_BELOW = Source(
    cite="Wikipedia, “Hollow-Face illusion”",
    url="https://en.wikipedia.org/wiki/Hollow-Face_illusion",
    quote="The illusion can be reinforced even more if a concave face is lit from below, as this will reverse the "
    "shading cues, making them closer to those of a convex face lit from above.",
)
_BACH_LIGHT = Source(
    cite="M. Bach, “Rotating face mask”, Optical Illusions & Visual Phenomena, §Comments",
    url="https://michaelbach.de/ot/fcs-hollowFace/",
    quote="Positive and negative versions of the mask only differ in the position of the assumed light source",
)
_LAMBERT = Source(
    cite="Wikipedia, “Lambertian reflectance”, §Use in computer graphics",
    url="https://en.wikipedia.org/wiki/Lambertian_reflectance",
    quote="The reflection is calculated by taking the dot product of the surface's unit normal vector, N, and a "
    "normalized light-direction vector, L, pointing from the surface to the light source.",
)
_PAPATHOMAS = Source(
    cite="T. V. Papathomas, “Art pieces that ‘move’ in our minds — an explanation of illusory motion based on depth "
    "reversal”, Spatial Vision 21 (2007) 79, abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/18073052/",
    quote="Certain art forms, such as … hollow masks, appear to move vividly as viewers move in front of them, even "
    "though they are stationary. This illusory motion is accompanied by a perceived reversal of depth, where physical "
    "convex and concave surfaces are falsely seen as concave and convex, respectively.",
)

#: The page's eye, 2 m from the mask, and the visitor 20° to the right.
_PAGE = engine.Mask()
_VIEW_DEG = 20.0
#: The page's nearest eye, 1 m, and the arc's end.
_NEAR = engine.Mask(distance_m=1.0)


def _nose_tip_by_hand(view_deg: float, distance_m: float) -> float:
    """The hollow mask's nose tip, ``(0, y, −z_t)``, in the true picture, mm
    on a pane 1 m before the eye. Seen from ``θ``, the world is turned by
    ``R_y(−θ)``, which puts the eye on the axis at ``D``: the tip goes to
    ``x' = z_t·sin θ``, ``z' = −z_t·cos θ``, ``D − z' = D + z_t·cos θ`` before
    the eye, so the pinhole's ``f·x'/(D − z')``."""
    _, _, tip = engine.point_at(*engine.NOSE_TIP)
    theta = math.radians(view_deg)
    return 1000 * 1.0 * tip * math.sin(theta) / (distance_m + tip * math.cos(theta))


def _nose_tip_measured(view_deg: float, distance_m: float) -> float:
    tip = engine.hollow(engine.point_at(*engine.NOSE_TIP))
    return 1000 * engine.perspective_picture(tip, math.radians(view_deg), distance_m)[0]


def _reversal_mm(view_deg: float) -> float:
    """The largest distance between the hollow mask's picture from far off at
    ``θ`` and the raised face's at ``−θ``, over every grid point, mm."""
    theta = math.radians(view_deg)
    most = 0.0
    for p in engine.mesh():
        a = engine.parallel_picture(engine.hollow(p), theta)
        b = engine.parallel_picture(p, -theta)
        most = max(most, math.hypot(a[0] - b[0], a[1] - b[1]))
    return 1000 * most


def _shading_gap() -> float:
    """The largest difference over the cells between the mask's brightness
    lit from above and the raised face's lit from below."""
    above = engine.light_direction("above")
    below = engine.light_direction("below")
    inside = engine.normals(engine.shown(True))
    outside = engine.normals(engine.shown(False))
    return max(
        abs(engine.brightness(n, above) - engine.brightness(m, below)) for n, m in zip(inside, outside, strict=True)
    )


def _setting(mask: engine.Mask, view_deg: float, light: str | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the visitor's place, the eye's
    distance, the mask's side, and the lamp if the case names one."""
    out: dict[str, float | str] = {
        "view_deg": view_deg,
        "distance_m": mask.distance_m,
        "side": "hollow" if mask.hollow else "raised",
    }
    if light is not None:
        out["light"] = light
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="picture",
        unit="mm",
        expected=lambda: _nose_tip_by_hand(_VIEW_DEG, _PAGE.distance_m),
        measured=lambda: _nose_tip_measured(_VIEW_DEG, _PAGE.distance_m),
        # The same quotient by two routes: rounding only.
        tolerance=1e-12,
        sources=(_PINHOLE, _ROTATION),
        setting=_setting(_PAGE, _VIEW_DEG),
    ),
    Case(
        key="reversal",
        unit="mm",
        expected=lambda: 0.0,
        measured=lambda: _reversal_mm(25.0),
        # x·cos θ − (−z)·sin θ against x·cos(−θ) − z·sin(−θ): the same
        # products, exactly; nothing to allow but a last bit.
        tolerance=1e-15,
        sources=(_ORTHOGRAPHIC, _ROTATION, _BACH_AMBIGUOUS, _CONVEXITY),
        derived=True,
        setting=_setting(_PAGE, 25.0),
    ),
    Case(
        key="twice",
        unit="°",
        expected=lambda: 2 * 15.0,
        measured=lambda: engine.seen(_PAGE, 15.0).parallel_deg,
        # Two linear equations solved and an arctangent: rounding only.
        tolerance=1e-12,
        sources=(_GREGORY, _TWICE, _PAPATHOMAS),
        setting=_setting(_PAGE, 15.0),
    ),
    Case(
        key="perspective",
        unit="°",
        expected=lambda: 2 * engine.ARC_DEG,
        measured=lambda: engine.seen(_NEAR, engine.ARC_DEG).apparent_deg,
        # The true picture from 1 m is no raised face's exactly: the turn read
        # from it is 0.06° short of 70°; a tenth of a degree is allowed.
        tolerance=0.1 / 70,
        sources=(_CONVEXITY, _PINHOLE),
        derived=True,
        setting=_setting(_NEAR, engine.ARC_DEG),
    ),
    Case(
        key="shading",
        unit="",
        expected=lambda: 0.0,
        measured=_shading_gap,
        # (−n_x)·L_x + (−n_y)·L_y + n_z·L_z against n_x·(−L_x) + …: the same
        # products, exactly.
        tolerance=1e-15,
        sources=(_LIT_FROM_BELOW, _BACH_LIGHT, _LAMBERT),
        derived=True,
        setting=_setting(_PAGE, _VIEW_DEG, light="above"),
    ),
)
