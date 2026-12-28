"""Blue without a dye (the page ``morpho``): the wing scales of a blue *Morpho* butterfly as a stack of thin chitin layers with gaps
between them, the colour it sends back, and what becomes of it when a liquid fills the gaps.

**Which colour** (:func:`centre_nm`). At every layer a little light turns back. The parts from two neighbouring layers are in step where
the way through one layer and one gap and back is a whole wavelength: ``λ = 2(n₁d₁ + n₂d₂)`` (T. Kuntzleman, "The Blue Butterfly
Effect", ChemEdX, after B. Bober and others, J. Chem. Educ. 95, 1004, 2018), with their numbers: chitin 54 nm thick of index 1.56, air
gaps of 142 nm. Light that comes at a slant goes at ``θ₁`` in the layers and ``θ₂`` in the gaps, and ``cos θ`` joins each term, as in any
thin film (Wikipedia, "Thin-film interference").

**How much of it** (:func:`share`). A stack of flat layers without end sideways: one matrix a layer (Wikipedia, "Transfer-matrix method
(optics)"), every reflection to and fro counted, the mean of the two polarisations. Nothing is lost in the layers.

**The brown behind** (:func:`pigment`). Many blue Morphos have a brown pigment, most likely melanin, under the layers (M. A. Giraldo and
D. G. Stavenga, J. Comp. Physiol. A 202, 381, 2016). It is theirs here: a film of 160 nm whose index has the imaginary part
``2.5·exp(−λ/270 nm)``. Held against the light, one sees what the layers let through and the pigment leaves. Lit from the front, what the
layers let through crosses the pigment, :data:`BACK` of it turns back (assumed), and it crosses pigment and layers again.

**The colour on the screen**: daylight as a body at 5778 K, seen by :mod:`colour`.

**What it leaves out.** The real layers are narrow ribs on ridges, of unequal height, and they overlap only in part; that is why the
living wing keeps its blue over a wide range of angles (S. Kinoshita, S. Yoshioka, K. Kawagoe, Proc. R. Soc. B 269, 1417, 2002) while this
smooth stack turns violet. Its mirror is also brighter and its colour purer than the wing's. The scale's lower skin, which reflects blue as
well; chitin's own faint absorption and its index by colour; the liquid's own surface, and that water beads off the wing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, seen

#: Chitin: its refractive index and a layer's thickness, nm.
CHITIN = 1.56
LAYER_NM = 54.0
#: What fills the gaps, by its refractive index: air, liquid nitrogen, methanol, and the oil Giraldo and Stavenga laid scales in.
FILLINGS: tuple[tuple[str, float], ...] = (("air", 1.0), ("nitrogen", 1.2), ("methanol", 1.326), ("oil", 1.515))
#: The pigment's film: its thickness, nm, its imaginary index at naught wavelength and how fast that falls, nm.
PIGMENT_NM = 160.0
PIGMENT_K = 2.5
PIGMENT_FALL_NM = 270.0
#: The share of the light behind the pigment that turns back: assumed.
BACK = 0.3
#: Daylight as a glowing body, K.
DAYLIGHT_K = 5778.0
#: The page's bounds: the filling's index, the gap, nm, the light's slant, degrees, and how many layers.
INDEX = (1.0, 1.56)
GAP_NM = (80.0, 200.0)
TILT_DEG = (0.0, 60.0)
LAYERS = (1, 12)
#: Where a colour ends, nm: the names the page uses for the light sent back. Past 780 nm the stack sends back next to nothing (the widest
#: gaps get there only in a liquid much like chitin), so there is no name for it.
BANDS: tuple[tuple[str, float], ...] = (
    ("ultraviolet", 380.0),
    ("violet", 435.0),
    ("blue", 490.0),
    ("green", 560.0),
    ("yellow", 590.0),
    ("orange", 620.0),
    ("red", math.inf),
)

Rgb = tuple[float, float, float]


@dataclass(frozen=True)
class Wing:
    #: The refractive index between the layers, the gap, nm, the light's slant in the air, degrees, and the number of layers.
    index: float = 1.0
    gap_nm: float = 142.0
    tilt_deg: float = 0.0
    layers: int = 8

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.index, INDEX, "the gaps' index lies between air's and chitin's"),
            (self.gap_nm, GAP_NM, "a gap is 80 to 200 nm wide"),
            (self.tilt_deg, TILT_DEG, "the light comes at 0 to 60 degrees"),
            (self.layers, LAYERS, "there are 1 to 12 layers"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)
        if self.layers != int(self.layers):
            raise ValueError("layers are counted whole")


def inside_cos(tilt_deg: float, index: float) -> float:
    """``cos θ`` in a stuff of ``index`` for light that came at ``tilt_deg`` through the air: Snell's law."""
    return math.sqrt(1 - (math.sin(math.radians(tilt_deg)) / index) ** 2)


def ways_nm(wing: Wing) -> tuple[float, float]:
    """The way there and back through one layer and through one gap, as the light counts it, nm."""
    layer = 2 * CHITIN * LAYER_NM * inside_cos(wing.tilt_deg, CHITIN)
    return layer, 2 * wing.index * wing.gap_nm * inside_cos(wing.tilt_deg, wing.index)


def centre_nm(wing: Wing) -> float:
    """``λ = 2(n₁d₁cos θ₁ + n₂d₂cos θ₂)``: the wavelength at which all layers send back in step."""
    return sum(ways_nm(wing))


def _one_way(nm: float, wing: Wing, layer: float, gap: float) -> float:
    """The share sent back for one polarisation, whose waves meet ``layer`` and ``gap`` as these admittances."""
    through, between = (math.pi * way / nm for way in ways_nm(wing))
    chitin = (math.cos(through), math.sin(through) / layer, layer * math.sin(through))
    filling = (math.cos(between), math.sin(between) / gap, gap * math.sin(between))
    # The matrix ((a, ib), (ic, d)) of all layers so far.
    a, b, c, d = 1.0, 0.0, 0.0, 1.0
    for k in range(2 * wing.layers - 1):
        same, up, down = filling if k % 2 else chitin
        a, b, c, d = a * same - b * down, a * up + b * same, c * same + d * down, d * same - c * up
    back = (gap * (a - d)) ** 2 + (gap * gap * b - c) ** 2
    return back / ((gap * (a + d)) ** 2 + (gap * gap * b + c) ** 2)


def share(nm: float, wing: Wing) -> float:
    """The share of the light of wavelength ``nm`` that the stack sends back, the mean of both polarisations."""
    if not (math.isfinite(nm) and nm > 0):
        raise ValueError("a wavelength is more than naught")
    layer, gap = inside_cos(wing.tilt_deg, CHITIN), inside_cos(wing.tilt_deg, wing.index)
    upright = _one_way(nm, wing, CHITIN * layer, wing.index * gap)
    return (upright + _one_way(nm, wing, CHITIN / layer, wing.index / gap)) / 2


def pigment(nm: float) -> float:
    """The share of the light of wavelength ``nm`` that the pigment lets through once: ``exp(−4π·k·d/λ)``."""
    return math.exp(-4 * math.pi * PIGMENT_K * math.exp(-nm / PIGMENT_FALL_NM) * PIGMENT_NM / nm)


def spectrum(wing: Wing) -> list[float]:
    """:func:`share` at each of the site's wavelengths."""
    return [share(nm, wing) for nm in WAVELENGTHS_NM]


def front(sent_back: list[float]) -> Rgb:
    """The wing lit from the front, for the stack's :func:`spectrum`, as linear red, green and blue: 1 for a white sheet."""
    light = [r + BACK * ((1 - r) * pigment(nm)) ** 2 for nm, r in zip(WAVELENGTHS_NM, sent_back, strict=True)]
    return seen(lamp(DAYLIGHT_K), light)


def against_light(sent_back: list[float]) -> Rgb:
    """The wing held against a white window: what the layers let through and the pigment leaves."""
    return seen(lamp(DAYLIGHT_K), [(1 - r) * pigment(nm) for nm, r in zip(WAVELENGTHS_NM, sent_back, strict=True)])


def band(nm: float) -> str:
    """The name of the light of wavelength ``nm``, one of :data:`BANDS`."""
    return next(name for name, end in BANDS if nm < end)


@dataclass(frozen=True)
class WingFigures:
    #: The ways there and back through a layer and a gap, nm, their sum, its colour's name, and the share sent back there, %.
    layer_way_nm: float
    gap_way_nm: float
    centre_nm: float
    band: str
    centre_pct: float
    #: The wing's colour from the front and against the light, linear.
    front: Rgb
    against: Rgb


def figures(wing: Wing) -> WingFigures:
    """The page's numbers for ``wing``."""
    layer, gap = ways_nm(wing)
    centre = centre_nm(wing)
    sent_back = spectrum(wing)
    return WingFigures(
        layer_way_nm=layer,
        gap_way_nm=gap,
        centre_nm=centre,
        band=band(centre),
        centre_pct=100 * share(centre, wing),
        front=front(sent_back),
        against=against_light(sent_back),
    )
