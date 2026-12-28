"""The pole vault (the page ``polevault``): a run turned into height by way of a bent pole, and what the jumper's own arms add.

**All energies are heights**: divided by the body's weight, an energy is the height it would lift him, m. N. P. Linthorne and A. H. G. Weetman,
"Effects of run-up velocity on performance, kinematics, and energy exchanges in the pole vault" (*Journal of Sports Science and Medicine* 11,
245, 2012), read whole, count so, and their athlete (1.80 m, 70 kg, best 4.90 m, 17 vaults) is the page's.

**The run** is worth ``v²/2g`` on top of the centre of mass's own 1.01 m.

**The take-off** (:func:`takeoff_speed`). The study's fitted speed after the jump, ``−0.070·v² + 1.57·v − 1.2``, and 2.5 m/s of it upwards. The
study ends at 8.5 m/s; above its athlete's own 8.4 m/s the page keeps that speed's share, 84 %, which is **chosen**.

**The pole** (:func:`bent`) is a weightless elastica with hinged ends, as in Linthorne's model of 2000 (ISBS 18, after Hubbard 1980): it gives way at
Euler's load ``P_E`` and pushes along its chord with ``P = P_E·(2K/π)²`` when the chord is ``2E/K − 1`` of its length, ``K`` and ``E`` the
complete elliptic integrals of the modulus ``k = sin(α/2)`` (Holmes, arXiv:1809.04620, equation 15). Straightening it gives back 8 % less, inside
the "about 7–10 %" that Arampatzis, Schade and Brüggemann measured (ISBS 2002).

**The jumper** (:func:`trace`) is his centre of mass, pushed by the pole and pulled by his weight. The upper hand holds the pole's end, 2.11 m high
and 0.91 m over the centre of mass at take-off; then he swings the body up past the hand, by ``swing_m`` within ``swing_s``, along a smooth
curve. Lifting himself against the push of the pole is work, and that is where the model's own work comes from. When the pole is straight he lets go.

**Chosen, not measured**: the pole's force, how far and how fast the body swings up, a bar 0.60 m behind the box. They are set so that the
page's vault comes near the study's at 8.4 m/s, so that agreement is no proof of the model.

**What it leaves out**: the pole's own weight, the lower hand, which bends the pole too, the body's turning, the air, a pole that breaks. The
centre of mass passes over the bar by 20 cm, the study's typical difference.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from itertools import pairwise

#: Standard gravity, m/s².
G0 = 9.80665
#: The study's athlete: the centre of mass at the last touchdown and at the take-off, the upper hand at the plant, m; upward speed, m/s.
TOUCHDOWN_M = 1.01
TAKEOFF_M = 1.20
HAND_M = 2.11
UP_M_S = 2.5
#: The box's depth under the runway, m, and the bar's plane behind the box (chosen).
BOX_M = 0.2
BAR_M = 0.6
#: How far the centre of mass passes over the bar, m.
OVER_M = 0.2
#: The share of its energy the pole keeps as heat.
HEAT = 0.08
#: The run-up up to which the study's fit is used, m/s.
FITTED_M_S = 8.4
#: The time step, s, the run-up shown before the take-off, s, and the centre of mass's height at which the fall ends, m.
STEP_S = 0.005
RUN_S = 0.3
MAT_M = 1.0
#: The study's fitted line of the highest point over the run-up: a slope, s, and a start, m.
MEASURED = (0.54, 0.21)
#: The world record of 12 March 2026, m, and the run-up speed J. Treiner gives for its holder, m/s.
RECORD_M = 6.31
RECORD_RUN_M_S = 10.3
#: The poles tried for a run, % of the jumper's weight: from, to, and the wide step.
POLES_PCT = (80, 180, 4)
#: The parts a drawn pole is reckoned in.
PARTS = 60


@dataclass(frozen=True)
class Vault:
    """The run, the pole and what the jumper does on it."""

    #: v, the run-up speed, m/s.
    run_m_s: float = 8.4
    #: L, from the pole's lower tip to the upper hand, m.
    grip_m: float = 4.4
    #: P_E, the force at which the pole gives way at this grip, % of the jumper's weight.
    pole_pct: float = 102.0
    #: How far he swings his centre of mass up past the hand's height, m, and in what time, s.
    swing_m: float = 1.3
    swing_s: float = 1.2
    #: The bar, m.
    bar_m: float = 4.5

    def __post_init__(self) -> None:
        bounds = {
            "run_m_s": (5.0, 10.5),
            "grip_m": (3.2, 5.2),
            "pole_pct": (80.0, 180.0),
            "swing_m": (0.0, 1.8),
            "swing_s": (0.6, 2.0),
            "bar_m": (2.0, 6.5),
        }
        for name, (lowest, highest) in bounds.items():
            if not lowest <= getattr(self, name) <= highest:
                raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Moment:
    """The jumper at one moment; every energy as a height, m."""

    #: Since the take-off, s; negative while he runs.
    t_s: float
    #: The centre of mass, m from the box and over the runway, and its speed, m/s.
    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    #: How far the centre of mass is over the upper hand, m; negative: he hangs under it.
    lift_m: float
    #: The pole's chord over its length; 1 when straight, and after he has let go.
    chord: float
    #: What the pole holds, what the arms have added, what has become heat in the pole.
    pole_m: float
    work_m: float
    heat_m: float
    #: Whether he still holds the pole.
    held: bool


@dataclass(frozen=True)
class VaultFigures:
    """The page's numbers for a vault; every energy as a height, m."""

    #: What the run is worth, and the run with the body's own height: the bare estimate.
    run_m: float
    bare_m: float
    #: Lost at the take-off, stored in the pole at most, lost in it, added by the arms, and left as motion at the highest point.
    lost_m: float
    stored_m: float
    heat_m: float
    work_m: float
    left_m: float
    #: The highest point of the centre of mass, m, and when, s.
    peak_m: float
    peak_s: float
    #: The highest bar he clears, m; ``None``: he never gets to the bar's plane and falls back.
    clears_m: float | None
    #: Whether he is still on the bent pole when he gets there.
    on_pole: bool
    #: The pole's shortest chord over its length, and when it is straight again, s; ``None``: he comes down before.
    chord: float
    free_s: float | None
    #: What a pole that does not bend at all would take at the plant instead.
    rigid_m: float


def takeoff_speed(run_m_s: float) -> float:
    """The speed after the jump, m/s: the study's fit, and above its athlete's run-up the same share as there."""
    fitted = min(run_m_s, FITTED_M_S)
    return (-0.07 * fitted**2 + 1.57 * fitted - 1.2) * (run_m_s / fitted)


def bare_height(run_m_s: float) -> float:
    """The bare estimate, m: what the run is worth, and the body's own height."""
    return run_m_s**2 / (2 * G0) + TOUCHDOWN_M


def measured_peak(run_m_s: float) -> float:
    """How high the study's athlete got with a run-up of ``run_m_s``, by its fitted line, m."""
    return MEASURED[0] * run_m_s + MEASURED[1]


def _elliptic(k: float) -> tuple[float, float]:
    """``K(k)`` and ``1 − E(k)/K(k)`` by the arithmetic-geometric mean; six rounds are exact to the last figure for a pole."""
    a, b, c, weight, total = 1.0, math.sqrt(1 - k * k), k, 1.0, k * k / 2
    for _ in range(6):
        a, b, c = (a + b) / 2, math.sqrt(a * b), (a - b) / 2
        total += weight * c * c
        weight *= 2
    return math.pi / (2 * a), total


def bent(chord: float) -> tuple[float, float, float]:
    """The modulus ``k`` of a pole whose chord is ``chord`` of its length, its push over Euler's load, and its energy over that load times its
    length. Newton's method on ``chord = 1 − 2·(1 − E/K)``."""
    if chord >= 1:
        return 0.0, 1.0, 0.0
    short = 1 - max(chord, 0.0)
    k = math.sqrt(short) * (1 - 0.09 * short)
    for _ in range(4):
        _, q = _elliptic(k)
        slope = q / k + (1 - q) * (k * k - q) / (k * (1 - k * k))
        k -= (q - short / 2) / slope
    big_k, q = _elliptic(k)
    return k, (2 * big_k / math.pi) ** 2, 8 * big_k**2 * (k * k - q) / math.pi**2


def pole_shape(chord: float) -> list[tuple[float, float]]:
    """The bent pole for the drawing: places along the chord and aside from it, over the pole's length. Its angle to the chord obeys the
    pendulum's equation, ``θ'' = −(2K)²·sin θ``, from ``θ = 2·asin k`` and no bending at the end; in short steps."""
    k = bent(chord)[0]
    angle, bending, ds = 2 * math.asin(k), 0.0, 1 / PARTS
    pull = (2 * _elliptic(k)[0]) ** 2
    points = [(0.0, 0.0)]
    for _ in range(PARTS):
        bending -= pull * math.sin(angle) * ds / 2
        before, angle = angle, angle + bending * ds
        bending -= pull * math.sin(angle) * ds / 2
        x, y = points[-1]
        middle = (before + angle) / 2
        points.append((x + math.cos(middle) * ds, y + math.sin(middle) * ds))
    return points


def _swing(vault: Vault, t: float) -> tuple[float, float]:
    """How far the centre of mass is over the hand, m, and how fast that grows, m/s."""
    u = min(1.0, max(0.0, t / vault.swing_s))
    lift = TAKEOFF_M - HAND_M + vault.swing_m * u * u * (3 - 2 * u)
    return lift, vault.swing_m * 6 * u * (1 - u) / vault.swing_s


type State = tuple[float, float, float, float, float, float]


def _reach(vault: Vault, state: State, t: float) -> tuple[float, float, float]:
    """The hand from the pole's lower tip: across and up, m, and the distance over the pole's length."""
    up = state[1] - _swing(vault, t)[0] + BOX_M
    return state[0], up, math.hypot(state[0], up) / vault.grip_m


def _rates(vault: Vault, state: State, t: float, held: bool) -> State:
    """What a second changes: place, speed, the arms' work and the pole's heat."""
    _, _, vx, vy, _, _ = state
    if not held:
        return vx, vy, 0.0, -G0, 0.0, 0.0
    lift_rate = _swing(vault, t)[1]
    across, up, chord = _reach(vault, state, t)
    far = chord * vault.grip_m
    opening = (across * vx + up * (vy - lift_rate)) / far
    full = 0.0 if chord >= 1 and opening > 0 else vault.pole_pct / 100 * bent(chord)[1]
    push = full * (1 - HEAT) if opening > 0 else full
    return (
        vx,
        vy,
        G0 * push * across / far,
        G0 * push * up / far - G0,
        push * up / far * lift_rate,
        (full - push) * opening,
    )


def _step(vault: Vault, state: State, t: float, held: bool) -> State:
    """One step of Runge and Kutta's."""

    def on(rates: State, share: float) -> State:
        a, b, c, d, e, f = (s + share * STEP_S * r for s, r in zip(state, rates, strict=True))
        return a, b, c, d, e, f

    k1 = _rates(vault, state, t, held)
    k2 = _rates(vault, on(k1, 0.5), t + STEP_S / 2, held)
    k3 = _rates(vault, on(k2, 0.5), t + STEP_S / 2, held)
    k4 = _rates(vault, on(k3, 1.0), t + STEP_S, held)
    a, b, c, d, e, f = (
        s + STEP_S * (p + 2 * q + 2 * r + u) / 6 for s, p, q, r, u in zip(state, k1, k2, k3, k4, strict=True)
    )
    return a, b, c, d, e, f


def _moment(vault: Vault, state: State, t: float, held: bool) -> Moment:
    x, y, vx, vy, work, heat = state
    chord = min(1.0, _reach(vault, state, t)[2]) if held else 1.0
    stored = vault.pole_pct / 100 * vault.grip_m * bent(chord)[2]
    return Moment(t, x, y, vx, vy, _swing(vault, t)[0], chord, stored, work, heat, held)


def trace(vault: Vault) -> list[Moment]:
    """The vault from the take-off until the centre of mass has come down to the mat's height, a moment every five thousandths of a second."""
    speed = takeoff_speed(vault.run_m_s)
    x = -math.sqrt(vault.grip_m**2 - (HAND_M + BOX_M) ** 2)
    state: State = (x, TAKEOFF_M, math.sqrt(speed**2 - UP_M_S**2), UP_M_S, 0.0, 0.0)
    held, n = True, 0
    moments = [_moment(vault, state, 0.0, held)]
    while state[1] > MAT_M:
        state = _step(vault, state, n * STEP_S, held)
        n += 1
        held = held and _reach(vault, state, n * STEP_S)[2] < 1
        moments.append(_moment(vault, state, n * STEP_S, held))
    return moments


def running(vault: Vault, t_s: float) -> Moment:
    """The jumper ``−t_s`` before the take-off, still at full speed."""
    if not -RUN_S <= t_s <= 0:
        raise ValueError(f"t_s must be {-RUN_S:g} to 0")
    x = -math.sqrt(vault.grip_m**2 - (HAND_M + BOX_M) ** 2) + vault.run_m_s * t_s
    return Moment(t_s, x, TOUCHDOWN_M, vault.run_m_s, 0.0, TAKEOFF_M - HAND_M, 1.0, 0.0, 0.0, 0.0, True)


def _crossing(moments: list[Moment]) -> tuple[float | None, bool]:
    """The bar he clears, from the centre of mass's height in the bar's plane, and whether he still holds the pole there."""
    for before, after in pairwise(moments):
        if before.x_m < BAR_M <= after.x_m:
            share = (BAR_M - before.x_m) / (after.x_m - before.x_m)
            return max(0.0, before.y_m + share * (after.y_m - before.y_m) - OVER_M), after.held
    return None, False


def figures(vault: Vault) -> VaultFigures:
    """The page's numbers for ``vault``."""
    moments = trace(vault)
    start, top = moments[0], max(moments, key=lambda m: m.y_m)
    clears, on_pole = _crossing(moments)
    bare = bare_height(vault.run_m_s)
    motion = (start.vx_m_s**2 + start.vy_m_s**2) / (2 * G0)
    # The angle between the way he flies and the pole: with a rigid pole the speed along it is lost (Linthorne 2000, equation 2).
    between = math.atan2(start.vy_m_s, start.vx_m_s) + math.asin((HAND_M + BOX_M) / vault.grip_m)
    return VaultFigures(
        run_m=bare - TOUCHDOWN_M,
        bare_m=bare,
        lost_m=bare - motion - TAKEOFF_M,
        stored_m=max(m.pole_m for m in moments),
        heat_m=top.heat_m,
        work_m=top.work_m,
        left_m=(top.vx_m_s**2 + top.vy_m_s**2) / (2 * G0) + top.pole_m,
        peak_m=top.y_m,
        peak_s=top.t_s,
        clears_m=clears,
        on_pole=on_pole,
        chord=min(m.chord for m in moments),
        free_s=next((m.t_s for m in moments if not m.held), None),
        rigid_m=motion * math.cos(between) ** 2,
    )


def matching_pole(vault: Vault) -> float:
    """The pole that carries this run at this grip over the highest bar, whole % of the jumper's weight; the pole he has, where none brings him
    to the bar. Wide steps first, then every one around the best."""
    lowest, highest, wide = POLES_PCT

    def best(poles: range) -> tuple[float, int]:
        # A pole that lets him fall back counts as nothing; of equals the softer.
        return max((figures(replace(vault, pole_pct=float(pct))).clears_m or 0.0, -pct) for pct in poles)

    near = -best(range(lowest, highest + 1, wide))[1]
    clears, found = best(range(max(lowest, near - wide + 1), min(highest, near + wide - 1) + 1))
    return float(-found) if clears > 0 else vault.pole_pct
