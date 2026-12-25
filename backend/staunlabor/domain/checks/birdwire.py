"""The bird on the wire, checked: the Physics Van's worked example of the voltage between two feet; the thickest conductor's
drop from its maker's table, by the table's own factor to kilometres (derived); a hen beside the thinnest one by the current
divider's formula; the Physics Van's rough charging current; Nelson's eagle at 500 V, whose resistance the page has from his
280 V; and the voltage to earth from two alternating voltages a third of a turn apart, worked out sample by sample (derived).

Read on 2026-12-25. Nelson's own papers (1979, 1980) were not read, only as the Avian Power Line Interaction Committee gives
them (1996 and 2006); nor Sparrey and others (1993), only as Beutel and others (2019) quote them.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bird_on_wire as engine

_FEET = Source(
    cite="Physics Van, University of Illinois, “Why Don't Birds get Shocked?”, answer of 29 January 2010",
    url="https://van.physics.illinois.edu/ask/listing/15327",
    quote="Suppose the transmission line is 10 km long, the initial voltage is 10,000 Volts, and the ohmic loss along the "
    "line is 10% of the total, 1000 Volts. Suppose the bird has its feet separated by 0.1m. Then the voltage between its two "
    "feet is 1000 x 0.1/10,000 = 0.01 Volt. That's not enough to shock the most sensitive bird foot.",
)
_CHARGE = Source(
    cite="Physics Van, University of Illinois, “Birds on High Voltage Lines”, follow-up 6, 5 December 2014",
    url="https://van.physics.illinois.edu/ask/listing/1341",
    quote="Lets make a rough calculation considering the bird as a sphere with 20cm diameter, the capacitance C should then "
    "be ~10pF. The rms current is then 2πfV rms C f. Say there is 100kV on the wires, these parameters give about 400 µA for "
    "the rms current.",
)
_TABLE = Source(
    cite="General Cable, TransPowr ACSR Bare Overhead Conductor (US), table of electrical properties: Drake, AC at 75 °C, "
    "ohms per 1000 feet, and ampacity at 75 °C; note 3",
    url="https://na.prysmian.com/sites/na.prysmian.com/files/media/documents/"
    "TransPowr%C2%AE%20ACSR%20Bare%20Overhead%20Conductor%20%28US%29.pdf",
    quote="Drake 795.0 … 0.0262 910 … To convert to ohms/mile, multiply by 5.28. To convert of ohms/km, multiply by 3.281.",
)
_THIN = Source(
    cite="General Cable, TransPowr ACSR Bare Overhead Conductor (US), table of electrical properties: Sparrow",
    url=_TABLE.url,
    quote="Sparrow #2 … 0.337 185",
)
_OHM = Source(
    cite="Wikipedia, “Ohm's law”",
    url="https://en.wikipedia.org/wiki/Ohm%27s_law",
    quote="Ohm's law states that the electric current flowing in a conductor is directly proportional to the voltage (the "
    "difference of electric potential) between the ends of the conductor.",
)
_DIVIDER = Source(
    cite="Wikipedia, “Current divider”",
    url="https://en.wikipedia.org/wiki/Current_divider",
    quote="A general formula for the current I_X in a resistor R_X that is in parallel with a combination of other resistors "
    "of total resistance R_T … is: I_X = R_T/(R_X + R_T) · I_T, where I_T is the total current entering the combined network "
    "of R_X in parallel with R_T.",
)
_HEN = Source(
    cite="A. A. Beutel et al., “Electrical Model of Phase-to-Woodpole Bird Electrocution”, SAIEE Africa Research Journal "
    "110 (3), 2019, §II.B",
    url="https://www.scielo.org.za/j/arj/a/kpTgrKzNVQV6ygVzBVTLW6M/?lang=en",
    quote="Sparrey et al [8] found that farm birds, such as hens and ducks, have an impedance in the range of 800 to 7,000 Ω",
)
_EAGLE = Source(
    cite="Avian Power Line Interaction Committee, Suggested Practices for Raptor Protection on Power Lines: The State of the "
    "Art in 1996, p. 21",
    url="https://law.resource.org/pub/us/cfr/ibr/002/aplic.raptor.1996.pdf",
    quote="Although lethal voltages and currents were not determined, these experiments demonstrated that, at 280 volts and "
    "a current of 6.3 milliamperes, the eagle's respiration increased. At 400 to 500 volts and a current range of 9 to 12 "
    "milliamperes, the eagle convulsed.",
)
_PHASES = Source(
    cite="Wikipedia, “Three-phase electric power”, §Principle",
    url="https://en.wikipedia.org/wiki/Three-phase_electric_power",
    quote="In a symmetric three-phase power supply system, three conductors each carry an alternating current of the same "
    "frequency and voltage amplitude relative to a common reference, but with a phase difference of one third of a cycle "
    "(i.e., 120 degrees out of phase) between each. The common reference is usually connected to ground …",
)

#: The example's 1000 V over 10 km, as the current that drops it along the middle conductor.
_EXAMPLE = engine.Perch(current_a=0.1 * 304.8 / 0.116, feet_cm=10.0)
_FULL = engine.Perch(wire="thick", current_a=910.0)
_HENS = engine.Perch(wire="thin", current_a=185.0, feet_cm=10.0, bird_kohm=0.8)
#: 100 kV and 500 V against the earth.
_HIGH = engine.Perch(line_kv=100 * math.sqrt(3))
_NELSON = engine.Perch(line_kv=0.5 * math.sqrt(3), touch="earth")
_EARTHED = engine.Perch(touch="earth")


def _divided() -> float:
    """The source's formula: the hen as R_X, 10 cm of the thin conductor as R_T, 185 A as I_T."""
    wire = 0.337 / 304.8 * 0.1
    return wire / (800 + wire) * 185


def _to_earth() -> float:
    """What each conductor has against the earth if 20 kV lie between two of them: the ratio of the two effective values,
    from a cycle of two sines a third of it apart, in 3600 samples."""
    n = 3600
    first = [math.sin(2 * math.pi * k / n) for k in range(n)]
    gap = [first[k] - first[k - n // 3] for k in range(n)]
    return 20_000 * math.sqrt(sum(v * v for v in first) / sum(v * v for v in gap))


CASES: tuple[Case, ...] = (
    Case(
        key="feet",
        unit="V",
        expected=lambda: 1000 * 0.1 / 10_000,
        measured=lambda: engine.figures(_EXAMPLE).feet_v,
        # The bird beside the wire takes half a billionth of the current.
        tolerance=1e-6,
        sources=(_FEET,),
        setting=asdict(_EXAMPLE),
    ),
    Case(
        key="full_load",
        unit="V",
        # 0.0262 · 3.281 = 0.08596 Ω a kilometre; 910 A over 5 cm: 3.911 mV.
        expected=lambda: 910 * 0.0262 * 3.281 / 1000 * 0.05,
        measured=lambda: engine.figures(_FULL).feet_v,
        # The table's factor is 3.28084 rounded: 5·10⁻⁵.
        tolerance=1e-4,
        sources=(_TABLE, _OHM),
        derived=True,
        setting=asdict(_FULL),
    ),
    Case(
        key="hen",
        unit="A",
        expected=_divided,
        measured=lambda: engine.figures(_HENS).feet_a,
        tolerance=1e-9,
        sources=(_DIVIDER, _HEN, _THIN),
        setting=asdict(_HENS),
    ),
    Case(
        key="charging",
        unit="A",
        expected=lambda: 400e-6,
        measured=lambda: engine.figures(_HIGH).charge_a,
        # The source rounds ("about"), and names no frequency; at its country's 60 Hz the page would have 420 µA.
        tolerance=0.15,
        sources=(_CHARGE,),
        setting=asdict(_HIGH),
    ),
    Case(
        key="eagle",
        unit="A",
        expected=lambda: 0.012,
        measured=lambda: engine.figures(_NELSON).earth_a,
        # The resistance is the one at 280 V; at 500 V the eagle let 6 % more through.
        tolerance=0.1,
        sources=(_EAGLE,),
        setting=asdict(_NELSON),
    ),
    Case(
        key="phases",
        unit="V",
        expected=_to_earth,
        measured=lambda: engine.figures(_EARTHED).earth_v,
        tolerance=1e-9,
        sources=(_PHASES,),
        derived=True,
        setting=asdict(_EARTHED),
    ),
)
