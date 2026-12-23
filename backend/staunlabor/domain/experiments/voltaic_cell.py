"""Current from a lemon (the page ``voltaic``): two metal plates in a lemon, lemons
in a row, and what they can drive.

A zinc nail and a copper coin stuck into a lemon show about 0.9 V. The zinc
dissolves, ``Zn → Zn²⁺ + 2e⁻``; its electrons go round through the wire; at the
copper the acid's hydrogen ions take them up, ``2H⁺ + 2e⁻ → H₂``. The zinc loses
mass, the copper does not (J. Goodisman, "Observations on Lemon Cells", *J. Chem.
Educ.* 78 (2001) 516–518: "Weighing the electrodes before and after running the
cell shows that the Zn electrode loses mass but the Cu electrode does not").

**The voltage** (:data:`MEASURED_V`). Goodisman's Table 1: two metals dipped into
4.1 % citric acid, a voltmeter between them, at 21 °C. The page takes these
readings, not a formula: the difference of the metals' standard potentials
(:data:`STANDARD_V`, :func:`table_v`), which holds for the Daniell cell with each
metal in its own salt, "correlate[s] very poorly" with them. Lead, his fifth metal,
is left out: nobody should be led to stick lead into a lemon.

**Why the copper does not count** (:func:`shift_v`). Nernst's equation for
``Zn + 2H⁺ → Zn²⁺ + H₂`` lets the voltage fall by ``RT/(2F)·ln 10``, 29 mV, for
every tenfold of the dissolved zinc, and says nothing of dissolved copper.
Goodisman found −0.0130 ± 0.0008 V for each unit of ``ln[Zn²⁺]`` with zinc sulfate
(theory: −0.0127 V), and no effect of copper ions.

**The current** (:func:`current_a`). A lemon is a source with an inner resistance
``r``; ``n`` in a row have ``n`` times the voltage and ``n`` times the resistance,
so whatever hangs on them, the current stays below ``E/r``. The page's ``r`` is
from one reading, 0.9 V open and 0.33 V across 1000 Ω (Inter-University Accelerator
Centre, New Delhi, "Voltage of a lemon cell"): 1727 Ω. It is that lemon's: larger
plates closer together give more current. A light-emitting diode is taken as a fixed
voltage below which nothing flows, 1.7 V for a red one, 3.4 V for a white one; a
torch bulb (type PR2, 2.38 V and 0.50 A) as the resistance it has when it shines.

**What is used up** (:func:`dissolved_kg`). Faraday's law, two electrons an atom:
``m = I·t·M/(2F)``, in every lemon of the row the same, and for every atom a
molecule of hydrogen.

**What it leaves out.** The zinc that dissolves without any current, which in sour
juice is no trifle (gas rises at the zinc too). The hydrogen that clings to the
copper and the juice that is spent, both of which let the current sink with time;
the clock stops after a day. The bend of a diode's curve: a real one glimmers a
little below its voltage. Which ion iron and nickel go into solution as was not
measured in the source; two electrons an atom are assumed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gas constant (J/(mol·K)), Faraday's constant (C/mol) and the electron's charge (C), exact in the SI.
GAS_J_MOL_K = 8.31446261815324
FARADAY_C_MOL = 96_485.33212331
ELECTRON_C = 1.602176634e-19
#: 25 °C, where the standard potentials hold, and Goodisman's 21 °C, K; one atmosphere, Pa.
STANDARD_K = 298.15
MEASURED_K = 294.15
ATMOSPHERE_PA = 101_325.0

#: The plates one may choose.
METALS = ("zinc", "iron", "nickel", "copper")
#: Standard potentials against hydrogen, V: each metal in a salt of its own.
STANDARD_V = {"zinc": -0.7618, "iron": -0.44, "nickel": -0.257, "copper": 0.34}
#: Grams a mole.
MOLAR_G = {"zinc": 65.38, "iron": 55.845, "nickel": 58.693, "copper": 63.546}
#: Goodisman's readings in 4.1 % citric acid, V: the metal at the plus pole, then the one at the minus.
MEASURED_V = {
    "copper": {"nickel": 0.182, "iron": 0.398, "zinc": 0.914},
    "nickel": {"iron": 0.429, "zinc": 0.933},
    "iron": {"zinc": 0.517},
}
#: His slopes of the voltage over ln[Zn²⁺], V, and their errors: zinc sulfate, zinc chloride.
MEASURED_SLOPES_V = ((-0.0130, 0.0008), (-0.0136, 0.0008))

#: One lemon's reading: open, across a resistor, and the resistor.
OPEN_V = 0.9
LOADED_V = 0.33
LOAD_OHM = 1000.0
#: The inner resistance that follows, ``R·(U₀/U − 1)``, rounded to an ohm.
LEMON_OHM = 1727.0

#: What may hang on the row, and what each needs: a diode its voltage, the torch
#: bulb its volts and amperes.
LAMPS = ("red", "white", "bulb", "resistor")
RED_V = 1.7
WHITE_V = 3.4
BULB_V = 2.38
BULB_A = 0.5
#: The electrons each atom leaves behind, and each molecule of hydrogen takes.
ELECTRONS = 2

MOST_LEMONS = 100
LEAST_OHM = 100.0
MOST_OHM = 10_000.0
#: The clock's end: after a day a real lemon has long changed.
MOST_HOURS = 24.0


@dataclass(frozen=True)
class Battery:
    """The page's start: a zinc and a copper plate, one lemon, a red diode."""

    left: str = "zinc"
    right: str = "copper"
    #: Lemons one behind the other.
    lemons: int = 1
    #: r: one lemon's inner resistance.
    resistance_ohm: float = LEMON_OHM
    lamp: str = "red"
    #: How long the current has flowed.
    hours: float = 0.0

    def __post_init__(self) -> None:
        if self.left not in METALS or self.right not in METALS:
            raise ValueError(f"a plate is one of {', '.join(METALS)}")
        if isinstance(self.lemons, bool) or not isinstance(self.lemons, int) or not 1 <= self.lemons <= MOST_LEMONS:
            raise ValueError(f"the row has 1 to {MOST_LEMONS} whole lemons")
        if not (math.isfinite(self.resistance_ohm) and LEAST_OHM <= self.resistance_ohm <= MOST_OHM):
            raise ValueError(f"a lemon's resistance is {LEAST_OHM:.0f} to {MOST_OHM:.0f} ohms")
        if self.lamp not in LAMPS:
            raise ValueError(f"the lamp is one of {', '.join(LAMPS)}")
        if not (math.isfinite(self.hours) and 0 <= self.hours <= MOST_HOURS):
            raise ValueError(f"the current has flowed for 0 to {MOST_HOURS:.0f} hours")


def negative(left: str, right: str) -> str | None:
    """The plate that gives the electrons, the one lower in the table: for these
    four metals the readings put the poles the same way. ``None`` for two alike."""
    if left == right:
        return None
    return min(left, right, key=lambda metal: STANDARD_V[metal])


def measured_v(left: str, right: str) -> float:
    """One lemon's voltage as read, naught for two plates of one metal."""
    minus = negative(left, right)
    if minus is None:
        return 0.0
    return MEASURED_V[right if minus == left else left][minus]


def table_v(left: str, right: str) -> float:
    """``E₊° − E₋°``: what the table of standard potentials would give."""
    return abs(STANDARD_V[right] - STANDARD_V[left])


def drop_v(lamp: str) -> float:
    """The voltage a diode takes for itself; naught for what is a resistance."""
    return {"red": RED_V, "white": WHITE_V}.get(lamp, 0.0)


def load_ohm(lamp: str) -> float:
    """The lamp's resistance: the shining bulb's, the resistor's; naught for a
    diode, which is a voltage here."""
    return {"bulb": BULB_V / BULB_A, "resistor": LOAD_OHM}.get(lamp, 0.0)


def current_a(b: Battery, lemons: int) -> float:
    """``I = (n·E − U)/(n·r + R)``, naught where the row is weaker than the diode."""
    push = lemons * measured_v(b.left, b.right) - drop_v(b.lamp)
    return max(0.0, push) / (lemons * b.resistance_ohm + load_ohm(b.lamp))


def lemons_needed(b: Battery) -> int | None:
    """The fewest lemons in a row that drive a current through the diode;
    ``None`` for the bulb and the resistor, or where two plates are alike."""
    one, drop = measured_v(b.left, b.right), drop_v(b.lamp)
    return math.floor(drop / one) + 1 if one > 0 and drop > 0 else None


def lemons_for_bulb(b: Battery) -> int | None:
    """``P·4r/E²``: a source gives at most ``E²/(4r)``, however many are joined and
    however they are, so the torch bulb takes at least this many lemons."""
    one = measured_v(b.left, b.right)
    return math.ceil(BULB_V * BULB_A * 4 * b.resistance_ohm / one**2) if one > 0 else None


def moles(charge_c: float) -> float:
    """``Q/(2F)``: the atoms dissolved, and as many molecules of hydrogen."""
    return charge_c / (ELECTRONS * FARADAY_C_MOL)


def dissolved_kg(metal: str, charge_c: float) -> float:
    """``m = Q·M/(2F)``: Faraday's law."""
    return moles(charge_c) * MOLAR_G[metal] / 1000


def hydrogen_m3(charge_c: float) -> float:
    """The hydrogen at the other plate, at 25 °C and one atmosphere."""
    return moles(charge_c) * GAS_J_MOL_K * STANDARD_K / ATMOSPHERE_PA


def shift_v(decades: float) -> float:
    """``−RT/(2F)·ln 10·k``: how far Nernst's equation moves the voltage when the
    dissolved zinc grows ``10^k``-fold, at 21 °C as in the measurement. Were
    copper ions the ones that take the electrons, as in the Daniell cell, as much
    dissolved copper would raise it by the same."""
    if not math.isfinite(decades):
        raise ValueError("the salt grows by a finite factor")
    return -GAS_J_MOL_K * MEASURED_K / (ELECTRONS * FARADAY_C_MOL) * math.log(10) * decades


@dataclass(frozen=True)
class VoltaicFigures:
    #: The plate that dissolves; None for two alike.
    negative: str | None
    #: One lemon's voltage as read, what the table would give, and the row's.
    cell_v: float
    table_v: float
    open_v: float
    #: The current, the most any row of these lemons gives, and the lamp's voltage and power.
    current_a: float
    most_a: float
    lamp_v: float
    lamp_w: float
    #: Whether the lamp shines: a diode with any current, the bulb only with its own.
    lit: bool
    needed: int | None
    bulb_lemons: int | None
    #: In every lemon: the metal gone and the hydrogen made.
    dissolved_kg: float
    hydrogen_m3: float
    #: Electrons a second round the wire.
    electrons_s: float


def figures(b: Battery) -> VoltaicFigures:
    """The page's numbers for ``b``."""
    one = measured_v(b.left, b.right)
    minus = negative(b.left, b.right)
    current = current_a(b, b.lemons)
    lamp = b.lemons * (one - current * b.resistance_ohm)
    charge = current * b.hours * 3600
    return VoltaicFigures(
        negative=minus,
        cell_v=one,
        table_v=table_v(b.left, b.right),
        open_v=b.lemons * one,
        current_a=current,
        most_a=one / b.resistance_ohm,
        lamp_v=lamp,
        lamp_w=lamp * current,
        lit=current >= BULB_A if b.lamp == "bulb" else current > 0 and b.lamp != "resistor",
        needed=lemons_needed(b),
        bulb_lemons=lemons_for_bulb(b),
        dissolved_kg=dissolved_kg(minus, charge) if minus else 0.0,
        hydrogen_m3=hydrogen_m3(charge),
        electrons_s=current / ELECTRON_C,
    )
