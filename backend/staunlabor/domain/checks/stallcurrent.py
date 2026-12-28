"""The blocked motor gets hot, checked against the data sheet the motor is taken from: the page puts in the sheet's resistance, torque
constant, no-load current and thermal figures, and has to come out at what the same sheet states beside them: the starting current, the speed
with no load, the best efficiency and the current the winding bears for good. Then the heat of the standing winding by Joule's law, and the
time from cold to 100 °C, against the two stores of heat stepped by hand (derived).

The task's references were written from memory. Wikipedia's "Counter-electromotive force" and "Brushed DC electric motor" hold; "Stall
torque" says that a stalled motor is prone to overheating, with no figure. The figures are the motor maker's, read from copies kept by two
universities; the handbook's formulas are pictures in the file and were read there, so the quotes hold its words only.

The expected values are the sheet's, or its numbers worked by hand, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motor_back_emf as engine

_SHEET_URL = "https://medesign.seas.upenn.edu/uploads/Guides/Maxon118743.pdf"
_SHEET_CITE = "maxon motor, data sheet RE 25, precious metal brushes, 10 W, April 2005, p. 77, column 118743"
_BOOK_URL = "https://people.ece.ubc.ca/leos/pdf/datasheets/Maxon/MaxonSpecs.pdf"
_BOOK_CITE = "maxon motor, “Key information”, May 2009"


def _sheet(quote: str) -> Source:
    return Source(cite=_SHEET_CITE, url=_SHEET_URL, quote=quote)


_INPUTS = _sheet(
    "Nominal voltage Volt … 12.0 … No load current mA … 26 … Terminal resistance Ohm … 2.18 … Torque constant mNm / A … 23.4"
)
_THERMAL = _sheet(
    "Thermal resistance housing-ambient K/W … 14 … Thermal resistance rotor-housing K/W … 3.1 … Thermal time constant winding s … 12 … "
    "Weight of motor 130 g … Max. rotor temperature +100°C"
)
_CEMF = Source(
    cite="Wikipedia, “Counter-electromotive force”, §Details",
    url="https://en.wikipedia.org/wiki/Counter-electromotive_force",
    quote="When the armature is not turning (called locked rotor) there is no back-EMF and the motor's current draw is quite high.",
)
_LIMITED = Source(
    cite="Wikipedia, “Brushed DC electric motor”",
    url="https://en.wikipedia.org/wiki/Brushed_DC_electric_motor",
    quote="When power is first applied to a motor, the armature does not rotate. At that instant the counter-emf is zero and the only factor "
    "limiting the armature current is the armature resistance and inductance.",
)
_BALANCE = Source(
    cite="Wikipedia, “Brushed DC electric motor”, §Voltage balance equation",
    url="https://en.wikipedia.org/wiki/Brushed_DC_electric_motor",
    quote="The DC motor's input voltage must overcome the counter emf as well as the voltage drop created by the armature current across the "
    "motor resistance",
)
_EFFICIENCY = Source(
    cite=f"{_BOOK_CITE}, p. 37",
    url=_BOOK_URL,
    quote="Maximum efficiency (line 9 of motor data) is calculated using the starting current and no-load current and is dependent on voltage.",
)
_LASTING = Source(
    cite=f"{_BOOK_CITE}, p. 38",
    url=_BOOK_URL,
    quote="This results in a maximum continuous current Icont, at which the maximum winding temperature is attained under standard conditions "
    "(25°C ambient temperature, no heat dissipation via the flange, free air circulation).",
)
_WARMS = Source(
    cite=f"{_BOOK_CITE}, p. 40",
    url=_BOOK_URL,
    quote="Winding resistance increases linearly according to the thermal resistance coefficient for copper … Example: a winding temperature of "
    "75°C causes the winding resist- ance to increase by nearly 20%.",
)
_COPPER = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, the table's row for annealed copper, from the Copper Wire Tables",
    url="https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity",
    quote="Annealed copper … 1.72×10−8 … 5.80×107 … 3.93×10−3",
)
_JOULE = Source(
    cite="Wikipedia, “Joule heating”",
    url="https://en.wikipedia.org/wiki/Joule_heating",
    quote="P = IV = I²R = V²/R",
)
_IRON = Source(
    cite="Wikipedia, “Table of specific heat capacities”",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Iron … solid … 0.449",
)


def _seconds_to_limit() -> float:
    """The two stores of heat by hand, in steps of a ten-thousandth of a second: 12 V on a winding of 2.18 ohms that resists more as it warms,
    3.1 K/W to 130 g of iron, 14 K/W from there to the room."""
    winding = housing = 25.0
    steps = 0
    while winding < 100.0:
        heat = 12.0**2 / (2.18 * (1 + 0.00393 * (winding - 20)) / (1 + 0.00393 * 5))
        across = (winding - housing) / 3.1
        winding += 1e-4 * (heat - across) / (12.0 / 3.1)
        housing += 1e-4 * (across - (housing - 25.0) / 14.0) / (130 * 0.449)
        steps += 1
    return steps * 1e-4


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: 12 V, 10 mN·m, the shaft free, a cold motor, and what the case changes."""
    return {"volts": 12.0, "load_mnm": 10.0, "held": 0.0, "seconds": 0.0, **values}


#: The load at which the current is what the winding bears for good, nearly.
_LASTING_MNM = 28.6

CASES: tuple[Case, ...] = (
    Case(
        key="stall",
        unit="A",
        # The sheet's starting current, 5500 mA.
        expected=lambda: 5.5,
        measured=lambda: engine.figures(engine.Setup(held=True), engine.ROOM_C).current_a,
        # The sheet gives three digits: 12/2.18 is 5.505.
        tolerance=0.002,
        sources=(_sheet("Starting current mA … 5500"), _INPUTS, _CEMF, _LIMITED),
        setting=_setting(held=1.0),
    ),
    Case(
        key="idle",
        unit="1/min",
        # The sheet's no load speed, 4860 rpm.
        expected=lambda: 4860.0,
        measured=lambda: engine.figures(engine.Setup(load_mnm=0.0), engine.ROOM_C).speed_rpm,
        # The torque constant has three digits, so the speed is known to 0.2 % at best.
        tolerance=0.005,
        sources=(_sheet("No load speed rpm … 4860"), _INPUTS, _BALANCE),
        setting=_setting(load_mnm=0.0),
    ),
    Case(
        key="best",
        unit="%",
        # The sheet's max. efficiency.
        expected=lambda: 87.0,
        measured=lambda: 100 * engine.figures(engine.Setup(load_mnm=8.25), engine.ROOM_C).efficiency,
        # A whole per cent: 86.5 to 87.5.
        tolerance=0.006,
        sources=(_sheet("Max. efficiency % … 87"), _INPUTS, _EFFICIENCY),
        setting=_setting(load_mnm=8.25),
    ),
    Case(
        key="lasting",
        unit="A",
        # The sheet's max. continuous current, 1250 mA.
        expected=lambda: 1.25,
        measured=lambda: engine.outlook(engine.Setup(load_mnm=_LASTING_MNM)).lasting_a,
        # The thermal resistance between winding and housing has two digits.
        tolerance=0.005,
        sources=(_sheet("Max. continuous current mA … 1250"), _THERMAL, _LASTING, _WARMS, _COPPER),
        setting=_setting(load_mnm=_LASTING_MNM),
    ),
    Case(
        key="joule",
        unit="W",
        # (12 V)²/2.18 Ω = 66.06 W.
        expected=lambda: 12.0**2 / 2.18,
        measured=lambda: engine.figures(engine.Setup(held=True), engine.ROOM_C).heat_w,
        tolerance=1e-9,
        sources=(_JOULE, _INPUTS),
        setting=_setting(held=1.0),
    ),
    Case(
        key="time",
        unit="s",
        expected=_seconds_to_limit,
        measured=lambda: engine.outlook(engine.Setup(held=True)).limit_s or 0.0,
        # Whole steps of 0.1 ms, 0.0015 % of the time.
        tolerance=2e-5,
        sources=(_THERMAL, _INPUTS, _COPPER, _IRON),
        derived=True,
        setting=_setting(held=1.0, seconds=60.0),
    ),
)
