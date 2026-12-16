"""The depth amplifier, checked: the angle between the lines of sight through
the mirrors, the smallest depth the eyes see at 6 m, how far the eyes' and the
mirrors' stereo vision reaches, how tall the house seems, and how much larger
the mirrors make a disparity.

What is measured is what the page computes through its port
(``simulate/depth.ts``): the angles, :func:`vergence_rad` and
:func:`disparity_rad`, the depth step, :func:`step_m`, the reach,
:func:`farthest_m`, and the house as seen, :func:`seen_height_m`. The expected
values are the sources' formulas worked here by hand, never through the
engine's own: the arctangent of the angular diameter, the stereoacuity formula
solved for the depth, the small-angle reach ``b/η``, Helmholtz's ratio of the
model to the landscape, and the stereo cameras' displacement ``k/z``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import depth_amplifier as engine

_ANGLE = Source(
    cite="Wikipedia, “Angular diameter”, §Formulation",
    url="https://en.wikipedia.org/wiki/Angular_diameter",
    quote="The angular diameter of a circle whose plane is perpendicular to the displacement vector between the point "
    "of view and the center of said circle can be calculated using the formula δ = 2 arctan(d/(2D)), in which δ is "
    "the angular diameter (in units of angle, normally radians, sometimes in degrees, depending on the arctangent "
    "implementation), d is the linear diameter of the object (in units of length), and D is the distance to the "
    "object (also in units of length).",
)
_SMALL = Source(
    cite="Wikipedia, “Angular diameter”, §Formulation",
    url="https://en.wikipedia.org/wiki/Angular_diameter",
    quote="When D ≫ d, we have: δ ≈ d / D, and the result obtained is necessarily in radians.",
)
_INSTRUMENT = Source(
    cite="H. Helmholtz, „Das Telestereoskop“, Ann. Phys. Chem. 178 (1857) 167–175, p. 171 (Wikisource's transcription)",
    url="https://doi.org/10.1002/andp.18571780907",
    quote="Durch das Instrument wird also die Augendistanz des Beobachters bis zur Größe b b künstlich vergrößert.",
)
_MODEL = Source(
    cite="H. Helmholtz, „Das Telestereoskop“, Ann. Phys. Chem. 178 (1857) 167–175, p. 168 (Wikisource's transcription)",
    url="https://doi.org/10.1002/andp.18571780907",
    quote="Der Beschauer glaubt dann im Stereoskope ein verkleinertes Modell der Landschaft zu sehen, dessen "
    "Dimensionen sich zu denen der Landschaft verhalten, wie die Augendistanz des Beobachters zur Distanz der "
    "beiden Standorte der photographirenden Camera obscura.",
)
_TELE = Source(
    cite="H. Helmholtz, „Das Telestereoskop“, Ann. Phys. Chem. 178 (1857) 167–175, p. 171 (Wikisource's transcription)",
    url="https://doi.org/10.1002/andp.18571780907",
    quote="Dem Beobachter erscheint die Landschaft durch das Telestereoskop wie ein verkleinertes Modell.",
)
_FARTHER = Source(
    cite="H. Helmholtz, „Das Telestereoskop“, Ann. Phys. Chem. 178 (1857) 167–175, p. 172 (Wikisource's transcription)",
    url="https://doi.org/10.1002/andp.18571780907",
    quote="Je größer der Abstand der beiden größeren Spiegel ist, desto weiter hinaus in die Ferne zeigt das "
    "Instrument die körperlichen Formen der Objecte.",
)
_LOST = Source(
    cite="H. Helmholtz, „Das Telestereoskop“, Ann. Phys. Chem. 178 (1857) 167–175, pp. 167–168 (Wikisource's "
    "transcription, the page break joined)",
    url="https://doi.org/10.1002/andp.18571780907",
    quote="Bei sehr entfernten Gegenständen gegen deren Entfernung die Distanz der Augen verschwindend klein ist, "
    "verschwindet auch der Unterschied der Bilder, und für solche geht uns also dieses Hülfsmittel, die "
    "Entfernungen der Gegenstände zu schätzen und ihre körperliche Gestalt zu erkennen, verloren.",
)
_HYPER = Source(
    cite="Wikipedia, “Stereo photography techniques”, §Longer base line for distant objects – “Hyper Stereo”",
    url="https://en.wikipedia.org/wiki/Stereo_photography_techniques",
    quote="This will effectively render the captured image as though it was seen by a giant, and thus will enhance "
    "the depth perception of these distant objects, and reduce the apparent scale of the scene proportionately.",
)
_ACUITY = Source(
    cite="Wikipedia, “Stereoscopic acuity”, §Specification and measurement",
    url="https://en.wikipedia.org/wiki/Stereoscopic_acuity",
    quote="For the average interocular distance of 6.5 cm, a target distance of 6m and a typical stereoacuity of 0.5 "
    "minute of arc, the just detectable depth interval is 8 cm.",
)
_ACUITY_FORMULA = Source(
    cite="Wikipedia, “Stereoscopic acuity”, §Specification and measurement",
    url="https://en.wikipedia.org/wiki/Stereoscopic_acuity",
    quote="Taking into account that a small angle expressed in radians can be approximated by its tangent, the "
    "formula to calculate stereoacuity dγ is this: dγ = c a dz/(z (z - dz)) where a is the interocular separation "
    "of the observer, z the distance of the fixed peg from the eye and dz the position difference. To transfer dγ "
    "into the usual unit of minutes of arc, a multiplicative constant c is inserted whose value is 3437.75 (1 radian "
    "in arcminutes).",
)
_POPULATION = Source(
    cite="B. E. Coutant and G. Westheimer, “Population distribution of stereoscopic ability”, Ophthalmic Physiol. "
    "Opt. 13 (1993) 3–7, abstract",
    url="https://doi.org/10.1111/j.1475-1313.1993.tb00419.x",
    quote="At least 80% could detect depth differences at 30 sec arc disparity.",
)
_EYES = Source(
    cite="Wikipedia, “Stereopsis”, §Horizontal disparity",
    url="https://en.wikipedia.org/wiki/Stereopsis",
    quote="The horizontal distance of approximately 6.5 cm between the two eyes ensures that points in space that are "
    "at different depths relative to the fixation point have a horizontal difference in direction.",
)
_CAMERAS = Source(
    cite="Wikipedia, “Computer stereo vision”, §Detailed definition",
    url="https://en.wikipedia.org/wiki/Computer_stereo_vision",
    quote="So assuming the cameras are level, and image planes are flat on the same plane, the displacement in the y "
    "axis between the same pixel in the two images is, d = k/z Where k is the distance between the two cameras "
    "times the distance from the lens to the image.",
)
_INVERSE = Source(
    cite="Wikipedia, “Binocular disparity”, §Application",
    url="https://en.wikipedia.org/wiki/Binocular_disparity",
    quote="Disparity and distance from the cameras are inversely related. As the distance from the cameras increases, "
    "the disparity decreases.",
)

#: The sources' numbers, written out here: the eyes 6.5 cm apart; a
#: stereoacuity of 30″, half a minute of arc; Wikipedia's arcminutes in a
#: radian; its peg 6 m away; the exhibit's 3 m.
_EYES_M = 0.065
_ACUITY_ARCMIN = 0.5
_ARCMIN_PER_RAD = 3437.75
_PEG_M = 6.0
_BASE_M = 3.0
#: An arcsecond in radians, written out: π/(180·3600).
_ARCSEC_RAD = math.pi / (180 * 3600)

#: The page's mirrors, 3 m apart, and the eyes alone; the stereoacuity 30″.
_MIRRORS = engine.Device()
_ALONE = engine.Device(base_m=engine.EYES_M)
#: The page's house and tower: 200 m and 800 m away, 12 m and 60 m tall.
_HOUSE = engine.SCENE[2]
_TOWER = engine.SCENE[3]


def _angle_arcsec(base_m: float, distance_m: float) -> float:
    """The base seen from the object, its angular diameter ``2·arctan(d/(2D))``
    with the base for ``d``: the angle at which the two lines of sight meet."""
    return 2 * math.atan(base_m / (2 * distance_m)) / _ARCSEC_RAD


def _peg_step_m() -> float:
    """The stereoacuity formula ``dγ = c·a·dz/(z·(z − dz))`` solved for the
    depth: ``dz = (dγ/c)·z²/(a + (dγ/c)·z)``, dγ in minutes of arc."""
    angle = _ACUITY_ARCMIN / _ARCMIN_PER_RAD
    return angle * _PEG_M**2 / (_EYES_M + angle * _PEG_M)


def _reach_m(base_m: float) -> float:
    """The farthest an object stands out: its angle ``d/D`` (small) down to the
    stereoacuity, ``D = b/η``."""
    return base_m / (_ACUITY_ARCMIN * 60 * _ARCSEC_RAD)


def _house_seen_m() -> float:
    """Helmholtz's model: its dimensions to the landscape's as the eyes'
    distance to the two standpoints', ``h·e/b``."""
    return _HOUSE.height_m * _EYES_M / _BASE_M


def _ratio() -> float:
    """The page's disparity between the house and the tower through the
    mirrors, over the same with the eyes alone."""
    through = engine.disparity_rad(_MIRRORS.base_m, _HOUSE.distance_m, _TOWER.distance_m)
    alone = engine.disparity_rad(engine.EYES_M, _HOUSE.distance_m, _TOWER.distance_m)
    return through / alone


def _setting(device: engine.Device, kind: str, distance_m: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the mirrors' base, the stereoacuity,
    the thing looked at and how far away it stands."""
    return {
        "base_m": device.base_m,
        "acuity_arcsec": device.acuity_arcsec,
        "chosen": kind,
        "distance_m": distance_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="vergence",
        unit="″",
        expected=lambda: _angle_arcsec(_BASE_M, _HOUSE.distance_m),
        measured=lambda: engine.seen(_MIRRORS, _HOUSE).vergence_rad / engine.ARCSEC_RAD,
        # The same arctangent, its radians turned into arcseconds by a
        # differently written constant: rounding only.
        tolerance=1e-12,
        sources=(_ANGLE, _INSTRUMENT),
        derived=True,
        setting=_setting(_MIRRORS, "house", _HOUSE.distance_m),
    ),
    Case(
        key="step",
        unit="m",
        expected=_peg_step_m,
        measured=lambda: engine.step_m(engine.EYES_M, engine.ACUITY_ARCSEC, _PEG_M),
        # The source's tangent for the angle and its 3437.75 for 3437.747…:
        # 3·10⁻⁵ of the 7.9 cm.
        tolerance=1e-4,
        sources=(_ACUITY, _ACUITY_FORMULA),
        setting=_setting(_ALONE, "post", _PEG_M),
    ),
    Case(
        key="farthest",
        unit="m",
        expected=lambda: _reach_m(_EYES_M),
        measured=lambda: engine.figures(_ALONE).eyes_farthest_m,
        # The small angle's ``b/η`` against the page's ``b/(2·tan(η/2))``:
        # a share η²/12 ≈ 2·10⁻⁹.
        tolerance=1e-8,
        sources=(_POPULATION, _EYES, _SMALL, _LOST),
        derived=True,
        setting=_setting(_ALONE, "tower", _TOWER.distance_m),
    ),
    Case(
        key="reach",
        unit="m",
        expected=lambda: _reach_m(_BASE_M),
        measured=lambda: engine.figures(_MIRRORS).farthest_m,
        # The same small angle: a share η²/12 ≈ 2·10⁻⁹.
        tolerance=1e-8,
        sources=(_FARTHER, _INSTRUMENT, _POPULATION, _SMALL),
        derived=True,
        setting=_setting(_MIRRORS, "mountain", engine.SCENE[4].distance_m),
    ),
    Case(
        key="house",
        unit="m",
        expected=_house_seen_m,
        measured=lambda: engine.seen(_MIRRORS, _HOUSE).seen_height_m,
        # The page goes through the angle, its tangent and back: rounding only.
        tolerance=1e-12,
        sources=(_MODEL, _TELE, _HYPER),
        setting=_setting(_MIRRORS, "house", _HOUSE.distance_m),
    ),
    Case(
        key="disparity",
        unit="×",
        expected=lambda: _BASE_M / _EYES_M,
        measured=_ratio,
        # The arctangent against its argument, (b/2D)²/3 at the house:
        # 2.5·10⁻⁵ of the ratio.
        tolerance=1e-4,
        sources=(_CAMERAS, _INVERSE, _INSTRUMENT),
        derived=True,
        setting=_setting(_MIRRORS, "house", _HOUSE.distance_m),
    ),
)
