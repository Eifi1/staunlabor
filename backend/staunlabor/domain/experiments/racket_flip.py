"""The racket that turns over (the page ``racket``): a body thrown spinning
about its longest or its shortest axis spins on steadily; thrown about the
middle one it turns its face over, again and again.

The exhibit is a tennis racket, a phone or a book thrown up spinning and
caught. Spun about its length or through its face it comes down as it went up;
spun end over end about the axis across its face, it comes down with the other
face up, and in free fall (Dzhanibekov's nut in 1985) it keeps turning over.

**The body** (:func:`moments`). Three principal moments ``I₁ < I₂ < I₃``:
axis 1 along the body's length (a racket's handle), axis 2 along its width
(across a racket's head), axis 3 through its face. The racket is the Wilson
T-2000 of Van Damme, Mardešić and Sugny ("The tennis racket effect in a
three-dimensional rigid body", *Physica D* 338, 17, 2017; arXiv:1606.08237,
note 14): 0.121·10⁻², 1.638·10⁻² and 1.748·10⁻² kg·m². The phone, the book
and the box are solid boxes, ``I = m·(b² + c²)/12`` about the axis along the
third side (Wheatland, Murphy, Naoumenko, van Schijndel and Katsifis, "The
mobile phone as a free-rotation laboratory", *Am. J. Phys.* 89, 342, 2021;
arXiv:2011.02024, eqs. 10–12): the phone their iPhone 8 Plus (Table I: 202 g,
158.4 × 78.1 × 7.5 mm), so its moments are theirs; the book (24 × 17 × 3 cm)
and the box assumed, of one kilogram, since a multiple of the moments changes
no motion: Euler's equations are the same for it.

**The motion** (:func:`advance_to`). Nothing turns the body about its centre
of mass (gravity has no torque there; the air's is left out), so Euler's
equations hold as English Wikipedia's "Tennis racket theorem" writes them,
``I₁·ω̇₁ = (I₂ − I₃)·ω₂·ω₃`` and its two cyclic turns, ``ω`` in the body's axes.
The body's turning in space is the unit quaternion ``q̇ = ½·q·(0, ω)``, body
to space; and ``φ``, how far the wobble's axis (axis 1, or axis 2 for a spin
about axis 1) has gone round the angular momentum, grows as
``φ̇ = L·(2E − I_w·ω_w²)/(L² − I_w²·ω_w²)``: German Wikipedia's "Euler-Kreisel"
gives it for the axis of least moment (its ``ψ̇``), the same steps give it for
any axis. Stepped by classical Runge–Kutta every :data:`STEP_S`, ``q``
normalised after each step. Energy ``2E = Σ I·ω²`` and ``L² = Σ I²·ω²`` are
kept, as both articles say they must be; the steps lose some 10⁻¹⁰ of them in
ten seconds. A flip is the spin's own component ``ω_j`` passing through
naught: the axis has turned against the angular momentum (English Wikipedia:
"its second major axis has reversed direction").

**The throw** (:func:`start`). Spun at ``f`` turns a second about axis ``j``,
the angular velocity ``δ`` off that axis towards the wobble's:
``ω_j = 2πf·cos δ``, ``ω_w = 2πf·sin δ``, the third naught. A spin about the
middle axis wobbling about the length starts at the edge of the separatrix's
rotating side, as Van Damme et al.'s racket does (their ``(dψ/dφ)₀``, "the
initial angular velocity of the racket along the handle").

**The first instants** (:func:`linear_rate`). Near a steady spin ``Ω`` about
axis ``j`` a wobble about ``k`` obeys ``I_j·I_k·ω̈_k = (I_l − I_j)·(I_j − I_k)·Ω²·ω_k``
(``l`` the third axis): about the middle axis it grows as ``e^{λt}``,
``λ = Ω·√((I₂ − I₁)(I₃ − I₂)/(I₁·I₃))`` (Wheatland et al., eqs. 19–20; English
Wikipedia); about the others it swings, ``ω̈ + k·ω = 0`` with German
Wikipedia's ``k``, once every ``2π/√k``.

**The whole motion** (:func:`period_s`). German Wikipedia's "Euler-Kreisel"
solves Euler's equations by Jacobi's elliptic functions (after Magnus 1971):
``ω`` repeats after ``T = 4K(k)/a``, ``K`` the complete elliptic integral of
the first kind, by the arithmetic–geometric mean (English Wikipedia,
"Elliptic integral"). Its two cases are written here with ``D₁ = L² − 2I₁E``,
``D₂ = 2I₂E − L²`` and ``D₃ = 2I₃E − L²`` as sums of squares, so ``1 − k²`` loses
nothing near the separatrix: for ``D₂ > 0`` (round axis 1)
``a = √((I₂ − I₁)·D₃/(I₁I₂I₃))``, ``1 − k² = (I₃ − I₁)·D₂/((I₂ − I₁)·D₃)``; for
``D₂ < 0`` (round axis 3) ``a = √((I₃ − I₂)·D₁/(I₁I₂I₃))``,
``1 − k² = (I₃ − I₁)·(−D₂)/((I₃ − I₂)·D₁)``; on the separatrix, ``D₂ = 0``, no
period. The throw starts where ``ω_j`` is largest, so it turns over first after
``T/4``, then every ``T/2``, if ``ω_j`` passes naught at all.

**Turns between flips** (:func:`turns_between`): ``φ`` over ``T/2``, by the same
steps (at most :data:`MOST_STEPS`). Mardešić, Van Damme, Gutierrez Guillen and
Sugny ("Geometric origin of the tennis racket effect", *PRL* 125, 064301,
2020; arXiv:2003.13539, supplement §4) write it as an integral over the face's
angle and find it growing as ``ln(1/c)``, ``c = 2I₂E/L² − 1``: a wobble a tenth
as large adds ``ln(100)/√(ab)`` to it, so a nearly perfect throw spins many
turns before each sudden flip, as Dzhanibekov's nut did.

**One turn and the face** (:func:`catch_deg`). Van Damme et al. (eq. 6) place
the angular momentum in the body as ``M₂ = −M·sin θ·cos ψ``,
``M₃ = M·sin θ·sin ψ``: ``ψ`` is how far the racket has turned about its
handle. Caught when the handle has gone once round the angular momentum
(``Δφ = 2π``), the face has turned by ``Δψ``; the tennis racket effect is
``Δψ ≈ π``.

**The ideal flip** (:func:`ideal_deg`). On the separatrix, from ``ψ₀ = ε₀`` to
``π − ε₀`` in one turn, Van Damme et al.'s eq. 19 with ``a = I₂/I₁ − 1`` and
``b = 1 − I₂/I₃``; solved for ``ε₀`` by halving. Their racket's is 0.1150 rad, a
flip of ``π(1 − 0.0732)``.

**The angular momentum on its sphere** (:func:`polhode`). Seen from the body,
``L`` keeps its length and its energy: it runs round the curve where the sphere
``Σ L_i² = L²`` meets ``Σ L_i²/I_i = 2E`` (English Wikipedia, "Tennis racket
theorem", §Geometric analysis), round axis 1 or axis 3, the two families parted
by the separatrix through axis 2.

**What it leaves out.** The air: Wheatland et al. measured a tossed phone's
``L`` and ``E`` fall by some 3 and 7 % in the air, mostly the air's doing; a
racket's strings and a book's pages let it through or flutter. A body's give:
a flexible body loses energy until it spins about its largest axis (English
Wikipedia: Explorer 1). The hand's own fling of the centre of mass, which
changes no turning. Ashbaugh, Chicone and Cushman ("The twisting tennis
racket", *J. Dyn. Diff. Equations* 3, 67, 1991) were not read, only as Van
Damme et al. describe them.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.numerics import rk4

Shape = Literal["racket", "phone", "book", "box"]
SHAPES: tuple[Shape, ...] = ("racket", "phone", "book", "box")
Vector = tuple[float, float, float]
Quaternion = tuple[float, float, float, float]

#: Van Damme et al.'s Wilson T-2000, kg·m², the handle's axis first.
RACKET_KG_M2: Vector = (0.121e-2, 1.638e-2, 1.748e-2)
#: Wheatland et al.'s iPhone 8 Plus: its mass, and its height, width and depth.
PHONE_KG = 0.202
PHONE_M: Vector = (0.1584, 0.0781, 0.0075)
#: The page's book (assumed): 24 × 17 × 3 cm.
BOOK_M: Vector = (0.24, 0.17, 0.03)
#: The book's and the box's mass: any mass turns the same.
BOX_KG = 1.0

#: A Runge–Kutta step: a hundredth of a radian at 10 turns a second.
STEP_S = 0.001
#: The most steps a figure's own run takes; a longer one takes longer steps.
MOST_STEPS = 20_000
#: The furthest a body is stepped on at once.
MOST_S = 600.0
#: A box's sides, longest first, each strictly shorter than the one before.
LEAST_SIDE_M = 0.01
MOST_SIDE_M = 0.5
#: Turns a second, and the wobble's angle.
LEAST_SPIN_HZ = 0.1
MOST_SPIN_HZ = 10.0
LEAST_WOBBLE_DEG = 1e-4
MOST_WOBBLE_DEG = 30.0
#: Halvings of the ideal flip's bracket, ``[0, π/2]``.
HALVINGS = 200
#: The page's start: the racket end over end, two turns a second, 3° off.
START_SHAPE: Shape = "racket"
START_AXIS = 2
START_SPIN_HZ = 2.0
START_WOBBLE_DEG = 3.0


@dataclass(frozen=True)
class Throw:
    shape: Shape = START_SHAPE
    #: The box's sides, longest first; the other shapes have their own.
    length_m: float = 0.20
    width_m: float = 0.10
    thickness_m: float = 0.04
    #: j: 1 along the length, 2 along the width, 3 through the face.
    axis: int = START_AXIS
    #: f: turns a second.
    spin_hz: float = START_SPIN_HZ
    #: δ: the angular velocity off the axis, towards the wobble's axis.
    wobble_deg: float = START_WOBBLE_DEG

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError("the body is a racket, a phone, a book or a box")
        sides = (self.length_m, self.width_m, self.thickness_m)
        if not all(math.isfinite(s) for s in sides):
            raise ValueError("a box's sides are lengths")
        if not LEAST_SIDE_M <= self.thickness_m < self.width_m < self.length_m <= MOST_SIDE_M:
            raise ValueError("a box is 1 to 50 cm, longer than wide, wider than thick")
        if isinstance(self.axis, bool) or self.axis not in (1, 2, 3):
            raise ValueError("a body spins about axis 1, 2 or 3")
        if not (math.isfinite(self.spin_hz) and LEAST_SPIN_HZ <= self.spin_hz <= MOST_SPIN_HZ):
            raise ValueError("a throw spins 0.1 to 10 turns a second")
        if not (math.isfinite(self.wobble_deg) and LEAST_WOBBLE_DEG <= self.wobble_deg <= MOST_WOBBLE_DEG):
            raise ValueError("a throw wobbles 0.0001° to 30°")


@dataclass(frozen=True)
class State:
    #: The steps taken: the time is ``steps·STEP_S``.
    steps: int
    #: ω in the body's axes, rad/s.
    w: Vector
    #: The body's turning, body to space: ``(s, x, y, z)``.
    q: Quaternion
    #: φ: how far the wobble's axis has gone round the angular momentum.
    turned_rad: float
    #: How often ``ω_j`` has passed naught, and when it last did.
    flips: int
    last_flip_s: float | None


def cuboid(mass_kg: float, sides: Vector) -> Vector:
    """A solid box's moments about the axes along its three sides, longest first:
    ``m·(w² + d²)/12``, ``m·(l² + d²)/12``, ``m·(l² + w²)/12``."""
    length, width, depth = sides
    return (
        mass_kg * (width * width + depth * depth) / 12,
        mass_kg * (length * length + depth * depth) / 12,
        mass_kg * (length * length + width * width) / 12,
    )


def moments(throw: Throw) -> Vector:
    """``(I₁, I₂, I₃)``, kg·m²."""
    if throw.shape == "racket":
        return RACKET_KG_M2
    if throw.shape == "phone":
        return cuboid(PHONE_KG, PHONE_M)
    if throw.shape == "book":
        return cuboid(BOX_KG, BOOK_M)
    return cuboid(BOX_KG, (throw.length_m, throw.width_m, throw.thickness_m))


def shape_ab(m: Vector) -> tuple[float, float]:
    """Van Damme et al.'s ``a = I₂/I₁ − 1`` and ``b = 1 − I₂/I₃``."""
    return m[1] / m[0] - 1, 1 - m[1] / m[2]


def wobble_axis(axis: int) -> int:
    """The axis the hand's wobble turns about: the length, or for a spin about
    the length the width."""
    return 2 if axis == 1 else 1


def start(throw: Throw) -> State:
    """The throw: ``ω_j = 2πf·cos δ``, ``ω_w = 2πf·sin δ``, unturned."""
    spin = 2 * math.pi * throw.spin_hz
    off = math.radians(throw.wobble_deg)
    w = [0.0, 0.0, 0.0]
    w[throw.axis - 1] = spin * math.cos(off)
    w[wobble_axis(throw.axis) - 1] = spin * math.sin(off)
    return State(0, (w[0], w[1], w[2]), (1.0, 0.0, 0.0, 0.0), 0.0, 0, None)


def time_s(state: State) -> float:
    return state.steps * STEP_S


def invariants(m: Vector, w: Vector) -> tuple[float, float]:
    """``(2E, L²)``: twice the energy, J, and the angular momentum squared."""
    l1, l2, l3 = m[0] * w[0], m[1] * w[1], m[2] * w[2]
    return l1 * w[0] + l2 * w[1] + l3 * w[2], l1 * l1 + l2 * l2 + l3 * l3


def rotate(q: Quaternion, v: Vector) -> Vector:
    """``q·(0, v)·q*``: a vector in the body's axes, in space's."""
    s, x, y, z = q
    # t = 2·(q_v × v); v' = v + s·t + q_v × t.
    tx, ty, tz = 2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])
    return (
        v[0] + s * tx + (y * tz - z * ty),
        v[1] + s * ty + (z * tx - x * tz),
        v[2] + s * tz + (x * ty - y * tx),
    )


def _rates(m: Vector, iw: int, y: tuple[float, ...]) -> tuple[float, ...]:
    """``(ω̇, q̇, φ̇)``: Euler's equations, the quaternion, the wobble axis's azimuth."""
    i1, i2, i3 = m
    w1, w2, w3, q0, q1, q2, q3 = y[0], y[1], y[2], y[3], y[4], y[5], y[6]
    two_e, l_sq = invariants(m, (w1, w2, w3))
    lw = m[iw] * y[iw]
    return (
        (i2 - i3) / i1 * w2 * w3,
        (i3 - i1) / i2 * w3 * w1,
        (i1 - i2) / i3 * w1 * w2,
        -0.5 * (q1 * w1 + q2 * w2 + q3 * w3),
        0.5 * (q0 * w1 + q2 * w3 - q3 * w2),
        0.5 * (q0 * w2 + q3 * w1 - q1 * w3),
        0.5 * (q0 * w3 + q1 * w2 - q2 * w1),
        math.sqrt(l_sq) * (two_e - lw * y[iw]) / (l_sq - lw * lw),
    )


def _step(m: Vector, iw: int, y: tuple[float, ...], h: float) -> tuple[float, ...]:
    """One Runge–Kutta step, the quaternion brought back to unit length."""
    n = rk4(lambda _t, v: _rates(m, iw, v), 0.0, y, h)
    size = math.sqrt(n[3] * n[3] + n[4] * n[4] + n[5] * n[5] + n[6] * n[6])
    return (n[0], n[1], n[2], n[3] / size, n[4] / size, n[5] / size, n[6] / size, n[7])


def advance_to(throw: Throw, state: State, t_s: float) -> State:
    """``state`` stepped on to the last whole step at or before ``t_s``: every
    flip counted, its moment placed linearly within its step."""
    if not math.isfinite(t_s):
        raise ValueError("a body is stepped to a moment")
    target = math.floor(t_s / STEP_S + 1e-9)
    if target < state.steps or (target - state.steps) * STEP_S > MOST_S:
        raise ValueError(f"a body is stepped forwards, at most {MOST_S:g} s at once")
    m, j, iw = moments(throw), throw.axis - 1, wobble_axis(throw.axis) - 1
    y: tuple[float, ...] = (*state.w, *state.q, state.turned_rad)
    flips, last = state.flips, state.last_flip_s
    for k in range(state.steps, target):
        nxt = _step(m, iw, y, STEP_S)
        if y[j] * nxt[j] < 0:
            flips += 1
            last = (k + y[j] / (y[j] - nxt[j])) * STEP_S
        y = nxt
    return State(target, (y[0], y[1], y[2]), (y[3], y[4], y[5], y[6]), y[7], flips, last)


def energy_drift(throw: Throw, state: State) -> float:
    """``(E − E₀)/E₀``: what the steps have lost or gained of the throw's energy."""
    m = moments(throw)
    before = invariants(m, start(throw).w)[0]
    return (invariants(m, state.w)[0] - before) / before


def linear_rate(throw: Throw) -> float:
    """``(I_j − I_k)(I_j − I_l)/(I_k·I_l)·Ω²``: the square of a small wobble's
    angular frequency about the steady spin ``Ω = 2πf``, negative where it grows."""
    m = moments(throw)
    j = throw.axis - 1
    k, n = [i for i in range(3) if i != j]
    spin = 2 * math.pi * throw.spin_hz
    return (m[j] - m[k]) * (m[j] - m[n]) / (m[k] * m[n]) * spin * spin


def _agm(a: float, b: float) -> float:
    for _ in range(100):
        if a - b <= 1e-15 * a:
            break
        a, b = (a + b) / 2, math.sqrt(a * b)
    return a


def elliptic(m: Vector, w: Vector) -> tuple[float, float] | None:
    """``(a, k')``: the elliptic solution's rate, 1/s, and ``√(1 − k²)``; none on
    the separatrix."""
    i1, i2, i3 = m
    w1, w2, w3 = w
    d1 = i2 * (i2 - i1) * w2 * w2 + i3 * (i3 - i1) * w3 * w3
    d2 = i1 * (i2 - i1) * w1 * w1 - i3 * (i3 - i2) * w3 * w3
    d3 = i1 * (i3 - i1) * w1 * w1 + i2 * (i3 - i2) * w2 * w2
    product = i1 * i2 * i3
    if d2 > 0:
        rate, rest = math.sqrt((i2 - i1) * d3 / product), (i3 - i1) * d2 / ((i2 - i1) * d3)
    elif d2 < 0:
        rate, rest = math.sqrt((i3 - i2) * d1 / product), (i3 - i1) * -d2 / ((i3 - i2) * d1)
    else:
        return None
    return rate, math.sqrt(min(1.0, rest))


def period_s(throw: Throw) -> float | None:
    """``T = 4K(k)/a``, ``K = π/(2·agm(1, k'))``: how long ``ω`` takes to come back."""
    found = elliptic(moments(throw), start(throw).w)
    if found is None:
        return None
    rate, rest = found
    return 4 * (math.pi / (2 * _agm(1.0, rest))) / rate


def flips(throw: Throw) -> bool:
    """Whether ``ω_j`` passes naught: always about the middle axis; about the
    third only where the throw lies beyond the separatrix, round axis 1; about
    the first never, its wobble (about axis 2) keeping it round axis 1."""
    m, w = moments(throw), start(throw).w
    d2 = m[0] * (m[1] - m[0]) * w[0] * w[0] - m[2] * (m[2] - m[1]) * w[2] * w[2]
    return throw.axis == 2 or (throw.axis == 3 and d2 > 0)


def _turned_over(throw: Throw, duration_s: float) -> float:
    """``φ`` after ``duration_s``, in equal steps of at most :data:`STEP_S`, at
    most :data:`MOST_STEPS` of them."""
    count = min(math.ceil(duration_s / STEP_S), MOST_STEPS)
    h = duration_s / count
    m, iw = moments(throw), wobble_axis(throw.axis) - 1
    first = start(throw)
    y: tuple[float, ...] = (*first.w, *first.q, 0.0)
    for _ in range(count):
        y = _step(m, iw, y, h)
    return y[7]


def turns_between(throw: Throw) -> float | None:
    """``Δφ/2π`` over ``T/2``: the wobble's axis's turns round the angular
    momentum from one flip to the next; none without flips."""
    period = period_s(throw)
    if period is None or not flips(throw):
        return None
    return _turned_over(throw, period / 2) / (2 * math.pi)


def _face_turn(m: Vector, before: tuple[float, ...], after: tuple[float, ...]) -> float:
    """How far ``ψ`` turns from ``before`` to ``after``: the angle between the two
    ``(−M₂, M₃) = M·sin θ·(cos ψ, sin ψ)``, from their cross and dot products,
    which stay exact where a difference of two angles near ±π would not."""
    x0, y0 = -m[1] * before[1], m[2] * before[2]
    x1, y1 = -m[1] * after[1], m[2] * after[2]
    return math.atan2(x0 * y1 - y0 * x1, x0 * x1 + y0 * y1)


def catch_deg(throw: Throw) -> float | None:
    """``Δψ`` when the handle has gone once round (``Δφ = 2π``), in degrees: how
    far the face has turned about the handle; only for a spin about axis 2.
    The handle goes round at least as fast as ``L/I₃``, so the turn is over
    within ``2π·I₃/L``: stepped at :data:`STEP_S`, or in :data:`MOST_STEPS`
    steps where that would take more."""
    if throw.axis != 2:
        return None
    m = moments(throw)
    first = start(throw)
    h = max(STEP_S, 2 * math.pi * m[2] / math.sqrt(invariants(m, first.w)[1]) / MOST_STEPS)
    y: tuple[float, ...] = (*first.w, *first.q, 0.0)
    psi = 0.0
    for _ in range(MOST_STEPS + 1):
        nxt = _step(m, 0, y, h)
        later = psi + _face_turn(m, y, nxt)
        if nxt[7] >= 2 * math.pi:
            share = (2 * math.pi - y[7]) / (nxt[7] - y[7])
            return math.degrees(psi + share * (later - psi))
        y, psi = nxt, later
    return None


def ideal_deg(m: Vector) -> float:
    """``180° − 2ε₀``: the face's turn in one turn of the handle on the
    separatrix, ``ε₀`` from Van Damme et al.'s eq. 19 by halving."""
    a, b = shape_ab(m)
    root, lean = math.sqrt(a * b), math.sqrt(b / (a + b))

    def short(e: float) -> bool:
        r = math.sqrt(1 + b / a * math.sin(e) ** 2)
        left = (r - math.cos(e)) / (r + math.cos(e))
        return left < math.exp(-2 * root * (math.pi + math.asin(lean * math.cos(e))))

    low, high = 0.0, math.pi / 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if short(mid):
            low = mid
        else:
            high = mid
    return 180 - 2 * math.degrees((low + high) / 2)


def polhode(m: Vector, towards: Vector, points: int) -> list[Vector]:
    """The unit angular momentum's closed path in the body through the direction
    ``towards``, ``points`` points round axis 1 or axis 3."""
    if points < 3:
        raise ValueError("a path has three points or more")
    size = math.sqrt(sum(c * c for c in towards))
    if not (math.isfinite(size) and size > 0):
        raise ValueError("a path goes through a direction")
    l1, l2, l3 = (c / size for c in towards)
    inv = (1 / m[0], 1 / m[1], 1 / m[2])
    # 2I₂E − L² over I₂·L², without the cancellation of 2E/L² − 1/I₂.
    side = l1 * l1 * (inv[0] - inv[1]) - l3 * l3 * (inv[1] - inv[2])
    out: list[Vector] = []
    for n in range(points):
        c, s = math.cos(2 * math.pi * n / points), math.sin(2 * math.pi * n / points)
        if side >= 0:
            room = l2 * l2 * (inv[0] - inv[1]) + l3 * l3 * (inv[0] - inv[2])
            r2 = min(1.0, room / (inv[0] - c * c * inv[1] - s * s * inv[2]))
            out.append((math.copysign(math.sqrt(1 - r2), l1), math.sqrt(r2) * c, math.sqrt(r2) * s))
        else:
            room = l1 * l1 * (inv[0] - inv[2]) + l2 * l2 * (inv[1] - inv[2])
            r2 = min(1.0, room / (c * c * inv[0] + s * s * inv[1] - inv[2]))
            out.append((math.sqrt(r2) * c, math.sqrt(r2) * s, math.copysign(math.sqrt(1 - r2), l3)))
    return out


@dataclass(frozen=True)
class RacketFigures:
    #: I₁, I₂, I₃, kg·m², and Van Damme et al.'s a and b.
    moments_kg_m2: Vector
    a: float
    b: float
    #: Ω = 2πf, the energy E (J) and the angular momentum L (kg·m²/s) of the throw.
    spin_rad_s: float
    energy_j: float
    momentum: float
    #: The angular momentum against the spin's axis at the throw.
    tilt_deg: float
    #: λ about the middle axis; the small wobble's swing 2π/√k about the others.
    growth_per_s: float | None
    swing_s: float | None
    #: T = 4K/a; none on the separatrix.
    period_s: float | None
    #: Whether it turns over; the first flip at T/4, then every T/2.
    flips: bool
    first_flip_s: float | None
    between_s: float | None
    #: The wobble's axis's turns between two flips; the face's turn after one turn.
    turns_between: float | None
    catch_deg: float | None
    #: 180° − 2ε₀, the separatrix's flip in one turn.
    ideal_deg: float


def figures(throw: Throw) -> RacketFigures:
    """The page's numbers for ``throw``."""
    m = moments(throw)
    a, b = shape_ab(m)
    w = start(throw).w
    two_e, l_sq = invariants(m, w)
    j = throw.axis - 1
    square = linear_rate(throw)
    period = period_s(throw)
    flipping = flips(throw) and period is not None
    return RacketFigures(
        moments_kg_m2=m,
        a=a,
        b=b,
        spin_rad_s=2 * math.pi * throw.spin_hz,
        energy_j=two_e / 2,
        momentum=math.sqrt(l_sq),
        tilt_deg=math.degrees(math.acos(min(1.0, m[j] * w[j] / math.sqrt(l_sq)))),
        growth_per_s=math.sqrt(-square) if square < 0 else None,
        swing_s=2 * math.pi / math.sqrt(square) if square > 0 else None,
        period_s=period,
        flips=flipping,
        first_flip_s=period / 4 if flipping and period is not None else None,
        between_s=period / 2 if flipping and period is not None else None,
        turns_between=turns_between(throw),
        catch_deg=catch_deg(throw),
        ideal_deg=ideal_deg(m),
    )
