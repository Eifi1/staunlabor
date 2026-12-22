"""How the zebra gets its stripes: two substances that react and spread
through a skin of cells, the one faster than the other, draw spots or stripes
on it by themselves, and rings on a thin tail.

**The reaction** (:func:`steady`, :func:`jacobian`). Schnakenberg's: ``X ⇌ A``,
``2X + Y → 3X``, ``B → Y`` (Maini, Painter & Chau, "Spatial pattern formation
in chemical and biological systems", *J. Chem. Soc., Faraday Trans.* 93
(1997) 3601, eq. (2)), with A and B in plenty, in the dimensionless form
Khudhair, Zhang & Fukawa write it (arXiv:2106.10263, eq. (1.1), normal
diffusion): ``u̇ = A − u + u²v``, ``v̇ = B − u²v``. ``u`` makes more of itself
from ``v`` (the activator), ``v`` is used up where ``u`` is high and runs short
there (the inhibitor); time is counted in the activator's own lifetime, its
``−u``. The uniform skin rests at ``u* = A + B``, ``v* = B/(A + B)²``, stable
without spreading wherever the page's B lies (``f_u + g_v < 0``, ``f_u·g_v −
f_v·g_u > 0``: Woolley, Baker & Maini 2017, (12) and (13)). A is the page's
0.05; B is the reader's.

**The skin** (:func:`skin`, :func:`advance`). Turing's model of a ring of cells
("The chemical basis of morphogenesis", *Phil. Trans. R. Soc. B* 237 (1952)
37, eq. (6.1)), laid flat: every cell a small reactor that exchanges each
substance with its four neighbours at the rates ``D_u`` and ``D_v`` per unit
difference (Turing's μ and ν, "referred to a cell diameter as unit of
length"); its edge is closed. The skin is a body, a rectangle with rounded
corners 46 by 33 cells, and a tail growing out of it, 51 cells long, its
half-width falling from 5 cells to half a cell as the square of the way to the
tip: 1,610 cells. It starts even, at ``u*`` and ``v*``, each cell stirred by a
hundredth up or down from Mulberry32 (the birthday paradox's generator, 32-bit
integer steps a browser repeats exactly), and is stepped by Euler's rule, the
step a fifth of what spreading at the faster rate allows, at most 0.05.

**Turing's instability** (:func:`growth`, :func:`band`, :func:`fastest`). A
wave across the cells with ``q = 4·sin²(π/λ)`` along one row (Turing's
``4μ sin²(πs/N)`` on a ring of ``N``: (6.6)–(6.8)) grows at the larger root of
``(p − f_u + D_u·q)(p − g_v + D_v·q) = f_v·g_u``. Spreading alone damps every
wave; with the inhibitor spreading faster, a band of waves grows (Woolley et
al. (16)): the activator gathers where it is, and the inhibitor it uses up is
refilled from around, so a peak starves its surroundings. The fastest is
Turing's "chemical wave-length"; below the critical ratio ``D_v/D_u`` (their
(19) as an equality) no wave grows. A strip with closed edges ``w`` cells wide
holds waves across it of ``q = 4·sin²(πm/(2w))``: narrower than
:func:`ring_width`, none of them grows, and the pattern can only run across
the strip, as rings (Woolley et al. (20), for the cells; derived).

**The pattern** (:func:`pattern`). A cell is dark where ``u > u*``. On the
body, a spot is a dark patch no larger than a chemical wave-length squared;
the body is spotted where three quarters of its dark area lies in spots,
striped where neither its dark nor its light area does as much as a quarter
(Khudhair et al.: spots at the Turing space's two ends, "stripe patterns are
found between"). On the tail, a ring is a run of columns dark from edge to
edge, counted from the tip back to the first column that is neither dark nor
light throughout.

**The ring** (:func:`ring_advance`, :func:`peaks`). Turing's own ring of
``N`` cells, each with two neighbours, from the same reaction: its peaks are
the circumference divided by the chemical wave-length, "one of the two whole
numbers nearest to it" (his summary, case (d)).

**What it leaves out.** Real skins are not chemistry in a dish: in the
zebrafish the stripes come from pigment cells that kill or keep one another
(Nakamasu et al. 2009), not from two molecules, and no such pair is known for
the zebra; mammals' coats are laid down in the embryo, weeks old, and grow
with the animal afterwards (Kondo & Asai 1995), where the page's pattern only
settles. The skin does not grow, is flat (a tail is a tube) and lies on a
square grid, which prefers its two axes a little.

**Cost.** One call of :func:`advance` or :func:`ring_advance` steps at most
:data:`MOST_CELL_STEPS` cell updates, two million, 1,242 steps of the skin:
under a second in CPython (some 0.6 µs a cell and step on the builders'
machine), a few milliseconds in the browser. The page's zebra takes 3,750
steps to its stripes, its cheetah 1,000.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: The activator's own supply, A, the page's throughout.
SUPPLY_A = 0.05
#: The inhibitor's supply, B: the page's zebra (stripes) and cheetah (spots).
ZEBRA_B = 1.55
CHEETAH_B = 1.0
#: The two spreading rates, per unit difference and time unit, cell to cell.
START_DU = 0.25
START_DV = 5.0
#: The noise's seed (the year of Turing's paper) and Turing's twenty cells.
START_SEED = 1952
TURING_CELLS = 20
#: Each cell starts this share of ``u*`` and ``v*`` up or down.
NOISE = 0.01
#: Euler's step: a fifth of the spreading's limit, at most this.
STEP_SHARE = 0.2
STEP_MOST = 0.05
#: Halvings of the golden section that finds the fastest wave.
GOLDEN_STEPS = 100

#: The bounds of what the engine computes.
LEAST_D = 0.05
MOST_DU = 1.0
MOST_DV = 10.0
LEAST_B = 0.9
MOST_B = 2.0
LEAST_RING = 8
MOST_RING = 120
MOST_SEED = 2**32 - 1
MOST_CELL_STEPS = 2_000_000

#: The skin's grid and its two parts, in cells: the body's rounded rectangle
#: (left, right, top, bottom, the corners' radius) and the tail's start, tip,
#: middle line and half-widths at its base and tip.
SKIN_W = 96
SKIN_H = 34
BODY = (1.0, 47.0, 1.0, 33.0, 9.0)
TAIL_FROM = 44.0
TAIL_TO = 95.0
TAIL_MID = 17.0
TAIL_BASE = 5.0
TAIL_TIP = 1.0

#: Below this share of ``u*`` from it the skin counts as even; three quarters
#: of the dark area in spots make spots, a quarter at most stripes.
FLAT = 0.05
SPOT_SHARE = 0.75
STRIPE_SHARE = 0.25

#: Mulberry32's step and the mask of its 32 bits; the ring's noise is drawn
#: from the seed moved on by the golden ratio's, apart from the skin's.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
_RING_SALT = 0x9E3779B9

#: The kinds of pattern :func:`pattern` tells apart.
KINDS = ("flat", "spots", "stripes", "mixed", "holes")


@dataclass(frozen=True)
class Coat:
    #: The activator's and the inhibitor's rate from cell to cell.
    d_u: float = START_DU
    d_v: float = START_DV
    #: The inhibitor's supply B; A is :data:`SUPPLY_A`.
    supply_b: float = ZEBRA_B
    seed: int = START_SEED
    #: Turing's ring beside the skin: so many cells.
    ring_cells: int = TURING_CELLS

    def __post_init__(self) -> None:
        for name, most in (("d_u", MOST_DU), ("d_v", MOST_DV)):
            value = getattr(self, name)
            if not (math.isfinite(value) and LEAST_D <= value <= most):
                raise ValueError(f"{name} is {LEAST_D:g} to {most:g} a time unit")
        if not (math.isfinite(self.supply_b) and LEAST_B <= self.supply_b <= MOST_B):
            raise ValueError(f"the supply B is {LEAST_B:g} to {MOST_B:g}")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= MOST_SEED):
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")
        if not (isinstance(self.ring_cells, int) and LEAST_RING <= self.ring_cells <= MOST_RING):
            raise ValueError(f"the ring has {LEAST_RING} to {MOST_RING} cells")


# ── the reaction and its waves ───────────────────────────────────────────────


def steady(supply_b: float) -> tuple[float, float]:
    """``u* = A + B`` and ``v* = B/(A + B)²``, where both reactions balance."""
    u = SUPPLY_A + supply_b
    return u, supply_b / (u * u)


def jacobian(supply_b: float) -> tuple[float, float, float, float]:
    """``f_u, f_v, g_u, g_v`` at the even state: the marginal reaction rates."""
    u, v = steady(supply_b)
    return -1 + 2 * u * v, u * u, -2 * u * v, -u * u


def growth(coat: Coat, q: float) -> float:
    """The rate a wave with ``q`` grows at (negative: it dies away): the real
    part of the larger root of Turing's (6.8)."""
    fu, fv, gu, gv = jacobian(coat.supply_b)
    a = fu - coat.d_u * q
    d = gv - coat.d_v * q
    trace = a + d
    disc = trace * trace - 4 * (a * d - fv * gu)
    return (trace + math.sqrt(disc)) / 2 if disc >= 0 else trace / 2


def band(coat: Coat) -> tuple[float, float] | None:
    """The ``q`` between which waves grow (Woolley et al. (16)); None where
    none does."""
    fu, fv, gu, gv = jacobian(coat.supply_b)
    p = coat.d_v * fu + coat.d_u * gv
    disc = p * p - 4 * coat.d_u * coat.d_v * (fu * gv - fv * gu)
    if p <= 0 or disc <= 0:
        return None
    root = math.sqrt(disc)
    both = 2 * coat.d_u * coat.d_v
    return (p - root) / both, (p + root) / both


def critical_ratio(supply_b: float) -> float:
    """The least ``D_v/D_u`` at which a wave grows: Woolley et al. (19) as an
    equality, ``d·f_u + g_v = 2·√(d·det J)``, solved for ``√d``."""
    fu, fv, gu, gv = jacobian(supply_b)
    root = (math.sqrt(fu * gv - fv * gu) + math.sqrt(-fv * gu)) / fu
    return root * root


def fastest(coat: Coat) -> tuple[float, float] | None:
    """The fastest-growing wave's ``q`` and rate, by the golden section over
    the band (where the root is real and has one top); None without a band."""
    edges = band(coat)
    if edges is None:
        return None
    lo, hi = edges
    shrink = (math.sqrt(5) - 1) / 2
    for _ in range(GOLDEN_STEPS):
        left = hi - shrink * (hi - lo)
        right = lo + shrink * (hi - lo)
        if growth(coat, left) < growth(coat, right):
            lo = left
        else:
            hi = right
    q = (lo + hi) / 2
    return q, growth(coat, q)


def wavelength(q: float) -> float:
    """The wave along a row of cells with ``q = 4·sin²(π/λ)``, in cells: two
    for every ``q`` from 4 up, the shortest a row holds."""
    if not (math.isfinite(q) and q > 0):
        raise ValueError("a wave's q is more than naught")
    return 2.0 if q >= 4 else math.pi / math.asin(math.sqrt(q) / 2)


def ring_width(coat: Coat) -> float | None:
    """The widest strip with closed edges on which no wave across it grows,
    in cells: ``4·sin²(π/(2w)) = q₊``; None without a band."""
    edges = band(coat)
    if edges is None:
        return None
    top = edges[1]
    return 1.0 if top >= 4 else math.pi / (2 * math.asin(math.sqrt(top) / 2))


def step_of(coat: Coat) -> float:
    """Euler's step: a fifth of ``1/D`` of the faster rate, at most 0.05 (a
    lattice with four neighbours is stable to ``D·Δt = 1/4``)."""
    return min(STEP_MOST, STEP_SHARE / max(coat.d_u, coat.d_v))


@dataclass(frozen=True)
class CoatFigures:
    #: The even state.
    u_even: float
    v_even: float
    #: ``D_v/D_u`` and the least at which a pattern grows.
    ratio: float
    critical: float
    #: The chemical wave-length (cells) and its rate; None without a pattern.
    wavelength: float | None
    rate: float | None
    #: The shortest and longest growing waves, cells (the longest None where
    #: the band reaches down to naught).
    shortest: float | None
    longest: float | None
    #: The widest strip that only rings can grow on, cells.
    ring_width: float | None
    step: float


def figures(coat: Coat) -> CoatFigures:
    """The page's numbers for ``coat``, before any step."""
    u, v = steady(coat.supply_b)
    edges = band(coat)
    top = fastest(coat)
    return CoatFigures(
        u_even=u,
        v_even=v,
        ratio=coat.d_v / coat.d_u,
        critical=critical_ratio(coat.supply_b),
        wavelength=None if top is None else wavelength(top[0]),
        rate=None if top is None else top[1],
        shortest=None if edges is None else wavelength(edges[1]),
        longest=None if edges is None or edges[0] <= 0 else wavelength(edges[0]),
        ring_width=ring_width(coat),
        step=step_of(coat),
    )


# ── the noise ────────────────────────────────────────────────────────────────


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _stirred(coat: Coat, seed: int, count: int) -> tuple[list[float], list[float]]:
    """``count`` cells at the even state, each stirred by up to :data:`NOISE`
    of it: draw ``2k`` for ``u`` and ``2k + 1`` for ``v`` of cell ``k``."""
    u0, v0 = steady(coat.supply_b)
    u = [u0 * (1 + NOISE * (2 * _draw(seed, 2 * k) - 1)) for k in range(count)]
    v = [v0 * (1 + NOISE * (2 * _draw(seed, 2 * k + 1) - 1)) for k in range(count)]
    return u, v


def _step(
    neighbours: tuple[tuple[int, int, int, int], ...], u: list[float], v: list[float], coat: Coat, dt: float
) -> tuple[list[float], list[float]]:
    """One step of Euler's rule over every cell. A missing neighbour (the
    closed edge, or a ring's two sides) is the cell itself, which adds nothing:
    so one sum of four serves the skin and the ring alike."""
    du, dv, b = coat.d_u, coat.d_v, coat.supply_b
    nu: list[float] = []
    nv: list[float] = []
    for ui, vi, (e, w, n, s) in zip(u, v, neighbours, strict=True):
        r = ui * ui * vi
        nu.append(ui + dt * (SUPPLY_A - ui + r + du * (u[e] + u[w] + u[n] + u[s] - 4.0 * ui)))
        nv.append(vi + dt * (b - r + dv * (v[e] + v[w] + v[n] + v[s] - 4.0 * vi)))
    return nu, nv


def _steps(count: int, steps: int) -> None:
    if not (isinstance(steps, int) and steps >= 0 and steps * count <= MOST_CELL_STEPS):
        raise ValueError(f"a call steps 0 to {MOST_CELL_STEPS:,} cell updates")


# ── the skin ─────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Skin:
    #: Every cell's column and row on the grid, row by row.
    xs: tuple[int, ...]
    ys: tuple[int, ...]
    #: Whether a cell is the body's (else the tail's).
    body: tuple[bool, ...]
    #: Each cell's neighbours east, west, south and north (itself where closed).
    neighbours: tuple[tuple[int, int, int, int], ...]
    #: The tail's columns beyond the body, from the body to the tip.
    columns: tuple[tuple[int, ...], ...]


def _in_body(x: float, y: float) -> bool:
    left, right, top, bottom, corner = BODY
    if not (left <= x <= right and top <= y <= bottom):
        return False
    cx = min(max(x, left + corner), right - corner)
    cy = min(max(y, top + corner), bottom - corner)
    return (x - cx) ** 2 + (y - cy) ** 2 <= corner * corner


def _in_tail(x: float, y: float) -> bool:
    if not TAIL_FROM <= x <= TAIL_TO:
        return False
    rest = 1 - (x - TAIL_FROM) / (TAIL_TO - TAIL_FROM)
    return abs(y - TAIL_MID) <= TAIL_TIP + (TAIL_BASE - TAIL_TIP) * rest * rest


@cache
def skin() -> Skin:
    """The skin's cells, by their centres: the body and its tail."""
    index: dict[tuple[int, int], int] = {}
    xs: list[int] = []
    ys: list[int] = []
    body: list[bool] = []
    for y in range(SKIN_H):
        for x in range(SKIN_W):
            inside_body = _in_body(x + 0.5, y + 0.5)
            if inside_body or _in_tail(x + 0.5, y + 0.5):
                index[(x, y)] = len(xs)
                xs.append(x)
                ys.append(y)
                body.append(inside_body)
    neighbours = tuple(
        (
            index.get((x + 1, y), k),
            index.get((x - 1, y), k),
            index.get((x, y + 1), k),
            index.get((x, y - 1), k),
        )
        for k, (x, y) in enumerate(zip(xs, ys, strict=True))
    )
    first = 1 + max(x for x, inside in zip(xs, body, strict=True) if inside)
    columns = tuple(tuple(k for k in range(len(xs)) if xs[k] == x) for x in range(first, 1 + max(xs)))
    return Skin(tuple(xs), tuple(ys), tuple(body), neighbours, columns)


def start(coat: Coat) -> tuple[list[float], list[float]]:
    """The skin at the start: even, stirred by the seed's noise."""
    return _stirred(coat, coat.seed, len(skin().xs))


def advance(coat: Coat, u: list[float], v: list[float], steps: int) -> tuple[list[float], list[float]]:
    """``steps`` steps of :func:`step_of` over the skin."""
    sk = skin()
    _steps(len(sk.xs), steps)
    dt = step_of(coat)
    for _ in range(steps):
        u, v = _step(sk.neighbours, u, v, coat, dt)
    return u, v


@dataclass(frozen=True)
class PatternFigures:
    #: One of :data:`KINDS`.
    kind: str
    #: The largest ``|u − u*|/u*`` on the skin.
    amplitude: float
    #: The body's spots, and the shares of its dark and light area in patches
    #: no larger than a wave-length squared.
    spots: int
    dark_share: float
    light_share: float
    #: The tail's rings from its tip, and the widest column among them, cells.
    rings: int
    ringed_width: int


def _patches(sk: Skin, u: list[float], level: float, dark: bool) -> list[int]:
    """The sizes of the body's dark (or light) patches, neighbours by sides."""
    seen = [False] * len(u)
    sizes = []
    for i in range(len(u)):
        if seen[i] or not sk.body[i] or (u[i] > level) != dark:
            continue
        seen[i] = True
        stack, size = [i], 0
        while stack:
            j = stack.pop()
            size += 1
            for k in sk.neighbours[j]:
                if not seen[k] and sk.body[k] and (u[k] > level) == dark:
                    seen[k] = True
                    stack.append(k)
        sizes.append(size)
    return sizes


def _small_share(sizes: list[int], area: float) -> float:
    total = sum(sizes)
    return sum(s for s in sizes if s <= area) / total if total else 0.0


def _rings(sk: Skin, u: list[float], level: float) -> tuple[int, int]:
    """Runs of dark columns from the tip back to the first mixed one."""
    rings, widest, before = 0, 0, False
    for column in reversed(sk.columns):
        dark = [u[k] > level for k in column]
        if any(dark) and not all(dark):
            break
        widest = len(column)
        if dark[0] and not before:
            rings += 1
        before = dark[0]
    return rings, widest


def pattern(coat: Coat, u: list[float]) -> PatternFigures:
    """What the skin shows: even, spots, stripes, a mix, or light spots; the
    body's spots and the tail's rings."""
    sk = skin()
    level = steady(coat.supply_b)[0]
    amplitude = max(abs(x - level) for x in u) / level
    top = fastest(coat)
    if amplitude < FLAT or top is None:
        return PatternFigures("flat", amplitude, 0, 0.0, 0.0, 0, 0)
    area = wavelength(top[0]) ** 2
    dark_sizes = _patches(sk, u, level, True)
    dark = _small_share(dark_sizes, area)
    light = _small_share(_patches(sk, u, level, False), area)
    if dark >= SPOT_SHARE:
        kind = "spots"
    elif light >= SPOT_SHARE:
        kind = "holes"
    elif dark <= STRIPE_SHARE and light <= STRIPE_SHARE:
        kind = "stripes"
    else:
        kind = "mixed"
    rings, widest = _rings(sk, u, level)
    spots = sum(1 for s in dark_sizes if s <= area)
    return PatternFigures(kind, amplitude, spots, dark, light, rings, widest)


# ── Turing's ring ────────────────────────────────────────────────────────────


@cache
def _ring(cells: int) -> tuple[tuple[int, int, int, int], ...]:
    return tuple(((r + 1) % cells, (r - 1) % cells, r, r) for r in range(cells))


def ring_start(coat: Coat) -> tuple[list[float], list[float]]:
    """The ring at the start, its noise apart from the skin's."""
    return _stirred(coat, (coat.seed + _RING_SALT) & _MASK, coat.ring_cells)


def ring_advance(coat: Coat, u: list[float], v: list[float], steps: int) -> tuple[list[float], list[float]]:
    """``steps`` steps of :func:`step_of` round the ring."""
    _steps(coat.ring_cells, steps)
    dt = step_of(coat)
    neighbours = _ring(coat.ring_cells)
    for _ in range(steps):
        u, v = _step(neighbours, u, v, coat, dt)
    return u, v


def ring_run(coat: Coat, t: float) -> tuple[list[float], list[float]]:
    """The ring ``t`` time units after its start (the nearest whole step)."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a time is naught or more")
    u, v = ring_start(coat)
    return ring_advance(coat, u, v, round(t / step_of(coat)))


def peaks(coat: Coat, u: list[float]) -> int:
    """The ring's peaks: its arcs above ``u*``; none while it is even (within
    :data:`FLAT` of ``u*``, where the arcs are the noise's) or all on one side."""
    level = steady(coat.supply_b)[0]
    above = [x > level for x in u]
    if max(abs(x - level) for x in u) < FLAT * level or all(above) or not any(above):
        return 0
    return sum(1 for r in range(len(u)) if above[r] and not above[r - 1])


def ring_growth(coat: Coat, wave: int, t: float, height: float = 1e-6) -> float:
    """The rate the ring's wave ``wave`` (its ``wave`` crests round the ring)
    grows at under the engine's steps: ``u`` lifted by ``height·cos(2πwr/N)``,
    its share of that shape at ``t/2`` and ``t``, the later half's rate (the
    other root's part has died away by then)."""
    cells = coat.ring_cells
    if not (isinstance(wave, int) and 1 <= wave <= cells // 2):
        raise ValueError(f"a wave has 1 to {cells // 2} crests round the ring")
    u0, v0 = steady(coat.supply_b)
    shape = [math.cos(2 * math.pi * wave * r / cells) for r in range(cells)]
    u = [u0 + height * c for c in shape]
    v = [v0] * cells
    half = round(t / 2 / step_of(coat))
    if half < 1:
        raise ValueError("a growth is measured over two steps or more")

    def share(us: list[float]) -> float:
        return sum((x - u0) * c for x, c in zip(us, shape, strict=True))

    u, v = ring_advance(coat, u, v, half)
    early = share(u)
    u, v = ring_advance(coat, u, v, half)
    return math.log(share(u) / early) / (half * step_of(coat))
