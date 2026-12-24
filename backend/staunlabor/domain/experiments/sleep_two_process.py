"""Why one gets tired (the page ``sleep``): the sleep pressure that climbs while
one is awake and falls in sleep, and the inner clock that moves the two marks at
which one falls asleep and wakes, followed over a week.

**The model** is the two-process model of Alexander Borbély (Zurich, 1982) in the
form Serge Daan, Domien Beersma and he gave it in 1984. The pressure ``S`` lies
between 0 and 1. Awake it climbs towards 1 with the time constant ``τ_w``, asleep
it falls towards 0 with ``τ_s`` (Skeldon, Dijk and Derks 2014, eqs 1 and 2):

    awake:   S(t) = 1 − (1 − S₀)·e^(−(t − t₀)/τ_w)
    asleep:  S(t) = S₀·e^(−(t − t₀)/τ_s)

Sleep begins where ``S`` meets the upper threshold and ends where it meets the
lower one. The inner clock ``C``, a sine made lopsided by four overtones, moves
both alike (their eqs 3 and 4): ``H(t) = 0.67 + A·C(t)``, ``L(t) = 0.17 + A·C(t)``.
How sleepy one is, here :func:`sleepiness`, is how far ``S`` stands above ``H``:
naught where one would nod off, above it where one is kept awake ("Sleep
propensity corresponds, therefore, to the difference between S and C", Borbély,
Daan, Wirz-Justice and Deboer 2016).

**Its numbers.** ``τ_w`` 18.18 h, ``τ_s`` 4.2 h, the thresholds' means 0.17 and
0.67 and ``A`` 0.12 are those of Daan et al. for young adults, read in Hagenauer
and Lee 2013 (Fig. 2). The clock's five shares 0.97, 0.22, 0.07, 0.03 and 0.001 are
read in Rajdev et al. 2013; Skeldon et al. print 0.007 for the third, which would
move the waking by five minutes. The hour the clock's wave starts at, 8.6, is set
here, so that the sleeper wakes at seven. Daan's paper itself was not read.

**What disturbs the week** (:class:`Sleeper`.what), from day 1 on; day 0 is as
usual: one is kept awake for ``awake_h`` hours from the waking of day 1; a nap of
``nap_h`` hours at ``nap_at``; ``nights`` night shifts from 22 to 6 o'clock, slept
off by day; or a flight over ``zones`` time zones, eastward positive, at noon of
day 1, after which the inner clock follows by an hour a day (Wikipedia, "Jet lag").

**How it is worked out.** Both curves are closed forms; only where one meets a
threshold is searched, in steps of six minutes and then by halving. The three
weeks before day 0 run the same way, so the week starts from the habit the
sleeper's own numbers settle into. No time step is integrated.

**What it leaves out.** That one can lie awake or sleep in by choice; alarm
clocks, light and coffee; that many people are sleepy in the early afternoon and
wide awake in the evening, which the model gets the wrong way round; the stages of
sleep; the hours in the aeroplane, and that a night worker's clock may move a
little. It is a mean of young adults, not a person, and no advice on health.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The thresholds' means: sleep begins at the upper, ends at the lower.
UPPER = 0.67
LOWER = 0.17
#: The clock's five sines, the first turning once a day, the fifth five times.
SHARES: tuple[float, ...] = (0.97, 0.22, 0.07, 0.03, 0.001)
#: The hour of the day the clock's wave starts to rise through naught at.
PHASE_H = 8.6
#: How long the week is followed, and the settling before it, in days.
DAYS = 7
SETTLING_DAYS = 21
#: The hour of day 1 a flight lands at.
LANDING_H = 36.0
#: The night shift's first and last hour, counted from midnight before it.
SHIFT_FROM_H = 22.0
SHIFT_TO_H = 30.0
#: The steps a threshold is looked for in, before the halving.
_SCAN_H = 0.1
_HALVINGS = 40
#: What may disturb the week.
DISTURBANCES: tuple[str, ...] = ("usual", "awake", "nap", "shift", "flight")
#: Six men's sleep in Stockholm: hours awake before it, and the minutes slept, read
#: off the curve "TST" of Åkerstedt and Gillberg 1981, Fig. 3, by this site.
MEASURED: tuple[tuple[float, float], ...] = (
    (16.0, 486.0),
    (20.0, 395.0),
    (24.0, 264.0),
    (28.0, 277.0),
    (32.0, 453.0),
    (36.0, 672.0),
    (40.0, 523.0),
)


def _within(x: float, low: float, high: float) -> bool:
    return math.isfinite(x) and low <= x <= high


@dataclass(frozen=True)
class Sleeper:
    """Who sleeps, and what disturbs the week."""

    #: τ_w: how slowly the pressure climbs while awake, h.
    rise_h: float = 18.18
    #: τ_s: how slowly it falls in sleep, h.
    fall_h: float = 4.2
    #: A: how far the inner clock moves the thresholds; 0 is a life without a clock.
    swing: float = 0.12
    #: One of :data:`DISTURBANCES`; the numbers below count only for theirs.
    what: str = "awake"
    awake_h: float = 40.0
    nap_at: float = 15.0
    nap_h: float = 1.0
    nights: float = 4.0
    zones: float = 6.0

    def __post_init__(self) -> None:
        if not _within(self.rise_h, 10, 40):
            raise ValueError("the pressure climbs with a time constant of 10 to 40 hours")
        if not _within(self.fall_h, 2, 10):
            raise ValueError("the pressure falls with a time constant of 2 to 10 hours")
        if not _within(self.swing, 0, 0.25):
            raise ValueError("the inner clock moves the thresholds by 0 to 0.25")
        if self.what not in DISTURBANCES:
            raise ValueError(f"the week is disturbed by one of {', '.join(DISTURBANCES)}")
        if not _within(self.awake_h, 0, 90):
            raise ValueError("one is kept awake for 0 to 90 hours")
        if not _within(self.nap_at, 8, 21) or not _within(self.nap_h, 0.1, 3):
            raise ValueError("a nap begins between 8 and 21 o'clock and lasts 0.1 to 3 hours")
        if not (_within(self.nights, 1, 5) and self.nights == int(self.nights)):
            raise ValueError("there are one to five night shifts")
        if not _within(self.zones, -12, 12):
            raise ValueError("a flight crosses at most twelve time zones")


@dataclass(frozen=True)
class Stretch:
    """Hours awake or asleep in one piece: from ``start`` to ``end`` (hours from
    midnight before day 0), the pressure ``s`` at the start."""

    start: float
    end: float
    asleep: bool
    s: float


def lag(sleeper: Sleeper, t: float) -> float:
    """How far the inner clock is behind the place's, h: after a flight east it is
    late, after one west early, and it makes good an hour a day."""
    if sleeper.what != "flight" or t < LANDING_H:
        return 0.0
    left = max(0.0, abs(sleeper.zones) - (t - LANDING_H) / 24)
    return math.copysign(left, sleeper.zones)


def clock(t: float) -> float:
    """``C(t)``: the inner clock's wave, between about −1 and 1."""
    turn = 2 * math.pi * (t - PHASE_H) / 24
    return sum(a * math.sin((i + 1) * turn) for i, a in enumerate(SHARES))


def upper(sleeper: Sleeper, t: float) -> float:
    """``H(t)``: where sleep begins."""
    return UPPER + sleeper.swing * clock(t - lag(sleeper, t))


def lower(sleeper: Sleeper, t: float) -> float:
    """``L(t)``: where sleep ends."""
    return LOWER + sleeper.swing * clock(t - lag(sleeper, t))


def pressure_after(sleeper: Sleeper, s: float, hours: float, asleep: bool) -> float:
    """The pressure ``hours`` on from ``s``, awake or asleep all the while."""
    if asleep:
        return s * math.exp(-hours / sleeper.fall_h)
    return 1 - (1 - s) * math.exp(-hours / sleeper.rise_h)


def _meets(sleeper: Sleeper, t: float, s: float, asleep: bool, until: float) -> float | None:
    """When the pressure first meets the threshold that ends the stretch begun at
    ``t``, or None before ``until``."""

    def past(x: float) -> bool:
        now = pressure_after(sleeper, s, x - t, asleep)
        return now <= lower(sleeper, x) if asleep else now >= upper(sleeper, x)

    if past(t):
        return t
    early = t
    while early < until:
        late = min(early + _SCAN_H, until)
        if past(late):
            for _ in range(_HALVINGS):
                middle = (early + late) / 2
                early, late = (early, middle) if past(middle) else (middle, late)
            return late
        early = late
    return None


def _kept_awake(sleeper: Sleeper, woke: float | None) -> list[tuple[float, float]]:
    """The hours one is not let sleep; ``woke`` is the waking of day 1, once known."""
    if sleeper.what == "awake" and woke is not None:
        return [(woke, woke + sleeper.awake_h)]
    if sleeper.what == "shift":
        return [(24 * d + SHIFT_FROM_H, 24 * d + SHIFT_TO_H) for d in range(1, int(sleeper.nights) + 1)]
    return []


def week(sleeper: Sleeper) -> list[Stretch]:
    """The stretches awake and asleep from midnight before day 0 to the end of
    day 6, the first and the last cut at the week's ends."""
    end = 24.0 * DAYS
    nap = (24 + sleeper.nap_at, 24 + sleeper.nap_at + sleeper.nap_h) if sleeper.what == "nap" else None
    t = -24.0 * SETTLING_DAYS + 7
    s, asleep = LOWER, False
    woke: float | None = None
    found: list[Stretch] = []
    start, s_start = t, s
    while t < end:
        kept = _kept_awake(sleeper, woke)
        held = any(a <= t < b for a, b in kept)
        edges = [0.0, LANDING_H, end, *(x for pair in kept for x in pair), *(nap or ())]
        until = min(x for x in edges if x > t)
        turn = held or (nap is not None and t == nap[1]) if asleep else _dozes(sleeper, t, s, nap)
        if not turn:
            met = None if held else _meets(sleeper, t, s, asleep, until)
            on = until if met is None else met
            s, t = pressure_after(sleeper, s, on - t, asleep), on
            turn = met is not None
        if turn or t in (0.0, end):
            if t > 0 and t > start:
                found.append(Stretch(start, t, asleep, s_start))
            start, s_start = t, s
        if turn:
            asleep = not asleep
            if not asleep and woke is None and t >= 24:
                woke = t
    return found


def _dozes(sleeper: Sleeper, t: float, s: float, nap: tuple[float, float] | None) -> bool:
    """Whether the nap begins at ``t``: not where the pressure is still under the
    lower threshold, as in the first hours of the morning; there nobody sleeps."""
    return nap is not None and t == nap[0] and s > lower(sleeper, t)


def _stretch_at(stretches: list[Stretch], t: float) -> Stretch:
    if not _within(t, 0, 24.0 * DAYS):
        raise ValueError(f"the week is followed from hour 0 to {24 * DAYS}")
    return next((x for x in stretches if t < x.end), stretches[-1])


def pressure(sleeper: Sleeper, stretches: list[Stretch], t: float) -> float:
    """``S(t)`` in the week."""
    x = _stretch_at(stretches, t)
    return pressure_after(sleeper, x.s, t - x.start, x.asleep)


def sleepiness(sleeper: Sleeper, stretches: list[Stretch], t: float) -> float:
    """``S − H``: how far the pressure stands above the mark one falls asleep at."""
    return pressure(sleeper, stretches, t) - upper(sleeper, t)


def undisturbed(sleeper: Sleeper) -> Sleeper:
    """The same sleeper in a week without a disturbance."""
    return replace(sleeper, what="usual")


def displaced(sleeper: Sleeper, awake_h: float) -> float:
    """How long one sleeps, h, who goes to bed ``awake_h`` hours after the usual
    waking and is left to wake by himself."""
    if not _within(awake_h, 0, 90):
        raise ValueError("one is kept awake for 0 to 90 hours")
    usual = undisturbed(sleeper)
    habit = next(x for x in week(usual) if not x.asleep and x.start >= 24)
    bed = habit.start + awake_h
    begun = pressure_after(sleeper, habit.s, awake_h, asleep=False)
    # The lower threshold comes round once a day and the pressure falls towards
    # naught, so where it dips below naught at night the day still ends the sleep.
    woken = _meets(usual, bed, begun, True, bed + 72)
    return (bed + 72 if woken is None else woken) - bed


def misses(sleeper: Sleeper) -> float:
    """How far the model's sleep is from the seven measured, h: the root of the mean
    square."""
    off = [displaced(sleeper, awake) - minutes / 60 for awake, minutes in MEASURED]
    return math.sqrt(sum(x * x for x in off) / len(off))


@dataclass(frozen=True)
class SleepFigures:
    """What the page's tiles say of a week."""

    #: The habit: the hour of day one falls asleep and wakes at, and how long one sleeps.
    usual_bed: float | None
    usual_wake: float | None
    usual_h: float | None
    #: The first sleep that begins after ten o'clock of day 1 and is not the nap:
    #: when it begins, hours from midnight before day 0, and its length.
    next_bed: float | None
    next_h: float | None
    #: Hours slept in the seven days, a day.
    slept_a_day: float
    #: When in the week one is sleepiest while awake, and how sleepy that is.
    sleepiest_at: float
    sleepiest: float


def figures(sleeper: Sleeper) -> SleepFigures:
    stretches = week(sleeper)
    whole = [x for x in stretches if x.asleep and x.start > 0 and x.end < 24.0 * DAYS]
    first = next((x for x in whole if x.end >= 24), None)
    from_h = 24 + sleeper.nap_at if sleeper.what == "nap" else 34.0
    after = next((x for x in whole if x.start > from_h), None)
    looked = [i / 10 for i in range(240 * DAYS)]
    awake = [t for t in looked if not _stretch_at(stretches, t).asleep]
    most = max(awake, key=lambda t: sleepiness(sleeper, stretches, t))
    return SleepFigures(
        usual_bed=first.start % 24 if first else None,
        usual_wake=first.end % 24 if first else None,
        usual_h=first.end - first.start if first else None,
        next_bed=after.start if after else None,
        next_h=after.end - after.start if after else None,
        slept_a_day=sum(x.end - x.start for x in stretches if x.asleep) / DAYS,
        sleepiest_at=most,
        sleepiest=sleepiness(sleeper, stretches, most),
    )
