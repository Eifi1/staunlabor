"""Two lenses and the moon: what a telescope makes larger, and what it cannot.

A telescope of two lenses (the page ``telescope``). The first one, the objective,
throws a small picture of the moon into the tube, upside down. The second, the
eyepiece, is a magnifying glass through which the eye looks at that picture.

**The lenses** (:func:`trace`). Thin lenses, rays close to the axis: a lens bends
a ray by its height over its focal length. A bundle of parallel rays at the angle
``a`` leaves the telescope as a bundle of parallel rays at ``M·a`` with
``M = −f₁/f₂`` (Wikipedia, "Magnification"; OpenStax, *University Physics* 3, 2.8).
With a converging eyepiece (Kepler) the tube is ``f₁ + f₂`` long and the picture
upside down; with a diverging one (Galilei) it is ``f₁ − |f₂|`` long and the
picture upright.

**What the eye gets.** The light leaves through the exit pupil, ``D/|M|`` wide for
an objective ``D`` wide. What is wider than the eye's own pupil is lost, so the
telescope gathers ``(min(D, |M|·p)/p)²`` times the naked eye's light and spreads it
over ``M²`` times the area: a surface like the moon's never looks brighter than
without it (derived).

**The field.** Kepler's eyepiece is taken to show 50° (assumed; eyepieces range from
30° to 110°), so ``50°/|M|`` of the sky. Behind Galilei's the bundles run apart and
soon pass the eye by: the field, to the place where half the light is lost, is
``max(p, D/M)/L`` of the sky (derived: the exit pupil lies ``L/M`` before the
eyepiece, inside the tube; the eye still and close to the glass), and it too never
shows more than 50°.

**The limit.** Light bends at the objective's rim: two points closer than
``1.22·λ/D`` run together (Rayleigh's criterion, in green light of 550 nm). The eye
separates one minute of arc. So the finest detail seen is the larger of ``1.22·λ/D``
and ``1′/|M|``: magnifying helps until the two are equal, at ``D/2.3 mm``, and shows
nothing new beyond. The practical rule allows more, twice the objective's width in
millimetres, where that finest detail stands 4.6′ wide before the eye; beyond it the
page calls a magnification empty.

**What it leaves out.** The lenses' colour fringes and other faults, which kept
Galilei's and Kepler's telescopes far from this limit; the air's shimmer; what the
glass reflects and absorbs; how contrast changes what an eye can tell apart
(Rayleigh's rule is for two equal points of light, not for craters). Angles are
taken as small throughout, also for the wide picture in the eyepiece. Never point
such a telescope at the sun; the page quotes NASA for it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The moon's diameter and mean distance, km.
MOON_KM = 3474.0
MOON_AWAY_KM = 384_400.0
#: Green light, m, and the first dark ring of a round opening's spot, in λ/D.
LIGHT_M = 550e-9
AIRY = 1.22
#: What a good eye separates, minutes of arc.
EYE_ARCMIN = 1.0
#: An eyepiece shows so much, degrees across (assumed).
FIELD_DEG = 50.0
#: Two magnifications closer than this are the same.
EVEN = 1e-9
#: The largest useful magnification for each millimetre of the objective.
MOST_PER_MM = 2.0

KINDS = ("kepler", "galilei")
#: The bounds: the two focal lengths, the objective's width and the eye's pupil, mm. Under
#: 2.4 mm the pupil itself would blur more than the one minute the eye is given.
OBJECTIVES_MM = (200.0, 1200.0)
EYEPIECES_MM = (5.0, 50.0)
APERTURES_MM = (10.0, 100.0)
PUPILS_MM = (2.5, 8.0)


@dataclass(frozen=True)
class Telescope:
    #: "kepler", a converging eyepiece, or "galilei", a diverging one.
    kind: str = "kepler"
    #: f₁ and |f₂|: the focal lengths, mm.
    objective_mm: float = 1000.0
    eyepiece_mm: float = 25.0
    #: D: how wide the objective is, mm.
    aperture_mm: float = 60.0
    #: p: how wide the eye's pupil is, mm; 4 by day, 7 in the dark.
    pupil_mm: float = 4.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the telescope is Kepler's or Galilei's")
        if not (math.isfinite(self.objective_mm) and OBJECTIVES_MM[0] <= self.objective_mm <= OBJECTIVES_MM[1]):
            raise ValueError("the objective's focal length is 200 to 1200 mm")
        if not (math.isfinite(self.eyepiece_mm) and EYEPIECES_MM[0] <= self.eyepiece_mm <= EYEPIECES_MM[1]):
            raise ValueError("the eyepiece's focal length is 5 to 50 mm")
        if not (math.isfinite(self.aperture_mm) and APERTURES_MM[0] <= self.aperture_mm <= APERTURES_MM[1]):
            raise ValueError("the objective is 10 to 100 mm wide")
        if not (math.isfinite(self.pupil_mm) and PUPILS_MM[0] <= self.pupil_mm <= PUPILS_MM[1]):
            raise ValueError("the eye's pupil is 2.5 to 8 mm wide")


def eyepiece_f(t: Telescope) -> float:
    """``f₂`` with its sign: more than naught converges, less spreads."""
    return t.eyepiece_mm if t.kind == "kepler" else -t.eyepiece_mm


def magnification(t: Telescope) -> float:
    """``M = −f₁/f₂``: below naught the picture stands upside down."""
    return -t.objective_mm / eyepiece_f(t)


def length_mm(t: Telescope) -> float:
    """``L = f₁ + f₂``: from lens to lens, the two foci in one place."""
    return t.objective_mm + eyepiece_f(t)


def field_seen_deg(t: Telescope) -> float:
    """How wide the round field stands before the eye."""
    if t.kind == "kepler":
        return FIELD_DEG
    widest = max(t.aperture_mm, magnification(t) * t.pupil_mm)
    return min(FIELD_DEG, math.degrees(widest / length_mm(t)))


def moon_deg() -> float:
    """How wide the moon stands in the sky."""
    return math.degrees(MOON_KM / MOON_AWAY_KM)


def lens_arcsec(aperture_mm: float) -> float:
    """``1.22·λ/D``: what an opening so wide just separates."""
    if not (math.isfinite(aperture_mm) and aperture_mm > 0):
        raise ValueError("an opening is wider than naught")
    return math.degrees(AIRY * LIGHT_M / (aperture_mm / 1000)) * 3600


def finest_km(aperture_mm: float, power: float) -> float:
    """The finest detail seen on the moon: the larger of what the lens and what the eye leaves."""
    if not (math.isfinite(power) and power > 0):
        raise ValueError("a magnification is more than naught")
    seen = max(lens_arcsec(aperture_mm), EYE_ARCMIN * 60 / power)
    return math.radians(seen / 3600) * MOON_AWAY_KM


@dataclass(frozen=True)
class Ray:
    """A ray through the telescope: its height at the objective, at the eyepiece, its slopes between and behind."""

    first_mm: float
    slope: float
    second_mm: float
    leaving: float


def trace(t: Telescope, height_mm: float, angle: float) -> Ray:
    """A ray that meets the objective ``height_mm`` from the axis at ``angle`` (rad, small)."""
    if not (math.isfinite(height_mm) and math.isfinite(angle)):
        raise ValueError("a ray has a height and an angle")
    slope = angle - height_mm / t.objective_mm
    second = height_mm + slope * length_mm(t)
    return Ray(height_mm, slope, second, slope - second / eyepiece_f(t))


@dataclass(frozen=True)
class TelescopeFigures:
    #: M with its sign, and the way from lens to lens.
    magnification: float
    length_mm: float
    #: The moon's picture in the tube, mm across.
    picture_mm: float
    #: The moon as the eye sees it, degrees; the field on the sky and as the eye sees it.
    moon_seen_deg: float
    field_deg: float
    field_seen_deg: float
    #: The bundle of light that leaves, and how many times the naked eye's light gets into the eye.
    exit_pupil_mm: float
    light: float
    #: How bright the moon's surface looks, the naked eye's 1.
    brightness: float
    #: What the lens separates; the finest detail seen, in the sky and on the moon.
    lens_arcsec: float
    finest_arcsec: float
    finest_km: float
    #: The magnification where lens and eye are even, and the largest that is of use.
    fit_power: float
    most_power: float
    #: "wasted" where light misses the eye, "eye" where more magnification shows more,
    #: "lens" where it does not, "empty" beyond the largest useful one.
    state: str


def figures(t: Telescope) -> TelescopeFigures:
    """The page's numbers for ``t``."""
    m = magnification(t)
    power = abs(m)
    lens = lens_arcsec(t.aperture_mm)
    eye = EYE_ARCMIN * 60 / power
    pupil = t.aperture_mm / power
    used = min(t.aperture_mm, power * t.pupil_mm)
    seen = field_seen_deg(t)
    fit = EYE_ARCMIN * 60 / lens
    most = MOST_PER_MM * t.aperture_mm
    # The page sets the even magnification itself: a last bit below it must not promise finer detail.
    short = power < fit * (1 - EVEN)
    state = "wasted" if pupil > t.pupil_mm else "eye" if short else "lens" if power <= most * (1 + EVEN) else "empty"
    return TelescopeFigures(
        magnification=m,
        length_mm=length_mm(t),
        picture_mm=t.objective_mm * MOON_KM / MOON_AWAY_KM,
        moon_seen_deg=power * moon_deg(),
        field_deg=seen / power,
        field_seen_deg=seen,
        exit_pupil_mm=pupil,
        light=(used / t.pupil_mm) ** 2,
        brightness=(used / (power * t.pupil_mm)) ** 2,
        lens_arcsec=lens,
        finest_arcsec=max(lens, eye),
        finest_km=finest_km(t.aperture_mm, power),
        fit_power=fit,
        most_power=most,
        state=state,
    )
