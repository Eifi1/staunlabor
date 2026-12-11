"""Leonardo's bridge: equal wooden sticks, woven so that each rests on two and
carries one, span a gap and carry a walker without nail, rope or notch.

The exhibit's bridge is laid as Leonardo da Vinci drew it in the Codex
Atlanticus (folio 69 recto): pairs of long sticks along the bridge and single
sticks across it. Each pair rests at both ends on a crossbar beneath it and
holds a crossbar on its middle; that crossbar carries the ends of the next
pairs, and so on (Aummonier et al., *C. R. Mécanique* 353, 2025, §2.1: "the
transversal beams are supposed to be crossing the longitudinal beams at their
centers"). The two outermost pairs rest on a stick lying on each bank.

**The shape** (:func:`geometry`). Seen from the side, a crossbar is a circle
and a pair a strip, all ``d`` thick. Where two touch, their middles lie ``d``
apart. A pair lies under its own crossbar and on the two at its ends, so its
ends stand ``2·d`` higher, against the crossbars, than its middle does: the
line of pairs bends by the same angle ``θ`` at every crossbar, and the
crossbars lie on a circle (Humenberger's "Eckpunkte … am Kreis"). With the
pair's two end contacts ``ℓ`` apart (its length less one thickness at each
end, where it reaches past the crossbar it rests on),

    R·(1 − cos θ) = 2·d   and   2·R·sin θ = ℓ   →   tan(θ/2) = 4·d/ℓ.

The thicker the sticks for their length, the steeper the arch; were they
without thickness, it would lie flat (Aummonier et al., §1). ``n`` crossbars
and the two bank sticks span ``(n + 1)·θ`` of the circle; past a half circle
the arch would curl in under its own feet, so the bridge stops there
(:func:`most_crossbars`).

**The forces** (:func:`forces`). Every stick is rigid. Where two touch they
push square to the long stick (``N``) and may rub along it (``F``), so each
contact has two unknowns: ``6·n`` for ``n`` crossbars. A crossbar lies flat on
its pair's middle and does not roll: the push under it may stand a little off
the middle (``seat_shift_m``), one more unknown each, ``7·n``. Each pair and
each crossbar must balance (along, across, and turning: three equations
each), ``6·n`` in all: the bridge is held in more ways than statics alone can
choose between. Of those ways the engine takes the one that rubs least, the
smallest sum of ``F²``: the state of least work were the contacts stiff across
and a little soft along the sticks (Menabrea's principle). For a flat bridge
this needs no friction at all and gives Aummonier et al.'s lever chain
exactly: with the load on the middle crossbar, ``C = F·(n + 1)/4`` under it;
the curve adds the friction it needs.

A round crossbar could roll instead (``docs/experiments.md`` says what that
model gave); built bridges lay flat or notched crossbars, and the engine's do
not roll.

**The walker** stands on the crossbars, the bridge's rungs, with the weight
shared between the two at either side by the lever rule; the sticks' own
weight acts at their middles.

**Whether it holds.** At each contact the friction needed is ``|F|/N``,
against wood on wood's static friction: 0.25 to 0.62 dry, 0.2 wet (the
"Friction" table of Wikipedia). A contact that would have to pull (``N ≤ 0``)
means the bridge comes apart.

**What it leaves out.** The width: the bridge is drawn and solved from the
side, each pair as one stick and every crossing of a pair counted half; its
sideways tilt and twist. The flat seat's own shape (the contacts stay those
of round sticks); the sticks bending, the wood crushing where they press; the
bank sticks giving way; a contact slipping and what the bridge does next (the
engine only says where friction falls short). Statics alone cannot pick the
state of the forces; the least-rubbing one is a choice, if the likeliest.
Whether the real bridge finds it depends on how it was laid.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: A light softwood's density, kg/m³; 0 makes the sticks weightless.
WOOD_KG_M3 = 500.0
#: How far a long stick reaches past the crossbar it rests on, in thicknesses.
OVERHANG = 1.0
#: The bounds: two crossbars at the least (six sticks), sticks from a kit's to
#: a scout's, at least ten times as long as thick.
FEWEST_CROSSBARS = 2
MOST_CROSSBARS = 16
SHORTEST_M = 0.2
LONGEST_M = 4.0
THINNEST_M = 0.005
THICKEST_M = 0.15
SLENDER = 10.0
DENSEST_KG_M3 = 1200.0
HEAVIEST_WALKER_KG = 150.0
#: Static friction, wood on wood: dry and clean from rough to smooth, and wet
#: (Wikipedia, "Friction", the table of coefficients).
GRIP_DRY = (0.25, 0.62)
GRIP_WET = 0.2
#: What the needed friction means: held even by smooth dry wood, held by rough
#: dry wood, slipping on any, or a contact that would have to pull.
VERDICTS = ("smooth", "rough", "slips", "apart")


def _stick(length_m: float, thickness_m: float) -> None:
    if not SHORTEST_M <= length_m <= LONGEST_M:
        raise ValueError(f"a stick is between {SHORTEST_M:g} and {LONGEST_M:g} m long")
    if not THINNEST_M <= thickness_m <= THICKEST_M:
        raise ValueError(f"a stick is between {THINNEST_M:g} and {THICKEST_M:g} m thick")
    # A hair of slack: the page's thickest stick is its length over SLENDER,
    # which times SLENDER may come back an ulp over the length.
    if thickness_m * SLENDER > length_m * (1 + 1e-12):
        raise ValueError(f"a stick is at least {SLENDER:g} times as long as thick")


def reach_m(length_m: float, thickness_m: float) -> float:
    """``ℓ``: between a long stick's two end contacts, its length less the
    overhang at each end."""
    _stick(length_m, thickness_m)
    return length_m - 2 * OVERHANG * thickness_m


def kink_rad(length_m: float, thickness_m: float) -> float:
    """``θ = 2·arctan(4·d/ℓ)``: the bend at every crossbar."""
    return 2 * math.atan(4 * thickness_m / reach_m(length_m, thickness_m))


def most_crossbars(length_m: float, thickness_m: float) -> int:
    """The most crossbars before the arch passes a half circle:
    ``(n + 1)·θ ≤ π``, and at most :data:`MOST_CROSSBARS`."""
    return min(MOST_CROSSBARS, math.floor(math.pi / kink_rad(length_m, thickness_m)) - 1)


@dataclass(frozen=True)
class Bridge:
    #: ``n``: the sticks across; as many pairs lie along, ``3·n`` sticks in all.
    crossbars: int = 4
    length_m: float = 2.0
    thickness_m: float = 0.08
    wood_kg_m3: float = WOOD_KG_M3
    walker_kg: float = 70.0
    #: Where the walker stands: −1 over the left bank's stick, 0 in the
    #: middle, 1 over the right one's.
    walker_at: float = 0.0

    def __post_init__(self) -> None:
        if isinstance(self.crossbars, bool) or not isinstance(self.crossbars, int):
            raise ValueError("the crossbars are a whole number")
        if not FEWEST_CROSSBARS <= self.crossbars <= MOST_CROSSBARS:
            raise ValueError(f"a bridge has {FEWEST_CROSSBARS} to {MOST_CROSSBARS} crossbars")
        _stick(self.length_m, self.thickness_m)
        if self.crossbars > most_crossbars(self.length_m, self.thickness_m):
            raise ValueError("past a half circle the arch would curl in under its own feet")
        if not 0 <= self.wood_kg_m3 <= DENSEST_KG_M3:
            raise ValueError(f"the wood weighs 0 to {DENSEST_KG_M3:g} kg/m³")
        if not 0 <= self.walker_kg <= HEAVIEST_WALKER_KG:
            raise ValueError(f"the walker weighs 0 to {HEAVIEST_WALKER_KG:g} kg")
        if not -1 <= self.walker_at <= 1:
            raise ValueError("the walker stands between the two banks")


def stick_kg(b: Bridge) -> float:
    """One stick: ``ρ·π·(d/2)²·L``."""
    return b.wood_kg_m3 * math.pi * (b.thickness_m / 2) ** 2 * b.length_m


@dataclass(frozen=True)
class Contact:
    """Where a crossbar ``crossbar`` (0 and ``n + 1``: the banks' sticks)
    touches the pair ``stick`` (1 to ``n``): on its middle, the crossbar on
    top, or at one of its ends, the pair on top."""

    crossbar: int
    stick: int
    middle: bool


def contacts(crossbars: int) -> tuple[Contact, ...]:
    """Every contact, pair by pair: its left end, its middle, its right end."""
    return tuple(
        Contact(crossbar=j, stick=k, middle=j == k) for k in range(1, crossbars + 1) for j in (k - 1, k, k + 1)
    )


@dataclass(frozen=True)
class Geometry:
    #: ``θ``, the bend at every crossbar.
    kink_rad: float
    #: ``R``: the circle the crossbars' middles lie on.
    radius_m: float
    #: ``ℓ``.
    reach_m: float
    #: The crossbars' middles, 0 to ``n + 1``, the banks' sticks first and
    #: last; the ground under the banks' sticks at height 0, the bridge's
    #: middle at 0 across.
    crossbars_x_m: tuple[float, ...]
    crossbars_y_m: tuple[float, ...]
    #: Each pair's middle (on its axis), 1 to ``n``, and its slope, rising to
    #: the right above 0.
    sticks_x_m: tuple[float, ...]
    sticks_y_m: tuple[float, ...]
    sticks_slope_rad: tuple[float, ...]
    #: Every contact's point, in the order of :func:`contacts`.
    contacts_x_m: tuple[float, ...]
    contacts_y_m: tuple[float, ...]
    #: Between the middles of the two banks' sticks: ``2·R·sin((n + 1)·θ/2)``.
    span_m: float
    #: The bridge's top over the ground on the banks.
    height_m: float
    #: Where the walker stands, across.
    walker_x_m: float
    #: All the sticks, ``3·n``, and one's mass.
    sticks: int
    stick_kg: float


def _units(phi: float) -> tuple[tuple[float, float], tuple[float, float]]:
    """A pair's way out from the circle's middle (``e``, square to it) and
    along it, rightwards (``t``), for a pair square to the radius at ``φ``."""
    return (math.sin(phi), math.cos(phi)), (math.cos(phi), -math.sin(phi))


def geometry(b: Bridge) -> Geometry:
    n, d = b.crossbars, b.thickness_m
    theta = kink_rad(b.length_m, d)
    reach = reach_m(b.length_m, d)
    radius = reach / (2 * math.sin(theta))
    phis = [(j - (n + 1) / 2) * theta for j in range(n + 2)]
    # The banks' sticks lie on the ground: their middles half a thickness up.
    y0 = d / 2 - radius * math.cos(phis[0])
    cx = [radius * math.sin(p) for p in phis]
    cy = [y0 + radius * math.cos(p) for p in phis]
    sx, sy, slope = [], [], []
    tops = [cy[j] + d / 2 for j in range(1, n + 1)]
    for k in range(1, n + 1):
        (ex, ey), (tx, ty) = _units(phis[k])
        ox, oy = cx[k] - d * ex, cy[k] - d * ey
        sx.append(ox)
        sy.append(oy)
        slope.append(-phis[k])
        tops += [oy + s * b.length_m / 2 * ty + d / 2 * ey for s in (-1, 1)]
    px, py = [], []
    for c in contacts(n):
        (ex, ey), (tx, ty) = _units(phis[c.stick])
        ox, oy = sx[c.stick - 1], sy[c.stick - 1]
        along = (cx[c.crossbar] - ox) * tx + (cy[c.crossbar] - oy) * ty
        up = d / 2 if c.middle else -d / 2
        px.append(ox + along * tx + up * ex)
        py.append(oy + along * ty + up * ey)
    return Geometry(
        kink_rad=theta,
        radius_m=radius,
        reach_m=reach,
        crossbars_x_m=tuple(cx),
        crossbars_y_m=tuple(cy),
        sticks_x_m=tuple(sx),
        sticks_y_m=tuple(sy),
        sticks_slope_rad=tuple(slope),
        contacts_x_m=tuple(px),
        contacts_y_m=tuple(py),
        span_m=cx[-1] - cx[0],
        height_m=max(tops),
        walker_x_m=b.walker_at * cx[-1],
        sticks=3 * n,
        stick_kg=stick_kg(b),
    )


def walker_shares_n(b: Bridge, g: Geometry) -> tuple[float, ...]:
    """The walker's weight on each crossbar, 0 to ``n + 1``: shared between
    the two either side by the lever rule."""
    weight = b.walker_kg * G
    xs = g.crossbars_x_m
    shares = [0.0] * len(xs)
    x = min(max(g.walker_x_m, xs[0]), xs[-1])
    j = 0
    while j < len(xs) - 2 and x > xs[j + 1]:
        j += 1
    f = (x - xs[j]) / (xs[j + 1] - xs[j])
    shares[j] += weight * (1 - f)
    shares[j + 1] += weight * f
    return tuple(shares)


def _solve(matrix: list[list[float]], rhs: list[float]) -> list[float]:
    """Gaussian elimination with partial pivoting, the first largest pivot."""
    size = len(rhs)
    a = [[*row, rhs[i]] for i, row in enumerate(matrix)]
    for col in range(size):
        best = col
        for r in range(col + 1, size):
            if abs(a[r][col]) > abs(a[best][col]):
                best = r
        if a[best][col] == 0:
            raise ValueError("the bridge's equations have no single answer")
        a[col], a[best] = a[best], a[col]
        pivot = a[col]
        for r in range(col + 1, size):
            factor = a[r][col] / pivot[col]
            if factor != 0:
                row = a[r]
                for q in range(col, size + 1):
                    row[q] -= factor * pivot[q]
    out = [0.0] * size
    for r in range(size - 1, -1, -1):
        total = a[r][size]
        for q in range(r + 1, size):
            total -= a[r][q] * out[q]
        out[r] = total / a[r][r]
    return out


@dataclass(frozen=True)
class Forces:
    #: At each contact (:func:`contacts`), per crossing of one stick of the
    #: pair: square to the long stick, pressing, and along it, signed
    #: rightwards on the long stick.
    normal_n: tuple[float, ...]
    friction_n: tuple[float, ...]
    #: Under each crossbar, 1 to ``n``: how far along its pair the push it
    #: sits on stands from the middle, so that the crossbar does not turn.
    seat_shift_m: tuple[float, ...]
    #: The walker's weight on each crossbar, 0 to ``n + 1``.
    walker_n: tuple[float, ...]
    #: What each bank's stick takes: down (the walker's share on it included),
    #: which statics fixes, and across, outward from the gap above 0, which
    #: depends on the least-friction choice (:func:`forces`).
    left_push_n: float
    left_thrust_n: float
    right_push_n: float
    right_thrust_n: float
    #: The most ``|F|/N`` any contact needs; infinite where one would pull.
    needed_grip: float
    verdict: str


def balance(b: Bridge) -> tuple[list[list[float]], list[float]]:
    """The ``6·n`` equations of balance, ``rows·x = rhs``, over the ``7·n``
    unknowns ``x``: for each contact (:func:`contacts`) the push square to the
    long stick and the friction along it, both for the pair (two sticks), then
    each crossbar's turning moment on its seat. Every state that balances
    solves them; they do not choose among those states (:func:`forces` does)."""
    g = geometry(b)
    n, d = b.crossbars, b.thickness_m
    cs = contacts(n)
    phis = [(j - (n + 1) / 2) * g.kink_rad for j in range(n + 2)]
    pairs = 2 * len(cs)
    unknowns = pairs + n
    rows: list[list[float]] = []
    rhs: list[float] = []
    stick_weight = stick_kg(b) * G
    walker = walker_shares_n(b, g)
    # Each pair: along x, along y, turning about its middle.
    for k in range(1, n + 1):
        (ex, ey), (tx, ty) = _units(phis[k])
        ox, oy = g.sticks_x_m[k - 1], g.sticks_y_m[k - 1]
        fx, fy, turn = [0.0] * unknowns, [0.0] * unknowns, [0.0] * unknowns
        for i, c in enumerate(cs):
            if c.stick != k:
                continue
            # The crossbar on the middle presses in, the ones under the ends out.
            s = -1.0 if c.middle else 1.0
            along = (g.contacts_x_m[i] - ox) * tx + (g.contacts_y_m[i] - oy) * ty
            up = d / 2 if c.middle else -d / 2
            fx[2 * i] += s * ex
            fy[2 * i] += s * ey
            turn[2 * i] += along * s
            fx[2 * i + 1] += tx
            fy[2 * i + 1] += ty
            turn[2 * i + 1] -= up
        turn[pairs + k - 1] += 1.0
        rows += [fx, fy, turn]
        rhs += [0.0, 2 * stick_weight, 0.0]
    # Each crossbar: along x and y, the opposite of what it gives the pairs,
    # and turning about its own middle: the frictions at its rim, d/2 out,
    # against the moment its seat on its pair passes on.
    for j in range(1, n + 1):
        fx, fy, turn = [0.0] * unknowns, [0.0] * unknowns, [0.0] * unknowns
        for i, c in enumerate(cs):
            if c.crossbar != j:
                continue
            (ex, ey), (tx, ty) = _units(phis[c.stick])
            s = -1.0 if c.middle else 1.0
            fx[2 * i] -= s * ex
            fy[2 * i] -= s * ey
            fx[2 * i + 1] -= tx
            fy[2 * i + 1] -= ty
            turn[2 * i + 1] += -d / 2 if c.middle else d / 2
        turn[pairs + j - 1] -= 1.0
        rows += [fx, fy, turn]
        rhs += [0.0, stick_weight + walker[j], 0.0]
    return rows, rhs


def forces(b: Bridge) -> Forces:
    """The contact forces that balance every stick and need the least
    friction: ``min ½·Σ F²`` under the equations of :func:`balance`, solved
    with them at once (Lagrange's multipliers).

    What the banks take down follows from statics alone (the whole bridge's
    balance about one bank); how much it pushes them sideways does not: it
    depends on how the friction divides among the contacts, so on this choice.
    The least-friction state presses the banks' sticks a little towards the
    gap, the state with the least squares of all the contact forces pushes
    them outward (``docs/experiments.md``); the page shows only the pushes
    down."""
    g = geometry(b)
    n = b.crossbars
    cs = contacts(n)
    phis = [(j - (n + 1) / 2) * g.kink_rad for j in range(n + 2)]
    pairs = 2 * len(cs)
    unknowns = pairs + n
    walker = walker_shares_n(b, g)
    rows, rhs = balance(b)
    # Least ½·Σ F² under rows·x = rhs: [W Aᵀ; A 0]·[x; λ] = [0; rhs], W = 1 on
    # the frictions, 0 on the pushes and the seats' moments.
    m = len(rows)
    size = unknowns + m
    kkt = [[0.0] * size for _ in range(size)]
    for q in range(1, pairs, 2):
        kkt[q][q] = 1.0
    for r, row in enumerate(rows):
        for q, v in enumerate(row):
            kkt[q][unknowns + r] = v
            kkt[unknowns + r][q] = v
    solution = _solve(kkt, [0.0] * unknowns + rhs)
    # The equations count a pair as one stick: each of its two crossings half.
    normal = tuple(solution[2 * i] / 2 for i in range(len(cs)))
    friction = tuple(solution[2 * i + 1] / 2 for i in range(len(cs)))
    middles = [i for i, c in enumerate(cs) if c.middle]
    shift = tuple(solution[pairs + j] / solution[2 * i] if solution[2 * i] != 0 else 0.0 for j, i in enumerate(middles))

    def bank(i: int) -> tuple[float, float]:
        """The force pair ``i``'s end puts on its bank's stick: down, and
        across, rightwards."""
        c = cs[i]
        (ex, ey), (tx, ty) = _units(phis[c.stick])
        on_x = 2 * (normal[i] * ex + friction[i] * tx)
        on_y = 2 * (normal[i] * ey + friction[i] * ty)
        return on_y, -on_x

    left_down, left_right = bank(0)
    right_down, right_right = bank(len(cs) - 1)
    grip = needed_grip(normal, friction)
    return Forces(
        normal_n=normal,
        friction_n=friction,
        seat_shift_m=shift,
        walker_n=walker,
        left_push_n=left_down + walker[0],
        left_thrust_n=-left_right,
        right_push_n=right_down + walker[-1],
        right_thrust_n=right_right,
        needed_grip=grip,
        verdict=verdict(grip),
    )


def needed_grip(normal: tuple[float, ...], friction: tuple[float, ...]) -> float:
    """The most ``|F|/N`` any contact needs: infinite where one would have to
    pull; nothing where no contact carries anything (weightless sticks, the
    walker over a bank)."""
    if all(v == 0 for v in normal) and all(f == 0 for f in friction):
        return 0.0
    if any(v <= 0 for v in normal):
        return math.inf
    return max(abs(f) / v for f, v in zip(friction, normal, strict=True))


def verdict(grip: float) -> str:
    """Held even by smooth dry wood, by rough dry wood only, slipping on any,
    or coming apart."""
    if grip == math.inf:
        return "apart"
    if grip <= GRIP_DRY[0]:
        return "smooth"
    if grip <= GRIP_DRY[1]:
        return "rough"
    return "slips"
