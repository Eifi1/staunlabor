"""The spot of light that is a Sun, checked: the Sun's picture 60 m behind a hole of 15 mm and its whole width with the hole's, both
as Grebe-Ellis and Quick reckoned them; a picture Sigismondi measured on the screen; Young's best pinhole at 10 m; and, derived, the
place where hole and Sun are equally wide and the brightness in the middle of the spot.

What is measured is the engine's :func:`pinhole_camera.figures` and :func:`pinhole_camera.picture`, which the browser port
(``simulate/pinhole.ts``) is held to.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pinhole_camera as engine

_GREBE = "J. Grebe-Ellis and T. Quick, “From pinhole imaging to planetary orbit”, Am. J. Phys. 94, 106–112 (2026)"
_GREBE_URL = "https://doi.org/10.1119/5.0289306"

_ANGLE = Source(
    cite=f"{_GREBE}, I, p. 106",
    url=_GREBE_URL,
    quote="meaning that the image diameter is approximately 1/108 of the projection distance.",
)
_WIDTHS = Source(
    cite=f"{_GREBE}, III, p. 108, for b = 60 m, d = 15 mm and 0.533°: h_id = 0.558 m, h_id + d_geom = 0.573 m",
    url=_GREBE_URL,
    quote="The contribution d_geom = d takes into account the geometric influence of the finite aperture d imaging the effectively "
    "infinitely distant Sun.",
)
_RULER = Source(
    cite="C. Sigismondi, “Introduction to pinhole astronomy”, arXiv:1107.0820, section 5 and table 1: at a focal length of 296 cm a "
    "measured diameter of 3.2 cm",
    url="https://arxiv.org/abs/1107.0820",
    quote="We deduced that the responsible was the finite opening of the pinhole.",
)
_YOUNG = Source(
    cite="Wikipedia, “Pinhole camera”, §Selection of pinhole size: d = √2.44 √(fλ) = 1.562 √(fλ), with λ = 550 nm",
    url="https://en.wikipedia.org/wiki/Pinhole_camera",
    quote="Another optimum pinhole size, proposed by Young (1971), uses the Fraunhofer approximation of the diffraction pattern "
    "behind a circular aperture",
)
_SPREAD_OUT = Source(
    cite="H. J. Schlichting, “Sonnentaler fallen nicht vom Himmel”, MNU 48/4 (1995), p. 201",
    url="https://www.uni-muenster.de/imperia/md/content/fachbereich_physik/didaktik_physik/publikationen/"
    "216_sonnentaler_fallen_nicht_vom_himmel_original.pdf",
    quote="In der Überlagerung sämtlicher Bilder des Lochs entsteht ein hybrides Gebilde",
)

_FAR = engine.Setup("round", 15.0, 60.0)
_RULED = engine.Setup("round", 5.0, 2.96)
_BEST = engine.Setup("round", 3.7, 10.0)
_EVEN = engine.Setup("triangle", 10.0, 1.075)
_ROUND = engine.Setup("round", 10.0, 10.0)

CASES: tuple[Case, ...] = (
    Case(
        key="image",
        unit="m",
        expected=lambda: 0.558,
        measured=lambda: engine.figures(_FAR).sun_mm / 1000,
        # The paper rounds to a millimetre.
        tolerance=1e-3,
        sources=(_ANGLE, _WIDTHS),
        setting=asdict(_FAR),
    ),
    Case(
        key="edge",
        unit="m",
        expected=lambda: 0.573,
        measured=lambda: engine.figures(_FAR).spot_mm / 1000,
        # The paper rounds to a millimetre.
        tolerance=1e-3,
        sources=(_WIDTHS,),
        setting=asdict(_FAR),
    ),
    Case(
        key="ruler",
        unit="cm",
        expected=lambda: 3.2,
        measured=lambda: engine.figures(_RULED).spot_mm / 10,
        # A width read off a soft edge, to a millimetre.
        tolerance=0.03,
        sources=(_RULER,),
        setting=asdict(_RULED),
    ),
    Case(
        key="best",
        unit="mm",
        expected=lambda: math.sqrt(2.44) * math.sqrt(10_000 * 550e-6),
        measured=lambda: engine.figures(_BEST).best_mm,
        tolerance=1e-9,
        sources=(_YOUNG,),
        setting=asdict(_BEST),
    ),
    Case(
        key="even",
        unit="m",
        expected=lambda: 0.010 / (0.533 * math.pi / 180),
        measured=lambda: engine.figures(_EVEN).even_m,
        tolerance=1e-9,
        sources=(_ANGLE,),
        derived=True,
        setting=asdict(_EVEN),
    ),
    Case(
        key="middle",
        unit="%",
        expected=lambda: 100 * (10 / (0.533 * math.pi / 180 * 10_000)) ** 2,
        measured=lambda: 100 * engine.picture(_ROUND).peak,
        tolerance=1e-6,
        sources=(_ANGLE, _SPREAD_OUT),
        derived=True,
        setting=asdict(_ROUND),
    ),
)
