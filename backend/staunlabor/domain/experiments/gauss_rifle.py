"""One ball in, a much faster one out (the page ``gaussgun``): a steel ball rolls against a magnet with steel balls behind it, and the
last of them shoots off.

The model is that of A. Chemin, P. Besserve, A. Caussarieu, N. Taberlet and N. Plihon, "Magnetic Cannon: the physics of the Gauss
rifle", American Journal of Physics 85, 495 (2017), read in the authors' copy (hal-02408779). A magnet as large as the balls lies on a
rail, held just firmly enough; ``n`` balls touch it in front, where the ball comes from, and ``m`` behind.

* **In.** The magnet draws the ball in and gives it the energy ``U_n`` they measured with ``n`` balls between (:data:`WELL_MJ`, 72, 7.2
  and 1.4 mJ for 0, 1 and 2). Beyond two balls they only call it negligible; here each further ball takes it down by the same factor as
  the second did (assumed). On the way the energy goes with one over the distance to the sixth, as their force on a ball goes with the
  seventh power; for ``n`` of 1 and more that shape is assumed.
* **Through.** Of the blow's energy the share ``η = η₀ − 0.024·(n + m + 1)`` reaches the last ball: ``η₀`` is 0.95 for a row of steel
  alone and 0.61 with a magnet in it (their fits, the first up to ten balls, the second from one row of seven).
* **Out.** The last ball climbs out of the magnet's pull with ``m − 1`` balls between and pays ``U_{m−1}`` for it, their equation 7:
  ``K_out = η·(K_in + U_n) − U_{m−1}``. Where that is not above naught, it stays.
* **Again.** The ball that came in sticks: the row has then one more in front and one fewer behind. Setting it back by hand takes
  ``U_n − U_{m−1}`` (derived: the magnetic energy the shot used).
* **In a row.** Fed into a second, equal row, the ball goes on by the same equation (their equation 8) and settles at their equation 9.

Left out: friction, air and rolling (they find the first two negligible and the third small), the blow's time in the row (drawn as an
instant; their five steel balls take about a ten-thousandth of a second), a second ball that comes loose, and the magnet's sliding.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Their balls: 28 g, 9.5 mm in radius; the magnet is as large.
BALL_KG = 0.028
RADIUS_M = 0.0095
#: The energy the magnet gives a ball that comes up to it with 0, 1 and 2 steel balls between, from their force measurements, in mJ.
WELL_MJ = (72.0, 7.2, 1.4)
#: The share of a blow's energy that reaches the last ball: η₀ with and without a magnet, and what each ball of the row takes off.
YIELD_MAGNET = 0.61
YIELD_STEEL = 0.95
YIELD_A_BALL = 0.024
#: The most balls beside the middle one (their rows had up to ten), and the pushes the page offers, in m/s.
MOST_BALLS = 9
PUSH_M_S = (0.05, 1.0)
#: The film: the ball sets out this far short of the row and the last one is followed this far, a point every two millimetres.
RUN_M = 0.05
AWAY_M = 0.18
STEP_M = 0.002
#: Rows one after another, each fed with the ball of the one before.
STAGES = 10


@dataclass(frozen=True)
class Setup:
    #: n and m: steel balls that touch the middle one in front, where the ball comes from, and behind.
    front: int = 0
    behind: int = 3
    #: How fast the ball is sent off, far from the row.
    push_m_s: float = 0.1
    #: What lies in the middle: "magnet", or "steel" for a row without one.
    middle: str = "magnet"

    def __post_init__(self) -> None:
        for count, least in ((self.front, 0), (self.behind, 1)):
            if isinstance(count, bool) or not isinstance(count, int) or count < least:
                raise ValueError("whole balls: naught or more in front, at least one behind")
        if self.front + self.behind > MOST_BALLS:
            raise ValueError(f"at most {MOST_BALLS} balls beside the middle one")
        if not PUSH_M_S[0] <= self.push_m_s <= PUSH_M_S[1]:
            raise ValueError("the ball is sent off at 0.05 to 1 m/s")
        if self.middle not in ("magnet", "steel"):
            raise ValueError("a magnet or a steel ball lies in the middle")


@dataclass(frozen=True)
class GaussgunFigures:
    #: The energy the ball is sent off with, what the magnet adds, what gets lost in the row, what reaches the last ball, what that one
    #: pays to break away, and what is left to it (below naught: it stays), in mJ.
    push_mj: float
    pulled_mj: float
    lost_mj: float
    passed_mj: float
    leave_mj: float
    out_mj: float
    #: η, the share that reaches the last ball.
    share: float
    #: How fast the ball strikes, and how hard the magnet pulls at it then.
    impact_m_s: float
    pull_n: float
    #: Whether the last ball flies, how fast, and how many times as fast as the one sent in.
    fires: bool
    exit_m_s: float
    times: float
    #: What the hand puts in to set the row back.
    reset_mj: float
    #: The ball's speed after one, two … ten such rows, and where that settles; naught once no ball flies.
    stages_m_s: tuple[float, ...]
    settles_m_s: float


@dataclass(frozen=True)
class Film:
    """The ball's way in and the last ball's way out, each point as time in s, distance from the row in m, speed in m/s."""

    coming: tuple[tuple[float, float, float], ...]
    leaving: tuple[tuple[float, float, float], ...]


def _well_mj(setup: Setup, between: int) -> float:
    """``U_k``: what the magnet gives a ball that comes up with ``between`` balls between, and takes from one that leaves."""
    if setup.middle == "steel":
        return 0.0
    last = len(WELL_MJ) - 1
    if between <= last:
        return WELL_MJ[between]
    return WELL_MJ[last] * (WELL_MJ[last] / WELL_MJ[last - 1]) ** (between - last)


def _speed(energy_mj: float) -> float:
    """``v = √(2K/M)``, naught for an energy not above naught."""
    return math.sqrt(2 * max(0.0, energy_mj) / 1000 / BALL_KG)


def _touching_m(between: int) -> float:
    """From the magnet's middle to that of a ball with ``between`` balls between: ``2R·(k + 1)``."""
    return 2 * RADIUS_M * (between + 1)


def figures(setup: Setup) -> GaussgunFigures:
    """The page's numbers for one ball sent at ``setup``."""
    push = 1000 * BALL_KG * setup.push_m_s**2 / 2
    pulled, leave = _well_mj(setup, setup.front), _well_mj(setup, setup.behind - 1)
    best = YIELD_MAGNET if setup.middle == "magnet" else YIELD_STEEL
    share = best - YIELD_A_BALL * (setup.front + setup.behind + 1)
    passed = share * (push + pulled)
    out = passed - leave
    stages, energy = [], push
    for _ in range(STAGES):
        energy = max(0.0, share * (energy + pulled) - leave) if energy > 0 else 0.0
        stages.append(_speed(energy))
    return GaussgunFigures(
        push_mj=push,
        pulled_mj=pulled,
        lost_mj=push + pulled - passed,
        passed_mj=passed,
        leave_mj=leave,
        out_mj=out,
        share=share,
        impact_m_s=_speed(push + pulled),
        pull_n=6 * pulled / 1000 / _touching_m(setup.front),
        fires=out > 0,
        exit_m_s=_speed(out),
        times=_speed(out) / setup.push_m_s,
        reset_mj=pulled - leave if out > 0 else pulled,
        stages_m_s=tuple(stages),
        settles_m_s=_speed((share * pulled - leave) / (1 - share)),
    )


def _way(
    energy_mj: float, well_mj: float, touching_m: float, gaps_m: list[float]
) -> tuple[tuple[float, float, float], ...]:
    """A ball with ``energy_mj`` far from the magnet, through ``gaps_m``: ``v = √(2(K + U·(x₀/x)⁶)/M)``, and the time as the sum of
    ``Δx·(1/v + 1/v')/2``."""
    points: list[tuple[float, float, float]] = []
    for gap in gaps_m:
        speed = _speed(energy_mj + well_mj * (touching_m / (touching_m + gap)) ** 6)
        time = 0.0
        if points:
            before, at, was = points[-1]
            time = before + abs(gap - at) * (1 / speed + 1 / was) / 2
        points.append((time, gap, speed))
    return tuple(points)


def film(setup: Setup) -> Film:
    """The two ways the page draws; the way out is empty where no ball flies."""
    f = figures(setup)
    gaps = [k * STEP_M for k in range(round(AWAY_M / STEP_M) + 1)]
    run = gaps[: round(RUN_M / STEP_M) + 1]
    return Film(
        coming=_way(f.push_mj, f.pulled_mj, _touching_m(setup.front), run[::-1]),
        leaving=_way(f.out_mj, f.leave_mj, _touching_m(setup.behind - 1), gaps) if f.fires else (),
    )
