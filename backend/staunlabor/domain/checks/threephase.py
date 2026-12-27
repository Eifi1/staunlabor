"""Three wires instead of six, checked: the shared way back of three houses alike and of three that differ, against
Wikipedia's proof and its formula for the neutral's current; the voltage between two wires against its √3; the power of
three houses alike at its highest moment against ``3V²/R``; the heat of three wires against the German article's saving of
half the metal (derived); and the highest voltage once the way back is missing against Millman's theorem (derived).

The task named Wikipedia's "Three-phase electric power" only; its companion on the mathematics has the formulas. A textbook's
worked example with unequal loads was looked for: the one found (University of the Highlands and Islands) did not answer,
and the All About Circuits pages refuse automatic readers, so neither is used.

There is no time loop: the page draws the browser port (``simulate/threephase.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked with numbers written here again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import three_phase as engine

_URL = "https://en.wikipedia.org/wiki/Three-phase_electric_power"
_URL_MATH = "https://en.wikipedia.org/wiki/Mathematics_of_three-phase_electric_power"
_URL_DE = "https://de.wikipedia.org/wiki/Dreiphasenwechselstrom"

_NONE = Source(
    cite="Wikipedia, “Mathematics of three-phase electric power”, §No neutral current",
    url=_URL_MATH,
    quote="For the case of equal loads on each of three phases, no net current flows in the neutral. … Since we have shown "
    "that the neutral current is zero we can see that removing the neutral core will have no effect on the circuit, provided "
    "the system is balanced.",
)
_NEUTRAL = Source(
    cite="Wikipedia, “Mathematics of three-phase electric power”, §Unbalanced systems",
    url=_URL_MATH,
    quote="If the three-phase root mean square (RMS) currents are IL1, IL2, and IL3, the neutral RMS current is: … The polar "
    "magnitude of this is the square root of the sum of the squares of the real and imaginary parts, which reduces to "
    "√(IL1² + IL2² + IL3² − IL1·IL2 − IL1·IL3 − IL2·IL3)",
)
_LINE = Source(
    cite="Wikipedia, “Three-phase electric power”, §Single-phase loads",
    url=_URL,
    quote="In a symmetrical three-phase four-wire star system, the three phase conductors have the same voltage to the system "
    "neutral. The line-to-line voltage is √3 times the line-to-neutral voltage",
)
_LINE_DE = Source(
    cite="Wikipedia (de), “Dreiphasenwechselstrom”, on the voltages",
    url=_URL_DE,
    quote="Bei den in Niederspannungsnetzen in Europa üblicherweise verwendeten Spannungen beträgt der Nennwert der "
    "Sternspannung 230 V",
)
_POWER = Source(
    cite="Wikipedia, “Mathematics of three-phase electric power”, §Constant power transfer",
    url=_URL_MATH,
    quote="Since we have eliminated θ we can see that the total power does not vary with time. … Notice also that using the "
    "root mean square voltage … the expression for PTOT above takes the following more classic form: PTOT = 3V²/R.",
)
_HALF = Source(
    cite="Wikipedia (de), “Dreiphasenwechselstrom”, §Materialeinsparung",
    url=_URL_DE,
    quote="Werden die drei Versorgungsspannungen gegeneinander um 120° phasenverschoben, heben sich die Ströme auf dem "
    "gemeinsamen Retourleiter (Neutralleiter) auf. Dieser Neutralleiter kann daher bei symmetrischer Lastverteilung in einem "
    "Dreiphasensystem entfallen. Damit kann die gleiche Gesamtleistung bei identischer Spannung mit in Summe nur noch dem "
    "halben Leiterquerschnitt und damit dem halben Bedarf an Leitermaterial übertragen werden.",
)
_MILLMAN = Source(
    cite="Wikipedia, “Millman's theorem”, §Explanation",
    url="https://en.wikipedia.org/wiki/Millman%27s_theorem",
    quote="Let ek be the generators' voltages. Let Rk be the resistances on the branches with voltage generators ek. Then "
    "Millman states that the voltage at the ends of the circuit is given by: v = ∑(ek/Rk) / ∑(1/Rk).",
)
_BROKEN = Source(
    cite="Wikipedia, “Three-phase electric power”, §Single-phase loads",
    url=_URL,
    quote="If the supply neutral is broken, line-to-neutral voltage is no longer maintained. Phases with higher relative "
    "loading will experience reduced voltage, and phases with lower relative loading will experience elevated voltage, up to "
    "the line-to-line voltage.",
)

#: Written out again by hand, not taken from the engine: the winding's voltage and the three houses that differ, W.
_VOLT = 230.0
_WATTS = (6000.0, 3000.0, 1000.0)
_ALIKE_W = 4000.0


def _neutral_a() -> float:
    a, b, c = (watt / _VOLT for watt in _WATTS)
    return math.sqrt(a * a + b * b + c * c - a * b - a * c - b * c)


def _third_house_v() -> float:
    """Millman's point in real and imaginary parts, the third winding less that. ``e/R`` goes with the power."""
    whole = sum(_WATTS)
    half, high = 0.5 * _VOLT, 0.5 * math.sqrt(3) * _VOLT
    along = (_WATTS[0] * _VOLT - _WATTS[1] * half - _WATTS[2] * half) / whole
    across = (_WATTS[2] * high - _WATTS[1] * high) / whole
    return math.hypot(-half - along, high - across)


def _setup(wires: engine.Wires, kw: tuple[float, float, float] = (4.0, 4.0, 4.0)) -> engine.Setup:
    return engine.Setup(wires, *kw)


def _setting(wires: str, kw: tuple[float, float, float] = (4.0, 4.0, 4.0)) -> dict[str, float | str]:
    return {"wires": wires, "a_kw": kw[0], "b_kw": kw[1], "c_kw": kw[2]}


_UNLIKE = (6.0, 3.0, 1.0)


def _most_power_w() -> float:
    f = engine.figures(_setup("three"))
    return f.mean_w + f.swing_w


def _heat_share() -> float:
    share = engine.figures(_setup("three")).heat_share
    return share if share is not None else math.nan


CASES: tuple[Case, ...] = (
    Case(
        key="alike",
        unit="A",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_setup("four")).sum_a,
        # Compared as such: 17 A three times cancel to the last bits.
        tolerance=1e-9,
        sources=(_NONE,),
        setting=_setting("four"),
    ),
    Case(
        key="unlike",
        unit="A",
        # 26.09, 13.04 and 4.35 A: 18.95 A.
        expected=_neutral_a,
        measured=lambda: engine.figures(_setup("four", _UNLIKE)).sum_a,
        tolerance=1e-9,
        sources=(_NEUTRAL,),
        setting=_setting("four", _UNLIKE),
    ),
    Case(
        key="between",
        unit="V",
        # √3 · 230 V = 398.4 V, called 400 V.
        expected=lambda: math.sqrt(3) * _VOLT,
        measured=lambda: engine.figures(_setup("six")).between_v,
        tolerance=1e-9,
        sources=(_LINE, _LINE_DE),
        setting=_setting("six"),
    ),
    Case(
        key="steady",
        unit="W",
        # R = 230²/4000 = 13.2 Ω: 3 · 230²/13.2 = 12 000 W at every moment, so also at the highest.
        expected=lambda: 3 * _VOLT**2 / (_VOLT**2 / _ALIKE_W),
        measured=_most_power_w,
        tolerance=1e-9,
        sources=(_POWER,),
        setting=_setting("three"),
    ),
    Case(
        key="half",
        unit="",
        # Three wires for six, all alike and with the same current.
        expected=lambda: 3 / 6,
        measured=_heat_share,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting("three"),
        derived=True,
    ),
    Case(
        key="missing",
        unit="V",
        # The common point is moved by 92.0 V along and 39.8 V across: 316.2 V are left for the third house.
        expected=_third_house_v,
        measured=lambda: engine.figures(_setup("three", _UNLIKE)).volts[2],
        tolerance=1e-9,
        sources=(_MILLMAN, _BROKEN),
        setting=_setting("three", _UNLIKE),
        derived=True,
    ),
)
