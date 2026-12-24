"""Seeing without light (the page ``electronmicroscope``): the finest detail a light
microscope and an electron microscope can still separate, over seven things from a hair
down to neighbouring atoms.

**The limit** (:func:`light_detail_nm`, :func:`spread_nm`). A lens draws a point as a small
disc, the wider the longer the wave and the narrower the cone it takes in: two points are
just told apart ``0.61·λ/(n·sin α)`` from each other. The formula is the same for both
microscopes, as the notes of Northwestern University's course and M. Weyland and D. A.
Muller (arXiv:2008.12870, 2005) have it; E. Abbe's own has 0.5 in place of 0.61. The best
light objectives work in oil with ``n·sin α`` = 1.4, taken here as fixed.

**The electrons' wave.** ``λ = h/√(2meU·(1 + eU/2mc²))``, shared with the exhibit of the
single electrons (:func:`electron_interference.wavelength_pm`): 3.7 pm at 100 kV.

**The lens** (:func:`error_nm`). A round magnetic lens bends the outer rays too strongly
and draws a disc of ``Cs·α³`` (O. Scherzer showed in 1936 that no round, steady lens
without charges in the beam escapes it). A wide opening makes the wave's disc small and
the lens's large; the image is as fine as the larger of the two (:func:`detail_nm`), the
course's "simple argument". Both are equal at ``(0.61·λ/Cs)^¼`` (:func:`best_mrad`), which
leaves ``0.69·(Cs·λ³)^¼`` (:func:`best_nm`). ``Cs`` is 1.2 mm, a 200 kV instrument's in
Weyland and Muller. For a lens with a corrector it is 5 µm: **this page's choice**, which
gives 0.054 nm at 300 kV, near the 0.047 nm R. Erni and others resolved there in 2009.

**The picture** (:func:`smear_nm`). The drawing smears each thing with a bell curve as wide
as makes two dots ``detail`` apart keep a dip between them, at 71 % of their brightness.

**What it leaves out.** The rays' colour error (electrons of unequal speed), vibration and
the noise of too few electrons; that two discs do not simply take turns: calculated with
waves and refocused, Weyland and Muller get 0.16 nm where the simple sum gave them 0.28.
How little a thin thing darkens the beam. That electrons pass only through a slice of some 100 nm,
so that a hair or a cell is cut or looked at from outside with a scanning microscope. That
they destroy what they show: in living matter single atoms cannot be seen directly at any
voltage (H. Rose, 2005). And the tricks with glowing molecules by which light microscopes
get below their own limit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.electron_interference import wavelength_pm

#: Rayleigh's number: two discs of light just told apart.
RAYLEIGH = 0.61
#: The opening ``n·sin α`` of a very good light objective, in oil.
LIGHT_OPENING = 1.4
#: The lens's error ``Cs`` in mm: a round magnetic lens, and one with a corrector (this page's choice).
LENSES: dict[str, float] = {"round": 1.2, "corrected": 0.005}
#: The bell curve's width in the finest details, and from how many of them across a shape is called seen.
SMEAR = 0.35
SHAPE = 3.0
#: The bounds: the light's colour in nm, the voltage in kV, the lens's opening in mrad.
LIGHT_NM = (380.0, 750.0)
KILOVOLTS = (20.0, 400.0)
OPENING_MRAD = (1.0, 40.0)


@dataclass(frozen=True)
class Specimen:
    #: What one wants to see, nm across, and how much the drawn field of view spans, nm.
    size_nm: float
    field_nm: float


#: From a hair's thickness to the distance between two atoms of graphene.
SPECIMENS: dict[str, Specimen] = {
    "hair": Specimen(80_000.0, 160_000.0),
    "blood": Specimen(7_200.0, 16_000.0),
    "bacterium": Specimen(2_000.0, 4_000.0),
    "flu": Specimen(100.0, 200.0),
    "mosaic": Specimen(18.0, 150.0),
    "dna": Specimen(2.0, 8.0),
    "atoms": Specimen(0.142, 0.9),
}

Seen = Literal["hidden", "blurred", "shape"]


@dataclass(frozen=True)
class Look:
    """One thing under both microscopes: the light's colour, the electrons' voltage, how
    far their lens is open (the cone's half angle), and which lens it is."""

    specimen: str = "flu"
    light_nm: float = 550.0
    kilovolts: float = 100.0
    opening_mrad: float = 6.6
    lens: str = "round"

    def __post_init__(self) -> None:
        if self.specimen not in SPECIMENS:
            raise ValueError(f"the specimen is one of {', '.join(SPECIMENS)}")
        if self.lens not in LENSES:
            raise ValueError(f"the lens is one of {', '.join(LENSES)}")
        if not (math.isfinite(self.light_nm) and LIGHT_NM[0] <= self.light_nm <= LIGHT_NM[1]):
            raise ValueError("visible light has 380 to 750 nm")
        if not (math.isfinite(self.kilovolts) and KILOVOLTS[0] <= self.kilovolts <= KILOVOLTS[1]):
            raise ValueError("the voltage is 20 to 400 kV")
        if not (math.isfinite(self.opening_mrad) and OPENING_MRAD[0] <= self.opening_mrad <= OPENING_MRAD[1]):
            raise ValueError("the lens is open 1 to 40 mrad")


@dataclass(frozen=True)
class Image:
    #: The finest detail, nm, the bell curve that draws it, nm, and what is seen of the specimen.
    detail_nm: float
    smear_nm: float
    seen: Seen


@dataclass(frozen=True)
class LookFigures:
    light: Image
    electrons: Image
    #: The electrons' wave in pm, and how many times shorter than the light's it is.
    wave_pm: float
    shorter: float
    #: The two discs of the electron lens, nm: the wave's and the lens's own.
    spread_nm: float
    error_nm: float
    #: The best opening for this voltage and lens, mrad, and the detail it gives, nm.
    best_mrad: float
    best_nm: float
    #: How many times finer than the light's the electrons' picture is.
    finer: float


def light_detail_nm(light_nm: float) -> float:
    """``0.61·λ/(n·sin α)`` for the oil objective."""
    return RAYLEIGH * light_nm / LIGHT_OPENING


def spread_nm(kilovolts: float, opening_mrad: float) -> float:
    """``0.61·λ/α``: the wave's disc. pm over mrad are nm; so small an angle is its own sine."""
    return RAYLEIGH * wavelength_pm(1000 * kilovolts) / opening_mrad


def error_nm(lens: str, opening_mrad: float) -> float:
    """``Cs·α³``: the round lens's disc. A mm times a cubed mrad is a thousandth of a nm."""
    return LENSES[lens] * opening_mrad**3 / 1000


def detail_nm(kilovolts: float, lens: str, opening_mrad: float) -> float:
    """The larger of the two discs."""
    return max(spread_nm(kilovolts, opening_mrad), error_nm(lens, opening_mrad))


def best_mrad(kilovolts: float, lens: str) -> float:
    """``(0.61·λ/Cs)^¼``: where both discs are alike."""
    return (1000 * RAYLEIGH * wavelength_pm(1000 * kilovolts) / LENSES[lens]) ** 0.25


def best_nm(kilovolts: float, lens: str) -> float:
    """``0.61^¾·(Cs·λ³)^¼``: the finest detail this lens allows."""
    return spread_nm(kilovolts, best_mrad(kilovolts, lens))


def smear_nm(detail: float) -> float:
    """The bell curve's standard deviation with which the drawing is smeared."""
    return SMEAR * detail


def seen(size_nm: float, detail: float) -> Seen:
    """Under one finest detail across it is lost, from three on its shape shows."""
    across = size_nm / detail
    return "hidden" if across < 1 else "blurred" if across < SHAPE else "shape"


def _image(size_nm: float, detail: float) -> Image:
    return Image(detail_nm=detail, smear_nm=smear_nm(detail), seen=seen(size_nm, detail))


def figures(look: Look) -> LookFigures:
    size = SPECIMENS[look.specimen].size_nm
    light = light_detail_nm(look.light_nm)
    electrons = detail_nm(look.kilovolts, look.lens, look.opening_mrad)
    wave = wavelength_pm(1000 * look.kilovolts)
    return LookFigures(
        light=_image(size, light),
        electrons=_image(size, electrons),
        wave_pm=wave,
        shorter=1000 * look.light_nm / wave,
        spread_nm=spread_nm(look.kilovolts, look.opening_mrad),
        error_nm=error_nm(look.lens, look.opening_mrad),
        best_mrad=best_mrad(look.kilovolts, look.lens),
        best_nm=best_nm(look.kilovolts, look.lens),
        finer=light / electrons,
    )
