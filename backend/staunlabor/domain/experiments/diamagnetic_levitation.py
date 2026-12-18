"""Floating over graphite: a small magnet cube in a clear box with a graphite
floor, under a large ring magnet. Too far from the ring the cube lies on the
floor; brought nearer, the ring's pull lifts it a little off the floor, where
the graphite's weak push holds it; nearer still it shoots up and sticks to the
lid. How wide is the window of the ring's heights in which it floats?

**Earnshaw** (1842; as Simon, Heflinger & Geim, *Am. J. Phys.* 69, 702,
2001, §§II and IV, and Berry & Geim, *Eur. J. Phys.* 18, 307, 1997, §1, put
it): a magnet held by fixed magnets and gravity alone has no stable rest. The
cube turns along the ring's field, so its energy is ``U = −M·B + m·g·z``
(Simon et al.'s eq. 4), ``B`` the field's magnitude; where the pull balances
the weight and the field holds the cube sideways (``B″ > B′²/2B``), ``B″`` is
positive and the balance is unstable upwards: a little higher, the pull wins;
a little lower, the weight.

**The graphite.** A diamagnet of relative permeability ``μ = 1 + χ`` mirrors a
magnet as an image ``(μ − 1)/(μ + 1) ≈ χ/2`` as strong (their eq. 17), reversed
for ``χ < 0``: the floor pushes the cube up with the force between two coaxial
dipoles ``M`` and ``|χ|·M/2`` a distance ``D = 2a`` apart, ``a`` the cube's
middle over the floor,

    F_f = 3μ₀M²|χ|/(4π·D⁴)        (their eq. 20, one slab),

and that push stiffens as the cube comes down, ``k_f = 6μ₀M²|χ|/(π·D⁵)`` (their
eq. 21, ``∂F/∂d·z`` for one slab below). Near the floor ``k_f`` beats the ring's
instability ``M·B″`` and the cube floats; ``a⁵`` lower in the denominator, it
loses within a few millimetres.

**The ring** (Simon et al.'s eq. 34, a uniformly magnetised cylinder as a
surface current; a ring is a second, opposite one at its hole): on its axis, a
distance ``H`` below its face,

    B = B_r/2·[g_o(H + l) − g_o(H) − g_i(H + l) + g_i(H)],   g(x) = x/√(x² + R²),

and its gradient and curvature in closed form from ``g′ = R²/(x² + R²)^{3/2}``,
``g″ = −3R²·x/(x² + R²)^{5/2}``. The cube is a point dipole ``M = B_r·s³/μ₀``
at its middle, of mass ``ρ·s³``.

**The cube's rest** (:func:`rest`), for the ring's face a height ``h`` over the
floor: the net force up ``F(a) = −M·B′(h − a) + F_f(a) − m·g``. Its slope
``dF/da = −k_v`` with ``k_v = k_f(a) − M·B″(h − a)`` (the vertical stiffness,
Simon et al.'s ``2K_v`` for one slab) falls as the cube rises, so ``F`` falls to
a turning point and rises after it. The cube lies if ``F ≤ 0`` on the floor,
floats where ``F`` crosses naught before the turning point, and otherwise
shoots up to the lid. Above the turning point stands the other balance, the
hump (:func:`hump_m`): pushed over it, the cube shoots up. Stuck to the lid it
stays while the pull there holds it, ``F(lid) ≥ 0``: it falls back only once
the ring is raised well above where it jumped.

**The window** (:func:`window`): from the ring's height where the cube lifts
off the floor (``F = 0`` resting on it) down to the fold where the rest and
the turning point meet (``F = 0`` and ``k_v = 0``). Both by halving, the fold
along the curve of rests ``h(a) = a + H(a)``, ``H(a)`` where the pull is
``m·g − F_f(a)``: its slope is ``−k_v/(M·B″)``, so its lowest point is the fold.
Sideways (their eq. 14 with no ``C_r``: a plane floor gives none),
``k_h = M/2·(B″ − B′²/2B)``. The bounces ``√(k/m)/2π`` (their eqs. 46, 51).

**The frog** (Berry & Geim's eq. 4): a diamagnet floats by itself where
``B·B′ = μ₀ρg/|χ|``, 1400 T²/m for water; the ring gives the floating cube some
ten million times less.

The ring, the cube and the box are assumed, as no exhibit's build is
published: a ferrite ring 100 mm across with a 40 mm hole, 20 mm thick, of
remanence 0.32 T (Simon et al.'s ceramic ring of Fig. 5 has 3200 G); a
neodymium cube of 1.3 T (as the site's other magnets), 7500 kg/m³ (Cheng et
al., *Micromachines* 12, 982, 2021, Table 1), 5 mm by default; a box 20 mm
high inside. The floors' susceptibilities are Simon et al.'s Table I.

**What it leaves out.** The cube's size against the floor (a point dipole and
its image: Simon et al. find this "quite good" when a magnet is as long as it
is wide, worse for flat ones, where their image ribbon currents, eq. 39, are
needed); the plate's finite thickness and width and its anisotropy (one
susceptibility, across the layers); the walls of the box; the ring's field off
its axis beyond the second order; the cube's tilt; how the cube moves between
rests (the page shows where it comes to rest, not how).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: The magnetic constant, N/A² (CODATA 2022).
MU0 = 1.25663706127e-6

#: The ring (assumed): remanence T, outer and inner radius m, thickness m.
RING_REMANENCE_T = 0.32
RING_OUTER_M = 0.050
RING_INNER_M = 0.020
RING_THICK_M = 0.020

#: The cube (assumed): remanence T, density kg/m³.
CUBE_REMANENCE_T = 1.3
CUBE_DENSITY_KG_M3 = 7500.0

#: The box's height inside, m: the lid a stuck cube clings to.
BOX_M = 0.020

Floor = Literal["pyrolytic", "bismuth", "edge", "none"]
#: The floors' −χ (Simon et al., Table I, ×10⁻⁶): pyrolytic graphite across its
#: layers 450, bismuth 170, pyrolytic graphite along its layers 85 (a plate cut
#: with its layers on edge), and a floor with no diamagnetism.
FLOORS: dict[str, float] = {"pyrolytic": 450e-6, "bismuth": 170e-6, "edge": 85e-6, "none": 0.0}
#: Water's −χ (Berry & Geim's and Simon et al.'s 8.8·10⁻⁶) and density, kg/m³.
WATER_CHI = 8.8e-6
WATER_DENSITY_KG_M3 = 1000.0

#: The page's ranges: the cube's edge, m; the ring's face over the floor, m:
#: from 90 mm the cube stays beyond where the ring's ``B″`` is largest (64 mm
#: below it), so the vertical stiffness falls all the way up the box.
EDGE_MIN_M, EDGE_MAX_M = 0.003, 0.010
RING_LOW_M, RING_HIGH_M = 0.090, 0.200
#: Where the page starts the ring: the cube lies.
START_RING_M = 0.160

#: Halvings of a bracket: past a double's last bit from any the page asks.
HALVINGS = 64
#: How far below the ring a balance is sought, m: the pull is a millionth of a
#: 3 mm cube's weight there.
FAR_M = 2.0

State = Literal["lies", "floats", "sticks"]


@dataclass(frozen=True)
class Levitator:
    """The page's exhibit: the cube's edge, m, and the floor."""

    edge_m: float = 0.005
    floor: str = "pyrolytic"

    def __post_init__(self) -> None:
        if not EDGE_MIN_M <= self.edge_m <= EDGE_MAX_M:
            raise ValueError("a cube of 3 to 10 mm")
        if self.floor not in FLOORS:
            raise ValueError("a floor of pyrolytic graphite, bismuth, graphite on edge or none")


def _checked_ring(ring_m: float) -> None:
    if not RING_LOW_M <= ring_m <= RING_HIGH_M:
        raise ValueError("the ring 90 to 200 mm over the floor")


# ── the ring's field on its axis ─────────────────────────────────────────────


def _g(x: float, r: float) -> float:
    return x / math.sqrt(x * x + r * r)


def _g1(x: float, r: float) -> float:
    return r * r / (x * x + r * r) ** 1.5


def _g2(x: float, r: float) -> float:
    return -3 * r * r * x / (x * x + r * r) ** 2.5


def _ring(below_m: float, part) -> float:
    if below_m <= 0:
        raise ValueError("a point below the ring's face")
    top = below_m + RING_THICK_M
    outer = part(top, RING_OUTER_M) - part(below_m, RING_OUTER_M)
    inner = part(top, RING_INNER_M) - part(below_m, RING_INNER_M)
    return RING_REMANENCE_T / 2 * (outer - inner)


def field_t(below_m: float) -> float:
    """The ring's field on its axis ``below_m`` under its face, T (Simon et
    al.'s eq. 34, the hole an opposite cylinder): positive away from the ring
    far out, reversed near its face, where the hole's own field wins."""
    return _ring(below_m, _g)


def gradient_t_m(below_m: float) -> float:
    """``dB/dH``, T/m, ``H`` down from the ring's face: negative where the field
    weakens away from the ring, as below its strongest point."""
    return _ring(below_m, _g1)


def curvature_t_m2(below_m: float) -> float:
    """``d²B/dH²``, T/m²: positive beyond the field's inflection point."""
    return _ring(below_m, _g2)


# ── the cube ─────────────────────────────────────────────────────────────────


def moment_a_m2(edge_m: float) -> float:
    """``M = B_r·s³/μ₀``, A·m²."""
    if edge_m <= 0:
        raise ValueError("a cube of some size")
    return CUBE_REMANENCE_T * edge_m**3 / MU0


def mass_kg(edge_m: float) -> float:
    if edge_m <= 0:
        raise ValueError("a cube of some size")
    return CUBE_DENSITY_KG_M3 * edge_m**3


def floor_push_n(moment: float, height_m: float, chi: float) -> float:
    """The floor's push on a dipole ``height_m`` over it, N: its image,
    ``|χ|/2`` as strong and reversed, ``D = 2a`` away (Simon et al.'s eq. 20)."""
    if height_m <= 0 or chi < 0:
        raise ValueError("a cube over the floor and a diamagnet's −χ")
    d = 2 * height_m
    return 3 * MU0 * moment * moment * chi / (4 * math.pi * d**4)


def floor_stiffness_n_m(moment: float, height_m: float, chi: float) -> float:
    """``k_f = −dF_f/da = 6μ₀M²|χ|/(π·D⁵)``, N/m (Simon et al.'s eq. 21)."""
    if height_m <= 0 or chi < 0:
        raise ValueError("a cube over the floor and a diamagnet's −χ")
    d = 2 * height_m
    return 6 * MU0 * moment * moment * chi / (math.pi * d**5)


def pull_n(moment: float, below_m: float) -> float:
    """The ring's pull up on the cube turned along its field, ``−M·dB/dH``, N."""
    return -moment * gradient_t_m(below_m)


@dataclass(frozen=True)
class _Cube:
    """What every force needs, worked out once: the cube's moment, weight,
    half edge, highest middle (at the lid) and the floor's −χ."""

    moment: float
    weight_n: float
    half_m: float
    lid_m: float
    chi: float


def _cube(lev: Levitator) -> _Cube:
    half = lev.edge_m / 2
    return _Cube(moment_a_m2(lev.edge_m), mass_kg(lev.edge_m) * G, half, BOX_M - half, FLOORS[lev.floor])


def _net_n(c: _Cube, ring_m: float, height_m: float) -> float:
    """Up, N: the pull, the floor's push, less the weight."""
    return pull_n(c.moment, ring_m - height_m) + floor_push_n(c.moment, height_m, c.chi) - c.weight_n


def _vertical_n_m(c: _Cube, ring_m: float, height_m: float) -> float:
    """``k_v = k_f − M·B″``, N/m: ``−dF/da``."""
    return floor_stiffness_n_m(c.moment, height_m, c.chi) - c.moment * curvature_t_m2(ring_m - height_m)


def _halve(holds, low: float, high: float) -> float:
    """Where ``holds`` stops holding between ``low`` (where it holds) and ``high``."""
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if holds(mid):
            low = mid
        else:
            high = mid
    return (low + high) / 2


def turning_m(lev: Levitator, ring_m: float) -> float | None:
    """The cube's middle where ``k_v = 0`` and the net force turns from falling
    to rising, m over the floor; none if it never turns in the box (no floor:
    it only rises; a floor strong to the lid: it only falls)."""
    _checked_ring(ring_m)
    c = _cube(lev)
    if _vertical_n_m(c, ring_m, c.half_m) <= 0 or _vertical_n_m(c, ring_m, c.lid_m) >= 0:
        return None
    return _halve(lambda a: _vertical_n_m(c, ring_m, a) > 0, c.half_m, c.lid_m)


@dataclass(frozen=True)
class Rest:
    """Where the cube comes to rest: lying on the floor, floating, or stuck to
    the lid; its middle over the floor, m."""

    state: State
    height_m: float


def rest(lev: Levitator, ring_m: float, stuck: bool = False) -> Rest:
    """The cube's rest under the ring ``ring_m`` over the floor; ``stuck`` if it
    clings to the lid now, which holds while the pull there wins."""
    _checked_ring(ring_m)
    c = _cube(lev)
    if stuck and _net_n(c, ring_m, c.lid_m) >= 0:
        return Rest("sticks", c.lid_m)
    if _net_n(c, ring_m, c.half_m) <= 0:
        return Rest("lies", c.half_m)
    turn = turning_m(lev, ring_m)
    top = c.lid_m if turn is None else turn
    if _net_n(c, ring_m, top) >= 0:
        return Rest("sticks", c.lid_m)
    return Rest("floats", _halve(lambda a: _net_n(c, ring_m, a) > 0, c.half_m, top))


def hump_m(lev: Levitator, ring_m: float) -> float | None:
    """The unstable balance above the turning point (with no floor, the only
    one), m over the floor: pushed above it, the cube shoots up to the lid;
    none if the net force does not cross naught there in the box."""
    _checked_ring(ring_m)
    c = _cube(lev)
    turn = turning_m(lev, ring_m)
    start = c.half_m if turn is None else turn
    if not _net_n(c, ring_m, start) < 0 < _net_n(c, ring_m, c.lid_m):
        return None
    return _halve(lambda a: _net_n(c, ring_m, a) < 0, start, c.lid_m)


# ── the window ───────────────────────────────────────────────────────────────


def _inflection_m() -> float:
    """Beyond its strongest point the ring's field turns from bending down to
    bending up: the first ``H`` past the field's top where ``B″ > 0``, m.
    Beyond it the pull only falls with ``H``, so a balance there is unique."""
    top = _halve(lambda h: gradient_t_m(h) > 0, 1e-6, FAR_M)
    return _halve(lambda h: curvature_t_m2(h) < 0, top, FAR_M)


#: Beyond this the pull ``−M·B′`` falls monotonically with the distance, m.
INFLECTION_M = _inflection_m()


def below_for_pull_m(moment: float, pull: float) -> float | None:
    """Where under the ring (beyond its inflection) it pulls ``pull`` N, m; none
    if it pulls less even at the inflection."""
    if pull <= 0:
        raise ValueError("a pull up of some size")
    if pull_n(moment, INFLECTION_M) < pull:
        return None
    return _halve(lambda h: pull_n(moment, h) > pull, INFLECTION_M, FAR_M)


def _ring_for_rest_m(c: _Cube, height_m: float) -> float | None:
    """The ring's height for which ``height_m`` is a balance: ``h = a + H(a)``."""
    need = c.weight_n - floor_push_n(c.moment, height_m, c.chi)
    if need <= 0:
        return None
    below = below_for_pull_m(c.moment, need)
    return None if below is None else height_m + below


@dataclass(frozen=True)
class Window:
    """The ring's heights in which the cube floats: from ``jump_m`` (lower and
    it shoots up) to ``lift_m`` (higher and it lies), m; the highest the cube's
    middle gets, m; the ring's height above which a stuck cube falls, m."""

    lift_m: float
    jump_m: float
    top_m: float
    release_m: float

    @property
    def width_m(self) -> float:
        return self.lift_m - self.jump_m


def window(lev: Levitator) -> Window:
    """Where the cube lifts off, where it jumps, how high it floats, and where
    a stuck cube lets go: by halving the pull's distance, and the fold along
    the curve of rests, where ``k_v`` turns naught."""
    c = _cube(lev)
    lift = _ring_for_rest_m(c, c.half_m)
    release = _ring_for_rest_m(c, c.lid_m)
    if lift is None or release is None:
        raise ValueError("a cube the ring can lift")

    def stiff(a: float) -> bool:
        ring = _ring_for_rest_m(c, a)
        return ring is not None and _vertical_n_m(c, ring, a) > 0

    if not stiff(c.half_m):
        return Window(lift, lift, c.half_m, release)
    top = _halve(stiff, c.half_m, c.lid_m)
    jump = _ring_for_rest_m(c, top)
    if jump is None:
        raise ValueError("a cube the ring can lift")
    return Window(lift, jump, top, release)


# ── what the page states ─────────────────────────────────────────────────────


def sideways_n_m(moment: float, below_m: float) -> float:
    """``k_h = M/2·(B″ − B′²/2B)``, N/m: Simon et al.'s ``2K_h`` with no
    ``C_r``, a plane floor holding nothing sideways."""
    b = field_t(below_m)
    if b <= 0:
        raise ValueError("beyond where the ring's field turns")
    return moment / 2 * (curvature_t_m2(below_m) - gradient_t_m(below_m) ** 2 / (2 * b))


def bounce_hz(stiffness: float, mass: float) -> float:
    """``√(k/m)/2π``, Hz; naught where nothing holds."""
    if mass <= 0:
        raise ValueError("a cube of some mass")
    return math.sqrt(max(stiffness, 0.0) / mass) / (2 * math.pi)


def levitation_product_t2_m(density_kg_m3: float, chi: float) -> float:
    """``B·B′ = μ₀ρg/|χ|``, T²/m: what floats a diamagnet by itself (Berry &
    Geim's eq. 4)."""
    if density_kg_m3 <= 0 or chi <= 0:
        raise ValueError("a diamagnet of some density and −χ")
    return MU0 * density_kg_m3 * G / chi


@dataclass(frozen=True)
class GraphiteFigures:
    """What the page states of the cube under the ring: its rest and the gap
    under it, m; the ring's pull, the floor's push and the weight, N; the field
    at the cube, T, and ``B·|B′|``, T²/m; the stiffnesses up and sideways, N/m,
    and their bounces, Hz (floating only)."""

    state: State
    height_m: float
    gap_m: float
    pull_n: float
    push_n: float
    weight_n: float
    field_t: float
    product_t2_m: float
    vertical_n_m: float | None
    sideways_n_m: float | None
    vertical_hz: float | None
    sideways_hz: float | None


def figures(lev: Levitator, ring_m: float, stuck: bool = False) -> GraphiteFigures:
    c = _cube(lev)
    r = rest(lev, ring_m, stuck)
    below = ring_m - r.height_m
    floats = r.state == "floats"
    kv = _vertical_n_m(c, ring_m, r.height_m) if floats else None
    kh = sideways_n_m(c.moment, below) if floats else None
    mass = mass_kg(lev.edge_m)
    return GraphiteFigures(
        state=r.state,
        height_m=r.height_m,
        gap_m=r.height_m - c.half_m,
        pull_n=pull_n(c.moment, below),
        push_n=floor_push_n(c.moment, r.height_m, c.chi),
        weight_n=c.weight_n,
        field_t=field_t(below),
        product_t2_m=field_t(below) * abs(gradient_t_m(below)),
        vertical_n_m=kv,
        sideways_n_m=kh,
        vertical_hz=None if kv is None else bounce_hz(kv, mass),
        sideways_hz=None if kh is None else bounce_hz(kh, mass),
    )
