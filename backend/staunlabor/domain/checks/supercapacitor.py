"""Full in seconds, empty in minutes, checked: the capacitor's energy, by the formula of its data sheet; what it gives down to
half its voltage, by Wikipedia's; the most power a kilogram of it gives, against the data sheet's 16.7 kW; what the battery
gives at a gentle load, against ten times its data sheet's 10.3 Wh; how long the capacitor drives 1000 W, by its current
summed over the voltage (derived); and how long the battery fills at its greatest current (derived).

The task named Wikipedia's "Supercapacitor" and "Ragone plot". Both were read; the numbers of the two stores are from the
makers' data sheets, since Wikipedia's table has ranges.

The page draws the browser port (``simulate/supercapacitor.ts``), held to this engine by ``simulate/cases``. The expected
values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import supercapacitor as engine

_MAXWELL_URL = "https://maxwell.com/wp-content/uploads/2021/09/3003279.2_Final-DS_New-2.7V-3000F-Cell_20210406.pdf"
_ENERGY = Source(
    cite="Maxwell Technologies, “2.7V 3000F Ultracapacitor Cell BCAP3000 P270 K04/K05”, 3003279-EN.2, 2021, note 5",
    url=_MAXWELL_URL,
    quote="Maximum Stored Energy, EMAX (Wh) = ½CR × VR² / 3600",
)
_POWER = Source(
    cite="Maxwell Technologies, “2.7V 3000F Ultracapacitor Cell BCAP3000 P270 K04/K05”, 3003279-EN.2, 2021, page 3 and note 5",
    url=_MAXWELL_URL,
    quote="PMAX Impedance Match Specific Power … Min 16.7 … kW/kg … Impedance Match Specific Power, PMAX (W/kg) = "
    "0.25VR² / (RS × m)",
)
_CELL = Source(
    cite="Maxwell Technologies, “2.7V 3000F Ultracapacitor Cell BCAP3000 P270 K04/K05”, 3003279-EN.2, 2021, page 2",
    url=_MAXWELL_URL,
    quote="VR Rated Voltage … 2.7 V … CR Rated Capacitance … Min 3,000 … F … RS Equivalent Series Resistance (ESRDC) … "
    "Max 0.23 mΩ",
)
_USED = Source(
    cite="Wikipedia, “Supercapacitor”, section “Energy capacity”",
    url="https://en.wikipedia.org/wiki/Supercapacitor#Energy_capacity",
    quote="The effective realized amount of energy Weff is reduced by the used voltage difference between Vmax and Vmin and "
    "can be represented as: Weff = 1/2 C · (Vmax² − Vmin²)",
)
_LOSS = Source(
    cite="Wikipedia, “Supercapacitor”, section “Current load and cycle stability”",
    url="https://en.wikipedia.org/wiki/Supercapacitor#Current_load_and_cycle_stability",
    quote="Internal resistance “Ri” and charge/discharge currents or peak currents “I” generate internal heat losses “Ploss” "
    "according to: Ploss = Ri · I²",
)
_MOLICEL_URL = "https://www.molicel.com/wp-content/uploads/INR18650P28A-V2-80093.pdf"
_BATTERY = Source(
    cite="E-One Moli Energy, “Product Data Sheet: Lithium-ion Rechargeable Battery, Model INR-18650-P28A”",
    url=_MOLICEL_URL,
    quote="Capacity Typical 2800 mAh 10.3 Wh",
)
_CHARGING = Source(
    cite="E-One Moli Energy, “Product Data Sheet: Lithium-ion Rechargeable Battery, Model INR-18650-P28A”",
    url=_MOLICEL_URL,
    quote="Capacity Typical 2800 mAh … Charge Current Standard 2.8 A Maximum 8.4 A",
)


def _figures(task: str, power_w: float) -> engine.SupercapacitorFigures:
    return engine.figures(engine.Setup(task="fill" if task == "fill" else "drain", power_w=power_w))


def _summed() -> float:
    """1000 W from 2.7 V until the terminals are at 1.35 V: dt = C·dU / I, I from P = U·I − R·I², by Simpson's rule."""
    farad, ohm, watt = 3000.0, 0.00023, 1000.0
    low = 1.35 + ohm * watt / 1.35
    n = 2000
    step = (2.7 - low) / n

    def slow(volt: float) -> float:
        return farad * 2 * ohm / (volt - math.sqrt(volt * volt - 4 * ohm * watt))

    each = [slow(low + step * k) for k in range(n + 1)]
    return step / 3 * (each[0] + each[-1] + 4 * sum(each[1:-1:2]) + 2 * sum(each[2:-1:2]))


CASES: tuple[Case, ...] = (
    Case(
        key="energy",
        unit="Wh",
        expected=lambda: 0.5 * 3000 * 2.7**2 / 3600,
        measured=lambda: _figures("drain", 100.0).cap_holds_wh,
        tolerance=1e-9,
        sources=(_ENERGY, _CELL),
        setting={"task": "drain", "power_w": 100.0},
    ),
    Case(
        key="usable",
        unit="Wh",
        expected=lambda: 0.5 * 3000 * (2.7**2 - 1.35**2) / 3600,
        measured=lambda: _figures("drain", 10.0).cap_wh,
        # A little is lost in the resistance even at 10 W.
        tolerance=0.002,
        sources=(_USED,),
        setting={"task": "drain", "power_w": 10.0},
    ),
    Case(
        key="matched",
        unit="kW/kg",
        expected=lambda: 16.7,
        measured=lambda: _figures("drain", 2000.0).matched_w / 1000 / 0.475,
        # The data sheet rounds to a tenth.
        tolerance=0.003,
        sources=(_POWER,),
        setting={"task": "drain", "power_w": 2000.0},
    ),
    Case(
        key="battery",
        unit="Wh",
        expected=lambda: 10 * 10.3,
        measured=lambda: _figures("drain", 10.0).battery_wh,
        # As above: a little is lost in the resistance.
        tolerance=0.002,
        sources=(_BATTERY,),
        setting={"task": "drain", "power_w": 10.0},
    ),
    Case(
        key="summed",
        unit="s",
        expected=_summed,
        measured=lambda: _figures("drain", 1000.0).cap_s,
        tolerance=1e-9,
        sources=(_LOSS, _CELL),
        derived=True,
        setting={"task": "drain", "power_w": 1000.0},
    ),
    Case(
        key="charging",
        unit="min",
        # 2.8 Ah at 8.4 A are a third of an hour.
        expected=lambda: 60 * 2.8 / 8.4,
        measured=lambda: (_figures("fill", 1000.0).battery_s or math.nan) / 60,
        tolerance=1e-9,
        sources=(_CHARGING,),
        derived=True,
        setting={"task": "fill", "power_w": 1000.0},
    ),
)
