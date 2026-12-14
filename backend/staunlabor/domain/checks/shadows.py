"""The coloured shadows, checked: sRGB's curve on a dimmed lamp, the lit wall
the screen's white, the yellow shadow's brightness the sum of the red's and the
green's, the chromaticity of a mixture by the CIE's formula as a lamp is dimmed,
and a shadow's edge and its half-shadow by similar triangles.

What is measured is what the page computes through its port
(``simulate/shadows.ts``): :func:`light` at a tapped point of the wall, through
:func:`on_screen`, :func:`tristimulus` and :func:`chromaticity`; the shadow's
edges are found here by bisecting :func:`blocked` along the wall, never read
from the engine's :func:`span` or :func:`penumbra_m`. The expected values are
the sources' formulas and numbers, worked by hand.

The sources were fetched on 2026-12-14 from Wikipedia's REST interface, as
rendered: "sRGB", "Additive color", "Grassmann's laws (color science)",
"CIE 1931 color space", "Pinhole camera model", "Shadow" and "Umbra, penumbra
and antumbra".
"""

from __future__ import annotations

import dataclasses
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import coloured_shadows as engine

_CURVE = Source(
    cite="Wikipedia, “sRGB”, §Definition, “Transfer function (“gamma”)”",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="The inverse OETF as defined in the IEC standard is not used for EOTF: R′ = 12.92 R, R ≤ 0.0031308; "
    "(1.055) R^{1/2.4} − 0.055, R > 0.0031308",
)
_PRIMARIES = Source(
    cite="Wikipedia, “sRGB”, §Primaries, table “CIE values of sRGB primaries”",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="Red Green Blue White point; x 0.6400 0.3000 0.1500 0.3127; y 0.3300 0.6000 0.0600 0.3290; "
    "Y 0.2126 0.7152 0.0722 1.0000 … The sRGB standard defines the chromaticities of the red, green, and blue "
    "primaries, the colors where one of the three channels is nonzero and the other two are zero.",
)
_ADDITIVE = Source(
    cite="Wikipedia, “Additive color”, the lead figure’s caption",
    url="https://en.wikipedia.org/wiki/Additive_color",
    quote="Red, green, and blue lights combining by reflecting from a white wall: secondary colors yellow, cyan, and "
    "magenta are found at the intersections of red and green, green and blue, and blue and red. The intersection of "
    "all three primary colors together yields white.",
)
_ABNEY = Source(
    cite="Wikipedia, “Grassmann's laws (color science)”, §Modern interpretation, “Fourth law”",
    url="https://en.wikipedia.org/wiki/Grassmann%27s_laws_(color_science)",
    quote="The intensity of a mixture of lights is the sum of the intensities of the components. This is also known "
    "as Abney's law.",
)
_MIXING = Source(
    cite="Wikipedia, “CIE 1931 color space”, §Color mixing in CIE xyY",
    url="https://en.wikipedia.org/wiki/CIE_1931_color_space",
    quote="When two or more colors are additively mixed, the x and y chromaticity coordinates of the resulting color "
    "(x_mix, y_mix) may be calculated from the chromaticities of the mixture components (x1, y1; x2, y2; ...; xn, yn) "
    "and their corresponding luminances (L1, L2, ..., Ln) with the following formulas: "
    "x_mix = (x1/y1·L1 + x2/y2·L2 + … + xn/yn·Ln)/(L1/y1 + L2/y2 + … + Ln/yn), "
    "y_mix = (L1 + L2 + … + Ln)/(L1/y1 + L2/y2 + … + Ln/yn)",
)
_PINHOLE = Source(
    cite="Wikipedia, “Pinhole camera model”, §Formulation and §Rotated image and the virtual image plane",
    url="https://en.wikipedia.org/wiki/Pinhole_camera_model",
    quote="In both cases, the resulting mapping from 3D coordinates to 2D image coordinates is given by the "
    "expression above, but without the negation, thus (y_1, y_2) = (f / x_3) (x_1, x_2)",
)
_BLURRED = Source(
    cite="Wikipedia, “Shadow”, §Umbra, penumbra and antumbra",
    url="https://en.wikipedia.org/wiki/Shadow",
    quote='A point source of light casts only a simple shadow, called an "umbra". For a non-point or "extended" '
    "source of light, the shadow is divided into the umbra, penumbra, and antumbra. The wider the light source, the "
    "more blurred the shadow becomes.",
)
_PENUMBRA = Source(
    cite="Wikipedia, “Umbra, penumbra and antumbra”, §Penumbra",
    url="https://en.wikipedia.org/wiki/Umbra,_penumbra_and_antumbra",
    quote="The penumbra (from Latin paene 'almost, nearly' and umbra 'shadow') is the region in which only a portion "
    "of the light source is obscured by the occluding body",
)

#: The table's primaries, ``(x, y, Y)``, red, green, blue, and the white's ``x``.
_TABLE = ((0.6400, 0.3300, 0.2126), (0.3000, 0.6000, 0.7152), (0.1500, 0.0600, 0.0722))
_WHITE_X = 0.3127

_PAGE = engine.Scene()
#: The colour cases: the rod a metre before the wall, so the lamps' three
#: shadows lie apart; the blue lamp's shadow alone round the rod's middle cast
#: from it, where the page's reader taps.
_ROD_M = 1.0
_ROD = dataclasses.replace(_PAGE, shape="rod", object_distance_m=_ROD_M)
_BLUE = 2
_YELLOW_X = engine.cast(_ROD.blue, _ROD_M, 0.0, engine.LAMP_HEIGHT_M)[0]
#: A point on the lit wall, clear of every shadow.
_LIT = (0.3, 1.38)
#: The penumbra case's lamps, 5 cm across: a half-shadow 5 cm wide with a full
#: shadow 3 cm wide inside.
_WIDE_LAMP_M = 0.05


def _dimmed(scene: engine.Scene, index: int, brightness: float) -> engine.Scene:
    name = engine.LAMPS[index]
    return dataclasses.replace(scene, **{name: dataclasses.replace(scene.lamps[index], brightness=brightness)})


def _curve(c: float) -> float:
    """The source's encoding, written out."""
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def _mix_x(luminances: tuple[float, float, float]) -> float:
    """``x_mix`` by the CIE's formula from the table's ``x, y`` and the lamps'
    luminances ``L``."""
    top = sum(x / y * lum for (x, y, _), lum in zip(_TABLE, luminances, strict=True))
    bottom = sum(lum / y for (_, y, _), lum in zip(_TABLE, luminances, strict=True))
    return top / bottom


def _x(rgb: tuple[float, float, float]) -> float:
    """A patch's chromaticity ``x`` as the page shows it (black has none)."""
    xy = engine.chromaticity(rgb)
    return xy[0] if xy else 0.0


def _bisect(found: Callable[[float], bool], outside: float, inside: float) -> float:
    """Where along the wall ``found`` turns true, between a point where it is
    false and one where it is true, to a picometre."""
    for _ in range(80):
        middle = (outside + inside) / 2
        if found(middle):
            inside = middle
        else:
            outside = middle
    return (outside + inside) / 2


def _edge(scene: engine.Scene, share: float) -> float:
    """Where, going right along the wall at the lamps' height, the blue lamp's
    light is hidden by at least ``share`` (or by more than none): from the lit
    wall left of the rod's shadow to the shadow's middle."""
    lamp = scene.blue

    def hidden(x: float) -> bool:
        b = engine.blocked(scene, _BLUE, x, engine.LAMP_HEIGHT_M)
        return b > 0 if share == 0 else b >= share

    # The rod's middle cast from the lamp's: inside the full shadow.
    middle = lamp.x_m + (scene.object_x_m - lamp.x_m) * lamp.distance_m / (lamp.distance_m - scene.object_distance_m)
    return _bisect(hidden, middle - 0.15, middle)


def _edge_hand() -> float:
    """The rod's left side cast from the blue lamp's middle onto the wall:
    ``y = (f/x₃)·x`` with the lamp at the origin, the rod ``L − d`` and the
    wall ``L`` before it."""
    lamp = _ROD.blue
    side = _ROD.object_x_m + engine.ROD[0][0]
    return lamp.x_m + lamp.distance_m / (lamp.distance_m - _ROD_M) * (side - lamp.x_m)


def _setting(scene: engine.Scene, point: tuple[float, float]) -> dict[str, float | str]:
    return {
        "shape": scene.shape,
        "object_distance_m": scene.object_distance_m,
        "lamp_m": scene.lamp_m,
        "red": scene.red.brightness,
        "green": scene.green.brightness,
        "blue": scene.blue.brightness,
        "x_m": point[0],
        "z_m": point[1],
    }


_HALF_GREEN = _dimmed(_PAGE, 1, 0.5)
_QUARTER_GREEN = _dimmed(_ROD, 1, 0.25)
_WIDE = dataclasses.replace(_ROD, lamp_m=_WIDE_LAMP_M)
_AT_YELLOW = (_YELLOW_X, engine.LAMP_HEIGHT_M)

CASES: tuple[Case, ...] = (
    Case(
        key="curve",
        unit="",
        expected=lambda: _curve(0.5),
        measured=lambda: engine.on_screen(engine.light(_HALF_GREEN, *_LIT))[1],
        tolerance=1e-12,
        sources=(_CURVE,),
        setting=_setting(_HALF_GREEN, _LIT),
    ),
    Case(
        key="white",
        unit="",
        expected=lambda: _WHITE_X,
        measured=lambda: _x(engine.light(_PAGE, *_LIT)),
        # The standard's matrix has four digits; its white lands at 0.31272.
        tolerance=2e-4,
        sources=(_ADDITIVE, _PRIMARIES),
        setting=_setting(_PAGE, _LIT),
    ),
    Case(
        key="luminance",
        unit="",
        expected=lambda: _TABLE[0][2] + _TABLE[1][2],
        measured=lambda: engine.tristimulus(engine.light(_ROD, *_AT_YELLOW))[1],
        tolerance=1e-12,
        sources=(_ADDITIVE, _ABNEY, _PRIMARIES),
        setting=_setting(_ROD, _AT_YELLOW),
    ),
    Case(
        key="orange",
        unit="",
        expected=lambda: _mix_x((_TABLE[0][2], 0.25 * _TABLE[1][2], 0.0)),
        measured=lambda: _x(engine.light(_QUARTER_GREEN, *_AT_YELLOW)),
        # The table's x and y have four digits, the matrix too: 1·10⁻⁴ apart.
        tolerance=5e-4,
        sources=(_MIXING, _PRIMARIES),
        setting=_setting(_QUARTER_GREEN, _AT_YELLOW),
    ),
    Case(
        key="position",
        unit="m",
        expected=_edge_hand,
        measured=lambda: _edge(_ROD, 0.5),
        # Bisected to a picometre; the half-light point of a round lamp's
        # half-shadow is the edge cast from its middle, by symmetry.
        tolerance=1e-9,
        sources=(_PINHOLE,),
        derived=True,
        setting=_setting(_ROD, (_edge_hand(), engine.LAMP_HEIGHT_M)),
    ),
    Case(
        key="penumbra",
        unit="m",
        expected=lambda: _WIDE_LAMP_M * _ROD_M / (_WIDE.blue.distance_m - _ROD_M),
        measured=lambda: _edge(_WIDE, 1.0) - _edge(_WIDE, 0.0),
        tolerance=1e-9,
        sources=(_BLURRED, _PENUMBRA, _PINHOLE),
        derived=True,
        setting=_setting(_WIDE, (_edge_hand(), engine.LAMP_HEIGHT_M)),
    ),
)
