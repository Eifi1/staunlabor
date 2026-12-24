"""The picture one can look round, checked: the stripes' distance at 30° and 633 nm, against ``d = λ/sin
θ`` (the University of Edinburgh's notes and Wikipedia); the stripes on a piece lit straight on, against
Wikipedia's phase ``πr²/(λl)`` of a point's light (derived); the twin's direction at 20°, against ``2k_R −
k_O``; how far the eye goes until half the ball is out from behind the card, by similar triangles
(derived); what 2 mm of the film still tell apart, by the single slit's first dark place (derived); and
where green light shows a card taken in red, by the grating's equation (derived).

The task's references were written from memory. Gabor's Nobel lecture (nobelprize.org) answered 403 and
was not read; who did what, and when, is Wikipedia's ("Holography", "Physics of optical holography").

Nothing moves by itself: the page draws the browser port (``simulate/hologram.ts``), held to this engine
by ``engine-cases.json``. The expected values are worked by hand from the sources' formulas.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hologram as engine

_URL_POH = "https://en.wikipedia.org/wiki/Physics_of_optical_holography"

_EDINBURGH = Source(
    cite="University of Edinburgh, Modern Optics, Topic 8: Holography (lecture slides, 1999), p. 5",
    url="https://www2.ph.ed.ac.uk/~wjh/teaching/mo/slides/holography/holography.pdf",
    quote="d = λ / sin θ. Example: θ = 30°, and λ = 633nm (He-Ne) then d = 2λ ≈ 1.3µm or 700lines/mm High Frequency. "
    "Need a very high resolution photographic emulsion.",
)
_TWO_WAVES = Source(
    cite="Wikipedia, “Physics of optical holography”, §Two plane waves",
    url=_URL_POH,
    quote="If one of the waves is normally incident to the hologram plate, and the other is incident at an angle θ, "
    "the spacing of the fringes is d=λ/sin⁡θ and the first order diffracted waves will be at angles given by "
    "sin⁡γ=±λ/d=sin⁡θ. One of these is the reconstructed object plane wave, the other is the conjugate wave.",
)
_POINT = Source(
    cite="Wikipedia, “Physics of optical holography”, §Plane wave and point source",
    url=_URL_POH,
    quote="Consider a point source located at the origin which illuminates a photographic plate which is located at a "
    "distance l normal to the z axis. The phase difference between the source and a point (x, y, z) is given "
    "approximately by ϕO=πr²/λl where r²=x²+y²",
)
_TWIN = Source(
    cite="Wikipedia, “Physics of optical holography”, §Two plane waves",
    url=_URL_POH,
    quote="The conjugate wave is: U3=AO AR exp⁡[i(2kR−kO)⋅r] which is a plane wave travelling in the direction 2kR−kO",
)
_SAME = Source(
    cite="Wikipedia, “Physics of optical holography”, §Reconstructing and viewing the holographic image",
    url=_URL_POH,
    quote="An imaging system (an eye or a camera) located in the reconstructed beam 'sees' exactly the same scene as "
    "it would have done when viewing the original. … If several objects were present when the hologram was recorded, "
    "the reconstructed objects move relative to one another, i.e. exhibit parallax, in the same way as the original "
    "objects would have done.",
)
_BROKEN = Source(
    cite="Wikipedia, “Physics of optical holography”, §Fidelity of the reconstructed beam",
    url=_URL_POH,
    quote="Thus, a hologram can be broken up into small pieces and each one will enable the whole of the original "
    "object to be imaged. One does, however, lose information and the spatial resolution gets worse as the size of the "
    'hologram is decreased – the image becomes "fuzzier". The field of view is also reduced, and the viewer will have '
    "to change position to see different parts of the scene.",
)
_SLIT = Source(
    cite="Wikipedia, “Diffraction”, §Single-slit diffraction",
    url="https://en.wikipedia.org/wiki/Diffraction",
    quote="the minimum intensity occurs at an angle θmin given by d sin⁡θmin=λ, where d is the width of the slit and λ "
    "is the wavelength of the light.",
)
_GRATING = Source(
    cite="Wikipedia, “Physics of optical holography”, §Two plane waves",
    url=_URL_POH,
    quote="This shows that the transmission of the photographic plate varies sinusoidally so it acts as a diffraction "
    "grating.",
)
_COLOURS = Source(
    cite="Wikipedia, “Physics of optical holography”, §Reconstructing and viewing the holographic image",
    url=_URL_POH,
    quote="Normally, if a hologram is illuminated by a white light source, each wavelength can be considered to "
    "generate its own holographic reconstruction, and these will vary in size, angle, and distance.",
)

#: The page's sizes, mm, and its laser and a green one, nm, written out again.
_NM = 633.0
_GREEN_NM = 532.0
_CARD, _BALL, _HALF = 80.0, 160.0, 7.0
_AWAY = 250.0
#: Where the ball's middle passes the card's edge: the line from the ball's middle over the edge, on to the eye.
_PEEK_MM = _HALF * (_BALL + _AWAY) / (_BALL - _CARD)
#: Green light leaves the stripes opposite the card at this angle, and there the eye has to be.
_GREEN_DEG = math.degrees(math.asin(math.sin(math.radians(45)) * (1 - _GREEN_NM / _NM)))
_GREEN_EYE_MM = _AWAY * math.tan(math.radians(_GREEN_DEG))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, the whole film, and what the case changes."""
    out: dict[str, float | str] = {
        "eye_mm": 0.0,
        "away_mm": _AWAY,
        "piece_mm": 100.0,
        "middle_mm": 0.0,
        "beam_deg": 45.0,
        "light": "laser",
        "nm": _NM,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="stripes",
        unit="µm",
        # 0.633 µm / sin 30° = 1.266 µm.
        expected=lambda: _NM / 1000 / math.sin(math.radians(30)),
        measured=lambda: engine.figures(engine.Setup(beam_deg=30.0)).spacing_um or 0.0,
        tolerance=1e-9,
        sources=(_EDINBURGH, _TWO_WAVES),
        setting=_setting(beam_deg=30.0),
    ),
    Case(
        key="rings",
        unit="",
        # r = 5 mm either side: 2·25 mm²/(2·0.000633 mm·80 mm) = 493.7.
        expected=lambda: 2 * 5.0**2 / (2 * _NM * 1e-6 * _CARD),
        measured=lambda: engine.figures(engine.Setup(beam_deg=0.0, piece_mm=10.0)).stripes,
        # The source's phase is the first term of a series; the next is r²/(4l²) = 0.1 % of it.
        tolerance=2e-3,
        sources=(_POINT,),
        derived=True,
        setting=_setting(beam_deg=0.0, piece_mm=10.0),
    ),
    Case(
        key="twin",
        unit="°",
        # Along the film: 2·sin 20° − 0 = 0.684, 43.16°.
        expected=lambda: math.degrees(math.asin(2 * math.sin(math.radians(20)))),
        measured=lambda: engine.figures(engine.Setup(beam_deg=20.0)).twin_deg or 0.0,
        tolerance=1e-9,
        sources=(_TWIN,),
        setting=_setting(beam_deg=20.0),
    ),
    Case(
        key="look_round",
        unit="",
        # From the ball's middle over the card's edge: 7·(160 + 250)/80 = 35.9 mm aside, half the ball is out.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup(eye_mm=_PEEK_MM)).ball.share,
        tolerance=1e-9,
        sources=(_SAME,),
        derived=True,
        setting=_setting(eye_mm=_PEEK_MM),
    ),
    Case(
        key="piece",
        unit="mm",
        # 0.000633 mm · 80 mm / 2 mm = 0.0253 mm.
        expected=lambda: _NM * 1e-6 * _CARD / 2.0,
        measured=lambda: engine.figures(engine.Setup(piece_mm=2.0)).detail_mm,
        # The angle for its sine and its tangent, at 1 mm in 80: a part in twelve thousand.
        tolerance=1e-3,
        sources=(_BROKEN, _SLIT),
        derived=True,
        setting=_setting(piece_mm=2.0),
    ),
    Case(
        key="green",
        unit="°",
        # sin θ = sin 45°·(1 − 532/633) = 0.1128: 6.48°.
        expected=lambda: _GREEN_DEG,
        measured=lambda: engine.figures(engine.Setup(eye_mm=_GREEN_EYE_MM, nm=_GREEN_NM)).turned_deg,
        tolerance=1e-9,
        sources=(_GRATING, _COLOURS),
        derived=True,
        setting=_setting(eye_mm=_GREEN_EYE_MM, nm=_GREEN_NM),
    ),
)
