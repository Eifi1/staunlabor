"""The spy hole in the door, checked: the eyepiece's focal length from the patent's radii against
the lens equation; the place where both foci meet against the patent's 19.4 mm ± 1.0; how many
times the hallway shrinks, by the two focal lengths worked by hand (derived); the view of the
patent's two viewers against its "about 180°" and its "170° to 175°"; and the bare hole's view,
from its length and width (derived).

What the row had did not carry far: Wikipedia's "Peephole" says that viewers "are often fitted
with a fisheye lens" and no more. The numbers are those of a patent for such a viewer, read on
Google Patents and its drawing in the scan. It contradicts itself once: the eyepiece's radii and
glass make 24.3 mm of focal length, not its "17.2 ± 0.2 mm", and only with the 24.3 mm do the foci
meet near the distance it gives. The second viewer's lands 0.9 mm past its tolerance, which
is why the first alone is a case.

There is no time loop: the page draws the browser port (``simulate/doorviewer.ts``), held to this
engine by ``simulate/cases``; what is measured here is the engine's :func:`figures`, the numbers the
page shows. The expected values are worked by hand from the printed radii.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import door_viewer as engine

_URL = "https://patents.google.com/patent/US4082434A/en"
_CITE = "T. Hayashi, T. Nakahara, “Wide-angle optical system for door viewer”, US patent 4,082,434 (1978)"

_EYEPIECE = Source(
    cite=f"{_CITE}, description of FIG. 4",
    url=_URL,
    quote="the convex eyepiece lens 13 has a diameter of about 10 mm, preferably 9.6 ± 0.5 mm, a thickness of about "
    "1 to 2 mm, preferably 1.8 ± 0.2 mm; the convex surfaces 17, 17 have a radius of curvature of about 25 mm, "
    "preferably 24.8 ± 1.0 mm, as shown in FIG. 4.",
)
_GLASS = Source(
    cite=f"{_CITE}, claim 10",
    url=_URL,
    quote="A wide-angle optical system for a door viewer as defined in claim 1, wherein said lenses are of "
    "conventional glass having a refractive index of 1.51633 ± 0.00009.",
)
_LENS = Source(
    cite="Wikipedia, “Lens”, §Lensmaker's equation",
    url="https://en.wikipedia.org/wiki/Lens",
    quote="The (effective) focal length f of a spherical lens in air or vacuum for paraxial rays can be calculated "
    "from the lensmaker's equation: 1/f = (n − 1)[1/R1 − 1/R2 + (n − 1)d/(n R1 R2)]",
)
_PLACE = Source(
    cite=f"{_CITE}, description of FIG. 1",
    url=_URL,
    quote="The convex lens 13 is preferably positioned so that the distance between the center of the convex lens 13 "
    "and the rear surface of the concave objective lens 11 is about 19 mm, preferably 19.4 ± 1.0 mm, as shown in "
    "FIG. 1, thus the focal point F1 of the convex eyepiece lens 13 substantially coincides with the focal point F2 of "
    "the lens system composed of the objective lens 11 and the intermediate lens 12 on the optical axis AA.",
)
# The claim, not the description of FIGS. 2 and 3: that one calls the outer face "concave", a slip.
_FRONT = Source(
    cite=f"{_CITE}, claim 4",
    url=_URL,
    quote="the thickness thereof is 4.3 ± 0.2 mm, said front convex surface has a radius of curvature of 25 ± 1 mm, "
    "and said rear concave surface has a diameter of 8.75 ± 0.5 mm, a radius of curvature of 4.5 ± 0.5 mm and a depth "
    "of 3 ± 0.2 mm; said intermediate concave lens is constructed in such a manner that the diameter thereof is "
    "11 ± 0.5 mm, the thickness thereof is 2.5 ± 0.2 mm, said front concave surface has a diameter of 9 ± 0.5 mm, a "
    "radius of curvature of 6 ± 0.5 mm and a depth of 1.5 ± 0.1 mm",
)
_AFOCAL = Source(
    cite="Wikipedia, “Afocal system”",
    url="https://en.wikipedia.org/wiki/Afocal_system",
    quote="This type of system can be created with a pair of optical elements where the physical distance d between "
    "the elements is equal to the sum of each element's focal length fi (d = f1+f2). … The magnification of such a "
    "telescope is given by M = f2/f1",
)
_REVERSE = Source(
    cite="T. Yamaguchi, “Wide-angle door viewer”, US patent 4,251,127 (1981), background",
    url="https://patents.google.com/patent/US4251127A/en",
    quote="all the lenses of the optical system of a reverse Galileo type arrangement are fixed in the same lens "
    "barrel 1, the objective 2 shown as a wide-angle lens is positioned outside the door D or the like, the eyepiece "
    "3 is positioned inside it",
)
_WIDE = Source(
    cite=f"{_CITE}, description of FIG. 6",
    url=_URL,
    quote="the surroundings exterior to the door can be viewed over a solid angle of about 180°, as shown in FIG. 6",
)
_SLIM = Source(
    cite=f"{_CITE}, description of FIG. 7",
    url=_URL,
    quote="The optical system 110 composed of the three lenses 111, 112 and 113 arranged in such positional "
    "relationship has a wide viewing angle of 170° to 175°",
)

#: The patent's numbers, written out again by hand: the glass, then the radii, thicknesses and depths, mm.
_N = 1.51633
_EYE_R, _EYE_THICK = 24.8, 1.8
#: How far the page's eye is from the glass, and half the hole's width, mm.
_AT = 15.0
_HALF = 4.8
#: The front lenses, surface by surface: the refracting power (n′ − n)/R, 1/mm, the index behind, and the way on to the next, mm.
_FRONT_STEPS = (
    ((_N - 1) / 25, _N, 4.3 - 3),
    ((1 - _N) / 4.5, 1.0, 3 + 1.5),
    ((_N - 1) / -6, _N, 2.5 - 1.5),
    (0.0, 1.0, 0.0),
)


def _eyepiece_f() -> float:
    """The lens equation with R1 = 24.8, R2 = −24.8 and d = 1.8 mm: 24.316 mm."""
    bent = 1 / _EYE_R + 1 / _EYE_R - (_N - 1) * _EYE_THICK / (_N * _EYE_R * _EYE_R)
    return 1 / ((_N - 1) * bent)


def _front() -> tuple[float, float]:
    """Parallel light through the front lenses by its vergence, n′/s′ = n/s + (n′ − n)/R at each surface: the
    focal length (the product of the image distances over that of the object distances) and the last image distance."""
    vergence, f, image, into = 0.0, 1.0, 0.0, 1.0
    for power, index, way in _FRONT_STEPS:
        vergence += power
        image = index / vergence
        f *= image * into
        into = 1 / (image - way)
        vergence = index * into
    return f, image


def _apart() -> float:
    """Where the eyepiece's middle stands behind the front lens's back, 4.3 mm in, when both foci coincide."""
    # The flat back of the second lens is 2.5 mm behind; the eyepiece's front focus lies f·(1 − (n − 1)·d/(n·R)) before it.
    focus = 2.5 + _front()[1]
    before = _eyepiece_f() * (1 - (_N - 1) * _EYE_THICK / (_N * _EYE_R))
    return focus + before + _EYE_THICK / 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's viewer from the inside, and what the case changes."""
    out: dict[str, float | str] = {"build": "wide", "side": "inside", "eye_mm": _AT, "aside_m": 1.2, "away_m": 0.6}
    out.update(values)
    return out


def _hole() -> float:
    """The bare hole's view: from the pupil's middle past the far rim, both ways, degrees."""
    long = 4.3 + _apart() + _EYE_THICK / 2
    return 2 * math.degrees(math.atan(_HALF / (_AT + long)))


CASES: tuple[Case, ...] = (
    Case(
        key="eyepiece",
        unit="mm",
        # 1/(0.51633 · (2/24.8 − 0.51633 · 1.8/(1.51633 · 24.8²))) = 24.316 mm, not the patent's own 17.2.
        expected=_eyepiece_f,
        measured=lambda: engine.figures(engine.Look()).back_f_mm or 0.0,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_LENS, _EYEPIECE, _GLASS),
        setting=_setting(),
    ),
    Case(
        key="foci",
        unit="mm",
        # The patent's place for the eyepiece; the engine's, where both foci meet, is 19.875 mm.
        expected=lambda: 19.4,
        measured=lambda: engine.figures(engine.Look()).apart_mm or 0.0,
        # The patent's own ± 1.0 mm.
        tolerance=1.0 / 19.4,
        sources=(_PLACE, _FRONT, _EYEPIECE),
        setting=_setting(),
    ),
    Case(
        key="shrink",
        unit="",
        # 24.316 / 4.712 = 5.161.
        expected=lambda: _eyepiece_f() / -_front()[0],
        measured=lambda: engine.figures(engine.Look()).shrink,
        # Vergences against heights and slopes: rounding only.
        tolerance=1e-9,
        sources=(_AFOCAL, _REVERSE, _FRONT, _EYEPIECE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="wide",
        unit="°",
        # "about 180°"; the engine's 173.4° for an eye 15 mm away, which the patent does not say.
        expected=lambda: 180.0,
        measured=lambda: engine.figures(engine.Look()).field_deg or 0.0,
        # A rounded claim, and no distance of the eye given: the model has 178.6° at 10 mm and 168.7° at 20.
        tolerance=0.07,
        sources=(_WIDE, _FRONT, _EYEPIECE),
        setting=_setting(),
    ),
    Case(
        key="slim",
        unit="°",
        # The middle of "170° to 175°"; the engine's 175.2° for an eye 15 mm away.
        expected=lambda: 172.5,
        measured=lambda: engine.figures(engine.Look(build="slim")).field_deg or 0.0,
        # Half the patent's span is 1.4 %; as much again for the eye's distance, which it does not give.
        tolerance=0.028,
        sources=(_SLIM,),
        setting=_setting(build="slim"),
    ),
    Case(
        key="hole",
        unit="°",
        # 2 · atan(4.8/(15 + 25.075)) = 13.66°.
        expected=_hole,
        measured=lambda: engine.figures(engine.Look(build="hole")).field_deg or 0.0,
        # The same triangle by another hand.
        tolerance=1e-9,
        sources=(_EYEPIECE, _PLACE),
        derived=True,
        setting=_setting(build="hole"),
    ),
)
