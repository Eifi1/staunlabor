"""The speedometer on a bicycle (the page ``bikecomputer``): a magnet on a spoke passes a switch on the fork once a turn,
and from these clicks and one typed-in length a small computer makes a speed.

**The rule** (:func:`moment`). Each click says that the wheel has rolled off its circumference once more. "Speed is calculated
from distance against elapsed time period using the circumference of the wheel and the time it took to make one rotation"
(Wikipedia, "Cyclocomputer"): ``V = C'/T``, with ``C'`` the circumference *entered* and ``T`` the time between two clicks. The
wheel rolls ``C``, so the display is off by the share ``C'/C``, at every speed and in every distance.

**Two ways to use the clicks.** *Timing* them gives ``C'/T`` anew at each click. *Counting* them for a fixed gate time ``G``
gives ``n·C'/G`` with ``n`` a whole number, so the display knows only steps of ``C'/G``: "it is more accurate to measure the time
interval for a predetermined number of occurrences, rather than the number of occurrences within a specified time" where the
counts are few (Wikipedia, "Frequency"). The page's gates, 1, 2 and 5 s, are assumed.

**The silence.** Between two clicks nothing is known. CatEye's Velo 9 gives its current speed as "0.0 (4.0) ~ 199.9 km/h"; that
is read here as: what comes out below 4.0 km/h is shown as naught. So the timing computer waits ``C'/(4 km/h)`` for the next
click, 1.9 s for a road wheel, and then shows naught.

**The ride** (:func:`rolled_m`). Four seconds at an even speed, then the brakes at an even 2 m/s² (assumed) to a standstill,
sixteen seconds in all; the ride was as even before it began. The last click before the start was half a turn earlier.
Everything is a closed form: the times of the clicks come from the way rolled, turned round.

**What it leaves out.** The switch's own bounce, a weak battery, a magnet out of reach, the clock's grain (a wireless sensor
stamps its turns in 1024ths of a second), smoothing over several turns, the leaning and winding of the wheel's track, skidding
with a locked wheel, and how the tyre's circumference changes with pressure and load: the reader enters it. What a certain maker's
computer does between two clicks is mostly not published; the two here are the plain cases.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, NamedTuple

#: The lowest speed the timing computer shows, km/h (CatEye Velo 9).
LOWEST_KMH = 4.0
#: The ride: even for so long, s, then braked at so much, m/s², watched for so long, s.
CRUISE_S = 4.0
BRAKE_MS2 = 2.0
END_S = 16.0
#: Metres a second to kilometres an hour.
KMH = 3.6
#: Two speeds or times nearer than this are one, up to rounding.
SAME = 1e-9

Method = Literal["time", "count"]


@dataclass(frozen=True)
class Setup:
    #: The even speed before the brakes, km/h.
    speed_kmh: float = 20.0
    #: C: what the wheel rolls in one turn, mm; and C': what the computer was told.
    wheel_mm: float = 2105.0
    set_mm: float = 2105.0
    #: Whether the computer times the clicks or counts them, and for how long it counts, s.
    method: Method = "time"
    gate_s: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.speed_kmh) and 3 <= self.speed_kmh <= 40):
            raise ValueError("the bicycle rides at 3 to 40 km/h")
        for mm in (self.wheel_mm, self.set_mm):
            if not (math.isfinite(mm) and 1400 <= mm <= 2400):
                raise ValueError("a wheel rolls 1400 to 2400 mm a turn")
        if self.method not in ("time", "count"):
            raise ValueError("the computer times the clicks or counts them")
        if self.gate_s not in (1, 2, 5):
            raise ValueError("the computer counts for 1, 2 or 5 seconds")


class Step(NamedTuple):
    #: From this moment of the ride, s, the display shows this, km/h.
    at_s: float
    kmh: float


@dataclass(frozen=True)
class Moment:
    #: The way rolled since the ride began, m, and the true speed, km/h.
    rolled_m: float
    true_kmh: float
    #: What the display shows, km/h.
    shown_kmh: float


@dataclass(frozen=True)
class ComputerFigures:
    #: T: the time between two clicks in even riding, s.
    period_s: float
    #: What timing the clicks shows in even riding, km/h; naught below the lowest speed.
    timed_kmh: float
    #: How much the display is off because of the length entered, %, and the kilometres it counts for a true hundred.
    error_pct: float
    per_100_km: float
    #: Counting: the step from one whole number of clicks to the next, km/h; the fewest and most clicks a gate catches.
    step_kmh: float
    fewest: int
    most: int
    #: How long the timing computer waits for a click before it shows naught, s.
    patience_s: float
    #: When the wheel stands, and from when the display stays at naught, s.
    stop_s: float
    zero_s: float
    #: The clicks from the ride's start to the standstill, s, and the display's steps.
    clicks_s: list[float]
    steps: list[Step]


def _stop_s(s: Setup) -> float:
    return CRUISE_S + s.speed_kmh / KMH / BRAKE_MS2


def rolled_m(s: Setup, t: float) -> float:
    """The way since the ride began: ``v·t``, in the brakes less ``a·τ²/2``, then no more; before the start it is negative."""
    v = s.speed_kmh / KMH
    if t <= CRUISE_S:
        return v * t
    braked = min(t - CRUISE_S, v / BRAKE_MS2)
    return v * CRUISE_S + v * braked - BRAKE_MS2 * braked**2 / 2


def _click_s(s: Setup, n: int) -> float:
    """When the magnet passes for the ``n``-th time: the way ``(n - 1/2)·C`` turned round into a time."""
    v = s.speed_kmh / KMH
    way = (n - 0.5) * s.wheel_mm / 1000
    if way <= v * CRUISE_S:
        return way / v
    left = max(0.0, v**2 - 2 * BRAKE_MS2 * (way - v * CRUISE_S))
    return CRUISE_S + (v - math.sqrt(left)) / BRAKE_MS2


def _clicks_by(s: Setup, t: float) -> int:
    """The number of the last click up to ``t``: naught is the one before the ride began."""
    return math.floor(rolled_m(s, t) / (s.wheel_mm / 1000) + 0.5)


def _patience_s(s: Setup) -> float:
    return s.set_mm / 1000 * KMH / LOWEST_KMH


def _timed_kmh(s: Setup, seconds: float) -> float:
    """``V = C'/T``, or naught where that is below the lowest speed shown."""
    kmh = s.set_mm / 1000 / seconds * KMH
    return kmh if kmh >= LOWEST_KMH - SAME else 0.0


def _timed_steps(s: Setup) -> list[Step]:
    """At each click the speed of the turn just done; naught once the wait has been too long."""
    last = _clicks_by(s, END_S)
    found = []
    for n in range(last + 1):
        at = _click_s(s, n)
        found.append(Step(max(0.0, at), _timed_kmh(s, at - _click_s(s, n - 1))))
        silent = at + _patience_s(s)
        if silent < (_click_s(s, n + 1) if n < last else END_S) - SAME:
            found.append(Step(max(0.0, silent), 0.0))
    return found


def _counted_steps(s: Setup) -> list[Step]:
    """At the end of each gate the clicks in it, a whole number, as a speed."""
    found = []
    for k in range(math.ceil(END_S / s.gate_s)):
        n = _clicks_by(s, k * s.gate_s) - _clicks_by(s, (k - 1) * s.gate_s)
        found.append(Step(k * s.gate_s, n * s.set_mm / 1000 / s.gate_s * KMH))
    return found


def _steps(s: Setup) -> list[Step]:
    """The display's changes, each with its time: a step to the same number is none."""
    changes: list[Step] = []
    for step in _timed_steps(s) if s.method == "time" else _counted_steps(s):
        if changes and changes[-1].at_s == step.at_s:
            changes.pop()
        if not changes or abs(changes[-1].kmh - step.kmh) > SAME:
            changes.append(step)
    return changes


def moment(s: Setup, t: float) -> Moment:
    """The wheel and the display ``t`` seconds into the ride."""
    if not (math.isfinite(t) and 0 <= t <= END_S):
        raise ValueError(f"the ride is watched from 0 to {END_S:g} s")
    v = s.speed_kmh / KMH - BRAKE_MS2 * max(0.0, t - CRUISE_S)
    shown = [step.kmh for step in _steps(s) if step.at_s <= t][-1]
    return Moment(rolled_m=rolled_m(s, t), true_kmh=max(0.0, v) * KMH, shown_kmh=shown)


def figures(s: Setup) -> ComputerFigures:
    """The page's numbers for ``s``: the even ride, the error of the length entered, the counting's step and the stop."""
    period = s.wheel_mm / 1000 / (s.speed_kmh / KMH)
    caught = s.gate_s / period
    whole = round(caught)
    even = abs(caught - whole) < SAME
    steps = _steps(s)
    return ComputerFigures(
        period_s=period,
        timed_kmh=_timed_kmh(s, period),
        error_pct=100 * (s.set_mm / s.wheel_mm - 1),
        per_100_km=100 * s.set_mm / s.wheel_mm,
        step_kmh=s.set_mm / 1000 / s.gate_s * KMH,
        fewest=whole if even else math.floor(caught),
        most=whole if even else math.ceil(caught),
        patience_s=_patience_s(s),
        stop_s=_stop_s(s),
        # The ride's last seconds are always silent for longer than either computer waits: the last step is to naught.
        zero_s=steps[-1].at_s,
        clicks_s=[_click_s(s, n) for n in range(1, _clicks_by(s, END_S) + 1)],
        steps=steps,
    )
