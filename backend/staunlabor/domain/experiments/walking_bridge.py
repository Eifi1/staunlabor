"""The bridge that set everyone in step (the page ``footbridge``): people walk over a
footbridge that can swing sideways; up to a certain number nothing happens, a few more
and it begins to sway, although nobody means it to.

The bridge is the north span of London's Millennium Bridge as it opened on 10 June 2000.
The model is that of S. H. Strogatz, D. M. Abrams, A. McRobie, B. Eckhardt and E. Ott,
"Crowd synchrony on the Millennium Bridge", Nature 438, 43 (2005), read in its
Supplementary Information; its own page there calls the walkers' equation "much more
tentative" than the bridge's.

**The bridge** is one oscillator, ``M·X'' + B·X' + K·X = G·Σ sin Θᵢ``: 113 tonnes that
swing sideways 1.03 times a second, damped by 0.75 % of critical, pushed by every walker
with up to 30 N to the left and to the right in turn.

**A walker** has a rhythm of his own, ``Ωᵢ``, drawn from a bell curve round the bridge's
frequency (standard deviation 0.1 Hz), and the sway shifts his step: ``Θᵢ' = Ωᵢ + C·A·
sin(Ψ − Θᵢ + α)`` with ``X = A·sin Ψ``, ``X' = Ω₀·A·cos Ψ`` and ``α = π/2``. Written out
(:func:`_slopes`) that is ``Θᵢ' = Ωᵢ + C·(X'/Ω₀·cos Θᵢ + X·sin Θᵢ)``, which needs neither
``A`` nor ``Ψ`` and has no trouble with a bridge at rest. The walkers do not see each
other; only the bridge connects them.

**What follows for a large crowd.** Below ``N_c = (4ζ/π)·K/(G·C·P(Ω₀))`` the bridge stays
at rest (:func:`critical_people`); above it a sway of steady size remains
(:func:`steady_m`), from the paper's equation (23), with the bell curve
``N_c/N = (2/π)·∫cos²θ·exp(−(C·A·sin θ)²/2σ²)dθ``. How fast it builds up
(:func:`growth_per_s`) is the paper's equation (43), with the bell curve
``λ + ζΩ₀ = ζΩ₀·(N/N_c)·e^{z²}·erfc z``, ``z = λ/(√2·σ)``.

**The engineers' own count** (:func:`arup_people`): P. Dallard et al., "The London
Millennium Footbridge", The Structural Engineer 79 (22), 17 (2001), measured that each
walker pushes along with the bridge by 300 N for every metre a second, and get
``N_L = 8π·c·f·M/k`` for people spread evenly over the span. It asks nothing about steps.

**C is fitted, not measured**: the authors chose it so that ``N_c`` came out near the
number seen in the test on the bridge. That the two agree is therefore no proof.

**What it leaves out.** That steps in time may be a consequence and not the cause: I.
Belykh et al., Nature Communications 12, 7223 (2021), show that people who keep their
balance, each in his own time, already push a swaying bridge on. That people push harder
on a bridge that sways more, and stop walking when it is too much; where on the span they
walk; the bridge's other modes and its two other spans.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass

#: The north span (Strogatz et al.): its modal mass, kg, and stiffness, kg/s².
MASS_KG = 1.13e5
STIFF_N_M = 4.73e6
#: ``Ω₀ = √(K/M)``: 6.47 rad/s, 1.03 Hz.
OMEGA = math.sqrt(STIFF_N_M / MASS_KG)
#: ``G``: a walker's sideways push at its most, N.
PUSH_N = 30.0
#: ``C``: how fast the sway shifts a step, 1/(m·s); fitted by the authors.
SHIFT = 16.0
#: ``k``: the push in time with the bridge that Arup measured for a walker, N·s/m.
ARUP_K = 300.0
#: Standard gravity, for an acceleration in thousandths of it.
GRAVITY = 9.80665

#: What the page's sliders reach: people, share of critical damping, spread of the rhythms in Hz.
PEOPLE = (10, 300)
DAMPING = (0.005, 0.2)
SPREAD_HZ = (0.05, 0.2)
#: The longest step of the time loop, s: a 24th of a swing.
STEP_S = 0.04
#: The points of the integral over ``θ`` and over the bell curve's tail; the halvings of a search.
POINTS = 128
TAIL = 6.0
HALVINGS = 60
#: The crowd the page opens with.
SEED = 10

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: N: how many people walk on the span.
    people: int = 100
    #: ζ: the bridge's damping as a share of critical.
    damping: float = 0.0075
    #: The standard deviation of the walkers' rhythms, Hz.
    spread_hz: float = 0.1

    def __post_init__(self) -> None:
        if not PEOPLE[0] <= self.people <= PEOPLE[1] or self.people != int(self.people):
            raise ValueError("10 to 300 whole people walk on the bridge")
        if not DAMPING[0] <= self.damping <= DAMPING[1]:
            raise ValueError("the damping is 0.5 to 20 per cent of critical")
        if not SPREAD_HZ[0] <= self.spread_hz <= SPREAD_HZ[1]:
            raise ValueError("the rhythms spread by 0.05 to 0.2 Hz")


@dataclass(frozen=True)
class Walker:
    #: How far the own rhythm lies from the bridge's, in standard deviations.
    off: float
    #: Where in the step the walker is on stepping onto the bridge, rad.
    phase: float


@dataclass(frozen=True)
class State:
    #: The bridge's shift sideways, m, and its speed, m/s.
    x_m: float
    v_m_s: float
    #: Every walker's place in the step, rad: 0 to π pushes one way, π to 2π the other.
    phases: tuple[float, ...]


@dataclass(frozen=True)
class BridgeFigures:
    #: N_c, and the least whole number of people above it.
    critical: float
    least: int
    #: Whether N lies above N_c, the sway that then remains, m, and the time in which it grows e-fold, s.
    sways: bool
    steady_m: float
    growth_s: float | None
    #: Arup's limit for people spread evenly over the span.
    arup: float


def _spread(setup: Setup) -> float:
    """``σ``: the rhythms' standard deviation, rad/s."""
    return 2 * math.pi * setup.spread_hz


def critical_people(setup: Setup) -> float:
    """``N_c = (4ζ/π)·K/(G·C·P(Ω₀))`` with the bell curve's peak ``P(Ω₀) = 1/(σ√(2π))``."""
    peak = 1 / (_spread(setup) * math.sqrt(2 * math.pi))
    return 4 * setup.damping / math.pi * STIFF_N_M / (PUSH_N * SHIFT * peak)


def arup_people(setup: Setup) -> float:
    """``N_L = 8π·c·f·M/k``, people spread evenly over a span that swings as a half sine."""
    return 8 * math.pi * setup.damping * (OMEGA / (2 * math.pi)) * MASS_KG / ARUP_K


def _held(s: float) -> float:
    """``(2/π)·∫cos²θ·exp(−2s·sin²θ)dθ`` from −π/2 to π/2, ``s = (C·A/2σ)²``: 1 for a bridge at
    rest, less the more it sways. The integrand is periodic, so evenly spaced points are exact enough."""
    total = 0.0
    for i in range(POINTS):
        sine = math.sin(math.pi * i / POINTS)
        total += (1 - sine * sine) * math.exp(-2 * s * sine * sine)
    return 2 * total / POINTS


def steady_m(setup: Setup) -> float:
    """The sway that remains in a large crowd: naught up to ``N_c``, above it the root of
    ``_held(s) = N_c/N``."""
    ratio = critical_people(setup) / setup.people
    if ratio >= 1:
        return 0.0
    low, high = 0.0, 200.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _held(middle) > ratio:
            low = middle
        else:
            high = middle
    return 2 * _spread(setup) * math.sqrt((low + high) / 2) / SHIFT


def _tail(z: float) -> float:
    """``e^{z²}·erfc z = (2/√π)·∫₀^∞ e^{−t²−2zt}dt``, by Simpson's rule up to ``t = 6``."""
    h = TAIL / POINTS
    total = 1 + math.exp(-TAIL * TAIL - 2 * z * TAIL)
    for i in range(1, POINTS):
        t = i * h
        total += (4 if i % 2 else 2) * math.exp(-t * t - 2 * z * t)
    return 2 / math.sqrt(math.pi) * total * h / 3


def growth_per_s(setup: Setup) -> float:
    """``λ``: a small sway grows as ``e^{λt}``, the root of ``λ + ζΩ₀ = ζΩ₀·(N/N_c)·_tail(λ/√2σ)``;
    naught up to ``N_c``, where nothing grows."""
    loss = setup.damping * OMEGA
    drive = loss * setup.people / critical_people(setup)
    if drive <= loss:
        return 0.0
    low, high = 0.0, drive
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if drive * _tail(middle / (math.sqrt(2) * _spread(setup))) > middle + loss:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(setup: Setup) -> BridgeFigures:
    """What the page says of a large crowd with this setup."""
    critical = critical_people(setup)
    growth = growth_per_s(setup)
    return BridgeFigures(
        critical=critical,
        least=math.floor(critical) + 1,
        sways=setup.people > critical,
        steady_m=steady_m(setup),
        growth_s=1 / growth if growth > 0 else None,
        arup=arup_people(setup),
    )


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def crowd(seed: int) -> tuple[Walker, ...]:
    """The 300 people of one crowd in the order in which they step onto the bridge: the rhythm by
    Box and Muller's rule, the place in the step even over the round."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    people = []
    for _ in range(PEOPLE[1]):
        size = math.sqrt(-2 * math.log(1 - draw()))
        off = size * math.cos(2 * math.pi * draw())
        people.append(Walker(off, 2 * math.pi * draw()))
    return tuple(people)


def _slopes(
    x: float, v: float, phases: Sequence[float], rhythms: Sequence[float], loss: float
) -> tuple[float, list[float]]:
    """``X''`` and every ``Θᵢ'``; ``loss = 2ζΩ₀`` is ``B/M``."""
    push = 0.0
    turns = []
    along, aside = SHIFT * v / OMEGA, SHIFT * x
    for phase, rhythm in zip(phases, rhythms, strict=True):
        sine = math.sin(phase)
        push += sine
        turns.append(rhythm + along * math.cos(phase) + aside * sine)
    return PUSH_N * push / MASS_KG - loss * v - OMEGA * OMEGA * x, turns


def advance(setup: Setup, walkers: Sequence[Walker], state: State, seconds: float) -> State:
    """``state`` after ``seconds``, by Runge and Kutta's fourth-order rule in equal steps of at most
    :data:`STEP_S`. Who is not yet in ``state`` steps on in his own place, who is too many leaves."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("time runs forwards")
    n = setup.people
    x, v = state.x_m, state.v_m_s
    phases = [*state.phases[:n], *(w.phase for w in walkers[len(state.phases) : n])]
    rhythms = [OMEGA + _spread(setup) * w.off for w in walkers[:n]]
    loss = 2 * setup.damping * OMEGA
    steps = math.ceil(seconds / STEP_S)
    h = seconds / steps if steps else 0.0
    for _ in range(steps):
        a1, t1 = _slopes(x, v, phases, rhythms, loss)
        v2 = v + h / 2 * a1
        a2, t2 = _slopes(x + h / 2 * v, v2, [p + h / 2 * d for p, d in zip(phases, t1, strict=True)], rhythms, loss)
        v3 = v + h / 2 * a2
        a3, t3 = _slopes(x + h / 2 * v2, v3, [p + h / 2 * d for p, d in zip(phases, t2, strict=True)], rhythms, loss)
        v4 = v + h * a3
        a4, t4 = _slopes(x + h * v3, v4, [p + h * d for p, d in zip(phases, t3, strict=True)], rhythms, loss)
        x += h / 6 * (v + 2 * v2 + 2 * v3 + v4)
        v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        phases = [
            p + h / 6 * (d1 + 2 * d2 + 2 * d3 + d4) for p, d1, d2, d3, d4 in zip(phases, t1, t2, t3, t4, strict=True)
        ]
    return State(x, v, tuple(phases))


def sway_m(state: State) -> float:
    """``A = √(X² + (X'/Ω₀)²)``: how far the bridge swings to each side at present."""
    return math.hypot(state.x_m, state.v_m_s / OMEGA)


def milli_g(sway: float) -> float:
    """``1000·Ω₀²·A/g``: the greatest acceleration of a sway, in thousandths of gravity."""
    return 1000 * OMEGA * OMEGA * sway / GRAVITY


def together(state: State) -> float:
    """``R = |mean of e^{iΘ}|``: 1 if all step as one, near naught if the steps are scattered."""
    n = len(state.phases)
    return math.hypot(sum(map(math.cos, state.phases)) / n, sum(map(math.sin, state.phases)) / n)


def carried(setup: Setup, walkers: Sequence[Walker], sway: float) -> float:
    """The share of the walkers whose rhythm lies within ``C·A`` of the bridge's: those a lasting
    sway ``A`` takes along."""
    spread = _spread(setup)
    return sum(spread * abs(w.off) <= SHIFT * sway for w in walkers[: setup.people]) / setup.people
