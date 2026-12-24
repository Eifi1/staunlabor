"""Light from a crystal (the page ``led``): five light-emitting diodes on one supply, each
behind a resistor; the voltage goes up, and they light one after the other, the reddest first.

**The colour** (:func:`photon_ev`). In the crystal of a light-emitting diode an electron falls
over the band gap ``E_g`` into a hole and gives the energy off as one quantum of light. Warm
electrons and holes sit a little off the gap's edges: the light's intensity goes with
``√(E − E_g)·exp(−(E − E_g)/kT)`` (NPTEL, "Light Emitting Diode", lecture II, §1.7), brightest at
``E_g + kT/2`` and ``1.8 kT`` wide at half its height (:func:`width_nm`; :data:`WIDTH_KT` is that
curve's own number, 1.795).

**The current** (:func:`current_ma`). Before an electron can fall, it has to get over the
junction's hill, of which the voltage takes ``e·U`` away: ``I = B·exp((e·U − E_g)/kT)``
(University of Connecticut, "The Current-Voltage Characteristics of an LED", note 5, after Sze).
The resistor takes its own share, ``U_supply = U + I·R``, solved in closed form with Lambert's
``W`` (:func:`solar_cell.lambert_w_exp`). ``R`` is the same laboratory's 100 Ω, the smallest
current that counts as lit its 0.01 mA (:data:`GLOW_MA`); the page lets the reader move that.

**Why it lights too early** (:func:`start_v`). At so small a current the voltage is less than
``h·f/e``, by ``(kT/e)·ln(B/I)`` and so by nearly the same for every colour: the last bit up the
hill comes from the crystal's warmth. ``B`` is not known beforehand. It is put in here so that
0.01 mA flows :data:`MISSING_V` below ``h·f/e``, the mean of what four real diodes lacked
(:data:`BOARD`, University of California, Santa Barbara, demonstration 88.10).

**Planck's constant** (:func:`alone`, :func:`line`). One diode alone gives ``e·U·λ/c``, too small by
what is missing. A straight line through voltage over frequency has the slope ``h/e`` whatever is
missing, as long as all lack the same. In the model they do, so its line gives back exactly the ``h``
that was put in: that proves nothing. The real four lack 0.26 to 0.40 V, and their line is 3 % low.

**What it leaves out.** Real diodes' own ``B``, their ideality factor and their inner resistance; electrons that fall without light, and
light that never leaves the crystal, so nothing here says how bright a diode is; the gap's shrinking
in the warmth; and mixed crystals, whose lines are much wider than ``1.8 kT`` (Wikipedia has 24 to
27 nm for a blue, a green and a red one).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.photoelectric import (
    CHARGE_C,
    LIGHT_M_S,
    PLANCK_J_S,
    frequency_thz,
    quantum_ev,
)
from staunlabor.domain.experiments.solar_cell import lambert_w_exp

#: Boltzmann's constant, exact in the SI, and the crystal's temperature, K.
BOLTZMANN = 1.380649e-23
ROOM_K = 300.0
#: kT at that temperature, in eV, which is also kT/e in volts.
THERMAL_EV = BOLTZMANN * ROOM_K / CHARGE_C
#: How wide ``√x·e^(−x)`` is at half its height, in units of kT.
WIDTH_KT = 1.7954030488977768

#: The four diodes of Santa Barbara's board: the wavelength, nm; the voltage at which each barely
#: glowed, V, across the diode itself, and across diode and resistor together.
BOARD: dict[str, tuple[float, float, float]] = {
    "infrared": (940.0, 1.06, 1.19),
    "red": (660.0, 1.50, 1.50),
    "green": (568.0, 1.78, 1.80),
    "blue": (468.0, 2.36, 2.36),
}
#: The fifth, whose gap the reader sets.
OWN = "own"
#: What the four lacked on the mean, V: ``h·f/e`` less the voltage across the diode.
MISSING_V = sum(quantum_ev(nm) - volts for nm, volts, _ in BOARD.values()) / len(BOARD)
#: Whose voltages the line is laid through: the model's, or either column of the board's.
READINGS = ("model", "diode", "circuit")

#: The resistor before each diode, Ω, and the current that counts as lit, mA.
RESISTOR_OHM = 100.0
GLOW_MA = 0.01

#: Light for each watt, lm/W (the Nobel press release of 2014): a light bulb, a fluorescent
#: lamp, and the record of a white diode then.
LUMEN_PER_W: dict[str, float] = {"bulb": 16.0, "tube": 70.0, "diode": 300.0}

#: The least and the most the engine takes.
MOST_V = 5.0
LEAST_GAP, MOST_GAP = 1.0, 3.5
LEAST_GLOW, MOST_GLOW = 0.001, 1.0


@dataclass(frozen=True)
class Setup:
    #: The supply's voltage, V.
    supply_v: float = 1.7
    #: The diode looked at.
    diode: str = "red"
    #: The fifth diode's band gap, eV.
    own_gap_ev: float = 2.1
    #: The current from which a diode counts as lit, mA.
    glow_ma: float = GLOW_MA
    #: Whose voltages the line is laid through.
    readings: str = "model"

    def __post_init__(self) -> None:
        if not 0 <= self.supply_v <= MOST_V:
            raise ValueError(f"the supply gives naught to {MOST_V:g} V")
        if self.diode != OWN and self.diode not in BOARD:
            raise ValueError("the diode is infrared, red, green, blue or own")
        if not LEAST_GAP <= self.own_gap_ev <= MOST_GAP:
            raise ValueError(f"the band gap is {LEAST_GAP:g} to {MOST_GAP:g} eV")
        if not LEAST_GLOW <= self.glow_ma <= MOST_GLOW:
            raise ValueError("a diode counts as lit from a microampere to a milliampere")
        if self.readings not in READINGS:
            raise ValueError("the readings are the model's, the diodes' or the circuits'")


@dataclass(frozen=True)
class DiodeFigures:
    diode: str
    #: The light: its wavelength, nm, one quantum's energy, eV, and the line's width, nm.
    wavelength_nm: float
    photon_ev: float
    width_nm: float
    gap_ev: float
    #: The voltage across the diode at which it counts as lit, V, and the supply's then.
    start_v: float
    start_supply_v: float
    lit: bool
    #: What flows, mA, the voltage across the diode, V, and what is left of the hill, eV.
    current_ma: float
    diode_v: float
    hill_ev: float


@dataclass(frozen=True)
class LedFigures:
    diodes: tuple[DiodeFigures, ...]
    #: The four's voltages the line is laid through, V, the reddest first.
    volts: tuple[float, ...]
    #: Planck's constant, 10⁻³⁴ J·s, by the line, and as the mean of the four taken alone.
    line_h: float
    mean_h: float
    #: Where the line meets no frequency, V: below naught by what is missing.
    foot_v: float
    #: By the diode looked at alone; none where the board has no reading of it.
    alone_h: float | None


def photon_ev(gap_ev: float) -> float:
    """``E_g + kT/2``: where the light is brightest, eV."""
    return gap_ev + THERMAL_EV / 2


def width_nm(wavelength_nm: float) -> float:
    """``λ²·1.795·kT/(h·c)``: the line's width at half its height, nm."""
    return wavelength_nm * WIDTH_KT * THERMAL_EV / quantum_ev(wavelength_nm)


def start_v(quantum: float, glow_ma: float) -> float:
    """The voltage across a diode, V, at which ``glow_ma`` flows."""
    return quantum - MISSING_V + THERMAL_EV * math.log(glow_ma / GLOW_MA)


def current_ma(quantum: float, supply_v: float) -> float:
    """What flows through diode and resistor at the supply's voltage, mA."""
    thermal_ma = THERMAL_EV / RESISTOR_OHM * 1000
    over = (supply_v - start_v(quantum, GLOW_MA)) / THERMAL_EV
    return thermal_ma * lambert_w_exp(math.log(GLOW_MA / thermal_ma) + over)


def alone(wavelength_nm: float, volts: float) -> float:
    """``e·U·λ/c``: Planck's constant by one diode, 10⁻³⁴ J·s."""
    return CHARGE_C * volts * wavelength_nm * 1e-9 / LIGHT_M_S * 1e34


def line(volts: tuple[float, ...]) -> tuple[float, float]:
    """The straight line through the four's voltages over their frequencies, by least squares:
    Planck's constant by its slope, 10⁻³⁴ J·s, and its foot at no frequency, V."""
    thz = [frequency_thz(nm) for nm, _, _ in BOARD.values()]
    middle, height = sum(thz) / len(thz), sum(volts) / len(volts)
    rise = sum((f - middle) * (v - height) for f, v in zip(thz, volts, strict=True))
    slope = rise / sum((f - middle) ** 2 for f in thz)
    return slope * 1e-12 * CHARGE_C * 1e34, height - slope * middle


def _diode(setup: Setup, name: str) -> DiodeFigures:
    quantum = photon_ev(setup.own_gap_ev) if name == OWN else quantum_ev(BOARD[name][0])
    wavelength = PLANCK_J_S * LIGHT_M_S / (quantum * CHARGE_C) * 1e9
    gap = quantum - THERMAL_EV / 2
    start = start_v(quantum, setup.glow_ma)
    start_supply = start + setup.glow_ma / 1000 * RESISTOR_OHM
    current = current_ma(quantum, setup.supply_v)
    across = setup.supply_v - current / 1000 * RESISTOR_OHM
    return DiodeFigures(
        diode=name,
        wavelength_nm=wavelength,
        photon_ev=quantum,
        width_nm=width_nm(wavelength),
        gap_ev=gap,
        start_v=start,
        start_supply_v=start_supply,
        lit=setup.supply_v >= start_supply,
        current_ma=current,
        diode_v=across,
        hill_ev=gap - across,
    )


def _volts(setup: Setup) -> tuple[float, ...]:
    if setup.readings == "model":
        return tuple(start_v(quantum_ev(nm), setup.glow_ma) for nm, _, _ in BOARD.values())
    column = 1 if setup.readings == "diode" else 2
    return tuple(row[column] for row in BOARD.values())


def figures(setup: Setup) -> LedFigures:
    """What the page shows at ``setup``."""
    diodes = tuple(_diode(setup, name) for name in (*BOARD, OWN))
    volts = _volts(setup)
    singles = [alone(row[0], v) for row, v in zip(BOARD.values(), volts, strict=True)]
    line_h, foot = line(volts)
    if setup.diode != OWN:
        single: float | None = singles[list(BOARD).index(setup.diode)]
    elif setup.readings == "model":
        single = alone(diodes[-1].wavelength_nm, diodes[-1].start_v)
    else:
        single = None
    return LedFigures(
        diodes=diodes,
        volts=volts,
        line_h=line_h,
        mean_h=sum(singles) / len(singles),
        foot_v=foot,
        alone_h=single,
    )
