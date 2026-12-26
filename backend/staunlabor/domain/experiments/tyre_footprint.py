"""A car on four postcards (the page ``tyrepressure``): how large the patch is that a tyre stands on.

**The model.** The tyre is a limp bag full of air. Where it lies flat on the road, the air presses on it from inside with its
overpressure ``p`` and the road presses back just as hard, so each wheel's share of the weight, ``m·g/n``, needs the patch
``A = m·g/(n·p)``. Turned round: the ground feels the tyre's pressure, whatever the vehicle weighs. M. G. Pottinger ("The
Pneumatic Tire", NHTSA 2006, quoted in Wikipedia's "Contact patch") has the direction, more load a larger patch, more air a
smaller one; L. Zinn (VeloNews, 27 March 2012, quoted in Wikipedia's "Bicycle tire") the rule itself: 100 pounds on 100 psi
stand on one square inch. The patch is measured in postcards, A6 of ISO 216, 105 mm by 148 mm.

**The patch's shape** is only for the drawing. A car's is a rectangle of 15 cm (chosen) whose length grows: on the Land Cruiser
of an ARB article (M. Allen, 2011) letting air out made the print longer and left its width alone. A bicycle's is an ellipse 6.7
times as long as wide, the mean of A. E. Dressel's ink prints (dissertation, University of Wisconsin-Milwaukee, 2013).

**A real tyre does not keep to the rule**, and the page shows by how much: its sidewalls are stiff and carry a part, and the
pressure under it is uneven. Tielking and Abraham (Texas Transportation Institute, report 1184-3F, 1992): the mean pressure of a
footprint "can be above or below the inflation pressure, depending on tire load". :data:`FOCUS` are the prints of one tyre at ten
pressures (Selig and others, J. Phys.: Conf. Ser. 364, 012014, 2012), read off their figure 6, in thousands of pixels: with the
air doubled from 1 to 2 bar the patch keeps 64 % and not 50.

**What it leaves out**: the sidewalls and the tread's grooves, an uneven load on the axles, driving, braking and bends, the
tyre's warmth, the ground's own give, and at which pressure a tyre may be driven at all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: A postcard, A6 of ISO 216, m.
POSTCARD_M = (0.105, 0.148)
#: How many wheels carry each vehicle.
WHEELS = {"car": 4, "bike": 2}
#: How much of a car's tyre stands on the road across it, m (chosen).
CAR_WIDTH_M = 0.15
#: How many times as long as wide a bicycle's patch is: Dressel's mean.
BIKE_LONG = 6.7
#: What the engine takes: the whole vehicle's mass, kg, and the tyres' overpressure, bar.
MASS_KG = (10.0, 5_000.0)
BAR = (0.2, 15.0)
#: How hard others press on the ground, kPa: the rough values of Wikipedia's "Ground pressure".
GROUNDS_KPA = {"snowshoes": 3.5, "shoes": 17.0, "horse": 170.0, "racer": 620.0}
#: One tyre's prints (Selig and others 2012, figure 6, read off by eye): bar, and thousands of pixels.
FOCUS = (
    (0.5, 143.0),
    (1.0, 117.0),
    (1.2, 104.0),
    (1.4, 93.0),
    (1.6, 90.0),
    (1.8, 74.5),
    (2.0, 74.5),
    (2.2, 74.5),
    (2.4, 66.0),
    (3.0, 46.0),
)
#: The pressure at which the comparison calls both patches 100 %, bar.
FOCUS_AT_BAR = 2.0


@dataclass(frozen=True)
class Rig:
    #: "car" on four tyres or "bike" on two.
    kind: str = "car"
    #: Everything on the wheels, kg.
    mass_kg: float = 1_400.0
    #: What the gauge shows: the air's pressure above the air outside, bar.
    bar: float = 2.3

    def __post_init__(self) -> None:
        if self.kind not in WHEELS:
            raise ValueError("the vehicle is a car or a bike")
        if not MASS_KG[0] <= self.mass_kg <= MASS_KG[1]:
            raise ValueError("the vehicle weighs 10 to 5000 kg")
        if not BAR[0] <= self.bar <= BAR[1]:
            raise ValueError("the tyres hold 0.2 to 15 bar")


#: A bicycle with its rider (chosen), what the page's switch sets.
BIKE = Rig("bike", 85.0, 6.0)


@dataclass(frozen=True)
class TyrepressureFigures:
    #: What one wheel carries, N.
    load_n: float
    #: A, the patch under one tyre, cm², and how many postcards that is.
    patch_cm2: float
    postcards: float
    #: All patches together, cm².
    total_cm2: float
    #: The patch as drawn, cm: along the way and across it.
    long_cm: float
    wide_cm: float
    #: How many times as hard as a person in flat shoes the vehicle presses on the ground.
    times_shoes: float


def per_kg_cm2(kpa: float) -> float:
    """``g/p``: how much ground one kilogram stands on where the ground is pressed with ``kpa``, cm²."""
    if not kpa > 0:
        raise ValueError("a pressure on the ground is above naught")
    return 10 * G0 / kpa


def figures(rig: Rig) -> TyrepressureFigures:
    """The page's numbers for one vehicle."""
    wheels = WHEELS[rig.kind]
    load = rig.mass_kg * G0 / wheels
    # 1 bar is 10 N on a square centimetre.
    patch = load / (10 * rig.bar)
    wide = 100 * CAR_WIDTH_M if rig.kind == "car" else math.sqrt(4 * patch / (math.pi * BIKE_LONG))
    return TyrepressureFigures(
        load_n=load,
        patch_cm2=patch,
        postcards=patch / (10_000 * POSTCARD_M[0] * POSTCARD_M[1]),
        total_cm2=wheels * patch,
        long_cm=patch / wide if rig.kind == "car" else BIKE_LONG * wide,
        wide_cm=wide,
        times_shoes=100 * rig.bar / GROUNDS_KPA["shoes"],
    )


def compared() -> list[tuple[float, float, float]]:
    """The measured tyre beside the rule: bar, the print and the model's patch, both in per cent of what they are at 2 bar."""
    whole = dict(FOCUS)[FOCUS_AT_BAR]
    return [(bar, 100 * pixels / whole, 100 * FOCUS_AT_BAR / bar) for bar, pixels in FOCUS]
