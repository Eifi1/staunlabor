"""Atoms take whole portions only (the page ``franckhertz``): the experiment of James Franck and Gustav Hertz, 1914.

Electrons leave a hot wire and are drawn by a voltage ``U`` through a thin vapour to a wire mesh; behind it a plate
stands at a few tenths of a volt to a few volts less, the voltage held against them. Franck and Hertz measured the
current at the plate while they turned ``U`` up. In mercury vapour it rose, dropped and rose again, its maxima 4.8 to
5.0 volts apart (Verhandlungen der Deutschen Physikalischen Gesellschaft 16 (1914) 457–467, read from the scan).

**The model** is what they expected before they measured (their p. 461), with a mean way to a hit added. An electron
starts at rest and gains energy evenly along the gap, ``E = U·x/L``. Below the atom's step ``E₁`` it bounces off the
atoms and loses nothing (a bounce costs ``2m/M`` on average, 5 millionths for mercury). From ``E₁`` on it hits an atom
after a way drawn from ``e^(−s/λ)`` and leaves exactly ``E₁`` in it, never more and never less; then it gains anew.

**Exactly** (:func:`waiting`): the places ``k·E₁·L/U`` where the ``k``-th portion becomes payable are evenly spaced, the
hits come at the rate ``1/λ`` as long as a portion is owed, so the number of portions still owed is a queue: one more at
every such place, a Poisson number less on the way to the next. The electrons' energy at the mesh is ``U`` less the
portions paid. **At the mesh** they fly every which way after so many bounces; with a cosine law the part with enough
energy *along* the way to the plate is ``1 − V/E`` (:func:`share`). **By drawing** (:func:`flights`): the same electrons
one by one, from the site's generator, mulberry32; the page counts 200 at every voltage.

**The steps.** 4.9 eV for mercury and 18.7 eV for neon (Wikipedia, "Franck–Hertz experiment"); the light that takes the
energy away again has the wave ``hc/E`` (:func:`wave_nm`): 253 nm for mercury, ultraviolet, where 253.6 are measured. A
neon atom falls from 18.7 to 16.6 eV first and shines orange. The tube is that of G. Rapior, K. Sengstock and V. Baev
(American Journal of Physics 74 (2006) 423–428): 7 mm from wire to mesh, mean ways of 0.022 to 0.097 mm at 190 to 145 °C.
For neon they found 0.17 to 0.18 mm in another tube, of 6 mm; the page keeps mercury's tube and starts at 0.05 mm for both.

**What it leaves out.** Mercury has three steps close together, 4.67, 4.89 and 5.46 eV; Rapior and others found the
distances from dip to dip growing from 4.78 to 5.03 V in one curve and explain it by electrons that hit late and then
leave more than the lowest step; in this model every distance is the same as long as the way is short. Also left out:
the electrons' speed when they leave the wire, the voltage between unlike metals, which shifts the whole curve, the
energy lost in bounces, atoms torn apart, the space charge, and that more voltage draws more electrons out of the wire:
the page shows the share that arrives, not the current, whose peaks grow.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace
from itertools import pairwise

#: From the hot wire to the mesh, mm.
GAP_MM = 7.0
#: The energy one atom takes in one portion, eV; naught for an empty tube.
STEPS_EV = {"mercury": 4.9, "neon": 18.7, "empty": 0.0}
#: What the atom gives as light, eV: mercury all of it, neon first the way from 18.7 to 16.6.
LIGHT_EV = {"mercury": 4.9, "neon": 2.1, "empty": 0.0}
#: Exact since 2019: Planck's constant, the speed of light, the elementary charge; and the electron's mass (CODATA 2022).
PLANCK_JS = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31

#: The sliders' ends: the voltage, the voltage held against the electrons, the mean way to a hit, mm.
MOST_V = 40.0
LEAST_HOLD_V = 0.5
MOST_HOLD_V = 3.0
SHORTEST_MM = 0.02
LONGEST_MM = 1.0
#: The electrons counted at every voltage, and the page's first seed.
COUNTED = 200
SEED = 1914
#: The slices of the gap the glow is worked out for, a tenth of a millimetre each, and the voltages looked through for
#: peaks: one every tenth of a volt.
SLICES = 70
TENTHS = 10
#: How far the share must fall after a peak for it to count as a drop.
DROP = 0.02

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Tube:
    """What the reader sets: the gas, the voltage, the one held against the electrons, the mean way to a hit."""

    gas: str = "mercury"
    volts: float = 0.0
    hold_v: float = 1.5
    way_mm: float = 0.05

    def __post_init__(self) -> None:
        if self.gas not in STEPS_EV:
            raise ValueError(f"the gas is one of {', '.join(STEPS_EV)}")
        if not (math.isfinite(self.volts) and 0 <= self.volts <= MOST_V):
            raise ValueError(f"the voltage is 0 to {MOST_V:g} V")
        if not (math.isfinite(self.hold_v) and LEAST_HOLD_V <= self.hold_v <= MOST_HOLD_V):
            raise ValueError(f"the voltage held against the electrons is {LEAST_HOLD_V:g} to {MOST_HOLD_V:g} V")
        if not (math.isfinite(self.way_mm) and SHORTEST_MM <= self.way_mm <= LONGEST_MM):
            raise ValueError(f"the mean way to a hit is {SHORTEST_MM:g} to {LONGEST_MM:g} mm")


@dataclass(frozen=True)
class Flight:
    """One electron: where it left a portion, mm; its energy at the mesh, eV; whether it reached the plate."""

    hits_mm: list[float]
    left_ev: float
    arrives: bool


def payable(tube: Tube, energy_ev: float) -> int:
    """How many whole portions ``energy_ev`` would pay: the places passed where one became due."""
    step = STEPS_EV[tube.gas]
    return math.floor(energy_ev / step + 1e-9) if step else 0


def waiting(tube: Tube, energy_ev: float) -> list[float]:
    """How likely 0, 1, 2 … portions are still owed where an electron has gained ``energy_ev`` in all."""
    owed = [1.0]
    step, due = STEPS_EV[tube.gas], payable(tube, energy_ev)
    for k in range(1, due + 1):
        until = step if k < due else max(0.0, energy_ev - due * step)
        mean = until / tube.volts * GAP_MM / tube.way_mm
        # e^(-mean) times mean^n/n!: the hits on the way to the next place.
        hits = [math.exp(-mean)]
        for n in range(1, len(owed) + 1):
            hits.append(hits[-1] * mean / n)
        before = [0.0, *owed]
        after = [sum(before[i] * hits[i - j] for i in range(j, len(before))) for j in range(1, len(before))]
        owed = [max(0.0, 1 - sum(after)), *after]
    return owed


def paid(tube: Tube, energy_ev: float) -> float:
    """The portions an electron has left in atoms on average where it has gained ``energy_ev``: those due less those owed."""
    return payable(tube, energy_ev) - sum(n * p for n, p in enumerate(waiting(tube, energy_ev)))


def _through(tube: Tube, energy_ev: float) -> float:
    """The part of electrons of ``energy_ev`` that reach the plate: straight on in the empty tube, else all ways."""
    if energy_ev <= tube.hold_v:
        return 0.0
    return 1 - tube.hold_v / energy_ev if STEPS_EV[tube.gas] else 1.0


def share(tube: Tube) -> float:
    """The part of all electrons that reach the plate."""
    left = left_ev(tube)
    return sum(p * _through(tube, left + n * STEPS_EV[tube.gas]) for n, p in enumerate(waiting(tube, tube.volts)))


def left_ev(tube: Tube) -> float:
    """What an electron still has at the mesh once it has paid every portion due, eV."""
    return max(0.0, tube.volts - payable(tube, tube.volts) * STEPS_EV[tube.gas])


def drops(tube: Tube) -> list[float]:
    """The voltages from which the share falls by :data:`DROP` or more, looked through in tenths of a volt."""
    curve = [share(replace(tube, volts=tenth / TENTHS)) for tenth in range(round(MOST_V * TENTHS) + 1)]
    found, top = [], 0
    falling = False
    for i, now in enumerate(curve):
        if falling:
            # Down the slope until it rises again; the lowest place is where the next peak is looked for.
            if now > curve[top]:
                falling = False
            top = i
        elif now > curve[top]:
            top = i
        elif now <= curve[top] - DROP:
            found.append(top / TENTHS)
            falling, top = True, i
    return found


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed & _MASK

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def flights(tube: Tube, seed: int, count: int) -> list[Flight]:
    """``count`` electrons, each with draws of its own, so that one keeps its luck as the voltage is turned."""
    step = STEPS_EV[tube.gas]
    out = []
    for i in range(count):
        draw = _mulberry(seed + 1009 * i)
        slant = draw()
        hits: list[float] = []
        at = 0.0
        for k in range(1, payable(tube, tube.volts) + 1):
            at = max(at, k * step / tube.volts * GAP_MM) - tube.way_mm * math.log(1 - draw())
            if at >= GAP_MM:
                break
            hits.append(at)
        left = max(0.0, tube.volts - len(hits) * step)
        # The energy along the way to the plate: a cosine law's even share of all of it; all of it with nothing to hit.
        out.append(Flight(hits, left, (left * slant if step else left) > tube.hold_v))
    return out


def wave_nm(energy_ev: float) -> float:
    """``λ = hc/E``: the wave of light that carries ``energy_ev`` away, nm."""
    return PLANCK_JS * LIGHT_M_S / (energy_ev * CHARGE_C) * 1e9


@dataclass(frozen=True)
class TubeFigures:
    #: The part that reaches the plate, worked out exactly, and how many of the 200 drawn did.
    share: float
    arrived: int
    #: The whole portions an electron can pay on its way, and what is left of its energy then, eV.
    portions: int
    left_ev: float
    #: Where the first portion becomes due, mm from the wire; None where the voltage does not reach.
    first_mm: float | None
    #: How fast an electron of one portion's energy is, m/s, and the wave of the atom's light, nm; None in an empty tube.
    speed_m_s: float | None
    wave_nm: float | None
    #: The hits an electron makes on average in each slice of the gap, from the wire to the mesh: how bright it glows.
    glow: list[float]


def figures(tube: Tube, seed: int) -> TubeFigures:
    """The page's numbers at one voltage; the 200 electrons drawn anew for every tenth of a volt."""
    step = STEPS_EV[tube.gas]
    drawn = flights(tube, seed + 7919 * round(tube.volts * TENTHS), COUNTED)
    until = [paid(tube, tube.volts * i / SLICES) for i in range(SLICES + 1)]
    return TubeFigures(
        share=share(tube),
        arrived=sum(flight.arrives for flight in drawn),
        portions=payable(tube, tube.volts),
        left_ev=left_ev(tube),
        first_mm=step / tube.volts * GAP_MM if payable(tube, tube.volts) else None,
        speed_m_s=math.sqrt(2 * step * CHARGE_C / ELECTRON_KG) if step else None,
        wave_nm=wave_nm(LIGHT_EV[tube.gas]) if step else None,
        glow=[max(0.0, after - before) for before, after in pairwise(until)],
    )
