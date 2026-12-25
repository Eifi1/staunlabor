"""A tap shut on running water and the pressure wave in the pipe (the page ``waterhammer``).

**The surge.** Water that is stopped at once cannot pass the news on faster than its pressure wave runs: behind the front it
stands, squeezed by ``Δp = ρ·c·v`` (Joukowsky; Bergant, Simpson and Tijsseling, *J. Fluids and Structures* 22, 135–171, 2006,
eq. 1, as a head). The wave's speed is Korteweg's, ``c = √((K/ρ)/(1 + K·D/(E·e)))``: a soft or thin wall gives way and slows it
(their eq. 1a). At the main, whose pressure stays, the wave turns round with the opposite sign and is back at the tap after
``T = 2L/c``.

**Shutting slowly.** The water's speed at the tap is taken to fall evenly to naught within ``t_c``. If the first wave is back
before that, it takes away from the rise: the surge is ``ρ·c·v·T/t_c = 2·ρ·L·v/t_c`` (Michaud's formula), and the pipe's wall no
longer counts.

**The torn column.** The returning wave would pull the pressure at the shut tap as far below the main's as it rose above it.
Water at 20 °C turns to vapour near −0.99 bar against the air, so there a gap opens and shuts again with another blow.
:func:`simulate` steps the pressure and the flow by the method of characteristics, a gap allowed at every node: the
"discrete vapour cavity model" (DVCM) which Bergant and others compute their copper pipe with (*J. Hydraulic Research* 46,
382–391, 2008), here without friction.

**What it leaves out.** Friction, so that the knocking never dies away and its later spikes come out too high; air in the water,
which slows the wave much; how a real valve shuts, most of it at the end of its way; bends, branches and the pipe's own
motion, which make the noise; walls thick against the bore, as of plastic pipes, for which Korteweg's formula is rough. The
times and heights of the blows after a gap hang on small things, in the model as in the pipe.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water at 20 °C: density, kg/m³, bulk modulus, Pa, and the pressure at which it turns to vapour, against the air's, bar.
RHO = 998.0
K_PA = 2.2e9
VAPOUR_BAR = -0.99
#: Young's modulus of the wall, Pa. The polyethylene's is reckoned from the 231 m/s in Bergant's pipe, 22 by 1.6 mm.
MODULUS_PA = {"copper": 120e9, "steel": 200e9, "pvc": 3e9, "pe": 0.75e9}
#: The settings' ends: the pipe's length, m, its bore and wall, mm, the water's speed, m/s, the time the tap takes to shut, ms,
#: and the pressure in the main, bar above the air's.
BOUNDS = {
    "length_m": (3.0, 50.0),
    "bore_mm": (8.0, 100.0),
    "wall_mm": (0.5, 10.0),
    "speed_m_s": (0.1, 3.0),
    "close_ms": (1.0, 500.0),
    "main_bar": (1.0, 10.0),
}
#: The pipe is cut into so many reaches; followed until so many times 2L/c after the tap is shut.
REACHES = 32
ROUNDS = 12


@dataclass(frozen=True)
class Pipe:
    material: str = "copper"
    length_m: float = 10.0
    bore_mm: float = 13.0
    wall_mm: float = 1.0
    speed_m_s: float = 1.5
    close_ms: float = 5.0
    main_bar: float = 3.0

    def __post_init__(self) -> None:
        if self.material not in MODULUS_PA:
            raise ValueError("a pipe is of copper, steel, pvc or pe")
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def _wave_m_s(pipe: Pipe) -> float:
    give = K_PA * pipe.bore_mm / (MODULUS_PA[pipe.material] * pipe.wall_mm)
    return math.sqrt(K_PA / RHO / (1 + give))


def surge_bar(pipe: Pipe) -> float:
    """How far the pressure at the tap rises while it shuts, bar."""
    c = _wave_m_s(pipe)
    late = 2 * pipe.length_m / c / (pipe.close_ms / 1000)
    return RHO * c * pipe.speed_m_s * min(1.0, late) / 1e5


@dataclass(frozen=True)
class Run:
    """The pressure, bar above the air's, and the flow, m/s towards the tap, at the ``REACHES + 1`` nodes from the main to the
    tap, step by step; and the gap at the tap, mm."""

    step_ms: float
    bar: list[list[float]]
    flow: list[list[float]]
    gap_mm: list[float]


def simulate(pipe: Pipe) -> Run:
    """The method of characteristics from the running water on."""
    c, n = _wave_m_s(pipe), REACHES
    # In bars and metres a second: what a change of 1 m/s is worth.
    worth = RHO * c / 1e5
    dt = pipe.length_m / c / n
    steps = math.ceil((pipe.close_ms / 1000 + ROUNDS * 2 * pipe.length_m / c) / dt)
    bar, left = [pipe.main_bar] * (n + 1), [pipe.speed_m_s] * (n + 1)
    # On both sides of a gap the water runs at its own speed: `left` before a node, `right` behind it.
    right, gap = left, [0.0] * (n + 1)
    run = Run(step_ms=dt * 1000, bar=[bar], flow=[left], gap_mm=[0.0])
    for k in range(1, steps + 1):
        out = pipe.speed_m_s * max(0.0, 1 - k * dt * 1000 / pipe.close_ms)
        back = (pipe.main_bar - bar[1]) / worth + left[1]
        new_bar, new_left, new_right, new_gap = [pipe.main_bar], [back], [back], [0.0]
        for i in range(1, n + 1):
            plus = bar[i - 1] + worth * right[i - 1]
            # At the tap the flow is given, elsewhere the other wave.
            minus = plus - 2 * worth * out if i == n else bar[i + 1] - worth * left[i + 1]
            p = (plus + minus) / 2
            before = behind = (plus - minus) / 2 / worth
            wide = 0.0
            if gap[i] > 0 or p < VAPOUR_BAR:
                torn_before = (plus - VAPOUR_BAR) / worth
                torn_behind = out if i == n else (VAPOUR_BAR - minus) / worth
                wide = max(0.0, gap[i] + (torn_behind - torn_before) * dt * 1000)
                if wide > 0:
                    p, before, behind = VAPOUR_BAR, torn_before, torn_behind
            new_bar.append(p)
            new_left.append(before)
            new_right.append(behind)
            new_gap.append(wide)
        bar, left, right, gap = new_bar, new_left, new_right, new_gap
        run.bar.append(bar)
        run.flow.append(left)
        run.gap_mm.append(gap[n])
    return run


@dataclass(frozen=True)
class HammerFigures:
    #: c, m/s, and T = 2L/c, ms.
    wave_m_s: float
    round_ms: float
    #: The rise while the tap shuts, bar, and the push it gives the shut end, N.
    surge_bar: float
    force_n: float
    #: The highest pressure at the tap in the whole run, bar above the air's, and the widest gap there, mm.
    highest_bar: float
    gap_mm: float


def figures(pipe: Pipe, run: Run) -> HammerFigures:
    """The page's numbers for ``pipe`` and its run."""
    c, surge = _wave_m_s(pipe), surge_bar(pipe)
    return HammerFigures(
        wave_m_s=c,
        round_ms=2000 * pipe.length_m / c,
        surge_bar=surge,
        force_n=surge * 1e5 * math.pi * (pipe.bore_mm / 2000) ** 2,
        highest_bar=max(bar[-1] for bar in run.bar),
        gap_mm=max(run.gap_mm),
    )
