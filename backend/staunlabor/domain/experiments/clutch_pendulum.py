"""The pendulum with a free disc: a rod swinging from its top end with a heavy
disc on an axle across it, the disc either turning freely on its axle or
clamped to the rod. Free, the pendulum swings faster; clamped, slower.

**The rig** (:class:`Rig`). A uniform rod of length ``ℓ`` and mass ``m``
swings about its top end; a disc (or a wheel with its mass in its rim) of mass
``M`` and radius ``R`` sits on an axle across the rod, its centre ``d`` below
the pivot. Its own moment of inertia about its axle is ``I_s = κ·M·R²``,
``κ = ½`` for a solid disc and 1 for a thin ring (English Wikipedia, "List of
moments of inertia"); the rod's about its end is ``⅓·m·ℓ²``; the disc's centre
adds ``M·d²`` about the pivot (the parallel axis theorem).

**Free or clamped.** Gravity pulls on the disc at its centre and the axle
pushes on it there, so neither turns it about its centre: free on a bearing
without friction, the disc keeps the spin it has (English Wikipedia, "Angular
momentum": the spin about the centre of mass, the orbit about a chosen
centre). Let go at rest, it does not turn at all, and the pendulum swings as
if the disc were a point at its centre, ``I_f = ⅓·m·ℓ² + M·d²`` (the
University of Maryland's lecture demonstration with a bicycle wheel:
"equivalent to a pendulum consisting of the mass of the wheel at the radius
L"). Clamped, it must turn with the rod: ``I_k = I_f + I_s``. Either way
``I·θ'' = −S·g·sin θ``, ``S = m·ℓ/2 + M·d`` the masses times their distances
below the pivot (English Wikipedia, "Pendulum (mechanics)", compound
pendulum), so ``T₀ = 2π·√(I/(S·g))`` for a small swing and
``T = T₀·2K(sin²(A/2))/π`` for one of ``A`` each side (:mod:`pendulum`'s
:func:`period_factor`, imported unchanged).

**The clutch at any moment** (:func:`clamp`, :func:`release`). Clamping is
quick: the clutch's pull on the disc and the disc's on the rod are equal and
opposite, and the pivot's push has no moment about it, so the angular momentum
about the pivot, ``I_f·θ' + I_s·Ω`` (``Ω`` the disc's own rate), is kept and
the two turn as one at ``(I_f·θ' + I_s·Ω)/I_k``; what they had beyond that,
``½·(I_f·I_s/I_k)·(θ' − Ω)²``, goes into the clutch as heat, a perfectly
inelastic collision turned round an axis (English Wikipedia, "Inelastic
collision"; derived). Releasing changes nothing at once: the disc keeps the
rate it had and spins on, and the swing keeps only ``½·I_f·θ'²`` of its
motion. Thrown at a turning point either costs nothing. The clutch is thrown
at once, or it waits for the bottom or the next turning point
(:func:`request`, :func:`advance`), which is found within its step by halving
it 40 times.

**Stepped** by classical Runge–Kutta every millisecond (:func:`advance`); the
turning points (``θ'`` changing sign) are placed by halving too, so a period
read from them is as good as the steps. The disc's mark turns with the rod
while clamped and at the disc's own constant rate while free.

**Sources** (read 2026-12-21). English Wikipedia, "Pendulum (mechanics)"
(§Compound pendulum: the torque, ``T = 2π·√(I_O/(m·g·r⊕))``, the large
swing's ``4K``, the equivalent length, the heavy simple pendulum); "Moment of
inertia" (§Compound pendulums and its example of a thin disc on a thin rod,
built up by the parallel axis theorem); "List of moments of inertia";
"Parallel axis theorem"; "Angular momentum"; "Inelastic collision".
R. E. Berg, University of Maryland Lecture-Demonstration Facility, Question
of the Week 35 (the bicycle wheel tied down and free). A. Estupiñán, M. Pico,
R. Ortiz, arXiv:1812.04140 (2018): a 1 m bar of 1.333 kg with a disc of
1.611 kg and 5 cm radius clamped at eight places, ten swings timed three
times at each. Kater's reversible pendulum (English Wikipedia) was read and is
not used: it needs a second pivot, and the exhibit has one.

**What it leaves out.** Friction in the pivot and in the disc's bearing (a
real bearing drags the disc slowly along), the air; the clutch slipping while
it engages (it locks at once); the disc's thickness and the axle's mass; a
rod that bends.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.pendulum import period_factor

#: The step, s: 1 ms, some 1500 a swing of the page's pendulum.
STEP_S = 0.001
#: Halvings of a step that place a turning point or a throw within it: 1 ms/2⁴⁰ ≈ 10⁻¹⁵ s.
HALVINGS = 40
#: A run's samples a second, and its longest duration.
SAMPLES_PER_S = 50
MOST_S = 300.0
#: The bounds: the rod, the masses, the disc's radius, the start.
LEAST_ROD_M = 0.1
MOST_ROD_M = 5.0
MOST_KG = 100.0
LEAST_DISC_KG = 0.01
LEAST_RADIUS_M = 0.01
MOST_RADIUS_M = 1.0
MOST_START_DEG = 90.0
#: ``κ = I_s/(M·R²)`` about the centre: a solid disc, a ring (a wheel's rim).
SHAPES = {"disc": 0.5, "ring": 1.0}
#: When a thrown clutch acts: at once, at the next pass through the bottom, at the next turning point.
WAITS = ("now", "bottom", "turn")
#: How the page starts: the left disc free, the right clamped, the clutch acting at once.
START_SIDES = ("free", "clamped")
START_WAIT = "now"


@dataclass(frozen=True)
class Rig:
    #: ℓ, m: the rod, from the pivot down, and its mass.
    rod_m: float = 1.0
    rod_kg: float = 0.5
    #: M, R: the disc and its radius; d: its centre below the pivot, m.
    disc_kg: float = 3.0
    radius_m: float = 0.35
    at_m: float = 0.5
    #: ``disc`` (κ = ½) or ``ring`` (κ = 1, a wheel with its mass in its rim).
    shape: str = "disc"
    #: A: let go at rest this far out, °.
    start_deg: float = 20.0

    def __post_init__(self) -> None:
        def within(v: float, lo: float, hi: float) -> bool:
            return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and lo <= v <= hi

        if not within(self.rod_m, LEAST_ROD_M, MOST_ROD_M):
            raise ValueError(f"the rod is {LEAST_ROD_M:g} to {MOST_ROD_M:g} m long")
        if not within(self.rod_kg, 0.0, MOST_KG):
            raise ValueError(f"the rod weighs naught to {MOST_KG:g} kg")
        if not within(self.disc_kg, LEAST_DISC_KG, MOST_KG):
            raise ValueError(f"the disc weighs {LEAST_DISC_KG:g} to {MOST_KG:g} kg")
        if not within(self.radius_m, LEAST_RADIUS_M, MOST_RADIUS_M):
            raise ValueError(f"the disc's radius is {LEAST_RADIUS_M:g} to {MOST_RADIUS_M:g} m")
        if not within(self.at_m, 0.0, self.rod_m):
            raise ValueError("the disc sits on the rod, from the pivot to its end")
        if self.shape not in SHAPES:
            raise ValueError("the disc is a solid disc or a ring")
        if not within(self.start_deg, 0.0, MOST_START_DEG):
            raise ValueError(f"the pendulum starts naught to {MOST_START_DEG:g}° out")
        if not self.rod_kg * self.rod_m + self.disc_kg * self.at_m > 0:
            raise ValueError("a pendulum needs weight below its pivot")


@dataclass(frozen=True)
class State:
    t_s: float
    #: θ, the rod from the vertical, and θ', rad/s.
    theta_rad: float
    omega_rad_s: float
    #: φ, a mark on the disc from straight up, and the disc's own rate Ω, rad/s.
    phi_rad: float
    spin_rad_s: float
    #: Whether the clutch holds the disc to the rod; whether a throw waits for its moment.
    clamped: bool
    waiting: bool = False
    #: What clamping has turned into heat so far, J.
    lost_j: float = 0.0


#: What happened within a step: when, what (``turn``, ``clamp``, ``release``)
#: and a number: the angle at a turning point, °, or the share of the swing's
#: energy a throw kept.
Event = tuple[float, str, float]


def rod_inertia(rig: Rig) -> float:
    """``⅓·m·ℓ²``: the rod about its top end, kg·m²."""
    return rig.rod_kg * rig.rod_m * rig.rod_m / 3


def own_inertia(rig: Rig) -> float:
    """``I_s = κ·M·R²``: the disc about its own axle, kg·m²."""
    return SHAPES[rig.shape] * rig.disc_kg * rig.radius_m * rig.radius_m


def free_inertia(rig: Rig) -> float:
    """``I_f = ⅓·m·ℓ² + M·d²``: the pendulum with the disc free, kg·m²."""
    return rod_inertia(rig) + rig.disc_kg * rig.at_m * rig.at_m


def clamped_inertia(rig: Rig) -> float:
    """``I_k = I_f + I_s``: the pendulum with the disc clamped, kg·m²."""
    return free_inertia(rig) + own_inertia(rig)


def inertia_of(rig: Rig, clamped: bool) -> float:
    return clamped_inertia(rig) if clamped else free_inertia(rig)


def weight_moment(rig: Rig) -> float:
    """``S = m·ℓ/2 + M·d``: the masses times their distances below the pivot, kg·m."""
    return rig.rod_kg * rig.rod_m / 2 + rig.disc_kg * rig.at_m


def equivalent_m(rig: Rig, clamped: bool) -> float:
    """``I/S``: the length of the simple pendulum with the same swing, m."""
    return inertia_of(rig, clamped) / weight_moment(rig)


def small_period_s(rig: Rig, clamped: bool) -> float:
    """``T₀ = 2π·√(I/(S·g))``: a small swing's period."""
    return 2 * math.pi * math.sqrt(equivalent_m(rig, clamped) / G)


def period_s(rig: Rig, clamped: bool, amplitude_deg: float) -> float:
    """``T₀·2K(sin²(A/2))/π``: the exact period of a swing ``amplitude_deg`` each side."""
    return small_period_s(rig, clamped) * period_factor(amplitude_deg)


def fastest_m(rig: Rig, clamped: bool) -> float:
    """Where on the rod the disc makes the period shortest: ``I/S`` is least
    where ``M·d² + m·ℓ·d − (⅓·m·ℓ² + I_s) = 0`` (derived from
    ``d(I/S)/dd = 0``; ``I_s`` only while clamped), or at the rod's end if
    that lies beyond it."""
    a = rod_inertia(rig) + (own_inertia(rig) if clamped else 0.0)
    b = rig.rod_kg * rig.rod_m / 2
    m = rig.disc_kg
    return min((math.sqrt(b * b + m * a) - b) / m, rig.rod_m)


def swing_j(rig: Rig, s: State) -> float:
    """The swing's energy: ``½·I·θ'² + S·g·(1 − cos θ)``, ``I`` as the clutch
    stands; while free, the disc's spin is not the swing's, J."""
    return 0.5 * inertia_of(rig, s.clamped) * s.omega_rad_s**2 + weight_moment(rig) * G * (1 - math.cos(s.theta_rad))


def energy_j(rig: Rig, s: State) -> float:
    """All of it: the swing's and, while free, the disc's spin ``½·I_s·Ω²``, J."""
    return swing_j(rig, s) + (0.0 if s.clamped else 0.5 * own_inertia(rig) * s.spin_rad_s**2)


def amplitude_deg(rig: Rig, s: State) -> float:
    """How far this swing goes each side: ``1 − cos A = E/(S·g)``."""
    c = 1 - swing_j(rig, s) / (weight_moment(rig) * G)
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def start(rig: Rig, clamped: bool) -> State:
    """The pendulum let go at rest ``start_deg`` out, the disc's mark straight up."""
    return State(0.0, math.radians(rig.start_deg), 0.0, 0.0, 0.0, clamped)


def clamp(rig: Rig, s: State) -> State:
    """The clutch closes: ``I_f·θ' + I_s·Ω`` kept, the two turning as one."""
    if s.clamped:
        return replace(s, waiting=False)
    i_f, i_s, i_k = free_inertia(rig), own_inertia(rig), clamped_inertia(rig)
    w = (i_f * s.omega_rad_s + i_s * s.spin_rad_s) / i_k
    # ``½·I_f·θ'² + ½·I_s·Ω² − ½·I_k·w²`` written without the difference, which
    # near a turning point is rounding alone.
    lost = 0.5 * i_f * i_s / i_k * (s.omega_rad_s - s.spin_rad_s) ** 2
    return replace(s, omega_rad_s=w, spin_rad_s=w, clamped=True, waiting=False, lost_j=s.lost_j + lost)


def release(_rig: Rig, s: State) -> State:
    """The clutch opens: nothing changes at once; the disc spins on at the rate it had."""
    return replace(s, clamped=False, waiting=False)


def throw(rig: Rig, s: State) -> State:
    """The clutch thrown over: clamped if free, released if clamped."""
    return release(rig, s) if s.clamped else clamp(rig, s)


def request(rig: Rig, s: State, wait: str) -> State:
    """The hand on the clutch's lever: thrown at once, or set to wait for the
    moment ``wait`` names; a second request while it waits takes it back."""
    if wait not in WAITS:
        raise ValueError("the clutch acts at once, at the bottom or at a turning point")
    if wait == "now":
        return throw(rig, s)
    return replace(s, waiting=not s.waiting)


def _rk4(rig: Rig, s: State, h: float) -> State:
    """One classical Runge–Kutta step of ``θ'' = −(S·g/I)·sin θ``; the disc's
    mark turned with the rod while clamped, at its own rate while free."""
    w2 = weight_moment(rig) * G / inertia_of(rig, s.clamped)
    th, om = s.theta_rad, s.omega_rad_s
    k1t, k1o = om, -w2 * math.sin(th)
    t2, o2 = th + h / 2 * k1t, om + h / 2 * k1o
    k2t, k2o = o2, -w2 * math.sin(t2)
    t3, o3 = th + h / 2 * k2t, om + h / 2 * k2o
    k3t, k3o = o3, -w2 * math.sin(t3)
    t4, o4 = th + h * k3t, om + h * k3o
    k4t, k4o = o4, -w2 * math.sin(t4)
    theta = th + h / 6 * (k1t + 2 * k2t + 2 * k3t + k4t)
    omega = om + h / 6 * (k1o + 2 * k2o + 2 * k3o + k4o)
    if s.clamped:
        phi, spin = s.phi_rad + theta - th, omega
    else:
        phi, spin = s.phi_rad + s.spin_rad_s * h, s.spin_rad_s
    return replace(s, t_s=s.t_s + h, theta_rad=theta, omega_rad_s=omega, phi_rad=phi, spin_rad_s=spin)


def _crossed(before: float, after: float) -> bool:
    return before != 0 and (after == 0 or (before < 0) != (after < 0))


def _watched(s: State, what: str) -> float:
    """Naught at the moment ``what`` names: the bottom (``θ``) or a turning point (``θ'``)."""
    return s.theta_rad if what == "bottom" else s.omega_rad_s


def _within(rig: Rig, s: State, h: float, what: str) -> float:
    """The share of the step ``h`` from ``s`` at which ``what`` is first
    passed, by halving: the first share found past it."""
    before = _watched(s, what)
    lo, hi = 0.0, 1.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if _crossed(before, _watched(_rk4(rig, s, h * mid), what)):
            hi = mid
        else:
            lo = mid
    return hi


def advance(rig: Rig, s: State, h: float, wait: str = START_WAIT) -> tuple[State, list[Event]]:
    """``s`` stepped on by ``h`` (at most a step): a waiting throw made at its
    moment, the turning points passed placed by halving, with their angle."""
    if not (math.isfinite(h) and 0 < h <= STEP_S):
        raise ValueError(f"a step lasts more than nothing and at most {STEP_S * 1000:g} ms")
    events: list[Event] = []
    left = h
    while left > 0:
        nxt, used = _rk4(rig, s, left), left
        due = s.waiting and wait != "now" and _crossed(_watched(s, wait), _watched(nxt, wait))
        if due:
            used = left * _within(rig, s, left, wait)
            nxt = _rk4(rig, s, used)
            if wait == "turn":
                # The turning point itself, where the rod is at rest: what the
                # step leaves of its rate there is below the halving's reach,
                # and kept it would turn a costless throw into rounding's heat.
                nxt = replace(nxt, omega_rad_s=0.0, spin_rad_s=0.0 if nxt.clamped else nxt.spin_rad_s)
        if _crossed(s.omega_rad_s, nxt.omega_rad_s):
            at = nxt if due and wait == "turn" else _rk4(rig, s, used * _within(rig, s, used, "turn"))
            events.append((at.t_s, "turn", math.degrees(at.theta_rad)))
        if due:
            thrown = throw(rig, nxt)
            kept = swing_j(rig, thrown) / swing_j(rig, nxt) if swing_j(rig, nxt) > 0 else 1.0
            events.append((nxt.t_s, "clamp" if thrown.clamped else "release", kept))
            nxt = thrown
        s, left = nxt, left - used
    return s, events


@dataclass(frozen=True)
class ClutchRun:
    #: Samples, SAMPLES_PER_S a second: the time, θ and the disc's mark φ in °.
    t_s: list[float]
    angle_deg: list[float]
    disc_deg: list[float]
    #: Every turning point and throw, in order.
    events: list[Event]
    end: State


def run(
    rig: Rig, clamped: bool, duration_s: float, requests: tuple[float, ...] = (), wait: str = START_WAIT
) -> ClutchRun:
    """The pendulum let go with the clutch ``clamped`` or not, the hand on the
    lever at each of ``requests`` (s, rising) and the clutch acting as ``wait``
    says, for ``duration_s``; a step is split where a request falls within it."""
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_S):
        raise ValueError(f"a run lasts more than nothing and at most {MOST_S:g} s")
    if any(not (math.isfinite(a) and 0 <= a < b) for a, b in itertools.pairwise((*requests, math.inf))):
        raise ValueError("the hand moves the lever at rising moments from the start on")
    s = start(rig, clamped)
    every = round(1 / (SAMPLES_PER_S * STEP_S))
    steps = round(duration_s / STEP_S)
    out = ClutchRun([], [], [], [], s)
    pending = list(requests)
    for i in range(steps + 1):
        if i % every == 0:
            out.t_s.append(s.t_s)
            out.angle_deg.append(math.degrees(s.theta_rad))
            out.disc_deg.append(math.degrees(s.phi_rad))
        if i == steps:
            break
        left = STEP_S
        while pending and pending[0] < s.t_s + left:
            part = pending.pop(0) - s.t_s
            if part > 0:
                s, happened = advance(rig, s, part, wait)
                out.events.extend(happened)
                left -= part
            s = request(rig, s, wait)
        s, happened = advance(rig, s, left, wait)
        out.events.extend(happened)
    return replace(out, end=s)


def turns(events: list[Event]) -> list[tuple[float, float]]:
    """The turning points among ``events``: when, and the angle there, °."""
    return [(t, v) for t, kind, v in events if kind == "turn"]


def periods(events: list[Event]) -> list[float]:
    """The periods the turning points among ``events`` give: each from a
    turning point to the next but one, on the same side."""
    at = [t for t, _ in turns(events)]
    return [at[i + 2] - at[i] for i in range(len(at) - 2)]


@dataclass(frozen=True)
class ClutchFigures:
    #: The moments of inertia: the rod, the disc about its axle, free, clamped, kg·m².
    rod_kg_m2: float
    own_kg_m2: float
    free_kg_m2: float
    clamped_kg_m2: float
    #: S, kg·m; the equivalent lengths free and clamped, m.
    weight_kg_m: float
    free_length_m: float
    clamped_length_m: float
    #: Small swings' periods and the start's, free and clamped, s; the clamped over the free.
    free_small_s: float
    clamped_small_s: float
    free_period_s: float
    clamped_period_s: float
    ratio: float
    #: The disc's share of the clamped pendulum's inertia; the swing's energy kept when the clutch is thrown
    #: at the bottom, either way.
    own_share: float
    kept: float
    #: That swing after, °; the disc's spin after a release at the bottom of the clamped swing, rpm.
    after_deg: float
    spin_rpm: float
    #: Where on the rod the period is shortest, free and clamped, m.
    fastest_free_m: float
    fastest_clamped_m: float


def figures(rig: Rig) -> ClutchFigures:
    """The page's numbers for ``rig`` that need no run."""
    i_f, i_k = free_inertia(rig), clamped_inertia(rig)
    kept = i_f / i_k
    drop = 1 - math.cos(math.radians(rig.start_deg))
    return ClutchFigures(
        rod_kg_m2=rod_inertia(rig),
        own_kg_m2=own_inertia(rig),
        free_kg_m2=i_f,
        clamped_kg_m2=i_k,
        weight_kg_m=weight_moment(rig),
        free_length_m=equivalent_m(rig, False),
        clamped_length_m=equivalent_m(rig, True),
        free_small_s=small_period_s(rig, False),
        clamped_small_s=small_period_s(rig, True),
        free_period_s=period_s(rig, False, rig.start_deg),
        clamped_period_s=period_s(rig, True, rig.start_deg),
        ratio=math.sqrt(i_k / i_f),
        own_share=own_inertia(rig) / i_k,
        kept=kept,
        after_deg=math.degrees(math.acos(1 - kept * drop)),
        spin_rpm=math.sqrt(2 * weight_moment(rig) * G * drop / i_k) * 60 / (2 * math.pi),
        fastest_free_m=fastest_m(rig, False),
        fastest_clamped_m=fastest_m(rig, True),
    )
