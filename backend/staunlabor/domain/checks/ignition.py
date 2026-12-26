"""The spark from twelve volts, checked: the secondary's inductance against the turns, from a table of real coils; the voltage at the
start against the range German Wikipedia gives; a Bosch racing coil's current over the time it is switched on, and its voltage
over the current; the quickest break against the coil's energy (derived), and the slowest against ``v = L·di/dt`` (derived).

The task's references were Wikipedia's "Ignition coil" and "Inductor": the first has no figure for a coil but its voltage, so the
German article's table and Bosch Motorsport's data sheet stand here. That sheet does not give the coil's inductance; it is taken from
one of its times and tried on another. How long a break takes stands in no source read: the engine's tests hold what follows from it.

There is no route: the page asks the port (``simulate/ignition.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import inductive_kick as engine

_COIL = Source(
    cite="Wikipedia (German), “Zündspule”, Kenndaten einiger Zündspulen",
    url="https://de.wikipedia.org/wiki/Z%C3%BCndspule",
    quote="Typbezeichnung … L1 [mH] … L2 [H] … R1 [Ω] … R2 [kΩ] … ü [n2:n1] … C2 [pF] … Bosch 0221119035 „K12V“ … 9,7 … 62 … 3,1 … "
    "11,3 … 80 … 22",
)
_RANGE = Source(
    cite="Wikipedia (German), “Zündspule”",
    url=_COIL.url,
    quote="aus der bordeigenen 12-V-Spannung eine Hochspannung von ca. 15.000 bis 30.000 V zu erzeugen",
)
_P65_CITE = "Bosch Motorsport, Ignition Coil P65, data sheet (27 January 2026)"
_P65_URL = "https://www.bosch-motorsport.com/content/downloads/raceparts/Resources/pdf/Data%20Sheet_68242571_Ignition_Coil_P65.pdf"
_DWELL = Source(
    cite=_P65_CITE,
    url=_P65_URL,
    quote="Primary resistance 570 mOhm … Characteristic dwell times [ms] U batt I primary 5.0 A 6.0 A 7.0 A … 12 V 2.36 3.1 3.88",
)
_VOLTS = Source(
    cite=_P65_CITE,
    url=_P65_URL,
    quote="I prim. Spark energy -duration -current Hi voltage … 5A 37.8 mJ 1.46 ms 49 mA 24.3 kV … 7A 69.8 mJ 1.97 ms 69 mA 33.2 kV",
)
_ENERGY = Source(
    cite="OpenStax, University Physics Volume 2, § 14.5, equation 14.35",
    url="https://openstax.org/books/university-physics-volume-2/pages/14-5-oscillations-in-an-lc-circuit",
    quote="the maximum energy stored in the capacitor is equal to the maximum energy stored at a later time in the inductor",
)
_LAW = Source(
    cite="Wikipedia, “Inductor”",
    url="https://en.wikipedia.org/wiki/Inductor",
    quote="An inductor is characterized by its inductance, which is the ratio of the voltage to the rate of change of current.",
)

_PAGE = engine.Setup()
_QUICK = engine.Setup(break_us=1.0)
_SLOW = engine.Setup(break_us=10_000.0)
#: The start's current by hand: 12 V/3.1 Ω, and 4 ms at 3.1 Ω/9.7 mH.
_AMPS = 12 / 3.1 * (1 - math.exp(-3.1 * 0.004 / 9.7e-3))


def _p65_a() -> float:
    """The racing coil's current after 3.1 ms, its inductance taken from the 5 A after 2.36 ms."""
    henry = 0.57 * 2.36e-3 / -math.log(1 - 5 * 0.57 / 12)
    return engine.grown_a(3.1, henry, 0.57)


def _p65_kv() -> float:
    """The racing coil's voltage at 7 A from its 24.3 kV at 5 A: 1.4 times the current, as the page's coil has it at 3.5 and 2.5 A."""

    def peak(amps: float) -> float:
        closed_ms = -9.7 / 3.1 * math.log(1 - amps * 3.1 / 12)
        return engine.figures(engine.Setup(closed_ms=closed_ms)).peak_v

    return 24.3 * peak(3.5) / peak(2.5)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"closed_ms": s.closed_ms, "break_us": s.break_us, "turns": s.turns, "gap_mm": s.gap_mm}


CASES: tuple[Case, ...] = (
    Case(
        key="turns",
        unit="H",
        # The table's L₂; the engine has the turns' square times L₁.
        expected=lambda: 62.0,
        measured=lambda: _PAGE.turns**2 * engine.HENRY,
        tolerance=0.01,
        sources=(_COIL,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="range",
        unit="kV",
        # The middle of 15 to 30 kV.
        expected=lambda: 22.5,
        measured=lambda: engine.figures(_PAGE).peak_v / 1000,
        # The whole range.
        tolerance=0.3334,
        sources=(_RANGE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="dwell",
        unit="A",
        expected=lambda: 6.0,
        measured=_p65_a,
        # The sheet's times include the switching transistor, which takes some of the voltage.
        tolerance=0.06,
        sources=(_DWELL,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="ampere",
        unit="kV",
        expected=lambda: 33.2,
        measured=_p65_kv,
        # The real coil gives a little less, 4.74 kV an ampere instead of 4.86.
        tolerance=0.03,
        sources=(_VOLTS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="energy",
        unit="kV",
        # ½·C·v² = ½·L·I² with C = 0.22 µF + 80²·72 pF = 0.6808 µF, times 80.
        expected=lambda: 0.08 * _AMPS * math.sqrt(9.7e-3 / 0.6808e-6),
        measured=lambda: engine.figures(_QUICK).peak_v / 1000,
        # A break of 1 µs is not one of naught: six millionths stay in the switch.
        tolerance=1e-5,
        sources=(_COIL, _ENERGY),
        derived=True,
        setting=_setting(_QUICK),
    ),
    Case(
        key="slope",
        unit="V",
        # 80 · 9.7 mH · I/10 ms, and twice that at the crest of the swing round it.
        expected=lambda: 2 * 80 * 9.7e-3 * _AMPS / 0.01,
        measured=lambda: engine.figures(_SLOW).peak_v,
        tolerance=1e-9,
        sources=(_COIL, _LAW),
        derived=True,
        setting=_setting(_SLOW),
    ),
)
