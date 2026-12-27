"""Eleven dots, one person (the page ``pointwalker``): a walker of whom nothing is to be seen but his joints.

Gunnar Johansson filmed people in the dark with lights at their joints (1973). The page draws such a walker from sines, as
J. E. Cutting's program of 1978 did; neither paper was open to read, so the angles come from other sources, named here.

**The walker** (:func:`pose`), from the side, facing right, on a treadmill, lengths in body heights. Eleven dots, as Lange and
Lappe's: head, elbows, wrists, knees, ankles, the middle between the shoulders and the middle between the hips. ``p`` is the
share of the gait cycle since the leg's heel touched down; the other leg is half a cycle behind.

* hip ``10° + 20°·cos 2πp``: 30° forward as the heel touches, 10° back half a cycle later (Wikipedia, "Lower-limb walking
  pattern": about 30 and 10);
* knee ``21° + 25°·cos 2π(p − 0.72) + 14°·cos 4π(p − 0.72)``: 60° in the swing and 10° in the stance (the same source: about 60, and
  10 to 15). The share 0.72 and the split between the two cosines are chosen;
* shoulder ``4.5° + 12.2°·cos``, elbow ``13.4° + 14°·cos``, with the opposite leg: from 7.7° back to 16.7° forward, from −0.6° to 27.4°,
  the mean peaks of 36 healthy adults (Journal of NeuroEngineering and Rehabilitation 2019, PMC6935151).

The trunk stands upright and is stiff. The hips rise and sink twice a cycle, ``0.532 − 0.014·cos 4πp``: 5 cm for a person of
1.75 m, highest as the legs pass each other. Both numbers are chosen; the lowest an ankle gets is then the height of a standing foot.

**What moving tells** (:func:`pairs_left`). Two joints on one bone keep their distance, from the side as well, since the limbs
swing in the plane one looks at. Of any two dots the eye could join, the page counts those whose distance has changed by no
more than :data:`GIVE` since the start. On a still picture that is every pair; over a cycle it is the pairs on one bone or
on the trunk. This count is the page's own, **not a model of seeing**.

**Upside down** is a mirror image: every distance stays, only the ankles' loops turn the other way (:func:`turn`).
**Scattered** (:func:`places`) leaves every dot its own motion and moves its path elsewhere (Mulberry32's draws).

**What it leaves out**: the head's nodding, the trunk's and the hips' twist, arms and legs swinging out of the plane, the body hiding its far side's lights.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.stroop_effect import draw

#: Lengths in body heights: shank, thigh, trunk, neck, head, upper arm, forearm.
SHANK = 0.246
THIGH = 0.245
TRUNK = 0.288
NECK = 0.052
HEAD = 0.130
UPPER_ARM = 0.186
FOREARM = 0.146
#: The joints' angles, degrees: the middle and what the cosines add.
HIP_DEG = (10.0, 20.0)
KNEE_DEG = (21.0, 25.0, 14.0)
SHOULDER_DEG = (4.5, 12.2)
ELBOW_DEG = (13.4, 14.0)
#: The hips over the ground: the middle, and how far they rise and sink from it, body heights.
HIPS_UP = (0.532, 0.014)
#: Where in the cycle the knee is bent most.
KNEE_AT = 0.72
#: Where in the cycle the page starts: the legs pass each other.
START_AT = 0.25
#: The bounds and the start of a cycle's length, seconds.
CYCLE_S = (0.6, 3.0)
#: How much a distance may change and still count as kept, body heights.
GIVE = 0.002
#: Steps a cycle is looked at in.
STEPS = 200
#: How long a look is that is enough to see somebody, seconds.
LOOK_S = 0.2
#: Where the scattered paths' middles come to lie, body heights: to the side, and in height.
SCATTER_X = 0.3
SCATTER_Y = (0.08, 0.92)
MOST_SEEDS = 9999

Point = tuple[float, float]
Dots = Literal["all", "inner", "ends", "ankles"]

#: The dots in the order of :func:`pose`: 0 head, 1 shoulders, 2 and 3 elbow and wrist of one arm, 4 and 5 of the other,
#: 6 hips, 7 and 8 knee and ankle of one leg, 9 and 10 of the other. Which of them each choice shows.
CHOICES: dict[str, tuple[int, ...]] = {
    "all": tuple(range(11)),
    "inner": (0, 1, 2, 4, 6, 7, 9),
    "ends": (3, 5, 8, 10),
    "ankles": (8, 10),
}


@dataclass(frozen=True)
class Show:
    #: Which dots are lit.
    dots: Dots = "all"
    upside_down: bool = False
    scattered: bool = False
    #: Which scattering.
    seed: int = 7
    #: A gait cycle, two steps, in seconds.
    cycle_s: float = 1.0

    def __post_init__(self) -> None:
        if self.dots not in CHOICES:
            raise ValueError("the dots are all, inner, ends or ankles")
        if not (isinstance(self.seed, int) and 1 <= self.seed <= MOST_SEEDS):
            raise ValueError("the scattering is a whole number from 1 to 9999")
        if not (math.isfinite(self.cycle_s) and CYCLE_S[0] <= self.cycle_s <= CYCLE_S[1]):
            raise ValueError("a gait cycle takes 0.6 to 3 seconds")


def _hang(top: Point, length: float, forward_deg: float) -> Point:
    """The lower end of a limb that hangs from ``top``, turned forward by ``forward_deg``."""
    angle = math.radians(forward_deg)
    return top[0] + length * math.sin(angle), top[1] - length * math.cos(angle)


def _leg(hips: Point, p: float) -> tuple[Point, Point]:
    """Knee and ankle of a leg whose heel touched down ``p`` of a cycle ago."""
    hip = HIP_DEG[0] + HIP_DEG[1] * math.cos(2 * math.pi * p)
    since = 2 * math.pi * (p - KNEE_AT)
    bend = KNEE_DEG[0] + KNEE_DEG[1] * math.cos(since) + KNEE_DEG[2] * math.cos(2 * since)
    knee = _hang(hips, THIGH, hip)
    return knee, _hang(knee, SHANK, hip - bend)


def _arm(shoulders: Point, p: float) -> tuple[Point, Point]:
    """Elbow and wrist of the arm that swings with the leg whose heel touched down ``p`` of a cycle ago."""
    swing = math.cos(2 * math.pi * p)
    lift = SHOULDER_DEG[0] + SHOULDER_DEG[1] * swing
    elbow = _hang(shoulders, UPPER_ARM, lift)
    return elbow, _hang(elbow, FOREARM, lift + ELBOW_DEG[0] + ELBOW_DEG[1] * swing)


def pose(p: float) -> tuple[Point, ...]:
    """The eleven dots, the first leg ``p`` of a cycle after its heel touched down; body heights, forward and up."""
    if not math.isfinite(p):
        raise ValueError("the share of the cycle is a number")
    hips = (0.0, HIPS_UP[0] - HIPS_UP[1] * math.cos(4 * math.pi * p))
    shoulders = (0.0, hips[1] + TRUNK)
    head = (0.0, shoulders[1] + NECK + HEAD / 2)
    # The first arm is on the first leg's side and swings with the other one.
    arms = (*_arm(shoulders, p + 0.5), *_arm(shoulders, p))
    return head, shoulders, *arms, hips, *_leg(hips, p), *_leg(hips, p + 0.5)


def _cycle() -> list[tuple[Point, ...]]:
    return [pose(START_AT + k / STEPS) for k in range(STEPS)]


def shifts(show: Show) -> tuple[Point, ...]:
    """How far each of the eleven paths is moved: nowhere, or, scattered, its middle to a place drawn for it."""
    if not show.scattered:
        return ((0.0, 0.0),) * 11
    moved = []
    for dot, path in enumerate(zip(*_cycle(), strict=True)):
        x = SCATTER_X * (2 * draw(show.seed, 2 * dot) - 1)
        y = SCATTER_Y[0] + (SCATTER_Y[1] - SCATTER_Y[0]) * draw(show.seed, 2 * dot + 1)
        moved.append((x - sum(at[0] for at in path) / STEPS, y - sum(at[1] for at in path) / STEPS))
    return tuple(moved)


def places(show: Show, moved: tuple[Point, ...], t_s: float) -> tuple[Point, ...]:
    """Where the lit dots are ``t_s`` after the start, their paths ``moved`` by :func:`shifts`."""
    dots = pose(START_AT + t_s / show.cycle_s)
    out = []
    for i in CHOICES[show.dots]:
        x, y = dots[i][0] + moved[i][0], dots[i][1] + moved[i][1]
        out.append((x, 1 - y if show.upside_down else y))
    return tuple(out)


def pairs_left(show: Show) -> tuple[int, ...]:
    """How many pairs of lit dots have kept their distance since the start, at every step of a cycle (the last one closes it)."""
    moved = shifts(show)
    pairs = list(itertools.combinations(range(len(CHOICES[show.dots])), 2))
    low, high = [math.inf] * len(pairs), [0.0] * len(pairs)
    left = []
    for k in range(STEPS + 1):
        at = places(show, moved, show.cycle_s * k / STEPS)
        for n, (a, b) in enumerate(pairs):
            apart = math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1])
            low[n], high[n] = min(low[n], apart), max(high[n], apart)
        left.append(sum(h - w <= GIVE for w, h in zip(low, high, strict=True)))
    return tuple(left)


def turn(show: Show) -> int:
    """Which way the ankles go round: 1 clockwise, −1 the other way, 0 where no ankle is lit. By the area their loop goes round."""
    if 8 not in CHOICES[show.dots]:
        return 0
    loop = [at[8] for at in _cycle()]
    twice = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1], strict=True))
    clockwise = twice < 0
    return 1 if clockwise != show.upside_down else -1


@dataclass(frozen=True)
class PointwalkerFigures:
    #: How many dots are lit, and how many pairs they make.
    dots: int
    pairs: int
    #: The pairs that have kept their distance after a look of :data:`LOOK_S`, and after a whole cycle.
    after_look: int
    after_cycle: int
    #: The ankles' way round: 1 clockwise, −1 the other way, 0 without ankles.
    turn: int


def figures(show: Show) -> PointwalkerFigures:
    """The page's numbers for what is shown."""
    left = pairs_left(show)
    dots = len(CHOICES[show.dots])
    return PointwalkerFigures(
        dots=dots,
        pairs=dots * (dots - 1) // 2,
        after_look=left[min(STEPS, math.floor(STEPS * LOOK_S / show.cycle_s + 1e-9))],
        after_cycle=left[STEPS],
        turn=turn(show),
    )
