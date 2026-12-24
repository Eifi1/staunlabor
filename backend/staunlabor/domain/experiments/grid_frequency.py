"""Fifty times a second (the page ``mains``): how the mains frequency of a whole
continent falls when a power station drops out, and who makes up for the missing
power, second by second.

**The model** is the balance of one big wheel. All synchronous generators of a
grid turn in step, so they are taken together as one flywheel at the frequency
``f``; ENTSO-E's own balance model does the same ("an aggregation of all
synchronous generators, non-synchronous generators and loads", *Inertia and Rate
of Change of Frequency (RoCoF)*, 2020, §6.1.1). Its swing equation, there Eqs. 3.9
and 3.10, for the deviation ``x = f − 50 Hz``:

    ``M·x' = R₁ + R₂ + L − ΔP``,  ``M = T_a·P/f₀``

``ΔP`` is the power that dropped out, ``P`` the load of the grid, ``T_a = 2H`` its
starting time: how long the whole load would take to bring the wheels from rest to
their speed. Three things make up for ``ΔP`` besides the wheels:

* the loads themselves, ``L = −k·P·x``: they take 1 % less for every hertz the
  frequency falls (UCTE Operation Handbook, Policy 1, A-D4.1);
* the primary control ``R₁``: every station that takes part gives power in
  proportion to the deviation (droop), all of the reserve ``R`` at 200 mHz
  (A-D2.5), so it wants ``−(R/0.2 Hz)·x``, never more than ``R``. It comes no
  faster than the whole reserve in ``T_R``, 30 s at the slowest (A-S2.3), and
  trails what it wants by :data:`VALVE_S`;
* the secondary control ``R₂``, from 30 s on (B-S2.1): an integrator,
  ``R₂' = −λ·x/T_N`` with the grid's characteristic ``λ = R/0.2 Hz + k·P``, which
  goes on until the frequency is 50 Hz again.

Without ``R₂`` the frequency stays ``ΔP/λ`` too low (:func:`steady_hz`), or, once
the reserve is used up, ``(ΔP − R)/(k·P)``. At 49 Hz the automatic load-shedding
begins (Appendix 1, "in case of a frequency drop of 49 Hz the automatic load-shedding
begins"), and the run ends there. Interruptible loads may be cut off before it, from
49.82 Hz in ENTSO-E's model of 2020 (§6.1.3); the page says so and does not reckon it.

**The clock** (:func:`clock_lag_s`): a clock that counts the mains' cycles loses
``∫(f₀ − f)dt/f₀``.

**Chosen, not sourced**: the valve's second; the proportional part of the
secondary control, naught (the handbook has 0 to 50 %), and its 100 s (50 to
200 s there); the page's load and starting time lie within the handbook's
150 to 300 GW and 10 to 12 s.

**What it leaves out**: that the frequency differs a little from place to place
for the first seconds, and the grid's regions swing against each other; the
insensitivity of the controllers (up to 10 mHz); how a turbine and its boiler or
penstock answer; that solar cells and most wind turbines, joined by electronics,
bring no turning mass, except as a shorter ``T_a``; the stations that drop out in
their turn, and everything under 49 Hz.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: The mains' frequency, Hz.
F0 = 50.0
#: k: the loads' self-regulation, a share per hertz.
SELF_PER_HZ = 0.01
#: The deviation at which the whole primary reserve is called up, Hz.
FULL_AT_HZ = 0.2
#: The deviation at which the automatic load-shedding begins, Hz (49 Hz).
SHED_HZ = -1.0
#: A run counts as arrived at 49 Hz this near to it, Hz: loads that alone make up for a hundredth of
#: themselves come to rest exactly there, and a rounding would else decide.
NEAR_HZ = 1e-9
#: How far the primary control trails what the droop asks of it, s.
VALVE_S = 1.0
#: When the secondary control sets in, s, and its integration time, s.
SECONDARY_FROM_S = 30.0
SECONDARY_S = 100.0
#: The bounds of a setup.
MOST_MISSING_GW = 6.0
LEAST_LOAD_GW = 100.0
MOST_LOAD_GW = 450.0
LEAST_START_S = 3.0
MOST_START_S = 15.0
MOST_RESERVE_GW = 6.0
LEAST_RAMP_S = 2.0
MOST_RAMP_S = 30.0
#: The step of a run, s, and the longest run.
STEP_S = 0.05
MOST_RUN_S = 3600.0
#: The run the figures are read from: a quarter of an hour.
QUARTER_S = 900.0
#: One lamp, W.
LAMP_W = 10.0
DAY_S = 86_400.0


@dataclass(frozen=True)
class Setup:
    #: ΔP: the power that drops out, GW.
    missing_gw: float = 3.0
    #: P: the grid's load, GW.
    load_gw: float = 300.0
    #: T_a: the starting time of its turning masses, s.
    start_s: float = 10.0
    #: R: the primary control reserve, GW.
    reserve_gw: float = 3.0
    #: T_R: how long the whole reserve takes to arrive, s.
    ramp_s: float = 30.0
    #: Whether the secondary control brings the frequency back.
    secondary: bool = True

    def __post_init__(self) -> None:
        if not 0 <= self.missing_gw <= MOST_MISSING_GW:
            raise ValueError(f"naught to {MOST_MISSING_GW:g} GW drop out")
        if not LEAST_LOAD_GW <= self.load_gw <= MOST_LOAD_GW:
            raise ValueError(f"the load is {LEAST_LOAD_GW:g} to {MOST_LOAD_GW:g} GW")
        if not LEAST_START_S <= self.start_s <= MOST_START_S:
            raise ValueError(f"the starting time is {LEAST_START_S:g} to {MOST_START_S:g} s")
        if not 0 <= self.reserve_gw <= MOST_RESERVE_GW:
            raise ValueError(f"the reserve is naught to {MOST_RESERVE_GW:g} GW")
        if not LEAST_RAMP_S <= self.ramp_s <= MOST_RAMP_S:
            raise ValueError(f"the reserve arrives in {LEAST_RAMP_S:g} to {MOST_RAMP_S:g} s")


def momentum(s: Setup) -> float:
    """``M = T_a·P/f₀``: the power that changes the frequency by a hertz a second, GW·s/Hz."""
    return s.start_s * s.load_gw / F0


def stored_gws(s: Setup) -> float:
    """``E = H·P = T_a·P/2``: the energy in the turning masses at 50 Hz, GW·s."""
    return s.start_s * s.load_gw / 2


def characteristic(s: Setup) -> float:
    """``λ = R/0.2 Hz + k·P``: the power a lasting deviation of a hertz would call up, GW/Hz."""
    return s.reserve_gw / FULL_AT_HZ + SELF_PER_HZ * s.load_gw


def rate_hz_s(s: Setup) -> float:
    """``x'(0) = −ΔP/M``: how fast the frequency falls in the first moment, Hz/s."""
    return -s.missing_gw / momentum(s)


def steady_hz(s: Setup) -> float:
    """Where the deviation stays without the secondary control, Hz: ``−ΔP/λ``, or
    ``−(ΔP − R)/(k·P)`` once the reserve is used up."""
    even = -s.missing_gw / characteristic(s)
    return even if even >= -FULL_AT_HZ else -(s.missing_gw - s.reserve_gw) / (SELF_PER_HZ * s.load_gw)


#: The deviation x, Hz; the primary and the secondary control's power, GW; the
#: cycles lost, ``∫−x dt``.
State = tuple[float, ...]
START: State = (0.0, 0.0, 0.0, 0.0)


def _rates(s: Setup, secondary: bool, y: State) -> State:
    x, first, second, _ = y
    wanted = min(s.reserve_gw, max(-s.reserve_gw, -s.reserve_gw / FULL_AT_HZ * x))
    most = s.reserve_gw / s.ramp_s
    opening = min(most, max(-most, (wanted - first) / VALVE_S))
    integral = -characteristic(s) * x / SECONDARY_S if secondary else 0.0
    return (first + second - SELF_PER_HZ * s.load_gw * x - s.missing_gw) / momentum(s), opening, integral, -x


@dataclass(frozen=True)
class Moment:
    #: Seconds since the power dropped out.
    t: float
    #: x: the deviation, Hz.
    deviation_hz: float
    #: Who makes up for the missing power, GW: the wheels, the loads, the primary
    #: and the secondary control. Their sum is ``ΔP``.
    wheels_gw: float
    loads_gw: float
    primary_gw: float
    secondary_gw: float
    #: The cycles the mains is behind by: the turns the wheel is behind one that kept 50 Hz.
    cycles: float


def _moment(s: Setup, t: float, y: State) -> Moment:
    x, first, second, cycles = y
    loads = -SELF_PER_HZ * s.load_gw * x
    return Moment(t, x, s.missing_gw - loads - first - second, loads, first, second, cycles)


def run(s: Setup, seconds: float, every: int) -> tuple[Moment, ...]:
    """The ``seconds`` after the power dropped out, a moment every ``every`` steps of
    ``STEP_S``. A run that reaches 49 Hz ends there, at its first step at or under it."""
    if not 0 < seconds <= MOST_RUN_S:
        raise ValueError(f"a run is up to {MOST_RUN_S:g} s long")
    if isinstance(every, bool) or not isinstance(every, int) or every < 1:
        raise ValueError("a moment is kept every step or every few")
    y = START
    moments = [_moment(s, 0.0, y)]
    # The secondary control sets in between two steps, never within one.
    begins = round(SECONDARY_FROM_S / STEP_S)
    for i in range(1, round(seconds / STEP_S) + 1):
        secondary = s.secondary and i > begins

        def rhs(_t: float, now: State, on: bool = secondary) -> State:
            return _rates(s, on, now)

        y = rk4(rhs, 0.0, y, STEP_S)
        shed = y[0] <= SHED_HZ + NEAR_HZ
        if shed or i % every == 0:
            moments.append(_moment(s, i * STEP_S, y))
        if shed:
            break
    return tuple(moments)


def clock_lag_s(mean_hz: float, days: float) -> float:
    """``(f₀ − f̄)/f₀·t``: how far a clock that counts the mains' cycles falls behind
    in ``days`` at a mean of ``mean_hz``, s; under naught it runs ahead."""
    if not (math.isfinite(mean_hz) and 45 <= mean_hz <= 55):
        raise ValueError("a mean frequency is 45 to 55 Hz")
    if not (math.isfinite(days) and 0 <= days <= 3660):
        raise ValueError("the clocks are watched for naught to ten years")
    return (F0 - mean_hz) / F0 * days * DAY_S


@dataclass(frozen=True)
class GridFigures:
    #: x'(0), Hz/s.
    rate_hz_s: float
    #: The lowest frequency of the quarter hour, Hz, and when, s.
    lowest_hz: float
    lowest_s: float
    #: Where it would stay without the secondary control, Hz; None where 49 Hz is reached first.
    steady_hz: float | None
    #: When 49 Hz is reached and the load-shedding begins, s; None if never.
    shed_s: float | None
    #: The frequency at the run's end, Hz, and how far a mains clock is behind by then, s.
    end_hz: float
    clock_s: float
    #: λ, GW/Hz.
    characteristic: float
    #: The energy in the turning masses, GW·s.
    stored_gws: float
    #: What one lamp of 10 W more does to the frequency for good, Hz.
    lamp_hz: float


def figures(s: Setup) -> GridFigures:
    """The page's numbers for the quarter hour after ``ΔP`` dropped out."""
    moments = run(s, QUARTER_S, 1)
    lowest = min(moments, key=lambda m: m.deviation_hz)
    end = moments[-1]
    shed = end.deviation_hz <= SHED_HZ + NEAR_HZ
    steady = steady_hz(s)
    return GridFigures(
        rate_hz_s=rate_hz_s(s),
        lowest_hz=F0 + lowest.deviation_hz,
        lowest_s=lowest.t,
        steady_hz=F0 + steady if not shed and steady > SHED_HZ + NEAR_HZ else None,
        shed_s=end.t if shed else None,
        end_hz=F0 + end.deviation_hz,
        clock_s=end.cycles / F0,
        characteristic=characteristic(s),
        stored_gws=stored_gws(s),
        lamp_hz=-LAMP_W / 1e9 / characteristic(s),
    )
