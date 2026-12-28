"""A face with its eyes and mouth turned over (the page ``upsidedownface``): upside down it looks all right, upright it gives
one a fright. P. Thompson showed it in 1980 with a photograph of Margaret Thatcher (*Perception* 9, 483–484), and it goes by
her name.

**What was measured.** F. Stürzel, L. Spillmann, *Perception* 29 (2000) 937–942 (10.1068/p2888): three such photographs turned
for eighteen people; the expression tipped between 94 and 100° from upright (:data:`TIPPING_2000_DEG`), and on the way to
upright and back about 15° apart (:data:`OVERLAP_2000_DEG`). M. B. Lewis, *Perception* 32 (2003) 1415–1421 (10.1068/p5089):
about 72° (:data:`TIPPING_2003_DEG`), the same from 6 to 75 years. Of these two only the abstracts could be read. L. Psalta and
others, *Journal of Vision* 14(12):9 (2014, 10.1167/14.12.9): twelve people a trial, pairs of one face for 0.8 s, "identical or
different?" (:data:`RIGHT_2014_PCT`).

**The model.** The expression tips at ``centre − overlap/2`` on the way to upright and at ``centre + overlap/2`` on the way back.
That the later tipping lies on the far side both ways, so that the old impression holds on, is this page's reading of "overlap".
Whoever presses a button presses late: a face turning at ``v`` has gone ``v·τ`` further, both ways the wrong way apart, so the
marks lie ``overlap + 2·v·τ`` apart while their middle stays (:func:`figures`). The delay ``τ`` is a choice of this page.
:func:`read_marks` reads a visitor's own marks, :func:`told_apart` takes the false alarms out of the percentages of 2014.

**Left out:** why the brain does it, which is disputed; the gradual change that reaction times show (Lewis 2001); how strongly
this drawn face works against a photograph, which nobody has measured.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: Between these angles from upright lay the mean tipping of the three faces of 2000, degrees.
TIPPING_2000_DEG = (94.0, 100.0)
#: So far apart were the two ways' tippings there, degrees.
OVERLAP_2000_DEG = 15.0
#: The mean tipping of 2003, degrees.
TIPPING_2003_DEG = 72.0
#: Right answers of 2014, per cent, for the whole face, the eyes alone and the mouth alone: upright a changed beside an
#: unchanged one and twice the unchanged one, then both upside down.
RIGHT_2014_PCT = ((83.7, 94.6, 14.8, 93.4), (87.2, 95.4, 40.1, 87.7), (87.2, 93.5, 47.9, 94.5))
#: From so many marks each way on the page says how sure the difference is.
FEWEST = 3


def _check(value: float, low: float, high: float, says: str) -> None:
    if not (math.isfinite(value) and low <= value <= high):
        raise ValueError(says)


@dataclass(frozen=True, slots=True)
class Turning:
    """Where the expression tips, how far apart on the two ways, how fast the face turns and how late the hand is."""

    centre_deg: float = 97.0
    overlap_deg: float = OVERLAP_2000_DEG
    speed_deg_s: float = 12.0
    delay_s: float = 0.4

    def __post_init__(self) -> None:
        _check(self.centre_deg, 60, 120, "the middle of the tipping is 60 to 120 degrees")
        _check(self.overlap_deg, 0, 40, "the two ways lie 0 to 40 degrees apart")
        _check(self.speed_deg_s, 4, 30, "the face turns at 4 to 30 degrees a second")
        _check(self.delay_s, 0, 1, "the hand is 0 to 1 s late")


@dataclass(frozen=True, slots=True)
class TurningFigures:
    """The angles at which the expression tips, those at which the hand marks it, and what of their distance is the hand's."""

    tips_toward_deg: float
    tips_away_deg: float
    marked_toward_deg: float
    marked_away_deg: float
    marked_overlap_deg: float
    hand_deg: float
    sweep_s: float


@dataclass(frozen=True, slots=True)
class Reading:
    """A visitor's marks: the mean each way, their middle, how far apart, and that distance's standard error, ``None`` for
    fewer than :data:`FEWEST` marks each way."""

    toward_deg: float
    away_deg: float
    centre_deg: float
    overlap_deg: float
    error_deg: float | None


def figures(t: Turning) -> TurningFigures:
    """The page's numbers for ``t``."""
    toward, away = t.centre_deg - t.overlap_deg / 2, t.centre_deg + t.overlap_deg / 2
    late = t.speed_deg_s * t.delay_s
    return TurningFigures(
        tips_toward_deg=toward,
        tips_away_deg=away,
        marked_toward_deg=toward - late,
        marked_away_deg=away + late,
        marked_overlap_deg=t.overlap_deg + 2 * late,
        hand_deg=2 * late,
        sweep_s=180 / t.speed_deg_s,
    )


def parts_deg(face_deg: float) -> float:
    """How far from upright the turned-over eyes and mouth stand while the face stands ``face_deg`` from upright."""
    _check(face_deg, 0, 180, "the face stands 0 to 180 degrees from upright")
    return 180 - face_deg


def _mean(marks: Sequence[float]) -> float:
    return sum(marks) / len(marks)


def _error2(marks: Sequence[float]) -> float:
    """The square of the mean's standard error."""
    mean = _mean(marks)
    return sum((mark - mean) ** 2 for mark in marks) / (len(marks) - 1) / len(marks)


def read_marks(toward: Sequence[float], away: Sequence[float]) -> Reading:
    """What the marks on the way to upright and on the way back say."""
    if not toward or not away:
        raise ValueError("it takes a mark on each way")
    for mark in (*toward, *away):
        _check(mark, 0, 180, "a mark lies at 0 to 180 degrees")
    near, far = _mean(toward), _mean(away)
    sure = min(len(toward), len(away)) >= FEWEST
    return Reading(
        toward_deg=near,
        away_deg=far,
        centre_deg=(near + far) / 2,
        overlap_deg=far - near,
        error_deg=math.sqrt(_error2(toward) + _error2(away)) if sure else None,
    )


def told_apart(changed_pct: float, same_pct: float) -> float:
    """Of a hundred changed pairs those really told apart, if the others are called "different" as often as an unchanged pair
    is: ``changed_pct`` of the changed and ``same_pct`` of the unchanged pairs were answered rightly."""
    _check(changed_pct, 0, 100, "right answers are 0 to 100 per cent")
    if not (math.isfinite(same_pct) and 0 < same_pct <= 100):
        raise ValueError("right answers to unchanged pairs are more than 0 and at most 100 per cent")
    return 100 * (1 - (100 - changed_pct) / same_pct)
