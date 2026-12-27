"""The sulphur leaves, the silver stays (the page ``silver``): a black spoon on kitchen foil in salt water.

The black on silver is silver sulphide, Ag₂S: silver that has joined up with sulphur from the air. Laid on aluminium in a
conducting bath, the spoon is one pole of a galvanic cell whose poles touch: aluminium gives electrons up, the sulphide takes
them, its silver becomes metal again and its sulphur goes into the water. A polishing cloth takes the whole layer away, the
silver in it included.

**The reactions.** ``Ag₂S + 2e⁻ → 2Ag + S²⁻`` (−0.69 V) and ``Al(OH)₃ + 3e⁻ → Al + 3OH⁻`` (−2.31 V), this one backwards
(Wikipedia, "Standard electrode potential (data page)"); the cell's standard voltage is their difference, 1.62 V. The
Canadian Conservation Institute (CCI Notes 9/7) describes it by way of hydrogen: the aluminium corrodes, hydrogen forms and
reduces the tarnish. Either way each Ag₂S takes two electrons, so the balance below is the same.

**The balance** (:func:`figures`). A layer of thickness ``d`` on an area ``A`` holds ``n = ρ·d·A/M`` moles of Ag₂S. They take
the charge ``Q = 2·F·n`` and ``2n/3`` moles of aluminium, and give ``2n`` moles of silver and ``n`` of sulphur: Faraday's law.

**The time** is set, not predicted: the reader says in how many minutes the layer is gone, and the current is taken as steady,
``I = Q/t``. A household recipe that Wikipedia passes on has five minutes,
in a bath of baking soda; the Institute's has washing soda. The page's has salt: the electrons are as many, the pace may differ. How fast it really goes depends on the bath, its
warmth, the contact and the foil's skin.

**What stays behind** (``pores``). The silver of a layer fills only 60 % of the room the sulphide took. If the film keeps its
height, 40 % of it are pores: conservators find "a porous metallic film" (Schalm and others 2018, a hydrogen plasma on 220 nm of
tarnish) and "rough particles that leave a dull, matte finish" (CCI Notes 9/7, this very method).

**The colour** (:func:`look`). From 10 to 100 nm the layer goes "from yellow through red-brown to blue", above it is black
(CCI, "Understanding how silver objects tarnish"). Where one colour passes to the next within that range is assumed: thirds.

**What it leaves out.** The aluminium that makes hydrogen without touching any sulphide, so the figure for it is the least; the
silver a polish takes beyond the tarnish, so that figure is the least too; the copper in most silver; that the layer is
uneven and changes in patches; that aluminium can turn inert under its own corrosion.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Way = Literal["foil", "apart", "polish"]
Look = Literal["silver", "yellow", "brown", "blue", "black"]

#: The charge of a mole of electrons, C, and grams a mole.
FARADAY_C_MOL = 96_485.33212331
SILVER_G_MOL = 107.87
SULPHUR_G_MOL = 32.06
ALUMINIUM_G_MOL = 26.982
#: Grams a cubic centimetre: silver sulphide at 25 °C, silver and aluminium at 20 °C.
SULPHIDE_G_CM3 = 7.234
SILVER_G_CM3 = 10.503
ALUMINIUM_G_CM3 = 2.699
#: The electrons a silver sulphide takes and an atom of aluminium gives.
TAKES = 2
GIVES = 3
#: The standard potentials against hydrogen, V.
SULPHIDE_V = -0.69
ALUMINIUM_V = -2.31
#: The colours' range, nm: yellow begins at the first, black at the last; between them thirds (assumed).
COLOURS_NM = (10.0, 40.0, 70.0, 100.0)
#: A coat of silver on another metal, nm (assumed: a hundredth of a millimetre).
COAT_NM = 10_000.0


@dataclass(frozen=True)
class Spoon:
    #: The foil touches the spoon, lies apart from it, or a cloth rubs instead.
    way: Way = "foil"
    #: d: the black layer's thickness at the start.
    layer_nm: float = 200.0
    #: A: the tarnished surface, front and back.
    area_cm2: float = 100.0
    #: t: how long it takes until the layer is gone.
    minutes: float = 5.0

    def __post_init__(self) -> None:
        if self.way not in ("foil", "apart", "polish"):
            raise ValueError("the foil touches, lies apart, or a cloth polishes")
        if not (math.isfinite(self.layer_nm) and 10 <= self.layer_nm <= 400):
            raise ValueError("the layer is 10 to 400 nm thick")
        if not (math.isfinite(self.area_cm2) and 10 <= self.area_cm2 <= 1000):
            raise ValueError("the surface is 10 to 1000 cm²")
        if not (math.isfinite(self.minutes) and 1 <= self.minutes <= 30):
            raise ValueError("it takes 1 to 30 minutes")


@dataclass(frozen=True)
class SilverFigures:
    #: The share of the layer that is gone, what is left of it, and its colour.
    part: float
    left_nm: float
    look: Look
    #: The whole layer at the start, and the silver in it.
    tarnish_mg: float
    bound_mg: float
    #: So far: silver back on the spoon, silver in the cloth, sulphur in the water, aluminium used.
    silver_mg: float
    lost_mg: float
    sulphur_mg: float
    aluminium_mg: float
    #: The charge so far, the steady current, and the standard voltage of the cell.
    charge_c: float
    current_ma: float
    volts: float
    #: The layer's silver as solid metal, and the share of pores if the film keeps its height.
    solid_nm: float
    pores: float
    #: What a foil as large as the silver loses over the whole, and how many such polishings a coat of silver lasts.
    foil_nm: float
    coat_times: float


def look(layer_nm: float) -> Look:
    """The colour of a layer this thick."""
    yellow, brown, blue, black = COLOURS_NM
    if layer_nm < yellow:
        return "silver"
    if layer_nm < brown:
        return "yellow"
    if layer_nm < blue:
        return "brown"
    return "blue" if layer_nm <= black else "black"


def figures(spoon: Spoon, minute: float) -> SilverFigures:
    """The spoon after so many minutes."""
    if not (math.isfinite(minute) and 0 <= minute <= spoon.minutes):
        raise ValueError("a moment between the start and the end")
    part = 0.0 if spoon.way == "apart" else minute / spoon.minutes
    foil = part if spoon.way == "foil" else 0.0
    molar = 2 * SILVER_G_MOL + SULPHUR_G_MOL
    tarnish_mg = SULPHIDE_G_CM3 * spoon.layer_nm * 1e-7 * spoon.area_cm2 * 1000
    mmol = tarnish_mg / molar
    bound_mg = 2 * mmol * SILVER_G_MOL
    charge_c = TAKES * FARADAY_C_MOL * mmol / 1000
    aluminium_mg = TAKES / GIVES * mmol * ALUMINIUM_G_MOL
    solid_nm = bound_mg / 1000 / SILVER_G_CM3 / spoon.area_cm2 * 1e7
    left_nm = spoon.layer_nm * (1 - part)
    return SilverFigures(
        part=part,
        left_nm=left_nm,
        look=look(left_nm),
        tarnish_mg=tarnish_mg,
        bound_mg=bound_mg,
        silver_mg=bound_mg * foil,
        lost_mg=bound_mg * part if spoon.way == "polish" else 0.0,
        sulphur_mg=mmol * SULPHUR_G_MOL * foil,
        aluminium_mg=aluminium_mg * foil,
        charge_c=charge_c * foil,
        current_ma=charge_c / (spoon.minutes * 60) * 1000 if spoon.way == "foil" else 0.0,
        volts=SULPHIDE_V - ALUMINIUM_V,
        solid_nm=solid_nm,
        pores=1 - solid_nm / spoon.layer_nm,
        foil_nm=aluminium_mg / 1000 / ALUMINIUM_G_CM3 / spoon.area_cm2 * 1e7,
        coat_times=COAT_NM / solid_nm,
    )
