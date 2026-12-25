"""The flash that lags (the page ``flashlag``): a bar goes by, a flash shines beside it, and the bar seems ahead.

D. M. MacKay described it in 1958, R. Nijhawan in 1994; ever since, people have argued over why. The page lets the
reader measure his own lag and sets three explanations beside it, for a bar that goes on after the flash and for one that
stops, turns or only begins.

**The way** (:func:`way_ms`). Everything is told in time: the bar's place is where it would be at that many milliseconds'
going, naught where it is when the flash shines. A distance is that time times the speed.

**Three explanations** (:func:`expected`), each with one number, the lag ``T``, chosen so that all three say ``T`` when the
bar goes on:

* *foreseen* (motion extrapolation, Nijhawan 1994): the bar is seen where it would be ``T`` later by the motion **before**
  the flash. Whatever comes afterwards changes nothing; with no motion before there is nothing to carry on.
* *sooner* (latency difference): the flash takes ``T`` longer to be seen than the moving bar, so it is compared with the
  bar's true place ``T`` later. A bar that only appears with the flash is itself new and takes as long as the flash
  (Eagleman and Sejnowski's argument, 2000), so there is no lag.
* *averaged* (postdiction, Eagleman and Sejnowski, *Science* 287, 2036): what is seen at the flash is worked out from the
  places in a window **after** it. They give the window as some 80 ms and call it "consistent with a temporally weighted
  spatial averaging"; here every moment of the window counts alike, this module's own simplification, so the window is
  ``2T`` long.

**The measured side** (:data:`MEASURED_DEG`). Five people, a ring going round at 360° a second: 5.39° when it goes on,
−0.36° when it stops, −6.47° when it turns. In time that is only 15 ms. Other displays give far more: 60 ms (Hine, White
and Chappell 2003), 69 ms (eleven people, bars at 18° a second). The size hangs on the display and on the
person, and the page says so.

**The reader's run** (:func:`course`). A staircase: the flash is put ahead of the bar by a lead; "the flash was behind"
raises the lead, "the flash was ahead" lowers it, in steps of 40, then 20 ms, and the mean of the last six turning points
is the lag. :func:`answers` lets the model answer in the reader's place: an impression scatters by ``σ``, so it says
"behind" with the chance ``Φ((T − s)/σ)``.

**What it leaves out.** Newer accounts that weigh a foreseen place by how sure the eye is of it (Khoei, Masson and
Perrinet 2017), which give no lag at the stop either; sampling in moments; attention; the flash's brightness and length;
how far from the middle of the gaze it all happens; that an eye which
follows the bar has no lag (Nijhawan 2001, abstract). Nobody has
settled which explanation holds, or whether several do.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.crowd_guess import normal_cdf
from staunlabor.domain.experiments.random_walk import uniforms

#: What the bar does after the flash.
AFTERS = ("on", "stops", "turns", "starts")
#: The bounds: the speed, percent of the picture's width a second; the lag, the moment of the change and the scatter, ms.
SPEEDS = (10.0, 40.0)
LAGS_MS = (0.0, 120.0)
CHANGES_MS = (0.0, 200.0)
SCATTERS_MS = (5.0, 100.0)

#: Before the flash the bar goes for a second, afterwards for seven tenths; one flash a pass.
LEAD_IN_MS = 1000.0
AFTER_MS = 700.0
#: So short that a screen with 60 pictures a second shows the flash in one of them.
FLASH_MS = 10.0
#: How far from the picture's middle a pass may flash, percent of its width.
OFF_MIDDLE = 5.0
GOLDEN = (math.sqrt(5) - 1) / 2

#: Eagleman and Sejnowski (2000), figure 1A: the ring's speed, ° a second, and where the flash had to stand to seem level.
RING_DEG_S = 360.0
MEASURED_DEG = {"on": 5.39, "stops": -0.36, "turns": -6.47}
#: The lags others measured, ms: this ring's (rounded), Hine, White and Chappell's (2003, abstract) and Wang, Reynaud and
#: Hess's (2021, table 2, eyes with normal sight, full contrast, the dominant eye).
SEEN_LAGS_MS = (15.0, 60.0, 68.9)

#: The staircase: the steps until the first turning point and after it, the turning points it ends with and how many of
#: them count, the leads' ends.
FIRST_STEP_MS = 40.0
STEP_MS = 20.0
TURNS = 8
COUNTED = 6
LEADS_MS = (-160.0, 200.0)
#: How far one run's result lies from the next's, for the page's scatter (counted by the tests): nearer to naught than
#: this a single run does not tell from level.
RUN_SCATTER_MS = 15.0
#: The most answers of the model, should they never turn.
MOST_ANSWERS = 60


@dataclass(frozen=True)
class Pass:
    #: v: how fast the bar goes, percent of the picture's width a second.
    speed_pct_s: float = 40.0
    #: One of :data:`AFTERS`.
    after: str = "on"
    #: t_c: how long after the flash the bar stops or turns; without meaning for the other two.
    change_ms: float = 0.0
    #: T: the one number of every explanation.
    lag_ms: float = 40.0
    #: σ: how far one impression lies beside the next.
    scatter_ms: float = 40.0

    def __post_init__(self) -> None:
        if self.after not in AFTERS:
            raise ValueError(f"after the flash the bar is one of {', '.join(AFTERS)}")
        for name, value, (low, high) in (
            ("the bar goes", self.speed_pct_s, SPEEDS),
            ("the lag is", self.lag_ms, LAGS_MS),
            ("the bar stops or turns", self.change_ms, CHANGES_MS),
            ("an impression scatters by", self.scatter_ms, SCATTERS_MS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g}")


def off_middle_pct(index: int) -> float:
    """How far from the picture's middle the pass ``index`` flashes, percent of its width: steps of the golden ratio, so
    that the place never comes to be known beforehand and yet every run shows the same."""
    if index < 0:
        raise ValueError("the passes count from 0")
    return OFF_MIDDLE * (2 * ((index * GOLDEN) % 1) - 1)


def way_ms(p: Pass, t_ms: float) -> float | None:
    """The bar's place ``t_ms`` after the flash, in milliseconds' going; None while it is not there yet."""
    if not math.isfinite(t_ms):
        raise ValueError("the time is a number")
    if p.after == "starts" and t_ms < 0:
        return None
    if p.after in ("on", "starts") or t_ms <= p.change_ms:
        return t_ms
    return p.change_ms if p.after == "stops" else 2 * p.change_ms - t_ms


def _mean_way(p: Pass, window_ms: float) -> float:
    """The mean of :func:`way_ms` over ``window_ms`` after the flash."""
    if p.after in ("on", "starts") or p.change_ms >= window_ms:
        return window_ms / 2
    c, h = p.change_ms, window_ms
    # A stop: c²/2 on the way, then c for the rest. A turn: what is gone back comes off.
    stopped = (c * c / 2 + c * (h - c)) / h
    return stopped if p.after == "stops" else stopped - (h - c) ** 2 / (2 * h)


@dataclass(frozen=True)
class Expected:
    """By how much the bar seems ahead of the flash, ms; below naught behind it."""

    foreseen: float
    sooner: float
    averaged: float


def expected(p: Pass) -> Expected:
    if p.after == "starts":
        return Expected(foreseen=0.0, sooner=0.0, averaged=_mean_way(p, 2 * p.lag_ms))
    return Expected(
        foreseen=p.lag_ms,
        sooner=way_ms(p, p.lag_ms) or 0.0,
        averaged=_mean_way(p, 2 * p.lag_ms),
    )


def measured_ms(after: str) -> float | None:
    """Eagleman and Sejnowski's figure for this bar, in time; None for the one that starts, given only in a drawing."""
    if after not in AFTERS:
        raise ValueError(f"after the flash the bar is one of {', '.join(AFTERS)}")
    degrees = MEASURED_DEG.get(after)
    return None if degrees is None else 1000 * degrees / RING_DEG_S


def chance_behind(lag_ms: float, lead_ms: float, scatter_ms: float) -> float:
    """``Φ((T − s)/σ)``: how often the flash, set ``s`` ahead, is still called behind."""
    return normal_cdf((lag_ms - lead_ms) / scatter_ms)


@dataclass(frozen=True)
class Course:
    #: The lead of every pass answered.
    leads_ms: tuple[float, ...]
    #: The lead of the pass that comes next.
    next_ms: float
    #: The leads at which the answers turned.
    turns_ms: tuple[float, ...]
    #: The mean of the last of them; None before the end.
    found_ms: float | None


def course(behind: Sequence[bool]) -> Course:
    """The staircase after these answers, True for "the flash was behind"."""
    lead, leads, turns = 0.0, [], []
    for i, answer in enumerate(behind):
        if len(turns) == TURNS:
            raise ValueError("the staircase has ended")
        leads.append(lead)
        if i > 0 and answer != behind[i - 1]:
            turns.append(lead)
        step = STEP_MS if turns else FIRST_STEP_MS
        lead = min(LEADS_MS[1], max(LEADS_MS[0], lead + (step if answer else -step)))
    done = len(turns) == TURNS
    return Course(tuple(leads), lead, tuple(turns), sum(turns[-COUNTED:]) / COUNTED if done else None)


def answers(lag_ms: float, scatter_ms: float, seed: int) -> tuple[bool, ...]:
    """The model in the reader's place, until the staircase ends."""
    said: list[bool] = []
    for draw in uniforms(seed, MOST_ANSWERS):
        now = course(said)
        if now.found_ms is not None:
            break
        said.append(draw < chance_behind(lag_ms, now.next_ms, scatter_ms))
    return tuple(said)


@dataclass(frozen=True)
class FlashlagFigures:
    #: The three explanations' answers, ms.
    expected: Expected
    #: The same as ways, percent of the picture's width.
    foreseen_pct: float
    sooner_pct: float
    averaged_pct: float
    #: How long the averaging looks on after the flash.
    window_ms: float
    #: The turn's moment at which the averaging sees no lag, ``2T·(1 − 1/√2)``.
    level_ms: float
    #: How often of a hundred the flash is called behind when it is level.
    behind_level: float


def figures(p: Pass) -> FlashlagFigures:
    e = expected(p)
    per_ms = p.speed_pct_s / 1000
    return FlashlagFigures(
        expected=e,
        foreseen_pct=e.foreseen * per_ms,
        sooner_pct=e.sooner * per_ms,
        averaged_pct=e.averaged * per_ms,
        window_ms=2 * p.lag_ms,
        level_ms=2 * p.lag_ms * (1 - math.sqrt(0.5)),
        behind_level=chance_behind(e.averaged, 0.0, p.scatter_ms),
    )
