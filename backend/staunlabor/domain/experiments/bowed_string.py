"""The bowed string: a bow drawn over a cello's D string, and the corner that runs round on it.

A bowed string looks like a blurred lens. At every moment it is two straight lines with a corner between them, and the
corner runs along the lens to the finger and back to the bridge (Helmholtz 1862; J. Woodhouse, *Euphonics*, 9.1). While
it is on its long way the string sticks to the hair and moves with the bow; while it is between bow and bridge the
string slips back. So the corner is the clock, and the bow only feeds it.

**The ideal motion** (:func:`corner`, :func:`slip_speed_m_s`, :func:`stick_m`, :func:`swing_m`). With the bow at the
share ``β`` of the string from the bridge and the period ``P``, the string sticks for ``(1 − β)·P`` and slips for
``β·P``; it has to come back, so it slips at ``v_b·(1/β − 1)`` (*Euphonics* 9.3.1, equation 2). While sticking it goes
``v_b·(1 − β)·P`` with the bow (UNSW, "Bows and strings"). The lens is made of two parabolas (the same page), which at
the bow are as far apart as that; so in its middle the string goes ``v_b·P/(8·β)`` to each side.

**The limits of the bow's force** (:func:`least_force_n`, :func:`most_force_n`). Schelleng's (1973), as *Euphonics*
9.3.1 derives them: ``F_max = 2·Z·v_b/(β·Δμ)`` and ``F_min = Z²·v_b/(2·R·β²·Δμ)``, ``Z`` the string's wave impedance,
``R`` the bridge's resistance, ``Δμ`` the greatest friction coefficient less the one at the slip speed.

**The simulation** (:func:`simulate`). *Euphonics* 9.2.1: near the bow the string answers a force ``f`` with
``v = f/(2Z) + v_h``, where ``v_h`` is what the waves bring back from both ends. The finger turns a wave round
whole; the bridge, a resistance ``R``, sends back ``(R − Z)/(R + Z)`` of it. A steady pull must not push the bridge
along for ever, so what a wave has as its mean over a round comes back whole. The bow's friction gives the second
relation between ``f`` and ``v``. Where both a sticking and a slipping answer exist, the string keeps to the one it has
(*Euphonics* 9.2, the hysteresis). The run begins in the ideal motion, as the bowing machine of Galluzzo's experiment
made sure of it first (*Euphonics* 9.3), and asks whether the bow can keep it up: 200 rounds, the last 40 judged.
It is not told Schelleng's limits. At the page's start it meets the upper one, and needs a quarter more than the lower.

**The friction** (:func:`friction`). Smith and Woodhouse's curve for a surface coated with rosin, as Beigi and Conneely
(arXiv:2609.14990) quote it: 1.20 at rest, falling to 0.35. *Euphonics* 9.2.1 prints the same curve with ``μ_ss − μ_d``
in its first term; that would make 1.65 at rest, against its own 1.2 in 9.3.1, so it is taken as ``μ_ss − μ_s``.

**The string**: a cello's open D, 147 Hz, ``Z = 0.55`` kg/s (*Euphonics* 9.2). **Assumed**: a bridge fifty times as
stiff to the wave as the string, ``R = 50·Z``. The least force hangs on it, the greatest does not.

**What it leaves out.** The rounding of the corner on its way (stiffness, inner friction, a soft finger), and with it
the tone colour that pressing brings and the note going flat; the string's twisting; the width of the hair; the body's
resonances and its wolf note; how a note starts from rest; rosin that warms and softens. Measured with a real bow, the
least force did not depend on the bow's speed (Schoonderwaldt, Guettler, Askenfelt, ISMA 2007), as it does here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

#: The open D string of a cello: its tone, Hz, and its wave impedance, kg/s.
TONE_HZ = 147.0
IMPEDANCE_KG_S = 0.55
#: The bridge's resistance over the string's wave impedance: assumed.
BRIDGE_RATIO = 50.0

#: The friction's curve: two terms that die away with the sliding speed, m/s, over a floor.
FAST_MU = 0.40
FAST_M_S = 0.01
SLOW_MU = 0.45
SLOW_M_S = 0.10
FLOOR_MU = 0.35
#: The greatest coefficient, at rest.
STICK_MU = FAST_MU + SLOW_MU + FLOOR_MU

#: The simulation's steps a round, how many rounds it runs and how many of them, the last, are judged and kept.
STEPS = 400
ROUNDS = 200
KEPT = 40
#: Two rounds are alike when the string's speed at the bow differs by less than this share of the ideal jump.
ALIKE = 0.3
#: From this many slips a round on, the motion counts as several slips.
SEVERAL = 1.5

#: The bounds: the bow's speed, m/s, its place as a share of the string, its force, N.
SLOWEST_M_S = 0.02
FASTEST_M_S = 0.20
NEAREST = 0.04
FARTHEST = 0.18
LIGHTEST_N = 0.01
HEAVIEST_N = 10.0

Regime = Literal["one", "several", "rough", "sliding"]


@dataclass(frozen=True)
class Bowing:
    #: v_b: how fast the bow is drawn.
    speed_m_s: float = 0.05
    #: β: how far from the bridge, as a share of the string's length.
    place: float = 0.10
    #: F: how hard the bow is pressed on the string.
    force_n: float = 0.30

    def __post_init__(self) -> None:
        if not (math.isfinite(self.speed_m_s) and SLOWEST_M_S <= self.speed_m_s <= FASTEST_M_S):
            raise ValueError("the bow is drawn at 0.02 to 0.2 m/s")
        if not (math.isfinite(self.place) and NEAREST <= self.place <= FARTHEST):
            raise ValueError("the bow is at 0.04 to 0.18 of the string from the bridge")
        if not (math.isfinite(self.force_n) and LIGHTEST_N <= self.force_n <= HEAVIEST_N):
            raise ValueError("the bow is pressed with 0.01 to 10 N")


def friction(slip_m_s: float) -> float:
    """The friction coefficient of rosin at a sliding speed: 1.2 at rest, 0.35 when fast."""
    return FAST_MU * math.exp(-slip_m_s / FAST_M_S) + SLOW_MU * math.exp(-slip_m_s / SLOW_M_S) + FLOOR_MU


def slip_speed_m_s(b: Bowing) -> float:
    """``v_s = v_b·(1/β − 1)``: how fast the string runs back in the ideal motion."""
    return b.speed_m_s * (1 / b.place - 1)


def friction_drop(b: Bowing) -> float:
    """``Δμ``: the greatest coefficient less the one while the string slips past the bow, at ``v_b/β``."""
    return STICK_MU - friction(b.speed_m_s / b.place)


def most_force_n(b: Bowing) -> float:
    """``F_max = 2·Z·v_b/(β·Δμ)``: pressed harder, the returning corner no longer tears the string loose."""
    return 2 * IMPEDANCE_KG_S * b.speed_m_s / (b.place * friction_drop(b))


def least_force_n(b: Bowing) -> float:
    """``F_min = Z²·v_b/(2·R·β²·Δμ)``: pressed less, the string slips too early, before the corner is back."""
    return IMPEDANCE_KG_S * b.speed_m_s / (2 * BRIDGE_RATIO * b.place**2 * friction_drop(b))


def stick_m(b: Bowing) -> float:
    """``A = v_b·(1 − β)/f``: how far the string goes with the bow before it tears loose."""
    return b.speed_m_s * (1 - b.place) / TONE_HZ


def swing_m(b: Bowing) -> float:
    """``y_m = v_b/(8·β·f)``: how far the lens reaches to each side in the string's middle."""
    return b.speed_m_s / (8 * b.place * TONE_HZ)


def corner(place: float, turns: float) -> tuple[float, float]:
    """Where the ideal corner is, ``turns`` rounds after the string caught on the bow: its distance from the bridge as a
    share of the string, and its height as a share of the lens's half width, the bow drawn towards plus."""
    way = (place + 2 * (turns % 1.0)) % 2.0
    at, side = (way, -1.0) if way <= 1 else (2 - way, 1.0)
    return at, side * 4 * at * (1 - at)


def _slipping(force_n: float, need_n: float) -> float | None:
    """The sliding speed ``s`` at which ``F·μ(s) + 2·Z·s`` is ``need_n``, the faster one of two; ``None`` where there is
    none. The left side is convex in ``s``, so Newton's steps from above go down to that root without passing it."""
    s = need_n / (2 * IMPEDANCE_KG_S)
    for _ in range(60):
        if s <= 0:
            return None
        fast = FAST_MU * math.exp(-s / FAST_M_S)
        slow = SLOW_MU * math.exp(-s / SLOW_M_S)
        slope = 2 * IMPEDANCE_KG_S - force_n * (fast / FAST_M_S + slow / SLOW_M_S)
        if slope <= 0:
            return None
        step = (force_n * (fast + slow + FLOOR_MU) + 2 * IMPEDANCE_KG_S * s - need_n) / slope
        s -= step
        if abs(step) < 1e-13:
            return s if s > 0 else None
    return None


def _bow_force(force_n: float, need_n: float, slip: int) -> tuple[float, int]:
    """The friction on the string and whether it slips (−1, 0, 1), where ``need_n`` would hold it at the bow's speed.
    ``slip`` is what it did a step before: it keeps to that while it can."""
    holds = abs(need_n) <= STICK_MU * force_n
    if slip == 0 and holds:
        return need_n, 0
    way = slip or (1 if need_n > 0 else -1)
    speed = _slipping(force_n, way * need_n)
    if speed is None:
        if holds:
            return need_n, 0
        way = 1 if need_n > 0 else -1
        speed = _slipping(force_n, abs(need_n)) or 0.0
    return way * force_n * friction(speed), way


@dataclass(frozen=True)
class Motion:
    """The last ``KEPT`` rounds of a run, step by step; the waves one round longer, since a shape is made of them."""

    #: The string's speed at the bow, m/s, whether it slips there, and the friction on it, N.
    speed: tuple[float, ...]
    slips: tuple[bool, ...]
    pull: tuple[float, ...]
    #: The velocity waves that leave the bow towards the bridge, what the bridge makes of each, and those that leave
    #: towards the finger, m/s.
    to_bridge: tuple[float, ...]
    returned: tuple[float, ...]
    to_finger: tuple[float, ...]
    #: Steps from the bow to the bridge and back; the rest of the round goes to the finger.
    bridge_steps: int


#: ``2Z/(R + Z)``: the share of a wave's changes that the bridge keeps.
_KEPT_BY_BRIDGE = 2 / (BRIDGE_RATIO + 1)


@lru_cache(maxsize=64)
def simulate(b: Bowing) -> Motion:
    """The bow drawn for ``ROUNDS`` rounds over a string that begins in the ideal motion."""
    # An even number of steps to the bridge and back, so that the bridge stands on a step.
    n = 2 * round(b.place * STEPS / 2)
    m = STEPS - n
    half = 2 * IMPEDANCE_KG_S
    rest = b.force_n * friction(b.speed_m_s / b.place) / half
    lead = 2 * STEPS

    def ramp(t: int) -> float:
        return -(b.speed_m_s / n) * (t % STEPS - (STEPS - 1) / 2)

    # The two rounds before the start: the ideal motion's waves, and those of the steady friction.
    out_b = [rest / 2 - ramp(t + n) for t in range(-lead, 0)]
    out_f = [rest / 2 + ramp(t) for t in range(-lead, 0)]
    total = math.fsum(out_b[:STEPS])
    back = [-w for w in out_b]

    def reach_bridge(q: int) -> None:
        """What the bridge sends back of the wave of step ``q``: all of its mean over a round, less of the rest."""
        nonlocal total
        total += out_b[q] - out_b[q - STEPS]
        back[q] = _KEPT_BY_BRIDGE * (out_b[q] - total / STEPS) - out_b[q]

    for q in range(STEPS, lead):
        reach_bridge(q)
    speed: list[float] = []
    slips: list[bool] = []
    pull: list[float] = []
    slip = 0
    for q in range(lead, lead + ROUNDS * STEPS):
        from_bridge = back[q - n]
        from_finger = -out_f[q - m]
        brought = from_bridge + from_finger
        f, slip = _bow_force(b.force_n, half * (b.speed_m_s - brought), slip)
        push = f / half
        out_b.append(from_finger + push)
        out_f.append(from_bridge + push)
        back.append(0.0)
        reach_bridge(q)
        speed.append(brought + push)
        slips.append(slip != 0)
        pull.append(f)
    keep = KEPT * STEPS
    return Motion(
        speed=tuple(speed[-keep:]),
        slips=tuple(slips[-keep:]),
        pull=tuple(pull[-keep:]),
        to_bridge=tuple(out_b[-keep - STEPS :]),
        returned=tuple(back[-keep - STEPS :]),
        to_finger=tuple(out_f[-keep - STEPS :]),
        bridge_steps=n,
    )


def shape_m(motion: Motion, step: int) -> list[float]:
    """The string's shape at a kept ``step``: ``STEPS/2 + 1`` heights, m, evenly from the bridge to the finger, from the
    straight line between its ends."""
    if isinstance(step, bool) or not isinstance(step, int) or not 0 <= step < KEPT * STEPS:
        raise ValueError("the shape is asked for at a kept step")
    n, m, now = motion.bridge_steps, STEPS - motion.bridge_steps, step + STEPS
    dt = 1 / (STEPS * TONE_HZ)
    # A wave's slope is its speed over the waves' own; a step of way is a step of time times that, so it cancels.
    rises = [dt * (motion.to_bridge[now - d] - motion.returned[now - n + d + 1]) for d in range(n // 2 - 1, -1, -1)]
    rises += [-dt * (motion.to_finger[now - d] + motion.to_finger[now - m + d + 1]) for d in range(m // 2)]
    heights = [0.0]
    for rise in rises:
        heights.append(heights[-1] + rise)
    end = heights[-1]
    return [y - end * i / len(rises) for i, y in enumerate(heights)]


def bridge_force_n(motion: Motion) -> list[float]:
    """The string's sideways force on the bridge at every kept step: what drives the body, and so the sound."""
    late = motion.bridge_steps // 2
    there = range(STEPS - late, len(motion.to_bridge) - late)
    return [IMPEDANCE_KG_S * (motion.to_bridge[q] - motion.returned[q]) for q in there]


def _regime(slips_a_round: float, wobble: float, share: float) -> Regime:
    if share > 0.5:
        return "sliding"
    if wobble < ALIKE and slips_a_round == 1:
        return "one"
    return "several" if wobble < ALIKE and slips_a_round >= SEVERAL else "rough"


@dataclass(frozen=True)
class BowedFigures:
    #: What the run did, how often the string slipped a round, for what share of the time, and how unlike two rounds
    #: following each other were at most, as a share of the ideal jump of speed.
    regime: Regime
    slips_a_round: float
    slip_share: float
    wobble: float
    #: From the lowest to the highest force on the bridge, N, and what the bow gives the string, W, both of the run.
    bridge_n: float
    power_w: float
    #: Schelleng's limits, N.
    least_n: float
    most_n: float
    #: The ideal motion's slip speed, way with the bow and half width of the lens.
    slip_speed_m_s: float
    stick_m: float
    swing_m: float


def figures(b: Bowing) -> BowedFigures:
    """The page's numbers for a bowing."""
    run = simulate(b)
    starts = sum(now and not before for before, now in zip(run.slips, run.slips[1:], strict=False))
    # The first kept step follows on the last one's place in the round, so a slip across the seam is counted there.
    starts += run.slips[0] and not run.slips[-1]
    jump = b.speed_m_s / b.place
    wobble = max(abs(v - w) for v, w in zip(run.speed, run.speed[STEPS:], strict=False)) / jump
    share = sum(run.slips) / len(run.slips)
    force = bridge_force_n(run)
    return BowedFigures(
        regime=_regime(starts / KEPT, wobble, share),
        slips_a_round=starts / KEPT,
        slip_share=share,
        wobble=wobble,
        bridge_n=max(force) - min(force),
        power_w=math.fsum(f * v for f, v in zip(run.pull, run.speed, strict=True)) / len(run.speed),
        least_n=least_force_n(b),
        most_n=most_force_n(b),
        slip_speed_m_s=slip_speed_m_s(b),
        stick_m=stick_m(b),
        swing_m=swing_m(b),
    )
