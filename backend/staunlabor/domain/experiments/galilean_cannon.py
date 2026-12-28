"""A small ball on a big one, dropped together (the page ``stackedballs``): how high the small one climbs, and who pays for it.

The model is the textbook's, with losses: every hit takes no time, and one is over before the next begins. The big ball meets the floor and
turns round, keeping the share ``floor_e`` of its speed; the small one, still falling, meets it at once. Momentum is kept, and the two part
with the share ``ball_e`` of the speed they met with (Wikipedia, "Coefficient of restitution" and "Galilean cannon"; S. P. Bartz, "Delayed
Rebounds in the Two-Ball Bounce Problem", arXiv:2007.15005, who calls it the independent contact model). If the big ball is thrown down
again, it bounces and may hit once more; this is followed until the two fly apart.

Deliberately left out: how long a hit lasts and how the balls dent (the page ``cannon`` computes the forces, for up to five balls), the air,
spin, and a small ball that is not quite in the middle. Bartz reports that a table-tennis ball, for one, does not behave like this, so the
upper ball weighs 20 g at least.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: Across a men's basketball: 750 to 770 mm around (FIBA 2024), 760 mm/π.
LOWER_ACROSS_M = 0.242
#: The ridge of the drawn garden house, m: chosen.
ROOF_M = 4.0
DROP_M = (0.1, 3.0)
LOWER_G = (200.0, 700.0)
UPPER_G = (20.0, 350.0)
BOUNCE = (0.5, 1.0)
#: Slower than this, m/s, the big ball counts as lying: it would rise by five thousandths of a millimetre.
STILL = 0.01


@dataclass(frozen=True)
class Setup:
    """The drop in metres, the two masses in grams, the share of the speed given back by the floor and between the balls."""

    drop_m: float = 1.5
    lower_g: float = 600.0
    upper_g: float = 58.0
    floor_e: float = 0.77
    ball_e: float = 0.75


@dataclass(frozen=True)
class Rebound:
    """Speeds upward in shares of the speed at the floor: after the first hit, and once the balls fly apart; and the shares of the energy
    lost at the floor and between the balls."""

    lower_hit: float
    upper_hit: float
    lower_off: float
    upper_off: float
    lost_floor: float
    lost_balls: float


@dataclass(frozen=True)
class StackFigures:
    """The page's numbers; speeds in m/s, upward, but ``impact_m_s`` and ``closing_m_s`` without a direction; energies in per cent."""

    impact_m_s: float
    lower_up_m_s: float
    closing_m_s: float
    lower_hit_m_s: float
    upper_hit_m_s: float
    lower_off_m_s: float
    upper_off_m_s: float
    climb_m: float
    times: float
    top_m: float
    limit_times: float
    alone_m: float
    lower_climb_m: float
    stop_g: float
    upper_pct: float
    lower_pct: float
    lost_floor_pct: float
    lost_balls_pct: float
    fall_s: float
    end_s: float


def _check(setup: Setup) -> None:
    for name, (least, most) in (
        ("drop_m", DROP_M),
        ("lower_g", LOWER_G),
        ("upper_g", UPPER_G),
        ("floor_e", BOUNCE),
        ("ball_e", BOUNCE),
    ):
        if not least <= getattr(setup, name) <= most:
            raise ValueError(f"{name} must be {least:g} to {most:g}")


def rebound(ratio: float, floor_e: float, ball_e: float) -> Rebound:
    """The hits one after another, the lower ball ``ratio`` times as heavy as the upper one, both arriving at speed one."""
    share = 1 / (ratio + 1)
    lower, upper = -1.0, -1.0
    first: tuple[float, float] | None = None
    lost_floor = lost_balls = 0.0
    while lower < 0 or lower > upper + 1e-12:
        if lower < 0:
            lost_floor += (1 - floor_e**2) * lower**2 * ratio * share
            lower *= -floor_e
        if lower > upper:
            closing = lower - upper
            common = (ratio * lower + upper) * share
            lost_balls += (1 - ball_e**2) * closing**2 * ratio * share**2
            lower = common - ball_e * closing * share
            upper = common + ball_e * closing * ratio * share
            first = first or (lower, upper)
        # The big ball left lying, but for the last digit.
        if abs(lower) < 1e-12:
            lower = 0.0
    hit = first or (lower, upper)
    return Rebound(hit[0], hit[1], lower, upper, lost_floor, lost_balls)


def figures(setup: Setup) -> StackFigures:
    """The page's numbers for ``setup``."""
    _check(setup)
    ratio = setup.lower_g / setup.upper_g
    e1, e2 = setup.floor_e, setup.ball_e
    r = rebound(ratio, e1, e2)
    speed = math.sqrt(2 * G0 * setup.drop_m)
    times = r.upper_off**2
    return StackFigures(
        impact_m_s=speed,
        lower_up_m_s=e1 * speed,
        closing_m_s=(1 + e1) * speed,
        lower_hit_m_s=r.lower_hit * speed,
        upper_hit_m_s=r.upper_hit * speed,
        lower_off_m_s=r.lower_off * speed,
        upper_off_m_s=r.upper_off * speed,
        climb_m=times * setup.drop_m,
        times=times,
        top_m=times * setup.drop_m + LOWER_ACROSS_M,
        limit_times=(e1 + e2 + e1 * e2) ** 2,
        alone_m=e1**2 * setup.drop_m,
        lower_climb_m=r.lower_off**2 * setup.drop_m,
        stop_g=setup.lower_g * e1 / (1 + e2 + e1 * e2),
        upper_pct=100 * times / (ratio + 1),
        lower_pct=100 * r.lower_off**2 * ratio / (ratio + 1),
        lost_floor_pct=100 * r.lost_floor,
        lost_balls_pct=100 * r.lost_balls,
        fall_s=speed / G0,
        end_s=(1 + r.upper_off) * speed / G0,
    )


def heights(setup: Setup, t_s: float) -> tuple[float, float]:
    """Where the undersides are ``t_s`` after letting go, m: the lower ball's above the floor, the upper ball's above the place where the two
    met. From the upper ball's highest point on, both stay where they are."""
    f = figures(setup)
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time is naught or more")
    if t_s <= f.fall_s:
        fallen = max(0.0, setup.drop_m - G0 * t_s**2 / 2)
        return fallen, fallen
    since = min(t_s, f.end_s) - f.fall_s
    upper = f.upper_off_m_s * since - G0 * since**2 / 2
    speed = f.lower_off_m_s
    while speed >= STILL and since > 2 * speed / G0:
        since -= 2 * speed / G0
        speed *= setup.floor_e
    lower = max(0.0, speed * since - G0 * since**2 / 2) if speed >= STILL else 0.0
    return lower, upper
