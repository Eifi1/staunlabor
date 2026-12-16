"""The depth amplifier (the page ``depth``): two pairs of mirrors widen the
eyes' distance from 65 mm to metres, and the world looks like a model.

The exhibit stands outdoors: a long bar with a large mirror at each end and a
small one before each eye, all at 45°. Each eye sees the landscape as it looks
from its large mirror, so the two eyes see it from two points metres apart
(Helmholtz's telestereoscope, 1857: "Durch das Instrument wird also die
Augendistanz des Beobachters bis zur Größe b b künstlich vergrößert"). Depth
stands out far into the distance, and houses look like toys.

**Why.** An object at distance ``D`` is seen by two eyes ``b`` apart along
lines of sight that meet at the angle ``γ = 2·atan(b/(2D))``, about ``b/D``,
the angle the base subtends seen from the object (Wikipedia, "Angular
diameter"). The difference of these angles between two objects is their
disparity, and it is what stereo vision reads depth from. Through the mirrors
every angle is that of a base ``b`` instead of the eyes' own ``e``, so every
disparity is ``b/e`` times larger. The brain knows only ``e``: it reads the
angle ``γ`` as the distance ``e/(2·tan(γ/2)) = D·e/b``, and an object that
keeps its angular size at that distance is ``e/b`` as large. All of it at
once: the two pictures are exactly those a pair of eyes ``e`` apart would get
of a model ``e/b`` the size of the world (Helmholtz: "ein verkleinertes Modell
der Landschaft …, dessen Dimensionen sich zu denen der Landschaft verhalten,
wie die Augendistanz des Beobachters zur Distanz der beiden Standorte").

**How far.** Two angles closer than the stereoacuity ``η`` cannot be told
apart: an object farther than ``D_max = b/(2·tan(η/2))``, about ``b/η``, can
no longer be told from the horizon by stereo vision. With ``η`` = 30″, which
at least 80 % of people manage (Coutant & Westheimer 1993), that is 447 m for
the eyes and 20.6 km for a base of 3 m. The smallest depth seen at a distance,
how much nearer a second object must stand to be seen in front, is the step
by which the angle grows by ``η``, about ``η·D²/b`` (the stereoacuity formula,
Wikipedia "Stereoscopic acuity").

**The model.** Two points ``b`` apart look at objects straight ahead; every
angle is the exact one of the two lines of sight; the brain reads distance
from the angle with its own ``e`` = 65 mm and size from the angular size at
that distance. Closed forms, no time loop.

**What it leaves out.** The mirrors also set each eye's viewpoint back, by
the light's way from the large mirror to the eye (Helmholtz: "von b um b c +
c d entfernt"); distances here are measured from the two viewpoints. The other
cues to distance and size the brain weighs too (the haze over far things, the
size it knows a house has, the eyes' focus), which pull against the model's
picture; how strongly a person sees the scene shrunk. That stereoacuity
depends on the person, the light, the contrast and training: one number here.
Objects off to the side, whose angles differ a little from those straight
ahead.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The visitor's eyes, m apart: "approximately 6.5 cm" (Wikipedia,
#: "Stereopsis"), the "average interocular distance of 6.5 cm" of Wikipedia's
#: "Stereoscopic acuity"; the exhibit's own 65 mm.
EYES_M = 0.065
#: The stereoacuity, arcseconds: "At least 80% could detect depth differences
#: at 30 sec arc disparity" (Coutant & Westheimer 1993); Wikipedia's "typical
#: stereoacuity of 0.5 minute of arc".
ACUITY_ARCSEC = 30.0
#: An arcsecond in radians.
ARCSEC_RAD = math.pi / 648_000
#: The base the mirrors give, m: from the eyes' own to the exhibit's 3 m.
BASE_MIN_M = EYES_M
BASE_MAX_M = 3.0
#: The stereoacuity the page lets the reader set, arcseconds: from a trained
#: observer's to 5′, past the 2.3′ which 97.3 % reach (Coutant & Westheimer).
ACUITY_MIN_ARCSEC = 5.0
ACUITY_MAX_ARCSEC = 300.0
#: How near and how far a thing of the scene may stand, m.
NEAREST_M = 2.0
FARTHEST_M = 50_000.0
#: The tallest thing, m: a mountain over the plain.
TALLEST_M = 2_000.0
#: The things a scene is made of, nearest first as the page's scene has them.
KINDS = ("post", "tree", "house", "tower", "mountain")
#: The thing the page starts with, its readouts shown.
START_KIND = "house"
#: The disparity chart: distances from 10^LOW to 10^HIGH m, this many a decade.
CURVE_LOW = 0.0
CURVE_HIGH = 5.0
CURVE_PER_DECADE = 12
#: The reach chart: this many bases from the eyes' to the widest, evenly on a log scale.
REACH_POINTS = 41


@dataclass(frozen=True)
class Thing:
    #: What it is: one of :data:`KINDS`.
    kind: str
    #: How far from the viewpoints it stands, m.
    distance_m: float
    #: How tall it is, m.
    height_m: float

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("a thing of the scene is a post, a tree, a house, a tower or a mountain")
        if not NEAREST_M <= self.distance_m <= FARTHEST_M:
            raise ValueError("a thing of the scene stands 2 m to 50 km away")
        if not 0 < self.height_m <= TALLEST_M:
            raise ValueError("a thing of the scene is more than nothing and at most 2000 m tall")


#: The page's scene: a fence post, a tree, a house, a church tower and a mountain.
SCENE = (
    Thing("post", 15.0, 1.2),
    Thing("tree", 60.0, 15.0),
    Thing("house", 200.0, 12.0),
    Thing("tower", 800.0, 60.0),
    Thing("mountain", 10_000.0, 600.0),
)


@dataclass(frozen=True)
class Device:
    #: The distance between the two viewpoints, the large mirrors, m.
    base_m: float = BASE_MAX_M
    #: The smallest difference of angles the visitor still sees as depth, arcseconds.
    acuity_arcsec: float = ACUITY_ARCSEC

    def __post_init__(self) -> None:
        if not BASE_MIN_M <= self.base_m <= BASE_MAX_M:
            raise ValueError("the mirrors set the viewpoints 65 mm to 3 m apart")
        if not ACUITY_MIN_ARCSEC <= self.acuity_arcsec <= ACUITY_MAX_ARCSEC:
            raise ValueError("the stereoacuity is 5″ to 300″")


def acuity_rad(acuity_arcsec: float) -> float:
    """The stereoacuity in radians."""
    return acuity_arcsec * ARCSEC_RAD


def vergence_rad(base_m: float, distance_m: float) -> float:
    """The angle between the two lines of sight to an object straight ahead,
    ``2·atan(b/(2D))``: the base as seen from the object. Its difference
    between two objects is their disparity; against the far horizon, whose
    lines of sight are parallel, it is the disparity itself."""
    if base_m <= 0 or distance_m <= 0:
        raise ValueError("the base and the distance are more than nothing")
    return 2 * math.atan(base_m / (2 * distance_m))


def disparity_rad(base_m: float, near_m: float, far_m: float) -> float:
    """The disparity between an object ``near_m`` and one ``far_m`` away: the
    difference of their angles, positive for the nearer in front."""
    return vergence_rad(base_m, near_m) - vergence_rad(base_m, far_m)


def scale(base_m: float) -> float:
    """How large the world seems against how large it is: ``e/b``."""
    return EYES_M / base_m


def seen_distance_m(base_m: float, distance_m: float) -> float:
    """Where the brain puts an object: the distance at which its own eyes,
    ``e`` apart, would meet at the angle the base gives, ``e/(2·tan(γ/2))``,
    which is ``D·e/b``."""
    return EYES_M / (2 * math.tan(vergence_rad(base_m, distance_m) / 2))


def seen_height_m(base_m: float, thing: Thing) -> float:
    """How tall the brain takes the thing to be: as tall as a thing of the
    same angular size at the distance it puts it, ``h·D_s/D``."""
    return thing.height_m * seen_distance_m(base_m, thing.distance_m) / thing.distance_m


def farthest_m(base_m: float, acuity_arcsec: float) -> float:
    """The farthest an object can stand and still be told from the horizon by
    stereo vision: where its angle has fallen to the stereoacuity,
    ``b/(2·tan(η/2))``, about ``b/η``."""
    return base_m / (2 * math.tan(acuity_rad(acuity_arcsec) / 2))


def base_for_m(distance_m: float, acuity_arcsec: float) -> float:
    """The narrowest base at which an object this far away stands out from the
    horizon: its angle then is the stereoacuity, ``2·D·tan(η/2)``."""
    return 2 * distance_m * math.tan(acuity_rad(acuity_arcsec) / 2)


def step_m(base_m: float, acuity_arcsec: float, distance_m: float) -> float:
    """The smallest depth seen at ``distance_m``: how much nearer a second
    object must stand to be seen in front, its angle larger by the
    stereoacuity. About ``η·D²/b``; exactly ``D − b/(2·tan((γ + η)/2))``."""
    angle = vergence_rad(base_m, distance_m) + acuity_rad(acuity_arcsec)
    if angle >= math.pi:
        raise ValueError("no object stands near enough to be seen in front")
    return distance_m - base_m / (2 * math.tan(angle / 2))


@dataclass(frozen=True)
class Seen:
    #: The thing: what it is, how far, how tall, m.
    kind: str
    distance_m: float
    height_m: float
    #: The angle between the lines of sight through the mirrors and with the
    #: eyes alone, rad.
    vergence_rad: float
    eyes_vergence_rad: float
    #: Where the brain puts it through the mirrors, and how tall it takes it, m.
    seen_distance_m: float
    seen_height_m: float
    #: How much nearer a second thing must stand to be seen in front, through
    #: the mirrors and with the eyes alone, m.
    step_m: float
    eyes_step_m: float
    #: Whether stereo vision tells it from the horizon, through the mirrors and
    #: with the eyes alone.
    stands_out: bool
    eyes_stand_out: bool


def seen(device: Device, thing: Thing) -> Seen:
    """What stereo vision makes of one thing through the mirrors, and with the eyes alone."""
    acuity = acuity_rad(device.acuity_arcsec)
    through = vergence_rad(device.base_m, thing.distance_m)
    eyes = vergence_rad(EYES_M, thing.distance_m)
    return Seen(
        kind=thing.kind,
        distance_m=thing.distance_m,
        height_m=thing.height_m,
        vergence_rad=through,
        eyes_vergence_rad=eyes,
        seen_distance_m=seen_distance_m(device.base_m, thing.distance_m),
        seen_height_m=seen_height_m(device.base_m, thing),
        step_m=step_m(device.base_m, device.acuity_arcsec, thing.distance_m),
        eyes_step_m=step_m(EYES_M, device.acuity_arcsec, thing.distance_m),
        stands_out=through >= acuity,
        eyes_stand_out=eyes >= acuity,
    )


@dataclass(frozen=True)
class DepthFigures:
    #: How large the world seems against how large it is, ``e/b``.
    scale: float
    #: The farthest an object stands out from the horizon through the mirrors
    #: and with the eyes alone, m.
    farthest_m: float
    eyes_farthest_m: float
    #: Each thing of the scene, as seen.
    things: tuple[Seen, ...]


def figures(device: Device, scene: tuple[Thing, ...] = SCENE) -> DepthFigures:
    return DepthFigures(
        scale=scale(device.base_m),
        farthest_m=farthest_m(device.base_m, device.acuity_arcsec),
        eyes_farthest_m=farthest_m(EYES_M, device.acuity_arcsec),
        things=tuple(seen(device, thing) for thing in scene),
    )


def disparity_curve(base_m: float) -> tuple[tuple[float, ...], tuple[float, ...], tuple[float, ...]]:
    """The disparity against the horizon over distance, for the chart: the
    distances, m, from 10^:data:`CURVE_LOW` to 10^:data:`CURVE_HIGH`,
    :data:`CURVE_PER_DECADE` a decade; the angle through the mirrors and with
    the eyes alone, arcseconds."""
    count = round((CURVE_HIGH - CURVE_LOW) * CURVE_PER_DECADE)
    distances = tuple(10 ** (CURVE_LOW + k / CURVE_PER_DECADE) for k in range(count + 1))
    through = tuple(vergence_rad(base_m, d) / ARCSEC_RAD for d in distances)
    eyes = tuple(vergence_rad(EYES_M, d) / ARCSEC_RAD for d in distances)
    return distances, through, eyes


def reach_curve(acuity_arcsec: float) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """How far stereo vision reaches against the base, for the trick's chart:
    :data:`REACH_POINTS` bases from the eyes' to the widest, evenly on a log
    scale, and the farthest distance each tells from the horizon, m."""
    ratio = BASE_MAX_M / BASE_MIN_M
    bases = tuple(BASE_MIN_M * ratio ** (k / (REACH_POINTS - 1)) for k in range(REACH_POINTS))
    return bases, tuple(farthest_m(b, acuity_arcsec) for b in bases)
