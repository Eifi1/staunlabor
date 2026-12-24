"""Red light through the finger (the page ``oximeter``): a clip shines two colours through a
fingertip and reads from what comes out how much oxygen the arteries' blood carries.

**The two colours** (:data:`SPECTRUM`). Blood's red pigment, haemoglobin, swallows red light
(660 nm) ten times as strongly without oxygen as with it, and infrared light (940 nm) less
strongly without than with: Scott Prahl's table of molar extinction coefficients (OMLC),
every 20 nm. Blood of the saturation ``S`` lies between the two, ``S·ε(loaded) +
(1 − S)·ε(empty)`` (:func:`extinction`).

**What comes out** (:func:`light`). Beer and Lambert's law: each further layer of blood lets the
same share of the light through. Between two beats a share of its own comes through the rest of
the finger for each colour; at the beat the arteries widen by a thin layer more and the light dips
by it. How deep, as a logarithm (:func:`swing`), depends on the layer and the blood alone: whatever
stays the same all the time cancels.

**The ratio** (:func:`ratio`). The red dip over the infrared one: the layer's thickness cancels too
and the colour of the blood is left. Light does not go straight through a finger, though, it is
scattered, and the infrared light's way through the arteries' new blood is only some 0.65 times as
long as the red light's (Blaney, Sassaroli and Fantini 2024, :data:`PATHS`, the value at which the
law meets the usual calibration between 90 and 100 %).

**The reading.** Devices are calibrated on volunteers: ``S = 1.10 − 0.25·R``
(:func:`by_calibration`), a common straight line, here Texas Instruments' reference design as
Blaney and others give it. The law solved for ``S`` with both ways equally long
(:func:`by_law`) is what a device would show that knew nothing of the scattering.

**What it leaves out.** That the detour changes with the blood and from finger to finger, which is
why each kind of sensor is calibrated for itself; noise, stray light and the lamps' own width in
colour, which make a weak signal and a dark filter matter in a real device; haemoglobin that has
carbon monoxide or nothing at all to carry. The pulse's shape and the finger's own dimness are
assumed; the veins' blood is taken to carry 25 points of a hundred less than the arteries'.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Haemoglobin's molar extinction coefficients, 1/(cm·mol/l): wavelength in nm, with oxygen, without.
SPECTRUM: tuple[tuple[int, float, float], ...] = (
    (620, 942.0, 6509.6),
    (640, 442.0, 4345.2),
    (660, 319.6, 3226.56),
    (680, 277.6, 2407.92),
    (700, 290.0, 1794.28),
    (720, 348.0, 1325.88),
    (740, 446.0, 1115.88),
    (760, 586.0, 1548.52),
    (780, 710.0, 1075.44),
    (800, 816.0, 761.72),
    (820, 916.0, 693.76),
    (840, 1022.0, 692.36),
    (860, 1092.0, 694.32),
    (880, 1154.0, 726.44),
    (900, 1198.0, 761.84),
    (920, 1224.0, 777.36),
    (940, 1214.0, 693.44),
    (960, 1186.0, 525.56),
    (980, 1128.0, 359.656),
    (1000, 1024.0, 206.784),
)
#: The clip's two colours, nm.
RED_NM = 660
INFRARED_NM = 940
#: Whole blood's haemoglobin, g/l, and its molar mass, g/mol, as Prahl reckons with them.
HB_G_L = 150.0
HB_G_MOL = 64_500.0

#: The infrared light's way through the beating blood over the red light's.
PATHS = 0.65
#: The calibration's straight line: the reading at R = 0 and what it loses for each 1 of R.
CALIBRATION = (1.10, 0.25)
#: The share of the infrared light that comes through the finger between two beats (assumed).
INFRARED_THROUGH = 0.05
#: How much less loaded the veins' blood is than the arteries' (assumed, a body at rest).
VEINS_LESS = 0.25
#: The share of a beat in which the arteries widen; the rest of it they narrow again (assumed).
RISE = 0.2

#: The bounds: the arteries' saturation, the beat's layer of blood in mm, the share of the red light that
#: comes through the finger between two beats, the veins' share of the blood that beats.
SATURATION = (0.7, 1.0)
LAYER_MM = (0.02, 0.3)
RED_THROUGH = (0.0001, 0.1)
VEINS = (0.0, 0.5)


@dataclass(frozen=True)
class Finger:
    #: How much of the arteries' haemoglobin carries oxygen.
    saturation: float = 0.98
    #: How much more blood the light passes at the height of a beat, mm on the red light's way.
    layer_mm: float = 0.1
    #: The share of the red light that comes through between two beats.
    red_through: float = 0.02
    #: The share of the beating blood that is the veins'.
    veins: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.saturation) and SATURATION[0] <= self.saturation <= SATURATION[1]):
            raise ValueError("the arteries' blood is 70 to 100 % loaded")
        if not (math.isfinite(self.layer_mm) and LAYER_MM[0] <= self.layer_mm <= LAYER_MM[1]):
            raise ValueError("a beat brings 0.02 to 0.3 mm of blood")
        if not (math.isfinite(self.red_through) and RED_THROUGH[0] <= self.red_through <= RED_THROUGH[1]):
            raise ValueError("0.01 to 10 % of the red light comes through")
        if not (math.isfinite(self.veins) and VEINS[0] <= self.veins <= VEINS[1]):
            raise ValueError("the veins have at most half of the beat")


def extinction(nm: int, saturation: float) -> float:
    """``S·ε(loaded) + (1 − S)·ε(empty)`` at one of the table's wavelengths, 1/(cm·mol/l)."""
    for wavelength, loaded, empty in SPECTRUM:
        if wavelength == nm:
            return saturation * loaded + (1 - saturation) * empty
    raise ValueError("the table has every 20 nm from 620 to 1000")


def beating(finger: Finger) -> float:
    """The saturation of the blood that beats: the arteries', mixed with the veins' share of it."""
    return finger.saturation - finger.veins * VEINS_LESS


def beat(phase: float) -> float:
    """How much of the beat's layer is there, 0 to 1, over one beat from 0 to 1."""
    p = phase % 1
    if p < RISE:
        return (1 - math.cos(math.pi * p / RISE)) / 2
    return (1 + math.cos(math.pi * (p - RISE) / (1 - RISE))) / 2


def light(finger: Finger, nm: int, filled: float) -> float:
    """The share of a lamp's light that reaches the detector with ``filled`` of the beat's layer there."""
    if nm not in (RED_NM, INFRARED_NM):
        raise ValueError("the clip has 660 and 940 nm")
    if not 0 <= filled <= 1:
        raise ValueError("the layer is there from none to all of it")
    red = nm == RED_NM
    through = finger.red_through if red else INFRARED_THROUGH
    way_cm = finger.layer_mm / 10 * (1 if red else PATHS) * filled
    absorbed = extinction(nm, beating(finger)) * HB_G_L / HB_G_MOL * way_cm
    return through * 10**-absorbed


def swing(finger: Finger, nm: int) -> float:
    """``ln(I₀/I)``: how far the beat dims this colour, near the share of the light it takes."""
    return math.log(light(finger, nm, 0.0) / light(finger, nm, 1.0))


def ratio(finger: Finger) -> float:
    """``R``: the red light's dip over the infrared light's."""
    return swing(finger, RED_NM) / swing(finger, INFRARED_NM)


def by_calibration(r: float) -> float:
    """The saturation a calibrated device reads from ``R``."""
    return CALIBRATION[0] - CALIBRATION[1] * r


def by_law(r: float, paths: float = 1.0) -> float:
    """The law solved for the saturation, ``paths`` the infrared light's way over the red light's."""
    red_loaded, red_empty = extinction(RED_NM, 1.0), extinction(RED_NM, 0.0)
    ir_loaded, ir_empty = extinction(INFRARED_NM, 1.0), extinction(INFRARED_NM, 0.0)
    return (red_empty - r * paths * ir_empty) / (red_empty - red_loaded + r * paths * (ir_loaded - ir_empty))


@dataclass(frozen=True)
class OximeterFigures:
    #: The saturation of the blood that beats.
    beating: float
    #: How far the beat dims the red and the infrared light, and the first over the second.
    red_swing: float
    infrared_swing: float
    ratio: float
    #: What a calibrated device reads, and what the bare law would.
    calibrated: float
    law: float


def figures(finger: Finger) -> OximeterFigures:
    """The page's numbers for one finger."""
    r = ratio(finger)
    return OximeterFigures(
        beating=beating(finger),
        red_swing=swing(finger, RED_NM),
        infrared_swing=swing(finger, INFRARED_NM),
        ratio=r,
        calibrated=by_calibration(r),
        law=by_law(r),
    )
