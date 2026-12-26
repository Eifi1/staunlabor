"""The shock from the door handle (the page ``doorhandle``): steps over a carpet that leave a charge on the body, the spark in
front of the handle, and why ten thousand volts are over before they do harm.

**The walk** (:func:`voltage_kv`). Where the sole parts from the carpet, charge stays on the walker (English Wikipedia,
"Triboelectric effect": "the sole of a shoe on a carpet"). A step every :data:`STEP_S` brings ``q``; taken as a steady current
``i = q/T``. The body is a capacitor ``C`` against its surroundings, the soles and the floor a resistance ``R`` to the ground:
``U = i·R·(1 − e^(−t/RC))`` (derived; the charging of a capacitor beside a resistance). ``q``, ``R`` and the time a step takes are
this page's choice, set so that a dry room gives the voltages the sources have: 1 to 10 kV commonly, 20 to 25 kV in the best
conditions, a corona's limit at 35 to 40 kV (English Wikipedia, "Static electricity").

**The shock** (:func:`figures`, :func:`current_a`). The human-body model of the testers of electronics: 100 pF emptied through
1500 Ω (English Wikipedia, "Human-body model"), so ``I = U/R_K·e^(−t/τ)``, ``τ = R_K·C``, ``Q = C·U``, ``E = ½·C·U²``. Measured on
eleven people, the resistance varied greatly and was on average well above 1500 Ω, and one shock was often several
(Viheriäkoski and others, Electrostatics 2025, abstract); so the real current is mostly smaller and slower than here.

**The spark's length** (:func:`gap_mm`). Between Paschen's own measurements of 1889 for air (:func:`paschen.paschen_1889`), at one
atmosphere: balls of 1 cm radius, not a finger and a handle. A quick hand comes nearer before the spark starts, since it starts
with a delay (Pommerenke 1995, abstract). Below the table's 0.67 kV no length is given.

**What is felt** (:data:`FELT_UC`). For stimuli far shorter than a nerve's 0.3 to 1 ms only the charge counts: Reilly and Larkin (1984)
found the least charge felt between 0.09 and 0.26 µC, depending on how it was given; on the finger 3.5 times the threshold was called
painful on average (eight subjects, 800 pF). They name no charge for it: 3.5 times the upper 0.26 µC is this page's reckoning.
:func:`level` sorts a charge by these.

**What it leaves out.** How much charge a real pair of materials parts and with which sign; a lifted foot's smaller capacitance; charge
lost to the air; the first nanosecond, when the hand empties before the body; the arc's own resistance; the skin.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

from staunlabor.domain.experiments import paschen

#: The sliders' ends: steps, the charge of a step, the soles' and the floor's resistance, the body's capacitance.
STEPS = (1, 20)
STEP_UC = (0.01, 0.1)
LEAK_GOHM = (0.1, 1000.0)
BODY_PF = (100.0, 300.0)
#: T: how long a step takes. Ours.
STEP_S = 0.5
#: R_K: the human-body model's resistance.
SHOCK_OHM = 1500.0
#: The least charge felt: from the most to the least sensitive of the ways it was given.
FELT_UC = (0.09, 0.26)
#: So many times the threshold was called painful on the finger.
PAINFUL = 3.5


@dataclass(frozen=True)
class Walk:
    steps: int = 15
    #: q: what one step leaves on the body.
    step_uc: float = 0.08
    #: R: from the body through soles and floor to the ground.
    leak_gohm: float = 200.0
    #: C: the body against its surroundings.
    body_pf: float = 100.0

    def __post_init__(self) -> None:
        if not (STEPS[0] <= self.steps <= STEPS[1] and self.steps == int(self.steps)):
            raise ValueError("the walk has 1 to 20 whole steps")
        if not STEP_UC[0] <= self.step_uc <= STEP_UC[1]:
            raise ValueError("a step leaves 0.01 to 0.1 µC")
        if not LEAK_GOHM[0] <= self.leak_gohm <= LEAK_GOHM[1]:
            raise ValueError("soles and floor have 0.1 to 1000 GΩ")
        if not BODY_PF[0] <= self.body_pf <= BODY_PF[1]:
            raise ValueError("the body has 100 to 300 pF")


def _time(t: float) -> None:
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a time after the start is naught or more")


def leak_s(w: Walk) -> float:
    """``R·C``: how long until a standing walker has 1/e of his voltage left."""
    return w.leak_gohm * w.body_pf / 1000


def settled_kv(w: Walk) -> float:
    """``i·R``: where the voltage would end, did the walk never end."""
    return w.step_uc / STEP_S * w.leak_gohm


def voltage_kv(w: Walk, t_s: float) -> float:
    """``i·R·(1 − e^(−t/RC))``: the body's voltage ``t_s`` after the first step."""
    _time(t_s)
    return -settled_kv(w) * math.expm1(-t_s / leak_s(w))


def energy_mj(body_pf: float, kv: float) -> float:
    """``½·C·U²``."""
    return body_pf * kv**2 / 2000


def gap_mm(kv: float) -> float:
    """How far a spark of ``kv`` jumps, between Paschen's measured points; naught below the first."""
    points = [(1000 * pd / paschen.ATM_PA, v / 1000) for pd, v in paschen.paschen_1889()]
    if not 0 <= kv <= points[-1][1]:
        raise ValueError("Paschen's table ends at 19.8 kV")
    for (d0, v0), (d1, v1) in pairwise(points):
        if v0 <= kv <= v1:
            return d0 + (d1 - d0) * (kv - v0) / (v1 - v0)
    return 0.0


def level(charge_uc: float) -> str:
    """What Reilly's thresholds say of a charge: ``under`` all of them, ``maybe``, ``felt`` over all, ``painful`` over all."""
    if charge_uc < FELT_UC[0]:
        return "under"
    if charge_uc < FELT_UC[1]:
        return "maybe"
    return "felt" if charge_uc < PAINFUL * FELT_UC[1] else "painful"


@dataclass(frozen=True)
class ShockFigures:
    #: U at the door.
    voltage_kv: float
    settled_kv: float
    leak_s: float
    #: Q, E, the current at first, τ.
    charge_uc: float
    energy_mj: float
    peak_a: float
    tau_ns: float
    #: The spark's length; naught where the table has none.
    gap_mm: float
    level: str


def shock(body_pf: float, kv: float) -> tuple[float, float, float]:
    """Q in µC, the first current in A and τ in ns, for a body of ``body_pf`` at ``kv``."""
    return body_pf * kv / 1000, 1000 * kv / SHOCK_OHM, SHOCK_OHM * body_pf / 1000


def current_a(w: Walk, t_ns: float) -> float:
    """``U/R_K·e^(−t/τ)``: the current through the finger ``t_ns`` after the spark."""
    _time(t_ns)
    _, peak, tau = shock(w.body_pf, voltage_kv(w, w.steps * STEP_S))
    return peak * math.exp(-t_ns / tau)


def figures(w: Walk) -> ShockFigures:
    """The page's numbers for ``w``."""
    kv = voltage_kv(w, w.steps * STEP_S)
    charge, peak, tau = shock(w.body_pf, kv)
    return ShockFigures(
        voltage_kv=kv,
        settled_kv=settled_kv(w),
        leak_s=leak_s(w),
        charge_uc=charge,
        energy_mj=energy_mj(w.body_pf, kv),
        peak_a=peak,
        tau_ns=tau,
        gap_mm=gap_mm(kv),
        level=level(charge),
    )
