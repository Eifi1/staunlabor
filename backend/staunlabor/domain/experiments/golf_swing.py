"""The club takes the swing: a golf downswing as two pendulums, the arms and the club, with the wrists as their hinge.

The shoulders turn the arms with a steady torque. At first the wrists stay cocked and arms and club turn as one body; then the
club, flung outwards, opens the hinge by itself, runs ahead and takes up all the work the shoulders still do, and
some of the arms' own energy too: they grow slower although the shoulders still pull.

**The model** (:func:`run`) is that of C. C. Chen, Y. Inoue and K. Shibara, "Numerical study on the wrist action during the
golf downswing", *Sports Engineering* 10 (2007) 23-31: two rigid links in a plane tilted by 60°, with the masses, lengths and
moments of inertia of its table 1 (from Lampsa 1975), a constant shoulder torque of 110 N·m "similar to that of a professional
golfer", the arms starting at rest, straight up, the club square to them. Its equations (1), (3) and (4) are the ones below,
with ``θ₁`` the arms' angle from the line to the target and ``θ₂`` the club's from the arms; its equation (2), the wrists
held, is here ``θ₂`` standing still. Impact is its "impact criterion": the shaft stands vertical, ``θ₁ + θ₂ = 270°``.

**The wrists.** They hold as a stop holds: they keep the club from falling further in, and let it swing out. The torque this
takes (equation (4) with ``θ₂`` still) falls as the swing gathers speed; the club comes free once it is no more than what the
wrists push with, for a wrist that does not push at naught, the paper's "natural release point". ``push_nm`` is a steady push
from the moment the arms have turned by ``push_from_deg`` on.

**The coasting swing** (:func:`coast`) is Rod White's ("On the efficiency of the golf swing", *Am. J. Phys.* 74 (2006)
1088-1094): two point masses, nothing driving them. Energy and angular momentum alone say how much of the swing's energy the
club head has once the club is stretched out, and which head would leave the arms standing still.

**Left out**: the turning trunk as a third link, the shoulders' own movement, a torque that falls as the muscles move faster,
the shaft's bending, the air, how far a wrist and an arm can turn at all, and the ball. Nothing here says how to play.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import STEP_S, rk4

#: Chen et al., table 1: the arms' mass, kg, length, m, the shoulder to their centre of mass, m, and their moment of inertia
#: about the shoulder, kg·m²; the club's mass, length, wrist to its centre of mass, and moment about that centre.
ARM_KG = 7.312
ARM_M = 0.615
ARM_CENTRE_M = 0.326
ARM_INERTIA = 1.150
CLUB_KG = 0.394
CLUB_M = 1.105
CLUB_CENTRE_M = 0.753
CLUB_INERTIA = 0.077
#: The swing plane's tilt against the ground, degrees.
PLANE_DEG = 60.0
#: The arms at the start, straight up, and arms and club together where the shaft stands vertical at the ball.
START_DEG = 90.0
IMPACT_DEG = 270.0
#: White's simple model: the arms and the club head as points, kg, on their lengths, m.
COAST_ARM_KG = 3.0
COAST_HEAD_KG = 0.2
COAST_ARM_M = 0.67
COAST_CLUB_M = 1.0
#: The sliders' ends: the angle between arms and club, degrees, the shoulders' and the wrists' torque, N·m, and the arms' turn
#: from which on the wrists push, degrees.
COCKS_DEG = (60.0, 150.0)
SHOULDERS_NM = (60.0, 160.0)
PUSHES_NM = (0.0, 20.0)
PUSH_FROM_DEG = (0.0, 180.0)
#: No downswing takes longer; and how often a step is halved to land on an event.
MOST_S = 3.0
HALVINGS = 40

#: What the equations are made of: the club's inertia about the wrist, the coupling, everything about the shoulder but the
#: coupling, and the two weights' levers in the tilted plane.
_CLUB_ABOUT_WRIST = CLUB_INERTIA + CLUB_KG * CLUB_CENTRE_M**2
_COUPLING = CLUB_KG * CLUB_CENTRE_M * ARM_M
_ALL_ABOUT_SHOULDER = ARM_INERTIA + _CLUB_ABOUT_WRIST + CLUB_KG * ARM_M**2
_PULL = G * math.sin(math.radians(PLANE_DEG))
_ARM_WEIGHT = _PULL * (ARM_KG * ARM_CENTRE_M + CLUB_KG * ARM_M)
_CLUB_WEIGHT = _PULL * CLUB_KG * CLUB_CENTRE_M

#: θ₁, its rate, θ₂, its rate, in radians and seconds.
State = tuple[float, ...]


@dataclass(frozen=True)
class Swing:
    """What the visitor sets: the angle between arms and club while the wrists hold (180 would be stretched out), the shoulders'
    torque, the wrists' push and the arms' turn from which on they push."""

    cock_deg: float = 90.0
    shoulder_nm: float = 110.0
    push_nm: float = 0.0
    push_from_deg: float = 120.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the angle between arms and club in degrees", self.cock_deg, COCKS_DEG),
            ("the shoulders' torque in newton metres", self.shoulder_nm, SHOULDERS_NM),
            ("the wrists' push in newton metres", self.push_nm, PUSHES_NM),
            ("the arms' turn at the push in degrees", self.push_from_deg, PUSH_FROM_DEG),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class Downswing:
    """A swing from the top to the ball: the times and the states, and which of them is the one the club came free at."""

    times_s: tuple[float, ...]
    states: tuple[State, ...]
    release: int
    #: How far the wrists opened while they pushed, radians.
    pushed_rad: float


@dataclass(frozen=True)
class SwingFigures:
    """What the page shows of a swing. Energies in joules at the ball; ``free_ms`` is the same swing without a push,
    ``stiff_ms`` one whose club never bends from the arms; the coasting swing's two are White's simple model."""

    speed_ms: float
    hands_top_ms: float
    hands_ms: float
    time_s: float
    release_s: float
    release_deg: float
    turn_deg: float
    wrist_deg: float
    arm_j: float
    club_j: float
    shoulder_j: float
    wrist_j: float
    gravity_j: float
    free_ms: float
    stiff_ms: float
    coast_share: float
    stop_kg: float


def _held_rate(swing: Swing, y: State) -> float:
    """The arms' angular acceleration while arms and club turn as one body."""
    arm, _, wrist, _ = y
    weight = _CLUB_WEIGHT * math.cos(arm + wrist) + _ARM_WEIGHT * math.cos(arm)
    return (swing.shoulder_nm - weight) / (_ALL_ABOUT_SHOULDER + 2 * _COUPLING * math.cos(wrist))


def _holding_nm(swing: Swing, y: State) -> float:
    """The torque the wrists need to keep the club from falling further in: the paper's (4) with the wrists still."""
    arm, rate, wrist, _ = y
    turning = (_CLUB_ABOUT_WRIST + _COUPLING * math.cos(wrist)) * _held_rate(swing, y)
    return turning + _COUPLING * math.sin(wrist) * rate**2 + _CLUB_WEIGHT * math.cos(arm + wrist)


def _free_rates(swing: Swing, push: float, y: State) -> State:
    """The paper's (3) and (4), solved for the two accelerations."""
    arm, rate, wrist, opening = y
    bend = _COUPLING * math.sin(wrist)
    a = _ALL_ABOUT_SHOULDER + 2 * _COUPLING * math.cos(wrist)
    b = _CLUB_ABOUT_WRIST + _COUPLING * math.cos(wrist)
    d = _CLUB_ABOUT_WRIST
    club_weight = _CLUB_WEIGHT * math.cos(arm + wrist)
    first = swing.shoulder_nm + (2 * rate + opening) * opening * bend - club_weight - _ARM_WEIGHT * math.cos(arm)
    second = push - bend * rate**2 - club_weight
    whole = a * d - b * b
    return rate, (first * d - b * second) / whole, opening, (a * second - b * first) / whole


def run(swing: Swing) -> Downswing:
    """The downswing, stepped from rest at the top until the shaft stands vertical at the ball. A step in which the wrists
    begin to push, the club comes free or the ball is met is cut short at that moment, found by halving."""
    y: State = (math.radians(START_DEG), 0.0, math.radians(swing.cock_deg - 180), 0.0)
    t = 0.0
    times, states = [t], [y]
    held, pushing = True, swing.push_from_deg <= 0
    release = 0
    pushed_from = y[2]

    def happens(at: State) -> bool:
        return (
            (not pushing and at[0] >= math.radians(START_DEG + swing.push_from_deg))
            or (held and _holding_nm(swing, at) <= (swing.push_nm if pushing else 0.0))
            or at[0] + at[2] >= math.radians(IMPACT_DEG)
        )

    def rates(_: float, at: State) -> State:
        if held:
            return at[1], _held_rate(swing, at), 0.0, 0.0
        return _free_rates(swing, swing.push_nm if pushing else 0.0, at)

    if happens(y):
        held = False
    while t < MOST_S:
        step = STEP_S
        new = rk4(rates, t, y, step)
        if happens(new):
            low = 0.0
            for _ in range(HALVINGS):
                middle = (low + step) / 2
                if happens(rk4(rates, t, y, middle)):
                    step = middle
                else:
                    low = middle
            new = rk4(rates, t, y, step)
        t += step
        y = new
        times.append(t)
        states.append(y)
        if not pushing and y[0] >= math.radians(START_DEG + swing.push_from_deg):
            pushing, pushed_from = True, y[2]
        if y[0] + y[2] >= math.radians(IMPACT_DEG):
            return Downswing(tuple(times), tuple(states), release, y[2] - pushed_from if pushing else 0.0)
        if held and _holding_nm(swing, y) <= (swing.push_nm if pushing else 0.0):
            held, release = False, len(times) - 1
    raise ValueError(f"the club does not reach the ball within {MOST_S:g} s")


def head_velocity(y: State) -> tuple[float, float]:
    """The club head's velocity in the swing's plane: towards the target, which the ball gets, and up the plane."""
    arm, rate, wrist, opening = y
    hands, head = ARM_M * rate, CLUB_M * (rate + opening)
    onwards = -hands * math.sin(arm) - head * math.sin(arm + wrist)
    return onwards, hands * math.cos(arm) + head * math.cos(arm + wrist)


def energies_j(y: State) -> tuple[float, float]:
    """The arms' and the club's energy of motion."""
    _, rate, wrist, opening = y
    whole = rate + opening
    club = CLUB_KG * (ARM_M * rate) ** 2 + _CLUB_ABOUT_WRIST * whole**2 + 2 * _COUPLING * math.cos(wrist) * rate * whole
    return ARM_INERTIA * rate**2 / 2, club / 2


def _gravity_j(y: State) -> float:
    """What the weight has given since the top of the swing in arms' and club's fall, but for its value there."""
    return -_ARM_WEIGHT * math.sin(y[0]) - _CLUB_WEIGHT * math.sin(y[0] + y[2])


def _stiff_ms(swing: Swing) -> float:
    """The head's speed after half a turn with arms and club in one line all along, from the work done on them."""
    work = swing.shoulder_nm * math.pi + 2 * (_ARM_WEIGHT + _CLUB_WEIGHT)
    return (ARM_M + CLUB_M) * math.sqrt(2 * work / (_ALL_ABOUT_SHOULDER + 2 * _COUPLING))


def coast(cock_deg: float) -> tuple[float, float]:
    """White's swing that nothing drives: the head's share of the energy once the club is stretched out (his (2) and (3)
    solved for the head), and the head, kg, that would leave the arms standing still (his (7))."""
    opened = 1 + math.cos(math.radians(cock_deg))
    reach = (COAST_ARM_M + COAST_CLUB_M) ** 2
    arms = COAST_ARM_KG * COAST_ARM_M**2
    head = COAST_HEAD_KG * reach
    before = arms + COAST_HEAD_KG * (reach - 2 * COAST_ARM_M * COAST_CLUB_M * opened)
    mean = before / (arms + head)
    spin = mean + math.sqrt(arms / head * mean * (1 - mean))
    return head * spin**2 / before, COAST_ARM_KG * COAST_ARM_M / (2 * opened * COAST_CLUB_M)


def figures(swing: Swing) -> SwingFigures:
    """Everything the page says of a swing."""
    swung = run(swing)
    start, end = swung.states[0], swung.states[-1]
    free = run(Swing(swing.cock_deg, swing.shoulder_nm)) if swing.push_nm > 0 else swung
    arm_j, club_j = energies_j(end)
    share, stop_kg = coast(swing.cock_deg)
    return SwingFigures(
        speed_ms=head_velocity(end)[0],
        hands_top_ms=ARM_M * max(y[1] for y in swung.states),
        hands_ms=ARM_M * end[1],
        time_s=swung.times_s[-1],
        release_s=swung.times_s[swung.release],
        release_deg=math.degrees(swung.states[swung.release][0]) - START_DEG,
        turn_deg=math.degrees(end[0]) - START_DEG,
        wrist_deg=math.degrees(end[2]),
        arm_j=arm_j,
        club_j=club_j,
        shoulder_j=swing.shoulder_nm * (end[0] - start[0]),
        wrist_j=swing.push_nm * swung.pushed_rad,
        gravity_j=_gravity_j(end) - _gravity_j(start),
        free_ms=head_velocity(free.states[-1])[0],
        stiff_ms=_stiff_ms(swing),
        coast_share=share,
        stop_kg=stop_kg,
    )
