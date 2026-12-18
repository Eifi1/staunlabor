"""The rattleback (the page ``rattleback``): a stone spun one way turns on,
spun the other way it rocks, stops and turns back.

**The stone** (:class:`Stone`). A rigid body whose bottom, near its lowest
point, is a paraboloid (Kondo & Nakanishi 2017, eq. 5): the centre of mass G a
height ``a`` above the lowest point, the principal curvatures ``θ/a`` across
the stone and ``φ/a`` along it, their directions turned by the skew ``ξ``
against the principal axes of inertia. The stone's axes are the principal axes
of inertia, ``z`` downwards and ``I_xx > I_yy``: ``x`` across, ``y`` along. Its
inertia is written as Bondi's ``α = I_xx/(M·a²) + 1``, ``β = I_yy/(M·a²) + 1``,
``γ = I_zz/(M·a²)`` (eq. 14). The page's stone is Garcia & Hubbard's parameter
set as Kondo & Nakanishi table it (Table I, "GH"): ``γ = 12.28``, ``α = 13.04``,
``β = 1.522``, ``θ = 0.6429``, ``φ = 0.0360``, ``ξ = −1.72°``; ``a`` is the
page's own, 1 cm, a toy some 15 cm long.

**The motion** (:func:`advance`, :func:`run`). The stone rolls on a level floor
without slipping and without losses: only gravity and the floor's force act.
The state is the upward vertical ``u`` and the angular velocity ``ω``, both in
the stone's axes (Garcia & Hubbard's choice, Kondo & Nakanishi eqs. 10 and 11):
``u̇ = −ω × u`` and
``Î·ω̇ − M·r × (r × ω̇) = −ω × (Î·ω) + M·r × (ṙ × ω + ω × (r × ω)) + M·g·r × u``,
``r`` the vector from G to the contact point, found from ``u`` (eq. 8):
``r⊥ = (a/u_z)·R(ξ)·Θ⁻¹·R(ξ)⁻¹·u⊥`` and ``r_z`` on the surface. The mass drops
out. Stepped by classical Runge–Kutta, a step of :data:`STEP` time units
``t̃ = √(a/g)`` (theirs was 0.002; ten times as long moves the reversal of
their Fig. 5 in its fifth digit). The spin is ``n = u·ω``, positive
anticlockwise seen from above; ``∫n dt`` is how far it has turned.

**The rocking, linearised** (:func:`modes`). Without spin and swinging a
little, the stone rocks in two modes (eqs. 17 to 24): pitching, end over end,
and rolling, side to side, their angular frequencies the square roots of the
eigenvalues of ``H = J^{−1/2}·(Γ − 1)·J^{−1/2}·g/a``, ``J = diag(α, β)``,
``Γ = R(ξ + π/2)·Θ⁻¹·R(ξ + π/2)⁻¹``. For the page's stone 1.44 and 0.602
times ``√(g/a)``.

**Why it turns back** (:func:`coefficients`, :func:`gh_spin_rad_s`). The skew
lets each rocking push on the spin, the two in opposite senses (eqs. 39, 40):
``K_p = −½·sin 2ξ·(1/β − 1/α)·(1/φ − 1/θ)·ω_p²/(ω_p² − ω_r²)`` and ``K_r`` the
same with ``ω_r²`` on top. Averaged over the rocking (eqs. 47 to 49),
``I_eff·ṅ = −K_p·E_p + K_r·E_r``, ``Ė_p = K_p·n·E_p``, ``Ė_r = −K_r·n·E_r``:
a spin with ``K_p·n > 0`` makes the pitching grow, which brakes the spin and
turns it back; the other sense feeds the rolling, ``K_p/K_r = ω_p²/ω_r²``
times as slowly. Garcia & Hubbard's spin (eqs. 55 to 58), the other rocking
left out: ``n(t)`` falls as a hyperbolic tangent to ``−n₀``, ``I_eff·n₀²/2``
the whole energy, through naught at ``t_r = ln((n₀ + n_i)/(n₀ − n_i))/(n₀·K)``.
The turns until then, ``ln(n₀²/(n₀² − n_i²))/(2π·K)`` (:func:`gh_turns`), are
derived from it here; no source writes them.

**A spin, a tap** (:func:`spun`, :func:`tapped`). A hand never spins it
cleanly: a spin starts with a wobble of :data:`WOBBLE` times ``√(g/a)`` along
the mode the spin feeds, as Kondo & Nakanishi start theirs (eqs. 68 to 70). A
tap on an end starts a pitching, one on a side a rolling, of :data:`TAP` times
``√(g/a)``, without spin.

**What it leaves out.** Every loss: friction at the contact, the air, the
floor's give; so a stone here turns back again and again, where a real one
stops after the first time or two. Slipping. The bottom beyond its paraboloid,
so a spin is kept below :data:`MOST_SPIN` times ``√(g/a)``, where the rocking
stays within about 45°. Where on the floor the stone wanders: the page draws
it about its contact point.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: Garcia & Hubbard's rattleback, as Kondo & Nakanishi table it (Table I, "GH").
ALPHA = 13.04
BETA = 1.522
GAMMA = 12.28
ACROSS = 0.6429
ALONG = 0.0360
SKEW_DEG = -1.72
#: The page's stone: its centre of mass 1 cm above its lowest point.
HEIGHT_M = 0.01

#: A Runge–Kutta step, in time units √(a/g).
STEP = 0.02
#: A spin's wobble, and a tap's swing: angular speeds in units of √(g/a).
WOBBLE = 0.01
TAP = 0.1
#: The page's first spin, and the fastest: in units of √(g/a).
START_SPIN = 0.1
MOST_SPIN = 0.2
#: A spin, or a run, at most this many time units long.
MOST_TIME = 5000.0

Push = Literal["end", "side"]


@dataclass(frozen=True)
class Stone:
    #: a: the centre of mass above the lowest point.
    height_m: float = HEIGHT_M
    #: θ: a over the smaller radius of curvature, across the stone.
    across: float = ACROSS
    #: φ: a over the larger radius of curvature, along it.
    along: float = ALONG
    #: ξ: the curvatures' directions turned against the axes of inertia.
    skew_deg: float = SKEW_DEG
    #: α, β, γ: Bondi's moments of inertia over M·a².
    alpha: float = ALPHA
    beta: float = BETA
    gamma: float = GAMMA

    def __post_init__(self) -> None:
        if not 0.005 <= self.height_m <= 0.5:
            raise ValueError("the centre of mass stands 0.5 to 50 cm above the lowest point")
        if not 0.005 <= self.along < self.across <= 0.95:
            raise ValueError("the curvatures are 0.005 ≤ φ < θ ≤ 0.95")
        if not -45 <= self.skew_deg <= 45:
            raise ValueError("the skew is −45° to 45°")
        if not (1 < self.beta < self.alpha <= 100 and 0 < self.gamma <= 100):
            raise ValueError("the inertia is 1 < β < α ≤ 100 and 0 < γ ≤ 100")
        ix, iy, iz = self.alpha - 1, self.beta - 1, self.gamma
        if ix > iy + iz or iy > ix + iz or iz > ix + iy:
            raise ValueError("no body's moments of inertia break the triangle inequality")
        if (1 / self.along - 1) / self.alpha <= (1 / self.across - 1) / self.beta:
            raise ValueError("the stone pitches faster than it rolls")


@dataclass(frozen=True)
class _Body:
    """What the steps need of the stone, worked out once per call."""

    a: float
    g: float
    #: Î/M, m².
    kx: float
    ky: float
    kz: float
    #: R(ξ)·Θ⁻¹·R(ξ)⁻¹, the inverse curvatures over a.
    m11: float
    m12: float
    m22: float


def _body(stone: Stone) -> _Body:
    xi = stone.skew_deg * (math.pi / 180)
    c, s = math.cos(xi), math.sin(xi)
    a2 = stone.height_m * stone.height_m
    return _Body(
        a=stone.height_m,
        g=G,
        kx=(stone.alpha - 1) * a2,
        ky=(stone.beta - 1) * a2,
        kz=stone.gamma * a2,
        m11=c * c / stone.across + s * s / stone.along,
        m12=c * s * (1 / stone.across - 1 / stone.along),
        m22=s * s / stone.across + c * c / stone.along,
    )


def time_unit_s(stone: Stone) -> float:
    """``t̃ = √(a/g)``."""
    return math.sqrt(stone.height_m / G)


Vector = tuple[float, float, float]


def contact_m(stone: Stone, u: Vector) -> Vector:
    """``r``: from the centre of mass to the contact point, in the stone's axes."""
    return _contact(_body(stone), u[0], u[1], u[2])


def _contact(b: _Body, ux: float, uy: float, uz: float) -> Vector:
    rx = b.a * (b.m11 * ux + b.m12 * uy) / uz
    ry = b.a * (b.m12 * ux + b.m22 * uy) / uz
    # On the surface: z = a − r⊥·Q·r⊥/(2a), and Q·r⊥ = a·u⊥/u_z.
    return rx, ry, b.a - 0.5 * (ux * rx + uy * ry) / uz


def _rates(b: _Body, y: tuple[float, ...]) -> tuple[float, ...]:
    """``(u̇, ω̇, n)``: eqs. 10 and 11, ``ω̇`` by Cramer's rule."""
    ux, uy, uz, wx, wy, wz = y[0], y[1], y[2], y[3], y[4], y[5]
    dux, duy, duz = uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx
    rx, ry, rz = _contact(b, ux, uy, uz)
    px, py = (dux * uz - ux * duz) / (uz * uz), (duy * uz - uy * duz) / (uz * uz)
    drx, dry = b.a * (b.m11 * px + b.m12 * py), b.a * (b.m12 * px + b.m22 * py)
    drz = -(ux * drx + uy * dry) / uz
    lx, ly, lz = b.kx * wx, b.ky * wy, b.kz * wz
    cx, cy, cz = ry * wz - rz * wy, rz * wx - rx * wz, rx * wy - ry * wx
    hx = dry * wz - drz * wy + wy * cz - wz * cy
    hy = drz * wx - drx * wz + wz * cx - wx * cz
    hz = drx * wy - dry * wx + wx * cy - wy * cx
    b1 = wz * ly - wy * lz + ry * hz - rz * hy + b.g * (ry * uz - rz * uy)
    b2 = wx * lz - wz * lx + rz * hx - rx * hz + b.g * (rz * ux - rx * uz)
    b3 = wy * lx - wx * ly + rx * hy - ry * hx + b.g * (rx * uy - ry * ux)
    rr = rx * rx + ry * ry + rz * rz
    a11, a22, a33 = b.kx + rr - rx * rx, b.ky + rr - ry * ry, b.kz + rr - rz * rz
    a12, a13, a23 = -rx * ry, -rx * rz, -ry * rz
    c11, c12, c13 = a22 * a33 - a23 * a23, a13 * a23 - a12 * a33, a12 * a23 - a13 * a22
    c22, c23, c33 = a11 * a33 - a13 * a13, a12 * a13 - a11 * a23, a11 * a22 - a12 * a12
    det = a11 * c11 + a12 * c12 + a13 * c13
    return (
        dux,
        duy,
        duz,
        (c11 * b1 + c12 * b2 + c13 * b3) / det,
        (c12 * b1 + c22 * b2 + c23 * b3) / det,
        (c13 * b1 + c23 * b2 + c33 * b3) / det,
        ux * wx + uy * wy + uz * wz,
    )


def _rk4(b: _Body, y: tuple[float, ...], h: float) -> tuple[float, ...]:
    """One classical Runge–Kutta step of ``(u, ω, turned)``."""
    k1 = _rates(b, y)
    k2 = _rates(b, tuple(y[i] + 0.5 * h * k1[i] for i in range(7)))
    k3 = _rates(b, tuple(y[i] + 0.5 * h * k2[i] for i in range(7)))
    k4 = _rates(b, tuple(y[i] + h * k3[i] for i in range(7)))
    return tuple(y[i] + h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6 for i in range(7))


@dataclass(frozen=True)
class State:
    t_s: float
    #: The upward vertical, and the angular velocity in rad/s, in the stone's axes.
    u: Vector
    w: Vector
    #: ∫n dt since the push: how far it has turned, anticlockwise from above.
    turned_rad: float
    #: The spin's sense at the push: +1, −1, or 0 after a tap.
    push: float
    #: When the spin first ran against the push, and how far it had turned then.
    back_s: float | None
    back_rad: float | None
    #: The largest tilt since the page last read it.
    peak_deg: float


def spin_rad_s(state: State) -> float:
    """``n = u·ω``: the spin about the vertical, anticlockwise from above."""
    u, w = state.u, state.w
    return u[0] * w[0] + u[1] * w[1] + u[2] * w[2]


def tilt_deg(state: State) -> float:
    """The stone's axis ``z`` against the vertical."""
    return math.degrees(math.acos(min(1.0, -state.u[2])))


def _stepped(b: _Body, state: State, h: float) -> State:
    y = _rk4(b, (*state.u, *state.w, state.turned_rad), h)
    after = replace(state, t_s=state.t_s + h, u=(y[0], y[1], y[2]), w=(y[3], y[4], y[5]), turned_rad=y[6])
    after = replace(after, peak_deg=max(state.peak_deg, tilt_deg(after)))
    if state.push == 0 or state.back_s is not None:
        return after
    before, now = spin_rad_s(state), spin_rad_s(after)
    if now * state.push >= 0:
        return after
    # The moment the spin passed naught, linearly within the step.
    share = before / (before - now)
    return replace(
        after,
        back_s=state.t_s + share * h,
        back_rad=state.turned_rad + share * (after.turned_rad - state.turned_rad),
    )


def advance(stone: Stone, state: State, dt_s: float) -> State:
    """The stone ``dt_s`` later: as many equal steps as keep each within
    :data:`STEP` time units."""
    if not (math.isfinite(dt_s) and 0 <= dt_s <= MOST_TIME * time_unit_s(stone)):
        raise ValueError("a stone is advanced forwards, at most 5000 time units at once")
    if dt_s == 0:
        return state
    b = _body(stone)
    count = math.ceil(dt_s / (STEP * time_unit_s(stone)))
    h = dt_s / count
    for _ in range(count):
        state = _stepped(b, state, h)
    return state


@dataclass(frozen=True)
class Modes:
    #: ω_p, ω_r: the pitching's and the rolling's angular frequencies, without spin.
    pitch_rad_s: float
    roll_rad_s: float
    #: ψ_p, ψ_r: each mode's ω⊥ against the axis x, in (−90°, 90°].
    pitch_deg: float
    roll_deg: float


def _h(stone: Stone) -> tuple[float, float, float]:
    """``H = J^{−1/2}·(Γ − 1)·J^{−1/2}`` in units of g/a (eqs. 20, 22)."""
    xi = stone.skew_deg * (math.pi / 180) + math.pi / 2
    c, s = math.cos(xi), math.sin(xi)
    g11 = c * c / stone.across + s * s / stone.along
    g12 = c * s * (1 / stone.across - 1 / stone.along)
    g22 = s * s / stone.across + c * c / stone.along
    return (g11 - 1) / stone.alpha, g12 / math.sqrt(stone.alpha * stone.beta), (g22 - 1) / stone.beta


def _half_turn(deg: float) -> float:
    """An axis's direction, folded into (−90°, 90°]."""
    if deg > 90:
        return deg - 180
    return deg + 180 if deg <= -90 else deg


def modes(stone: Stone) -> Modes:
    """Eq. 24, ``ω_p ≥ ω_r``; each eigenvector of ``H`` from the row of ``H − λ``
    that is not nearly naught, then ``ω⊥ = J^{−1/2}·ω̃⊥``."""
    h11, h12, h22 = _h(stone)
    root = math.sqrt((h11 - h22) ** 2 + 4 * h12 * h12)
    lp, lr = 0.5 * (h11 + h22 + root), 0.5 * (h11 + h22 - root)
    scale = stone.height_m / G
    p = ((lp - h22) / math.sqrt(stone.alpha), h12 / math.sqrt(stone.beta))
    r = (h12 / math.sqrt(stone.alpha), (lr - h11) / math.sqrt(stone.beta))
    return Modes(
        pitch_rad_s=math.sqrt(lp / scale),
        roll_rad_s=math.sqrt(lr / scale),
        pitch_deg=_half_turn(math.degrees(math.atan2(p[1], p[0]))),
        roll_deg=_half_turn(math.degrees(math.atan2(r[1], r[0]))),
    )


def coefficients(stone: Stone) -> tuple[float, float]:
    """``(K_p, K_r)``: eqs. 39 and 40, from the eigenfrequencies."""
    m = modes(stone)
    p2, r2 = m.pitch_rad_s**2, m.roll_rad_s**2
    xi = stone.skew_deg * (math.pi / 180)
    common = -0.5 * math.sin(2 * xi) * (1 / stone.beta - 1 / stone.alpha) * (1 / stone.along - 1 / stone.across)
    return common * p2 / (p2 - r2), common * r2 / (p2 - r2)


def _rocked(stone: Stone, angle_deg: float, speed: float) -> Vector:
    w = speed * math.sqrt(G / stone.height_m)
    angle = angle_deg * (math.pi / 180)
    return w * math.cos(angle), w * math.sin(angle), 0.0


def spun(stone: Stone, spin: float) -> State:
    """Spun at ``spin`` rad/s (anticlockwise from above if positive), level,
    with the hand's wobble along the mode the spin feeds."""
    most = MOST_SPIN * math.sqrt(G / stone.height_m)
    if not (math.isfinite(spin) and 0 < abs(spin) <= most):
        raise ValueError(f"a spin is one way or the other, at most {MOST_SPIN:g}·√(g/a)")
    m = modes(stone)
    k_pitch, _ = coefficients(stone)
    wx, wy, _ = _rocked(stone, m.pitch_deg if k_pitch * spin > 0 else m.roll_deg, WOBBLE)
    return State(0.0, (0.0, 0.0, -1.0), (wx, wy, -spin), 0.0, math.copysign(1.0, spin), None, None, 0.0)


def tapped(stone: Stone, where: Push) -> State:
    """Tapped at rest on an end (it pitches) or a side (it rolls), no spin."""
    if where not in ("end", "side"):
        raise ValueError("a stone is tapped on an end or a side")
    m = modes(stone)
    w = _rocked(stone, m.pitch_deg if where == "end" else m.roll_deg, TAP)
    return State(0.0, (0.0, 0.0, -1.0), w, 0.0, 0.0, None, None, 0.0)


def energy(stone: Stone, state: State) -> float:
    """The energy over ``M·g·a``, naught at rest: the centre of mass's motion
    ``v = r × ω``, the turning ``ω·Î·ω/2`` and the lift ``−r·u − a``."""
    b = _body(stone)
    (ux, uy, uz), (wx, wy, wz) = state.u, state.w
    rx, ry, rz = _contact(b, ux, uy, uz)
    vx, vy, vz = ry * wz - rz * wy, rz * wx - rx * wz, rx * wy - ry * wx
    moving = 0.5 * (vx * vx + vy * vy + vz * vz) + 0.5 * (b.kx * wx * wx + b.ky * wy * wy + b.kz * wz * wz)
    return (moving + b.g * (-(rx * ux + ry * uy + rz * uz) - b.a)) / (b.g * b.a)


def _feeding(stone: Stone, spin: float) -> float:
    """``K`` of the mode a spin feeds: ``K_p`` where ``K_p·n > 0``, else ``K_r``."""
    k_pitch, k_roll = coefficients(stone)
    return abs(k_pitch) if k_pitch * spin > 0 else abs(k_roll)


def _gh(stone: Stone, start: State) -> tuple[float, float, float]:
    """``(n_i, n₀, K)``: the start's spin, the spin that would carry its whole
    energy (``I_eff = I_zz``, eq. 54) and ``K`` of the mode the spin feeds."""
    if start.push == 0:
        raise ValueError("Garcia & Hubbard's spin starts from a spin")
    n_i = spin_rad_s(start)
    e = energy(stone, start) * G * stone.height_m
    return n_i, math.sqrt(2 * e / (stone.gamma * stone.height_m**2)), _feeding(stone, n_i)


def gh_spin_rad_s(stone: Stone, start: State, t_s: float) -> float:
    """Garcia & Hubbard's spin ``t_s`` after the push (eqs. 55, 57)."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the push on")
    n_i, n0, k = _gh(stone, start)
    ni = abs(n_i)
    fall = (n0 + ni) * math.exp(-n0 * k * t_s)
    # The push's sense times a spin that runs from n_i through naught to −n₀.
    return math.copysign(1.0, n_i) * n0 * (fall - (n0 - ni)) / (fall + (n0 - ni))


def gh_reversal_s(stone: Stone, start: State) -> float | None:
    """Garcia & Hubbard's time for reversal (eqs. 56, 58); none without skew."""
    n_i, n0, k = _gh(stone, start)
    ni = abs(n_i)
    if k == 0 or n0 <= ni:
        return None
    return math.log((n0 + ni) / (n0 - ni)) / (n0 * k)


def gh_turns(stone: Stone, start: State) -> float | None:
    """The turns until then, ``∫|n| dt/(2π) = ln(n₀²/(n₀² − n_i²))/(2π·K)``
    (derived from eq. 53)."""
    n_i, n0, k = _gh(stone, start)
    if k == 0 or n0 <= abs(n_i):
        return None
    return math.log(n0 * n0 / (n0 * n0 - n_i * n_i)) / (2 * math.pi * k)


@dataclass(frozen=True)
class Run:
    #: Every ``every_s``, from the push: the time, the spin in turns a second,
    #: the turns so far and the largest tilt since the sample before.
    times_s: tuple[float, ...]
    spins_hz: tuple[float, ...]
    turns: tuple[float, ...]
    tilts_deg: tuple[float, ...]
    #: The last state: its first reversal, if any.
    last: State


def run(stone: Stone, start: State, duration_s: float, every_s: float) -> Run:
    """``start`` stepped for ``duration_s`` at full steps of :data:`STEP` time
    units, sampled every whole number of steps nearest ``every_s``."""
    unit = time_unit_s(stone)
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_TIME * unit):
        raise ValueError("a run lasts up to 5000 time units")
    if not (math.isfinite(every_s) and STEP * unit <= every_s <= duration_s):
        raise ValueError("a run is sampled at most every step, at least once")
    b, h = _body(stone), STEP * unit
    stride = round(every_s / h)
    steps = round(duration_s / h)
    out: tuple[list[float], list[float], list[float], list[float]] = ([], [], [], [])
    state = replace(start, peak_deg=tilt_deg(start))
    for k in range(steps + 1):
        if k % stride == 0:
            kept = (state.t_s, spin_rad_s(state) / (2 * math.pi), state.turned_rad / (2 * math.pi), state.peak_deg)
            for column, value in zip(out, kept, strict=True):
                column.append(value)
            state = replace(state, peak_deg=tilt_deg(state))
        if k < steps:
            state = _stepped(b, state, h)
    return Run(tuple(out[0]), tuple(out[1]), tuple(out[2]), tuple(out[3]), state)


@dataclass(frozen=True)
class RattlebackFigures:
    #: t̃ = √(a/g), and the two rockings' frequencies without spin.
    time_unit_s: float
    pitch_hz: float
    roll_hz: float
    #: K_p, K_r, and how many times faster a spin feeds the pitching.
    k_pitch: float
    k_roll: float
    #: Now: the spin in turns a second, the turns so far, the tilt, the energy over M·g·a.
    spin_hz: float
    turns: float
    tilt_deg: float
    energy: float
    #: The energy's share in the rocking: all but the spin's ``I_zz·n²/2``.
    rocking: float
    #: When it turned back, and after how many turns; none yet.
    back_s: float | None
    back_turns: float | None


def figures(stone: Stone, state: State) -> RattlebackFigures:
    """The page's numbers for ``stone`` in ``state``."""
    m = modes(stone)
    k_pitch, k_roll = coefficients(stone)
    e, n = energy(stone, state), spin_rad_s(state)
    return RattlebackFigures(
        time_unit_s=time_unit_s(stone),
        pitch_hz=m.pitch_rad_s / (2 * math.pi),
        roll_hz=m.roll_rad_s / (2 * math.pi),
        k_pitch=k_pitch,
        k_roll=k_roll,
        spin_hz=n / (2 * math.pi),
        turns=state.turned_rad / (2 * math.pi),
        tilt_deg=tilt_deg(state),
        energy=e,
        rocking=0.0 if e <= 0 else 1 - stone.gamma * stone.height_m * n * n / (2 * G * e),
        back_s=state.back_s,
        back_turns=None if state.back_rad is None else state.back_rad / (2 * math.pi),
    )
