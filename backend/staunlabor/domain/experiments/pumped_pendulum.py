"""The pendulum pumped by its rope: a heavy bob on a rope over a pulley, the
rope pulled in and let out again by a hand, and the swing that grows from it.

The exhibit is a weight on a rope that runs up over a pulley and down to a
handle. The visitor never touches the weight: they only pull the rope in a
little and let it out again, and in the right rhythm the swing grows, twice a
swing, much as the tiraboleiros of Santiago de Compostela pump their censer, the
Botafumeiro (German Wikipedia, "Botafumeiro": the rope shortened "beim
Durchgang durch den Tiefpunkt" and let out "an den Wendepunkten").

**The swing** (:func:`advance`). A point bob on a rope of length ``L`` from the
pulley, ``θ`` from the vertical: ``θ'' = −(g/L)·sin θ − c·θ'``, with ``c = 2γ``
the damping of Butikov's model (eq. (9) of the paper below: ``φ̈ + 2γφ̇ +
ω² sin φ = 0``), set by a quality ``Q = ω₀/(2γ)`` taken at the long rope,
``Q`` = 100 (assumed: a heavy bob whose swing halves in about a minute), or
none. Stepped by classical Runge–Kutta every 2 ms.

**A pull** (:func:`pull_in`, :func:`let_out`). The hand pulls quickly, so the
rope's length jumps between ``L₁`` and ``L₂ = L₁·(1 − s)``: ``θ`` stays, and as
the rope's pull passes through the pulley's axis it has no moment about it, so
the angular momentum ``m·L²·θ'`` is kept: ``θ' ← θ'·(L₁/L₂)²`` pulling in,
``θ' ← θ'·(L₂/L₁)²`` letting out (Butikov: "the angular momentum L = J φ̇ =
M l² φ̇ is conserved"). What the hand gives the bob is the jump of its energy
``½·L²·θ'² − g·L·cos θ`` a kilogram.

**The hand that follows the swing** (:func:`advance` with ``auto``). It pulls
when the swing's phase ``χ = atan2(θ·Ω, θ')``, ``Ω = √(g/L)``, passes the
timing ``δ`` (mod 180°: twice a swing) and lets out when it passes ``δ + 90°``;
``δ = 0`` pulls as the bob passes the bottom and lets out at the turning points,
Butikov's feedback "for the most effective and rapid pumping", the same convention as
McMillan et al.'s place in the swing from the bottom to the turning point. Each
moment is found within its step by halving the step 40 times, and the jump is
made there. Pulled at the bottom and let out at the turning points, a pull
multiplies ``1 − cos A`` of the next turning point by ``(L₁/L₂)³`` (Butikov's
eq. (4), ``E₂ = E₁·((1 + m)/(1 − m))³``), about ``1 + 6m`` for a small depth
``m = (L₁ − L₂)/(L₁ + L₂)`` (his eq. (5)); the reverse divides it by the same
(his "reversing the phase of modulation"); with damping it grows only above
his threshold ``m = π/(6Q)`` (eq. (8)). A swing at rest never starts: there is no
phase to follow, and a pull at rest only lifts the bob.

**The rope's pull** (:func:`tension`). ``T/(m·g) = cos θ + L·θ'²/g``: at the
bottom ``3 − 2·cos A``, at the turning points ``cos A``; pulling in where the
rope pulls hard and letting out where it pulls little gives the swing
``(T − T′)·ΔL`` (McMillan, Blasing and Whitney 2013). Below zero a rope goes
slack and the bob would fall: :func:`advance` stops there (``"slack"``).

**Sources** (read 2026-12-19). E. I. Butikov, "Pendulum with a square-wave
modulated length", Int. J. Non-Linear Mech. 55 (2013) 25–34, read from his
preprint; M. McMillan, D. Blasing, H. M. Whitney, "Radial forcing and Edgar
Allan Poe's lengthening pendulum", Am. J. Phys. 81 (2013) 682, arXiv:1309.2907;
the Botafumeiro's 20.6 m rope raised 2.9 m at each passage from about 13°
(E. Fernández González, TFG Zaragoza 2015, after Sanmartín 1990), its ~82°
after ~17 cycles and ~80 s (J. R. Sanmartín, Am. J. Phys. 52 (1984) 937, the
abstract). Wirkus, Rand and Ruina's "How to Pump a Swing" (1998) was not read.

**What it leaves out.** The rope's mass and stretch, the pulley's friction and
the handle's; a pull that takes time (the jump is instantaneous, Butikov's
square wave); the bob's size and its air drag growing with the square of the
speed (the damping is linear); a swing past the point where the rope goes
slack. The Botafumeiro's 17 cycles need its drag and its pull's duration
(Sanmartín); the ideal model gets there in 8 pulls.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G

#: The step, s: 2 ms, some 1400 a swing of the page's 2 m rope.
STEP_S = 0.002
#: The quality of the swing with friction (assumed): its amplitude halves in
#: ``Q·ln 2/π`` swings, 22 of them.
QUALITY = 100.0
#: Halvings of a step that place a pull within it: 2 ms/2⁴⁰ ≈ 2·10⁻¹⁵ s.
HALVINGS = 40
#: A run's samples a second, and its longest duration.
SAMPLES_PER_S = 50
MOST_S = 300.0
#: The bounds: the long rope, the share of it pulled in, the start.
LEAST_LENGTH_M = 0.5
MOST_LENGTH_M = 25.0
MOST_PULL = 0.25
MOST_START_DEG = 90.0
#: The start amplitude of the small swing the timing's gain is measured on, °.
SMALL_DEG = 2.0
#: Who pulls as the page opens: the reader's own hand, as at the exhibit.
START_HAND = "own"


@dataclass(frozen=True)
class Rope:
    #: L₁: the rope let out, from the pulley's axis to the bob's middle, m.
    length_m: float = 2.0
    #: s: the share of it a pull takes in, so ``L₂ = L₁·(1 − s)``.
    pull: float = 0.05
    #: A: the bob let go at rest this far out on the long rope, °.
    start_deg: float = 10.0
    #: Whether the swing loses energy (Q = 100) or none.
    friction: bool = True
    #: δ: where in the swing the automatic hand pulls, ° after the bottom.
    timing_deg: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.length_m) and LEAST_LENGTH_M <= self.length_m <= MOST_LENGTH_M):
            raise ValueError(f"the rope is {LEAST_LENGTH_M:g} to {MOST_LENGTH_M:g} m long")
        if not (math.isfinite(self.pull) and 0 <= self.pull <= MOST_PULL):
            raise ValueError("a pull takes in naught to a quarter of the rope")
        if not (math.isfinite(self.start_deg) and 0 <= self.start_deg <= MOST_START_DEG):
            raise ValueError(f"the bob starts naught to {MOST_START_DEG:g}° out")
        if not isinstance(self.friction, bool):
            raise ValueError("friction is on or off")
        if not (math.isfinite(self.timing_deg) and -90 <= self.timing_deg <= 90):
            raise ValueError("the hand pulls between 90° before and 90° after the bottom")


@dataclass(frozen=True)
class State:
    t_s: float
    #: θ, from the vertical; θ', rad/s.
    theta_rad: float
    omega_rad_s: float
    #: Whether the rope is pulled in.
    short: bool
    #: What the hand has given the bob so far, J a kilogram.
    work_j_kg: float = 0.0


#: What happened within a step: when, what (``pull``, ``let_out``, ``turn``,
#: ``slack``) and a number: the energy a jump gave, J/kg, or the angle, °.
Event = tuple[float, str, float]


def short_m(rope: Rope) -> float:
    """``L₂ = L₁·(1 − s)``: the rope pulled in."""
    return rope.length_m * (1 - rope.pull)


def length_of(rope: Rope, short: bool) -> float:
    return short_m(rope) if short else rope.length_m


def ratio(rope: Rope) -> float:
    """``q = L₁/L₂``."""
    return rope.length_m / short_m(rope)


def depth(rope: Rope) -> float:
    """Butikov's depth of modulation ``m = (L₁ − L₂)/(L₁ + L₂)``."""
    return (rope.length_m - short_m(rope)) / (rope.length_m + short_m(rope))


def damping_per_s(rope: Rope) -> float:
    """``c = 2γ = ω₀/Q`` at the long rope, or naught without friction."""
    return math.sqrt(G / rope.length_m) / QUALITY if rope.friction else 0.0


def threshold_pull() -> float:
    """The least share a pull must take for a small swing to grow with
    friction, by Butikov's ``m_min = π/(6Q)``: ``s = 2m/(1 + m)``."""
    m = math.pi / (6 * QUALITY)
    return 2 * m / (1 + m)


def small_period_s(length_m: float) -> float:
    """``2π·√(L/g)``: a small swing's period."""
    return 2 * math.pi * math.sqrt(length_m / G)


def energy_j_kg(rope: Rope, s: State) -> float:
    """``½·L²·θ'² − g·L·cos θ``: the bob's energy a kilogram, the pulley's
    height its naught."""
    length = length_of(rope, s.short)
    return 0.5 * length * length * s.omega_rad_s * s.omega_rad_s - G * length * math.cos(s.theta_rad)


def tension(rope: Rope, s: State) -> float:
    """``T/(m·g) = cos θ + L·θ'²/g``: the rope's pull in the bob's weights."""
    length = length_of(rope, s.short)
    return math.cos(s.theta_rad) + length * s.omega_rad_s * s.omega_rad_s / G


def start(rope: Rope) -> State:
    """The bob let go at rest ``start_deg`` out on the long rope."""
    return State(t_s=0.0, theta_rad=math.radians(rope.start_deg), omega_rad_s=0.0, short=False)


def _jump(rope: Rope, s: State, short: bool) -> State:
    """The rope to ``short`` at once: ``θ`` kept, ``L²·θ'`` kept."""
    if s.short == short:
        return s
    before, after = length_of(rope, s.short), length_of(rope, short)
    k = before / after
    moved = replace(s, omega_rad_s=s.omega_rad_s * k * k, short=short)
    return replace(moved, work_j_kg=s.work_j_kg + energy_j_kg(rope, moved) - energy_j_kg(rope, s))


def pull_in(rope: Rope, s: State) -> State:
    """The hand pulls the rope in: ``θ' ← θ'·(L₁/L₂)²``."""
    return _jump(rope, s, True)


def let_out(rope: Rope, s: State) -> State:
    """The hand lets the rope out: ``θ' ← θ'·(L₂/L₁)²``."""
    return _jump(rope, s, False)


def _rk4(rope: Rope, s: State, h: float) -> State:
    """One classical Runge–Kutta step of ``θ'' = −(g/L)·sin θ − c·θ'`` at the rope's length now."""
    w2 = G / length_of(rope, s.short)
    c = damping_per_s(rope)
    th, om = s.theta_rad, s.omega_rad_s
    k1t, k1o = om, -w2 * math.sin(th) - c * om
    t2, o2 = th + h / 2 * k1t, om + h / 2 * k1o
    k2t, k2o = o2, -w2 * math.sin(t2) - c * o2
    t3, o3 = th + h / 2 * k2t, om + h / 2 * k2o
    k3t, k3o = o3, -w2 * math.sin(t3) - c * o3
    t4, o4 = th + h * k3t, om + h * k3o
    k4t, k4o = o4, -w2 * math.sin(t4) - c * o4
    return replace(
        s,
        t_s=s.t_s + h,
        theta_rad=th + h / 6 * (k1t + 2 * k2t + 2 * k3t + k4t),
        omega_rad_s=om + h / 6 * (k1o + 2 * k2o + 2 * k3o + k4o),
    )


def _watch(rope: Rope, s: State) -> float:
    """Naught where the swing's phase is where the hand acts next: the line
    ``χ = δ`` in the plane of ``(θ', θ·Ω)`` while the rope is out (pull), the
    line ``χ = δ + 90°`` while it is in (let out)."""
    a = math.radians(rope.timing_deg + (90.0 if s.short else 0.0))
    w = math.sqrt(G / length_of(rope, s.short))
    return s.theta_rad * w * math.cos(a) - s.omega_rad_s * math.sin(a)


def _crossed(before: float, after: float) -> bool:
    return before != 0 and (after == 0 or (before < 0) != (after < 0))


def _locate(rope: Rope, s: State, h: float, before: float) -> float:
    """The share of the step ``h`` from ``s`` at which the watched line is
    first crossed, by halving: the first share found past it."""
    lo, hi = 0.0, 1.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if _crossed(before, _watch(rope, _rk4(rope, s, h * mid))):
            hi = mid
        else:
            lo = mid
    return hi


def _turned(before: State, after: State) -> bool:
    return _crossed(before.omega_rad_s, after.omega_rad_s)


def advance(rope: Rope, s: State, h: float, auto: bool) -> tuple[State, list[Event]]:
    """``s`` stepped on by ``h`` (at most a step): the automatic hand's pulls
    and let-outs placed where they fall within it, the turning points passed
    (with their angle) and the moment the rope would go slack, where it stops."""
    if not (0 < h <= STEP_S) or not math.isfinite(h):
        raise ValueError(f"a step lasts more than nothing and at most {STEP_S * 1000:g} ms")
    events: list[Event] = []
    left = h
    while left > 0:
        nxt = _rk4(rope, s, left)
        used = left
        hand = auto and _crossed(_watch(rope, s), _watch(rope, nxt))
        if hand:
            used = left * _locate(rope, s, left, _watch(rope, s))
            nxt = _rk4(rope, s, used)
        if _turned(s, nxt):
            events.append((nxt.t_s, "turn", math.degrees(abs(nxt.theta_rad))))
        if tension(rope, nxt) < 0:
            events.append((nxt.t_s, "slack", math.degrees(nxt.theta_rad)))
            return nxt, events
        if hand:
            jumped = let_out(rope, nxt) if nxt.short else pull_in(rope, nxt)
            events.append((nxt.t_s, "let_out" if nxt.short else "pull", jumped.work_j_kg - nxt.work_j_kg))
            nxt = jumped
        s, left = nxt, left - used
    return s, events


@dataclass(frozen=True)
class PumpRun:
    #: Samples, SAMPLES_PER_S a second: the time, θ in °, the rope's length, its pull in weights.
    t_s: list[float]
    angle_deg: list[float]
    length_m: list[float]
    tension: list[float]
    #: Every pull, let-out, turning point and the slack, in order.
    events: list[Event]
    end: State
    #: When the rope went slack; None if it never did.
    slack_s: float | None


def run(rope: Rope, duration_s: float, auto: bool = True) -> PumpRun:
    """The bob let go and the automatic hand at work (or none) for ``duration_s``."""
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_S):
        raise ValueError(f"a run lasts more than nothing and at most {MOST_S:g} s")
    s = start(rope)
    every = round(1 / (SAMPLES_PER_S * STEP_S))
    steps = round(duration_s / STEP_S)
    out = PumpRun([], [], [], [], [], s, None)
    for i in range(steps + 1):
        if i % every == 0:
            out.t_s.append(s.t_s)
            out.angle_deg.append(math.degrees(s.theta_rad))
            out.length_m.append(length_of(rope, s.short))
            out.tension.append(tension(rope, s))
        if i == steps:
            break
        s, happened = advance(rope, s, STEP_S, auto)
        out.events.extend(happened)
        if happened and happened[-1][1] == "slack":
            return replace(out, end=s, slack_s=s.t_s)
    return replace(out, end=s)


def turns(r: PumpRun) -> list[float]:
    """The run's turning points' angles, °, in order."""
    return [v for _, kind, v in r.events if kind == "turn"]


def gain_at(rope: Rope, timing_deg: float) -> float:
    """What one pull and one let-out at the timing ``timing_deg`` do to a small
    swing without friction: ``1 − cos A`` at a turning point over the one
    before, the first two after the bob is let go at :data:`SMALL_DEG`."""
    small = replace(rope, start_deg=SMALL_DEG, friction=False, timing_deg=timing_deg)
    s = start(small)
    found: list[float] = []
    while len(found) < 2:
        s, happened = advance(small, s, STEP_S, True)
        found.extend(v for _, kind, v in happened if kind == "turn")
        if s.t_s > 4 * small_period_s(small.length_m):
            raise ValueError("a small swing turns twice within four periods")
    a, b = (math.radians(v) for v in found[:2])
    return (1 - math.cos(b)) / (1 - math.cos(a))


def gain_rule(rope: Rope, timing_deg: float) -> float:
    """``1 + 3·(ΔL/L₁)·cos 2δ``: :func:`gain_at` to first order in the pull and
    the swing. Derived: McMillan et al.'s ``(T − T′)·ΔL``, with the rope's pull
    ``g·(1 − θ²/2) + L·θ'²`` of a small swing ``θ = A·sin χ`` at ``χ = δ`` and at
    ``δ + 90°``, over its energy ``½·g·L·A²``."""
    return 1 + 3 * rope.pull * math.cos(math.radians(2 * timing_deg))


@dataclass(frozen=True)
class PumpingFigures:
    #: L₂, q = L₁/L₂, the spin's jump q², the swing's factor q³ a pull, Butikov's depth m.
    short_m: float
    ratio: float
    spin: float
    gain: float
    depth: float
    #: Small swings' periods on the long and the short rope, s.
    period_long_s: float
    period_short_s: float
    #: c = 2γ, 1/s; the least pull that keeps a small swing growing with friction.
    damping_per_s: float
    threshold_pull: float
    #: The rope's pull at the bottom and at the turning points of the start's swing, in weights.
    tension_bottom: float
    tension_turn: float
    #: One pull and one let-out at the rope's timing on a small swing, and the first-order rule.
    timing_gain: float
    timing_rule: float


def figures(rope: Rope) -> PumpingFigures:
    """The page's numbers for ``rope`` that need no run."""
    q = ratio(rope)
    a = math.radians(rope.start_deg)
    return PumpingFigures(
        short_m=short_m(rope),
        ratio=q,
        spin=q * q,
        gain=q * q * q,
        depth=depth(rope),
        period_long_s=small_period_s(rope.length_m),
        period_short_s=small_period_s(short_m(rope)),
        damping_per_s=damping_per_s(rope),
        threshold_pull=threshold_pull(),
        tension_bottom=3 - 2 * math.cos(a),
        tension_turn=math.cos(a),
        timing_gain=gain_at(rope, rope.timing_deg),
        timing_rule=gain_rule(rope, rope.timing_deg),
    )
