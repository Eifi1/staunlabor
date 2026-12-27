"""The coil that throws sparks: two tuned circuits that hand their energy over, the page ``teslacoil``.

A Tesla coil is two circuits, each of a coil and a capacitor. The first has few turns and a large capacitor, charged by a
transformer until a spark gap breaks down and closes the circuit. The second has a tall coil of many turns and hardly any
capacitance: its own windings and the ball on its top. The coils share a little of their magnetic field. If both circuits
swing equally fast, the first hands its whole energy to the second within a few swings, and the same energy in a far
smaller capacitance is a far higher voltage, ``V₂ = V₁·√(C₁/C₂)`` (Wikipedia, "Tesla coil"; R. Burnett, "Operation of
the Tesla coil").

**The equations.** ``L₁q₁″ + Mq₂″ + R₁q₁′ + q₁/C₁ = 0`` and the same with 1 and 2 exchanged, ``M = k·√(L₁L₂)``. With
``y = √L·q`` they hold two frequencies, two damping rates and the coupling only (:func:`_rates`), and ``½(y′² + ω²y²)`` is
a circuit's energy. They are linear, so a step is the exponential of a matrix, summed as its series
(:func:`_advance`): exact up to rounding.

**Without losses** (:func:`figures`) all is in closed form (derived): the coupling splits the common frequency in two,
``f/√(1 ± k)`` in tune, and the second circuit's swing is the beat of both, the largest it can get
``1/√(1 + (δ/2k)²)`` of the ideal, ``δ = f₁/f₂ − f₂/f₁``.

**The numbers.** 47 nF, 20 kV, 25 pF and 218.7 kHz are Burnett's, the first three from his example, the last from another
coil of his. Chosen here: that the coils follow from them, the second's loss of 1 % a swing, the first's of 2 % (with both,
86 % of the energy arrives, Wikipedia: "over 85%"), and the ball of 15 cm radius.

Left out: the spark at the top, which takes energy and holds the voltage down; the first spark's going out, after which the
energy stays above; that a spark gap does not lose the same share of every swing; waves along the tall coil; the next charge.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The second circuit: how fast it swings alone, its capacitance, the share of its swing it loses each time.
SECOND_KHZ = 218.7
SECOND_PF = 25.0
SECOND_LOSS_PCT = 1.0
#: The ball on the top, and the field at which air breaks down.
BALL_CM = 15.0
BREAKDOWN_KV_CM = 30.0

#: What the page's sliders span.
VOLTS_KV = (5.0, 30.0)
FIRST_NF = (5.0, 100.0)
COUPLINGS = (0.02, 0.6)
TUNINGS_PCT = (-30.0, 30.0)
LOSSES_PCT = (0.0, 30.0)

#: How long a run is followed, and at how many steps.
SPAN_US = 120.0
STEPS = 1200
#: Terms of the exponential's series: at the strongest coupling a step turns by a quarter radian at most.
TERMS = 14
#: Newton's steps to the exact moment of the peak.
NEWTON = 4


@dataclass(frozen=True)
class Build:
    volts_kv: float = 20.0
    first_nf: float = 47.0
    coupling: float = 0.1
    #: How much faster than the second the first circuit swings alone.
    tuning_pct: float = 0.0
    #: The share of its swing the first circuit alone loses each time.
    loss_pct: float = 2.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the voltage, kV,", self.volts_kv, VOLTS_KV),
            ("the first capacitor, nF,", self.first_nf, FIRST_NF),
            ("the coupling", self.coupling, COUPLINGS),
            ("the tuning, per cent,", self.tuning_pct, TUNINGS_PCT),
            ("the loss, per cent,", self.loss_pct, LOSSES_PCT),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class CoilFigures:
    #: The energy in the charged capacitor; how many times the voltage grows if all of it arrives, and to what.
    joules: float
    gain: float
    ideal_kv: float
    #: The two coils that give both circuits their frequencies.
    first_uh: float
    second_mh: float
    #: The two frequencies of the coupled circuits, without losses.
    low_khz: float
    high_khz: float
    #: From nothing above to all above, half a beat; the largest part of the ideal voltage at this tuning, no losses.
    handover_us: float
    tuned_share: float
    #: The voltage at which the air at the ball breaks down.
    breaks_kv: float


@dataclass(frozen=True)
class CoilRun:
    """A run from the spark on, at ``STEPS`` equal steps: both voltages and each circuit's share of the first energy."""

    first_kv: list[float]
    second_kv: list[float]
    first_share: list[float]
    second_share: list[float]
    #: The highest voltage above, whatever its sign, when, and the energy's share that is in it.
    peak_kv: float
    peak_us: float
    peak_share: float


#: y₁, y₂ and their rates.
_State = tuple[float, float, float, float]


def _rates(build: Build) -> tuple[float, float, float, float]:
    """Both circuits' angular frequencies and damping rates, per microsecond."""
    second_mhz = SECOND_KHZ / 1000
    first_mhz = second_mhz * (1 + build.tuning_pct / 100)
    return (
        2 * math.pi * first_mhz,
        2 * math.pi * second_mhz,
        -math.log1p(-build.loss_pct / 100) * first_mhz,
        -math.log1p(-SECOND_LOSS_PCT / 100) * second_mhz,
    )


def figures(build: Build) -> CoilFigures:
    """What follows from the build without following it in time."""
    w1, w2, _, _ = _rates(build)
    k = build.coupling
    gain = math.sqrt(build.first_nf * 1000 / SECOND_PF)
    # (1 − k²)·λ² − (ω₁² + ω₂²)·λ + ω₁²ω₂² = 0 for λ = ω².
    both = w1 * w1 + w2 * w2
    root = math.sqrt((w1 * w1 - w2 * w2) ** 2 + (2 * k * w1 * w2) ** 2)
    low = math.sqrt((both - root) / (2 * (1 - k * k)))
    high = math.sqrt((both + root) / (2 * (1 - k * k)))
    detuned = (w1 / w2 - w2 / w1) / (2 * k)
    return CoilFigures(
        joules=build.first_nf * build.volts_kv**2 / 2000,
        gain=gain,
        ideal_kv=build.volts_kv * gain,
        first_uh=1000 / (w1 * w1 * build.first_nf),
        second_mh=1000 / (w2 * w2 * SECOND_PF),
        low_khz=1000 * low / (2 * math.pi),
        high_khz=1000 * high / (2 * math.pi),
        handover_us=math.pi / (high - low),
        tuned_share=1 / math.sqrt(1 + detuned * detuned),
        breaks_kv=BREAKDOWN_KV_CM * BALL_CM,
    )


def _slope(s: _State, rates: tuple[float, float, float, float], k: float) -> _State:
    """The two equations solved for the accelerations."""
    w1, w2, g1, g2 = rates
    a = -2 * g1 * s[2] - w1 * w1 * s[0]
    b = -2 * g2 * s[3] - w2 * w2 * s[1]
    d = 1 - k * k
    return (s[2], s[3], (a - k * b) / d, (b - k * a) / d)


def _advance(s: _State, dt: float, rates: tuple[float, float, float, float], k: float) -> _State:
    """The state ``dt`` microseconds on: the series of the matrix's exponential, term by term."""
    term, total = s, s
    for n in range(1, TERMS + 1):
        t = _slope(term, rates, k)
        term = (t[0] * dt / n, t[1] * dt / n, t[2] * dt / n, t[3] * dt / n)
        total = (total[0] + term[0], total[1] + term[1], total[2] + term[2], total[3] + term[3])
    return total


def run(build: Build) -> CoilRun:
    """The run from the moment the gap breaks down: all energy in the first capacitor, ``½ω₁²y₁² = 1``."""
    rates = _rates(build)
    w1, w2, _, _ = rates
    k = build.coupling
    dt = SPAN_US / STEPS
    ideal = figures(build).ideal_kv
    states: list[_State] = [(math.sqrt(2) / w1, 0.0, 0.0, 0.0)]
    for _ in range(STEPS):
        states.append(_advance(states[-1], dt, rates, k))
    # The highest reading, then on to where the voltage stands still, never out of the run.
    at = max(range(STEPS + 1), key=lambda i: abs(states[i][1]))
    peak, when = states[at], at * dt
    for _ in range(NEWTON):
        on = -peak[3] / _slope(peak, rates, k)[3]
        on = min(max(on, -dt), min(dt, SPAN_US - when))
        peak, when = _advance(peak, on, rates, k), when + on
    top = abs(peak[1]) * w2 / math.sqrt(2)
    # The field both coils share, k·y₁′·y₂′, is counted half to each.
    return CoilRun(
        first_kv=[build.volts_kv * s[0] * w1 / math.sqrt(2) for s in states],
        second_kv=[ideal * s[1] * w2 / math.sqrt(2) for s in states],
        first_share=[(s[2] * s[2] + k * s[2] * s[3] + (w1 * s[0]) ** 2) / 2 for s in states],
        second_share=[(s[3] * s[3] + k * s[2] * s[3] + (w2 * s[1]) ** 2) / 2 for s in states],
        peak_kv=ideal * top,
        peak_us=when,
        peak_share=top * top,
    )
