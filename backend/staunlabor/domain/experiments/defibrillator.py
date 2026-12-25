"""The defibrillator (the page ``defib``): a sheet of excitable tissue in which waves chase one another without end, one
jolt that reaches every cell at once, and the capacitor the jolt comes from.

**The sheet** (:class:`Sheet`, :func:`advance`). Bär and Eiswirth's excitable medium (*Phys. Rev. E* 48 (1993) R1635),
as Sugimura and Kori write it (arXiv:1512.08333, eqs. (1a) to (1c)), "a modified FitzHugh-Nagumo model representing an
excitable medium": ``∂u/∂t = −(1/ε)·u·(u − 1)·(u − (v + b)/a) + ∇²u``, ``∂v/∂t = f(u) − v``, ``f`` naught below a third,
``1 − 6.75·u·(u − 1)²`` up to one, one above. ``u`` stands for a cell's voltage (0 at rest, 1 excited), ``v`` for how far
it still is from having recovered. Their a = 0.84, b = 0.07, ε = 0.08, where "spiral chaos arises" (ε > 0.07): waves
break, curl up and break again. The page takes this as its picture of ventricular fibrillation; it is no heart. Time and
length are the model's own, without seconds and centimetres.

The sheet is 64 by 48 cells, half a length unit apart (theirs 0.3 and far larger), its edge closed, stepped by Euler's
rule at 0.025. It starts from a broken wave (:func:`fibrillating`): the left half excited, the upper half not yet
recovered, and 40 time units on, by when the wave has broken up. A sheet this small can also fall silent by itself.

**The pacemaker** (:func:`advance`). The three columns at the left are lifted to one every 20 time units: the sinus
node's stand-in, which in a heart sits in the right atrium and reaches the chambers through the conduction system.

**The jolt** (:func:`shock`). It takes far less time than a beat, so it is instantaneous: every cell is lifted by the
same share ``s`` of the way to fully excited, ``u + s·(1 − u)``. A wholly recovered cell at rest fires where ``s`` is over
the middle branch ``b/a``, 0.083. In one not recovered the excitation goes on rising at first where ``s`` is over
``(v + b)/a``, up to ``v = a·s − b``; whether it fires in full is not settled by that, for ``v`` moves on. The pacemaker counts
anew after it. An assumption of this page: in a heart the field is strong near the pads and weak far off, and the shock
lifts some cells and lowers others (Dosdall, Fast and Ideker, "Mechanisms of Defibrillation", *Annu. Rev. Biomed. Eng.*
12 (2010) 233).

**The capacitor** (:func:`figures`). ``V₀ = √(2E/C)``, ``τ = R·C``, ``I = V/R``: a circuit of a capacitor and the chest
as a resistor (OpenStax, *College Physics 2e*, 19.7 and 21.6), its direction turned round half-way and cut off after
12 ms, the "biphasic truncated" pulse. 100 µF and 80 Ω as in Philips' application note. Real devices measure the chest
and fit the pulse to it; this one does not.

**What it leaves out.** How many joules make which ``s``: nothing here links the two, and the page says so. The heart's
shape, its fibres, its chambers, its blood; what brought the fibrillation on, and whether it comes back.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Sugimura and Kori's a, b, ε for Bär's model.
A = 0.84
B = 0.07
EPSILON = 0.08
#: The sheet: its cells across and down, their distance, the time step.
WIDTH = 64
HEIGHT = 48
SPACING = 0.5
STEP = 0.025
#: The pacemaker: its columns, and the steps from beat to beat (20 time units).
PACE_COLUMNS = 3
PACE_STEPS = 800
#: Steps from the broken wave to the page's start (40 time units).
WARM_STEPS = 1600
#: A cell counts as excited from here; a sheet is silent where every cell is below the other.
EXCITED = 0.5
SILENT = 0.05
#: The pulse: how long, turned round half-way.
PULSE_MS = 12.0


@dataclass(frozen=True)
class Jolt:
    #: E and C: the energy in the capacitor and its size.
    energy_j: float = 150.0
    capacitance_uf: float = 100.0
    #: R: the chest between the pads.
    resistance_ohm: float = 80.0
    #: s: how far of the way to fully excited the jolt lifts every cell of the sheet.
    strength: float = 0.8
    #: Whether the sheet's pacemaker works.
    pacemaker: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.energy_j) and 1 <= self.energy_j <= 1000):
            raise ValueError("the capacitor holds 1 to 1000 J")
        if not (math.isfinite(self.capacitance_uf) and 1 <= self.capacitance_uf <= 1000):
            raise ValueError("the capacitor has 1 to 1000 µF")
        if not (math.isfinite(self.resistance_ohm) and 10 <= self.resistance_ohm <= 2000):
            raise ValueError("the chest has 10 to 2000 Ω")
        _strength(self.strength)


def _strength(s: float) -> None:
    if not (math.isfinite(s) and 0 <= s < 1):
        raise ValueError("the jolt lifts a cell by naught to under the whole way")


@dataclass
class Sheet:
    #: Row by row: each cell's voltage and how far it is from recovered.
    u: list[float]
    v: list[float]
    #: Steps taken, and the step of the pacemaker's next beat.
    steps: int
    next_beat: int


def broken_wave() -> Sheet:
    """The left half excited, the upper half not recovered: a wave with a free end, which curls up."""
    cells = range(WIDTH * HEIGHT)
    return Sheet(
        u=[1.0 if k % WIDTH < WIDTH // 2 else 0.0 for k in cells],
        v=[A / 2 if k // WIDTH < HEIGHT // 2 else 0.0 for k in cells],
        steps=0,
        next_beat=PACE_STEPS,
    )


def _step(sheet: Sheet) -> None:
    """One step of Euler's rule for every cell, its four neighbours read before any is written."""
    u, v = sheet.u, sheet.v
    spread, react = STEP / (SPACING * SPACING), STEP / EPSILON
    last_x, last_y = WIDTH - 1, HEIGHT - 1
    new = [0.0] * len(u)
    k = 0
    for y in range(HEIGHT):
        up = -WIDTH if y > 0 else 0
        down = WIDTH if y < last_y else 0
        for x in range(WIDTH):
            c, g = u[k], v[k]
            around = u[k - 1 if x > 0 else k] + u[k + 1 if x < last_x else k] + u[k + up] + u[k + down] - 4 * c
            made = 0.0 if c < 1 / 3 else 1.0 if c > 1 else 1 - 6.75 * c * (c - 1) * (c - 1)
            new[k] = c + react * c * (1 - c) * (c - (g + B) / A) + spread * around
            v[k] = g + STEP * (made - g)
            k += 1
    sheet.u = new


def advance(sheet: Sheet, steps: int, pacemaker: bool) -> None:
    """``steps`` steps on, the pacemaker's columns lifted at each of its beats if it works."""
    if isinstance(steps, bool) or not isinstance(steps, int) or steps < 0:
        raise ValueError("a sheet goes on by naught or more whole steps")
    for _ in range(steps):
        if sheet.steps >= sheet.next_beat:
            sheet.next_beat = sheet.steps + PACE_STEPS
            if pacemaker:
                for y in range(HEIGHT):
                    for x in range(PACE_COLUMNS):
                        sheet.u[y * WIDTH + x] = 1.0
        _step(sheet)
        sheet.steps += 1


def fibrillating() -> Sheet:
    """The page's start: the broken wave 40 time units on."""
    sheet = broken_wave()
    advance(sheet, WARM_STEPS, True)
    return sheet


def shock(sheet: Sheet, strength: float) -> None:
    """``u + s·(1 − u)`` in every cell at once; the pacemaker counts anew."""
    _strength(strength)
    sheet.u = [u + strength * (1 - u) for u in sheet.u]
    sheet.next_beat = sheet.steps + PACE_STEPS


def excited(sheet: Sheet) -> float:
    """The share of the cells that are excited."""
    return sum(u > EXCITED for u in sheet.u) / len(sheet.u)


def silent(sheet: Sheet) -> bool:
    """Whether no cell is excited, nor on the way to it."""
    return all(u < SILENT for u in sheet.u)


def voltage_v(jolt: Jolt, t_ms: float) -> float:
    """``V₀·e^(−t/τ)``: the capacitor's voltage ``t_ms`` after it is connected to the chest."""
    if not (math.isfinite(t_ms) and t_ms >= 0):
        raise ValueError("a time after the start is naught or more")
    v0 = math.sqrt(2 * jolt.energy_j / (jolt.capacitance_uf * 1e-6))
    return v0 * math.exp(-t_ms / (jolt.resistance_ohm * jolt.capacitance_uf * 1e-3))


def current_a(jolt: Jolt, t_ms: float) -> float:
    """``±V/R``: the current through the chest, turned round half-way through the pulse, naught after it."""
    if t_ms >= PULSE_MS:
        return 0.0
    flow = voltage_v(jolt, t_ms) / jolt.resistance_ohm
    return flow if t_ms < PULSE_MS / 2 else -flow


@dataclass(frozen=True)
class DefibFigures:
    #: V₀ and I₀ at the start, τ, and the voltage left when the pulse is cut off.
    voltage_v: float
    peak_a: float
    tau_ms: float
    left_v: float
    #: What of the energy the chest gets in the pulse, in joules and as a share.
    delivered_j: float
    delivered: float
    #: The least lift that fires a wholly recovered cell, and the highest v at which a cell, lifted from u = 0, rises on
    #: right after this jolt.
    rest_threshold: float
    reach: float


def figures(jolt: Jolt) -> DefibFigures:
    """The page's numbers for ``jolt``."""
    v0, left = voltage_v(jolt, 0.0), voltage_v(jolt, PULSE_MS)
    share = 1 - (left / v0) ** 2
    return DefibFigures(
        voltage_v=v0,
        peak_a=current_a(jolt, 0.0),
        tau_ms=jolt.resistance_ohm * jolt.capacitance_uf * 1e-3,
        left_v=left,
        delivered_j=share * jolt.energy_j,
        delivered=share,
        rest_threshold=B / A,
        reach=min(1.0, max(0.0, A * jolt.strength - B)),
    )
