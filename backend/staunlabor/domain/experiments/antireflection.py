"""Glasses without a glare: a clear layer on glass, a quarter of a wave thick, whose own reflection cancels the glass's.

The exhibit is a pair of glasses, one lens bare and one with a layer on its front, a bright window mirrored in both. The layer grows
from nothing: the mirrored window fades, and what is left of it turns violet.

**Two reflections.** Light meeting a boundary between two clear materials at right angles is thrown back by the amplitude
``r = (n₁ − n₂)/(n₁ + n₂)`` (Wikipedia, "Anti-reflective coating" and "Fresnel equations"), a share ``r²`` of its energy: 4 % at glass of
index 1.5. With a layer of index ``n`` there are two boundaries, air to layer, ``a = (1 − n)/(1 + n)``, and layer to glass,
``b = (n − n_g)/(n + n_g)``, and the second wave has gone through the layer twice, ``2·n·d`` further. A quarter of a wave thick,
``d = λ/(4n)``, it comes back half a wave late and works against the first.

**All reflections together** (:func:`reflected`). The light goes on bouncing inside the layer; all the waves that come back add up to
``r = (a + b·e^{2iδ})/(1 + a·b·e^{2iδ})``, ``δ = 2π·n·d/λ`` (the geometric series of the bounces, derived; at a quarter wave it is
``R = ((n_g − n²)/(n_g + n²))²``, as RP Photonics' "Anti-reflection Coatings" and J. C. Wyant's notes, Optics 505, have it). The page draws
``a`` as the front's wave and the rest, ``r − a``, as the one from inside the layer: their sum is exact. ``R`` is naught only if both are
as strong, ``n = √n_g`` (1.23 for glass of 1.52); magnesium fluoride, 1.38, leaves 1.26 %. A layer denser than the glass turns its
front's wave over and not the back's, and reflects more than the glass alone.

**What the eye sees** (:func:`figures`). Daylight, taken as a glowing body at 5778 K as the rings under the lens have it, reflected colour
by colour and seen by :mod:`colour` (the CIE's 1931 observer, sRGB): ``visible`` is the reflection's brightness as a share of the daylight's.
``mean`` is the plain mean over 400 to 700 nm, which RP Photonics gives as about 1.5 %.

**What it leaves out.** Light at a slant (the least reflection then moves to shorter waves); the indices' change with the colour; anything
the layer swallows; the lens's back; the several layers of today's glasses, which reflect far less than one; and how a layer is made.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, seen, tristimulus

#: Daylight, as a glowing body at the Sun's temperature, K.
DAYLIGHT_K = 5778.0
#: What the page can set: the layer's and the glass's index, the layer's thickness and the light followed, nm.
LAYER_N = (1.1, 2.4)
GLASS_N = (1.5, 1.9)
THICKNESS_NM = (0.0, 400.0)
WAVE_NM = (400.0, 700.0)
#: A hundredth of a per cent: a reflection below it counts as gone, a change below it as none.
LEAST = 1e-4

_DAYLIGHT = lamp(DAYLIGHT_K)
_DAYLIGHT_Y = tristimulus(_DAYLIGHT)[1]


def _within(name: str, value: float, ends: tuple[float, float]) -> None:
    if not ends[0] <= value <= ends[1]:
        raise ValueError(f"{name} is from {ends[0]:g} to {ends[1]:g}")


@dataclass(frozen=True)
class Setup:
    #: n: the layer's index; at first magnesium fluoride's.
    layer_n: float = 1.38
    #: d: the layer's thickness, nm; naught for bare glass.
    thickness_nm: float = 0.0
    #: n_g: the glass's index; at first crown glass.
    glass_n: float = 1.52
    #: λ: the colour of light the waves are drawn for, its wavelength in air, nm.
    wave_nm: float = 550.0

    def __post_init__(self) -> None:
        _within("the layer's index", self.layer_n, LAYER_N)
        _within("the glass's index", self.glass_n, GLASS_N)
        _within("the thickness", self.thickness_nm, THICKNESS_NM)
        _within("the wavelength", self.wave_nm, WAVE_NM)


@dataclass(frozen=True)
class NoglareFigures:
    #: a: the wave thrown back at the front, its share of the incoming wave's height; below naught, turned over.
    first: float
    #: r − a: the wave from inside the layer, in step with the incoming one and a quarter wave off it.
    second_re: float
    second_im: float
    #: 2nd/λ: how many wavelengths further the second wave has gone.
    behind: float
    #: The share of the light thrown back at λ, by this surface and by the bare glass.
    share: float
    bare: float
    #: The share of daylight thrown back, as bright as the eye sees it, and the plain mean over 400 to 700 nm.
    visible: float
    mean: float
    #: The reflection's colour, linear red, green and blue, 1 for all the daylight.
    rgb: tuple[float, float, float]
    #: λ/(4n): the layer a quarter of a wave thick; √n_g: the index that leaves nothing.
    quarter_nm: float
    ideal_n: float
    #: What the layer does to the light at λ: bare, gone, same, less, more.
    does: str


def reflected(s: Setup, nm: float) -> complex:
    """``r = (a + b·e^{2iδ})/(1 + a·b·e^{2iδ})``: all the light of ``nm`` thrown back, its height and lag."""
    a = (1 - s.layer_n) / (1 + s.layer_n)
    b = (s.layer_n - s.glass_n) / (s.layer_n + s.glass_n)
    inside = b * cmath.exp(4j * math.pi * s.layer_n * s.thickness_nm / nm)
    return (a + inside) / (1 + a * inside)


def _does(s: Setup, share: float, bare: float) -> str:
    if s.thickness_nm == 0:
        return "bare"
    if share < LEAST:
        return "gone"
    if abs(share - bare) < LEAST:
        return "same"
    return "less" if share < bare else "more"


def figures(s: Setup) -> NoglareFigures:
    first = (1 - s.layer_n) / (1 + s.layer_n)
    r = reflected(s, s.wave_nm)
    share = abs(r) ** 2
    bare = ((1 - s.glass_n) / (1 + s.glass_n)) ** 2
    shares = [abs(reflected(s, nm)) ** 2 for nm in WAVELENGTHS_NM]
    back = [light * part for light, part in zip(_DAYLIGHT, shares, strict=True)]
    middle = [part for nm, part in zip(WAVELENGTHS_NM, shares, strict=True) if WAVE_NM[0] <= nm <= WAVE_NM[1]]
    return NoglareFigures(
        first=first,
        second_re=r.real - first,
        second_im=r.imag,
        behind=2 * s.layer_n * s.thickness_nm / s.wave_nm,
        share=share,
        bare=bare,
        visible=tristimulus(back)[1] / _DAYLIGHT_Y,
        mean=sum(middle) / len(middle),
        rgb=seen(_DAYLIGHT, shares),
        quarter_nm=s.wave_nm / (4 * s.layer_n),
        ideal_n=math.sqrt(s.glass_n),
        does=_does(s, share, bare),
    )
