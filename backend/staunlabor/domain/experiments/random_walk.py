"""The random walk (the page ``wander``): a walker who picks a direction at
random at every corner, on a line, in a town's grid of streets, or in space.

The exhibit is a classic of chance, Pólya's question of 1921: does a walker
who steps one block at a time, each way as likely as any other, come back to
where he started? On a line and on a street grid he does, with certainty; a
bird flying from corner to corner of a lattice in space comes back only with
the chance 0.3405 (Pólya's random walk constant, Watson 1939; Weisstein,
MathWorld, "Pólya's Random Walk Constants"). Kakutani's joke, as Durrett
quotes it: "A drunk man will eventually find his way home, but a drunk bird
may get lost forever."

**Why.** After ``n`` steps a walker is typically ``√n`` blocks from home, so
among some ``n^(d/2)`` places in ``d`` dimensions: the chance to stand at home
at step ``n`` falls as ``n^(−d/2)``. The expected number of visits home, the
sum of those chances, grows without end on a line (as ``√n``) and in the plane
(as ``ln n``), but stays finite in space, 1.516 counting the start. Every
return starts the walk afresh, so the visits are geometric and the chance ever
to return is ``p = 1 − 1/U`` (Durrett, Theorem 5.4.3): one where ``U`` is
endless, 0.3405 where it is 1.516.

**How it is computed.** Exactly, for every step up to :data:`MOST_STEPS`. The
chance to be home after ``2n`` steps: ``C(2n, n)/4ⁿ`` on the line, by the
recursion ``q(2n) = q(2n − 2)·(2n − 1)/(2n)``; its square on the grid (turned
by 45°, a walk on the grid is two independent walks on lines); in space the
line's chance times ``b(n) = a(n)/9ⁿ``, with ``a(n) = Σ_j C(n, j)²·C(2j, j)``
(1, 3, 15, 93, …) the sum over the steps' split between the three axes, by
its three-term recursion ``n²·a(n) = (10n² − 10n + 3)·a(n − 1) −
9(n − 1)²·a(n − 2)``, which runs forward without losing digits (its other
solution falls as ``9⁻ⁿ``). The chance to come home for the first time at
step ``n`` follows by the renewal equation ``q(n) = Σ_k f(k)·q(n − k)``
(Novak's loop decomposition), the chance to have come home by step ``N`` as
the sum of those. Only ``+``, ``−``, ``×`` and ``÷`` of whole numbers and
earlier results, in the same order as the browser's port, so both give the same
numbers bit for bit. The chance ever to return in space: ``U`` summed exactly
over the first 100 000 steps, the rest by its leading term (the local limit
theorem's ``2·(3/(4πn))^(3/2)`` at step ``2n``), then ``1 − 1/U``.

The walkers to watch are drawn from a generator of this module's own,
Mulberry32 (galton's, snake's and forest's, written again here so a change
there unchecks nothing here), whose 32-bit integer steps a browser repeats bit
for bit: step ``i`` goes along axis ``⌊k/2⌋`` forward or back (``k`` even or
odd) for ``k = ⌊2d·u_i⌋``; walker ``j`` of a crowd walks from the seed plus
``j``, so the walker on show is the crowd's first.

**What it leaves out.** A walker who remembers where he has been, prefers a
direction, or stops; streets that end or are not square; the time a step
takes. A walk is followed for at most :data:`MOST_STEPS` steps: on the grid
many walkers are not yet home by then, though every one comes home in the end.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache

#: The three walkers: on a line, on a street grid, in a lattice in space.
DIMENSIONS = (1, 2, 3)
#: The exhibit's walk: a thousand steps from the seed of the year Pólya
#: published his theorem, and a crowd of a thousand walkers.
EXHIBIT_STEPS = 1000
EXHIBIT_SEED = 1921
EXHIBIT_WALKERS = 1000
#: The longest walk, and the most walkers of one crowd.
MOST_STEPS = 4000
MOST_WALKERS = 10_000
#: The space walk's chance to return: the steps summed exactly before the
#: rest is taken by its leading term (half of them, the even ones, count).
LIMIT_HALF_STEPS = 50_000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Walk:
    """One walker's way, step by step."""

    dimension: int
    steps: int
    seed: int
    #: Where the walker stands after each step, the start first: ``steps + 1``
    #: points of ``dimension`` whole numbers each.
    path: tuple[tuple[int, ...], ...]
    #: The step of the first return home; ``-1`` if none within the steps.
    first_return: int
    #: How often the walker stood at home after the start.
    returns: int
    #: The straight distance from home after the last step, in blocks.
    distance: float


@dataclass(frozen=True)
class Crowd:
    """Many walkers from consecutive seeds, each followed for the same steps."""

    dimension: int
    steps: int
    walkers: int
    seed: int
    #: Each walker's first return home, ``-1`` if none within the steps.
    first_returns: tuple[int, ...]
    #: Each walker's squared distance from home after the last step.
    squares: tuple[int, ...]
    #: The share of the walkers home at least once within the steps.
    home: float
    #: The root of the mean squared distance after the last step, in blocks.
    rms: float


def _dimension(dimension: int) -> None:
    if dimension not in DIMENSIONS:
        raise ValueError("a walker walks on a line, a grid or in space: 1, 2 or 3 dimensions")


def _steps(steps: int) -> None:
    if not 1 <= steps <= MOST_STEPS:
        raise ValueError(f"a walk is 1 to {MOST_STEPS} steps")


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """``count`` draws in ``[0, 1)`` from Mulberry32 started at ``seed``: 32-bit
    integer steps, so a browser's ``Math.imul`` and ``>>>`` give the same
    numbers bit for bit."""
    _seeded(seed)
    if not 0 <= count <= MOST_STEPS:
        raise ValueError("too many draws for one walk")
    state = seed
    out = []
    for _ in range(count):
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        out.append(((t ^ (t >> 14)) & _MASK) / 4294967296)
    return tuple(out)


def _moves(dimension: int, steps: int, seed: int) -> list[tuple[int, int]]:
    """Each step as (axis, ±1): ``k = ⌊2d·u⌋``, axis ``⌊k/2⌋``, forward for an
    even ``k``. ``2d·u`` is exact (``u`` has 32 bits), so the browser agrees."""
    out = []
    for u in uniforms(seed, steps):
        k = math.floor(2 * dimension * u)
        out.append((k // 2, 1 if k % 2 == 0 else -1))
    return out


def walk(dimension: int, steps: int, seed: int) -> Walk:
    """The walker from ``seed``: a longer walk from the same seed keeps the
    shorter one's steps and adds others."""
    _dimension(dimension)
    _steps(steps)
    here = [0] * dimension
    path = [tuple(here)]
    first, returns = -1, 0
    for n, (axis, sign) in enumerate(_moves(dimension, steps, seed), start=1):
        here[axis] += sign
        path.append(tuple(here))
        if not any(here):
            returns += 1
            if first < 0:
                first = n
    return Walk(
        dimension=dimension,
        steps=steps,
        seed=seed,
        path=tuple(path),
        first_return=first,
        returns=returns,
        distance=math.sqrt(sum(x * x for x in here)),
    )


def crowd(dimension: int, steps: int, walkers: int, seed: int) -> Crowd:
    """``walkers`` walkers from the seeds ``seed``, ``seed + 1``, … (past
    2³² − 1, from 0 again), each followed for ``steps`` steps."""
    _dimension(dimension)
    _steps(steps)
    _seeded(seed)
    if not 1 <= walkers <= MOST_WALKERS:
        raise ValueError(f"a crowd is 1 to {MOST_WALKERS} walkers")
    firsts, squares = [], []
    for j in range(walkers):
        w = walk(dimension, steps, (seed + j) & _MASK)
        firsts.append(w.first_return)
        squares.append(sum(x * x for x in w.path[-1]))
    return Crowd(
        dimension=dimension,
        steps=steps,
        walkers=walkers,
        seed=seed,
        first_returns=tuple(firsts),
        squares=tuple(squares),
        home=sum(f > 0 for f in firsts) / walkers,
        rms=math.sqrt(sum(squares) / walkers),
    )


def home_by(first_returns: Sequence[int], step: int) -> float:
    """The share of a crowd home at least once by ``step``: those whose first
    return came at a step from 1 to ``step``."""
    if not first_returns:
        raise ValueError("at least one walker")
    return sum(0 < f <= step for f in first_returns) / len(first_returns)


def _space_factor(half: int) -> list[float]:
    """``b(n) = a(n)/9ⁿ`` for ``n`` up to ``half``, ``a(n) = Σ_j C(n, j)²·C(2j, j)``
    the ways ``2n`` steps in space come home, over the line's ``C(2n, n)``, by
    its recursion; ``a`` grows as ``9ⁿ``, so ``b`` is kept, not ``a``."""
    b = [1.0, 3 / 9]
    for n in range(2, half + 1):
        b.append(((10 * n * n - 10 * n + 3) / 9 * b[n - 1] - (n - 1) * (n - 1) / 9 * b[n - 2]) / (n * n))
    return b[: half + 1]


def _even_chances(dimension: int, half: int) -> list[float]:
    """The chance to be home after ``2n`` steps, ``n`` from 0 to ``half``."""
    line = [1.0]
    for n in range(1, half + 1):
        line.append(line[n - 1] * (2 * n - 1) / (2 * n))
    if dimension == 1:
        return line
    if dimension == 2:
        return [q * q for q in line]
    return [q * b for q, b in zip(line, _space_factor(half), strict=True)]


def _renewal(q: Sequence[float]) -> list[float]:
    """The first returns ``f`` from the chances ``q`` to be home, both at the
    even steps: ``q(n) = Σ_(k=1..n) f(k)·q(n − k)``, solved step by step, summed
    in this order (the browser's)."""
    f = [0.0] * len(q)
    for m in range(1, len(q)):
        s = q[m]
        for k in range(1, m):
            s -= f[k] * q[m - k]
        f[m] = s
    return f


def _spread(even: Sequence[float], steps: int) -> tuple[float, ...]:
    """Values at the even steps laid out over every step, naught at the odd."""
    return tuple(even[n // 2] if n % 2 == 0 else 0.0 for n in range(steps + 1))


def _running(values: Sequence[float]) -> tuple[float, ...]:
    """Running sums, in order."""
    out, total = [], 0.0
    for v in values:
        total += v
        out.append(total)
    return tuple(out)


@cache
def _exact(dimension: int) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The chances to be home and to be home for the first time, every step to
    :data:`MOST_STEPS`."""
    q = _even_chances(dimension, MOST_STEPS // 2)
    return _spread(q, MOST_STEPS), _spread(_renewal(q), MOST_STEPS)


def home_chances(dimension: int, steps: int) -> tuple[float, ...]:
    """The chance to stand at home after each step, from the start (1) to
    ``steps``; naught after an odd number."""
    _dimension(dimension)
    _steps(steps)
    return _exact(dimension)[0][: steps + 1]


def first_returns(dimension: int, steps: int) -> tuple[float, ...]:
    """The chance to come home for the first time at each step, naught at the
    start."""
    _dimension(dimension)
    _steps(steps)
    return _exact(dimension)[1][: steps + 1]


def returned_by(dimension: int, steps: int) -> tuple[float, ...]:
    """The chance to have come home at least once by each step."""
    return _running(first_returns(dimension, steps))


def expected_visits(dimension: int, steps: int) -> tuple[float, ...]:
    """The expected number of times at home by each step, the start counted:
    the running sum of the chances to be home."""
    return _running(home_chances(dimension, steps))


@cache
def space_visits() -> float:
    """The expected number of times at home of the walk in space, the start
    counted, ``U = Σ q(n)`` over every step: summed exactly over the first
    ``2·LIMIT_HALF_STEPS`` steps, the rest by its leading term ``2·(3/(4πn))^(3/2)``
    at step ``2n``, whose sum from ``n = M + 1`` on is close to ``2/√(M + ½)``
    times its constant."""
    q = _even_chances(3, LIMIT_HALF_STEPS)
    total = 0.0
    for v in q:
        total += v
    c = 3 / (4 * math.pi)
    return total + 2 * c * math.sqrt(c) * 2 / math.sqrt(LIMIT_HALF_STEPS + 0.5)


def return_limit(dimension: int) -> float:
    """The chance ever to come home: one on a line and on a grid (Pólya), and
    ``1 − 1/U`` in space."""
    _dimension(dimension)
    return 1.0 if dimension < 3 else 1 - 1 / space_visits()
