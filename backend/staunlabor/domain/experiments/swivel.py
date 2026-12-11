"""The chair and the wheel: a spinning bicycle wheel tilted on a swivel chair
turns the chair (the page ``swivel``).

The exhibit is a chair that turns freely on its column. A visitor sits on it
and holds a bicycle wheel by handles at both ends of its axle; the wheel is
spun with its axle upright. Tilting the axle sideways turns the chair; turning
the wheel upside down turns it twice as fast as tilting it level; bringing it
back stops the chair again, or almost.

**What is kept.** The chair's bearing can push the column every way but round
it: about the vertical, only its friction acts from outside. So the angular
momentum about the vertical, ``L_z``, changes only by that friction. Its two
parts are the wheel's spin, ``I_w·ω`` along the axle, of which ``cos θ``
points up when the axle is tilted by ``θ``; and the chair's turn ``Ω`` with
everything it carries, ``I_c·Ω``:

    L_z = I_c(θ)·Ω + I_w·ω·cos θ.

Started at rest, upright, ``L_z = I_w·ω``; tilted to ``θ`` without loss the
chair turns at ``Ω = I_w·ω·(1 − cos θ)/I_c(θ)``, and turned over,
``Ω = 2·I_w·ω/I_c``: the chair takes up what the wheel gives away about the
vertical, twice its spin when the spin points down.

**The wheel.** Its rim (with the tyre) a thin hoop of mass ``m`` and radius
``r``: ``I_w = m·r²`` about the axle, ``m·r²/2`` about a diameter. The spokes
and the hub are left out (they lie near the axis and weigh little next to a
weighted rim). Its bearing is taken as free, so the spin's part along the axle,
``ω``, never changes: the hands turn the axle, they cannot turn the wheel
about it. (The hands do feel the chair's turn there: the wheel turns at
``ω − Ω·cos θ`` against them, which the page does not draw.)

**The chair, ``I_c``.** About the column, what turns with the chair: the chair
and the seated person without the arms, one assumed number (no published
measurement of a seated person about the vertical was found); the arms, each a
rod from the shoulder, ``s`` to the side of the column, to the hands at the
hub, ``d`` in front, ``m_a·(s² + d²)/3``; the wheel's mass carried round at
``d``, ``m·d²``; and the tilted wheel's own turn about the vertical, which is
not along its axle: its diameter's ``m·r²/2`` times ``sin² θ``. Upright and
upside down that last part is naught, level it is whole: so level the chair
turns a little slower than half the flip's rate.

**The hands.** Turning the axle at ``θ̇`` turns the spin's direction, which
takes the torque ``I_w·ω·θ̇`` (τ = Ω × L with the axle turned about a line
across it). Its vertical part, ``I_w·ω·θ̇·sin θ``, is the push the chair gets
back; the rest goes into the chair's column. The twist the hands feel besides,
while the chair carries the tilted wheel round (``Ω·I_w·ω·sin θ``, across),
is left out of the readout.

**The loop.** The hands turn the axle towards where the reader wants it, at
most half a turn a second; the bearing's friction, a steady torque ``τ_f``,
takes from the chair's part ``I_c·Ω`` until it is naught, never turning it
back; ``L_z`` follows. Stepped a sixtieth of a second at a time, the page's
frame; between two steps nothing but the friction is integrated, and that
exactly.

What it leaves out: the spokes and hub, the wheel's bearing, the person as
anything but one number and two rods, the handles' offset from the hub, the
arms' own motion while tilting, air; the friction's torque is assumed (a good
bearing under a person: the chair keeps turning for a minute after a flip).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The page's loop: one step a frame.
STEP_S = 1 / 60
#: How fast the hands turn the axle at most: half a turn a second, a flip in a second.
TILT_RATE_RAD_S = math.pi
MAX_DURATION_S = 120.0

#: Where the hands may hold the hub, in front of the column: the rim at the
#: chest, and the arms straight.
REACH_M = (0.45, 0.70)

#: The replay the page's trick shows: turned over after a second, brought back
#: ten seconds later, half a minute in all.
REPLAY: tuple[tuple[float, float], ...] = ((1.0, 180.0), (11.0, 0.0))
REPLAY_S = 30.0


@dataclass(frozen=True)
class Wheel:
    """A 28-inch wheel with a weighted rim, spun by hand."""

    #: ``m``: the rim with its tyre; the spokes and the hub are left out.
    rim_kg: float = 2.0
    #: ``r``: from the axle to the middle of the rim and tyre.
    radius_m: float = 0.33
    #: ``n``: its spin, turns a second.
    turns_per_s: float = 3.0

    def __post_init__(self) -> None:
        if not 0.2 <= self.rim_kg <= 10.0:
            raise ValueError("the rim weighs between 0.2 and 10 kg")
        if not 0.1 <= self.radius_m <= 0.5:
            raise ValueError("the wheel's radius is between 10 and 50 cm")
        if not 0.0 <= self.turns_per_s <= 10.0:
            raise ValueError("the wheel spins between 0 and 10 turns a second")


@dataclass(frozen=True)
class Chair:
    """The chair and the person on it, about the column."""

    #: ``I₀``: the chair and the seated person without the arms; assumed.
    seated_kg_m2: float = 2.0
    #: ``m_a``: each arm, a twentieth of 70 kg.
    arm_kg: float = 3.5
    #: ``s``: each shoulder to the side of the column.
    shoulder_m: float = 0.20
    #: ``d``: the hub in front of the column, where the hands hold it.
    reach_m: float = 0.50
    #: ``τ_f``: the bearing's friction, a steady torque against the turn; assumed.
    friction_n_m: float = 0.1

    def __post_init__(self) -> None:
        if not 0.5 <= self.seated_kg_m2 <= 10.0:
            raise ValueError("the chair and the seated person have between 0.5 and 10 kg·m²")
        if not 0.0 <= self.arm_kg <= 10.0:
            raise ValueError("an arm weighs between 0 and 10 kg")
        if not 0.0 <= self.shoulder_m <= 0.4:
            raise ValueError("a shoulder is between 0 and 40 cm to the side")
        if not REACH_M[0] <= self.reach_m <= REACH_M[1]:
            raise ValueError(f"the hands hold the hub between {REACH_M[0]:g} and {REACH_M[1]:g} m in front")
        if not 0.0 <= self.friction_n_m <= 2.0:
            raise ValueError("the bearing's friction is between 0 and 2 N·m")


def spin_inertia_kg_m2(w: Wheel) -> float:
    """``I_w = m·r²``: the rim, a thin hoop, about its axle."""
    return w.rim_kg * w.radius_m**2


def across_inertia_kg_m2(w: Wheel) -> float:
    """``m·r²/2``: the hoop about a diameter."""
    return w.rim_kg * w.radius_m**2 / 2


def spin_rad_s(w: Wheel) -> float:
    """``ω = 2π·n``."""
    return 2 * math.pi * w.turns_per_s


def spin_momentum(w: Wheel) -> float:
    """``I_w·ω``: the wheel's angular momentum along its axle, kg·m²/s."""
    return spin_inertia_kg_m2(w) * spin_rad_s(w)


def arms_kg_m2(c: Chair) -> float:
    """Both arms, each a rod from the shoulder ``(±s, 0)`` to the hub ``(0, d)``:
    ``m_a·(s² + d²)/3`` each, the rod's ``(|P|² + P·Q + |Q|²)/3`` with ``P·Q = 0``."""
    return 2 * c.arm_kg * (c.shoulder_m**2 + c.reach_m**2) / 3


def chair_inertia_kg_m2(c: Chair, w: Wheel, tilt_rad: float) -> float:
    """``I_c(θ)``: what turns with the chair, about the column."""
    return c.seated_kg_m2 + arms_kg_m2(c) + w.rim_kg * c.reach_m**2 + across_inertia_kg_m2(w) * math.sin(tilt_rad) ** 2


def chair_share(w: Wheel, momentum: float, tilt_rad: float) -> float:
    """``I_c·Ω = L_z − I_w·ω·cos θ``: the chair's part of the angular momentum."""
    return momentum - spin_momentum(w) * math.cos(tilt_rad)


def chair_rate_rad_s(c: Chair, w: Wheel, momentum: float, tilt_rad: float) -> float:
    """``Ω``: the chair's turn at ``L_z`` with the axle at ``θ``; positive the
    way the wheel spins seen from above while upright."""
    return chair_share(w, momentum, tilt_rad) / chair_inertia_kg_m2(c, w, tilt_rad)


def from_rest_rad_s(c: Chair, w: Wheel, tilt_rad: float) -> float:
    """``Ω = I_w·ω·(1 − cos θ)/I_c(θ)``: started at rest upright, tilted to
    ``θ`` without loss: the chair's turn against the tilt."""
    return chair_rate_rad_s(c, w, spin_momentum(w), tilt_rad)


def hands_torque_n_m(w: Wheel, tilt_rate_rad_s: float) -> float:
    """``I_w·ω·|θ̇|``: what turning the axle at ``θ̇`` takes from the hands."""
    return spin_momentum(w) * abs(tilt_rate_rad_s)


def push_n_m(w: Wheel, tilt_before_rad: float, tilt_after_rad: float, dt: float) -> float:
    """The push the chair gets about the column over a step that turns the
    axle from one tilt to the other: what the wheel's upright part gave up,
    over the step's time — ``I_w·ω·θ̇·sin θ`` as the step shrinks."""
    if dt <= 0:
        raise ValueError("a step takes time")
    return spin_momentum(w) * (math.cos(tilt_before_rad) - math.cos(tilt_after_rad)) / dt


def friction_step(share: float, friction_n_m: float, dt: float) -> float:
    """The bearing over ``dt``: the chair's part ``I_c·Ω`` falls by ``τ_f·dt``
    towards naught and stops there — friction does not turn a chair back."""
    if share > 0:
        return max(0.0, share - friction_n_m * dt)
    return min(0.0, share + friction_n_m * dt)


def tilt_step(tilt_rad: float, target_rad: float, dt: float) -> float:
    """The hands over ``dt``: the axle turned towards ``target_rad`` at most
    at :data:`TILT_RATE_RAD_S`."""
    if not (0.0 <= target_rad <= math.pi and 0.0 <= tilt_rad <= math.pi):
        raise ValueError("the axle is tilted between upright and upside down")
    reach = TILT_RATE_RAD_S * dt
    # Within a nanoradian of a step lands on the wish: sixty steps of π/60 add
    # up to a hair short of π, and a sixty-first step of 10⁻¹³ rad would read
    # as a jerk of the hands.
    if abs(target_rad - tilt_rad) <= reach + 1e-9:
        return target_rad
    return tilt_rad + math.copysign(reach, target_rad - tilt_rad)


@dataclass(frozen=True)
class State:
    #: ``θ``: the axle's tilt from upright.
    tilt_rad: float
    #: ``L_z``: the angular momentum about the vertical, kg·m²/s.
    momentum: float
    #: How far the chair has turned, for the drawing.
    turned_rad: float
    #: ``Ω``: the chair's turn after the step.
    rate_rad_s: float


def rest(w: Wheel) -> State:
    """The start: the wheel spinning upright, the chair at rest."""
    return State(tilt_rad=0.0, momentum=spin_momentum(w), turned_rad=0.0, rate_rad_s=0.0)


def step(c: Chair, w: Wheel, s: State, target_rad: float, dt: float) -> State:
    """One frame: the hands turn the axle, the bearing takes its share of the
    chair's part, and the chair turns at ``Ω = (L_z − I_w·ω·cos θ)/I_c(θ)``.

    ``L_z`` changes by what the bearing took and nothing else, so without
    friction it stays the very number it started as; added back from the
    chair's part it would drift by a last bit a step, and a chair brought back
    upright would turn at 10⁻¹⁶ instead of not at all."""
    if not 0 < dt <= 1:
        raise ValueError("a step lasts between 0 and 1 s")
    tilt = tilt_step(s.tilt_rad, target_rad, dt)
    share = s.momentum - spin_momentum(w) * math.cos(tilt)
    kept = friction_step(share, c.friction_n_m, dt)
    rate = kept / chair_inertia_kg_m2(c, w, tilt)
    return State(
        tilt_rad=tilt,
        momentum=s.momentum - (share - kept),
        turned_rad=s.turned_rad + rate * dt,
        rate_rad_s=rate,
    )


@dataclass(frozen=True)
class SwivelRun:
    t: tuple[float, ...]
    tilt_deg: tuple[float, ...]
    #: The chair's turn, turns a second.
    turns_per_s: tuple[float, ...]
    momentum: tuple[float, ...]
    #: What the hands give, turning the axle, over the step before.
    torque_n_m: tuple[float, ...]
    #: The push the chair got about the column over the step before.
    push_n_m: tuple[float, ...]


def run(c: Chair, w: Wheel, moves: tuple[tuple[float, float], ...], duration_s: float) -> SwivelRun:
    """From rest upright, the page's loop under a sequence of the reader's
    wishes: from ``at_s`` on, the hands turn the axle towards ``tilt_deg``.
    Every step is a sample."""
    if not 0 < duration_s <= MAX_DURATION_S:
        raise ValueError(f"a run lasts between 0 and {MAX_DURATION_S:g} s")
    wishes = sorted(moves)
    s = rest(w)
    target = 0.0
    out: dict[str, list[float]] = {k: [] for k in ("t", "a", "f", "l", "q", "p")}

    def sample(t: float, torque: float, push: float) -> None:
        out["t"].append(t)
        out["a"].append(math.degrees(s.tilt_rad))
        out["f"].append(s.rate_rad_s / (2 * math.pi))
        out["l"].append(s.momentum)
        out["q"].append(torque)
        out["p"].append(push)

    sample(0.0, 0.0, 0.0)
    for n in range(1, round(duration_s / STEP_S) + 1):
        # The wish that holds over the step to ``t``: the last one made before it.
        for at_s, tilt_deg in wishes:
            if at_s < n * STEP_S:
                target = math.radians(tilt_deg)
        before = s.tilt_rad
        s = step(c, w, s, target, STEP_S)
        sample(
            n * STEP_S,
            hands_torque_n_m(w, (s.tilt_rad - before) / STEP_S),
            push_n_m(w, before, s.tilt_rad, STEP_S),
        )
    return SwivelRun(
        t=tuple(out["t"]),
        tilt_deg=tuple(out["a"]),
        turns_per_s=tuple(out["f"]),
        momentum=tuple(out["l"]),
        torque_n_m=tuple(out["q"]),
        push_n_m=tuple(out["p"]),
    )


@dataclass(frozen=True)
class SwivelFigures:
    """The exhibit's numbers, for the build on screen."""

    #: ``I_w = m·r²``.
    wheel_inertia_kg_m2: float
    #: ``I_w·ω``.
    wheel_momentum: float
    #: ``I_c`` upright (and upside down).
    chair_inertia_kg_m2: float
    #: ``I_c`` with the axle level.
    level_inertia_kg_m2: float
    #: The chair's turn from rest: turned over, and tilted level.
    flip_turns_per_s: float
    level_turns_per_s: float
    #: Turned over against level: a little more than two.
    flip_ratio: float
    #: The hands' torque turning the axle at the most, half a turn a second.
    flip_torque_n_m: float
    #: The chair's energy turned over, ``I_c·Ω²/2``: the arms' work.
    flip_energy_j: float
    #: Turned over and held, the bearing stops the chair after ``2·I_w·ω/τ_f``;
    #: never without friction.
    stops_after_s: float | None
    #: The replay: brought back after ten seconds, the chair turns this way
    #: (negative: back), turns a second.
    back_turns_per_s: float


def figures(c: Chair, w: Wheel) -> SwivelFigures:
    l_w = spin_momentum(w)
    upright = chair_inertia_kg_m2(c, w, 0.0)
    flip = from_rest_rad_s(c, w, math.pi)
    level = from_rest_rad_s(c, w, math.pi / 2)
    replay = run(c, w, REPLAY, REPLAY_S)
    back_at = next(n for n, t in enumerate(replay.t) if t > REPLAY[1][0] and replay.tilt_deg[n] == 0.0)
    return SwivelFigures(
        wheel_inertia_kg_m2=spin_inertia_kg_m2(w),
        wheel_momentum=l_w,
        chair_inertia_kg_m2=upright,
        level_inertia_kg_m2=chair_inertia_kg_m2(c, w, math.pi / 2),
        flip_turns_per_s=flip / (2 * math.pi),
        level_turns_per_s=level / (2 * math.pi),
        flip_ratio=flip / level if level > 0 else 0.0,
        flip_torque_n_m=hands_torque_n_m(w, TILT_RATE_RAD_S),
        flip_energy_j=upright * flip * flip / 2,
        stops_after_s=2 * l_w / c.friction_n_m if c.friction_n_m > 0 and l_w > 0 else None,
        back_turns_per_s=replay.turns_per_s[back_at],
    )
