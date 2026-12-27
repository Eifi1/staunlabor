"""The vibration that comes back (the page ``fpu``): a row of equal masses
between springs, all alike, whose pull is not quite in proportion to their
stretch, plucked into one single arc. The first
large calculation of its kind was made to watch the energy spread over all the
row's vibrations. It went out into the next few, and came back.

**The chain** (:class:`Chain`). ``N`` springs between two walls, ``N − 1`` masses
between them; the mass, the springs' stiffness and the row's first height are
all 1, so a time or an energy here has no unit. A spring stretched by ``d``
pulls with ``d + α·d²``, equation (1) of E. Fermi, J. Pasta, S. Ulam, *Studies of
Nonlinear Problems* (Los Alamos report LA-1940, 1955; work done by E. Fermi, J.
Pasta, S. Ulam and M. Tsingou, as its title page has it):
``ẍᵢ = (xᵢ₊₁ + xᵢ₋₁ − 2xᵢ) + α·[(xᵢ₊₁ − xᵢ)² − (xᵢ − xᵢ₋₁)²]``. The report's figure 1
has ``N = 32`` and ``α = 1/4``. Its sums run over ``sin(i·k·π/N)``, which is naught
at both ends, so 31 masses move; a chain of 32 moving masses, as later papers
take it, comes back seven swings later.

**The vibrations** (:func:`shares`). With exactly proportional springs (``α = 0``) the row has
``N − 1`` natural vibrations, the ``k``-th with ``k`` arcs, and each keeps its energy
for ever: ``E_k = (a_k'² + ω_k²·a_k²)/2``, ``ω_k = 2·sin(kπ/2N)``, ``a_k`` the row's part
in that arc (the report's (4) and (5b)). The share given is ``E_k`` over the sum
of all; what the springs' α holds on top is left out, as in the report.

**The time** is counted in swings of the first vibration alone, ``2π/ω₁``.

**The steps** (:func:`run`). ``fine`` is the fourth-order step of Forest and Ruth
and of Yoshida (1990; Wikipedia, "Symplectic integrator"), 256 to a swing with 32 springs. ``maniac`` is the plain
central difference with the report's own ``δt² = 1/8``, rounded so that 181 steps
make a swing (``δt = 0.3538`` for ``0.3536``). That the report's "difference
expressions" were this one is inferred from its ``δt²``. It matters: with this step the row
comes back after 157 swings, as the literature tells it; reckoned finely, after 146.

**What it leaves out.** Friction, heat, any motion but the one, springs that
break: a spring squeezed by more than ``1/α`` would push the wrong way, which is
why the strength is bounded (:data:`STRONGEST`). For how long a real chain, or
this one, would keep from spreading in the end is not answered here; the run
ends after 400 swings.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The chains: the report's 32 springs, and half as many.
SPRINGS = (16, 32)
#: The strongest α for each: no spring is squeezed past half of 1/α in 400 swings.
STRONGEST = {16: 1.25, 32: 2.0}
#: Steps to a swing: the fourth-order ones, and the report's δt² = 1/8.
FINE_STEPS = {16: 128, 32: 256}
MANIAC_STEPS = {16: 91, 32: 181}
#: The longest run, in swings.
MOST_SWINGS = 400
#: The first vibration has gone out when it holds less than this, and is back when it holds more.
HALF = 0.5
#: The share of the energy whose vibrations are counted.
NINE_TENTHS = 0.9
#: The fourth-order step's three lengths: the outer two and the middle one, which goes back.
OUTER = 1 / (2 - 2 ** (1 / 3))
MIDDLE = 1 - 2 * OUTER


@dataclass(frozen=True)
class Chain:
    #: N: the springs; one mass fewer moves.
    springs: int = 32
    #: α: how far each spring's pull deviates from proportion, for a row plucked 1 high.
    strength: float = 0.25
    #: How the time is stepped: "fine", or "maniac" as in 1955.
    method: str = "fine"

    def __post_init__(self) -> None:
        if self.springs not in SPRINGS:
            raise ValueError("the chain has 16 or 32 springs")
        if not (math.isfinite(self.strength) and 0 <= self.strength <= STRONGEST[self.springs]):
            raise ValueError(f"the springs' unevenness is 0 to {STRONGEST[self.springs]:g}")
        if self.method not in ("fine", "maniac"):
            raise ValueError("the time is stepped finely or as in 1955")


@dataclass(frozen=True)
class Run:
    #: The displacements and speeds at the end, the walls' noughts at both ends included.
    places: tuple[float, ...]
    speeds: tuple[float, ...]
    #: Every vibration's share of the energy after each whole swing, from naught on.
    shares: tuple[tuple[float, ...], ...]


def omega(springs: int, k: int) -> float:
    """``ω_k = 2·sin(kπ/2N)``: the ``k``-th vibration's angular frequency with exactly proportional springs."""
    return 2 * math.sin(k * math.pi / (2 * springs))


def swing(springs: int) -> float:
    """``2π/ω₁``: one swing of the first vibration, the page's unit of time."""
    return 2 * math.pi / omega(springs, 1)


def shares(places: list[float], speeds: list[float]) -> tuple[float, ...]:
    """Each vibration's share of the energy, the first one first."""
    n = len(places) - 1
    energies = []
    for k in range(1, n):
        arc = [math.sin(i * k * math.pi / n) for i in range(n + 1)]
        a = sum(x * s for x, s in zip(places, arc, strict=True))
        v = sum(p * s for p, s in zip(speeds, arc, strict=True))
        energies.append(v * v + omega(n, k) ** 2 * a * a)
    total = sum(energies)
    return tuple(e / total for e in energies)


def _kick(places: list[float], speeds: list[float], strength: float, h: float) -> None:
    """The springs' pull on every mass for a time ``h``."""
    left = places[1] + strength * places[1] ** 2
    for i in range(1, len(places) - 1):
        d = places[i + 1] - places[i]
        right = d + strength * d * d
        speeds[i] += h * (right - left)
        left = right


def _drift(places: list[float], speeds: list[float], h: float) -> None:
    for i in range(1, len(places) - 1):
        places[i] += h * speeds[i]


def _stepper(chain: Chain) -> tuple[Callable[[list[float], list[float]], None], int]:
    """One step of the chain's method, and how many make a swing."""
    many = (FINE_STEPS if chain.method == "fine" else MANIAC_STEPS)[chain.springs]
    dt = swing(chain.springs) / many
    lengths = [w * dt for w in ((OUTER, MIDDLE, OUTER) if chain.method == "fine" else (1.0,))]

    def step(places: list[float], speeds: list[float]) -> None:
        for h in lengths:
            _kick(places, speeds, chain.strength, h / 2)
            _drift(places, speeds, h)
            _kick(places, speeds, chain.strength, h / 2)

    return step, many


def run(chain: Chain, swings: int) -> Run:
    """The row let go from rest as one arc, 1 high, and followed for ``swings`` whole swings."""
    if isinstance(swings, bool) or not isinstance(swings, int) or not 0 <= swings <= MOST_SWINGS:
        raise ValueError(f"the run is 0 to {MOST_SWINGS} whole swings")
    n = chain.springs
    places = [math.sin(i * math.pi / n) if 0 < i < n else 0.0 for i in range(n + 1)]
    speeds = [0.0] * (n + 1)
    history = [shares(places, speeds)]
    step, many = _stepper(chain)
    for _ in range(swings):
        for _ in range(many):
            step(places, speeds)
        history.append(shares(places, speeds))
    return Run(places=tuple(places), speeds=tuple(speeds), shares=tuple(history))


def energy(chain: Chain, now: Run) -> float:
    """All the energy, the springs' α included: ``Σ v²/2 + d²/2 + α·d³/3``."""
    total = sum(v * v for v in now.speeds) / 2
    for i in range(chain.springs):
        d = now.places[i + 1] - now.places[i]
        total += d * d / 2 + chain.strength * d**3 / 3
    return total


def first_return(history: tuple[tuple[float, ...], ...]) -> int | None:
    """The swing at which the first vibration, once it had fallen below half of the
    energy, held most of it before it fell below half again; ``None`` before that."""
    out = False
    best: int | None = None
    for n, now in enumerate(history):
        if now[0] < HALF:
            if best is not None:
                return best
            out = True
        elif out and (best is None or now[0] > history[best][0]):
            best = n
    return best


def toda_swings(chain: Chain) -> float | None:
    """``3·N^(3/2)/(π^(3/2)·√2·√α)``: M. Toda's estimate of the return, in swings; ``None`` for exactly proportional springs."""
    if chain.strength == 0:
        return None
    return 3 * chain.springs**1.5 / (math.pi**1.5 * math.sqrt(2 * chain.strength))


@dataclass(frozen=True)
class FpuFigures:
    #: The first vibration's share now, and the smallest so far.
    first: float
    lowest: float
    #: Which vibration holds most now, and how much.
    strongest: int
    strongest_share: float
    #: The most the second has held so far, and when.
    second_most: float
    second_swing: int
    #: The fewest vibrations that hold nine tenths of the energy between them now.
    holders: int
    #: The first return: its swing and the first vibration's share then.
    return_swing: int | None
    return_share: float | None
    #: Toda's estimate of it, swings.
    toda_swings: float | None
    #: A vibration's share if all had the same.
    even: float
    #: All the energy, in units of stiffness times height².
    energy: float


def holders(now: tuple[float, ...]) -> int:
    """The fewest vibrations that hold nine tenths of the energy between them."""
    held, many = 0.0, 0
    for share in sorted(now, reverse=True):
        if held >= NINE_TENTHS:
            break
        held += share
        many += 1
    return many


def figures(chain: Chain, now: Run) -> FpuFigures:
    """The page's numbers for a run of ``chain``."""
    last = now.shares[-1]
    seconds = [s[1] for s in now.shares]
    back = first_return(now.shares)
    return FpuFigures(
        first=last[0],
        lowest=min(s[0] for s in now.shares),
        strongest=last.index(max(last)) + 1,
        strongest_share=max(last),
        second_most=max(seconds),
        second_swing=seconds.index(max(seconds)),
        holders=holders(last),
        return_swing=back,
        return_share=None if back is None else now.shares[back][0],
        toda_swings=toda_swings(chain),
        even=1 / (chain.springs - 1),
        energy=energy(chain, now),
    )
