"""When an eye sees sharply (the page ``eye``): where the light of a book
and of a mountain comes together in an eye, and how wide a blur it leaves on the
retina where it does not meet there.

**The eye** (:func:`refraction_d`). Emsley's reduced eye: cornea and lens as one
surface of 60 dioptres, 1.67 mm behind the cornea, the inside of index 4/3, the
retina 22.22 mm further back, where parallel light then meets (course notes after
Emsley, *Visual Optics*, 1955). An eyeball ``extra_mm`` longer keeps its 60
dioptres, but its retina asks for ``n/L`` of them: the difference
``K = n/L − P`` is the eye's refraction, below naught for a short-sighted one.

**Vergence** (:func:`arriving_d`). Light from a point ``d`` metres away arrives
with ``−1/d`` dioptres; a glass adds its own ``F``, and over the 12 mm from the
glass to the eye ``W`` becomes ``W/(1 − t·W)`` (Wikipedia, "Vertex distance").

**Accommodation** (:func:`amplitude_d`, :func:`figures`). The lens can add up to
``18.5 − 0.3·age`` dioptres, Hofstetter's average of 1950, and never take any
away. It adds what the thing looked at asks for, ``K − V``, as far as it can.

**Blur** (:func:`_seen`). What is missing, ``ΔD``, times the pupil's width is the
angle of the disc a point of light becomes (Strasburger, Bach and Heinrich 2018);
on the retina ``p·L·ΔD/n`` (derived, similar triangles). The acuity left is
Blendowske's ``1/(1 + ΔD²)``, fitted to eyes with pupils of 2 to 5 mm; outside
that it is not given.

**The lens** (:func:`lens_shape`). Its radii and thickness are measurements on 22
people of 30 to 40 (Xiang and others 2021) at 0 and 6 dioptres, the curvatures
``1/R`` taken as straight lines between and beyond, since a surface's power
goes as its curvature. They are for the drawing: the focus above is reckoned
without them.

**What it leaves out.** Diffraction and the eye's own aberrations, so that a sharp
point is a point here; astigmatism; a cornea or a lens too strong or too weak,
the other way to be short- or long-sighted; that the pupil narrows for a near
thing; the depth of focus in Hofstetter's average, which was measured by what
people called sharp: instruments find much less, 2.5 to 3.3 dioptres
at 40 (Anderson and others 2008, by which of their two fits).
Distances are counted from the cornea, where the model's surface stands 1.67 mm
behind it. No advice for anybody's eyes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Emsley's reduced eye: its power, the index inside, the surface's place behind
#: the cornea; from the first two the length at which parallel light meets.
POWER_D = 60.0
INDEX = 4 / 3
SURFACE_MM = 1.67
LENGTH_MM = 1000 * INDEX / POWER_D
#: The glass's distance from the cornea.
VERTEX_M = 0.012
#: Less than this is not seen as blur (Strasburger and others: below a quarter
#: of a dioptre other faults of the eye count for more).
SHARP_D = 0.25
#: The pupils Blendowske's acuities were measured with.
ACUITY_PUPILS_MM = (2.0, 5.0)
#: The moon's width in the sky, minutes of arc: 3474 km at 384 400 km.
MOON_ARCMIN = 60 * math.degrees(3474 / 384_400)
#: The lens: front radius, back radius and thickness, mm, at 0 and at 6 dioptres.
LENS_FAR = (11.02, 6.00, 3.85)
LENS_NEAR = (8.38, 5.49, 4.03)
LENS_NEAR_D = 6.0
#: Glasses are ground in steps of so many dioptres, and here no stronger than that.
GLASS_STEP_D = 0.25
MOST_GLASS_D = 12.0

BOOK = "book"
MOUNTAIN = "mountain"


@dataclass(frozen=True)
class Eye:
    #: How much longer than Emsley's the eyeball is; below naught, shorter.
    extra_mm: float = 1.5
    age: float = 30.0
    #: The glass before the eye, dioptres; naught for none.
    glass_d: float = 0.0
    #: How far the book is held.
    book_m: float = 0.25
    pupil_mm: float = 4.0
    #: What the eye looks at: "book" or "mountain".
    looks_at: str = BOOK

    def __post_init__(self) -> None:
        if not (math.isfinite(self.extra_mm) and -2 <= self.extra_mm <= 4):
            raise ValueError("the eyeball is 2 mm shorter to 4 mm longer")
        if not (math.isfinite(self.age) and 10 <= self.age <= 80):
            raise ValueError("the age is 10 to 80 years")
        if not (math.isfinite(self.glass_d) and abs(self.glass_d) <= MOST_GLASS_D):
            raise ValueError(f"the glass has -{MOST_GLASS_D:g} to {MOST_GLASS_D:g} dioptres")
        if not (math.isfinite(self.book_m) and 0.07 <= self.book_m <= 2):
            raise ValueError("the book is held at 0.07 to 2 m")
        if not (math.isfinite(self.pupil_mm) and 1 <= self.pupil_mm <= 8):
            raise ValueError("the pupil is 1 to 8 mm wide")
        if self.looks_at not in (BOOK, MOUNTAIN):
            raise ValueError("the eye looks at the book or at the mountain")


def refraction_d(extra_mm: float) -> float:
    """``n/L − P``, written ``−P·x/(L₀ + x)`` so that it is naught where the eye fits."""
    return 0.0 if extra_mm == 0 else -POWER_D * extra_mm / (LENGTH_MM + extra_mm)


def amplitude_d(age: float) -> float:
    """What the lens can add at an age: Hofstetter's average, never below naught."""
    return max(0.0, 18.5 - 0.3 * age)


def _at_eye(at_glass_d: float) -> float:
    """The vergence behind the glass, carried on to the eye."""
    return at_glass_d / (1 - VERTEX_M * at_glass_d)


def at_glass_d(at_eye_d: float) -> float:
    """The same way back: what must leave the glass to arrive so."""
    return at_eye_d / (1 + VERTEX_M * at_eye_d)


def arriving_d(distance_m: float | None, glass_d: float) -> float:
    """The vergence of light at the eye from a point so far away (None: from as
    good as infinitely far), through the glass."""
    from_there = 0.0 if distance_m is None else -1 / (distance_m - VERTEX_M)
    return _at_eye(from_there + glass_d)


def lens_shape(used_d: float) -> tuple[float, float, float]:
    """The lens's front and back radius and its thickness, mm, with so much added."""
    share = used_d / LENS_NEAR_D
    front, back = (
        1 / (1 / far + share * (1 / near - 1 / far)) for far, near in zip(LENS_FAR[:2], LENS_NEAR[:2], strict=True)
    )
    return front, back, LENS_FAR[2] + share * (LENS_NEAR[2] - LENS_FAR[2])


@dataclass(frozen=True)
class Seen:
    #: What is missing for a sharp picture, dioptres: above naught the light would
    #: meet behind the retina, below naught it meets before it.
    missing_d: float
    #: How far behind the model's surface it meets.
    focus_mm: float
    #: The disc a point of light becomes: its angle, and its width on the retina.
    blur_arcmin: float
    spot_mm: float
    #: The acuity left of the best; None for a pupil it was not measured with.
    acuity: float | None


def _seen(e: Eye, distance_m: float | None, used_d: float) -> Seen:
    arriving = arriving_d(distance_m, e.glass_d)
    missing = refraction_d(e.extra_mm) - arriving - used_d
    angle = e.pupil_mm / 1000 * abs(missing)
    low, high = ACUITY_PUPILS_MM
    return Seen(
        missing_d=missing,
        focus_mm=1000 * INDEX / (POWER_D + used_d + arriving),
        blur_arcmin=60 * math.degrees(angle),
        spot_mm=angle * (LENGTH_MM + e.extra_mm) / INDEX,
        acuity=1 / (1 + missing * missing) if low <= e.pupil_mm <= high else None,
    )


def look(e: Eye, used_d: float) -> tuple[Seen, Seen]:
    """The book and the mountain, seen with so much accommodation."""
    if not (math.isfinite(used_d) and used_d >= 0):
        raise ValueError("a lens only adds dioptres")
    return _seen(e, e.book_m, used_d), _seen(e, None, used_d)


def used_d(e: Eye) -> float:
    """What the lens adds for the thing looked at: what it asks for, as far as it goes."""
    asked = refraction_d(e.extra_mm) - arriving_d(e.book_m if e.looks_at == BOOK else None, e.glass_d)
    return min(max(asked, 0.0), amplitude_d(e.age))


def window_d(e: Eye) -> tuple[float, float]:
    """The eye's window: ``1/d`` of the farthest and of the nearest it sees sharply
    through its glass. Below naught lies beyond infinity, where nothing is."""
    relaxed = refraction_d(e.extra_mm)
    far, near = (0.0 - _at_eye(at_glass_d(k) - e.glass_d) for k in (relaxed, relaxed - amplitude_d(e.age)))
    return far, near


def reach_m(e: Eye) -> tuple[float | None, float | None]:
    """The nearest and the farthest the eye sees sharply, metres. A farthest of
    None: as far as one likes; a nearest of None: nothing is sharp. A quarter of a
    dioptre is let pass, so beyond 4 m far is far."""
    far, near = window_d(e)
    return None if near < -SHARP_D else 1 / max(near, SHARP_D), None if far < SHARP_D else 1 / far


def fitted_d(e: Eye) -> float:
    """The glass for the thing looked at, in quarter dioptres: for the mountain the
    one the relaxed eye needs; for the book as much more as the lens cannot add."""
    relaxed = refraction_d(e.extra_mm)
    steps = math.floor(at_glass_d(relaxed) / GLASS_STEP_D + 0.5)
    if e.looks_at == BOOK:
        reading = at_glass_d(relaxed - amplitude_d(e.age)) + 1 / (e.book_m - VERTEX_M)
        steps = max(steps, math.ceil(reading / GLASS_STEP_D))
    return min(max(GLASS_STEP_D * steps, -MOST_GLASS_D), MOST_GLASS_D)


@dataclass(frozen=True)
class EyeFigures:
    #: K, and what the lens can add and adds.
    refraction_d: float
    amplitude_d: float
    used_d: float
    near_m: float | None
    far_m: float | None
    #: The glass that would do.
    fitted_d: float
    #: The lens's front radius.
    front_mm: float
    book: Seen
    mountain: Seen


def figures(e: Eye) -> EyeFigures:
    """The page's numbers for ``e``."""
    used = used_d(e)
    near, far = reach_m(e)
    book, mountain = look(e, used)
    return EyeFigures(
        refraction_d=refraction_d(e.extra_mm),
        amplitude_d=amplitude_d(e.age),
        used_d=used,
        near_m=near,
        far_m=far,
        fitted_d=fitted_d(e),
        front_mm=lens_shape(used)[0],
        book=book,
        mountain=mountain,
    )


#: The eyes the trick's chart sets side by side, all thirty years old: one that
#: fits, the page's short-sighted one without and with its glass, a long-sighted one.
def _company() -> dict[str, Eye]:
    short = Eye(looks_at=MOUNTAIN)
    return {
        "fits": replace(short, extra_mm=0.0),
        "short": short,
        "glasses": replace(short, glass_d=fitted_d(short)),
        "long": replace(short, extra_mm=-1.0),
    }


COMPANY: dict[str, Eye] = _company()
