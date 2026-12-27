"""The electric guitar's pickup, checked: the tone the pickup by the neck does not hear and the fourth partial with it, how
much weaker the open string is by the bridge, and what an inch of string heard at once does to high tones, all against
Tillman's article of 2000; the first partial read off the page's signal against Russell's plucked string and Tillman's
place (derived); and two coils, one turned round, against the string's signal "doubled" in Wikipedia's article.

The task's references hold for the hum and the magnetised string, but neither Wikipedia article gives a formula for the
pickup's place; Tillman's does. His figures for the bridge pickup's silent tone (1274 Hz) do not follow from his own
numbers (25.5/1.625 of 82.4 Hz is 1293 Hz), so none is used here. Nothing here is a measurement of a guitar.

What is measured is the engine's :func:`figures`, :func:`response` and :func:`signal_m_s`; the expected values are the
sources' figures, or their formulas by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import guitar_pickup as engine

_URL_PLACE = "https://till.com/articles/PickupResponse"
_CITE_PLACE = "J. D. Tillman, “Response Effects of Guitar Pickup Position and Width” (2000, updated 2002)"

_SILENT = Source(
    cite="J. D. Tillman, “Response Effects of Guitar Pickup Mixing” (2000, updated 2002), fig. 1: low E string, 82.4 Hz, "
    "25.5 inch scale",
    url="https://till.com/articles/PickupMixing",
    quote="Neck pickup, 6.375 inches from the bridge. First peak is 165 Hz; nulls every 330 Hz.",
)
_FOURTH = Source(
    cite=f"{_CITE_PLACE}, “Pickups and a vibrating string”",
    url=_URL_PLACE,
    quote="Fourth harmonic. This is an interesting case because there is a node positioned exactly over the neck pickup "
    "and the pickup will not have any output at this frequency.",
)
_WEAKER = Source(
    cite=f"{_CITE_PLACE}, “Pickup response due to position”, fig. 6",
    url=_URL_PLACE,
    quote="Note that the low end of the response drops off as the pickup moves toward the brige. The output of the open "
    "string is roughly 10dB lower on the brige pickup compared to the neck pickup.",
)
_WIDTH = Source(
    cite=f"{_CITE_PLACE}, “Effects of pickup width”, fig. 12",
    url=_URL_PLACE,
    quote="The filtering effect of a 1.0 inch wide pickup on the low E string. -3dB point 1820 Hz, first null 4200 Hz.",
)
_FORMULA = Source(
    cite=f"{_CITE_PLACE}, “Effects of pickup width”, the equation's text",
    url=_URL_PLACE,
    quote="Vwidepickup = ((2 Lscale Fopen)/(pi Wpickup Fstring)) sin((pi Xpickup Fstring)/(Lscale Fopen)) "
    "sin((pi Wpickup Fstring)/(2 Lscale Fopen))",
)
_RUSSELL = Source(
    cite="D. A. Russell, “The Plucked Fixed-Fixed String”, Acoustics and Vibration Animations, Penn State",
    url="https://www.acs.psu.edu/drussell/Demos/Pluck-Fourier/Pluck-Fourier.html",
    quote="When a string is plucked, it is pulled aside to a transverse distance h at a distance d from one end, "
    "and then released from rest. … A_n = (2h/(n²π²)) (L²/(d(L − d))) sin(dnπ/L)",
)
_SPEED = Source(
    cite="N. G. Horton, T. R. Moore, “Modeling the magnetic pickup of an electric guitar”, Am. J. Phys. 77, 144 (2009), "
    "§III D",
    url="https://doi.org/10.1119/1.2990663",
    quote="Because magnetic guitar pickups convert the velocity of the guitar string into an electric signal, the time "
    "derivatives of the curves in Figs. 12 and 13 determine the current generated in a coil surrounding the magnets.",
)
_DOUBLED = Source(
    cite="Wikipedia, “Pickup (music technology)”, §Humbuckers",
    url="https://en.wikipedia.org/wiki/Pickup_(music_technology)",
    quote="Since ambient hum from electrical devices reaches the coils as common-mode noise, it induces an equal voltage "
    "in each coil, but 180 degrees out of phase between the two voltages. These effectively cancel each other, while the "
    "signal from the guitar string is doubled.",
)

#: By hand, not from the engine: inches, and the page's string and pluck.
_INCH = 0.0254
_F1 = 440 * 2 ** (-29 / 12)
_L, _P, _H = 25.5 * _INCH, 0.1, 0.002
_NECK = 6.375 * _INCH
_PAGE = engine.Setup()
_QUIET = replace(_PAGE, hum_m_s=0.0)
_POINT = replace(_PAGE, width_m=0.0)
_BRIDGE = replace(_POINT, pickup_m=1.625 * _INCH)
_TURNED = replace(_PAGE, coils="turned")
#: How many moments of one swing the first partial is read off.
_MOMENTS = 4800


def _db(share: float) -> float:
    return 20 * math.log10(share)


def _first_by_hand() -> float:
    """``2π·f₁·a₁`` of the plucked string, times the place's sine, times the width's ``sin(u)/u``."""
    swing = 2 * _H * _L**2 / (math.pi**2 * _P * (_L - _P)) * math.sin(math.pi * _P / _L)
    u = math.pi * _INCH / (2 * _L)
    return 2 * math.pi * _F1 * swing * math.sin(math.pi * _NECK / _L) * math.sin(u) / u


def _first_off_the_signal() -> float:
    """The first partial of one swing of the page's signal, without hum."""
    turns = [i / _MOMENTS for i in range(_MOMENTS)]
    parts = [engine.signal_m_s(_QUIET, k / _F1) * math.sin(2 * math.pi * k) for k in turns]
    return 2 * abs(sum(parts)) / _MOMENTS


CASES: tuple[Case, ...] = (
    Case(
        key="silent",
        unit="Hz",
        # 82.4 · 25.5/6.375 = 329.6, "330 Hz".
        expected=lambda: 82.4 * 25.5 / 6.375,
        measured=lambda: engine.figures(_PAGE).silent_hz,
        # The source rounds the low E to 82.4 Hz; the engine has 82.407.
        tolerance=1e-3,
        sources=(_SILENT,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="fourth",
        unit="m/s",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_PAGE).levels_m_s[3],
        tolerance=1e-12,
        sources=(_FOURTH,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="weaker",
        unit="dB",
        # sin(π·1.625/25.5) against sin(π/4): 11.0 dB.
        expected=lambda: 10.0,
        measured=lambda: _db(engine.figures(_POINT).levels_m_s[0] / engine.figures(_BRIDGE).levels_m_s[0]),
        # The source says "roughly".
        tolerance=0.12,
        sources=(_WEAKER,),
        setting=asdict(_BRIDGE),
    ),
    Case(
        key="width",
        unit="dB",
        expected=lambda: -3.0,
        measured=lambda: _db(engine.response(_PAGE, 1820) / engine.response(_POINT, 1820)),
        # The source finds the tone with a rounded number, 0.866·L·f/w; there the formula gives −2.87 dB.
        tolerance=0.05,
        sources=(_WIDTH,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="first",
        unit="m/s",
        expected=_first_by_hand,
        measured=_first_off_the_signal,
        # A sum over 4800 moments against the sine it holds.
        tolerance=1e-6,
        sources=(_RUSSELL, _SPEED, _FORMULA),
        derived=True,
        setting=asdict(_QUIET),
    ),
    Case(
        key="doubled",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_TURNED).levels_m_s[0] / engine.figures(_PAGE).levels_m_s[0],
        # The two coils stand 18 mm apart: 2·cos(π·9/647.7) = 1.998.
        tolerance=2e-3,
        sources=(_DOUBLED,),
        setting=asdict(_TURNED),
    ),
)
