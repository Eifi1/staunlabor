"""The rope walker's pole: a body on a rope tips like a stick on its end, and a long pole
makes it tip so slowly that a correction that comes late still comes in time.

The exhibit (the page ``ropewalk``) is a rope walker seen from the front, with and without his
pole. Let go, both tip over; the one with the pole takes half as long again. Then either a
reckoned walker who feels every tilt late, or the visitor's own hand, holds them up.

**The body** is P. Morasso's (*Centre of pressure versus centre of mass stabilization
strategies: the tightrope balancing case*, R. Soc. Open Sci. 7, 2020, 200111, table 1): 78 kg,
its centre of mass 0.997 m above the rope, 14.690 kg m² about that centre; his pole is 12 m long,
weighs 13 kg, is straight and held at the height of the body's centre.

**The tipping** (:func:`slowness_s`). Body and pole turn about the rope as one stiff piece,
``I·θ'' = G·sin θ``, ``I`` the moment of inertia about the rope and ``G = g·Σm·h`` the weight's
moment a radian. A small tilt grows e-fold in ``T = √(I/G)``, Morasso's "falling time constant":
0.348 s for the body alone, 0.542 s with the pole. (His equation (2.4) leaves the pole's weight out
of the sideways moment, his (2.12) has it in; this engine has it in, as the pole is held still
against the body.)

**The pole that droops** (:func:`_pole_inertia`). Taken as a parabola whose ends hang ``s`` below
the hands, its mass even along the horizontal: its centre ``s/3`` below the hands, and
``m·(L²/12 + h² − 2hs/3 + s²/5)`` about the rope (derived). The droop is at most a sixth of the
length: there a real pole would be 7 % longer than its span, which is left out.

**The delay** (:func:`critical_delay_s`, :func:`tolerance`). The reckoned walker answers what he
felt ``τ`` ago, ``θ'' = sin θ/T² − p·θ(t−τ) − d·θ'(t−τ)``, the delayed proportional-derivative
feedback of B. A. Kovacs, J. Milton and T. Insperger (*Virtual stick balancing*, R. Soc. Open Sci. 6,
2019, 191006). It can hold him only while ``τ < √2·T``, and that for very small tilts:
from the start's 1° he passes 30° from some nine tenths of it on. Below that, ``p`` may lie between ``p₀ = 1/T²``
and the top of ``p(ω) = (1/T² + ω²)·cos ωτ``; the page's walker sits in the middle of their region,
and :func:`tolerance` is their stability radius ``δp``: by what share he may misjudge the tilt. In their
trials 27 novices stood, on average, at a radius of 14.1 %. (The lengths they give for "τ = 0.3 s",
0.707, 1.665 and 6.432 m, belong to 0.31 s by their own ``L = (3/4)·g·τ²``.)

**The time loop** (:func:`later`). Steps of :data:`STEP_S`, classical Runge–Kutta; the correction in
flight is known from the past, its middle taken as the mean of its ends. Before the start he stood
upright. Past :data:`FALL_RAD` he counts as fallen.

**Assumed**: a start 1° off at rest, 30° as fallen, the push of 10 N m s, the visitor's
80 N m (the same with and without a pole), a reaction time of 0.27 s, the 270 ms those 27 novices
showed on average in the blank-out test.

**What it leaves out.** How the correction is made: a real walker shifts or turns the pole, bends
at the hips and moves the rope under his feet; here a moment appears, as large as asked for. The rope's
own swing and sag. A pole that bends and swings. That a practised walker foresees, and answers in short bursts
rather than all the time. Wind.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
#: Morasso's body: its mass, the height of its centre of mass, its inertia about that centre.
BODY_KG = 78.0
CENTRE_M = 0.997
BODY_KG_M2 = 14.690
#: His pole, and the reaction time in the novices' blank-out test.
POLE_KG = 13.0
POLE_M = 12.0
REACTION_S = 0.27
#: The stability radius ``δp`` at which 27 novices stood on average.
NOVICE_SHARE = 0.141
#: The start's tilt and the tilt that counts as fallen (assumed).
START_RAD = math.radians(1.0)
FALL_RAD = math.radians(30.0)
#: A push, and the moment of the visitor's hand (assumed).
PUSH_N_M_S = 10.0
HAND_N_M = 80.0
#: The droop is at most this share of the pole's length.
MOST_DROOP = 1 / 6
#: The bounds: the pole's mass and length, the reaction time.
MOST_KG = 25.0
LENGTH_M = (1.0, 15.0)
DELAY_S = (0.05, 1.5)
#: The time loop's step.
STEP_S = 0.005
#: Halvings of an interval, and the parts of the falling time's sum.
HALVINGS = 60
PARTS = 400


@dataclass(frozen=True)
class Setup:
    #: The pole's mass; naught is no pole at all.
    pole_kg: float = POLE_KG
    pole_m: float = POLE_M
    #: How far its ends hang below the hands.
    droop_m: float = 0.0
    #: How late the reckoned walker answers.
    delay_s: float = REACTION_S

    def __post_init__(self) -> None:
        if not 0 <= self.pole_kg <= MOST_KG:
            raise ValueError(f"the pole weighs 0 to {MOST_KG:g} kg")
        if not LENGTH_M[0] <= self.pole_m <= LENGTH_M[1]:
            raise ValueError(f"the pole is {LENGTH_M[0]:g} to {LENGTH_M[1]:g} m long")
        if not 0 <= self.droop_m <= self.pole_m * MOST_DROOP * (1 + 1e-12):
            raise ValueError("the pole's ends droop by at most a sixth of its length")
        if not DELAY_S[0] <= self.delay_s <= DELAY_S[1]:
            raise ValueError(f"the reaction time is {DELAY_S[0]:g} to {DELAY_S[1]:g} s")


def _pole_inertia(s: Setup) -> float:
    """``m·(L²/12 + h² − 2hs/3 + s²/5)``: the pole about the rope, kg m²."""
    h, sag = CENTRE_M, s.droop_m
    return s.pole_kg * (s.pole_m**2 / 12 + h * h - 2 * h * sag / 3 + sag * sag / 5)


def inertia_kg_m2(s: Setup) -> float:
    """``I``: body and pole about the rope."""
    return BODY_KG_M2 + BODY_KG * CENTRE_M**2 + _pole_inertia(s)


def _weight_n_m(s: Setup) -> float:
    """``G = g·Σm·h``: the weight's tipping moment a radian of tilt."""
    return G_M_S2 * (BODY_KG * CENTRE_M + s.pole_kg * (CENTRE_M - s.droop_m / 3))


def slowness_s(s: Setup) -> float:
    """``T = √(I/G)``: in this time a small tilt grows e-fold."""
    return math.sqrt(inertia_kg_m2(s) / _weight_n_m(s))


def fall_s(slowness: float) -> float:
    """From rest at 1° to 30°, untouched. With ``sin(θ/2) = k·cosh u``, ``k = sin(θ₀/2)``, the
    time is ``T·∫ du/√(1 − k²·cosh²u)``, smooth from end to end: Simpson's rule."""
    k = math.sin(START_RAD / 2)
    end = math.acosh(math.sin(FALL_RAD / 2) / k)
    width = end / PARTS
    total = 0.0
    for i in range(PARTS + 1):
        weight = 1 if i in (0, PARTS) else 4 if i % 2 else 2
        total += weight / math.sqrt(1 - (k * math.cosh(i * width)) ** 2)
    return slowness * total * width / 3


def critical_delay_s(slowness: float) -> float:
    """``√2·T``: answered later than this, no such feedback holds him."""
    return math.sqrt(2) * slowness


def hand_limit_s(slowness: float) -> float:
    """``T·ln 2``: a hand that always pushes in full, now this way, now that, must turn round sooner than
    this. ``y = θ + T·θ'`` grows as ``y' = (y ± M/G)/T``; ``τ`` after passing upright it has reached
    ``(e^(τ/T) − 1)·M/G``, and beyond ``M/G`` the full moment no longer brings it back (derived, small tilts)."""
    return math.log(2) * slowness


def _edge(x2: float, turn: float) -> float:
    """``p(ω)·τ²`` at ``ω·τ = turn``, with ``x2 = (τ/T)²``: the edge of the region that holds."""
    return (x2 + turn * turn) * math.cos(turn)


def gains(slowness: float, delay: float) -> tuple[float, float, float] | None:
    """The middle of the region of ``p`` (1/s²) and ``d`` (1/s) that holds him, and its stability
    radius ``δp``; None where no such feedback does."""
    x2 = (delay / slowness) ** 2
    if x2 >= 2:
        return None
    # The top of the edge: its slope, over the turn, changes sign once below a right angle.
    low, high = 0.0, math.pi / 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if 2 * mid * math.cos(mid) > (x2 + mid * mid) * math.sin(mid):
            low = mid
        else:
            high = mid
    most = _edge(x2, low)
    # Where the edge is back at p = 1/T²: the region's far corner.
    high = math.pi / 2
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _edge(x2, mid) > x2:
            low = mid
        else:
            high = mid
    far = (x2 + low * low) * math.sin(low) / low
    p, d = (x2 + most) / 2, (x2 + far) / 2
    return p / delay**2, d / delay, (most - x2) / (most + x2)


@dataclass(frozen=True)
class Walk:
    """The walker at one moment: the time, whether he has fallen, and tilt (rad) and speed (rad/s)
    at every step since ``τ`` ago, the present last."""

    t_s: float
    fallen: bool
    past: tuple[tuple[float, float], ...]


def begin(s: Setup) -> Walk:
    """At rest, 1° off; before that upright."""
    steps = max(1, round(s.delay_s / STEP_S))
    return Walk(0.0, False, ((0.0, 0.0),) * steps + ((START_RAD, 0.0),))


def pushed(s: Setup, walk: Walk) -> Walk:
    """The same push for everyone; the larger the moment of inertia, the less it turns him."""
    tilt, speed = walk.past[-1]
    return Walk(walk.t_s, walk.fallen, (*walk.past[:-1], (tilt, speed + PUSH_N_M_S / inertia_kg_m2(s))))


def _moved(a: float, state: tuple[float, float], pulls: tuple[float, float]) -> tuple[float, float]:
    """One Runge–Kutta step of ``θ'' = a·sin θ + pull``, the pull running from one value to the other."""
    h = STEP_S
    tilt, speed = state
    middle = (pulls[0] + pulls[1]) / 2
    k1 = a * math.sin(tilt) + pulls[0]
    v2 = speed + h / 2 * k1
    k2 = a * math.sin(tilt + h / 2 * speed) + middle
    v3 = speed + h / 2 * k2
    k3 = a * math.sin(tilt + h / 2 * v2) + middle
    v4 = speed + h * k3
    k4 = a * math.sin(tilt + h * v3) + pulls[1]
    return tilt + h / 6 * (speed + 2 * v2 + 2 * v3 + v4), speed + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def later(s: Setup, walk: Walk, steps: int, holder: str = "none", hand: float = 0.0) -> Walk:
    """``steps`` steps on, held by nobody (``none``), by the reckoned walker who answers late
    (``reflex``), or by the visitor (``own``), whose ``hand`` is −1, 0 or 1 of the full moment. A walker
    whom no feedback can hold keeps the gains of the region's last point, ``p₀ = 1/T²``, ``d₀ = τ/T²``."""
    if holder not in ("none", "reflex", "own"):
        raise ValueError("held by none, reflex or own")
    if not -1 <= hand <= 1:
        raise ValueError("the hand's moment is -1 to 1 of the full one")
    a = 1 / slowness_s(s) ** 2
    p, d, _ = gains(slowness_s(s), s.delay_s) or (a, a * s.delay_s, 0.0)
    own = hand * HAND_N_M / inertia_kg_m2(s) if holder == "own" else 0.0
    past, t, fallen = list(walk.past), walk.t_s, walk.fallen
    keep = len(past)
    for _ in range(steps):
        if fallen:
            break
        pulls = (own, own)
        if holder == "reflex":
            (tilt0, speed0), (tilt1, speed1) = past[-keep], past[1 - keep]
            pulls = (-p * tilt0 - d * speed0, -p * tilt1 - d * speed1)
        past.append(_moved(a, past[-1], pulls))
        t += STEP_S
        fallen = abs(past[-1][0]) >= FALL_RAD
    return Walk(t, fallen, tuple(past[-keep:]))


@dataclass(frozen=True)
class WalkFigures:
    #: Body and pole about the rope, kg m², and how many times the body alone.
    inertia_kg_m2: float
    inertia_times: float
    #: T: the time in which a small tilt grows e-fold, and how many times the body's alone.
    slowness_s: float
    slowness_times: float
    #: From 1° to 30°, untouched.
    fall_s: float
    #: The latest answer that can still hold him.
    critical_s: float
    #: By what share the walker may misjudge the tilt; None where he cannot be held.
    tolerance: float | None
    #: ``none``: no feedback this late holds him; ``narrow``: he may misjudge the tilt by less than the
    #: novices' 14.1 %; ``wide``: by more.
    room: str
    #: How late a hand that always pushes in full may turn round.
    hand_limit_s: float
    #: The centre of mass of body and pole above the rope.
    centre_m: float
    #: How far below the hands the pole's centre would have to hang for him to stay up by
    #: himself; None without a pole.
    hang_m: float | None


def figures(s: Setup) -> WalkFigures:
    """The page's numbers for one setup."""
    alone = Setup(0.0, s.pole_m, 0.0, s.delay_s)
    inertia, slowness = inertia_kg_m2(s), slowness_s(s)
    held = gains(slowness, s.delay_s)
    return WalkFigures(
        inertia_kg_m2=inertia,
        inertia_times=inertia / inertia_kg_m2(alone),
        slowness_s=slowness,
        slowness_times=slowness / slowness_s(alone),
        fall_s=fall_s(slowness),
        critical_s=critical_delay_s(slowness),
        tolerance=held[2] if held else None,
        room="none" if held is None else "narrow" if held[2] < NOVICE_SHARE else "wide",
        hand_limit_s=hand_limit_s(slowness),
        centre_m=_weight_n_m(s) / (G_M_S2 * (BODY_KG + s.pole_kg)),
        hang_m=CENTRE_M * (1 + BODY_KG / s.pole_kg) if s.pole_kg > 0 else None,
    )
