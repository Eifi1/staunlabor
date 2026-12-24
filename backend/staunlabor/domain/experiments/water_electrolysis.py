"""Water taken apart into two gases (the page ``electrolysis``): two wires in water, a
battery, and twice as much gas over one of them.

The exhibit is a glass with two tubes standing in it upside down, full of water, a wire
in the foot of each. Once a current flows, bubbles rise from both wires and push the
water out of the tubes: hydrogen over the wire at the minus pole (the cathode), oxygen
over the one at the plus pole (the anode), and of the hydrogen always twice as much.
August Wilhelm Hofmann's apparatus of 1866 is the school's version of it (Wikipedia,
"Hofmann voltameter").

**Why twice** (:func:`volume_ml`). One and the same current passes both wires, so as many
electrons arrive at the one as leave the other. A molecule of hydrogen takes two of them,
``2 H₂O + 2 e⁻ → H₂ + 2 OH⁻``; a molecule of oxygen gives four back, ``2 H₂O → O₂ +
4 H⁺ + 4 e⁻`` (Wikipedia, "Electrolysis of water", Equations). So a charge ``Q`` makes
``n = Q/(z·F)`` moles, Faraday's law in Wikipedia's form ``n = It/(Fv)``, with ``z`` = 2
or 4; and equal numbers of gas molecules fill equal volumes (Avogadro), ``V = n·R·T/p``.
Two to one follows whatever the current, the time and the room.

**The run** (:func:`advance`). ``dQ/dt = I``: the charge adds up, whatever current flows
in between, until the hydrogen has filled its tube of 50 mL (the size of a school
apparatus's limbs). Exact for a steady current; no time step enters.

**The voltage** (:data:`LEAST_V`, :data:`THERMO_V`). To take a mole of water apart costs
at least its free energy of formation, 237.24 kJ; the two moles of electrons that pass
bring ``2·F·U``, so ``U`` is at least 1.229 V. Below it the page's current does nothing.
All in all the gases hold 285.83 kJ a mole more than the water: at 1.481 V the electric
work covers just that, below it the cell takes the rest as heat from around it, above it
the surplus ``2·F·(U − 1.481 V)`` warms the water. A kilogram of hydrogen takes
``2·F·U/M``, at 1.9 V 50.5 kWh (:func:`kwh_per_kg`).

**What it leaves out.** How much current a voltage drives: that depends on the wires,
their distance and what is dissolved, so the reader sets both, the current and the
voltage the cell needs for it. Real cells need more than the least voltage: Le Blanc saw
acids and bases come apart from about 1.65 V on (German Wikipedia, "Zersetzungsspannung").
The oxygen that dissolves in fresh water at the start, more than the hydrogen does, which
makes a real reading a little more than two to one; side reactions, as the chlorine that
table salt gives; the water vapour in the tubes, 2 % more volume at 20 °C, over both wires
alike; the small extra pressure of the water column; and that 1.229 V and 1.481 V are the
values at 25 °C, whatever the room.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Faraday's constant (C/mol), the gas constant (J/(mol·K)) and the electron's charge (C),
#: exact in the SI.
FARADAY_C_MOL = 96_485.33212331
GAS_J_MOL_K = 8.31446261815324
ELECTRON_C = 1.602176634e-19
ZERO_C_K = 273.15
#: One atmosphere, Pa.
ATMOSPHERE_PA = 101_325.0

#: z: the electrons a molecule of hydrogen takes and a molecule of oxygen gives.
HYDROGEN_ELECTRONS = 2
OXYGEN_ELECTRONS = 4

#: What taking a mole of water apart costs at 25 °C: at least, and all in all (J/mol).
FREE_J_MOL = 237_240.0
HEAT_J_MOL = 285_830.0
#: The least voltage, and the one whose work is just the gases' whole energy (V).
LEAST_V = FREE_J_MOL / (HYDROGEN_ELECTRONS * FARADAY_C_MOL)
THERMO_V = HEAT_J_MOL / (HYDROGEN_ELECTRONS * FARADAY_C_MOL)

#: The molar masses of hydrogen, H₂, and of water, g/mol.
HYDROGEN_G_MOL = 2.01588
WATER_G_MOL = 18.01528

#: What a tube holds, mL.
TUBE_ML = 50.0
#: The most seconds the clock counts, a day: below the least voltage no tube ever fills.
MOST_S = 86_400.0


@dataclass(frozen=True)
class Cell:
    #: I: the current through both wires.
    current_a: float = 0.5
    #: U: the voltage between the wires that this cell needs for it.
    volts: float = 1.9
    #: The room and the gas in the tubes.
    room_c: float = 20.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.current_a) and 0.001 <= self.current_a <= 10):
            raise ValueError("the current is 1 mA to 10 A")
        if not (math.isfinite(self.volts) and 0 <= self.volts <= 20):
            raise ValueError("the voltage is naught to 20 V")
        if not (math.isfinite(self.room_c) and 0 <= self.room_c <= 50):
            raise ValueError("the room is 0 to 50 °C")


@dataclass(frozen=True)
class Run:
    #: Since both tubes were full of water.
    clock_s: float = 0.0
    #: Q: what has passed each wire.
    charge_c: float = 0.0


def molar_l(room_c: float) -> float:
    """``R·T/p``: the room a mole of any gas takes at one atmosphere, litres."""
    if not (math.isfinite(room_c) and room_c > -ZERO_C_K):
        raise ValueError("a gas is warmer than absolute zero")
    return GAS_J_MOL_K * (room_c + ZERO_C_K) / ATMOSPHERE_PA * 1000


def moles(charge_c: float, electrons: int) -> float:
    """``n = Q/(z·F)``: Faraday's law for a molecule of ``electrons`` electrons."""
    if not (math.isfinite(charge_c) and charge_c >= 0):
        raise ValueError("a charge is naught or more")
    if electrons not in (HYDROGEN_ELECTRONS, OXYGEN_ELECTRONS):
        raise ValueError("hydrogen takes two electrons a molecule, oxygen gives four")
    return charge_c / (electrons * FARADAY_C_MOL)


def volume_ml(charge_c: float, electrons: int, room_c: float) -> float:
    """``V = n·R·T/p``: the gas over one wire after ``charge_c``."""
    return moles(charge_c, electrons) * molar_l(room_c) * 1000


def splits(volts: float) -> bool:
    """Whether a voltage can take water apart at all: more than the least one."""
    return volts > LEAST_V


def full_c(room_c: float) -> float:
    """The charge that fills the hydrogen's tube."""
    return TUBE_ML / 1000 / molar_l(room_c) * HYDROGEN_ELECTRONS * FARADAY_C_MOL


def advance(cell: Cell, run: Run, seconds: float) -> Run:
    """``seconds`` more of the cell's current: the charge grows by ``I·t`` until the
    hydrogen's tube is full, where the clock stops too; below the least voltage only
    the clock runs, a day at most."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the clock runs on, not back")
    left = max(0.0, MOST_S - run.clock_s)
    if not splits(cell.volts):
        return Run(run.clock_s + min(seconds, left), run.charge_c)
    full = full_c(cell.room_c)
    if run.charge_c >= full:
        # A colder room before: what the warmer gas no longer finds room for has bubbled out.
        return Run(run.clock_s, full)
    needed = (full - run.charge_c) / cell.current_a
    if needed <= min(seconds, left):
        return Run(run.clock_s + needed, full)
    step = min(seconds, left)
    return Run(run.clock_s + step, run.charge_c + cell.current_a * step)


def kwh_per_kg(volts: float) -> float:
    """``2·F·U/M``: the electric work a kilogram of hydrogen takes at ``volts``."""
    if not (math.isfinite(volts) and volts >= 0):
        raise ValueError("a voltage is naught or more")
    return HYDROGEN_ELECTRONS * FARADAY_C_MOL * volts / (HYDROGEN_G_MOL / 1000) / 3.6e6


@dataclass(frozen=True)
class ElectrolysisFigures:
    #: Whether the voltage can take water apart.
    splits: bool
    #: The gas over each wire.
    hydrogen_ml: float
    oxygen_ml: float
    #: How many electrons have passed each wire.
    electrons: float
    #: The water taken apart for it.
    water_mg: float
    #: Whether the hydrogen's tube is full.
    full: bool
    #: What the hydrogen's tube gains a minute; naught where nothing comes apart.
    hydrogen_ml_min: float
    #: From two tubes of water to a full one; none where nothing comes apart.
    fill_s: float | None
    #: The electric work for a kilogram of hydrogen, and what the hydrogen holds of it as
    #: a share: above one where the cell takes heat from around it. None below the least voltage.
    kwh_per_kg: float | None
    stored: float | None


def figures(cell: Cell, charge_c: float) -> ElectrolysisFigures:
    """The page's figures once ``charge_c`` has passed each wire."""
    goes = splits(cell.volts)
    full = full_c(cell.room_c)
    return ElectrolysisFigures(
        splits=goes,
        hydrogen_ml=volume_ml(charge_c, HYDROGEN_ELECTRONS, cell.room_c),
        oxygen_ml=volume_ml(charge_c, OXYGEN_ELECTRONS, cell.room_c),
        electrons=charge_c / ELECTRON_C,
        water_mg=moles(charge_c, HYDROGEN_ELECTRONS) * WATER_G_MOL * 1000,
        full=charge_c >= full,
        hydrogen_ml_min=volume_ml(cell.current_a * 60, HYDROGEN_ELECTRONS, cell.room_c) if goes else 0.0,
        fill_s=full / cell.current_a if goes else None,
        kwh_per_kg=kwh_per_kg(cell.volts) if goes else None,
        stored=THERMO_V / cell.volts if goes else None,
    )
