"""The defibrillator, checked: the voltage behind 400 J in 8 µF, against OpenStax's worked example; that voltage after one
time constant, against its next; the current of 150 J from 100 µF through 80 Ω, against Philips' measured 21.0 A; the
share of the energy a pulse cut off after 12 ms hands over (derived); how fast a small disturbance dies in the sheet at
rest, against Sugimura and Kori's stability analysis of Bär's model; and how little recovered a cell may be for its
excitation to go on rising right after a jolt of 80 % (derived from the model's middle branch).

The task's references were three Wikipedia articles; "Defibrillation" gives the 12 ms and the pulse's shape, none a
number for a circuit. That a jolt silences the sheet is no published value of this model: no source read tries it, so the
engine's tests hold it and no case here does.

There is no route: the page asks the port (``simulate/defib.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import defibrillator as engine

_ARXIV = "https://arxiv.org/abs/1512.08333"
_SUGIMURA = "K. Sugimura, H. Kori, “Exponential system-size dependence of the lifetime of transient spiral chaos in "
_SUGIMURA += "excitable and oscillatory media”, arXiv:1512.08333 (2015), "

_ENERGY = Source(
    cite="OpenStax, College Physics 2e, § 19.7, Example 19.11 (Capacitance in a Heart Defibrillator)",
    url="https://openstax.org/books/college-physics-2e/pages/19-7-energy-stored-in-capacitors",
    quote="A heart defibrillator delivers 4.00 × 10² J of energy by discharging a capacitor initially at 1.00 × 10⁴ V. "
    "What is its capacitance? … C = 2E_cap/V² = 2(4.00 × 10² J)/(1.00 × 10⁴ V)² = 8.00 × 10⁻⁶ F = 8.00 µF.",
)
_DECAY = Source(
    cite="OpenStax, College Physics 2e, § 21.6, Example 21.7 (RC Circuit in a Heart Defibrillator)",
    url="https://openstax.org/books/college-physics-2e/pages/21-6-dc-circuits-containing-resistors-and-capacitors",
    quote="What is the time constant if an 8.00-μF capacitor is used and the path resistance through her body is "
    "1.00 × 10³ Ω? … τ = RC = (1.00 × 10³ Ω)(8.00 μF) = 8.00 ms. … In the first 8.00 ms, the voltage (10.0 kV) declines "
    "to 0.368 of its initial value. That is: V = 0.368V₀ = 3.680 × 10³ V at t = 8.00 ms.",
)
_CURRENT = Source(
    cite="Philips, “SMART Biphasic” application note, figure 2 and note 7",
    url="https://www.documents.philips.com/doclib/enc/fetch/577774/577795/SMART_Biphasic_Application_Note_(ENG)_2.pdf",
    quote="Delivered current by recommended first shock energy setting: 150J … 21.0A … Philips (100 µF capacitor) … "
    "Assumes an average patient impedance of 80 ohms. … Current levels were derived using the voltage levels from the "
    "stored capacitance equation above and applying Ohm’s Law V = IR",
)
_PULSE = Source(
    cite="Wikipedia, “Defibrillation”, § History",
    url="https://en.wikipedia.org/wiki/Defibrillation",
    quote="In this waveform an exponentially decaying DC voltage is reversed in polarity about halfway through the shock "
    "time, then continues to decay for some time after which the voltage is cut off, or truncated. … Biphasic "
    "defibrillation alternates the direction of the pulses, completing one cycle in approximately 12 milliseconds.",
)
_MODEL = Source(
    cite=_SUGIMURA + "equations (1a) to (1c)",
    url=_ARXIV,
    quote="∂u/∂t = −(1/ε)u(u − 1)(u − (v + b)/a) + D∇²u, ∂v/∂t = f(u) − v … The variables u(x, y, t) and v(x, y, t) are "
    "interpreted in the context of cell physiology as the membrane potential and the recovery variable, respectively",
)
_REST = Source(
    cite=_SUGIMURA + "section II",
    url=_ARXIV,
    quote="the uniform steady state u(x, y) = v(x, y) = 0 is linearly stable for any set of parameter values. By "
    "inserting the ansatz u, v ∼ e^(λt−iq·r) with r = (x, y) and a wave vector q of perturbation, we obtain λ = −1, "
    "−b/(aε) − D|q|², which is always negative.",
)
_BRANCH = Source(
    cite="D. Barkley, “Barkley model”, Scholarpedia 3(11):1877 (2008), section Nullclines",
    url="https://doi.org/10.4249/scholarpedia.1877",
    quote="The u-nullclines are given by f(u,v)=0 so that the three branches are u = 0, (v + b)/a, 1. The middle branch "
    "(dashed in Figure 3) sets the excitation threshold.",
)

#: The sources' numbers, written out again by hand.
_A, _B, _EPSILON = 0.84, 0.07, 0.08
_CLASSROOM = engine.Jolt(energy_j=400.0, capacitance_uf=8.0, resistance_ohm=1000.0)
_PAGE = engine.Jolt()
#: How long the jolted sheet is left alone before it is read, in steps: 20 time units, by when it has long been silent.
_LEFT_ALONE = 800


def _dying_rate() -> float:
    """How fast what is left of the page's whirl falls in one step, per time unit, once the page's jolt has silenced it
    and no pacemaker beats. Summed over the sheet: what one cell hands its neighbour stays in the sum (``q = 0``)."""
    sheet = engine.fibrillating()
    engine.shock(sheet, _PAGE.strength)
    engine.advance(sheet, _LEFT_ALONE, False)
    before = sum(sheet.u)
    engine.advance(sheet, 1, False)
    return (1 - sum(sheet.u) / before) / engine.STEP


def _reach_of_the_jolt() -> float:
    """The highest ``v`` at which a cell lifted from ``u = 0`` by the page's jolt still rises in the next step."""
    cells = engine.WIDTH * engine.HEIGHT
    low, high = 0.0, 1.0
    for _ in range(40):
        middle = (low + high) / 2
        sheet = engine.Sheet(u=[0.0] * cells, v=[middle] * cells, steps=0, next_beat=engine.PACE_STEPS)
        engine.shock(sheet, _PAGE.strength)
        engine.advance(sheet, 1, False)
        low, high = (middle, high) if sheet.u[0] > _PAGE.strength else (low, middle)
    return low


def _setting(jolt: engine.Jolt) -> dict[str, float | str]:
    return {
        "energy_j": jolt.energy_j,
        "capacitance_uf": jolt.capacitance_uf,
        "resistance_ohm": jolt.resistance_ohm,
        "strength": jolt.strength,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="stored",
        unit="V",
        # The example read backwards: 400 J in 8.00 µF stand at 1.00 · 10⁴ V.
        expected=lambda: 1.0e4,
        measured=lambda: engine.figures(_CLASSROOM).voltage_v,
        # √(2 · 400/8e-6) is 10⁴ exactly; rounding only.
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(_CLASSROOM),
    ),
    Case(
        key="falls",
        unit="V",
        expected=lambda: 3680.0,
        measured=lambda: engine.voltage_v(_CLASSROOM, 8.0),
        # The source rounds 1/e to 0.368: 3678.8 V, 0.03 % less.
        tolerance=1e-3,
        sources=(_DECAY,),
        setting=_setting(_CLASSROOM),
    ),
    Case(
        key="current",
        unit="A",
        expected=lambda: 21.0,
        measured=lambda: engine.figures(_PAGE).peak_a,
        # 21.65 A: the device's voltage was measured at the chest's 80 Ω, 1683 V of the 1732 in the capacitor.
        tolerance=0.05,
        sources=(_CURRENT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="delivered",
        unit="",
        # The energy goes as V², so 1 − e^(−2 · 12/8) = 1 − e⁻³ = 0.9502 of it has gone after 12 ms.
        expected=lambda: 1 - math.exp(-3),
        measured=lambda: engine.figures(_PAGE).delivered,
        tolerance=1e-9,
        sources=(_ENERGY, _DECAY, _PULSE),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="rest",
        unit="",
        # b/(aε) = 0.07/(0.84 · 0.08) = 1.0417 a time unit, for a disturbance the same everywhere (q = 0).
        expected=lambda: _B / (_A * _EPSILON),
        measured=_dying_rate,
        # What the cells still lack of their recovery (v, some 10⁻⁸) is left.
        tolerance=1e-4,
        sources=(_REST, _MODEL),
        setting=_setting(_PAGE),
    ),
    Case(
        key="reach",
        unit="",
        # (v + b)/a = 0.8 solved for v: 0.84 · 0.8 − 0.07 = 0.602.
        expected=lambda: _A * 0.8 - _B,
        measured=_reach_of_the_jolt,
        tolerance=1e-9,
        sources=(_BRANCH, _MODEL),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
