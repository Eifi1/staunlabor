"""Sugar turns the light: polarised light through a tube of sugar water, seen from the side
and through a second filter; every colour's plane turns at its own rate, and which way it
turns tells the molecule from its mirror image.

The exhibit is a tube of sugar solution with a lamp and a polarising filter at one end.
From the side one sees coloured stripes along it, which move when the filter is turned
(University of Texas, "Polarization: Karo Syrup"; Oberlin, "Barber Pole").

**The turn** (:func:`turn_deg`) is Biot's law, ``α = [α]·l·c`` (English Wikipedia,
"Specific rotation"; Mahurin, Compton and Zare, *J. Chem. Educ.* 76, 1234, 1999): length in
decimetres, sugar in grams a millilitre. Positive is to the right, clockwise for one who
looks towards the lamp, as chemists count. ``[α]`` in sodium's yellow: cane sugar 66.517
(NIST, SRM 17f), grape sugar 52.7, once its two ring forms have settled, and fruit sugar −92
(Wikipedia); invert sugar, cane sugar split into the two, is taken as their mean. A share of
mirror molecules counts the other way (:func:`excess`).

**By colour** (:func:`specific`) it is Drude's law with one resonance, ``[α] ∝ 1/(λ² − λ₀²)``,
``λ₀`` = 146 nm (Lowry and Richards 1924, as Mahurin and others quote it). For cane sugar it
follows the sugar makers' own formula (OIML R 14, annex A) to 0.2 % from 380 to 780 nm,
though that is given for 540 to 633 only. The other sugars are given the same shape: for
grape sugar it holds in green (Bureau of Standards, Circular 44, 1918), for fruit sugar it is
assumed.

**From the side** (:func:`side`). Small particles scatter most light across the direction it
swings in and none along it, as ``sin²`` of the angle between the swing and the way to the
eye (dipole scattering). With the first filter ``p`` to the right of upright and the eye far
to the side of a level tube, that is ``cos²(p + α − δ)``: bright once in every half turn of the
light, so a colour's stripes stand ``180°/([α]·c)`` apart (:func:`stripe_cm`). ``δ``
(:func:`tilt_deg`, derived) is why the stripes lean: a ray that leaves the round tube off its
middle is bent, so it was scattered at another angle, ``arcsin h − arcsin(h/n)`` at the height
``h`` (the axis 0, the rim 1). The light also crosses less liquid there, ``√(1 − (h/n)²)``.
``n`` is a straight line in the sugar from water to 50 % by weight (Wikipedia, "List of
refractive indices"; the density Circular 44's), :func:`index`; it is 1.3720 at 25 %, where
the list has 1.3723.

**Through the second filter** (:func:`through`), ``q`` to the right of upright: Malus's law,
``cos²(q − p − α)``. **White light** is a lamp of 3000 K shown as white (:mod:`colour`).

**What it leaves out.** ``[α]`` changes a little with the concentration (grape sugar's by 3 %
at the page's strongest) and with the temperature. Fine particles scatter blue better than
red; here every colour alike. Light scattered twice, light the syrup swallows, the glass (thin
enough to change nothing), reflections at the wall, filters that are not perfect.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

#: Sodium's yellow, at which ``[α]`` is given, and Drude's one resonance, nm.
YELLOW_NM = 589.44
RESONANCE_NM = 146.0

#: ``[α]`` at sodium's yellow, 20 °C, °·ml/(g·dm).
CANE = 66.517
GRAPE = 52.7
FRUIT = -92.0
SUGARS: dict[str, float] = {"cane": CANE, "grape": GRAPE, "fruit": FRUIT, "invert": (GRAPE + FRUIT) / 2}
#: The most sugar the page puts into 100 ml, g: about what stays dissolved at 20 °C.
MOST_G: dict[str, float] = {"cane": 85.0, "grape": 45.0, "fruit": 85.0, "invert": 85.0}

#: The page's single colours, nm: a helium–neon laser, sodium, mercury, an argon laser.
LIGHTS: dict[str, float] = {"red": 632.9914, "yellow": YELLOW_NM, "green": 546.2271, "blue": 456.9}

#: The sugar makers' scale (OIML R 14): 26.016 g of cane sugar in 100 ml and 200 mm of it
#: turn these wavelengths, nm, by these angles, °.
NORMAL_G = 26.016
SCALE: tuple[tuple[float, float], ...] = ((546.2271, 40.777), (589.44, 34.626), (632.9914, 29.751))
#: Mahurin, Compton and Zare's own fit along such a tube, ``A/(λ² − λ₀²)``, and from which
#: wavelength to which they measured.
LAB_A = 2.17e7
LAB_NM = 131.0
LAB_FROM_TO = (456.9, 785.0)

#: Water's refractive index, and by how much a gram of sugar in a millilitre raises it.
WATER_INDEX = 1.333
INDEX_PER_G_ML = (1.42 - WATER_INDEX) / (0.5 * 1.229567)

LEAST_CM = 10.0
MOST_CM = 100.0
LAMP_K = 3000.0
_SOURCE = colour.lamp(LAMP_K)
_LUMINOUS = [s * colour.matching(nm)[1] for nm, s in zip(colour.WAVELENGTHS_NM, _SOURCE, strict=True)]


@dataclass(frozen=True)
class Tube:
    """The sugar and how much of it is in 100 ml, g; the share of mirror molecules, %; the
    tube's length, cm; both filters' angle to the right of upright, °, for one who looks
    towards the lamp; and the light, ``white`` or one of :data:`LIGHTS`."""

    sugar: str = "cane"
    g_per_100ml: float = 50.0
    mirror_percent: float = 0.0
    cm: float = 100.0
    filter_deg: float = 0.0
    eyepiece_deg: float = 90.0
    light: str = "white"

    def __post_init__(self) -> None:
        if self.sugar not in SUGARS:
            raise ValueError(f"the sugar is one of {', '.join(SUGARS)}")
        if not 0 <= self.g_per_100ml <= MOST_G[self.sugar]:
            raise ValueError(f"100 ml hold 0 to {MOST_G[self.sugar]:g} g of this sugar")
        if not 0 <= self.mirror_percent <= 100:
            raise ValueError("the share of mirror molecules is 0 to 100 %")
        if not LEAST_CM <= self.cm <= MOST_CM:
            raise ValueError(f"the tube is {LEAST_CM:g} to {MOST_CM:g} cm long")
        if not (0 <= self.filter_deg <= 180 and 0 <= self.eyepiece_deg <= 180):
            raise ValueError("a filter's angle is 0 to 180°")
        if self.light != "white" and self.light not in LIGHTS:
            raise ValueError(f"the light is white or one of {', '.join(LIGHTS)}")


def specific(sugar: str, nm: float) -> float:
    """``[α]`` of ``sugar`` at ``nm``, °·ml/(g·dm), by Drude's law."""
    if not 380 <= nm <= 780:
        raise ValueError("a wavelength is 380 to 780 nm")
    return SUGARS[sugar] * (YELLOW_NM**2 - RESONANCE_NM**2) / (nm**2 - RESONANCE_NM**2)


def excess(mirror_percent: float) -> float:
    """What the one hand is ahead of the other: 1 without mirror molecules, 0 at half and half."""
    return 1 - 2 * mirror_percent / 100


def turn_deg(tube: Tube, nm: float, cm: float) -> float:
    """How far the light's plane has turned after ``cm`` of the tube, °, to the right positive."""
    if not 0 <= cm <= tube.cm:
        raise ValueError("the place is in the tube")
    # Plus naught: half and half turns fruit sugar by −0.0 otherwise.
    return specific(tube.sugar, nm) * excess(tube.mirror_percent) * (cm / 10) * (tube.g_per_100ml / 100) + 0.0


def stripe_cm(tube: Tube, nm: float) -> float | None:
    """From one bright stripe of a colour to the next, cm: half a turn; none where nothing turns."""
    per_cm = abs(turn_deg(tube, nm, tube.cm)) / tube.cm
    return 180 / per_cm if per_cm > 0 else None


def index(g_per_100ml: float) -> float:
    """The solution's refractive index."""
    return WATER_INDEX + INDEX_PER_G_ML * g_per_100ml / 100


def tilt_deg(height: float, n: float) -> float:
    """By how much a ray leaving the tube at ``height`` (−1 to 1) was aimed off level inside, °."""
    if not -1 <= height <= 1:
        raise ValueError("the height is -1 to 1")
    return math.degrees(math.asin(height) - math.asin(height / n))


def _cos2(deg: float) -> float:
    return math.cos(math.radians(deg)) ** 2


def _white(tube: Tube, cm: float, turned_deg: float) -> tuple[float, float, float]:
    """White light of which each colour keeps ``cos²`` of its own turn plus ``turned_deg``."""
    return colour.seen(_SOURCE, [_cos2(turned_deg + turn_deg(tube, nm, cm)) for nm in colour.WAVELENGTHS_NM])


def side(tube: Tube, cm: float, height: float) -> tuple[float, ...]:
    """The light one sees from the side at ``cm`` and ``height``: linear red, green and blue
    of white light, or the one share of a single colour; 1 is the brightest the axis gets."""
    n = index(tube.g_per_100ml)
    turned = tube.filter_deg - tilt_deg(height, n)
    deep = math.sqrt(1 - (height / n) ** 2)
    if tube.light == "white":
        return tuple(deep * c for c in _white(tube, cm, turned))
    return (deep * _cos2(turned + turn_deg(tube, LIGHTS[tube.light], cm)),)


def end(tube: Tube) -> tuple[float, ...]:
    """The light behind the second filter, as :func:`side` gives it."""
    turned = tube.filter_deg - tube.eyepiece_deg
    if tube.light == "white":
        return _white(tube, tube.cm, turned)
    return (_cos2(turned + turn_deg(tube, LIGHTS[tube.light], tube.cm)),)


def through(tube: Tube) -> float:
    """The share of the light, as bright as the eye takes it, that the second filter lets through."""
    if tube.light != "white":
        return end(tube)[0]
    turned = tube.filter_deg - tube.eyepiece_deg
    passed = sum(
        w * _cos2(turned + turn_deg(tube, nm, tube.cm)) for nm, w in zip(colour.WAVELENGTHS_NM, _LUMINOUS, strict=True)
    )
    return passed / sum(_LUMINOUS)


@dataclass(frozen=True)
class SugarlightFigures:
    #: The turn at the tube's end in red and in blue, or twice that of the one colour, °.
    red_deg: float
    blue_deg: float
    #: From stripe to stripe in the same two, cm; none where nothing turns.
    red_stripe_cm: float | None
    blue_stripe_cm: float | None
    #: The share of the light behind the second filter.
    through: float


def figures(tube: Tube) -> SugarlightFigures:
    """The page's numbers for ``tube``."""
    red, blue = (LIGHTS["red"], LIGHTS["blue"]) if tube.light == "white" else (LIGHTS[tube.light],) * 2
    return SugarlightFigures(
        red_deg=turn_deg(tube, red, tube.cm),
        blue_deg=turn_deg(tube, blue, tube.cm),
        red_stripe_cm=stripe_cm(tube, red),
        blue_stripe_cm=stripe_cm(tube, blue),
        through=through(tube),
    )


def index_difference(tube: Tube, nm: float) -> float:
    """By how much the solution's index differs between left and right circular light,
    ``n_L − n_R = α·λ/(π·l)``: the two waves a level swing is made of get out of step."""
    return math.radians(turn_deg(tube, nm, tube.cm)) * nm * 1e-9 / (math.pi * tube.cm / 100)


def sugar_g_per_100ml(sugar: str, turned_deg: float, nm: float, cm: float) -> float:
    """The sugar in 100 ml from the turn it makes: what the sugar maker reads off."""
    return 100 * turned_deg / (specific(sugar, nm) * cm / 10)
