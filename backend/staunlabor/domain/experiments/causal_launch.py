"""Did it push (the page ``causality``): a blue ball runs up to a red one and stops, the red one sets off, after a wait and at an angle. How many
people say that the blue ball made the red one move, and at which wait does it tip over?

**The judgements** (:data:`JUDGED`) are a study's: A. J. Woods, M. Lehet, A. Chatterjee, "Context Modulates the Contribution of Time and Space in
Causal Inference", Frontiers in Psychology 3:371 (2012), Table 2. Three groups of sixteen students saw the same films, seven waits by seven angles;
in the first group 2 % of all films were direct pushes (no wait, no angle), in the second 25 %, in the third 75 %. The balls' speed, way and size
(:data:`SPEED_CM_S`, :data:`WAY_CM`, :data:`BALL_CM`) are the study's too.

**The model** is a psychometric function: the log-odds of "it pushed" fall evenly with the wait and with the angle, above a floor of people who say
"pushed" whatever they see. Its four numbers a group (:data:`FITS`) are fitted here to the 49 percentages of that group by the greatest likelihood
(the unit test fits them again). The study itself fitted another model, with random effects for every person and with interactions; the fit is this
page's own, and it misses the single percentages by seven to ten points in the root mean square.

**The film** (:func:`places`) is kinematics: no force is computed. What momentum would ask for is in :class:`Figures`: how far the red ball lags
behind one that set off at the touch, and how much momentum is lacking after the touch if both balls weigh the same.

**The reader's own limit** (:func:`own_limit`) is the wait that contradicts the fewest of his answers. Some wait always does, for answers by coin toss
too, so a limit counts only where tosses would fit one as well in at most one run of ten (:data:`GUESSED_MOST`): for the page's 21 answers from 16 on.

Left out: a gap between the balls, other speeds, sound, the order of the films, how much single people differ, and what else is seen (that the
red ball sticks to the blue one for a moment).
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The study's balls: speed, cm/s, the way each runs and its width, cm.
SPEED_CM_S = 9.0
WAY_CM = 4.5
BALL_CM = 1.5

#: The study's waits after the touch, ms, and its angles between the two ways, degrees.
WAITS_MS = (0.0, 33.0, 67.0, 100.0, 133.0, 200.0, 267.0)
ANGLES_DEG = (0.0, 7.5, 15.0, 22.5, 30.0, 45.0, 60.0)
#: The page's bounds: the study's own, the wait rounded up; the model is fitted to nothing beyond.
WAIT_MS = (0.0, 270.0)
ANGLE_DEG = (0.0, 60.0)
#: The three groups, by the share of direct pushes among the films they saw, percent.
GROUPS = (2, 25, 75)

#: Table 2: percent judged "caused" by group, a row for each angle, a column for each wait.
JUDGED: dict[int, tuple[tuple[int, ...], ...]] = {
    2: (
        (94, 91, 91, 78, 53, 50, 47),
        (88, 91, 81, 53, 44, 41, 31),
        (88, 78, 81, 53, 31, 31, 31),
        (84, 78, 63, 50, 38, 19, 28),
        (81, 63, 59, 41, 38, 31, 19),
        (69, 63, 59, 28, 19, 16, 9),
        (63, 63, 56, 28, 19, 13, 9),
    ),
    25: (
        (96, 91, 71, 47, 52, 41, 32),
        (75, 61, 47, 19, 44, 19, 16),
        (61, 56, 41, 22, 25, 13, 9),
        (56, 69, 56, 25, 13, 3, 6),
        (56, 63, 31, 16, 13, 6, 16),
        (47, 31, 34, 13, 10, 9, 3),
        (50, 44, 25, 13, 13, 3, 6),
    ),
    75: (
        (96, 84, 72, 52, 31, 28, 16),
        (63, 75, 47, 32, 28, 16, 3),
        (63, 44, 22, 13, 19, 13, 9),
        (38, 32, 22, 25, 6, 6, 16),
        (48, 31, 6, 6, 13, 17, 13),
        (31, 28, 13, 6, 9, 16, 13),
        (20, 19, 9, 9, 9, 9, 6),
    ),
}

#: A limit is told only if at most this share of coin-toss runs fits its own best limit as well; a convention.
GUESSED_MOST = 0.1


@dataclass(frozen=True)
class Fit:
    """One group's four numbers: the floor (the share that says "pushed" whatever it sees), the log-odds of the others for a direct push, and the
    wait, ms, and the angle, degrees, that each lower them by one."""

    floor: float
    start: float
    wait_ms: float
    angle_deg: float


FITS: dict[int, Fit] = {
    2: Fit(0.157, 2.35, 60.0, 26.7),
    25: Fit(0.061, 1.45, 64.5, 26.8),
    75: Fit(0.112, 1.89, 45.0, 10.4),
}


def _between(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


@dataclass(frozen=True)
class Setup:
    """A film and who judges it: how long the red ball waits after the touch, ms, at which angle to the blue one's way it leaves, degrees, and the
    share of direct pushes among the films the group saw, percent."""

    wait_ms: float = 100.0
    angle_deg: float = 0.0
    group: int = 2

    def __post_init__(self) -> None:
        if not _between(self.wait_ms, WAIT_MS):
            raise ValueError("the red ball waits 0 to 270 ms")
        if not _between(self.angle_deg, ANGLE_DEG):
            raise ValueError("the red ball leaves at 0 to 60 degrees")
        if self.group not in GROUPS:
            raise ValueError("the groups saw 2, 25 or 75 percent direct pushes")


@dataclass(frozen=True)
class Figures:
    #: The model's share that says "it pushed", 0 to 1, and the study's for the same film, where it showed that one.
    share: float
    judged: float | None
    #: The wait at which the model's share is one half, ms; None where it is less even without a wait.
    limit_ms: float | None
    #: How far the red ball is behind one that set off at the touch, cm.
    behind_cm: float
    #: The change of momentum that nothing in the film accounts for, as a share of the blue ball's; both balls weigh the same.
    lacking: float


@dataclass(frozen=True)
class Places:
    """Where the balls' middles are, cm from the middle of the resting red ball: right and up."""

    blue_cm: float
    red_cm: float
    red_up_cm: float


@dataclass(frozen=True)
class OwnLimit:
    """Between which two waits the reader's limit lies, ms (None: below the shortest, or above the longest), how many of his answers fit it,
    in what share of runs answered by coin toss as many would, and whether that is seldom enough to tell a limit at all."""

    above_ms: float | None
    below_ms: float | None
    fitting: int
    guessed: float
    clear: bool


def share(s: Setup) -> float:
    """The model's share that says "it pushed"."""
    fit = FITS[s.group]
    odds = fit.start - s.wait_ms / fit.wait_ms - s.angle_deg / fit.angle_deg
    return fit.floor + (1.0 - fit.floor) / (1.0 + math.exp(-odds))


def _limit_ms(s: Setup) -> float | None:
    fit = FITS[s.group]
    # At one half the share above the floor is (½ − g)/(1 − g), its odds (½ − g)/½.
    limit = fit.wait_ms * (fit.start - s.angle_deg / fit.angle_deg - math.log((0.5 - fit.floor) / 0.5))
    return limit if limit >= 0.0 else None


def _judged(s: Setup) -> float | None:
    if s.wait_ms not in WAITS_MS or s.angle_deg not in ANGLES_DEG:
        return None
    return JUDGED[s.group][ANGLES_DEG.index(s.angle_deg)][WAITS_MS.index(s.wait_ms)] / 100.0


def figures(s: Setup) -> Figures:
    return Figures(
        share=share(s),
        judged=_judged(s),
        limit_ms=_limit_ms(s),
        behind_cm=SPEED_CM_S * s.wait_ms / 1000.0,
        lacking=2.0 * math.sin(math.radians(s.angle_deg) / 2.0),
    )


def film_s(s: Setup) -> float:
    """How long the film runs, s: the blue ball's way, the wait, the red ball's way."""
    return 2.0 * WAY_CM / SPEED_CM_S + s.wait_ms / 1000.0


def places(s: Setup, t: float) -> Places:
    """The film at ``t`` seconds; still before its start and after its end."""
    if not math.isfinite(t):
        raise ValueError("the time is a number")
    blue = min(WAY_CM, max(0.0, SPEED_CM_S * t))
    red = min(WAY_CM, max(0.0, SPEED_CM_S * (t - s.wait_ms / 1000.0) - WAY_CM))
    angle = math.radians(s.angle_deg)
    return Places(blue_cm=blue - WAY_CM - BALL_CM, red_cm=red * math.cos(angle), red_up_cm=red * math.sin(angle))


def _guessed(answers: Sequence[tuple[float, bool]], fitting: int) -> float:
    """In what share of runs a coin tossed for each of these films would leave a best limit that fits at least ``fitting`` answers."""
    # A run so far: how many more pushes than not, and the most that was at any limit passed. The best limit fits the "not" of all plus that most.
    runs = {(0, 0): 1.0}
    for wait in WAITS_MS:
        for _ in range(sum(shown == wait for shown, _ in answers)):
            tossed: dict[tuple[int, int], float] = {}
            for (lead, most), chance in runs.items():
                for to in (lead + 1, lead - 1):
                    tossed[to, most] = tossed.get((to, most), 0.0) + chance / 2
            runs = tossed
        passed: dict[tuple[int, int], float] = {}
        for (lead, most), chance in runs.items():
            passed[lead, max(most, lead)] = passed.get((lead, max(most, lead)), 0.0) + chance
        runs = passed
    return sum(chance for (lead, most), chance in runs.items() if (len(answers) - lead) // 2 + most >= fitting)


def own_limit(answers: Sequence[tuple[float, bool]]) -> OwnLimit:
    """The limit that contradicts the fewest answers (wait in ms, "it pushed"): below it every film would be a push, above it none. Where several
    limits do equally well, the stretch from the lowest to the highest of them. Not ``clear`` where guessing would do as well too often."""
    if not answers or any(wait not in WAITS_MS for wait, _ in answers):
        raise ValueError("answers to the study's waits")
    # Limit number k lies between the waits k − 1 and k: the first k waits push, the others do not.
    against = [sum(pushed != (WAITS_MS.index(wait) < k) for wait, pushed in answers) for k in range(len(WAITS_MS) + 1)]
    fewest = min(against)
    first = against.index(fewest)
    last = len(against) - 1 - against[::-1].index(fewest)
    fitting = len(answers) - fewest
    guessed = _guessed(answers, fitting)
    return OwnLimit(
        above_ms=WAITS_MS[first - 1] if first > 0 else None,
        below_ms=WAITS_MS[last] if last < len(WAITS_MS) else None,
        fitting=fitting,
        guessed=guessed,
        clear=guessed <= GUESSED_MOST,
    )
