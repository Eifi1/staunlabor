"""Empty for the torch, fine for the clock, checked: a half-used cell under 330 mW, a battery tester's 1.1 V, a cell drained at half a
watt, and, derived, where a torch of one watt goes out, the resistance in the frost and how long the clock goes.

What is measured is the engine's :func:`battery_internal_resistance.figures`, which the browser port (``simulate/tiredbattery.ts``) is
held to. ``loaded`` is no independent proof: the resistances come from that table. ``tester`` and ``half`` are other makers' cells, and
their tolerances are how far these are from the page's.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import battery_internal_resistance as engine

_TABLE = Source(
    cite="Wikipedia, “Alkaline battery”, Voltage, the table after S. K. Loo and K. Keller, Texas Instruments SLVA194 (2004); at 50 % "
    "it has 1.30 V at zero load and 1.12 V at 330 mW",
    url="https://en.wikipedia.org/wiki/Alkaline_battery",
    quote="AA battery voltage vs capacity, at zero-load and 330 mW load",
)
_TI = Source(
    cite="S. K. Loo and K. Keller, “Single-cell Battery Discharge Characteristics Using the TPS61070 Boost Converter”, Texas "
    "Instruments SLVA194 (2004), p. 4 and, on the TPS6101x, p. 2",
    url="https://www.ti.com/lit/an/slva194/slva194.pdf",
    quote="Figure 3 shows the test results of a AA-size alkaline battery under a constant power discharge of 330 mW … After the device "
    "is started, it can be operated down to 0.8 V.",
)
_ENERGIZER = "Energizer, “Alkaline Manganese Dioxide, Handbook and Application Manual” (2018), "
_HANDBOOK = "https://data.energizer.com/pdfs/alkaline_appman.pdf"
_TESTER = Source(
    cite=_ENERGIZER + "Testing",
    url=_HANDBOOK,
    quote="In the case of a single cylindrical 1.5 volt alkaline battery, the load would be approximately 10 ohms. A fresh (unused) "
    "battery will typically test at about 1.5 volts CCV. A battery that tests at 1.1 volts CCV has approximately 20% service remaining.",
)
_DURACELL = Source(
    cite="Duracell, data sheet MN1500, AA (LR6), 5/01, p. 2, the curve for 0.50 watt over the service hours: it reaches 0.8 V after "
    "3.7 hours, read off here",
    url="https://www.farnell.com/datasheets/6195.pdf",
    quote="TYPICAL DISCHARGE CHARACTERISTICS AT 21˚C (70˚F)",
)
_COLD = Source(
    cite=_ENERGIZER + "Internal Resistance; fig. 11 has 0.4 Ω at -20 °C and 0.15 Ω at 20 °C, read off here",
    url=_HANDBOOK,
    quote="Cold temperatures cause the electrochemical reactions that take place within the battery to slow down and will reduce ion "
    "mobility in the electrolyte. Subsequently, effective resistance will rise as ambient temperatures drops.",
)
_CLOCK = Source(
    cite="UTS, Uhrentechnik Schwarzwald, data sheet of a quartz movement with a pendulum and a chime (3/04); the page takes "
    "its current and its least voltage for one cell",
    url="https://www.flume.de/media/7e/53/92/1599048721/pimFile_0000004841.pdf",
    quote="Battery: 2 x LR 6 1,5 V (AA) … Current consumption without pendulum drive: 150 µA / 1,4 V. Voltage range: 1.2 to 1,7 V",
)

_LOADED = engine.Setup(charge=0.5, power_w=0.33)
#: 1.1 V across 10 Ω are 0.121 W.
_TEST = engine.Setup(charge=0.2, power_w=0.121)
_HALF = engine.Setup(power_w=0.5)
_PAGE = engine.Setup()
_FROST = engine.Setup(celsius=-20.0)


def _dark() -> float:
    """What is left over at 0.8 V beside the torch's watt, W·Ω, at 80 and 70 % of the charge; between them a straight line."""
    more = 0.8 * (1.38 - 0.8) - (1.38 - 1.27) * 1.27 / 0.33
    less = 0.8 * (1.34 - 0.8) - (1.34 - 1.20) * 1.20 / 0.33
    return 0.7 + 0.1 * less / (less - more)


CASES: tuple[Case, ...] = (
    Case(
        key="loaded",
        unit="V",
        expected=lambda: 1.12,
        measured=lambda: engine.figures(_LOADED).torch_v,
        tolerance=1e-6,
        sources=(_TABLE, _TI),
        setting=asdict(_LOADED),
    ),
    Case(
        key="tester",
        unit="V",
        expected=lambda: 1.1,
        measured=lambda: engine.figures(_TEST).torch_v,
        # "Approximately", and another maker's cell: 1.168 V.
        tolerance=0.07,
        sources=(_TESTER,),
        setting=asdict(_TEST),
    ),
    Case(
        key="half",
        unit="h",
        expected=lambda: 3.7,
        measured=lambda: engine.figures(_HALF).torch_h,
        # Read off a printed curve: 3.79 h.
        tolerance=0.05,
        sources=(_DURACELL,),
        setting=asdict(_HALF),
    ),
    Case(
        key="dark",
        unit="%",
        expected=lambda: 100 * _dark(),
        measured=lambda: 100 * engine.figures(_PAGE).torch_end,
        tolerance=1e-6,
        sources=(_TABLE, _TI),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="frost",
        unit="Ω",
        expected=lambda: (1.59 - 1.49) * 1.49 / 0.33 * 0.4 / 0.15,
        measured=lambda: engine.figures(_FROST).inner_ohm,
        tolerance=1e-6,
        sources=(_COLD, _TABLE),
        derived=True,
        setting=asdict(_FROST),
    ),
    Case(
        key="clock",
        unit="d",
        expected=lambda: 0.9 * 2.0 / 150e-6 / 24,
        measured=lambda: engine.figures(_PAGE).clock_d,
        tolerance=1e-6,
        sources=(_CLOCK, _TABLE),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
