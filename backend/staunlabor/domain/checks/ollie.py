"""The board sticks to the feet, checked: what the strike leaves of the turning, how fast it throws the board up, what is lost in it and how
fast a rider starts upwards, against the numbers of a published optimisation of the ollie; and, derived, the angular momentum about the
tail, which the ground's blow cannot change, and the height at which the board is level, added up in small steps.

The paper's numbers are a calculation's too, not a measurement: it used the same law of impact on the same board.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import skateboard_ollie as engine

_CITE = (
    "J. T. Heinen, S. G. Brockie, R. ten Broek, E. van der Kruk, J. K. Moore, “Maximizing Ollie Height by Optimizing Control Strategy and "
    "Skateboard Geometry Using Direct Collocation”, engrXiv 3171 (2023)"
)
_URL = "https://doi.org/10.31224/3171"

_SPEEDS = Source(
    cite=f"{_CITE}, section 3.1",
    url=_URL,
    quote="Impact instantaneously changes the momentum of the skateboard. In the speeds subplot of Fig. 6 it is visible that the angular "
    "velocity reduces at impact (green line, 1082 to 286 ◦ s−1 ), while vertical velocity is gained (orange line, 3 to 5 m s−1 ).",
)
_LAW = Source(
    cite=f"{_CITE}, section 2.3",
    url=_URL,
    quote="The translational and angular velocities after tail-ground impact are calculated with the Newton impact law as presented in "
    "Vallery and Schwab [26] with a coefficient of restitution of e = 0.8.",
)
_BOARD = Source(
    cite=f"{_CITE}, table 1, the base skateboard: weight, inertia, impact loss",
    url=_URL,
    quote="2.377 0.122 1.778",
)
_SHAPE = Source(
    cite="The authors' program, thesis-files/MultiPhaseOllieOptimization.py: wheelbase, tail, flat deck, its angle, truck height, wheel radius; "
    "further on 0.8, the friction",
    url="https://github.com/mechmotum/ollie-optimization",
    quote="p_vals_jan = np.array([0.444, 0.13, 0.83-2*0.13, np.deg2rad(20), 0.053, 0.049/2",
)
_RIDER = Source(
    cite=f"{_CITE}, table 1, the base skateboard: the rider's greatest height, m, the height of his jump, m, and his greatest speed, m/s",
    url=_URL,
    quote="1.430 0.266 2.261",
)
_FRICTION = Source(
    cite=f"{_CITE}, introduction",
    url=_URL,
    quote="the resultant force (Fig. 1 t5 , blue arrow) is directed more vertically upwards than the normal force (Fig. 1 t4 , green arrow), "
    "which results in less downward motion while leveling out the skateboard mid-air.",
)
_KEPT = Source(
    cite="Wikipedia, “Angular momentum”",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="angular momentum is conserved if there is no external torque.",
)

_PAGE = engine.Ollie()
_M, _I = 2.377, 0.122

# The board by hand: from the rear axle to the tail's tip, back and up; the deck's angle as the tip meets the ground; from the tip to the
# rear axle and on to the centre of mass, along the ground.
_BACK = (0.57 - 0.444) / 2 + 0.13 * math.cos(math.radians(20))
_UP = 0.053 + 0.13 * math.sin(math.radians(20))
_STEEP = math.atan(_UP / _BACK) + math.asin(0.0245 / math.hypot(_BACK, _UP))
_BEHIND = math.sqrt(_BACK**2 + _UP**2 - 0.0245**2)
_AHEAD = 0.222 * math.cos(_STEEP) - (0.053 - 0.0147) * math.sin(_STEEP)

#: The paper's strike: its board turns with 1082° a second.
_PAPER = replace(_PAGE, tail_m_s=math.radians(1082) * _BEHIND, jump_m=0.266)


def _start_m_s() -> float:
    """The rider's speed at the strike, from where he is a tenth of a second later."""
    after = 0.1
    return (engine.moment(_PAPER, after).rider_m - engine.moment(_PAPER, 0).rider_m) / after + 9.80665 * after / 2


def _about_the_tail() -> float:
    """``I·ω + m·L·v`` after the page's strike."""
    hit = engine.strike(_PAGE.tail_m_s)
    return _I * math.radians(hit.turn_after_deg_s) + _M * (_BEHIND + _AHEAD) * hit.rise_after_m_s


def _level_in_steps() -> float:
    """The page's board from the strike until it is level, by hand in steps of 10 µs: 20 N at 0.25 m, grip 0.8."""
    lever = _BEHIND + _AHEAD
    blow = 1.8 * 2.3 / (1 / _M + lever**2 / _I)
    turn, rise = 2.3 / _BEHIND - lever * blow / _I, 2.3 * _AHEAD / _BEHIND + blow / _M
    tilt, height, step = _STEEP, 0.0245 + 0.222 * math.sin(_STEEP) + 0.0383 * math.cos(_STEEP), 1e-5
    while tilt > 0:
        turn -= 20 * 0.25 / _I * step
        rise += (20 * (0.8 * math.sin(tilt) - math.cos(tilt)) / _M - 9.80665) * step
        tilt += turn * step
        height += rise * step
    return height - (0.0245 + 0.0383)


CASES: tuple[Case, ...] = (
    Case(
        key="turning",
        unit="°/s",
        expected=lambda: 286.0,
        measured=lambda: engine.strike(_PAPER.tail_m_s).turn_after_deg_s,
        # The paper's board is known to three figures.
        tolerance=5e-3,
        sources=(_SPEEDS, _LAW, _BOARD, _SHAPE),
        setting=dict(asdict(_PAPER)),
    ),
    Case(
        key="rise",
        unit="m/s",
        expected=lambda: 5.0,
        measured=lambda: engine.strike(_PAPER.tail_m_s).rise_after_m_s,
        # The paper writes whole metres a second.
        tolerance=1e-2,
        sources=(_SPEEDS, _LAW, _BOARD, _SHAPE),
        setting=dict(asdict(_PAPER)),
    ),
    Case(
        key="loss",
        unit="J",
        expected=lambda: 1.778,
        measured=lambda: engine.strike(_PAPER.tail_m_s).lost_j,
        # The board's mass, inertia and turning are rounded; the page's loss comes out 1.4 % higher.
        tolerance=2e-2,
        sources=(_BOARD, _LAW, _SHAPE),
        setting=dict(asdict(_PAPER)),
    ),
    Case(
        key="rider",
        unit="m/s",
        expected=lambda: 2.261,
        measured=_start_m_s,
        # The paper's greatest speed comes a little before its rider lets go.
        tolerance=1.5e-2,
        sources=(_RIDER,),
        setting=dict(asdict(_PAPER)),
    ),
    Case(
        key="kept",
        unit="kg·m²/s",
        expected=lambda: _I * 2.3 / _BEHIND + _M * (_BEHIND + _AHEAD) * 2.3 * _AHEAD / _BEHIND,
        measured=_about_the_tail,
        tolerance=1e-9,
        sources=(_KEPT, _BOARD, _SHAPE),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="level",
        unit="m",
        expected=_level_in_steps,
        measured=lambda: engine.figures(_PAGE).level_m or 0.0,
        # The steps' own error.
        tolerance=1e-3,
        sources=(_FRICTION, _LAW, _BOARD, _SHAPE),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
