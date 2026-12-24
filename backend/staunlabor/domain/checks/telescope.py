"""Two lenses and the moon, checked: a textbook's 40-fold magnification of a
one-metre objective; how wide the moon then stands before the eye, against its
0.52° in the sky; the light bundle that leaves 8×30 binoculars; Rayleigh's limit of
the page's 60 mm objective; the largest useful magnification an encyclopaedia gives
for such a telescope; and Galilei's narrow field, against the rays
that pass the objective's middle and still reach the pupil (derived).

The sources were read on 2026-12-24. No source read states the field of a
two-lens Galilean telescope as a formula, only that it is narrow, so that case is
derived. The rule of twice the width (case ``empty``) is Wikipedia's without a
reference of its own: the page marks that sentence "citation needed", so it is told
as a rule of thumb. There is no time loop; what is measured is the engine's :func:`figures`,
the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kepler_telescope as engine

_OPENSTAX = Source(
    cite="S. J. Ling, J. Sanny, W. Moebs, University Physics, volume 3, §2.8 Microscopes and Telescopes, OpenStax",
    url="https://openstax.org/books/university-physics-volume-3/pages/2-8-microscopes-and-telescopes",
    quote="Typical eyepieces have focal lengths of 2.5 cm or 1.25 cm. If the objective of the telescope has a focal "
    "length of 1 meter, then these eyepieces result in magnifications of 40× and 80×, respectively.",
)
_INVERTED = Source(
    cite="S. J. Ling, J. Sanny, W. Moebs, University Physics, volume 3, §2.8 Microscopes and Telescopes, OpenStax",
    url="https://openstax.org/books/university-physics-volume-3/pages/2-8-microscopes-and-telescopes",
    quote="The minus sign in the magnification indicates the image is inverted, which is unimportant for observing the "
    "stars but is a real problem for other applications, such as telescopes on ships or telescopic gun sights.",
)
_ANGLES = Source(
    cite="Wikipedia, “Refracting telescope”, §Refracting telescope designs",
    url="https://en.wikipedia.org/wiki/Refracting_telescope",
    quote="The telescope converts a bundle of parallel rays to make an angle α, with the optical axis to a second "
    "parallel bundle with angle β. The ratio β/α is called the angular magnification.",
)
_MOON = Source(
    cite="Wikipedia, “Moon”, on its appearance from Earth",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="On average the Moon's angular diameter is about 0.52°, roughly the same apparent size as the Sun",
)
_EXIT = Source(
    cite="Wikipedia, “Exit pupil”, §Visual instruments",
    url="https://en.wikipedia.org/wiki/Exit_pupil",
    quote="By contrast, 8×30 binoculars, often sold with emphasis on their compactness, have an exit pupil of only "
    "3.75 mm.",
)
_EXIT_RULE = Source(
    cite="Wikipedia, “Exit pupil”, §Telescopes",
    url="https://en.wikipedia.org/wiki/Exit_pupil",
    quote="In that case, the exit pupil can be easily calculated as the diameter of the objective lens divided by the "
    "magnification.",
)
_RAYLEIGH = Source(
    cite="Wikipedia, “Angular resolution”, §The Rayleigh criterion (equation: θ ≈ 1.22 λ/D)",
    url="https://en.wikipedia.org/wiki/Angular_resolution",
    quote="where θ is the angular resolution (radians), λ is the wavelength of light, and D is the diameter of the "
    "lens' aperture. The factor 1.22 is derived from a calculation of the position of the first dark circular ring "
    "surrounding the central Airy disc of the diffraction pattern.",
)
_MOST = Source(
    cite="Wikipedia, “Magnification”, §Maximum usable magnification",
    url="https://en.wikipedia.org/wiki/Magnification",
    quote="In practice it is considered to be 2× the aperture in millimetres or 50× the aperture in inches; so, a "
    "60 mm diameter telescope has a maximum usable magnification of 120×.",
)
_EMPTY = Source(
    cite="Wikipedia, “Magnification”, §Maximum usable magnification",
    url="https://en.wikipedia.org/wiki/Magnification",
    quote="It occurs when the finest detail the instrument can resolve is magnified to match the finest detail the eye "
    "can see.",
)
_GALILEAN = Source(
    cite="Wikipedia, “Refracting telescope”, §Galilean telescope",
    url="https://en.wikipedia.org/wiki/Refracting_telescope",
    quote="Galileo's most powerful telescope, with a total length of 980 millimeters (39 in), magnified objects about "
    "30 times. … so his telescope produced blurry and distorted images with a narrow field of view.",
)

#: The case's telescope: 980 mm from lens to lens, 30 times: f₁ − f₂ = 980, f₁ = 30·f₂.
_F2 = 980 / 29
_F1 = 30 * _F2
_PUPIL = 4.0


def _galilean_field_arcmin() -> float:
    """The middle ray of a bundle passes the objective's middle unbent, so at the angle ``a`` it reaches the
    eyepiece ``a·L`` from the axis; close behind, the eye takes it in while that is within the pupil's radius:
    ``2·(p/2)/L`` across the sky, whatever the magnification."""
    return math.degrees(2 * (_PUPIL / 2) / (_F1 - _F2)) * 60


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's telescope, and what the case changes."""
    out: dict[str, float | str] = {
        "kind": "kepler",
        "objective_mm": 1000.0,
        "eyepiece_mm": 25.0,
        "aperture_mm": 60.0,
        "pupil_mm": _PUPIL,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="forty",
        unit="",
        # 1 m over 2.5 cm, upside down: −40.
        expected=lambda: -1.0 / 0.025,
        measured=lambda: engine.figures(engine.Telescope()).magnification,
        tolerance=1e-12,
        sources=(_OPENSTAX, _INVERTED),
        setting=_setting(),
    ),
    Case(
        key="moon",
        unit="°",
        # 40 · 0.52° = 20.8°; the engine takes 3474 km at 384,400 km, 0.518°.
        expected=lambda: 40 * 0.52,
        measured=lambda: engine.figures(engine.Telescope()).moon_seen_deg,
        # The source rounds to a hundredth of a degree: half of that is 1 %.
        tolerance=0.01,
        sources=(_MOON, _ANGLES),
        setting=_setting(),
    ),
    Case(
        key="binoculars",
        unit="mm",
        # 30 mm over 8: 3.75 mm.
        expected=lambda: 3.75,
        measured=lambda: (
            engine.figures(engine.Telescope(objective_mm=200.0, eyepiece_mm=25.0, aperture_mm=30.0)).exit_pupil_mm
        ),
        tolerance=1e-12,
        sources=(_EXIT, _EXIT_RULE),
        setting=_setting(objective_mm=200.0, aperture_mm=30.0),
    ),
    Case(
        key="rayleigh",
        unit="″",
        # 1.22 · 550 nm / 60 mm = 1.118·10⁻⁵ rad; 206,265″ to the radian: 2.307″.
        expected=lambda: 1.22 * 550e-9 / 0.06 * 206_265,
        measured=lambda: engine.figures(engine.Telescope()).lens_arcsec,
        # The radian's seconds of arc rounded to a whole number.
        tolerance=1e-5,
        sources=(_RAYLEIGH,),
        setting=_setting(),
    ),
    Case(
        key="empty",
        unit="",
        expected=lambda: 120.0,
        measured=lambda: engine.figures(engine.Telescope(eyepiece_mm=1000 / 120)).most_power,
        tolerance=1e-12,
        sources=(_MOST, _EMPTY),
        setting=_setting(eyepiece_mm=1000 / 120),
    ),
    Case(
        key="keyhole",
        unit="′",
        # 4 mm over 980 mm: 14.0′, under half the moon's 31′.
        expected=_galilean_field_arcmin,
        measured=lambda: (
            60 * engine.figures(engine.Telescope(kind="galilei", objective_mm=_F1, eyepiece_mm=_F2)).field_deg
        ),
        # The same quotient by another way.
        tolerance=1e-9,
        sources=(_GALILEAN,),
        derived=True,
        setting=_setting(kind="galilei", objective_mm=_F1, eyepiece_mm=_F2),
    ),
)
