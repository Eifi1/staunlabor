"""The compass needles: some two hundred compass needles close together on a
disc, stirred with a magnet, settle not to the north but into rows and whirls
of their own.

The exhibit is a disc set with hundreds of small compass needles, each on its
own pivot, so close that each feels its neighbours more than the Earth. Swept
with a magnet, they spin; left alone, they come to rest pointing at one another.

**The model.** Each needle is a point dipole of moment ``m`` that turns in the
plane of the disc about its pivot. The field of needle ``j`` at needle ``i`` is
the dipole's,

    B = μ₀/(4π) · (3(m·r̂)r̂ − m)/r³,

``r`` from ``j`` to ``i``; to it add the Earth's horizontal field and, while the
visitor holds it over the disc, the hand magnet's. The field turns the needle,
``τ = m × B``, and the pivot and the air brake it:

    I·θ̈ᵢ = m·(n̂ᵢ × Bᵢ)·ẑ − γ·θ̇ᵢ,

``n̂ᵢ`` the needle's direction, ``I`` its moment of inertia about the pivot.
Every needle feels every other on the disc; none is cut off. The energy of a
pair is ``−mᵢ·Bⱼ``, ``μ₀/(4π r³)·(mᵢ·mⱼ − 3(mᵢ·r̂)(mⱼ·r̂))``; it is counted
per needle in the unit ``ε = μ₀m²/(4πa³)``, two neighbours' energy side by
side, ``a`` the spacing.

**The lattices.** The needles stand on a square or a triangular lattice, as
far as ``DISC_RADIUS`` spacings from the centre. The endless lattices' lowest
energies are known (Batle & Ciftja, *Sci. Rep.* 2020): on the square lattice
rows pointing alternately one way and the other, −2.54944 ε a needle (one of a
continuous family, the "microvortex" its best known member); on the triangular
all parallel, −2.75854 ε. :func:`lattice_energy_eps` sums the endless lattice
in a circle of ``LATTICE_SUM_RADIUS`` spacings, adding for parallel needles the
rest beyond it as a smooth sheet, ``−π·ρ/(2R)``: alternating rows need none.

**The Earth's field at Winterthur** (47.50 °N, 8.72 °E, 440 m) for 2026-12-14
by the World Magnetic Model 2025, as the British Geological Survey's
calculator gives it: 21 464 nT north, 1391 nT east; only this horizontal part
turns a needle on its pivot. "North" on the disc is the direction it points,
3.7° east of the true north; the disc's rows run east to west.

**The hand magnet** is a dipole of ``MAGNET_MOMENT_A_M2`` held upright with its
north pole down, ``MAGNET_HEIGHT_M`` above the needles: its field in their
plane points away from the spot under it, ``3·μ₀M·h·ρ/(4π(ρ² + h²)^{5/2})``.

**The step.** The time loop must answer a hand at 60 frames a second for 241
needles, all of them pairs: one field a step, not Runge–Kutta's four. Each
frame is cut into equal steps of at most ``STEP_S``; in each, the spin takes the
torque and the brake,
then the needle turns by the angle ``φ`` with ``tan(φ/2) = ω·h/2``, which
keeps it a unit vector with additions, products and quotients alone. The spin
lives half a step ahead of the angle (leapfrog) and the brake is taken
halfway between a step's two spins, so the swing's rate and its fall are
right to the step's square (a lone needle's period 3 · 10⁻⁵ off at the page's
3.3 ms; braking with the new spin alone, 1.6 · 10⁻³). No sine
or cosine is taken in the loop: the browser's port does the same arithmetic in
the same order and lands on the same bits, which a chaotic swarm of needles
needs to stay the engine's.

**Assumed, as no build is published:** a needle 2 cm long of 0.1 g (a thin
rod, ``I = M·ℓ²/12``) and ``m = 0.01 A·m²``; alone in the Earth's field such a
needle swings once in 0.79 s. The brake: a lone needle's swing falls to 1/e in
``DECAY_S``. The hand magnet: 1 A·m², held 3 cm above the needles. The stir
turns every needle to a random direction (Mulberry32 from a seed, then
Marsaglia's rejection for a direction), as a magnet swept fast across leaves
them.

**What it leaves out.** A needle 2 cm long at 2.5 cm is no point: its poles
sit near the ends, and two needles end to end pull far harder than two points
would; the model's neighbours are weaker than the exhibit's. Also the pivots'
dry friction, which stops a needle where a viscous brake only slows it; the
needles' tilt out of the plane; and the hand magnet's own pull on the disc.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: μ₀/(4π), T·m/A: 10⁻⁷, as it was defined until 2019 (now 1 + 5·10⁻¹⁰ of it).
MU0_OVER_4PI = 1e-7

#: The Earth's horizontal field at Winterthur on 2026-12-14 (WMM 2025, the
#: British Geological Survey's calculator), T: its parts north and east.
FIELD_NORTH_T = 21464e-9
FIELD_EAST_T = 1391e-9

#: A needle, assumed: its magnetic moment, length and mass.
NEEDLE_MOMENT_A_M2 = 0.01
NEEDLE_LENGTH_M = 0.02
NEEDLE_MASS_KG = 1e-4
#: A thin rod about its middle, kg·m².
NEEDLE_INERTIA_KG_M2 = NEEDLE_MASS_KG * NEEDLE_LENGTH_M * NEEDLE_LENGTH_M / 12
#: A lone needle's swing falls to 1/e in this time, s (assumed).
DECAY_S = 1.0
#: The brake γ = 2I/τ, N·m·s.
DAMPING_N_M_S = 2 * NEEDLE_INERTIA_KG_M2 / DECAY_S

#: The hand magnet, assumed: an upright dipole, north pole down, this far
#: above the needles.
MAGNET_MOMENT_A_M2 = 1.0
MAGNET_HEIGHT_M = 0.03

#: The disc: needles as far as this many spacings from the centre (197 on the
#: square lattice, 241 on the triangular).
DISC_RADIUS = 8.0
#: The spacing the page starts at, and its range, m.
SPACING_M = 0.025
MIN_SPACING_M = 0.025
MAX_SPACING_M = 0.08

#: The longest step, s; a frame is cut into equal steps no longer.
STEP_S = 0.004
#: The longest frame or run a call takes, s.
MAX_FRAME_S = 1.0
MAX_DURATION_S = 120.0

#: A needle "points north" within 45° of it.
NORTH_COS = math.sqrt(0.5)

#: The endless lattices are summed this many spacings out.
LATTICE_SUM_RADIUS = 100.0

#: The stir's seeds, 32-bit.
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5

Lattice = Literal["square", "triangular"]
LATTICES: tuple[Lattice, ...] = ("square", "triangular")
#: The arrangements set by hand: all to the north, rows pointing alternately
#: east and west, and a whirl round the centre.
Arrangement = Literal["north", "rows", "whirl"]
ARRANGEMENTS: tuple[Arrangement, ...] = ("north", "rows", "whirl")


def _lattice(lattice: str) -> None:
    if lattice not in LATTICES:
        raise ValueError("the lattice is square or triangular")


@dataclass(frozen=True)
class Disc:
    lattice: Lattice = "square"
    #: The distance between neighbouring pivots, m.
    spacing_m: float = SPACING_M

    def __post_init__(self) -> None:
        _lattice(self.lattice)
        if not MIN_SPACING_M <= self.spacing_m <= MAX_SPACING_M:
            raise ValueError("the needles stand 2.5 cm to 8 cm apart")


@dataclass(frozen=True)
class Magnet:
    """Where the hand holds the magnet over the disc, m from its centre (x
    east, y north)."""

    x_m: float
    y_m: float


@dataclass(frozen=True)
class Needles:
    #: Each needle's direction: its parts east and north, a unit vector.
    east: tuple[float, ...]
    north: tuple[float, ...]
    #: Each needle's spin, rad/s, anticlockwise seen from above.
    spin: tuple[float, ...]
    #: Since the stir, s.
    t: float = 0.0


@dataclass(frozen=True)
class Pairs:
    """Every pair once: ``i < j``, the unit vector from ``i`` to ``j``, and
    ``k = μ₀m/(4πr³)``, T, the scale of each one's field at the other."""

    count: int
    i: tuple[int, ...]
    j: tuple[int, ...]
    ux: tuple[float, ...]
    uy: tuple[float, ...]
    k: tuple[float, ...]
    #: Where the needles stand, m from the centre.
    x: tuple[float, ...]
    y: tuple[float, ...]


def sites(lattice: str, radius: float = DISC_RADIUS) -> tuple[tuple[float, float], ...]:
    """The pivots, in spacings from the centre, row by row from the south:
    every lattice point at most ``radius`` out."""
    _lattice(lattice)
    if not 0 <= radius <= LATTICE_SUM_RADIUS:
        raise ValueError("a disc is at most 100 spacings across its radius")
    half = math.sqrt(3) / 2
    n = int(radius) + 2
    out = []
    for row in range(-2 * n, 2 * n + 1):
        for col in range(-2 * n, 2 * n + 1):
            x, y = (float(col), float(row)) if lattice == "square" else (col + row / 2, row * half)
            if x * x + y * y <= radius * radius + 1e-9:
                out.append((x, y))
    return tuple(out)


def place(points: tuple[tuple[float, float], ...], spacing_m: float) -> Pairs:
    """Needles at ``points`` (in spacings) ``spacing_m`` apart: every pair."""
    if not points:
        raise ValueError("a disc has one needle at least")
    x = tuple(p[0] * spacing_m for p in points)
    y = tuple(p[1] * spacing_m for p in points)
    pi: list[int] = []
    pj: list[int] = []
    ux: list[float] = []
    uy: list[float] = []
    k: list[float] = []
    scale = MU0_OVER_4PI * NEEDLE_MOMENT_A_M2
    for a in range(len(points)):
        for b in range(a + 1, len(points)):
            dx = x[b] - x[a]
            dy = y[b] - y[a]
            r2 = dx * dx + dy * dy
            r = math.sqrt(r2)
            if r == 0:
                raise ValueError("two needles cannot share a pivot")
            pi.append(a)
            pj.append(b)
            ux.append(dx / r)
            uy.append(dy / r)
            k.append(scale / (r2 * r))
    return Pairs(len(points), tuple(pi), tuple(pj), tuple(ux), tuple(uy), tuple(k), x, y)


def pairs(disc: Disc) -> Pairs:
    return place(sites(disc.lattice), disc.spacing_m)


def unit_j(spacing_m: float) -> float:
    """``ε = μ₀m²/(4πa³)``, J: two needles' energy side by side, pointing
    opposite ways, is −ε."""
    return MU0_OVER_4PI * NEEDLE_MOMENT_A_M2 * NEEDLE_MOMENT_A_M2 / (spacing_m * spacing_m * spacing_m)


def neighbour_field_t(spacing_m: float) -> float:
    """``μ₀m/(4πa³)``, T: a needle's field at its neighbour beside it."""
    return MU0_OVER_4PI * NEEDLE_MOMENT_A_M2 / (spacing_m * spacing_m * spacing_m)


def earth_t() -> float:
    """The Earth's horizontal field, T (a square root, not ``hypot``, whose
    last bit the browser's may round otherwise)."""
    return math.sqrt(FIELD_EAST_T * FIELD_EAST_T + FIELD_NORTH_T * FIELD_NORTH_T)


def north_unit() -> tuple[float, float]:
    """Where a lone needle points: the horizontal field's direction (east, north)."""
    b = earth_t()
    return FIELD_EAST_T / b, FIELD_NORTH_T / b


def _uniforms(seed: int):
    """Mulberry32 from ``seed``: 32-bit integer steps, so the browser's
    ``Math.imul`` and ``>>>`` give the same numbers bit for bit."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def stir(count: int, seed: int) -> Needles:
    """``count`` needles turned every which way, at rest: each a point drawn in
    the square round the unit circle, kept if inside it, and scaled to it."""
    if not 1 <= count <= 10000:
        raise ValueError("a disc has one to 10 000 needles")
    draw = _uniforms(seed)
    east: list[float] = []
    north: list[float] = []
    while len(east) < count:
        u = 2 * next(draw) - 1
        v = 2 * next(draw) - 1
        q = u * u + v * v
        if 0 < q <= 1:
            r = math.sqrt(q)
            east.append(u / r)
            north.append(v / r)
    return Needles(tuple(east), tuple(north), (0.0,) * count)


def arranged(lattice: str, points: tuple[tuple[float, float], ...], arrangement: str) -> Needles:
    """The needles set by hand: all along the Earth's field; in rows pointing
    alternately east and west, the middle row east; or in a whirl, each across
    its radius anticlockwise (the middle one north)."""
    _lattice(lattice)
    if arrangement not in ARRANGEMENTS:
        raise ValueError("the needles are set north, in rows or in a whirl")
    ex, ny = north_unit()
    row_height = 1.0 if lattice == "square" else math.sqrt(3) / 2
    east: list[float] = []
    north: list[float] = []
    for x, y in points:
        if arrangement == "north":
            east.append(ex)
            north.append(ny)
        elif arrangement == "rows":
            east.append(1.0 if round(y / row_height) % 2 == 0 else -1.0)
            north.append(0.0)
        else:
            r = math.sqrt(x * x + y * y)
            east.append(-y / r if r > 0 else 0.0)
            north.append(x / r if r > 0 else 1.0)
    return Needles(tuple(east), tuple(north), (0.0,) * len(points))


def magnet_field_t(px: float, py: float, magnet: Magnet) -> tuple[float, float]:
    """The hand magnet's field in the needles' plane at ``(px, py)``, T: away
    from the spot under it, ``3·μ₀M·h·ρ/(4π(ρ² + h²)^{5/2})``."""
    dx = px - magnet.x_m
    dy = py - magnet.y_m
    h = MAGNET_HEIGHT_M
    d2 = dx * dx + dy * dy + h * h
    f = 3 * MU0_OVER_4PI * MAGNET_MOMENT_A_M2 * h / (d2 * d2 * math.sqrt(d2))
    return f * dx, f * dy


def fields_t(
    p: Pairs, east: list[float] | tuple[float, ...], north: list[float] | tuple[float, ...], magnet: Magnet | None
) -> tuple[list[float], list[float]]:
    """Each needle's field, T, east and north: the Earth's, the hand
    magnet's, and every other needle's, ``k·(3(n̂·u)u − n̂)`` (the same at
    both ends of a pair, as ``u`` turning round changes no sign of it)."""
    bx = [FIELD_EAST_T] * p.count
    by = [FIELD_NORTH_T] * p.count
    if magnet is not None:
        for n in range(p.count):
            fx, fy = magnet_field_t(p.x[n], p.y[n], magnet)
            bx[n] += fx
            by[n] += fy
    for a, b, ux, uy, k in zip(p.i, p.j, p.ux, p.uy, p.k, strict=True):
        ea, na, eb, nb = east[a], north[a], east[b], north[b]
        da = 3 * (ea * ux + na * uy)
        db = 3 * (eb * ux + nb * uy)
        bx[a] += k * (db * ux - eb)
        by[a] += k * (db * uy - nb)
        bx[b] += k * (da * ux - ea)
        by[b] += k * (da * uy - na)
    return bx, by


def advance(p: Pairs, needles: Needles, dt_s: float, magnet: Magnet | None = None) -> Needles:
    """The needles ``dt_s`` later, the hand magnet held where it is: the frame
    cut into equal steps of at most :data:`STEP_S`."""
    if len(needles.east) != p.count:
        raise ValueError("every needle on the disc needs a direction")
    if not 0 <= dt_s <= MAX_FRAME_S:
        raise ValueError("a frame lasts 0 to 1 s")
    if dt_s == 0:
        return needles
    steps = math.ceil(dt_s / STEP_S)
    h = dt_s / steps
    push = h / NEEDLE_INERTIA_KG_M2
    half = h * DAMPING_N_M_S / (2 * NEEDLE_INERTIA_KG_M2)
    kept = 1 - half
    brake = 1 + half
    m = NEEDLE_MOMENT_A_M2
    east, north, spin = list(needles.east), list(needles.north), list(needles.spin)
    for _ in range(steps):
        bx, by = fields_t(p, east, north, magnet)
        for n in range(p.count):
            e, q = east[n], north[n]
            w = (kept * spin[n] + push * (m * (e * by[n] - q * bx[n]))) / brake
            t = w * h / 2
            t2 = t * t
            d = 1 + t2
            east[n] = ((1 - t2) * e - 2 * t * q) / d
            north[n] = (2 * t * e + (1 - t2) * q) / d
            spin[n] = w
    return Needles(tuple(east), tuple(north), tuple(spin), needles.t + dt_s)


def mutual_eps(p: Pairs, needles: Needles, spacing_m: float) -> float:
    """The needles' energy among themselves per needle, in ``ε``: every pair's
    ``m·k·(n̂ᵢ·n̂ⱼ − 3(n̂ᵢ·u)(n̂ⱼ·u))``, summed."""
    east, north = needles.east, needles.north
    total = 0.0
    for a, b, ux, uy, k in zip(p.i, p.j, p.ux, p.uy, p.k, strict=True):
        ea, na, eb, nb = east[a], north[a], east[b], north[b]
        total += k * (ea * eb + na * nb - 3 * (ea * ux + na * uy) * (eb * ux + nb * uy))
    return total * NEEDLE_MOMENT_A_M2 / (unit_j(spacing_m) * p.count)


def earth_eps(p: Pairs, needles: Needles, spacing_m: float) -> float:
    """The needles' energy in the Earth's field per needle, in ``ε``: ``−m·B``."""
    total = 0.0
    for e, q in zip(needles.east, needles.north, strict=True):
        total -= e * FIELD_EAST_T + q * FIELD_NORTH_T
    return total * NEEDLE_MOMENT_A_M2 / (unit_j(spacing_m) * p.count)


def north_share(needles: Needles) -> float:
    """The share of needles within 45° of where a lone one points."""
    ex, ny = north_unit()
    count = sum(1 for e, q in zip(needles.east, needles.north, strict=True) if e * ex + q * ny >= NORTH_COS)
    return count / len(needles.east)


def fastest_spin(needles: Needles) -> float:
    """The fastest needle's spin, rad/s: below a tenth they are at rest to
    the eye."""
    return max(abs(w) for w in needles.spin)


# ── the endless lattices ──────────────────────────────────────────────────────

#: The two endless arrangements: rows pointing alternately one way and the
#: other (the square lattice's lowest), and all parallel (the triangular's).
Endless = Literal["rows", "parallel"]
#: Each lattice's lowest arrangement, by Batle & Ciftja.
GROUND: dict[str, Endless] = {"square": "rows", "triangular": "parallel"}


def sites_per_area(lattice: str) -> float:
    """Needles per square spacing: 1 on the square lattice, 2/√3 on the
    triangular."""
    _lattice(lattice)
    return 1.0 if lattice == "square" else 2 / math.sqrt(3)


def lattice_energy_eps(lattice: str, arrangement: str, radius: float = LATTICE_SUM_RADIUS) -> float:
    """One needle's energy per needle on the endless lattice, in ``ε``: half
    its energy with every needle within ``radius`` spacings, its own pointing
    east; for parallel needles plus the rest beyond as a smooth sheet,
    ``½·∫ρ·2πr·(−½)/r³ dr = −π·ρ/(2R)`` (the in-plane average of
    ``1 − 3cos²`` is −½). Rows pointing alternately cancel beyond it."""
    if arrangement not in ("rows", "parallel"):
        raise ValueError("the endless lattice is summed in rows or parallel")
    if not radius >= 2:
        raise ValueError("the endless lattice is summed two spacings out at least")
    row_height = 1.0 if lattice == "square" else math.sqrt(3) / 2
    total = 0.0
    for x, y in sites(lattice, radius):
        r2 = x * x + y * y
        if r2 == 0:
            continue
        r = math.sqrt(r2)
        ux = x / r
        along = 1.0 if arrangement == "parallel" or round(y / row_height) % 2 == 0 else -1.0
        total += along * (1 - 3 * ux * ux) / (r2 * r)
    total /= 2
    if arrangement == "parallel":
        total -= math.pi * sites_per_area(lattice) / (2 * radius)
    return total


def ground_eps(lattice: str) -> float:
    """The endless lattice's lowest energy per needle, in ``ε``."""
    return lattice_energy_eps(lattice, GROUND[lattice])


# ── one needle alone ──────────────────────────────────────────────────────────


def swing_s() -> float:
    """A lone needle's swing in the Earth's field, s: a damped oscillator,
    ``ω₀² = m·B/I`` and ``ζ·ω₀ = γ/(2I)``, swinging at ``ω₀·√(1 − ζ²)``."""
    w0_squared = NEEDLE_MOMENT_A_M2 * earth_t() / NEEDLE_INERTIA_KG_M2
    decay = DAMPING_N_M_S / (2 * NEEDLE_INERTIA_KG_M2)
    return 2 * math.pi / math.sqrt(w0_squared - decay * decay)


# ── the disc's arrangements against the Earth ────────────────────────────────


@dataclass(frozen=True)
class Arranged:
    #: Among themselves, per needle, in ε (the same at every spacing).
    mutual_eps: float
    #: In the Earth's field, per needle, J (the same at every spacing).
    earth_j: float


def arrangement_energy(lattice: str, arrangement: str) -> Arranged:
    """An arrangement on the page's disc: its two parts of the energy."""
    points = sites(lattice)
    p = place(points, SPACING_M)
    needles = arranged(lattice, points, arrangement)
    unit = unit_j(SPACING_M)
    return Arranged(mutual_eps(p, needles, SPACING_M), earth_eps(p, needles, SPACING_M) * unit)


def takeover_m(lattice: str, arrangement: str) -> float | None:
    """The spacing above which all north has less energy than ``arrangement``
    on the page's disc: where ``A·ε(a) + G`` of the two are equal, ``ε``
    falling as ``1/a³``. ``None`` if the arrangement never wins."""
    north = arrangement_energy(lattice, "north")
    other = arrangement_energy(lattice, arrangement)
    gain = north.mutual_eps - other.mutual_eps
    cost = other.earth_j - north.earth_j
    if gain <= 0 or cost <= 0:
        return None
    unit = cost / gain
    return (MU0_OVER_4PI * NEEDLE_MOMENT_A_M2 * NEEDLE_MOMENT_A_M2 / unit) ** (1 / 3)


# ── a run, as the page steps it ──────────────────────────────────────────────

#: A run's frame, s: the page's 60 frames a second.
FRAME_S = 1 / 60


@dataclass(frozen=True)
class CompassRun:
    t: tuple[float, ...]
    mutual_eps: tuple[float, ...]
    earth_eps: tuple[float, ...]
    north_share: tuple[float, ...]
    fastest: tuple[float, ...]
    #: Where they ended.
    end: Needles


def run(disc: Disc, seed: int, duration_s: float, hand: tuple[Magnet, float] | None = None) -> CompassRun:
    """The disc stirred from ``seed`` and let go for ``duration_s``, frame by
    frame; ``hand``: the magnet held at a place until a time, then lifted.
    Sampled every frame."""
    if not 0 < duration_s <= MAX_DURATION_S:
        raise ValueError("a run lasts more than nothing and at most two minutes")
    p = pairs(disc)
    needles = stir(p.count, seed)
    frames = round(duration_s / FRAME_S)
    t: list[float] = []
    mutual: list[float] = []
    earth: list[float] = []
    share: list[float] = []
    fastest: list[float] = []
    for frame in range(frames + 1):
        t.append(needles.t)
        mutual.append(mutual_eps(p, needles, disc.spacing_m))
        earth.append(earth_eps(p, needles, disc.spacing_m))
        share.append(north_share(needles))
        fastest.append(fastest_spin(needles))
        if frame < frames:
            magnet = hand[0] if hand is not None and needles.t < hand[1] else None
            needles = advance(p, needles, FRAME_S, magnet)
    return CompassRun(tuple(t), tuple(mutual), tuple(earth), tuple(share), tuple(fastest), needles)


# ── what the page shows of a disc ────────────────────────────────────────────


@dataclass(frozen=True)
class CompassFigures:
    needles: int
    #: μ₀m/(4πa³) and the Earth's horizontal field, µT, and the Earth's over it.
    neighbour_ut: float
    earth_ut: float
    earth_share: float
    #: ε, µJ.
    unit_uj: float
    #: A lone needle's swing in the Earth's field, s.
    swing_s: float
    #: The endless lattice's lowest, in ε.
    ground_eps: float
    #: On this disc, among themselves, in ε.
    north_eps: float
    rows_eps: float
    whirl_eps: float
    #: Where all north takes over from the rows and from the whirl, cm.
    rows_takeover_cm: float | None
    whirl_takeover_cm: float | None


def figures(disc: Disc) -> CompassFigures:
    neighbour = neighbour_field_t(disc.spacing_m)
    rows = takeover_m(disc.lattice, "rows")
    whirl = takeover_m(disc.lattice, "whirl")
    return CompassFigures(
        needles=len(sites(disc.lattice)),
        neighbour_ut=neighbour * 1e6,
        earth_ut=earth_t() * 1e6,
        earth_share=earth_t() / neighbour,
        unit_uj=unit_j(disc.spacing_m) * 1e6,
        swing_s=swing_s(),
        ground_eps=ground_eps(disc.lattice),
        north_eps=arrangement_energy(disc.lattice, "north").mutual_eps,
        rows_eps=arrangement_energy(disc.lattice, "rows").mutual_eps,
        whirl_eps=arrangement_energy(disc.lattice, "whirl").mutual_eps,
        rows_takeover_cm=None if rows is None else rows * 100,
        whirl_takeover_cm=None if whirl is None else whirl * 100,
    )
