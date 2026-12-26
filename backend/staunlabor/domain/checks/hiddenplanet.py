"""The planet in its star's glare, checked against the numbers of Traub and Oppenheimer's chapter: the light the Earth and Jupiter
send back beside the sun, the Earth's warmth at 10 µm, the young planets of HR 8799 in the near infrared, the telescope that parts
the Earth from its star, and how even the wave has to be.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import direct_imaging as engine

_CHAPTER = "W. A. Traub, B. R. Oppenheimer, “Direct Imaging of Exoplanets”, in S. Seager (ed.), Exoplanets (University of Arizona Press, 2010)"
_URL = "https://www.amnh.org/content/download/53052/796511/file/direct-imaging-of-exoplanets.pdf"
_VISIBLE = Source(
    cite=f"{_CHAPTER}, equations (14) to (17)",
    url=_URL,
    quote="For example, the visible contrasts of the Earth/Sun and Jupiter/Sun systems at maximum elongation, assuming that they reflect "
    "as Lambert spheres, are Cvis(E) ≃ 2.1 × 10⁻¹⁰ (16) Cvis(J) ≃ 1.4 × 10⁻⁹ (17)",
)
_INFRARED = Source(
    cite=f"{_CHAPTER}, equations (22) and (23)",
    url=_URL,
    quote="The infrared contrast CIR of a planet-star system is estimated by assuming that both bodies are uniformly luminous blackbodies. "
    "… for a solar system twin we find these contrast values at a reference wavelength of λ = 10 µm CIR(E) ≃ 8.2 × 10⁻⁸ (23)",
)
_YOUNG = Source(
    cite=f"{_CHAPTER}, section 1.1",
    url=_URL,
    quote="The planets are at angular separations of 1.7, 1.0, and 0.6 arcsec from the star (68, 38, and 24 AU at 40 pc distance). "
    "The H-band planet-star contrasts (ratio of planet to star flux) are about 10⁻⁵, i.e., roughly 12 mag fainter.",
)
_YOUNG_PLANET = Source(
    cite="Wikipedia, “HR 8799 d”, infobox (December 2026)",
    url="https://en.wikipedia.org/wiki/HR_8799_d",
    quote="It has a mass 9±3 times that of Jupiter and a radius 26% larger than Jupiter's.",
)
_APART = Source(
    cite=f"{_CHAPTER}, table 2",
    url=_URL,
    quote="Distance 10 pc … Telescope diameter (min) at 0.5 µm 3.1 m … Telescope diameter D is from θ = nλ/D, where n = 3 is intermediate "
    "between the theoretical minimum for an internal coronagraph (n = 2) and an experimentally demonstrated value (n = 4).",
)
_EVEN = Source(
    cite=f"{_CHAPTER}, equations (124) and (125)",
    url=_URL,
    quote="For example, if we desire C = 10⁻¹⁰, and we have N = 64, then hrms must be about λ/10,000. … In the visible, this means that the "
    "DM must control the reflected wavefront to an accuracy of hrms = 0.5 Å.",
)

#: Ten parsecs in light-years.
_TEN_PC = 32.616
_EARTH = engine.Setup("earth", _TEN_PC, 6.0, 0.5, "on", 0.01)
_JUPITER = engine.Setup("jupiter", _TEN_PC, 6.0, 0.5, "on", 0.03)
_WARM = engine.Setup("earth", _TEN_PC, 40.0, 10.0, "on", 5.0)
_HR_8799 = engine.Setup("young", 133.0, 8.0, 1.65, "on", 5.0)
_SMALL = engine.Setup("earth", _TEN_PC, 3.1, 0.5, "on", 0.01)
#: Half an ångström.
_HALF = engine.Setup("earth", _TEN_PC, 6.0, 0.5, "off", 0.05)


def _error_for(contrast: float) -> float:
    """The speckles grow with the error's square: from their light at half an ångström to the error that gives ``contrast``."""
    return _HALF.rough_nm * math.sqrt(contrast / engine.figures(_HALF).ripple)


CASES: tuple[Case, ...] = (
    Case(
        key="earth",
        unit="",
        expected=lambda: 2.1e-10,
        measured=lambda: engine.figures(_EARTH).contrast,
        # Two digits are given.
        tolerance=0.02,
        sources=(_VISIBLE,),
        setting=dict(asdict(_EARTH)),
    ),
    Case(
        key="jupiter",
        unit="",
        expected=lambda: 1.4e-9,
        measured=lambda: engine.figures(_JUPITER).contrast,
        tolerance=0.02,
        sources=(_VISIBLE,),
        setting=dict(asdict(_JUPITER)),
    ),
    Case(
        key="warm",
        unit="",
        expected=lambda: 8.2e-8,
        measured=lambda: engine.figures(_WARM).glow,
        tolerance=0.01,
        sources=(_INFRARED,),
        setting=dict(asdict(_WARM)),
    ),
    Case(
        key="young",
        unit="",
        expected=lambda: 1e-5,
        measured=lambda: engine.figures(_HR_8799).contrast,
        # "About", for three planets together.
        tolerance=0.1,
        sources=(_YOUNG, _YOUNG_PLANET),
        setting=dict(asdict(_HR_8799)),
    ),
    Case(
        key="telescope",
        unit="m",
        expected=lambda: 3.1,
        measured=lambda: engine.figures(_SMALL).least_m,
        tolerance=0.005,
        sources=(_APART,),
        setting=dict(asdict(_SMALL)),
    ),
    Case(
        key="even",
        unit="nm",
        expected=lambda: 0.05,
        measured=lambda: _error_for(1e-10),
        # "About λ/10,000" is 0.045 nm rounded up.
        tolerance=0.1,
        sources=(_EVEN,),
        setting=dict(asdict(_HALF)),
    ),
)
