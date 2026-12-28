"""Empty for the torch, fine for the clock (the page ``tiredbattery``): one AA alkaline cell as it is used up, under two loads.

**The model.** A cell is a voltage behind a resistance (Wikipedia, "Internal resistance"): whoever draws the current ``I`` is left with
``V = V0 - r·I`` and gets the power ``V·I``. Both change as the charge goes: S. K. Loo and K. Keller (Texas Instruments, SLVA194, 2004)
drained an AA alkaline cell at 330 mW and plotted its voltage at rest and under that load; Wikipedia's "Alkaline battery" gives their two
curves at every tenth of the charge. The resistance at each tenth follows from the pair, ``r = (V0 - V)·V/P``; between the tenths both
are straight lines. The torch has electronics that draw an even power and stop at 0.8 V; the clock draws 150 µA and needs 1.2 V.

**From the sources.** 0.8 V as the least a started converter works at (SLVA194). The clock: UTS, a quartz movement with two AA cells,
a pendulum and a chime; its current without the pendulum's drive and its least voltage are taken here for one cell. The
cold: Energizer's curve for a fresh AA cell, read off at -20 and 0 °C, given in words at 40 °C; as a factor on the resistance at 20 °C.
The charge, 2 Ah: what Duracell's MN1500 gave at 0.25 W down to 0.8 V, read off its curve.

**Assumed here:** the torch's power; that the 330 mW are what the cell gave (they were probably the converter's output, so the resistances may
come out somewhat too large); that the factor of the cold holds for a used cell too; that the tenths of the test's running time are
tenths of the charge; that the resistance does not hang on the current.

**Left out:** that a cell recovers at rest, that it gives more charge the more slowly it is drained, that it loses some by itself over the
years, and the first moments after switching on, when the voltage falls less.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The charge left, in tenths from empty to full: the voltage at rest and under :data:`TEST_W`, V.
REST_V = (1.10, 1.20, 1.23, 1.26, 1.28, 1.30, 1.32, 1.34, 1.38, 1.44, 1.59)
LOADED_V = (0.62, 0.98, 1.04, 1.08, 1.10, 1.12, 1.16, 1.20, 1.27, 1.35, 1.49)
TEST_W = 0.33
#: The resistance of a fresh cell at these temperatures, Ω: only its ratio to the one at 20 °C is used.
COLD_OHM = ((-20.0, 0.4), (0.0, 0.23), (20.0, 0.15), (40.0, 0.1))
ROOM_OHM = 0.15
#: The whole charge, Ah.
FULL_AH = 2.0
#: The least voltage the torch's electronics work at, V.
TORCH_V = 0.8
#: The clock: its current, A, and the charge left at which the voltage at rest is down to the 1.2 V it needs.
CLOCK_A = 150e-6
CLOCK_END = 0.1
#: How finely the torch's hours are added up.
STEPS = 200

CHARGE = (0.0, 1.0)
POWER_W = (0.1, 1.2)
CELSIUS = (-20.0, 40.0)


@dataclass(frozen=True)
class Setup:
    """The charge left, as a part of the whole; what the torch draws, W; and how cold the cell in the torch is, °C."""

    charge: float = 1.0
    power_w: float = 1.0
    celsius: float = 20.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the charge left", self.charge, CHARGE),
            ("the torch's power, W,", self.power_w, POWER_W),
            ("the temperature, °C,", self.celsius, CELSIUS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class TiredbatteryFigures:
    #: The voltage at rest, V, and the resistance inside, Ω.
    rest_v: float
    inner_ohm: float
    #: The most power the cell can give at 0.8 V or more, W.
    most_w: float
    lit: bool
    #: Under the torch: the voltage, V, the current, A, and the part of the work that stays in the cell as heat; naught if it is dark.
    torch_v: float
    torch_a: float
    heat_share: float
    #: The charge left at which the torch goes out, and the hours until then.
    torch_end: float
    torch_h: float
    clock_runs: bool
    #: The days the clock would still go, and by how much it presses the voltage down, V.
    clock_d: float
    clock_drop_v: float


def _tenths_ohm() -> tuple[float, ...]:
    return tuple((rest - loaded) * loaded / TEST_W for rest, loaded in zip(REST_V, LOADED_V, strict=True))


_OHM = _tenths_ohm()


def _between(tenths: tuple[float, ...], charge: float) -> float:
    k = min(int(charge * 10), 9)
    part = charge * 10 - k
    return tenths[k] + part * (tenths[k + 1] - tenths[k])


def rest_volts(charge: float) -> float:
    return _between(REST_V, charge)


def cold_factor(celsius: float) -> float:
    """How many times the resistance at 20 °C."""
    k = next(k for k, (warm, _) in enumerate(COLD_OHM) if k and celsius <= warm)
    (cold, high), (warm, low) = COLD_OHM[k - 1 : k + 1]
    return (high + (celsius - cold) / (warm - cold) * (low - high)) / ROOM_OHM


def loaded_volts(charge: float, power_w: float, celsius: float) -> float:
    """The voltage while the torch draws its even power: the upper root of ``V·(V0 - V) = r·P``; naught if the cell cannot hold 0.8 V."""
    rest = rest_volts(charge)
    ohm = _between(_OHM, charge) * cold_factor(celsius)
    if _most_watts(rest, ohm) < power_w:
        return 0.0
    return max(TORCH_V, (rest + math.sqrt(max(0.0, rest * rest - 4 * ohm * power_w))) / 2)


def _most_watts(rest: float, ohm: float) -> float:
    # The greatest power would come at half the voltage at rest; that is below 0.8 V in every state, so the limit of 0.8 V counts.
    return TORCH_V * (rest - TORCH_V) / ohm


def _torch_end(power_w: float, celsius: float) -> float:
    """Where ``0.8·(V0 - 0.8) = r·P``: on each tenth both sides are straight lines in the charge."""
    factor = cold_factor(celsius)
    spare = [TORCH_V * (rest - TORCH_V) - power_w * factor * ohm for rest, ohm in zip(REST_V, _OHM, strict=True)]
    if spare[10] < 0:
        return 1.0
    for k in range(9, -1, -1):
        if spare[k] < 0:
            return (k + spare[k] / (spare[k] - spare[k + 1])) / 10
    return 0.0


def _torch_hours(s: Setup, end: float) -> float:
    """The charge from now to the end by the current ``P/V``, summed at the middles of :data:`STEPS` steps."""
    if s.charge <= end:
        return 0.0
    step = (s.charge - end) / STEPS
    volts = sum(loaded_volts(end + (k + 0.5) * step, s.power_w, s.celsius) for k in range(STEPS))
    return FULL_AH * step * volts / s.power_w


def figures(s: Setup) -> TiredbatteryFigures:
    rest = rest_volts(s.charge)
    room_ohm = _between(_OHM, s.charge)
    inner_ohm = room_ohm * cold_factor(s.celsius)
    volts = loaded_volts(s.charge, s.power_w, s.celsius)
    lit = volts > 0
    end = _torch_end(s.power_w, s.celsius)
    return TiredbatteryFigures(
        rest_v=rest,
        inner_ohm=inner_ohm,
        most_w=_most_watts(rest, inner_ohm),
        lit=lit,
        torch_v=volts,
        torch_a=s.power_w / volts if lit else 0.0,
        heat_share=1 - volts / rest if lit else 0.0,
        torch_end=end,
        torch_h=_torch_hours(s, end),
        clock_runs=s.charge > CLOCK_END,
        clock_d=max(0.0, s.charge - CLOCK_END) * FULL_AH / CLOCK_A / 24,
        # The clock hangs in the room, whatever the torch's temperature.
        clock_drop_v=CLOCK_A * room_ohm,
    )
