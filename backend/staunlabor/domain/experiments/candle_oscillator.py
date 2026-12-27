"""Candles that flicker in time (the page ``candlesync``): a bundle of candles as a relaxation oscillator of its
flame's temperature and its oxygen, alone or beside a second one.

**The model** is Gergely, Sándor, Paizs, Tötös and Néda, "Flickering candle flames and their collective behavior",
arXiv:2207.02019 (2022), eqs. (6) to (8), a revision of Kitahata and others' (*J. Phys. Chem. A* 113, 8164, 2009).
With ``u = c(T - T0)/T0`` and ``v = n/n0``, time in the oxygen's own unit::

    eps u' = -u + a_u v exp(cu/(c + u))
        v' = 1 - v - a_v v exp(cu/(c + u)) + (gamma/x^2) |u_other'|

A hot flame eats its oxygen, starves, cools, and burns up again once air has come back. The neighbour's change of
temperature stirs the air and brings oxygen, by the inverse square of the distance. The numbers are the paper's for its
figure 11: ``eps = 0.001``, ``c = 5.1``, ``a_u = 10``, ``a_v = 2``, ``gamma = 0.00252`` with ``x`` in centimetres, set
beside two bundles of **six** candles. It ties the time to seconds by "tau = t × 1.9"; its figure's 10 to 14 Hz come out
only if a unit lasts 1.9 seconds, so that is how it is read here.

**Ours:** ``a_v`` grows in proportion to the number of candles (the paper's eq. (6)) from its 2 at six, so a third a
candle; the second bundle starts a chosen share of a pulse behind the first; the coupling can be switched off. A pulse
counts from where ``u`` rises through :data:`LEVEL`.

**Left out:** the flow itself (the rings of air that roll up beside a flame and, in other work, explain the same leap),
draughts (but for :func:`breath`) and chance, the calm both flames can fall into between the two rhythms, and the loss of step further apart.
Two bundles are always of six candles: for other sizes the paper gives no coupling.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from functools import lru_cache

#: The paper's numbers for its figure 11.
EPS = 0.001
C = 5.1
A_U = 10.0
GAMMA_CM2 = 0.00252
UNIT_S = 1.9
#: Six candles are its ``a_v = 2``.
PAIR_CANDLES = 6
A_V_CANDLE = 2.0 / PAIR_CANDLES

#: A step of the time, in the model's unit: 0.38 ms; a quarter of it moves no figure's fourth digit.
STEP = 0.0002
#: ``u`` where a pulse is counted, on its way up.
LEVEL = 8.0
#: The pulses whose mean gives the frequency.
KEPT = 9
#: How long a lone flame burns before the page takes it, in the model's unit.
WARM = 4.0
#: The share of oxygen a breath of air adds.
BREATH = 0.1

CANDLES = (1, 12)
DISTANCE_CM = (2.0, 8.0)
LAG = (0.02, 0.5)

State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Setup:
    """One bundle of ``candles``, or two of six ``distance_cm`` apart, the second ``lag`` of a pulse behind at first."""

    bundles: int = 2
    candles: int = 3
    distance_cm: float = 2.2
    lag: float = 0.25
    coupled: bool = True


@dataclass(frozen=True)
class Run:
    """Both flames' ``(u, v)``, the time asked for, the steps done and each flame's last pulses, in steps."""

    state: State
    time_s: float
    steps: int
    first: tuple[float, ...]
    second: tuple[float, ...]


@dataclass(frozen=True)
class Reading:
    """The first flame's pulses a second and the share of a pulse between the two, where there are any yet; both
    flames' temperature now over the room's, in kelvin."""

    hz: float | None
    lag: float | None
    heat: float
    heat_second: float


def check_setup(setup: Setup) -> None:
    """``ValueError`` outside what the page offers."""
    if setup.bundles not in (1, 2):
        raise ValueError("one bundle or two")
    if setup.candles != int(setup.candles) or not CANDLES[0] <= setup.candles <= CANDLES[1]:
        raise ValueError(f"a bundle has {CANDLES[0]} to {CANDLES[1]} candles")
    if not DISTANCE_CM[0] <= setup.distance_cm <= DISTANCE_CM[1]:
        raise ValueError(f"the bundles stand {DISTANCE_CM[0]:g} to {DISTANCE_CM[1]:g} cm apart")
    if not LAG[0] <= setup.lag <= LAG[1]:
        raise ValueError(f"the second starts {LAG[0]:g} to {LAG[1]:g} of a pulse behind")


def _a_v(setup: Setup) -> float:
    return A_V_CANDLE * (PAIR_CANDLES if setup.bundles == 2 else setup.candles)


def _coupling(setup: Setup) -> float:
    return GAMMA_CM2 / setup.distance_cm**2 if setup.bundles == 2 and setup.coupled else 0.0


def _slopes(s: State, a_v: float, k: float) -> State:
    burn1 = s[1] * math.exp(C * s[0] / (C + s[0]))
    burn2 = s[3] * math.exp(C * s[2] / (C + s[2]))
    du1 = (A_U * burn1 - s[0]) / EPS
    du2 = (A_U * burn2 - s[2]) / EPS
    return du1, 1 - s[1] - a_v * burn1 + k * abs(du2), du2, 1 - s[3] - a_v * burn2 + k * abs(du1)


def _along(s: State, d: State, h: float) -> State:
    return s[0] + h * d[0], s[1] + h * d[1], s[2] + h * d[2], s[3] + h * d[3]


def _step(s: State, a_v: float, k: float) -> State:
    """One step of the classical Runge-Kutta method."""
    k1 = _slopes(s, a_v, k)
    k2 = _slopes(_along(s, k1, STEP / 2), a_v, k)
    k3 = _slopes(_along(s, k2, STEP / 2), a_v, k)
    k4 = _slopes(_along(s, k3, STEP), a_v, k)
    h = STEP / 6
    return (
        s[0] + h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        s[1] + h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        s[2] + h * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        s[3] + h * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
    )


def _go(run: Run, steps: int, a_v: float, k: float) -> Run:
    """``run`` after so many steps more, its pulses noted."""
    s = run.state
    first, second = list(run.first), list(run.second)
    for i in range(run.steps, run.steps + steps):
        after = _step(s, a_v, k)
        if s[0] < LEVEL <= after[0]:
            first.append(i + (LEVEL - s[0]) / (after[0] - s[0]))
        if s[2] < LEVEL <= after[2]:
            second.append(i + (LEVEL - s[2]) / (after[2] - s[2]))
        s = after
    return Run(s, run.time_s, run.steps + steps, tuple(first[-KEPT:]), tuple(second[-KEPT:]))


@lru_cache(maxsize=32)
def _alone(a_v: float) -> tuple[Run, float | None]:
    """A lone flame once it has settled, and its pulse in steps; ``None`` if it burns still."""
    lit = (1.0, 0.5, 1.0, 0.5)
    run = _go(Run(lit, 0.0, 0, (), ()), round(WARM / STEP), a_v, 0.0)
    recent = len(run.first) > 2 and run.steps - run.first[-1] < 2 * (run.first[-1] - run.first[-2])
    return run, (run.first[-1] - run.first[0]) / (len(run.first) - 1) if recent else None


def begin(setup: Setup) -> Run:
    """The start: each flame as it burns alone, the second bundle's ``lag`` of a pulse behind the first's."""
    check_setup(setup)
    a_v = _a_v(setup)
    settled, pulse = _alone(a_v)
    late = settled.state[:2]
    ahead = late
    if setup.bundles == 2 and pulse is not None:
        ahead = _go(settled, round(setup.lag * pulse), a_v, 0.0).state[:2]
    return Run((*ahead, *late), 0.0, 0, (), ())


def advance(run: Run, setup: Setup, seconds: float) -> Run:
    """``run`` after ``seconds`` more, in whole steps."""
    check_setup(setup)
    if not 0 <= seconds <= 60:
        raise ValueError("naught to 60 seconds at once")
    time_s = run.time_s + seconds
    steps = max(0, math.floor(time_s / (STEP * UNIT_S)) - run.steps)
    return replace(_go(run, steps, _a_v(setup), _coupling(setup)), time_s=time_s)


def breath(run: Run) -> Run:
    """A breath of air at the second flame, a tenth more oxygen in it. Two flames in step to the last digit would stay so
    at any distance, which no real pair does; the page gives one whenever the distance changes."""
    u1, v1, u2, v2 = run.state
    return replace(run, state=(u1, v1, u2, (1 + BREATH) * v2))


def _lag(run: Run, pulse: float) -> float | None:
    """From the first flame's last pulse but one to the second's nearest, as a share of a pulse, 0 to a half."""
    if not run.second:
        return None
    from_first = min(abs(at - run.first[-2]) for at in run.second)
    return min(0.5, from_first / pulse)


def reading(run: Run, setup: Setup) -> Reading:
    """What the page shows of a run."""
    pulse = (run.first[-1] - run.first[0]) / (len(run.first) - 1) if len(run.first) > 2 else None
    return Reading(
        hz=None if pulse is None else 1 / (pulse * STEP * UNIT_S),
        lag=None if pulse is None or setup.bundles == 1 else _lag(run, pulse),
        heat=1 + run.state[0] / C,
        heat_second=1 + run.state[2] / C,
    )


def alone_hz(setup: Setup) -> float | None:
    """How often one such bundle pulses a second with no neighbour; ``None`` if it burns still."""
    check_setup(setup)
    pulse = _alone(_a_v(setup))[1]
    return None if pulse is None else 1 / (pulse * STEP * UNIT_S)


def least_flickering() -> int:
    """The least number of candles whose flame flickers."""
    return next(n for n in range(CANDLES[0], CANDLES[1] + 1) if alone_hz(Setup(bundles=1, candles=n)) is not None)


#: How long the page's curve lets two bundles find their rhythm, in seconds.
SETTLE_S = 8.0
#: How far apart, as a share of a pulse, the curve's bundles start.
CURVE_LAG = 0.1


def settled(distance_cm: float) -> Reading:
    """Two bundles started a tenth of a pulse apart, after :data:`SETTLE_S`: a dot of the page's curve."""
    setup = Setup(distance_cm=distance_cm, lag=CURVE_LAG)
    return reading(advance(begin(setup), setup, SETTLE_S), setup)


def leap_cm() -> float:
    """The distance at which two bundles started so change from together to in turn, to a tenth of a millimetre."""
    near, far = 2.5, 4.0
    while far - near > 0.01:
        middle = (near + far) / 2
        if (settled(middle).lag or 0.0) < 0.25:
            near = middle
        else:
            far = middle
    return (near + far) / 2
