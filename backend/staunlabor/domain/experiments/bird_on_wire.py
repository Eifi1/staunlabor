"""The bird on the wire (the page ``birdwire``): why ten thousand volts under both feet do nothing, and what changes when
the bird touches a second thing.

A current needs a voltage between two points. A bird on a bare conductor has both feet on the same one, and what lies
between them is only what the line's own current drops over a few centimetres of metal.

**Between the feet.** The conductor's resistance over the feet's distance, ``R_w = R'·d``, with ``R'`` from a maker's
table (General Cable, TransPowr ACSR: Sparrow, Penguin and Drake, alternating current at 75 °C, and the current each may
carry). The bird lies beside this piece of wire, a current divider: ``U = I·R_w·R_b/(R_w + R_b)`` and ``U/R_b`` through the
bird.

**The bird's resistance.** Nelson measured a live eagle (electrodes on the skin of the wing joints and on the toes), as the
Avian Power Line Interaction Committee reports it (2006): 280 V drove 6.3 mA and the eagle breathed faster; at 400 to 500 V
and 9 to 12 mA it convulsed. 280 V over 6.3 mA are 44.4 kΩ, the page's start. Farm birds have 800 to 7000 Ω (Sparrey and
others 1993, as quoted by Beutel and others 2019). Nobody's foot-to-foot value was found.

**Charging.** The line's voltage alternates, so the bird, a small capacitor against the ground, is charged and discharged all
the time: ``I_c = 2π·f·C·U_E`` with a sphere's ``C = 4π·ε₀·r``, 20 cm across (the Physics Van's rough calculation). Rather too
large, for the wire beside the bird, at the same voltage, shields part of it.

**A second point.** Three conductors, 120° apart, have ``U`` between two of them and ``U/√3`` to earth. If the bird touches
the earthed mast or the next conductor, that voltage lies across it: ``U/R_b``.

**What it leaves out.** The magnetic field of the line's current, which adds a voltage of the same size round the loop of legs
and wire (millivolts still); arcs, which carry the current without a touch and break the bird's skin down, so its resistance
is not constant; the mast's and the ground's resistance; the feathers, a very good insulator when dry; corona.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Wire = Literal["thin", "middle", "thick"]
Touch = Literal["wire", "earth", "other"]

#: Sparrow, Penguin and Drake: ohms per 1000 feet (60 Hz, 75 °C), the amperes they may carry, inches across.
WIRES: dict[str, tuple[float, float, float]] = {
    "thin": (0.337, 185.0, 0.316),
    "middle": (0.116, 365.0, 0.563),
    "thick": (0.0262, 910.0, 1.108),
}
#: Metres in 1000 feet, millimetres in an inch.
KFT_M = 304.8
INCH_MM = 25.4

TOUCHES = ("wire", "earth", "other")
#: What the sliders allow: the feet's distance, cm, the voltage between two conductors, kV, the bird's resistance, kΩ.
FEET_CM = (1.0, 30.0)
LINE_KV = (0.4, 380.0)
BIRD_KOHM = (0.8, 100.0)

#: Nelson's eagle: from here it breathed faster, from here it convulsed.
BREATH_A = 0.0063
CRAMP_A = 0.009

#: The grid's frequency in Europe, the bird as a sphere, the electric constant.
GRID_HZ = 50.0
BIRD_RADIUS_M = 0.1
EPS0 = 8.8541878128e-12

#: A torch battery's voltage, to compare with.
BATTERY_V = 1.5


@dataclass(frozen=True)
class Perch:
    wire: Wire = "middle"
    #: The current in the conductor, the feet's distance, the voltage between two conductors, the bird's resistance.
    current_a: float = 200.0
    feet_cm: float = 5.0
    line_kv: float = 20.0
    bird_kohm: float = 44.4
    #: What the bird touches besides its own conductor: nothing, the earthed mast, the next conductor.
    touch: Touch = "wire"

    def __post_init__(self) -> None:
        if self.wire not in WIRES:
            raise ValueError("the conductor is thin, middle or thick")
        if self.touch not in TOUCHES:
            raise ValueError("the bird touches its wire alone, the earth or the other wire")
        most = WIRES[self.wire][1]
        if not 0 <= self.current_a <= most:
            raise ValueError(f"this conductor carries 0 to {most:g} A")
        for value, (low, high), what in (
            (self.feet_cm, FEET_CM, "cm between the feet"),
            (self.line_kv, LINE_KV, "kV between the conductors"),
            (self.bird_kohm, BIRD_KOHM, "kilohms of the bird"),
        ):
            if not low <= value <= high:
                raise ValueError(f"{low:g} to {high:g} {what}")


@dataclass(frozen=True)
class PerchFigures:
    #: The conductor's thickness, its resistance per metre and between the feet.
    wire_mm: float
    ohm_m: float
    between_ohm: float
    #: The voltage between the feet and the current it drives through the bird.
    feet_v: float
    feet_a: float
    #: How much wire has a battery's 1.5 V along it; none without a current.
    battery_m: float | None
    #: A conductor against the earth, and the current that charges and discharges the bird.
    earth_v: float
    charge_a: float
    #: Across the bird from its conductor to the earth, to the other conductor, and the currents these drive.
    other_v: float
    earth_a: float
    other_a: float
    #: The greatest of the bird's currents as it sits, and what the eagle did at it.
    bird_a: float
    level: Literal["calm", "breath", "cramp"]


def figures(p: Perch) -> PerchFigures:
    """The page's numbers for one perch; every voltage and current is a root mean square."""
    per_kft, _, inches = WIRES[p.wire]
    ohm_m = per_kft / KFT_M
    between = ohm_m * p.feet_cm / 100
    bird = p.bird_kohm * 1000
    feet_v = p.current_a * between * bird / (between + bird)
    line_v = p.line_kv * 1000
    earth_v = line_v / math.sqrt(3)
    charge_a = 2 * math.pi * GRID_HZ * 4 * math.pi * EPS0 * BIRD_RADIUS_M * earth_v
    currents = {"wire": max(charge_a, feet_v / bird), "earth": earth_v / bird, "other": line_v / bird}
    bird_a = currents[p.touch]
    return PerchFigures(
        wire_mm=inches * INCH_MM,
        ohm_m=ohm_m,
        between_ohm=between,
        feet_v=feet_v,
        feet_a=feet_v / bird,
        battery_m=BATTERY_V / (p.current_a * ohm_m) if p.current_a > 0 else None,
        earth_v=earth_v,
        charge_a=charge_a,
        other_v=line_v,
        earth_a=currents["earth"],
        other_a=currents["other"],
        bird_a=bird_a,
        level="cramp" if bird_a >= CRAMP_A else "breath" if bird_a >= BREATH_A else "calm",
    )
