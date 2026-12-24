"""How wide a hole blurs a picture (the page ``camera``): a face, somebody in front of
it, somebody behind it and lamps far away, taken through a hole with or without glass in
it, and how wide a spot each point of theirs becomes on the sensor.

**The lens** (:func:`image_mm`). A thin lens of focal length ``f`` gathers the light of a
point at the distance ``s`` at ``v = f·s/(s − f)`` behind it; the sensor stands there. A
point at another distance ``d`` meets elsewhere, and its cone, as wide as the hole ``A`` at
the lens, is cut as a disc ``b = A·(v/s)·|d − s|/d`` (Wikipedia, "Circle of confusion",
which calls it exact for a simple paraxial thin lens). ``A = f/N`` with the f-number ``N``.
Measured beside the face that disc is ``A·|d − s|/d``: as wide as the hole itself for what
is endlessly far (H. H. Nasse, *Depth of Field and Bokeh*, Carl Zeiss 2010, page 12).

**No glass** (:func:`ray_blur_mm`). With the glass out, nothing gathers the light: a point
draws the hole, ``b = A·(1 + v/d)`` by similar triangles, the sensor left one focal length
behind the hole. Both are ``A·v·q`` with ``q`` the light's lack of gathering, 1/mm
(:func:`_lack`).

**What counts as sharp** (:func:`limits_m`). A disc up to ``c``: 0.03 mm on a picture of
36 × 24 mm, a convention about looking at a print and no property of nature. From ``c``
follow the hyperfocal distance ``H = f²/(N·c) + f`` and the near and far limit, by rays
alone, as the lens makers' tables have them.

**Diffraction** (:func:`airy_mm`). Even a point in focus is an Airy disc, dark at its edge,
``2.44·λ·v/A`` across, green light taken for all. The two are added as squares
(:func:`blur_mm`), a rule of thumb (Hansma, by Wikipedia, "Depth of field"), so the spot is
smallest where both are alike (:func:`best_number`); without glass and for far things that
is Young's best pinhole, ``√(2.44·f·λ)`` (Wikipedia, "Pinhole camera").

**The telephone** is the same camera six times smaller in every length, lens, sensor and
``c``: about a 1/2.5-inch sensor by Nasse's page 10. At the same f-number its hole is six
times smaller too. ``focal_mm`` and ``sharp_mm`` are given as the large camera has them.

**What it leaves out.** Every fault of a real lens (its sharpest stop is usually wider than
the one reckoned here), the thickness of a real lens and that its two pupils differ, the
colours of light, the sensor's own dots, noise, movement in a long exposure, that a real
blade opening is no circle, and the blur a telephone's portrait mode reckons afterwards.
The people's distances and the first exposure time are chosen for the page.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Green light, mm (Wikipedia, "Pinhole camera": 550 nm), and the Airy disc's width in λ·v/A.
WAVE_MM = 0.55e-3
AIRY = 2.44
#: The large camera's picture, mm, and how many times smaller each camera is.
FRAME_MM = (36.0, 24.0)
SMALLER = {"large": 1.0, "phone": 6.0}
GLASS = ("in", "out")
#: Who stands where, metres: chosen for the page, as is the time that is right at f/1.4.
FRONT_M = 1.2
FACE_M = 2.0
LAMPS_M = 30.0
FIRST_S = 0.001
#: The stops: f/1.4 is the first, f/256 the sixteenth, each with half the light of the one before.
STOPS = (1, 16)


@dataclass(frozen=True)
class Shot:
    camera: str = "large"
    glass: str = "in"
    #: The focal length on the large camera, mm.
    focal_mm: float = 85.0
    #: The stop, counted from f/1.4: the f-number is √2 to this power.
    stop: int = 2
    #: What the lens is set to, and where the person behind stands, metres.
    focus_m: float = 2.0
    back_m: float = 5.0
    #: The widest spot that still counts as sharp, on the large camera, mm.
    sharp_mm: float = 0.03

    def __post_init__(self) -> None:
        if self.camera not in SMALLER:
            raise ValueError(f"the camera is one of {', '.join(SMALLER)}")
        if self.glass not in GLASS:
            raise ValueError("the glass is in or out")
        if isinstance(self.stop, bool) or not isinstance(self.stop, int) or not STOPS[0] <= self.stop <= STOPS[1]:
            raise ValueError(f"the stop is a whole one, {STOPS[0]} to {STOPS[1]}")
        for name, value, least, most in (
            ("the focal length in mm", self.focal_mm, 20, 135),
            ("the focus in metres", self.focus_m, 0.7, 100),
            ("the place behind in metres", self.back_m, 1, 100),
            ("the widest sharp spot in mm", self.sharp_mm, 0.01, 0.1),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is {least} to {most}")


@dataclass(frozen=True)
class Spot:
    """What becomes of a point at one distance."""

    distance_m: float
    #: Where its light meets, mm behind the sensor (below naught: in front); none without glass.
    meets_mm: float | None
    #: Its disc by rays, and with diffraction.
    ray_mm: float
    blur_mm: float


@dataclass(frozen=True)
class CameraFigures:
    #: The camera's own focal length, f-number, hole, distance from hole to sensor and sharp spot.
    focal_mm: float
    number: float
    hole_mm: float
    image_mm: float
    sharp_mm: float
    airy_mm: float
    #: The one in front, the face, the one behind, the lamps.
    spots: tuple[Spot, ...]
    #: By rays, metres: none without glass; ``far_m`` none too where everything beyond is sharp.
    hyperfocal_m: float | None
    near_m: float | None
    far_m: float | None
    #: The f-number at which the one behind is sharpest, and how sharp; none at the focus itself.
    best_number: float | None
    best_mm: float | None
    #: The time that lets in as much light as ``FIRST_S`` at f/1.4, and the share of light in the same time.
    time_s: float
    light: float
    #: The large camera's f-number with the same depth of field.
    equal_number: float


def focal_mm(shot: Shot) -> float:
    """The camera's own focal length: a telephone's is six times shorter for the same picture."""
    return shot.focal_mm / SMALLER[shot.camera]


def number(stop: int) -> float:
    """The f-number: √2 a stop, marked rounded on a lens (5.66 as 5.6)."""
    return math.pow(2.0, stop / 2)


def hole_mm(shot: Shot) -> float:
    return focal_mm(shot) / number(shot.stop)


def image_mm(shot: Shot) -> float:
    """How far behind the hole the sensor stands: where the focus is sharp, or one focal length without glass."""
    f = focal_mm(shot)
    if shot.glass == "out":
        return f
    s = 1000 * shot.focus_m
    return f * s / (s - f)


def _lack(shot: Shot, distance_m: float) -> float:
    """How much the light of a point at ``distance_m`` lacks, or has too much, to meet on the sensor, 1/mm."""
    d = 1000 * distance_m
    if shot.glass == "out":
        return 1 / image_mm(shot) + 1 / d
    return abs(1 / d - 1 / (1000 * shot.focus_m))


def ray_blur_mm(shot: Shot, distance_m: float) -> float:
    """The disc of a point at ``distance_m`` by rays alone."""
    if not distance_m > 0:
        raise ValueError("a point stands in front of the camera")
    return hole_mm(shot) * image_mm(shot) * _lack(shot, distance_m)


def airy_mm(shot: Shot) -> float:
    return AIRY * WAVE_MM * image_mm(shot) / hole_mm(shot)


def blur_mm(shot: Shot, distance_m: float) -> float:
    return math.hypot(ray_blur_mm(shot, distance_m), airy_mm(shot))


def best_number(shot: Shot, distance_m: float) -> tuple[float, float] | None:
    """The f-number that draws a point at ``distance_m`` smallest, and the spot it leaves, mm: the disc by
    rays goes as the hole, the Airy disc as one over it, so their squares' sum is least where they are alike."""
    lack = _lack(shot, distance_m)
    if lack < 1e-12:
        return None
    hole = math.sqrt(AIRY * WAVE_MM / lack)
    return focal_mm(shot) / hole, math.sqrt(2.0) * hole * image_mm(shot) * lack


def limits_m(shot: Shot) -> tuple[float, float, float | None] | None:
    """The hyperfocal distance and the near and far limit of what counts as sharp, by rays, metres."""
    if shot.glass == "out":
        return None
    f, c = focal_mm(shot), shot.sharp_mm / SMALLER[shot.camera]
    s = 1000 * shot.focus_m
    h = f * f / (number(shot.stop) * c) + f
    near = s * (h - f) / (h + s - 2 * f)
    return h / 1000, near / 1000, s * (h - f) / (h - s) / 1000 if s < h else None


def _spot(shot: Shot, distance_m: float) -> Spot:
    meets = None
    if shot.glass == "in":
        f, d = focal_mm(shot), 1000 * distance_m
        meets = f * d / (d - f) - image_mm(shot)
    return Spot(distance_m, meets, ray_blur_mm(shot, distance_m), blur_mm(shot, distance_m))


def figures(shot: Shot) -> CameraFigures:
    limits = limits_m(shot) or (None, None, None)
    best = best_number(shot, shot.back_m) or (None, None)
    smaller = SMALLER[shot.camera]
    doubled = 2.0 ** (shot.stop - 1)
    return CameraFigures(
        focal_mm=focal_mm(shot),
        number=number(shot.stop),
        hole_mm=hole_mm(shot),
        image_mm=image_mm(shot),
        sharp_mm=shot.sharp_mm / smaller,
        airy_mm=airy_mm(shot),
        spots=tuple(_spot(shot, d) for d in (FRONT_M, FACE_M, shot.back_m, LAMPS_M)),
        hyperfocal_m=limits[0],
        near_m=limits[1],
        far_m=limits[2],
        best_number=best[0],
        best_mm=best[1],
        time_s=FIRST_S * doubled,
        light=1 / doubled,
        equal_number=number(shot.stop) * smaller,
    )
