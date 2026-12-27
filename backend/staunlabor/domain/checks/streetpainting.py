"""The hole in the pavement, checked: where a standing thing's tip and top are painted, against a teaching text's worked
exercises; the lean and the depth a painting takes on for an eye in the wrong place, against Sedgwick's laws for pictures;
and two derived cases, how wide the pit's far edge is painted and from which depth on its floor is hidden.

The task's references, Wikipedia's "Anamorphosis" and "3D street art", were written from memory: the second is no article
of its own but part of "Street painting", and neither has a number. Read instead: the Math4U teaching text, which has two
worked exercises with numbers, and Sedgwick's report for NASA, whose picture is a wall's; here the wall is the pavement,
and the eye's distance from it its height. The expected values are worked out here from the sources' formulas; what is
measured is what the page shows, the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import anamorphic_floor as engine

_URL_MATH4U = "https://rwp.math4u.vsb.cz/00040_Anamorphosis/en_article.pdf"
_CITE_MATH4U = "Math4U, Real World Problems, “Anamorphosis”"
_URL_SEDGWICK = "https://ntrs.nasa.gov/api/citations/19900013616/downloads/19900013616.pdf"
_CITE_SEDGWICK = "H. A. Sedgwick, “The Effects of Viewpoint on the Virtual Space of Pictures”, NASA, N90-22932"

_CONE = Source(
    cite=f"{_CITE_MATH4U}, exercise 1",
    url=_URL_MATH4U,
    quote="We assume that the eye of an average observer is at a height of 150 cm above the ground. … Therefore, the "
    "ratios of the corresponding sides are equal: x/1 = (x+3)/1.5, 1.5 x = x + 3, from which we get x = 6.",
)
_CYLINDER = Source(
    cite=f"{_CITE_MATH4U}, exercise 6",
    url=_URL_MATH4U,
    quote="What must be the ratio d : v, where d = |S1S| and v = |O1O| (the height of the imaginary cylinder in space), "
    "in order for the spatial illusion to work? … The ratio d : v must be equal to 3 : 1.",
)
_HOMOTHETY = Source(
    cite=f"{_CITE_MATH4U}, §Prism and Cylinder",
    url=_URL_MATH4U,
    quote="there is a similarity relationship between the bottom face and the central projection of the top face, with "
    "the center of similarity at point S1",
)
_SHEAR = Source(
    cite=f"{_CITE_SEDGWICK}, §2.2 and §2.3",
    url=_URL_SEDGWICK,
    quote="This lateral shift in virtual space is thus directly proportional to, but opposite in sign from, the amount "
    "of the viewpoint's displacement; it is also directly proportional to the distance of the point from the picture "
    "plane, and is inversely proportional to the viewpoint's distance from the picture plane (fig. 7). … "
    "tan E' = tan E + tan V",
)
_DEPTH = Source(
    cite=f"{_CITE_SEDGWICK}, §2.1",
    url=_URL_SEDGWICK,
    quote="Thus as we approach the picture, the geometrically specified depths in the picture are compressed "
    "proportionally to the closeness of our approach and as we move away from the picture, depths are expanded "
    "proportionally (fig. 1).",
)
_TRIANGLES = Source(
    cite="Wikipedia, “3D projection”, §Diagram",
    url="https://en.wikipedia.org/wiki/3D_projection#Diagram",
    quote="To determine which screen x-coordinate corresponds to a point at A_x, A_z multiply the point coordinates by: "
    "B_x = A_x · B_z/A_z",
)


def _setting(**change: float | str) -> dict[str, float | str]:
    """The page's pit, seen from the painter's spot, but for ``change``."""
    page: dict[str, float | str] = {"kind": "pit", "size_m": 1.0, "near_m": 2.0, "eye_m": 1.6}
    return {**page, "aside_m": 0.0, "back_m": 0.0, "viewer_m": 1.6, **change}


_CONES = _setting(kind="block", near_m=3.0, eye_m=1.5, viewer_m=1.5)
_CYLINDERS = _setting(kind="block", size_m=0.5, eye_m=1.5, viewer_m=1.5)
_ASIDE = _setting(aside_m=0.8)
_CHILD = _setting(viewer_m=1.2)


def _shown(setting: dict[str, float | str]) -> engine.StreetpaintingFigures:
    return engine.figures(engine.Painting(**setting))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="cone",
        unit="m",
        # x/1 = (x + 3)/1.5: the tip 1 m over a point 3 m away is painted 6 m behind it.
        expected=lambda: 3 * 1.0 / (1.5 - 1.0),
        measured=lambda: _shown(_CONES).front_m or 0.0,
        tolerance=1e-9,
        sources=(_CONE,),
        setting=_CONES,
    ),
    Case(
        key="cylinder",
        unit="",
        # The source's ratio of homothety for an eye three times as high as the thing.
        expected=lambda: 1.5,
        measured=lambda: _shown(_CYLINDERS).stretch,
        tolerance=1e-9,
        sources=(_CYLINDER,),
        setting=_CYLINDERS,
    ),
    Case(
        key="lean",
        unit="°",
        # An upright edge, E = 0, seen from V off: E' = V, and tan V = 0.8/1.6.
        expected=lambda: math.degrees(math.atan(0.8 / 1.6)),
        measured=lambda: _shown(_ASIDE).lean_deg,
        tolerance=1e-9,
        sources=(_SHEAR,),
        setting=_ASIDE,
    ),
    Case(
        key="child",
        unit="m",
        # The eye at three quarters of the height: three quarters of the depth.
        expected=lambda: 1.0 * 1.2 / 1.6,
        measured=lambda: _shown(_CHILD).read_size_m,
        tolerance=1e-9,
        sources=(_DEPTH,),
        setting=_CHILD,
    ),
    Case(
        key="edge",
        unit="m",
        # The floor's far edge, 1.8 m wide and 1 m down, 2.6 m under the eye: 1.8 · 1.6/2.6.
        expected=lambda: 1.8 * 1.6 / 2.6,
        measured=lambda: _shown(_setting()).far_width_m or 0.0,
        tolerance=1e-9,
        sources=(_TRIANGLES, _HOMOTHETY),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="floor",
        unit="m",
        # The line of sight over the front edge falls 1.6 m in 2 m; over the pit's 2 m it falls as much again.
        expected=lambda: 1.6 * 2.0 / 2.0,
        measured=lambda: _shown(_setting(size_m=1.6)).floor_limit_m or 0.0,
        tolerance=1e-9,
        sources=(_TRIANGLES,),
        derived=True,
        setting=_setting(size_m=1.6),
    ),
)
