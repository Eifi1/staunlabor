"""The bicycle that steers itself: pushed off without anyone steering it, a
bicycle rolls on upright and steers itself back under its lean, but only
within a band of speeds; slower it wobbles and falls, faster it slowly
topples to one side.

**The model.** The linearised Whipple bicycle of Meijaard, Papadopoulos,
Ruina and Schwab's benchmark (*Proc. R. Soc. A* 463, 1955–1982, 2007): four
rigid bodies, the rear wheel R, the rear frame B with a rider's body rigidly
attached to it, the front frame H (fork and handlebar) and the front wheel F;
three frictionless hinges; knife-edge wheels rolling on level ground without
slipping. Upright and straight ahead at a constant speed ``v`` is a motion of
it at every speed; a small lean ``φ`` and steer ``δ`` from it obey

    M·q'' + v·C₁·q' + (g·K₀ + v²·K₂)·q = 0,    q = (φ, δ)

(the paper's equation 5.3 without the applied torques), the four matrices
built from the 25 parameters by its Appendix A (:func:`matrices`). ``M`` is
the mass matrix, ``K₀`` gravity's stiffness, ``K₂`` the speed's (the turn's
centrifugal pull and the wheels' gyroscopic torque), ``C₁`` the torques of the
lean and steer rates, gyroscopic ones among them. The wheels' spin enters only
through ``S_R = I_Ryy/r_R`` and ``S_F = I_Fyy/r_F`` (the paper's A18):
:func:`without_spin` sets both axle inertias to naught, as Kooijman et al.'s
supplement (S6.1) does to the benchmark.

**Stable or not.** ``q = q₀·e^(λt)`` turns the equations into
``det(M·λ² + v·C₁·λ + g·K₀ + v²·K₂) = 0``, a quartic in ``λ``
(:func:`characteristic`, the paper's 6.5). Its four roots (:func:`eigenvalues`,
Durand and Kerner's iteration in plain float pairs, so the browser's port
repeats it to the bit) are the rates of the bicycle's four motions; all four
real parts below naught, every small lean and steer dies away and the bicycle
is self-stable. :func:`stable` asks Routh and Hurwitz's conditions on the
quartic's five coefficients instead, which needs no root, and
:func:`stable_band` halves its way to the speeds where the answer changes.
:func:`modes` names the roots as the paper does: the *weave*, a complex pair
(below the speed where it starts to oscillate, the two largest real roots),
the bicycle steering to and fro about its heading; the *capsize*, the larger
of the two other real roots, a lean that runs away slowly into a tightening
turn when it is positive; the *castering*, the smallest, the front wheel
straightening behind its steer axis.

**The time loop** (:func:`run`): ``(φ, δ, φ', δ')`` with the heading
``ψ' = (v·δ + c·δ')·cos λ/w`` and the rear wheel's track ``x' = v·cos ψ``,
``y' = v·sin ψ`` beside it (the paper's B6 and B8, the track in the large-angle
form it gives for drawing), stepped by the shared Runge–Kutta at 1 ms. A push
sideways sets the lean rate going, :data:`PUSH_RAD_S`, as the paper's own
nonlinear check starts its bicycle. The run stops where the lean passes
:data:`FALL_LEAN_RAD` or the steer :data:`FALL_STEER_RAD`: the equations are
written for small angles, and past those the bicycle is falling.

**The two bicycles.** :data:`BENCHMARK`, the paper's Table 1 exactly, its
rider included in the rear frame; and :data:`SKATE`, the theoretical
two-mass-skate bicycle of Kooijman, Meijaard, Papadopoulos, Ruina and Schwab
(*Science* 332, 339–342, 2011; their supplement's Table 7.1): two point masses
on skates, no wheel that spins and no trail, and self-stable from 2.8 m/s up.

**What it leaves out.** Tyres that slip or deform, a frame that flexes, play
and friction in the hinges, air drag and rolling resistance (the speed stays
constant: the energy of a dying lean goes into the forward speed at second
order, which linear equations do not see), a rider who moves, the fast shimmy
of a front wheel, and every angle past the small ones. A band of speeds
narrower than the scan's step, 0.01 m/s, may be missed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.numerics import STEP_S, check_run, rk4, sample_every

#: The benchmark's gravity, N/kg: its Table 1 says 9.81, not standard gravity.
BENCHMARK_G = 9.81

#: The speeds the page and the paper's Figure 3 look at, from standstill on, m/s.
SPEED_MAX_M_S = 10.0

#: Steps of the scan over the speeds before the edges are halved: 0.01 m/s.
SCAN_STEPS = 1000

#: Halvings of each band edge's bracket of 0.01 m/s: far below a bit of the speed.
HALVINGS = 50

#: The push sideways: the lean rate it gives the upright bicycle, rad/s, the
#: paper's Figure 4 start.
PUSH_RAD_S = 0.5

#: The speed the page starts at, m/s: inside the benchmark's band, so the
#: first push is answered by the bicycle steering itself upright.
START_SPEED_M_S = 5.0

#: Where a run stops: the linear equations are written for small angles, and
#: past these the bicycle is falling.
FALL_LEAN_RAD = math.radians(30)
FALL_STEER_RAD = math.radians(45)

#: Durand and Kerner's iteration: the most rounds, and the step, relative to
#: the roots' size, below which it has settled. Simple roots settle in some
#: twenty rounds; a double root (where the weave starts to oscillate) settles
#: slowly and is left at some 10⁻⁸.
ROOT_ROUNDS = 400
ROOT_SETTLED = 1e-15

#: A root whose imaginary part is below this share of its size is real.
REAL_SHARE = 1e-9

#: The first guesses of the roots: the powers of a number neither real nor on
#: the unit circle, the iteration's usual start.
_SEED = (0.4, 0.9)

Pair = tuple[float, float]
Mat = tuple[tuple[float, float], tuple[float, float]]


@dataclass(frozen=True)
class Wheel:
    """A wheel: its radius, its mass and its moments of inertia about a
    diameter and about the axle (the spin's). A skate is a wheel of radius
    naught that does not spin."""

    radius_m: float
    mass_kg: float
    diameter_kg_m2: float
    axle_kg_m2: float

    def __post_init__(self) -> None:
        if not 0 <= self.radius_m <= 2 or not 0 <= self.mass_kg <= 50:
            raise ValueError("a wheel's radius lies between 0 and 2 m, its mass between 0 and 50 kg")
        if self.diameter_kg_m2 < 0 or not 0 <= self.axle_kg_m2 <= 2 * self.diameter_kg_m2:
            raise ValueError("a wheel's inertia about the axle is at most twice that about a diameter")
        if self.radius_m == 0 and self.axle_kg_m2 != 0:
            raise ValueError("a skate does not spin: no inertia about an axle")


@dataclass(frozen=True)
class Body:
    """A frame: its centre of mass ``(x, z)`` from the rear wheel's contact
    (``x`` forward, ``z`` down, so ``z < 0`` is above the ground), its mass and
    its moments and product of inertia in the bicycle's plane about it."""

    x_m: float
    z_m: float
    mass_kg: float
    xx_kg_m2: float
    xz_kg_m2: float
    zz_kg_m2: float

    def __post_init__(self) -> None:
        if not -3 <= self.x_m <= 3 or not -3 <= self.z_m <= 0:
            raise ValueError("a frame's centre of mass lies within 3 m of the rear contact, not under the ground")
        if not 0 <= self.mass_kg <= 500:
            raise ValueError("a frame's mass lies between 0 and 500 kg")
        if self.xx_kg_m2 < 0 or self.zz_kg_m2 < 0 or self.xx_kg_m2 * self.zz_kg_m2 < self.xz_kg_m2**2:
            raise ValueError("a frame's inertia has no negative principal value")


@dataclass(frozen=True)
class Bicycle:
    """The 25 parameters of the paper's Table 1 (and gravity), its benchmark's
    values the defaults: the wheelbase ``w``, the trail ``c``, the steer
    axis's tilt ``λ`` from the vertical, the two wheels and the two frames."""

    wheelbase_m: float = 1.02
    trail_m: float = 0.08
    steer_tilt_rad: float = math.pi / 10
    gravity_m_s2: float = BENCHMARK_G
    rear: Wheel = Wheel(radius_m=0.3, mass_kg=2.0, diameter_kg_m2=0.0603, axle_kg_m2=0.12)
    frame: Body = Body(x_m=0.3, z_m=-0.9, mass_kg=85.0, xx_kg_m2=9.2, xz_kg_m2=2.4, zz_kg_m2=2.8)
    fork: Body = Body(x_m=0.9, z_m=-0.7, mass_kg=4.0, xx_kg_m2=0.05892, xz_kg_m2=-0.00756, zz_kg_m2=0.00708)
    front: Wheel = Wheel(radius_m=0.35, mass_kg=3.0, diameter_kg_m2=0.1405, axle_kg_m2=0.28)

    def __post_init__(self) -> None:
        if not 0.2 <= self.wheelbase_m <= 3 or not -0.5 <= self.trail_m <= 0.5:
            raise ValueError("the wheelbase lies between 0.2 and 3 m, the trail between −0.5 and 0.5 m")
        if not -math.pi / 2 < self.steer_tilt_rad < math.pi / 2:
            raise ValueError("the steer axis tilts less than 90° from the vertical")
        if not 0 < self.gravity_m_s2 <= 30:
            raise ValueError("gravity lies between 0 and 30 m/s²")
        if self.fork.mass_kg + self.front.mass_kg <= 0:
            raise ValueError("the front assembly has a mass")
        (m11, m12), (m21, m22) = matrices(self).m
        if m11 * m22 - m12 * m21 <= 0:
            raise ValueError("the mass matrix is singular: some lean and steer would move no mass")


# ── the matrices (the paper's Appendix A) ────────────────────────────────────


@dataclass(frozen=True)
class Matrices:
    """``M``, ``C₁``, ``K₀`` and ``K₂``, rows first, the lean's row on top."""

    m: Mat
    c1: Mat
    k0: Mat
    k2: Mat


@dataclass(frozen=True)
class _Whole:
    """The whole bicycle about the rear contact (A1–A7)."""

    mass: float
    x: float
    z: float
    ixx: float
    ixz: float
    izz: float


@dataclass(frozen=True)
class _FrontAssembly:
    """The front frame and wheel together (A8–A16): its mass, its centre's
    ``x``, its distance ``u`` ahead of the steer axis, and its inertias about
    the steer axis and across it."""

    mass: float
    x: float
    u: float
    i_ll: float
    i_lx: float
    i_lz: float


def _whole(b: Bicycle) -> _Whole:
    r, f, bb, h, w = b.rear, b.front, b.frame, b.fork, b.wheelbase_m
    mass = r.mass_kg + bb.mass_kg + h.mass_kg + f.mass_kg
    x = (bb.x_m * bb.mass_kg + h.x_m * h.mass_kg + w * f.mass_kg) / mass
    z = (-r.radius_m * r.mass_kg + bb.z_m * bb.mass_kg + h.z_m * h.mass_kg - f.radius_m * f.mass_kg) / mass
    ixx = (
        r.diameter_kg_m2
        + bb.xx_kg_m2
        + h.xx_kg_m2
        + f.diameter_kg_m2
        + r.mass_kg * r.radius_m**2
        + bb.mass_kg * bb.z_m**2
        + h.mass_kg * h.z_m**2
        + f.mass_kg * f.radius_m**2
    )
    ixz = (
        bb.xz_kg_m2 + h.xz_kg_m2 - bb.mass_kg * bb.x_m * bb.z_m - h.mass_kg * h.x_m * h.z_m + f.mass_kg * w * f.radius_m
    )
    # A wheel's inertia about the vertical is that about a diameter (A6).
    izz = (
        r.diameter_kg_m2
        + bb.zz_kg_m2
        + h.zz_kg_m2
        + f.diameter_kg_m2
        + bb.mass_kg * bb.x_m**2
        + h.mass_kg * h.x_m**2
        + f.mass_kg * w**2
    )
    return _Whole(mass=mass, x=x, z=z, ixx=ixx, ixz=ixz, izz=izz)


def _front_assembly(b: Bicycle) -> _FrontAssembly:
    f, h, w = b.front, b.fork, b.wheelbase_m
    mass = h.mass_kg + f.mass_kg
    x = (h.x_m * h.mass_kg + w * f.mass_kg) / mass
    z = (h.z_m * h.mass_kg - f.radius_m * f.mass_kg) / mass
    ixx = h.xx_kg_m2 + f.diameter_kg_m2 + h.mass_kg * (h.z_m - z) ** 2 + f.mass_kg * (f.radius_m + z) ** 2
    ixz = h.xz_kg_m2 - h.mass_kg * (h.x_m - x) * (h.z_m - z) + f.mass_kg * (w - x) * (f.radius_m + z)
    izz = h.zz_kg_m2 + f.diameter_kg_m2 + h.mass_kg * (h.x_m - x) ** 2 + f.mass_kg * (w - x) ** 2
    s, c = math.sin(b.steer_tilt_rad), math.cos(b.steer_tilt_rad)
    u = (x - w - b.trail_m) * c - z * s
    return _FrontAssembly(
        mass=mass,
        x=x,
        u=u,
        i_ll=mass * u**2 + ixx * s * s + 2 * ixz * s * c + izz * c * c,
        i_lx=-mass * u * z + ixx * s + ixz * c,
        i_lz=mass * u * x + ixz * s + izz * c,
    )


def spin_coefficients(b: Bicycle) -> tuple[float, float]:
    """``S_R = I_Ryy/r_R`` and ``S_F = I_Fyy/r_F``, kg·m (A18): each wheel's
    angular momentum about its axle over the forward speed. Naught for a skate."""
    rear = b.rear.axle_kg_m2 / b.rear.radius_m if b.rear.radius_m > 0 else 0.0
    front = b.front.axle_kg_m2 / b.front.radius_m if b.front.radius_m > 0 else 0.0
    return rear, front


def matrices(b: Bicycle) -> Matrices:
    """``M``, ``C₁``, ``K₀`` and ``K₂`` from the parameters, the paper's A17
    to A27 in its own order."""
    t, a = _whole(b), _front_assembly(b)
    s, c, w = math.sin(b.steer_tilt_rad), math.cos(b.steer_tilt_rad), b.wheelbase_m
    mu = b.trail_m / w * c
    s_r, s_f = spin_coefficients(b)
    s_t = s_r + s_f
    s_a = a.mass * a.u + mu * t.mass * t.x
    m_ld = a.i_lx + mu * t.ixz
    return Matrices(
        m=((t.ixx, m_ld), (m_ld, a.i_ll + 2 * mu * a.i_lz + mu * mu * t.izz)),
        c1=(
            (0.0, mu * s_t + s_f * c + t.ixz / w * c - mu * t.mass * t.z),
            (-(mu * s_t + s_f * c), a.i_lz / w * c + mu * (s_a + t.izz / w * c)),
        ),
        k0=((t.mass * t.z, -s_a), (-s_a, -s_a * s)),
        k2=((0.0, (s_t - t.mass * t.z) / w * c), (0.0, (s_a + s_f * s) / w * c)),
    )


#: The benchmark bicycle, the paper's Table 1.
BENCHMARK = Bicycle()

#: The theoretical two-mass-skate bicycle, Kooijman et al.'s supplement, Table
#: 7.1: a wheelbase of 1 m, the steer axis 5° from the vertical, no trail, 10 kg
#: for the rear frame and 1 kg for the front as point masses, skates for wheels.
#: The table gives no gravity; the benchmark's is taken.
SKATE = Bicycle(
    wheelbase_m=1.0,
    trail_m=0.0,
    steer_tilt_rad=math.radians(5),
    rear=Wheel(radius_m=0.0, mass_kg=0.0, diameter_kg_m2=0.0, axle_kg_m2=0.0),
    frame=Body(x_m=1.2, z_m=-0.4, mass_kg=10.0, xx_kg_m2=0.0, xz_kg_m2=0.0, zz_kg_m2=0.0),
    fork=Body(x_m=1.02, z_m=-0.2, mass_kg=1.0, xx_kg_m2=0.0, xz_kg_m2=0.0, zz_kg_m2=0.0),
    front=Wheel(radius_m=0.0, mass_kg=0.0, diameter_kg_m2=0.0, axle_kg_m2=0.0),
)


def without_spin(b: Bicycle) -> Bicycle:
    """The same bicycle, its wheels without spin: both axle inertias naught,
    so ``S_R = S_F = 0``; everything else, a wheel's inertia about a diameter
    included, as it was."""
    return replace(b, rear=replace(b.rear, axle_kg_m2=0.0), front=replace(b.front, axle_kg_m2=0.0))


# ── the characteristic equation and its roots ────────────────────────────────


def _times(p: tuple[float, ...], q: tuple[float, ...]) -> list[float]:
    """Two polynomials' product, the coefficients highest first."""
    out = [0.0] * (len(p) + len(q) - 1)
    for i, x in enumerate(p):
        for j, y in enumerate(q):
            out[i + j] += x * y
    return out


def _quartic(mats: Matrices, g: float, v: float) -> tuple[float, float, float, float, float]:
    def entry(i: int, j: int) -> tuple[float, float, float]:
        # M·λ² + v·C₁·λ + (g·K₀ + v²·K₂), one entry, as a quadratic in λ.
        return (mats.m[i][j], v * mats.c1[i][j], g * mats.k0[i][j] + v * v * mats.k2[i][j])

    diagonal = _times(entry(0, 0), entry(1, 1))
    across = _times(entry(0, 1), entry(1, 0))
    a4, a3, a2, a1, a0 = (diagonal[k] - across[k] for k in range(5))
    return (a4, a3, a2, a1, a0)


def characteristic(b: Bicycle, v: float) -> tuple[float, float, float, float, float]:
    """``det(M·λ² + v·C₁·λ + g·K₀ + v²·K₂)``'s coefficients, ``λ⁴`` first."""
    return _quartic(matrices(b), b.gravity_m_s2, v)


def _mul(a: Pair, b: Pair) -> Pair:
    return (a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0])


def _div(a: Pair, b: Pair) -> Pair:
    d = b[0] * b[0] + b[1] * b[1]
    return ((a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d)


def _horner(coeffs: tuple[float, ...], z: Pair) -> Pair:
    re, im = coeffs[0], 0.0
    for a in coeffs[1:]:
        re, im = re * z[0] - im * z[1] + a, re * z[1] + im * z[0]
    return (re, im)


def _round(monic: tuple[float, ...], z: list[Pair]) -> tuple[list[Pair], float]:
    """One round of Durand and Kerner: every root moved by the polynomial's
    value over the product of its distances to the others, all from the last
    round's guesses; and the largest move."""
    moved, out = 0.0, []
    for i, zi in enumerate(z):
        den = (1.0, 0.0)
        for j, zj in enumerate(z):
            if j != i:
                den = _mul(den, (zi[0] - zj[0], zi[1] - zj[1]))
        step = _div(_horner(monic, zi), den)
        out.append((zi[0] - step[0], zi[1] - step[1]))
        moved = max(moved, abs(step[0]) + abs(step[1]))
    return out, moved


def _settle(pair: Pair) -> Pair:
    """A root whose imaginary part is rounding: real."""
    return (pair[0], 0.0) if abs(pair[1]) <= REAL_SHARE * max(1.0, math.hypot(*pair)) else pair


def _conjugates(roots: list[Pair]) -> tuple[Pair, ...]:
    """Each conjugate pair made exactly one: the two sides' real parts and
    imaginary parts' sizes averaged, the positive imaginary part first. The
    sides of a pair settle a bit or two apart, which would decide their order."""
    out: list[Pair] = []
    i = 0
    while i < len(roots):
        r = roots[i]
        if r[1] != 0 and i + 1 < len(roots) and roots[i + 1][1] != 0:
            re, im = (r[0] + roots[i + 1][0]) / 2, (abs(r[1]) + abs(roots[i + 1][1])) / 2
            out += [(re, im), (re, -im)]
            i += 2
        else:
            out.append(r)
            i += 1
    return tuple(out)


def polynomial_roots(coeffs: tuple[float, ...]) -> tuple[Pair, ...]:
    """The roots of a polynomial with real coefficients, highest first, as
    ``(re, im)`` pairs: Durand and Kerner's iteration from :data:`_SEED`'s
    powers; the largest real part first, of a conjugate pair the positive
    imaginary part first."""
    if coeffs[0] == 0:
        raise ValueError("the leading coefficient is not naught")
    monic = tuple(a / coeffs[0] for a in coeffs)
    z = [(1.0, 0.0)]
    for _ in range(len(monic) - 2):
        z.append(_mul(z[-1], _SEED))
    for _ in range(ROOT_ROUNDS):
        z, moved = _round(monic, z)
        if moved <= ROOT_SETTLED * max(1.0, *(abs(r[0]) + abs(r[1]) for r in z)):
            break
    return _conjugates(sorted((_settle(r) for r in z), key=lambda r: (-r[0], -r[1])))


def eigenvalues(b: Bicycle, v: float) -> tuple[Pair, ...]:
    """The four roots of :func:`characteristic` at ``v``, 1/s, as
    ``(re, im)`` pairs, the largest real part first."""
    return polynomial_roots(characteristic(b, v))


def _routh(a4: float, a3: float, a2: float, a1: float, a0: float) -> bool:
    """Every root of the quartic left of the imaginary axis: Routh and
    Hurwitz's conditions, with the leading coefficient made positive."""
    if a4 < 0:
        a4, a3, a2, a1, a0 = -a4, -a3, -a2, -a1, -a0
    return a3 > 0 and a1 > 0 and a0 > 0 and a3 * a2 * a1 - a3 * a3 * a0 - a1 * a1 * a4 > 0


def stable(b: Bicycle, v: float) -> bool:
    """Whether every small lean and steer dies away at ``v``."""
    return _routh(*characteristic(b, v))


def _edge(mats: Matrices, g: float, lo: float, hi: float) -> float:
    """Where the stability changes between ``lo`` and ``hi``, :data:`HALVINGS`
    halvings of the bracket."""
    below = _routh(*_quartic(mats, g, lo))
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if _routh(*_quartic(mats, g, mid)) == below:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def stable_band(b: Bicycle) -> tuple[Pair, ...]:
    """The speeds up to :data:`SPEED_MAX_M_S` at which the bicycle steers
    itself, as ``(from, to)`` pairs, m/s: scanned in :data:`SCAN_STEPS` steps,
    each change halved. A band still open at the end ends at
    :data:`SPEED_MAX_M_S`."""
    mats, g = matrices(b), b.gravity_m_s2
    edges: list[float] = []
    was = _routh(*_quartic(mats, g, 0.0))
    if was:
        edges.append(0.0)
    for i in range(1, SCAN_STEPS + 1):
        lo, hi = SPEED_MAX_M_S * (i - 1) / SCAN_STEPS, SPEED_MAX_M_S * i / SCAN_STEPS
        now = _routh(*_quartic(mats, g, hi))
        if now != was:
            edges.append(_edge(mats, g, lo, hi))
            was = now
    if was:
        edges.append(SPEED_MAX_M_S)
    return tuple((edges[k], edges[k + 1]) for k in range(0, len(edges), 2))


# ── the motions by name ──────────────────────────────────────────────────────


@dataclass(frozen=True)
class Modes:
    """The four roots by the motion they are, 1/s."""

    #: The weave's two real parts, the larger first: equal while it
    #: oscillates, two real roots below the speed where it starts to.
    weave: Pair
    #: The weave's angular frequency; naught while it does not oscillate.
    weave_im: float
    capsize: float
    castering: float


def modes(b: Bicycle, v: float) -> Modes:
    """The roots named: a complex pair is the weave, the larger of the other
    two the capsize and the smaller the castering; with no pair, the two
    largest are the weave's; with two pairs, the one further right is."""
    roots = eigenvalues(b, v)
    complex_at = [i for i, r in enumerate(roots) if r[1] != 0]
    if not complex_at:
        return Modes(weave=(roots[0][0], roots[1][0]), weave_im=0.0, capsize=roots[2][0], castering=roots[3][0])
    first = complex_at[0]
    weave = roots[first]
    rest = [r[0] for i, r in enumerate(roots) if i not in (first, first + 1)]
    return Modes(weave=(weave[0], weave[0]), weave_im=abs(weave[1]), capsize=rest[0], castering=rest[1])


def verdict(m: Modes) -> str:
    """``steers`` where every motion dies away, ``topples`` where only the
    capsize runs away (slowly, and without wobbling), ``falls`` otherwise."""
    if max(m.weave[0], m.capsize, m.castering) < 0:
        return "steers"
    if m.weave[0] < 0 and m.capsize > 0 > m.castering:
        return "topples"
    return "falls"


@dataclass(frozen=True)
class Figures:
    verdict: str
    #: The largest real part, 1/s: the slowest motion's rate of dying away
    #: (negative) or the fastest one's of growing (positive).
    rate_per_s: float
    #: Its time, ``1/|rate|``: the slowest motion falls to 1/e in it, or the
    #: fastest grows e-fold; ``None`` exactly at an edge.
    time_s: float | None
    #: The first band of speeds the bicycle steers itself in, m/s; ``None``
    #: without one.
    band: Pair | None


def figures(b: Bicycle, v: float) -> Figures:
    m = modes(b, v)
    rate = max(m.weave[0], m.capsize, m.castering)
    band = stable_band(b)
    return Figures(
        verdict=verdict(m),
        rate_per_s=rate,
        time_s=1 / abs(rate) if rate != 0 else None,
        band=band[0] if band else None,
    )


# ── the time loop ────────────────────────────────────────────────────────────


def rhs(b: Bicycle, v: float):
    """``(φ, δ, φ', δ', ψ, x, y)'``: the lean and steer equations solved for
    the accelerations, the heading and the rear contact's track beside them."""
    mats, g = matrices(b), b.gravity_m_s2
    (m11, m12), (m21, m22) = mats.m
    det = m11 * m22 - m12 * m21
    inv = ((m22 / det, -m12 / det), (-m21 / det, m11 / det))
    k = tuple(tuple(g * mats.k0[i][j] + v * v * mats.k2[i][j] for j in range(2)) for i in range(2))
    c = tuple(tuple(v * mats.c1[i][j] for j in range(2)) for i in range(2))
    yaw = math.cos(b.steer_tilt_rad) / b.wheelbase_m
    trail = b.trail_m

    def f(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        lean, steer, lean_rate, steer_rate, heading = y[0], y[1], y[2], y[3], y[4]
        f0 = -(c[0][0] * lean_rate + c[0][1] * steer_rate + k[0][0] * lean + k[0][1] * steer)
        f1 = -(c[1][0] * lean_rate + c[1][1] * steer_rate + k[1][0] * lean + k[1][1] * steer)
        return (
            lean_rate,
            steer_rate,
            inv[0][0] * f0 + inv[0][1] * f1,
            inv[1][0] * f0 + inv[1][1] * f1,
            (v * steer + trail * steer_rate) * yaw,
            v * math.cos(heading),
            v * math.sin(heading),
        )

    return f


def pushed(push_rad_s: float = PUSH_RAD_S) -> tuple[float, ...]:
    """The upright bicycle just pushed: straight ahead, at the origin, the
    lean rate set going."""
    return (0.0, 0.0, push_rad_s, 0.0, 0.0, 0.0, 0.0)


def fallen(y: tuple[float, ...]) -> bool:
    """Past the angles the linear equations are written for."""
    return abs(y[0]) >= FALL_LEAN_RAD or abs(y[1]) >= FALL_STEER_RAD


@dataclass(frozen=True)
class BicycleRun:
    t: tuple[float, ...]
    lean_deg: tuple[float, ...]
    steer_deg: tuple[float, ...]
    heading_deg: tuple[float, ...]
    x_m: tuple[float, ...]
    y_m: tuple[float, ...]
    #: When it fell, s; ``None`` if it did not within the run.
    fallen_s: float | None


def run(b: Bicycle, v: float, duration_s: float, push_rad_s: float = PUSH_RAD_S, step_s: float = STEP_S) -> BicycleRun:
    """The bicycle pushed at ``v``, stepped until ``duration_s`` or until it
    has fallen, sampled 50 times a second and at its fall."""
    if not 0 <= v <= SPEED_MAX_M_S:
        raise ValueError(f"the bicycle rolls at 0 to {SPEED_MAX_M_S:g} m/s")
    check_run(duration_s, step_s)
    f, y = rhs(b, v), pushed(push_rad_s)
    steps, every = round(duration_s / step_s), sample_every(step_s)
    rows: list[tuple[float, ...]] = []
    fell = None
    for i in range(steps + 1):
        if i % every == 0 or fallen(y):
            rows.append((i * step_s, *y))
        if fallen(y):
            fell = i * step_s
            break
        if i < steps:
            y = rk4(f, i * step_s, y, step_s)
    return BicycleRun(
        t=tuple(r[0] for r in rows),
        lean_deg=tuple(math.degrees(r[1]) for r in rows),
        steer_deg=tuple(math.degrees(r[2]) for r in rows),
        heading_deg=tuple(math.degrees(r[5]) for r in rows),
        x_m=tuple(r[6] for r in rows),
        y_m=tuple(r[7] for r in rows),
        fallen_s=fell,
    )
