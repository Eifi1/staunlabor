"""The drawings of the picture that changes with distance (:mod:`hybrid_image`): two pairs,
each a drawing for afar and one for close by, as lists of filled ellipses, polygons and
strokes. The page's own; no photograph and no real person's face.

A drawing covers the square from −1 to 1, ``x`` to the right and ``y`` down. A tone is the
contrast against the paper's grey: −1 black, 0 the paper, 1 white. What comes later in a
list is painted over what came before; an edge is one point wide. The drawings for afar are
broad patches, since only what is broad outlasts a blur, and paler, so that the lines
win close by; those for close by are lines.
"""

from __future__ import annotations

import math

#: Points along each side of a picture; a power of two, for the transform.
SIDE = 256
#: A stroke's half width in the drawings for close by.
LINE = 0.011

#: ``("oval", cx, cy, rx, ry, tone)``, ``("patch", tone, x1, y1, x2, y2, …)`` (convex, clockwise as seen)
#: or ``("line", half width, tone, x1, y1, x2, y2, …)``.
Shape = tuple[str | float, ...]

_CAT: tuple[Shape, ...] = (
    ("patch", -0.5, -0.62, -0.78, -0.1, -0.42, -0.62, 0.0),
    ("patch", -0.5, 0.62, -0.78, 0.62, 0.0, 0.1, -0.42),
    ("oval", 0.0, 0.12, 0.68, 0.6, -0.5),
    ("oval", -0.28, 0.0, 0.17, 0.13, 0.65),
    ("oval", 0.28, 0.0, 0.17, 0.13, 0.65),
    ("oval", 0.0, 0.42, 0.27, 0.17, 0.35),
    ("oval", 0.0, 0.32, 0.09, 0.06, -0.65),
)


def _wave(cx: float, cy: float, r: float, start: float, sweep: float, half: float, tone: float) -> Shape:
    """An arc as a stroke of twelve straight pieces; angles in degrees, clockwise as seen from the right."""
    turns = [math.radians(start + sweep * i / 12) for i in range(13)]
    return ("line", half, tone, *(v for a in turns for v in (cx + r * math.cos(a), cy + r * math.sin(a))))


def _fish() -> tuple[Shape, ...]:
    """A fish facing left: outline, eye, mouth, gill, tail with rays, fins, rows of scales, and bubbles."""
    ring = [math.radians(10 * i) for i in range(37)]
    dark = -1.0
    shapes: list[Shape] = [
        ("line", LINE * 1.5, dark, *(v for a in ring for v in (-0.2 + 0.6 * math.cos(a), 0.06 + 0.4 * math.sin(a))))
    ]
    for row in range(-3, 4):
        for column in range(6):
            cx, cy = -0.24 + 0.13 * column + 0.065 * (row % 2), 0.06 + 0.095 * row
            if ((cx + 0.14) / 0.56) ** 2 + ((cy - 0.06) / 0.36) ** 2 < 0.9:
                shapes.append(_wave(cx, cy, 0.062, -90, 180, LINE, dark))
    tail = (0.4, 0.06, 0.84, -0.34, 0.74, 0.06, 0.84, 0.46, 0.4, 0.06)
    shapes.append(("line", LINE * 1.5, dark, *tail))
    shapes += [("line", LINE, dark, 0.5, 0.06, 0.76, y) for y in (-0.18, -0.06, 0.06, 0.18, 0.3)]
    for x in (-0.38, -0.24, -0.1, 0.04):
        shapes.append(("line", LINE, dark, x, -0.33, x + 0.12, -0.56))
        shapes.append(("line", LINE, dark, x, 0.45, x + 0.1, 0.62))
    shapes.append(("line", LINE * 1.5, dark, -0.44, -0.33, -0.26, -0.58, 0.18, -0.52, 0.24, -0.22))
    shapes.append(("line", LINE * 1.5, dark, -0.4, 0.44, -0.28, 0.64, 0.14, 0.62, 0.16, 0.4))
    shapes += [_wave(-0.58, -0.04, 0.07, 0, 360, LINE, dark), ("oval", -0.58, -0.04, 0.03, 0.03, dark)]
    shapes += [_wave(-0.62, 0.06, 0.28, -50, 100, LINE * 1.5, dark), _wave(-0.72, 0.13, 0.12, 20, 100, LINE, dark)]
    shapes += [
        _wave(x, y, r, 0, 360, LINE, dark) for x, y, r in ((-0.8, -0.4, 0.06), (-0.7, -0.6, 0.08), (-0.84, -0.78, 0.05))
    ]
    return tuple(shapes)


_LAUGH: tuple[Shape, ...] = (
    ("oval", 0.0, 0.0, 0.7, 0.86, 0.4),
    ("oval", -0.28, -0.24, 0.13, 0.17, -0.65),
    ("oval", 0.28, -0.24, 0.13, 0.17, -0.65),
    ("patch", -0.65, -0.44, 0.2, 0.44, 0.2, 0.34, 0.44, 0.16, 0.6, -0.16, 0.6, -0.34, 0.44),
)


def _scowl() -> tuple[Shape, ...]:
    """A cross face on the same oval: brows drawn together, narrow eyes, a mouth bent down, furrows and hair."""
    dark = -1.0
    ring = [math.radians(10 * i) for i in range(37)]
    shapes: list[Shape] = [
        ("line", LINE * 1.5, dark, *(v for a in ring for v in (0.7 * math.cos(a), 0.86 * math.sin(a))))
    ]
    for side in (-1.0, 1.0):
        shapes.append(("line", LINE * 3, dark, side * 0.5, -0.46, side * 0.12, -0.3))
        shapes.append(("line", LINE * 1.5, dark, side * 0.46, -0.24, side * 0.3, -0.29, side * 0.14, -0.2))
        shapes.append(("line", LINE, dark, side * 0.46, -0.24, side * 0.3, -0.17, side * 0.14, -0.2))
        shapes.append(("oval", side * 0.29, -0.23, 0.04, 0.045, dark))
        shapes.append(("line", LINE, dark, side * 0.05, -0.34, side * 0.06, -0.5))
        shapes.append(("line", LINE, dark, side * 0.17, 0.14, side * 0.36, 0.3, side * 0.42, 0.48))
        shapes.append(("line", LINE, dark, side * 0.3, -0.06, side * 0.44, -0.1))
        shapes += [
            (
                "line",
                LINE,
                dark,
                side * (0.06 + 0.12 * i),
                -0.84 + 0.03 * i * i,
                side * (0.1 + 0.13 * i),
                -0.68 + 0.035 * i * i,
            )
            for i in range(5)
        ]
    shapes.append(("line", LINE * 1.5, dark, -0.04, -0.2, -0.1, 0.08, -0.02, 0.13, 0.08, 0.1))
    shapes.append(_wave(0.0, 0.7, 0.32, 215, 110, LINE * 2, dark))
    shapes += [("line", LINE, dark, -0.4, y, 0.0, y - 0.03, 0.4, y) for y in (-0.56, -0.64)]
    shapes.append(("line", LINE, dark, -0.12, 0.58, 0.0, 0.55, 0.12, 0.58))
    return tuple(shapes)


#: Each pair's drawing for afar and for close by.
PAIRS: dict[str, tuple[tuple[Shape, ...], tuple[Shape, ...]]] = {
    "fish_cat": (_CAT, _fish()),
    "scowl_laugh": (_LAUGH, _scowl()),
}
