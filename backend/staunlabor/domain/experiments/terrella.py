"""The terrella: electrons rain on a magnetised globe and come down only in rings
round its poles, never on the side they come from.

The exhibit is a small metal globe with a magnet inside, in a large glass sphere
of thin gas. A voltage sends electrons at it; where they run into the gas near
the globe it glows, in rings round the poles: an aurora in miniature (Birkeland,
around 1900). Changing the magnet moves the rings.

**The model** is Störmer's: electrons from far away, each given its energy, in
the field of a magnetic dipole at the globe's centre. The Lorentz force
``q·v × B`` turns an electron and never speeds it up or slows it down, so it
flies at one speed ``v`` along a path whose direction turns as

    dv̂/ds = (q/p)·v̂ × B,

``s`` the length along the path, ``p = γ·m·v`` its momentum. The dipole's
field, ``B = μ₀/(4π)·[3r(M·r)/r⁵ − M/r³]``, is given by its strength at the
globe's equator, ``B₀ = μ₀M/(4πa³)``, ``a`` the globe's radius. In globe radii
and in ``B₀`` the path depends on one number only, ``κ = a/r_g``, the globe's
radius over the gyroradius ``r_g = p/(e·B₀)`` an electron would have in the
equator's field; Störmer's length is ``C_st = √(μ₀M·e/(4πp)) = a·√κ``.

**What Störmer found.** The field turns back every electron from far away that
would come nearer than ``r = C_st·cos²λ/(1 + √(1 + cos³λ))`` at the magnetic
latitude ``λ`` (Shepherd & Kress, *Space Weather* 2007, Eq. 3). Where that
boundary lies outside the globe, no electron can strike it: the strikes stay
above the latitude :func:`stormer_latitude_deg` gives, in two rings round the
poles. The engine does not assume this; it traces the electrons and the
boundary is what they show.

**The stream.** The electrons come from the left (``−x``), as a stream from
the Sun would, launched :data:`LAUNCH_X` globe radii from the centre, each with
the same energy, its direction within :data:`SPREAD` (as a tangent) of the
stream's. They are launched from a window across the stream: ``y`` from
``−(1.5 + C/2)`` to ``1.5 + 2C`` and ``z`` within ``±(1.5 + C)``, ``C`` the
Störmer length in globe radii. Electrons passing farther out cannot reach the globe:
an electron's azimuthal momentum, ``p_φ = ρ·p·v̂_φ + q·ρ·A_φ``, stays as it
started (Störmer's integral), and at the globe it is small; the tests trace
electrons from beyond the window and none strikes. Each electron's draws come
from Mulberry32 seeded with the stream's seed plus its number.

**The step** is Boris's rotation (the particle-in-cell codes' mover): the
direction turned by ``t = −κ·h/2·b``, ``u' = u + u × t``, ``u⁺ = u + u' × 2t/(1 +
t²)``, then the position moved by ``h·u⁺``. With no electric field the step is a
pure rotation, so the speed stays exactly what it was (to the last bits). The
step length ``h`` is the shorter of ``TURN/(κ|b|)`` (the direction turns at
most :data:`TURN` a step) and :data:`REACH` times the distance from the centre;
as it changes from step to step, the turn uses the mean of the step before and
this one, which keeps Störmer's integral within half a percent of where it began (the
same step's turn alone let it drift until electrons struck where Störmer
forbids). Only sums, products, quotients and square roots, also for the
dipole's tilt (a series for its cosine and sine), so the browser's port lands
on the engine's bits: an electron's path is chaotic.

**What it leaves out.** The gas, its glow and the discharge that gives the
electrons their energy (here they are given it, not accelerated by a field);
the electric field and the space charge of the electrons and ions; collisions,
which in the real globe scatter them; the globe's own size against a point
dipole (the magnet inside a real globe is no point). Assumed, as the exhibit's
build is not published: a globe 10 cm across, the field at its equator 34 mT,
the electrons' energy 1 keV.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The elementary charge, C (exact since 2019), and the electron's mass, kg
#: (CODATA 2022); the speed of light, m/s; μ₀/(4π), T·m/A.
ELEMENTARY_CHARGE_C = 1.602176634e-19
ELECTRON_MASS_KG = 9.1093837139e-31
LIGHT_M_S = 299792458.0
MU0_OVER_4PI = 1e-7
#: The electron's rest energy, eV.
REST_EV = ELECTRON_MASS_KG * LIGHT_M_S * LIGHT_M_S / ELEMENTARY_CHARGE_C

#: The globe, assumed: 10 cm across.
GLOBE_RADIUS_M = 0.05
#: The page's start: the field at the globe's equator, T; the electrons'
#: energy, eV; the magnet's tilt towards the stream, degrees.
FIELD_T = 0.034
ENERGY_EV = 1000.0
TILT_DEG = 0.0
#: The sliders' ends.
MIN_FIELD_T = 0.005
MAX_FIELD_T = 0.06
MIN_ENERGY_EV = 250.0
MAX_ENERGY_EV = 5000.0
MOST_TILT_DEG = 60.0

#: Where the stream is launched, globe radii left of the centre.
LAUNCH_X = 16.0
#: The window across the stream, globe radii: ``y`` from ``−(EDGE + NEAR·C)``
#: to ``EDGE + FAR·C``, ``z`` within ``±(EDGE + HIGH·C)``, ``C`` Störmer's length.
WINDOW_EDGE = 1.5
WINDOW_NEAR = 0.5
WINDOW_FAR = 2.0
WINDOW_HIGH = 1.0
#: The stream's spread: a direction's sideways parts are at most this times
#: its part along the stream (5.7°).
SPREAD = 0.1
#: The step: the direction turns at most this far a step, rad; the step is
#: at most this share of the distance from the centre.
TURN = 0.1
REACH = 0.02
#: An electron farther than this, globe radii, and going away has escaped;
#: one still flying after this many steps is caught in the field.
ESCAPE = 32.0
MOST_STEPS = 6000
#: The page's first stream.
SEED = 1
#: A stream at most this long in one call.
MOST_ELECTRONS = 100_000

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5
#: Terms of the tilt's series: far more than |ψ| ≤ π/3 needs for every bit.
_SERIES_TERMS = 24

Kind = Literal["hit", "escaped", "caught"]


@dataclass(frozen=True)
class Terrella:
    #: The magnet's field at the globe's equator, T.
    field_t: float = FIELD_T
    #: The electrons' kinetic energy, eV.
    energy_ev: float = ENERGY_EV
    #: The magnet's north pole leant towards the stream (positive) or away, °.
    tilt_deg: float = TILT_DEG

    def __post_init__(self) -> None:
        if not MIN_FIELD_T <= self.field_t <= MAX_FIELD_T:
            raise ValueError("the field at the equator is 5 to 60 mT")
        if not MIN_ENERGY_EV <= self.energy_ev <= MAX_ENERGY_EV:
            raise ValueError("the electrons carry 0.25 to 5 keV")
        if not -MOST_TILT_DEG <= self.tilt_deg <= MOST_TILT_DEG:
            raise ValueError("the magnet is tilted at most 60° either way")


@dataclass(frozen=True)
class Frame:
    """What a flight needs, in globe radii and in the equator's field: ``κ``,
    the magnet's axis ``(mx, 0, mz)`` and Störmer's length."""

    kappa: float
    mx: float
    mz: float
    stormer: float


@dataclass(frozen=True)
class Flight:
    kind: Kind
    steps: int
    #: The path's length, globe radii.
    length: float
    #: Where it struck the globe (a unit vector), or ``None``.
    strike: tuple[float, float, float] | None
    #: The direction it last flew in: a unit vector, to the last bits.
    direction: tuple[float, float, float]
    #: Every ``keep``-th position and the last, globe radii; empty if not asked.
    path: tuple[tuple[float, float, float], ...] = ()


def cos_sin(angle_rad: float) -> tuple[float, float]:
    """The cosine and sine of ``|angle| ≤ π/2`` by their series, term from
    term: sums and products only, so the browser's port gets the same bits
    (V8's and glibc's ``cos`` differ in the last bit at 41° and 48°)."""
    if abs(angle_rad) > math.pi / 2:
        raise ValueError("the series is summed for angles up to a right angle")
    x2 = angle_rad * angle_rad
    c_term, s_term = 1.0, angle_rad
    c, s = 1.0, angle_rad
    for k in range(1, _SERIES_TERMS):
        c_term = -c_term * x2 / ((2 * k - 1) * (2 * k))
        s_term = -s_term * x2 / ((2 * k) * (2 * k + 1))
        c += c_term
        s += s_term
    return c, s


def momentum(energy_ev: float) -> float:
    """``p = √(E_K² + 2·E_K·mc²)/c``, kg·m/s: the relativistic momentum."""
    total = energy_ev * energy_ev + 2 * energy_ev * REST_EV
    return math.sqrt(total) * ELEMENTARY_CHARGE_C / LIGHT_M_S


def lorentz(energy_ev: float) -> float:
    """``γ = 1 + E_K/(mc²)``."""
    return 1 + energy_ev / REST_EV


def speed_m_s(energy_ev: float) -> float:
    """``v = p/(γm)``."""
    return momentum(energy_ev) / (lorentz(energy_ev) * ELECTRON_MASS_KG)


def gyroradius_m(energy_ev: float, field_t: float) -> float:
    """``r_g = p/(e·B)`` for an electron flying across the field."""
    if field_t <= 0:
        raise ValueError("a gyroradius needs a field")
    return momentum(energy_ev) / (ELEMENTARY_CHARGE_C * field_t)


def moment_a_m2(field_t: float) -> float:
    """The magnet's moment ``M = 4π·a³·B₀/μ₀``, A·m², from its field at the
    globe's equator."""
    return field_t * GLOBE_RADIUS_M * GLOBE_RADIUS_M * GLOBE_RADIUS_M / MU0_OVER_4PI


def kappa(t: Terrella) -> float:
    """``κ = a/r_g``: the globe's radius in gyroradii at its equator."""
    return GLOBE_RADIUS_M / gyroradius_m(t.energy_ev, t.field_t)


def stormer_length_m(t: Terrella) -> float:
    """``C_st = √(μ₀M·e/(4πp)) = a·√κ``, m."""
    return GLOBE_RADIUS_M * math.sqrt(kappa(t))


def frame(t: Terrella) -> Frame:
    k = kappa(t)
    c, s = cos_sin(t.tilt_deg * math.pi / 180)
    return Frame(kappa=k, mx=-s, mz=c, stormer=math.sqrt(k))


def _boundary(c: float) -> float:
    """Störmer's boundary at the latitude whose cosine is ``c``, in Störmer
    lengths: ``cos²λ/(1 + √(1 + cos³λ))``."""
    return c * c / (1 + math.sqrt(1 + c * c * c))


def stormer_cosine(ratio: float) -> float:
    """The cosine of the lowest latitude Störmer lets an electron from far
    away reach at ``ratio`` Störmer lengths from the centre: the boundary
    solved by halving. 1 (the equator) if the boundary lies inside."""
    if ratio <= 0:
        raise ValueError("a distance from the centre is more than nothing")
    if ratio >= _boundary(1.0):
        return 1.0
    lo, hi = 0.0, 1.0
    for _ in range(64):
        mid = (lo + hi) / 2
        if _boundary(mid) < ratio:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def stormer_latitude_deg(t: Terrella) -> float:
    """The lowest magnetic latitude an electron from far away can strike."""
    return math.degrees(math.acos(stormer_cosine(1 / frame(t).stormer)))


def field(f: Frame, x: float, y: float, z: float) -> tuple[float, float, float]:
    """The dipole's field at ``(x, y, z)`` globe radii, in the equator's
    field: ``3r(m̂·r)/r⁵ − m̂/r³``."""
    r2 = x * x + y * y + z * z
    r3 = r2 * math.sqrt(r2)
    r5 = r3 * r2
    md = 3 * (f.mx * x + f.mz * z) / r5
    return md * x - f.mx / r3, md * y, md * z - f.mz / r3


def field_t(t: Terrella, point_m: tuple[float, float, float]) -> tuple[float, float, float]:
    """The field at a point, T (the globe's centre the origin)."""
    a = GLOBE_RADIUS_M
    bx, by, bz = field(frame(t), point_m[0] / a, point_m[1] / a, point_m[2] / a)
    return bx * t.field_t, by * t.field_t, bz * t.field_t


def stormer_integral(f: Frame, p: tuple[float, float, float], u: tuple[float, float, float]) -> float:
    """Störmer's integral, the azimuthal momentum about the magnet's axis over
    ``p·a``: ``(r × v̂)·m̂ − κ·ρ²/r³``, ``ρ`` the distance from the axis (the
    electron's charge is in the sign)."""
    x, y, z = p
    along = (y * u[2] - z * u[1]) * f.mx + (x * u[1] - y * u[0]) * f.mz
    r2 = x * x + y * y + z * z
    axial = f.mx * x + f.mz * z
    return along - f.kappa * (r2 - axial * axial) / (r2 * math.sqrt(r2))


# ── the stream ────────────────────────────────────────────────────────────────


def uniforms(seed: int):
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


def window(f: Frame) -> tuple[float, float, float]:
    """The launch window, globe radii: ``y`` from the first to the second,
    ``z`` within ± the third."""
    c = f.stormer
    return -(WINDOW_EDGE + WINDOW_NEAR * c), WINDOW_EDGE + WINDOW_FAR * c, WINDOW_EDGE + WINDOW_HIGH * c


def launch(f: Frame, seed: int, electron: int) -> tuple[tuple[float, float, float], tuple[float, float, float]]:
    """Electron number ``electron`` of the stream ``seed``: where it starts and
    its direction. Its own generator, from ``seed + electron`` (past 2³² − 1 from
    0); the place evenly in the window, the direction's sideways parts evenly
    in a disc of radius :data:`SPREAD` (a point in the square kept if inside)."""
    if electron < 0:
        raise ValueError("electrons are counted from naught")
    draw = uniforms((seed + electron) & _MASK)
    near, far, high = window(f)
    y = near + (far - near) * next(draw)
    z = high * (2 * next(draw) - 1)
    while True:
        a = 2 * next(draw) - 1
        b = 2 * next(draw) - 1
        if a * a + b * b <= 1:
            break
    a *= SPREAD
    b *= SPREAD
    n = math.sqrt(1 + a * a + b * b)
    return (-LAUNCH_X, y, z), (1 / n, a / n, b / n)


# ── a flight ─────────────────────────────────────────────────────────────────


def _turned(f: Frame, p: tuple[float, float, float], u: tuple[float, float, float], last: float):
    """One step's turn at ``p``: the step's length, and the direction turned
    by Boris's rotation over the mean of the last step and this one."""
    bx, by, bz = field(f, *p)
    r = math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2])
    h = min(TURN / (f.kappa * math.sqrt(bx * bx + by * by + bz * bz)), REACH * r)
    g = -f.kappa * (last + h) / 4
    tx, ty, tz = g * bx, g * by, g * bz
    ux, uy, uz = u
    px = ux + (uy * tz - uz * ty)
    py = uy + (uz * tx - ux * tz)
    pz = uz + (ux * ty - uy * tx)
    k = 2 / (1 + tx * tx + ty * ty + tz * tz)
    sx, sy, sz = k * tx, k * ty, k * tz
    return h, (ux + (py * sz - pz * sy), uy + (pz * sx - px * sz), uz + (px * sy - py * sx))


def _entry(p: tuple[float, float, float], u: tuple[float, float, float]) -> tuple[float, float, float]:
    """Where the straight step from ``p`` along ``u`` enters the globe."""
    x, y, z = p
    xu = x * u[0] + y * u[1] + z * u[2]
    s = -xu - math.sqrt(xu * xu - (x * x + y * y + z * z) + 1)
    return x + s * u[0], y + s * u[1], z + s * u[2]


def fly(f: Frame, start: tuple[float, float, float], direction: tuple[float, float, float], keep: int = 0) -> Flight:
    """One electron from ``start`` until it strikes the globe, escapes or has
    flown :data:`MOST_STEPS` steps; with ``keep``, every ``keep``-th position
    on its way and its last."""
    p, u = start, direction
    last = 0.0
    length = 0.0
    path: list[tuple[float, float, float]] = [p] if keep else []
    for step in range(1, MOST_STEPS + 1):
        h, u = _turned(f, p, u, last)
        q = (p[0] + h * u[0], p[1] + h * u[1], p[2] + h * u[2])
        last = h
        if q[0] * q[0] + q[1] * q[1] + q[2] * q[2] <= 1:
            hit = _entry(p, u)
            dx, dy, dz = hit[0] - p[0], hit[1] - p[1], hit[2] - p[2]
            length += math.sqrt(dx * dx + dy * dy + dz * dz)
            if keep:
                path.append(hit)
            return Flight("hit", step, length, hit, u, tuple(path))
        p = q
        length += h
        if keep and step % keep == 0:
            path.append(p)
        if p[0] * p[0] + p[1] * p[1] + p[2] * p[2] > ESCAPE * ESCAPE and p[0] * u[0] + p[1] * u[1] + p[2] * u[2] > 0:
            return Flight("escaped", step, length, None, u, _closed(path, p, keep, step))
    return Flight("caught", MOST_STEPS, length, None, u, _closed(path, p, keep, MOST_STEPS))


def _closed(path: list, p: tuple[float, float, float], keep: int, step: int) -> tuple:
    """The kept path with the last position, unless the last kept already is."""
    if keep and step % keep != 0:
        path.append(p)
    return tuple(path)


def electron(t: Terrella, seed: int, number: int, keep: int = 0) -> Flight:
    """Electron ``number`` of the stream ``seed``, flown."""
    f = frame(t)
    start, direction = launch(f, seed, number)
    return fly(f, start, direction, keep)


def stream(t: Terrella, seed: int, first: int, count: int) -> tuple[Flight, ...]:
    """Electrons ``first`` to ``first + count − 1`` of the stream ``seed``."""
    if not 0 <= count <= MOST_ELECTRONS:
        raise ValueError("a stream sends up to 100 000 electrons at a time")
    f = frame(t)
    return tuple(fly(f, *launch(f, seed, first + n)) for n in range(count))


# ── what the page shows ──────────────────────────────────────────────────────


def latitude_deg(t: Terrella, strike: tuple[float, float, float]) -> float:
    """A strike's magnetic latitude, degrees: north of the magnet's equator
    positive."""
    f = frame(t)
    return math.degrees(math.asin(max(-1.0, min(1.0, f.mx * strike[0] + f.mz * strike[2]))))


def lowest_latitude_deg(t: Terrella, flights: tuple[Flight, ...]) -> float | None:
    """The ring's edge: the lowest magnetic latitude any strike has, north or
    south; ``None`` before the first strike."""
    lats = [abs(latitude_deg(t, fl.strike)) for fl in flights if fl.strike is not None]
    return min(lats) if lats else None


@dataclass(frozen=True)
class TerrellaFigures:
    #: The electrons' momentum, kg·m/s, speed, m/s, and Lorentz factor.
    momentum: float
    speed_m_s: float
    gamma: float
    #: The gyroradius at the globe's equator and at its poles, m.
    gyroradius_m: float
    pole_gyroradius_m: float
    #: The globe's radius in gyroradii at its equator.
    kappa: float
    #: The magnet's moment, A·m², and Störmer's length, m.
    moment_a_m2: float
    stormer_m: float
    #: Störmer's boundary on the equator, m: ``C_st/(1 + √2)``.
    equator_boundary_m: float
    #: The lowest latitude an electron from far away can strike, °.
    stormer_latitude_deg: float


def figures(t: Terrella) -> TerrellaFigures:
    rg = gyroradius_m(t.energy_ev, t.field_t)
    c_st = stormer_length_m(t)
    return TerrellaFigures(
        momentum=momentum(t.energy_ev),
        speed_m_s=speed_m_s(t.energy_ev),
        gamma=lorentz(t.energy_ev),
        gyroradius_m=rg,
        pole_gyroradius_m=rg / 2,
        kappa=kappa(t),
        moment_a_m2=moment_a_m2(t.field_t),
        stormer_m=c_st,
        equator_boundary_m=c_st * _boundary(1.0),
        stormer_latitude_deg=stormer_latitude_deg(t),
    )
