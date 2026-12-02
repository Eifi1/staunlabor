"""Kelvin's thunderstorm, checked: the voltage between the cans growing as
the circuit's growing eigenvalue says, the cans' common part fading as its
other one says, the first spark at air's breakdown field over the gap, the
time between sparks from the two together, and the cans' energy against the
work the falling drops do against their field.

What is measured is what the page runs: the engine's exact step, taken frame
by frame at the page's 1/60 s from the start's stray volt, its sparks and the
drops' charges as the page has them. The expected values are worked out here
from the sources' formulas, not from the engine's figures; the breakdown field
is the source's 3 MV/m, written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kelvin as engine

_THESIS = "https://www.utwente.nl/ewi/sacs/teaching/Thesis/knapen.pdf"

_CIRCUIT = Source(
    cite="T. Knapen, Analyzing and optimally controlling the Kelvin water dropper, MSc thesis, University of Twente "
    "(2015), §2.2 Induction model, Eqs. (2.1)–(2.3)",
    url=_THESIS,
    quote="The amount of current that is hereby induced is proportional to the voltage of the opposite induction "
    "rings, i.e. the voltages over the two resistors Rg. … At last the proportionality constant for the current "
    "induction is given by the charge per droplet (Cind) and frequency by which the droplets fall (n). … "
    "−mnCind U2 = 1/(RL + Rg) U1 + CL dU1/dt, −mnCind U1 = 1/(RL + Rg) U2 + CL dU2/dt … From equation (2.2) we see "
    "that voltage build-up in the Kelvin water dropper can be described by an linear differential equation, for "
    "which solutions are given by x = e^(At) x0. … a = 1/(CL (RL + Rg)), b = mnCind/CL. (2.3)",
)
_GROWS = Source(
    cite="T. Knapen, Analyzing and optimally controlling the Kelvin water dropper, MSc thesis, University of Twente "
    "(2015), §2.2 Induction model and §2.2.2 System behaviour",
    url=_THESIS,
    quote="The constant m in the current source equation represents the fractional voltage division in the system, "
    "and is given by m = Rg/(RL + Rg). … the eigenvalues of system matrix A, which are given by λ1,2 = −a ± b, "
    "directly describe the behaviour of the system. … If on the other hand we have that λ1 > 0 the system will be "
    "unstable, and the target voltages will grow exponentially. … In the traditional Kelvin setup, i.e. without a "
    "voltage divider and with well insulated targets, we have that RL = 0 and Rg ≈ ∞, which by (2.5) will indeed "
    "result in an unstable, over-charging system.",
)
_KELVIN = Source(
    cite="T. Knapen, Analyzing and optimally controlling the Kelvin water dropper, MSc thesis, University of Twente "
    "(2015), §1.1.3, quoting W. Thomson, Proc. R. Soc. London 16 (1867)",
    url=_THESIS,
    quote="Using this analogy, Kelvin already proved that if losses are not significant: “ultimately the charges "
    "augment in proportion to e^(ρt) if ρ be the positive root.”",
)
_MODES = Source(
    cite="T. Knapen, Analyzing and optimally controlling the Kelvin water dropper, MSc thesis, University of Twente "
    "(2015), §2.2.1, Eq. (2.4), and §2.2.2",
    url=_THESIS,
    quote="U1(t) = c1 e^((−a−b)t) + c2 e^((−a+b)t), U2(t) = c1 e^((−a−b)t) − c2 e^((−a+b)t). (2.4) where "
    "c1 := ½(x0,1 + x0,2) and c2 := ½(x0,1 − x0,2). … so that we have that U1(t) ≈ −U2(t) as t → ∞.",
)
_BREAKDOWN = Source(
    cite="Wikipedia, “Electrical breakdown”, §Mechanisms, Gases",
    url="https://en.wikipedia.org/wiki/Electrical_breakdown#Gases",
    quote="Although air is normally an excellent insulator, when stressed by a sufficiently high voltage (an "
    "electric field of about 3 MV/m or 3 kV/mm), air can begin to break down, becoming partially conductive. … If "
    "the voltage is sufficiently high, complete electrical breakdown of the air will culminate in an electrical "
    "spark or an electric arc that bridges the entire gap.",
)
_FEEDBACK = Source(
    cite="S. Garg, R. Shastri, B. R. Sivasankaran, L. Rani, B. K. Kaila, N. Singh, The Kelvin Water Dropper: "
    "Converting a physics toy into an educational device, arXiv:1707.06861 (2017), §III Working principle",
    url="https://arxiv.org/abs/1707.06861",
    quote="This completes a positive feedback loop, creating a self-amplifying process until voltage reaches "
    "breakdown voltage of air (Breakdown voltage of air is 3 kV/mm).",
)
_FALLING = Source(
    cite="Wikipedia, “Kelvin water dropper”, §Principles of operation",
    url="https://en.wikipedia.org/wiki/Kelvin_water_dropper#Principles_of_operation",
    quote="The opposite charges which build up on the buckets represent electrical potential energy, as shown by "
    "the energy released as light and heat when a spark passes between them. This energy comes from the "
    "gravitational potential energy released when the water falls. The charged falling water drops do work against "
    "the opposing electric field of the like-charged containers, which exerts an upward force against them, "
    "converting gravitational potential energy into electrical potential energy, plus motional kinetic energy.",
)
_CAPACITOR = Source(
    cite="OpenStax, University Physics Volume 2, §8.3 Energy Stored in a Capacitor, Eq. 8.10",
    url="https://openstax.org/books/university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor",
    quote="U_C = ½V²C = ½Q²/C = ½QV. (8.10) … To move an infinitesimal charge dq from the negative plate to the "
    "positive plate (from a lower to a higher potential), the amount of work dW that must be done on dq is "
    "dW = V dq = (q/C) dq. This work becomes the energy stored in the electrical field of the capacitor.",
)

#: Air's breakdown field as the sources give it, V/m.
_AIR_V_M = 3e6

#: The page's exhibit: 50 drops a second from each jet, a gap of 5 mm.
_EXHIBIT = engine.Dropper()
#: A wider gap: the first spark at 24 kV.
_WIDE = engine.Dropper(gap_m=0.008)
#: Faster drops and a narrow gap: many sparks in a quarter of a minute.
_QUICK = engine.Dropper(drops_per_s=80.0, gap_m=0.002)

#: When the growth and the fading are read, s: well before the first spark.
_GROWN_S = 5.0
_FADED_S = 3.0
#: How long the cans charge for the energy account, s: the first spark is at 9.6 s.
_ACCOUNT_S = 9.0
#: The spark-to-spark times averaged.
_INTERVALS = 3


def _b(dropper: engine.Dropper) -> float:
    """Knapen's ``b = m·n·Cind/CL`` with ``m = 1`` (``RL = 0``): the drops a
    second times a drop's charge per volt over a can's capacitance; his ``a``
    is nought with ``Rg`` infinite."""
    return 1.0 * dropper.drops_per_s * dropper.coupling_f / dropper.can_f


def _start() -> tuple[float, float]:
    """``x0``: the cans as the page starts them, the stray volt on the left."""
    return engine.START_V, 0.0


def _ran(dropper: engine.Dropper, t_s: float) -> engine.DropperRun:
    return engine.run(dropper, t_s)


def _between_hand_v(dropper: engine.Dropper, t_s: float) -> float:
    """``U1 − U2 = 2·c2·e^(bt)``: the growing part, twice over."""
    x1, x2 = _start()
    return (x1 - x2) * math.exp(_b(dropper) * t_s)


def _between_run_v(dropper: engine.Dropper, t_s: float) -> float:
    ran = _ran(dropper, t_s)
    return ran.left_v[-1] - ran.right_v[-1]


def _common_hand_mv(dropper: engine.Dropper, t_s: float) -> float:
    """``U1 + U2 = 2·c1·e^(−bt)``: the part that fades."""
    x1, x2 = _start()
    return (x1 + x2) * math.exp(-_b(dropper) * t_s) * 1000


def _common_run_mv(dropper: engine.Dropper, t_s: float) -> float:
    ran = _ran(dropper, t_s)
    return (ran.left_v[-1] + ran.right_v[-1]) * 1000


def _breakdown_hand_kv(dropper: engine.Dropper) -> float:
    return _AIR_V_M * dropper.gap_m / 1000


def _first_spark_kv(dropper: engine.Dropper) -> float:
    """The voltage the page's first spark jumps at, from a run long enough to
    reach it."""
    ran = _ran(dropper, 15.0)
    return abs(ran.peaks_v[0]) / 1000


def _interval_hand_s(dropper: engine.Dropper) -> float:
    """From the remainder to the breakdown voltage at ``e^(bt)``:
    ``ln(V_b/V_r)/b``."""
    return math.log(_AIR_V_M * dropper.gap_m / engine.REMAINDER_V) / _b(dropper)


def _interval_run_s(dropper: engine.Dropper) -> float:
    """The page's sparks over a quarter of a minute: the mean of the first
    three times from one to the next."""
    sparks = _ran(dropper, 15.0).sparks_s
    return (sparks[_INTERVALS] - sparks[0]) / _INTERVALS


def _gained_hand_uj(dropper: engine.Dropper, t_s: float) -> float:
    """What the two cans hold more after ``t_s``, ``½CV²`` each, with the
    voltages of (2.4) from the start."""
    x1, x2 = _start()
    c1, c2 = (x1 + x2) / 2, (x1 - x2) / 2
    b = _b(dropper)
    left = c1 * math.exp(-b * t_s) + c2 * math.exp(b * t_s)
    right = c1 * math.exp(-b * t_s) - c2 * math.exp(b * t_s)
    held = dropper.can_f / 2 * (left * left + right * right)
    return (held - dropper.can_f / 2 * (x1 * x1 + x2 * x2)) * 1e6


def _work_run_uj(dropper: engine.Dropper, t_s: float, strips: int = 18000) -> float:
    """The work the page's drops do against the cans' field: each drop's
    charge into its can's voltage, ``n·(q_L·V_L + q_R·V_R)`` a second, summed
    over the time by Simpson's rule on the engine's own steps from the start."""
    h = t_s / strips

    def power(k: int) -> float:
        cans = engine.advance(dropper, engine.start(), k * h).cans
        q_left, q_right = engine.drop_charges_c(dropper, cans)
        return dropper.drops_per_s * (q_left * cans.left_v + q_right * cans.right_v)

    total = sum((1 if k in (0, strips) else 4 if k % 2 else 2) * power(k) for k in range(strips + 1))
    return total * h / 3 * 1e6


def _setting(dropper: engine.Dropper) -> dict[str, float | str]:
    """What the page's sliders set; "Set it up" starts the cans anew."""
    return {"drops_per_s": dropper.drops_per_s, "gap_m": dropper.gap_m}


CASES: tuple[Case, ...] = (
    Case(
        key="growth",
        unit="V",
        expected=lambda: _between_hand_v(_EXHIBIT, _GROWN_S),
        measured=lambda: _between_run_v(_EXHIBIT, _GROWN_S),
        # 300 exact steps, each one rounding of an exponential.
        tolerance=1e-12,
        sources=(_CIRCUIT, _GROWS, _KELVIN),
        derived=True,
        setting=_setting(_EXHIBIT),
    ),
    Case(
        key="fades",
        unit="mV",
        expected=lambda: _common_hand_mv(_EXHIBIT, _FADED_S),
        measured=lambda: _common_run_mv(_EXHIBIT, _FADED_S),
        # The sum of two voltages of some 10 V either way, 50 mV apart.
        tolerance=1e-9,
        sources=(_MODES, _CIRCUIT),
        derived=True,
        setting=_setting(_EXHIBIT),
    ),
    Case(
        key="breakdown",
        unit="kV",
        expected=lambda: _breakdown_hand_kv(_WIDE),
        measured=lambda: _first_spark_kv(_WIDE),
        tolerance=1e-12,
        sources=(_BREAKDOWN, _FEEDBACK),
        setting=_setting(_WIDE),
    ),
    Case(
        key="interval",
        unit="s",
        expected=lambda: _interval_hand_s(_QUICK),
        measured=lambda: _interval_run_s(_QUICK),
        # Spark times on a clock of frames, summed in floating point.
        tolerance=1e-9,
        sources=(_GROWS, _BREAKDOWN),
        derived=True,
        setting=_setting(_QUICK),
    ),
    Case(
        key="energy",
        unit="µJ",
        expected=lambda: _gained_hand_uj(_EXHIBIT, _ACCOUNT_S),
        measured=lambda: _work_run_uj(_EXHIBIT, _ACCOUNT_S),
        # Simpson's rule over 18 000 strips of a power that grows as e^(2t).
        tolerance=1e-9,
        sources=(_FALLING, _CAPACITOR, _MODES),
        derived=True,
        setting=_setting(_EXHIBIT),
    ),
)
