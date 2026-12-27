"""The bell that switches itself off, checked: a coil without inductance takes back on the way out what it gave on the way
in, against Lord Rayleigh's "undone on the return"; the bell without lag stands at its half-made contact, against German
Wikipedia's state of rest; the current after ``L/R`` against Wikipedia's ``1 − 1/e``; the pull with twice the voltage, four
times as strong, against Wikipedia's ``F = B²A/(2µ₀)``; the first spark's energy against ``½·L·I²`` (derived); and what the
magnet gives a round, against what friction and the gong take (derived from Rayleigh's balance).

The task named Wikipedia's "Electric bell" alone. It has the mechanism and no word on the lag, without which its account
does not explain why the bell goes on; Rayleigh and German Wikipedia's "Wagnerscher Hammer" have it. No source has numbers
of a bell's arm, spring and coil: they are chosen, and the page says so.

The page draws the browser port (``simulate/doorbell.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electric_bell as engine

_CITE_RAYLEIGH = (
    "Lord Rayleigh, The Theory of Sound, vol. I, 2nd ed. (London 1894), § 64 (the scan at the Internet Archive)"
)
_URL_RAYLEIGH = "https://archive.org/details/theorysound00raylgoog"

_UNDONE = Source(
    cite=_CITE_RAYLEIGH,
    url=_URL_RAYLEIGH,
    quote="If the force acting on the fork depended only on its position — on whether the circuit were open or closed — the "
    "work done in passing through any position would be undone on the return, so that after a complete period there would "
    "be nothing outstanding by which the effect of the frictional forces could be compensated.",
)
_BALANCE = Source(
    cite=_CITE_RAYLEIGH,
    url=_URL_RAYLEIGH,
    quote="From whatever causes arising, the effect of the retardation is that more work is gained by the fork during the "
    "retreat of the rider from the mercury, than is lost during its entrance, and thus a balance remains to be set off "
    "against friction.",
)
_HAMMER = Source(
    cite="Wikipedia (de), “Wagnerscher Hammer”, §Aufbau und Funktion",
    url="https://de.wikipedia.org/wiki/Wagnerscher_Hammer",
    quote="Ohne die verzögerte Rückkopplung würde sich ein Gleichgewichtszustand einstellen, bei dem sich der Schaltkontakt "
    "stark erwärmen würde, weil an ihm ein großer Teil der Spannung abgebaut würde. In diesem hier unerwünschten "
    "Betriebszustand wäre der Anpressdruck zwischen den Schaltkontakten nahezu null",
)
_CIRCUIT = Source(
    cite="Wikipedia, “RL circuit”, §Time domain considerations (the formulas written out)",
    url="https://en.wikipedia.org/wiki/RL_circuit",
    quote="τ is the time it takes V_L to reach V(1/e) and V_R to reach V(1 − 1/e).",
)
_MAGNET = Source(
    cite="Wikipedia, “Electromagnet”, §Force exerted by magnetic field (the formula written out)",
    url="https://en.wikipedia.org/wiki/Electromagnet",
    quote="Likewise, on the solenoid, the force exerted by an electromagnet on a conductor located at a section of core "
    "material is: F = B²A/(2µ₀)",
)
_FIELD = Source(
    cite="Wikipedia, “Electromagnet”, §Magnetic field in magnetic circuit",
    url="https://en.wikipedia.org/wiki/Electromagnet",
    quote="The magnetic field created by an electromagnet is proportional to both the number of turns of wire N and the "
    "current I; their product, NI, is called magnetomotive force.",
)
_STORED = Source(
    cite="Wikipedia, “Magnetic energy”, §Magnetic energy of an inductor (the formula written out)",
    url="https://en.wikipedia.org/wiki/Magnetic_energy",
    quote="In an electronic circuit the magnetic energy, U_m, stored in an inductor (of inductance L) when a current I flows "
    "through it is given by: U_m = ½ LI².",
)

#: The page's bell, written out again by hand: 6 V, 8 Ω, 40 mH, 60 N/m, 10 g, the gong at 3 mm.
_VOLT, _OHM, _HENRY, _SPRING, _KG, _GONG = 6.0, 8.0, 0.040, 60.0, 0.010, 0.003


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's bell, and what the case changes."""
    return {"battery_v": _VOLT, "spring_n_m": _SPRING, "inductance_mh": 40.0, "gong_mm": 3.0, **values}


def _undone() -> float:
    """The magnet's work against the arm on its way out over the work on the way back in: from the closing contact, 0.2 m/s
    fast, to the opening one."""
    bell = engine.Bell(inductance_mh=0.0)
    state = engine.State(x=0.001, v=-0.2, i=_VOLT / _OHM)
    while state.breaks == 0:
        state = engine.advance(bell, state, engine.SCAN_S)
    return -state.taken_j / state.given_j


def _first_break() -> engine.State:
    state = engine.State()
    while state.breaks == 0:
        state = engine.advance(engine.Bell(), state, engine.SCAN_S)
    return state


def _losses_mj() -> float:
    """What friction and the gong take in one round of the run-in bell, read off the motion alone: ``∫b·v²·dt`` with
    ``b = 2·0.05·√(k·m)``, and three quarters of the arm's energy of motion at the gong."""
    bell = engine.Bell()
    state = engine.advance(bell, engine.State(), engine.RUN_IN_S)
    steps = 5000
    dt = 1 / engine.figures(bell).breaks_hz / steps
    friction, gong = 0.0, 0.0
    for _ in range(steps):
        after = engine.advance(bell, state, dt)
        friction += 2 * 0.05 * math.sqrt(_SPRING * _KG) * dt * (state.v**2 + after.v**2) / 2
        if after.strikes > state.strikes:
            gong += 0.75 * (_KG * state.v**2 + _SPRING * (state.x**2 - _GONG**2)) / 2
        state = after
    return 1000 * (friction + gong)


CASES: tuple[Case, ...] = (
    Case(
        key="undone",
        unit="",
        expected=lambda: 1.0,
        measured=_undone,
        tolerance=1e-6,
        sources=(_UNDONE,),
        setting=_setting(inductance_mh=0.0),
    ),
    Case(
        key="stands",
        unit="mm",
        # The contact opens 1 mm from rest: there it is neither made nor broken.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Bell(inductance_mh=0.0)).reach_mm,
        tolerance=1e-9,
        sources=(_HAMMER,),
        setting=_setting(inductance_mh=0.0),
    ),
    Case(
        key="lag",
        unit="%",
        # 1 − 1/e = 63.2 %, after 40 mH / 8 Ω = 5 ms.
        expected=lambda: 100 * (1 - 1 / math.e),
        measured=lambda: 100 * engine.advance(engine.Bell(), engine.State(), _HENRY / _OHM).i / (_VOLT / _OHM),
        tolerance=1e-9,
        sources=(_CIRCUIT,),
        setting=_setting(),
    ),
    Case(
        key="fourfold",
        unit="",
        expected=lambda: 4.0,
        # The arm at rest under the pull, too weak to open the contact, at 2 V and at 1 V.
        measured=lambda: (
            engine.figures(engine.Bell(battery_v=2.0)).reach_mm / engine.figures(engine.Bell(battery_v=1.0)).reach_mm
        ),
        tolerance=1e-9,
        sources=(_MAGNET, _FIELD),
        setting=_setting(battery_v=2.0),
    ),
    Case(
        key="spark",
        unit="mJ",
        # ½ · 0.04 · (0.75 · (1 − e^(−T/5 ms)))², T = 15.96 ms: 10.34.
        expected=lambda: 500 * _HENRY * (_VOLT / _OHM * (1 - math.exp(-_first_break().broke_t * _OHM / _HENRY))) ** 2,
        measured=lambda: 1000 * _first_break().spark_j,
        tolerance=1e-6,
        sources=(_STORED, _CIRCUIT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="balance",
        unit="mJ",
        expected=_losses_mj,
        measured=lambda: engine.figures(engine.Bell()).gain_mj,
        # The losses are summed over five thousand steps.
        tolerance=1e-4,
        sources=(_BALANCE,),
        derived=True,
        setting=_setting(),
    ),
)
