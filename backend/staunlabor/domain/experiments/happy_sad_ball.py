"""Two equal balls, one of which does not bounce (the page ``deadball``): which of them knocks a wooden block over, and where the energy goes.

Both hang on strings of the same length, start equally high and swing against a block that stands upright; the lively one springs back, the
dead one all but stops. It is a well-known lecture demonstration (Western Washington University, Virginia Tech, Idaho State University).

**The hit** takes no time. The block turns about the edge of its foot on the far side; the ball meets it at the height at which that edge
feels no sideways blow, the centre of percussion (Wikipedia, "Center of percussion"), ``y = 2(H² + b²)/(3H)``. There the block answers like
a free mass ``M_e = I/y²``, and Wikipedia's "Coefficient of restitution" gives both speeds. The push the block receives is
``J = (1 + e)·u·m·M_e/(m + M_e)``: the bounce ``e`` counts as ``1 + e`` and nowhere else.

**The block** tips if the energy of its turning lifts its centre over the edge ("Rocking of rigid
blocks: Analytical solution and exact energy-based overturning criteria", arXiv:2106.11741, eqs. 1, 2 and 6 to 8).

**The film** steps the pendulum and the block with classical Runge-Kutta.

Deliberately left out: how long the hit lasts, so also how large the force gets; what the ball still pushes after the hit (for a dead ball
at most the share ``m/M_e`` of the block's energy on top); a foot that slips; the block rocking on after it has come back; the air.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: The strings' length and the block's height, m: chosen.
STRING_M = 0.3
BLOCK_M = 0.2
#: Kilograms in a cubic metre of the balls, between the maker's 1390 (neoprene) and 1250 (the dead ball); for their drawn size alone.
DENSITY = 1320.0
DROP_CM = (2.0, 30.0)
BALL_G = (10.0, 60.0)
WIDTH_CM = (2.0, 7.0)
BLOCK_G = (200.0, 1000.0)
LIVE = (0.3, 1.0)
DEAD = (0.0, 0.3)
#: The film's step, s, and the most steps it follows a block that all but balances on its edge.
STEP_S = 1 / 240
STEPS = 1200


@dataclass(frozen=True)
class Setup:
    """How high the balls start, a ball's and a block's mass, the block's width, and the two bounces."""

    drop_cm: float = 10.0
    ball_g: float = 30.0
    width_cm: float = 4.0
    block_g: float = 300.0
    live: float = 0.8
    dead: float = 0.17


@dataclass(frozen=True)
class Hit:
    """What one ball does: the push it gives, its speed afterwards (forwards is plus), the block's rate of turning, whether the block tips,
    the start it takes to tip it, and in per cent of the ball's energy what stays in the ball, goes into the block and is lost."""

    push_mns: float
    after_m_s: float
    rate: float
    tips: bool
    needed_cm: float
    ball_pct: float
    block_pct: float
    lost_pct: float


@dataclass(frozen=True)
class DeadballFigures:
    """The page's numbers: what both balls share, and each one's hit."""

    speed_m_s: float
    before_mns: float
    strike_cm: float
    answers_g: float
    tip_rate: float
    tip_mj: float
    radius_cm: float
    push_ratio: float
    drop_ratio: float
    live: Hit
    dead: Hit


@dataclass(frozen=True)
class Film:
    """The ball's angle from the vertical and the block's tilt, radians, every ``STEP_S``; ``hit`` is the step of the hit."""

    hit: int
    ball: list[float]
    block: list[float]


def _check(setup: Setup) -> None:
    for name, (least, most) in (
        ("drop_cm", DROP_CM),
        ("ball_g", BALL_G),
        ("width_cm", WIDTH_CM),
        ("block_g", BLOCK_G),
        ("live", LIVE),
        ("dead", DEAD),
    ):
        if not least <= getattr(setup, name) <= most:
            raise ValueError(f"{name} must be {least:g} to {most:g}")


def figures(setup: Setup) -> DeadballFigures:
    """The page's numbers for ``setup``."""
    _check(setup)
    m, big = setup.ball_g / 1000, setup.block_g / 1000
    width, drop = setup.width_cm / 100, setup.drop_cm / 100
    square = BLOCK_M**2 + width**2
    inertia = big * square / 3
    strike = 2 * square / (3 * BLOCK_M)
    answers = inertia / strike**2
    speed = math.sqrt(2 * G0 * drop)
    lift = width**2 / (2 * (math.sqrt(square) + BLOCK_M))
    tip_j = big * G0 * lift
    tip_rate = math.sqrt(2 * tip_j / inertia)

    def hit(e: float) -> Hit:
        push = (1 + e) * speed * m * answers / (m + answers)
        after = speed - push / m
        rate = push * strike / inertia
        return Hit(
            push_mns=1000 * push,
            after_m_s=after,
            rate=rate,
            tips=rate > tip_rate,
            needed_cm=setup.drop_cm * (tip_rate / rate) ** 2,
            ball_pct=100 * (after / speed) ** 2,
            block_pct=100 * inertia * rate**2 / (m * speed**2),
            lost_pct=100 * (1 - e**2) * answers / (m + answers),
        )

    return DeadballFigures(
        speed_m_s=speed,
        before_mns=1000 * m * speed,
        strike_cm=100 * strike,
        answers_g=1000 * answers,
        tip_rate=tip_rate,
        tip_mj=1000 * tip_j,
        radius_cm=100 * (3 * m / (4 * math.pi * DENSITY)) ** (1 / 3),
        push_ratio=(1 + setup.live) / (1 + setup.dead),
        drop_ratio=((1 + setup.live) / (1 + setup.dead)) ** 2,
        live=hit(setup.live),
        dead=hit(setup.dead),
    )


def _step(angle: float, rate: float, pull: Callable[[float], float]) -> tuple[float, float]:
    """One Runge-Kutta step of ``angle'' = pull(angle)``."""
    a1 = pull(angle)
    r2 = rate + STEP_S / 2 * a1
    a2 = pull(angle + STEP_S / 2 * rate)
    r3 = rate + STEP_S / 2 * a2
    a3 = pull(angle + STEP_S / 2 * r2)
    r4 = rate + STEP_S * a3
    a4 = pull(angle + STEP_S * r3)
    return angle + STEP_S / 6 * (rate + 2 * r2 + 2 * r3 + r4), rate + STEP_S / 6 * (a1 + 2 * a2 + 2 * a3 + a4)


def _swing(speed: float) -> list[float]:
    """A ball's angles from its lowest point, passed at ``speed``, out to where it turns."""
    angles = [0.0]
    angle, rate = _step(0.0, speed / STRING_M, lambda a: -G0 / STRING_M * math.sin(a))
    while rate > 0:
        angles.append(angle)
        angle, rate = _step(angle, rate, lambda a: -G0 / STRING_M * math.sin(a))
    angles.append(math.acos(1 - speed**2 / (2 * G0 * STRING_M)))
    return angles


def _tilt(rate: float, width_m: float) -> list[float]:
    """A block's tilt after the hit, until it stands again or lies."""
    half = math.hypot(BLOCK_M, width_m) / 2
    lean = math.atan2(width_m, BLOCK_M)
    tilts = [0.0]
    tilt = 0.0
    while len(tilts) < STEPS:
        tilt, rate = _step(tilt, rate, lambda a: -3 * G0 / (4 * half) * math.sin(lean - a))
        if tilt <= 0 or tilt >= math.pi / 2:
            tilts.append(0.0 if tilt <= 0 else math.pi / 2)
            break
        tilts.append(tilt)
    return tilts


def _touching(tilt: float, strike_m: float) -> float:
    """The angle at which a ball touches the face of a block tilted by ``tilt``, at the height of the hit."""
    out = strike_m * math.tan(tilt) / STRING_M if tilt < math.pi / 2 else 1.0
    return math.asin(min(1.0, out))


def film(setup: Setup, ball: str) -> Film:
    """The swing, the hit and what follows for the ``live`` or the ``dead`` ball. A ball thrown back is caught where it turns; one that goes
    on swings out and back, no further than the block lets it, and stops at the lowest point."""
    if ball not in ("live", "dead"):
        raise ValueError("the ball is live or dead")
    f = figures(setup)
    own = f.live if ball == "live" else f.dead
    before = [-a for a in reversed(_swing(f.speed_m_s))]
    out = _swing(abs(own.after_m_s))
    after = [-a for a in out] if own.after_m_s <= 0 else [*out, *reversed(out[:-1])]
    block = _tilt(own.rate, setup.width_cm / 100)
    most = max(len(after), len(block))
    after += [after[-1]] * (most - len(after))
    block += [block[-1]] * (most - len(block))
    after = [min(angle, _touching(tilt, f.strike_cm / 100)) for angle, tilt in zip(after, block, strict=True)]
    return Film(hit=len(before) - 1, ball=[*before, *after[1:]], block=[0.0] * (len(before) - 1) + block)
