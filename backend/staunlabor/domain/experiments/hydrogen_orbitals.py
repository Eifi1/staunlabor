"""Where is the electron? (the page ``orbitals``): hydrogen's one electron looked for
again and again, each look a dot, and the cloud the dots add up to: a ball, a
dumb-bell, a ring.

The electron does not circle the nucleus as a planet its sun: the theory gives no path,
only the chance of finding it at each place. Schrödinger's equation has an exact
solution for hydrogen, and Born's rule reads the chance off it.

**The states** (:class:`State`). Three whole numbers name each: the step ``n`` from 1, the
shape ``l`` from 0 to ``n − 1`` and the turning ``m`` from 0 to ``l`` about the upright axis.
``ψ = R(r)·Θ(cos θ)·e^{imφ}``: ``R`` from Laguerre's polynomials (:func:`_laguerre`), ``Θ``
from Legendre's (:func:`_theta`), both by recursion and normalised.

**The chance.** Of a small box at a place: ``|ψ|²`` times its volume (:func:`density`). Of a
distance, whatever the direction: ``P(r) = r²R²`` (:func:`distance_chance`), since a thin
shell round the nucleus has ``4πr²`` of room for each unit of its thickness. For the lowest
state ``|ψ|²`` is greatest at the nucleus itself, but ``P`` at one Bohr radius, 52.9 pm.

**The numbers** (:func:`figures`). The mean distance is ``(3n² − l(l + 1))/2`` Bohr radii (the
tests hold it to the integral); :func:`within` adds ``P`` up by Simpson's rule, and halving
finds the distance that holds nine looks in ten; the empty shells are the zeros of
Laguerre's polynomial, ``n − l − 1`` of them; the energy is ``−13.6 eV/n²``, whatever ``l`` and ``m``,
the same as Bohr's circles gave in 1913. His circle's radius, ``n²`` Bohr radii, is the
likeliest distance of the states with ``l = n − 1``.

**The looks** (:func:`look`). Three chance numbers of Mulberry32 each: the distance and the
cosine of the angle to the axis from their summed chances, the turn about the axis evenly.
Every look is at a fresh atom in the same state: a real one would change the atom it finds
the electron in, so the dots are places of many atoms, not one electron's way.

**What it leaves out.** That the nucleus moves a little too (every length 0.05 % longer, every
energy as much smaller); relativity and the electron's spin, with which the empty shells are no
longer quite empty; every atom with more than one electron, whose energies depend on ``l``
as well. The clover leaves of chemistry books are sums of a state with ``m`` and its mirror
with ``−m``; ``m`` below naught has the same cloud as above it and is not offered. And what
the electron does between two looks: the model has nothing to say of it.
"""

from __future__ import annotations

import functools
import itertools
import math
from dataclasses import dataclass

__all__ = [
    "BOHR_PM",
    "CELLS",
    "EXHIBIT_SEED",
    "HALF_BOHR",
    "MOST_LOOKS",
    "MOST_N",
    "RYDBERG_EV",
    "OrbitalFigures",
    "State",
    "bars",
    "density",
    "distance_chance",
    "figures",
    "look",
    "within",
]

#: CODATA 2022: the Bohr radius in pm and the Rydberg energy in eV, both for a nucleus at rest.
BOHR_PM = 52.9177210544
RYDBERG_EV = 13.605693122990
#: The highest step the page offers.
MOST_N = 4
#: How many cells the distance and the cosine are drawn from.
CELLS = 2000
#: Half the picture's height at the steps 1 to 4, in Bohr radii.
HALF_BOHR = (5.0, 13.0, 26.0, 42.0)
#: As many looks at a time at most.
MOST_LOOKS = 10_000
#: The seed of the page's chance: the year of Schrödinger's equation and Born's rule.
EXHIBIT_SEED = 1926

#: Simpson's rule takes so many pieces from the nucleus outwards, and so many in each bar.
_PIECES = 1000
_BAR_PIECES = 8
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class State:
    """One of hydrogen's states: the step ``n``, the shape ``l``, the turning ``m``."""

    n: int = 1
    l: int = 0  # noqa: E741 - the letter every source gives this number
    m: int = 0

    def __post_init__(self) -> None:
        if not all(float(k).is_integer() for k in (self.n, self.l, self.m) if math.isfinite(k)):
            raise ValueError("a state's three numbers are whole")
        if not 1 <= self.n <= MOST_N:
            raise ValueError(f"the step n is 1 to {MOST_N}")
        if not 0 <= self.l < self.n:
            raise ValueError("the shape l is 0 to n - 1")
        if not 0 <= self.m <= self.l:
            raise ValueError("the turning m is 0 to l")


@dataclass(frozen=True)
class OrbitalFigures:
    #: The distance at which the electron is found most often, its mean distance, and the
    #: one within which it is found nine times in ten, pm.
    likeliest_pm: float
    mean_pm: float
    ninety_pm: float
    #: The radius of Bohr's circle at this step, pm, and how often the electron is found
    #: nearer than that.
    bohr_pm: float
    inside: float
    #: The electron's energy, eV: so much below a free one's.
    energy_ev: float
    #: The distances at which it is never found, pm.
    empty_pm: tuple[float, ...]


def _laguerre(k: int, a: int, x: float) -> float:
    """Laguerre's polynomial ``L_k^(a)(x)``, by the recursion from its first two."""
    before, now = 0.0, 1.0
    for i in range(k):
        before, now = now, ((2 * i + 1 + a - x) * now - (i + a) * before) / (i + 1)
    return now


def _theta(degree: int, m: int, c: float) -> float:
    """Legendre's function of ``c = cos θ``, scaled so that its square adds up to 1 from −1 to 1."""
    now = math.sqrt((2 * degree + 1) / 2 * math.factorial(degree - m) / math.factorial(degree + m))
    for i in range(m):
        now *= (2 * i + 1) * math.sqrt(1 - c * c)
    before = 0.0
    for i in range(m, degree):
        before, now = now, ((2 * i + 1) * c * now - (i + m) * before) / (i + 1 - m)
    return now


def _radial(state: State, r: float) -> float:
    """``R(r)``, with ``r`` in Bohr radii, scaled so that ``r²R²`` adds up to 1."""
    n, degree = state.n, state.l
    rho = 2 * r / n
    norm = math.sqrt((2 / n) ** 3 * math.factorial(n - degree - 1) / (2 * n * math.factorial(n + degree)))
    return norm * math.exp(-rho / 2) * rho**degree * _laguerre(n - degree - 1, 2 * degree + 1, rho)


def density(state: State, r: float, c: float) -> float:
    """``|ψ|²`` at ``r`` Bohr radii from the nucleus and ``c = cos θ``: the chance for each cubic Bohr radius."""
    if not (r >= 0 and -1 <= c <= 1):
        raise ValueError("a distance from naught on and a cosine from -1 to 1")
    return float((_radial(state, r) * _theta(state.l, state.m, c)) ** 2 / (2 * math.pi))


def distance_chance(state: State, r: float) -> float:
    """``P(r) = r²R²``: the chance of a distance, for each Bohr radius of it."""
    return float((r * _radial(state, r)) ** 2)


def _simpson(state: State, start: float, end: float, pieces: int) -> float:
    """The chance of a distance from ``start`` to ``end`` Bohr radii."""
    wide = (end - start) / pieces
    total = distance_chance(state, start) + distance_chance(state, end)
    for i in range(1, pieces):
        total += (4 if i % 2 else 2) * distance_chance(state, start + i * wide)
    return total * wide / 3


def within(state: State, r: float) -> float:
    """How often the electron is found nearer to the nucleus than ``r`` Bohr radii."""
    if not r >= 0:
        raise ValueError("a distance from naught on")
    return _simpson(state, 0.0, r, _PIECES)


def bars(state: State, count: int) -> list[float]:
    """The chance of each of ``count`` equal distances from the nucleus to the picture's edge."""
    wide = HALF_BOHR[state.n - 1] / count
    return [_simpson(state, i * wide, (i + 1) * wide, _BAR_PIECES) for i in range(count)]


def _reach(n: int) -> float:
    """So many Bohr radii out: beyond, less than one look in a million."""
    return 2.0 * n * (n + 6)


@functools.lru_cache(maxsize=64)
def _sums(state: State) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The chances of the distance's and of the cosine's cells, summed up from the first."""
    wide = _reach(state.n) / CELLS
    radii = itertools.accumulate(distance_chance(state, (j + 0.5) * wide) for j in range(CELLS))
    cosines = itertools.accumulate(_theta(state.l, state.m, (2 * j + 1) / CELLS - 1) ** 2 for j in range(CELLS))
    return tuple(radii), tuple(cosines)


def _likeliest(state: State) -> float:
    """The highest place of ``P(r)`` in Bohr radii: the best cell, then where ``r R`` stops rising there.

    The slope's zero and not the highest value: near its top a curve is flat to the eighth
    decimal, and the browser and the engine would each find a place of their own.
    """
    k, a = state.n - state.l - 1, 2 * state.l + 1

    def slope(r: float) -> float:
        x = 2 * r / state.n
        falls = 2 / state.n * _laguerre(k - 1, a + 1, x) if k else 0.0
        return ((state.l + 1) / r - 1 / state.n) * _laguerre(k, a, x) - falls

    wide = _reach(state.n) / CELLS
    best = max(range(CELLS), key=lambda j: distance_chance(state, (j + 0.5) * wide))
    low, high = (best - 0.5) * wide, (best + 1.5) * wide
    sign = slope(low)
    for _ in range(50):
        middle = (low + high) / 2
        if sign * slope(middle) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _empty(state: State) -> tuple[float, ...]:
    """The distances in Bohr radii at which ``R`` changes its sign, each found by halving."""
    k, a = state.n - state.l - 1, 2 * state.l + 1
    wide = _reach(state.n) / CELLS
    found = []
    for j in range(CELLS):
        # From middle to middle of the cells: the edges hit round numbers such as 2 exactly.
        low, high = (j + 0.5) * wide, (j + 1.5) * wide
        sign = _laguerre(k, a, 2 * low / state.n)
        if sign * _laguerre(k, a, 2 * high / state.n) >= 0:
            continue
        for _ in range(50):
            middle = (low + high) / 2
            if sign * _laguerre(k, a, 2 * middle / state.n) > 0:
                low = middle
            else:
                high = middle
        found.append((low + high) / 2)
    return tuple(found)


def _holding(state: State, share: float) -> float:
    """The distance in Bohr radii within which so great a share of the looks lies."""
    low, high = 0.0, _reach(state.n)
    for _ in range(40):
        middle = (low + high) / 2
        if within(state, middle) < share:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(state: State) -> OrbitalFigures:
    """What the page shows for a state."""
    n, degree = state.n, state.l
    return OrbitalFigures(
        likeliest_pm=_likeliest(state) * BOHR_PM,
        mean_pm=(3 * n * n - degree * (degree + 1)) / 2 * BOHR_PM,
        ninety_pm=_holding(state, 0.9) * BOHR_PM,
        bohr_pm=n * n * BOHR_PM,
        inside=within(state, n * n),
        energy_ev=-RYDBERG_EV / (n * n),
        empty_pm=tuple(r * BOHR_PM for r in _empty(state)),
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    at = (seed + (index + 1) * _STEP) & _MASK
    t = ((at ^ (at >> 15)) * (at | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _picked(sums: tuple[float, ...], u: float) -> float:
    """Where the chance number ``u`` falls among the summed chances: the cell and the part of it, in cells."""
    aim = u * sums[-1]
    low, high = 0, len(sums) - 1
    while low < high:
        middle = (low + high) // 2
        if sums[middle] > aim:
            high = middle
        else:
            low = middle + 1
    before = sums[low - 1] if low else 0.0
    return low + (aim - before) / (sums[low] - before)


def look(state: State, seed: int, first: int, count: int) -> list[tuple[float, float, float]]:
    """Where the electron is found in ``count`` looks, from the ``first``-th on: ``x``, ``y`` and
    ``z`` in pm from the nucleus, ``z`` along the axis."""
    if not (0 <= seed <= _MASK and first >= 0 and 0 <= count <= MOST_LOOKS):
        raise ValueError(f"a seed of 32 bits, and naught to {MOST_LOOKS} looks at a time")
    radii, cosines = _sums(state)
    pm = _reach(state.n) / CELLS * BOHR_PM
    found = []
    for i in range(3 * first, 3 * (first + count), 3):
        r = _picked(radii, _draw(seed, i)) * pm
        c = 2 * _picked(cosines, _draw(seed, i + 1)) / CELLS - 1
        turn = 2 * math.pi * _draw(seed, i + 2)
        off = r * math.sqrt(max(0.0, 1 - c * c))
        found.append((off * math.cos(turn), off * math.sin(turn), r * c))
    return found
