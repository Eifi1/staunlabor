"""The clock's escapement: a seconds pendulum kept swinging by a falling
weight, a push at each beat, and what the push and the swing's size do to
the clock's rate.

The exhibit is a longcase clock's movement opened up: the pendulum, the
anchor on its arbor above, the escape wheel under the anchor's two pallets,
and the weight on its cord. Each swing lets the wheel on by half a tooth and
gives the pendulum a small push; with the weight unhooked the swing dies
down within hours, with it the clock keeps time for a week.

**The pendulum** (Hoyng, "Dynamics and performance of clock pendulums",
*Am. J. Phys.* 82, 1053, 2014, his eq. 1): ``θ'' = −ω₀²·sin θ − (ω₀/Q)·θ' + τ/I``,
a point bob of 15 lb (Wikipedia, "Pendulum": "A common weight for seconds
pendulum bobs is 15 lb") at the length whose small swing takes 2 s (a seconds
pendulum, 0.994 m), damped by a force proportional to its speed. ``Q`` is
"2π times the energy stored in the pendulum, divided by the energy lost to
friction during each oscillation period", and the swings it takes to die to
``1/e``, times π (Wikipedia, "Pendulum", §Q factor); a home clock's is some
10,000.

**The weight** (:func:`power_w`). The Antiquarian Horological Society's eight-day
longcase clock "typically runs on a 12lb weight", which "drops about 5 feet in
the eight days", about 1/8500 W (O. Cooke, "Time and efficiency", 2013):
``P = m·g·h/t``. The wheels let it fall the same 2.2 µm at every beat, so the
work per beat is ``m·g·h/N`` with ``N`` = 691,200 beats in eight days. Of that
work a quarter reaches the pendulum (:data:`REACH`, assumed: friction in the
wheels and the escapement's drops take the rest; Headrick finds the common
escapements below half on their own; and Wikipedia's 3° with a 15 lb bob at
Q 10,000 need 24 % of the 12 lb weight's work).

**The two escapements.** The *deadbeat* (Graham's) holds the wheel still on its
pallets' dead faces and lets a tooth push only while the pendulum passes the
pallets' impulse faces: modelled as Hoyng's single-impulse escapement (his
appendix C), the beat's work given at once where the swing passes ``θ = a``
along its way (``a`` < 0 before the middle, > 0 after), ``ω → ±√(ω² + 2E/I)``.
The *anchor* (the recoil escapement) pushes the pendulum the whole swing:
Hoyng's model escapement (his §III B), a constant torque that turns over when
the swing passes ``±φ₀`` outwards, ``φ₀`` = 0.03 rad as his; past ``φ₀`` the
tooth pushes the wheel back (the recoil) until the swing returns, then pushes
the pendulum through the middle to ``−φ₀``. Its torque is set so that it gives
the same work a beat, ``2·μ·φ₀``.

**The rate.** Airy (*Trans. Camb. Phil. Soc.* III, 105, 1830, read in 1826):
"If then an impulse be given when the pendulum is at its lowest point, c is 0,
and the time of vibration is unaffected"; given before the lowest point it
shortens the swing, after it lengthens it, and the recoil escapement's push
"always diminishes the time". Hoyng's averaged equations (his eqs. 10, 20,
C5, C6) give the same: a rate of ``1 − λ²/16`` (the circular error) plus
``−ε·tan ψ₁`` (the deadbeat, ``sin ψ₁ = a/λ``) or ``+ε·√(λ²/φ₀² − 1)`` (the
anchor), ``ε = 1/(2Q)``. The engine does not average: it steps the pendulum by
Runge–Kutta every 5 ms, places each push or turn of the torque within its step
by halving, and finds the steady swing as the fixed point of the map from one
beat to the next, by the secant method. The clock's gain a day is
``86400·(T₀/T − 1)``; the part of it the circular error makes, from the exact
period at the swing's size (``pendulum.period_factor``), the rest the
escapement's.

**The settling** (:func:`swing_at`): Hoyng's averaged energy, ``λ²`` relaxing
to the steady swing with ``e^(−ω₀·t/Q)`` (his eq. 18), from a start by hand.

**What it leaves out.** The bob's size and the rod's mass (a point bob); air's
drag growing with the speed's square and the suspension spring; the pallets'
real shapes (a real anchor's curved faces hold the swing nearly fixed as the
weight changes; this one's swing grows with the weight's square root); the
drops' and the locking faces' friction; the wheel's own inertia; the weight
as the wheels' torque varying with the cord; temperature and the air's
pressure.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.pendulum import period_factor

#: The avoirdupois pound and the foot, exact; a day.
LB_KG = 0.45359237
FOOT_M = 0.3048
DAY_S = 86_400.0

#: The seconds pendulum: a small swing takes 2 s, each beat a second.
SMALL_PERIOD_S = 2.0
OMEGA0 = 2 * math.pi / SMALL_PERIOD_S
LENGTH_M = G / OMEGA0**2
#: The bob, 15 lb, as a point at the pendulum's length.
BOB_KG = 15 * LB_KG
INERTIA = BOB_KG * LENGTH_M**2

#: The weight: 12 lb falling 5 ft in eight days, a beat a second.
START_WEIGHT_KG = 12 * LB_KG
FALL_M = 5 * FOOT_M
RUN_S = 8 * DAY_S
BEATS = RUN_S / (SMALL_PERIOD_S / 2)
#: The share of the weight's work that reaches the pendulum (assumed).
REACH = 0.25
#: The anchor's turn-over angle, Hoyng's φ₀.
ANCHOR_DROP_RAD = 0.03

#: Runge–Kutta's step, the halvings that place a push within it.
STEP_S = 0.005
HALVINGS = 40
#: The swing a hand starts the pendulum with.
START_DEG = 5.0
#: How much heavier the weight the page compares with is.
HEAVIER = 1.1

KINDS = ("deadbeat", "anchor")
WEIGHT_KG = (0.5, 20.0)
MOST_PLACE_DEG = 2.0
QUALITY = (300.0, 110_000.0)

#: The secant's tolerance, a share of the speed, and its most rounds.
_SECANT_TOL = 1e-13
_SECANT_ROUNDS = 40


@dataclass(frozen=True)
class Clock:
    #: The driving weight.
    weight_kg: float = START_WEIGHT_KG
    #: "deadbeat" (Graham's) or "anchor" (the recoil escapement).
    kind: str = "deadbeat"
    #: The deadbeat's push, along the swing: < 0 before the middle, > 0 after.
    place_deg: float = 0.0
    #: The pendulum's quality factor.
    q: float = 10_000.0
    #: The weight on its cord; unhooked, the pendulum swings free.
    hooked: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.weight_kg) and WEIGHT_KG[0] <= self.weight_kg <= WEIGHT_KG[1]):
            raise ValueError(f"the weight is {WEIGHT_KG[0]:g} to {WEIGHT_KG[1]:g} kg")
        if self.kind not in KINDS:
            raise ValueError("the escapement is the deadbeat or the anchor")
        if not (math.isfinite(self.place_deg) and abs(self.place_deg) <= MOST_PLACE_DEG):
            raise ValueError(f"the push comes at most {MOST_PLACE_DEG:g}° before or after the middle")
        if not (math.isfinite(self.q) and QUALITY[0] <= self.q <= QUALITY[1]):
            raise ValueError(f"the quality factor is {QUALITY[0]:g} to {QUALITY[1]:g}")
        if not isinstance(self.hooked, bool):
            raise ValueError("the weight is hooked on or not")


@dataclass(frozen=True)
class State:
    t_s: float
    theta_rad: float
    omega_rad_s: float
    #: +1 while the escapement's next act is on a swing to the right, −1 to the left.
    side: int
    #: The escapement's acts so far: beats, half a tooth each.
    beats: int


#: An event within a step: when, what, and for a "turn" its angle (°), for a
#: "beat" the beats so far (the act's angle is its place, by definition).
Event = tuple[float, str, float]


def power_w(weight_kg: float) -> float:
    """``P = m·g·h/t``: the weight's power over its eight days' fall."""
    return weight_kg * G * FALL_M / RUN_S


def beat_j(clock: Clock) -> float:
    """``E = REACH·m·g·h/N``: the work a beat brings the pendulum; naught unhooked."""
    return REACH * power_w(clock.weight_kg) * RUN_S / BEATS if clock.hooked else 0.0


def place_rad(clock: Clock) -> float:
    """Where along the swing the escapement acts: the deadbeat's push, the anchor's turn-over."""
    return math.radians(clock.place_deg) if clock.kind == "deadbeat" else ANCHOR_DROP_RAD


def _drive(clock: Clock, beat: float, side: int) -> float:
    """``τ/I``: the anchor's torque, ``μ = E/(2φ₀)``, on the inertia; naught for the deadbeat."""
    if clock.kind != "anchor" or beat == 0:
        return 0.0
    return side * beat / (2 * ANCHOR_DROP_RAD) / INERTIA


def bob_j(amplitude_rad: float) -> float:
    """``M·g·L·(1 − cos λ)``: the pendulum's energy at a swing of ``λ``."""
    return BOB_KG * G * LENGTH_M * (1 - math.cos(amplitude_rad))


def averaged_rad(q: float, beat: float) -> float:
    """Hoyng's steady swing, ``λ² = e/(2πε)`` with ``e = 2E/(M·g·L)`` a period
    and ``ε = 1/(2Q)``: ``λ = √(2·Q·E/(π·M·g·L))``."""
    return math.sqrt(2 * q * beat / (math.pi * BOB_KG * G * LENGTH_M))


def circular_s_day(amplitude_rad: float) -> float:
    """``86400·(1/(T/T₀) − 1)``: what the swing's size alone costs the clock a
    day, from the exact period (``pendulum.period_factor``)."""
    return DAY_S * (1 / period_factor(math.degrees(amplitude_rad)) - 1)


def averaged_escapement_s_day(clock: Clock) -> float | None:
    """Hoyng's escapement error a day at his averaged swing ``λ``: the
    deadbeat's ``−ε·tan ψ₁``, ``sin ψ₁ = a/λ`` (his eq. C6), the anchor's
    ``ε·√(λ²/φ₀² − 1)`` (his eq. 20), ``ε = 1/(2Q)``; ``None`` where the swing
    does not reach the escapement's place."""
    beat, place = beat_j(clock), place_rad(clock)
    lam, eps = averaged_rad(clock.q, beat), 1 / (2 * clock.q)
    if beat == 0 or lam <= abs(place):
        return None
    if clock.kind == "anchor":
        return DAY_S * eps * math.sqrt(lam * lam / (place * place) - 1)
    return -DAY_S * eps * math.tan(math.asin(place / lam))


def start(start_deg: float = START_DEG) -> State:
    """The pendulum let go by hand at ``start_deg`` to the right, at rest."""
    if not (math.isfinite(start_deg) and 0 < start_deg < 90):
        raise ValueError("the hand starts the swing more than 0° and less than 90° out")
    return State(t_s=0.0, theta_rad=math.radians(start_deg), omega_rad_s=0.0, side=-1, beats=0)


def _rk4(clock: Clock, beat: float, s: State, h: float) -> State:
    """One classical Runge–Kutta step of ``θ'' = −ω₀²·sin θ − (ω₀/Q)·θ' + τ/I``."""
    w2, c, d = OMEGA0 * OMEGA0, OMEGA0 / clock.q, _drive(clock, beat, s.side)
    th, om = s.theta_rad, s.omega_rad_s
    k1t, k1o = om, -w2 * math.sin(th) - c * om + d
    t2, o2 = th + h / 2 * k1t, om + h / 2 * k1o
    k2t, k2o = o2, -w2 * math.sin(t2) - c * o2 + d
    t3, o3 = th + h / 2 * k2t, om + h / 2 * k2o
    k3t, k3o = o3, -w2 * math.sin(t3) - c * o3 + d
    t4, o4 = th + h * k3t, om + h * k3o
    k4t, k4o = o4, -w2 * math.sin(t4) - c * o4 + d
    return replace(
        s,
        t_s=s.t_s + h,
        theta_rad=th + h / 6 * (k1t + 2 * k2t + 2 * k3t + k4t),
        omega_rad_s=om + h / 6 * (k1o + 2 * k2o + 2 * k3o + k4o),
    )


def _watch(clock: Clock, s: State) -> float:
    """``side·θ − a``: crosses from below naught to naught or more where the
    swing passes the escapement's place on its way."""
    return s.side * s.theta_rad - place_rad(clock)


def _crossed(before: float, after: float) -> bool:
    return before < 0 <= after


def _turned(before: float, after: float) -> bool:
    return before != 0 and (after == 0 or (before < 0) != (after < 0))


def _locate(clock: Clock, beat: float, s: State, h: float, watch: str) -> float:
    """The share of the step ``h`` from ``s`` where the escapement's place
    (``watch`` "beat") or the turning point ("turn") is first passed, by
    halving: the first share found past it."""
    lo, hi = 0.0, 1.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        nxt = _rk4(clock, beat, s, h * mid)
        if watch == "beat":
            past = _crossed(_watch(clock, s), _watch(clock, nxt))
        else:
            past = _turned(s.omega_rad_s, nxt.omega_rad_s)
        if past:
            hi = mid
        else:
            lo = mid
    return hi


def _act(clock: Clock, beat: float, s: State) -> State:
    """The escapement acts: the deadbeat's push, ``ω → ±√(ω² + 2E/I)``, or the
    anchor's torque turning over; either way the wheel goes on half a tooth."""
    omega = s.omega_rad_s
    if clock.kind == "deadbeat" and beat > 0:
        omega = math.copysign(math.sqrt(omega * omega + 2 * beat / INERTIA), s.side)
    return replace(s, omega_rad_s=omega, side=-s.side, beats=s.beats + 1)


def _turn_between(clock: Clock, beat: float, s: State, h: float) -> float:
    """The angle where the swing turns within the step ``h`` from ``s``."""
    return abs(_rk4(clock, beat, s, h * _locate(clock, beat, s, h, "turn")).theta_rad)


def advance(clock: Clock, s: State, h: float = STEP_S) -> tuple[State, list[Event]]:
    """``s`` stepped on by ``h`` (at most a step): the escapement's acts placed
    where they fall within it, the turning points passed with their angle."""
    if not (math.isfinite(h) and 0 < h <= STEP_S):
        raise ValueError(f"a step lasts more than nothing and at most {STEP_S * 1000:g} ms")
    beat, events, left = beat_j(clock), [], h
    while left > 0:
        nxt, used = _rk4(clock, beat, s, left), left
        acts = clock.hooked and _crossed(_watch(clock, s), _watch(clock, nxt))
        if acts:
            used = left * _locate(clock, beat, s, left, "beat")
            nxt = _rk4(clock, beat, s, used)
        if _turned(s.omega_rad_s, nxt.omega_rad_s):
            events.append((nxt.t_s, "turn", math.degrees(_turn_between(clock, beat, s, used))))
        if acts:
            nxt = _act(clock, beat, nxt)
            events.append((nxt.t_s, "beat", float(nxt.beats)))
        s, left = nxt, left - used
    return s, events


@dataclass(frozen=True)
class Beat:
    #: The time from one act of the escapement to the next, s.
    beat_s: float
    #: The speed just after the next act, rad/s.
    omega_rad_s: float
    #: The swing's size at its turn between, rad.
    amplitude_rad: float


def beat_map(clock: Clock, beat: float, omega: float) -> Beat | None:
    """One beat: from just after the escapement acted on a swing to the left
    (at ``θ = −a``, speed ``omega``) to just after it acts on the swing back;
    ``None`` where the swing turns back before it reaches the place."""
    s = State(t_s=0.0, theta_rad=-place_rad(clock), omega_rad_s=-omega, side=1, beats=0)
    amplitude = None
    while s.t_s < SMALL_PERIOD_S * 2:
        nxt = _rk4(clock, beat, s, STEP_S)
        if amplitude is None and _turned(s.omega_rad_s, nxt.omega_rad_s):
            amplitude = _turn_between(clock, beat, s, STEP_S)
        if _crossed(_watch(clock, s), _watch(clock, nxt)):
            done = _act(clock, beat, _rk4(clock, beat, s, STEP_S * _locate(clock, beat, s, STEP_S, "beat")))
            if amplitude is None:
                return None
            return Beat(beat_s=done.t_s, omega_rad_s=done.omega_rad_s, amplitude_rad=amplitude)
        s = nxt
    return None


@dataclass(frozen=True)
class Steady:
    amplitude_rad: float
    beat_s: float
    #: The clock's gain a day, ``86400·(T₀/T − 1)``; < 0 loses.
    gain_s_day: float
    #: Of it, what the swing's size costs and what the escapement adds.
    circular_s_day: float
    escapement_s_day: float


def _steady(clock: Clock, beat: float) -> Steady | None:
    """The steady swing: the speed after an act that the next beat gives back,
    ``F(ω) = map(ω) − ω = 0``, by the secant method from Hoyng's averaged
    swing; ``None`` where that swing does not reach the escapement's place."""
    place = place_rad(clock)
    guess = averaged_rad(clock.q, beat)
    if beat == 0 or guess <= abs(place):
        return None
    w0 = OMEGA0 * math.sqrt(2 * (math.cos(place) - math.cos(guess)))
    w1 = w0 * 1.001
    b0, b1 = beat_map(clock, beat, w0), beat_map(clock, beat, w1)
    for _ in range(_SECANT_ROUNDS):
        if b0 is None or b1 is None:
            return None
        f0, f1 = b0.omega_rad_s - w0, b1.omega_rad_s - w1
        if f1 == f0 or abs(w1 - w0) <= _SECANT_TOL * w1:
            break
        w0, w1 = w1, w1 - f1 * (w1 - w0) / (f1 - f0)
        b0, b1 = b1, beat_map(clock, beat, w1)
    if b1 is None:
        return None
    gain = DAY_S * (SMALL_PERIOD_S / (2 * b1.beat_s) - 1)
    circular = circular_s_day(b1.amplitude_rad)
    return Steady(b1.amplitude_rad, b1.beat_s, gain, circular, gain - circular)


def steady(clock: Clock) -> Steady | None:
    """The clock's steady swing and rate; ``None`` where it stops (unhooked, or
    too weak a push to reach the escapement's place)."""
    return _steady(clock, beat_j(clock))


def swing_at(clock: Clock, start_rad: float, t_s: float) -> float:
    """Hoyng's averaged swing ``t_s`` after a start at ``start_rad``: ``λ²``
    relaxing to the steady ``λ*²`` with ``e^(−ω₀·t/Q)``; once below the
    escapement's place, or unhooked, dying freely with ``e^(−ω₀·t/(2Q))``."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")
    rate, place = OMEGA0 / clock.q, abs(place_rad(clock))
    steady_sq = averaged_rad(clock.q, beat_j(clock)) ** 2
    if not clock.hooked or start_rad <= place:
        return start_rad * math.exp(-rate * t_s / 2)
    if steady_sq > place * place:
        return math.sqrt(steady_sq + (start_rad**2 - steady_sq) * math.exp(-rate * t_s))
    # Too weak: driven down to the place, then free.
    reach_s = math.log((start_rad**2 - steady_sq) / (place * place - steady_sq)) / rate
    if t_s <= reach_s:
        return math.sqrt(steady_sq + (start_rad**2 - steady_sq) * math.exp(-rate * t_s))
    return place * math.exp(-rate * (t_s - reach_s) / 2)


def settle_s(clock: Clock, start_rad: float) -> float | None:
    """When the averaged swing comes within a hundredth of the steady one;
    ``None`` where the clock stops."""
    steady_sq = averaged_rad(clock.q, beat_j(clock)) ** 2
    place = abs(place_rad(clock))
    if not clock.hooked or steady_sq <= place * place:
        return None
    near = (1.01**2 if start_rad**2 > steady_sq else 0.99**2) * steady_sq
    if (start_rad**2 - steady_sq) * (start_rad**2 - near) <= 0:
        return 0.0
    return math.log((start_rad**2 - steady_sq) / (near - steady_sq)) * clock.q / OMEGA0


def decay_swings(q: float, start_deg: float) -> float:
    """The weight unhooked: the swings (periods) the pendulum takes from
    ``start_deg`` to ``1/e`` of it, counted from its turning points and
    interpolated on their logarithm (Wikipedia: times π, it is ``Q``)."""
    clock = Clock(q=q, hooked=False)
    s, target = start(start_deg), math.log(start_deg) - 1
    last, turns = math.log(start_deg), 0
    while turns < 4 * q:
        s, events = advance(clock, s)
        for _, _, angle in events:
            turns += 1
            now = math.log(angle)
            if now <= target:
                return (turns - 1 + (last - target) / (last - now)) / 2
            last = now
    raise ValueError("the swing did not die to 1/e")


@dataclass(frozen=True)
class EscapementFigures:
    #: The weight's power, the work a beat brings the pendulum, the fall a beat.
    power_w: float
    beat_j: float
    fall_m: float
    #: Hoyng's averaged swing, °.
    averaged_deg: float
    #: Whether the clock stops.
    stops: bool
    #: The stepped steady swing (°), beat (s) and rates a day (s); None where it stops.
    amplitude_deg: float | None
    beat_s: float | None
    gain_s_day: float | None
    circular_s_day: float | None
    escapement_s_day: float | None
    #: Hoyng's averaged escapement error, s a day; None where it stops.
    averaged_escapement_s_day: float | None
    #: What a weight 10 % heavier changes the rate by, s a day.
    heavier_s_day: float | None
    #: The pendulum's energy at the steady swing.
    bob_j: float | None
    #: From the hand's start to within a hundredth of the steady swing, s.
    settle_s: float | None
    #: Unhooked: to 1/e in ``2Q/ω₀`` seconds, ``Q/π`` swings.
    decay_s: float
    decay_swings: float


def figures(clock: Clock) -> EscapementFigures:
    """The page's numbers for ``clock``."""
    beat = beat_j(clock)
    now = steady(clock)
    heavier = _steady(clock, beat * HEAVIER) if now is not None else None
    return EscapementFigures(
        power_w=power_w(clock.weight_kg),
        beat_j=beat,
        fall_m=FALL_M / BEATS,
        averaged_deg=math.degrees(averaged_rad(clock.q, beat)),
        stops=now is None,
        amplitude_deg=None if now is None else math.degrees(now.amplitude_rad),
        beat_s=None if now is None else now.beat_s,
        gain_s_day=None if now is None else now.gain_s_day,
        circular_s_day=None if now is None else now.circular_s_day,
        escapement_s_day=None if now is None else now.escapement_s_day,
        averaged_escapement_s_day=averaged_escapement_s_day(clock),
        heavier_s_day=None if now is None or heavier is None else heavier.gain_s_day - now.gain_s_day,
        bob_j=None if now is None else bob_j(now.amplitude_rad),
        settle_s=settle_s(clock, math.radians(START_DEG)),
        decay_s=2 * clock.q / OMEGA0,
        decay_swings=clock.q / math.pi,
    )
