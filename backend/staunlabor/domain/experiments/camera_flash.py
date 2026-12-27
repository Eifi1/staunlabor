"""Saving up for a flash (the page ``flashcharge``): a camera's flash fills a capacitor for seconds and empties it in a
fraction of a millisecond, so that a small battery gives tens of kilowatts for a moment.

**Filling.** A converter lifts the battery's voltage to some hundred volts and hands the capacitor ``P`` watts all the
time, so its energy grows evenly, ``E = P·t``, until the converter stops at the full voltage, ``E = ½·C·V²``. That the
power is even is this page's assumption; ``P`` is what arrives in the capacitor, the battery gives more.

**Emptying.** The lit xenon tube is a plain resistance ``R``: Heimann's application notes for xenon flash tubes (a Siemens
company) call its impedance "roughly constant until the discharge is completed" and give ``T ≈ R·C`` for the flash. So
``V = V₀·exp(−t/RC)`` and the power into the tube ``V²/R`` falls twice as fast. The page's power of a flash is Heimann's
measure, energy by duration: ``E/(R·C)``, as if all of it came evenly within ``R·C``, half of the first instant's.

**The numbers** are those of a disposable camera in a laboratory course at Rensselaer Polytechnic Institute: 160 µF, 320 V, "around
1 ohm", "around 7 seconds" to charge. From them the page's 1.2 W: 8.19 J in 6.8 s. The battery alone, for comparison, is
an AA cell of 1.5 V with 0.2 Ω inside (Energizer: 150 to 300 milliohms), whose most into any load is ``U²/4r``.
The light is Heimann's "conservative Rule-of-Thumb", 35 lumens a watt, set against a lamp of 800 lumens (chosen here).

Left out: the tube's resistance falls and rises with the current; the ignition; the wires, whose inductance keeps the
current from leaping up at once; the voltage at which the tube goes out and that stays in the capacitor; the capacitor's
own resistance and leakage; a battery running down; electronics that cut a flash short.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: One AA cell: its voltage and what is inside it, ohms.
CELL_V = 1.5
CELL_OHM = 0.2
#: Heimann's rule of thumb for a flash tube, lumens a watt; the lamp it is set against, lumens.
LUMENS_PER_WATT = 35.0
LAMP_LM = 800.0

#: What the page's sliders span.
CAPACITANCES_UF = (40.0, 1000.0)
VOLTS = (100.0, 500.0)
POWERS_W = (0.5, 20.0)
TUBES_OHM = (0.3, 3.0)
WAITS_S = (0.0, 250.0)


@dataclass(frozen=True)
class Flash:
    capacitance_uf: float = 160.0
    #: The voltage at which the converter stops.
    volts: float = 320.0
    #: What the converter puts into the capacitor.
    power_w: float = 1.2
    tube_ohm: float = 1.0
    #: How long it has been charging since it was empty.
    waited_s: float = 7.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the capacitance, µF,", self.capacitance_uf, CAPACITANCES_UF),
            ("the full voltage, V,", self.volts, VOLTS),
            ("the charging power, W,", self.power_w, POWERS_W),
            ("the tube's resistance, ohms,", self.tube_ohm, TUBES_OHM),
            ("the wait, s,", self.waited_s, WAITS_S),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class FlashFigures:
    #: Full: the energy, and how long that takes from empty.
    full_j: float
    full_s: float
    #: Now: the energy, its share of the full, the voltage, the wait that is left.
    stored_j: float
    share: float
    volts_now: float
    left_s: float
    #: Apertures short of a full flash, naught or negative; none while it is empty.
    stops: float | None
    #: The flash now: the time R·C; how long the power is over a tenth of its peak.
    tau_ms: float
    tenth_ms: float
    #: The current and the power in the first instant, and the energy by R·C, Heimann's measure.
    peak_a: float
    peak_w: float
    mean_w: float
    #: That power over the charging power.
    squeeze: float
    #: AA cells, each giving its most, that would give that power without a capacitor.
    cells: float
    #: How long the lamp shines for as much light.
    lamp_s: float


def flash_w(flash: Flash, ms: float) -> float:
    """The power into the tube ``ms`` after the flash is let off."""
    if not (math.isfinite(ms) and ms >= 0):
        raise ValueError("the time after the start of the flash is naught or more")
    f = figures(flash)
    return f.peak_w * math.exp(-2 * ms / f.tau_ms)


def figures(flash: Flash) -> FlashFigures:
    """Everything the page shows of one flash, let off after the wait."""
    farad = flash.capacitance_uf * 1e-6
    full = farad * flash.volts**2 / 2
    full_s = full / flash.power_w
    stored = min(flash.power_w * flash.waited_s, full)
    volts = math.sqrt(2 * stored / farad)
    tau = flash.tube_ohm * farad
    mean = stored / tau
    share = stored / full
    return FlashFigures(
        full_j=full,
        full_s=full_s,
        stored_j=stored,
        share=share,
        volts_now=volts,
        left_s=max(0.0, full_s - flash.waited_s),
        stops=math.log2(share) if share > 0 else None,
        tau_ms=1000 * tau,
        tenth_ms=1000 * tau * math.log(10) / 2,
        peak_a=volts / flash.tube_ohm,
        peak_w=2 * mean,
        mean_w=mean,
        squeeze=mean / flash.power_w,
        cells=mean * 4 * CELL_OHM / CELL_V**2,
        lamp_s=stored * LUMENS_PER_WATT / LAMP_LM,
    )
