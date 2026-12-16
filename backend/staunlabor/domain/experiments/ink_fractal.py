"""The branching ink: ink pressed thin between two plates, pushed aside by air
into fingers that split and split again; grown here as diffusion-limited
aggregation, walker by walker, and measured as a fractal.

The exhibit is two acrylic plates with ink between them. As the ink spreads
anew between the plates, air pushes into it, and the boundary does not stay
smooth: fingers grow, their tips split, the halves split again, until the ink
looks like a branching tree in which every small part resembles the whole.

**Why fingers.** Between two close plates (a Hele-Shaw cell of gap ``b``) a
liquid flows as through a porous rock: its mean velocity follows the pressure
gradient, ``u = −(b²/(12µ))·∇p`` (Darcy's law), and its pressure obeys Laplace's
equation. Where a thin fluid (air) pushes a thicker one (the ink), a bump of
the boundary that runs ahead meets a steeper pressure gradient and runs faster
still: the plane boundary is unstable (Saffman and Taylor, *Proc. R. Soc. A*
245, 1958). Surface tension ``σ`` damps the short bumps, so one wavelength grows
fastest, ``λc = π·b·√(σ/(µ·V))`` at the boundary's speed ``V`` (Saffman and
Taylor's result as Bischofberger, Ramachandran and Nagel, and Ristroph et al.,
write it): it sets the fingers' width, and a finger much wider than ``λc``
splits. In a long channel one finger wins and fills half its width.

**Why a fractal, and why walkers.** Diffusion-limited aggregation (Witten and
Sander, *Phys. Rev. Lett.* 47, 1981) grows a cluster from a seed: a particle
walks at random from far away until it touches the cluster and sticks; then
the next. The chance that a walker first touches a place obeys Laplace's
equation as the ink's pressure does, and the cluster grows where that chance
is steep, as the ink's boundary moves where the gradient is: DLA is a random
version of the Hele-Shaw flow (Paterson, *Phys. Rev. Lett.* 52, 1984). Tips
catch the walkers before they reach the fjords between them, so the cluster
branches on every scale. Its mass ``N`` grows with its size ``R`` as
``N ∝ R^D``, ``D ≈ 1.71`` in the plane, not ``2`` as a filled disc would.

**How it is computed.** On a square lattice, the seed at the origin. Each new
walker starts on the circle of lattice points ``R_l² ≤ x² + y² < (R_l + 1)²``,
``R_l`` five spacings beyond the cluster's farthest particle, at a point drawn
evenly among them (two coordinates drawn in the bounding square until one lies
on the ring). It steps to one of its four neighbours, each with chance 1/4; a
step onto the cluster is not taken. Standing next to the cluster, it sticks
with the sticking probability ``s`` (``s = 1``: at the first touch); a walker
that strays three times ``R_l`` from the seed is removed and another launched.
Where ``k`` steps cannot bring it next to a particle — outside the farthest
particle's circle by more than ``k + 1``, or, nearer, ``k + 2`` lattice steps
from the cluster by a map of every place's distance to it (kept up to 16 as
particles stick) — the walker takes the ``k`` steps at once: turned by 45°, a
step changes ``x + y`` and ``x − y`` by ±1 each, independently, so after ``k``
steps each has moved by
``2·B − k`` with ``B`` binomial (``k`` coins), counted as the ones among ``k``
random bits. That is the same walk, not an approximation, only faster. All
draws come from Mulberry32, a 32-bit generator of this module's own (forest's
and galton's, written again here so a change there unchecks nothing here):
directions two bits at a time, sixteen to a draw. Integer steps only, so a
browser grows the same cluster bit for bit.

**The dimension** is measured as Witten and Sander did, from the cluster's
radius of gyration ``R_g`` as it grows: ``ln N`` against ``ln R_g(N)`` at the
counts 50, 59, 71, 84 and their doublings up to the cluster's size, fitted by
least squares; its slope is ``D``. Below 50 particles the lattice still shows.

**What it leaves out.** The ink itself: its viscosity, the film it leaves on
the plates, the plates' gap and how fast they part, none of which the walkers
know; their lattice spacing stands in for the width ``λc`` below which surface
tension smooths every bump. The square lattice, which DLA feels: on it large
clusters grow along its axes and their dimension drifts towards 3/2 (Halsey,
*Physics Today*, 2000); the page's clusters stay far smaller. The channel's
finger is Saffman and Taylor's shape without surface tension, its width set to
the observed one half rather than selected.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: The exhibit's run: two thousand particles, sticking at the first touch,
#: from the seed of the year Witten and Sander's paper appeared.
EXHIBIT_PARTICLES = 2000
EXHIBIT_STICKING = 1.0
EXHIBIT_SEED = 1981
#: The most particles one run grows, and the least sticking probability.
MOST_PARTICLES = 5000
LEAST_STICKING = 0.05
#: Walkers start this many lattice spacings beyond the farthest particle and
#: are removed this many times the launch radius from the seed.
LAUNCH_GAP = 5
KILL_FACTOR = 3
#: The fit's counts: a quarter of a doubling apart from 50 on, each doubled.
FIT_BASE = (50, 59, 71, 84)
#: DLA's dimension in the plane (Witten and Sander; Halsey 2000): the line
#: the page draws beside the measured points.
DLA_DIMENSION = 1.71

#: The liquid and the cell the finger width is checked on: silicone oil in a
#: rectangular Hele-Shaw cell (Ristroph, Thrasher, Mineev-Weinstein and
#: Swinney, *Phys. Rev. E* 74, 015201, 2006): its viscosity and surface
#: tension, and the gap and the boundary's speed where a fjord was born
#: (their figure 2): the page's cell as it opens.
OIL_VISCOSITY_PA_S = 0.0506
OIL_TENSION_N_M = 0.0205
CELL_GAP_M = 0.000508
CELL_SPEED_M_S = 0.0025
#: The page's gaps and speeds.
GAP_RANGE_M = (0.00005, 0.002)
SPEED_RANGE_M_S = (0.0001, 0.1)
#: The share of a long channel one finger fills (Saffman and Taylor's
#: observation at high speed).
FINGER_SHARE = 0.5

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: The distance map: a square of half-width ``_HALF`` round the seed, far
#: beyond any cluster of ``MOST_PARTICLES`` (the map is read only next to the
#: cluster), each place holding its lattice distance to the nearest particle,
#: up to ``_NEAR`` (meaning: at least that far).
_HALF = 512
_SIDE = 2 * _HALF
_NEAR = 16
#: The four steps, by two bits of a draw: right, left, up, down.
_DX = (1, -1, 0, 0)
_DY = (0, 0, 1, -1)
#: The golden section, for the search of the fastest-growing wave.
_GOLDEN = (math.sqrt(5) - 1) / 2


@dataclass(frozen=True)
class Cluster:
    """A grown cluster: each particle's lattice place in the order it stuck,
    the seed first, and what the walkers did on the way."""

    xs: tuple[int, ...]
    ys: tuple[int, ...]
    #: The walkers launched, those removed far away, the times one stood next
    #: to the cluster (each a sticking try), and the lattice steps walked.
    walkers: int
    killed: int
    contacts: int
    steps: int


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _particles(particles: int) -> None:
    if not 1 <= particles <= MOST_PARTICLES:
        raise ValueError(f"a cluster has 1 to {MOST_PARTICLES} particles")


def _sticking(sticking: float) -> None:
    if not LEAST_STICKING <= sticking <= 1:
        raise ValueError(f"the sticking probability lies between {LEAST_STICKING} and 1")


def _mulberry(state: int) -> tuple[int, int]:
    """Mulberry32's next state and its 32-bit draw."""
    state = (state + _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, (t ^ (t >> 14)) & _MASK


def words(seed: int, count: int) -> tuple[int, ...]:
    """``count`` 32-bit draws of Mulberry32 started at ``seed``; over 2³² they
    are forest's and galton's draws in ``[0, 1)``."""
    _seeded(seed)
    out, state = [], seed
    for _ in range(count):
        state, word = _mulberry(state)
        out.append(word)
    return tuple(out)


class _Growth:
    """One run's state: the generator, the distance map, the counts."""

    def __init__(self, sticking: float, seed: int) -> None:
        self.state = seed
        self.bits = 0
        self.left = 0
        self.sticking = sticking
        self.near = bytearray([_NEAR]) * (_SIDE * _SIDE)
        self.mark(0, 0)
        self.xs = [0]
        self.ys = [0]
        self.reach2 = 0
        self.walkers = self.killed = self.contacts = self.steps = 0

    def mark(self, x: int, y: int) -> None:
        """A new particle: every place fewer than ``_NEAR`` steps from it
        learns how near the cluster now is (0 on it, 1 next to it)."""
        near = self.near
        for dx in range(1 - _NEAR, _NEAR):
            span = _NEAR - 1 - abs(dx)
            row = (x + dx + _HALF) * _SIDE + y + _HALF
            for dy in range(-span, span + 1):
                d = abs(dx) + abs(dy)
                if near[row + dy] > d:
                    near[row + dy] = d

    def word(self) -> int:
        # Mulberry32 written out: the run draws a million times, and a call less counts.
        state = self.state = (self.state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return (t ^ (t >> 14)) & _MASK

    def binomial(self, k: int) -> int:
        """The ones among ``k`` random bits: whole draws, then the top bits of one more."""
        total = 0
        while k >= 32:
            total += self.word().bit_count()
            k -= 32
        if k:
            total += (self.word() >> (32 - k)).bit_count()
        return total

    def launch(self, radius: int) -> tuple[int, int]:
        """A point drawn evenly among the lattice points of the ring
        ``radius² ≤ x² + y² < (radius + 1)²``."""
        self.walkers += 1
        span = 2 * radius + 3
        low, high = radius * radius, (radius + 1) * (radius + 1)
        while True:
            x = ((self.word() * span) >> 32) - radius - 1
            y = ((self.word() * span) >> 32) - radius - 1
            if low <= x * x + y * y < high:
                return x, y

    def jump(self, x: int, y: int, k: int) -> tuple[int, int]:
        """``k`` steps at once: ``x + y`` and ``x − y`` each move by ``2B − k``."""
        if k < 32:
            u = 2 * (self.word() >> (32 - k)).bit_count() - k
            v = 2 * (self.word() >> (32 - k)).bit_count() - k
        else:
            u = 2 * self.binomial(k) - k
            v = 2 * self.binomial(k) - k
        self.steps += k
        return x + (u + v) // 2, y + (u - v) // 2

    def step(self, x: int, y: int) -> tuple[int, int]:
        """One step by the next two bits; onto the cluster it is not taken."""
        if self.left == 0:
            self.bits, self.left = self.word(), 16
        d = self.bits & 3
        self.bits >>= 2
        self.left -= 1
        self.steps += 1
        nx, ny = x + _DX[d], y + _DY[d]
        return (x, y) if self.near[(nx + _HALF) * _SIDE + ny + _HALF] == 0 else (nx, ny)

    def sticks(self, x: int, y: int) -> bool:
        """Next to the cluster, a sticking try: always at ``s = 1``, else a draw below ``s``."""
        if self.near[(x + _HALF) * _SIDE + y + _HALF] != 1:
            return False
        self.contacts += 1
        return self.sticking >= 1 or self.word() / 4294967296 < self.sticking

    def walk(self) -> None:
        """One walker, launched (and relaunched) until it sticks."""
        reach = math.isqrt(self.reach2) + 1
        radius = reach + LAUNCH_GAP
        kill2 = (KILL_FACTOR * radius) ** 2
        x, y = self.launch(radius)
        while True:
            d2 = x * x + y * y
            if d2 > kill2:
                self.killed += 1
                x, y = self.launch(radius)
                continue
            # Every particle lies within ``reach``: k steps from here cannot touch one.
            k = math.isqrt(d2) - reach - 1
            if k < 2:
                # Inside, the map: d steps away, d − 2 steps cannot bring it next to one.
                k = self.near[(x + _HALF) * _SIDE + y + _HALF] - 2
            if k >= 2:
                x, y = self.jump(x, y, k)
                continue
            x, y = self.step(x, y)
            if self.sticks(x, y):
                break
        self.mark(x, y)
        self.xs.append(x)
        self.ys.append(y)
        self.reach2 = max(self.reach2, x * x + y * y)


@cache
def _grown(particles: int, sticking: float, seed: int) -> Cluster:
    run = _Growth(sticking, seed)
    while len(run.xs) < particles:
        run.walk()
    return Cluster(
        xs=tuple(run.xs),
        ys=tuple(run.ys),
        walkers=run.walkers,
        killed=run.killed,
        contacts=run.contacts,
        steps=run.steps,
    )


def grow(particles: int, sticking: float = EXHIBIT_STICKING, seed: int = EXHIBIT_SEED) -> Cluster:
    """A cluster of ``particles`` (the seed counted), grown walker by walker."""
    _particles(particles)
    _sticking(sticking)
    _seeded(seed)
    return _grown(particles, float(sticking), seed)


def radius(cluster: Cluster, count: int | None = None) -> float:
    """The farthest of the first ``count`` particles' distance from the seed."""
    n = len(cluster.xs) if count is None else count
    return math.sqrt(max(x * x + y * y for x, y in zip(cluster.xs[:n], cluster.ys[:n], strict=True)))


def gyration_radii(cluster: Cluster) -> tuple[float, ...]:
    """The radius of gyration of the first ``n`` particles, ``n`` from 1 on:
    ``√(⟨x² + y²⟩ − ⟨x⟩² − ⟨y⟩²)`` from running integer sums."""
    out = []
    sx = sy = s2 = 0
    for n, (x, y) in enumerate(zip(cluster.xs, cluster.ys, strict=True), start=1):
        sx += x
        sy += y
        s2 += x * x + y * y
        mx, my = sx / n, sy / n
        out.append(math.sqrt(max(0.0, s2 / n - mx * mx - my * my)))
    return tuple(out)


def ladder(particles: int) -> tuple[int, ...]:
    """The fit's counts up to ``particles``: 50, 59, 71, 84, then each doubled."""
    counts = sorted(base << j for base in FIT_BASE for j in range(16))
    return tuple(n for n in counts if n <= particles)


def dimension(cluster: Cluster) -> float:
    """The slope of ``ln N`` against ``ln R_g(N)`` over the ladder's counts,
    fitted by least squares: the cluster's fractal dimension."""
    counts = ladder(len(cluster.xs))
    if len(counts) < 3:
        raise ValueError(f"a fit needs at least {FIT_BASE[2]} particles")
    radii = gyration_radii(cluster)
    xs = [math.log(radii[n - 1]) for n in counts]
    ys = [math.log(n) for n in counts]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    sxy = sum((a - mx) * (b - my) for a, b in zip(xs, ys, strict=True))
    sxx = sum((a - mx) ** 2 for a in xs)
    return sxy / sxx


def newest_places(cluster: Cluster, inner: float = 0.5, outer: float = 0.8) -> tuple[float, float, float]:
    """Where the newest tenth of the particles stuck against where the whole
    cluster lies: the shares of the newest within ``inner`` and beyond
    ``outer`` of the cluster's reach as each arrived, and the share of all
    particles within ``inner`` of the final reach. The tips catch the walkers
    before the fjords do."""
    xs, ys = cluster.xs, cluster.ys
    first = len(xs) - max(1, len(xs) // 10)
    reach2 = max((x * x + y * y for x, y in zip(xs[:first], ys[:first], strict=True)), default=0)
    inside = outside = 0
    for x, y in zip(xs[first:], ys[first:], strict=True):
        d2 = x * x + y * y
        inside += d2 < inner * inner * reach2
        outside += d2 > outer * outer * reach2
        reach2 = max(reach2, d2)
    count = len(xs) - first
    everyone = sum(x * x + y * y < inner * inner * reach2 for x, y in zip(xs, ys, strict=True))
    return inside / count, outside / count, everyone / len(xs)


# ── the ink between the plates ─────────────────────────────────────────────


def _cell(gap_m: float, speed_m_s: float, viscosity_pa_s: float, tension_n_m: float) -> None:
    if not GAP_RANGE_M[0] <= gap_m <= GAP_RANGE_M[1]:
        raise ValueError("the gap lies between 0.05 and 2 mm")
    if not SPEED_RANGE_M_S[0] <= speed_m_s <= SPEED_RANGE_M_S[1]:
        raise ValueError("the boundary moves at 0.1 to 100 mm/s")
    if viscosity_pa_s <= 0 or tension_n_m <= 0:
        raise ValueError("a viscosity and a surface tension are positive")


def growth_rate_per_s(
    wavenumber_per_m: float,
    gap_m: float,
    speed_m_s: float,
    viscosity_pa_s: float = OIL_VISCOSITY_PA_S,
    tension_n_m: float = OIL_TENSION_N_M,
) -> float:
    """How fast a ripple of wavenumber ``k`` on the plane boundary grows,
    ``k·V − (σ·b²/(12µ))·k³``: Saffman and Taylor's rate with the cell's
    permeability ``b²/12`` and the pressure jump ``σ·k²`` of the bent
    boundary, the air's viscosity left out against the liquid's."""
    _cell(gap_m, speed_m_s, viscosity_pa_s, tension_n_m)
    return wavenumber_per_m * speed_m_s - tension_n_m * gap_m**2 / (12 * viscosity_pa_s) * wavenumber_per_m**3


def fastest_wavelength_m(
    gap_m: float,
    speed_m_s: float,
    viscosity_pa_s: float = OIL_VISCOSITY_PA_S,
    tension_n_m: float = OIL_TENSION_N_M,
) -> float:
    """The fastest-growing wavelength, ``λc = π·b·√(σ/(µ·V))``."""
    _cell(gap_m, speed_m_s, viscosity_pa_s, tension_n_m)
    return math.pi * gap_m * math.sqrt(tension_n_m / (viscosity_pa_s * speed_m_s))


def fastest_by_search(
    gap_m: float,
    speed_m_s: float,
    viscosity_pa_s: float = OIL_VISCOSITY_PA_S,
    tension_n_m: float = OIL_TENSION_N_M,
) -> float:
    """The wavelength of the fastest growth found by searching the rate:
    golden sections between no ripple and the shortest that still grows,
    ``k₀ = √(12µV/(σ·b²))``, then ``2π/k``."""
    top = math.sqrt(12 * viscosity_pa_s * speed_m_s / (tension_n_m * gap_m**2))
    lo, hi = 0.0, top
    for _ in range(200):
        a, b = hi - _GOLDEN * (hi - lo), lo + _GOLDEN * (hi - lo)
        if growth_rate_per_s(a, gap_m, speed_m_s, viscosity_pa_s, tension_n_m) < growth_rate_per_s(
            b, gap_m, speed_m_s, viscosity_pa_s, tension_n_m
        ):
            lo = a
        else:
            hi = b
    return 2 * math.pi / ((lo + hi) / 2)


def finger_half_width(x: float, share: float = FINGER_SHARE) -> float:
    """Saffman and Taylor's finger in a channel of half-width 1, its tip at
    the origin and pointing along ``+x``: the finger's half-width at ``x ≤ 0``,
    from ``x = (2(1 − λ)/π)·ln cos(πy/(2λ))``, which tends to ``λ`` far behind."""
    if not 0 < share < 1:
        raise ValueError("a finger fills between none and all of the channel")
    if x > 0:
        raise ValueError("the finger lies behind its tip, at x ≤ 0")
    return 2 * share / math.pi * math.acos(math.exp(math.pi * x / (2 * (1 - share))))
