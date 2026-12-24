"""Why there is a queue although the till has time to spare (the page ``queue``):
customers who come by chance, tills that serve them, one line for all the tills
or a line at each.

From I. Adan and J. Resing, *Queueing Systems* (Eindhoven, 2015), chapters 3 to
5 and 7; A. K. Erlang's "The Theory of Probabilities and Telephone
Conversations" (1909), read in the translation of 1948; J. D. C. Little's look
back at his law (*Operations Research* 59 (2011) 536); J. Abate and W. Whitt,
"Transient behavior of the M/M/1 queue: starting at the origin" (*Queueing
Systems* 2 (1987) 41); English Wikipedia's "M/M/c queue" and
"Pollaczek–Khinchine formula".

**The shop** (:class:`Shop`). ``λ`` customers come an hour, one by one and at any
moment alike (a Poisson process); one is served in a minute on average, by
chance too (exponential times). Each of the ``c`` tills is then busy the share
``ρ = λ/(60·c)`` of its time. Nobody turns back at the sight of the queue. Lines
at each till are chosen blindly, and nobody changes over.

**The long run** (:func:`figures`). At one till ``ρ/(1 − ρ)`` people stand on
average, the one being served among them; at ``c`` tills with one line Erlang's
C formula gives the chance that all are busy, and from it the wait. A line at
each till is ``c`` shops with one till. With as many customers as can be served,
or more, there is no mean: the queue grows as long as the shop is open.

**The same without chance** (``chance=False``). One customer every ``60/λ``
minutes, each served in one minute: up to ``ρ = 1`` nobody ever waits. In between
lies :func:`even_people`, customers by chance and every service of the same
length (Pollaczek and Khinchine): half as many wait.

**A day** (:func:`day`). Ten hours from an empty shop, customer by customer from a
seed (Mulberry32). Every customer uses up three draws whatever the shop: the
same people come, with the same baskets, to one line as to several.

**The morning** (:func:`course`). The mean of all such days at a time after
opening. The chances ``pₙ(t)`` of ``n`` people follow one differential equation
each; they are solved by uniformisation: a chain that jumps ``λ + 60·c`` times an
hour, its means weighted by the chance of that many jumps. With a till busy nine
tenths of the time the shop is still two percent short of its long-run mean
when the ten hours are over.

**What it leaves out.** Rush hours; people who come in groups, turn back, look
for the shortest line or change over; cashiers who hurry; service times as
measured in shops.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: How long a customer is served on average, minutes: the page's choice.
SERVICE_MIN = 1.0
#: How long the shop is open, minutes.
DAY_MIN = 600.0
#: The minutes between two values of the morning's course.
COURSE_STEP_MIN = 10.0

MOST_TILLS = 4
LEAST_ARRIVALS_H = 6.0
#: The most customers a till and hour: a tenth more than it can serve.
MOST_ARRIVALS_TILL_H = 66.0
#: The seed of the page's day: the year of Erlang's first paper.
EXHIBIT_SEED = 1909

#: One line for all the tills, or a line at each.
ONE, EACH = "one", "each"

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF
#: A chance this small at the far end of a queue is left off.
_TINY = 1e-14


@dataclass(frozen=True)
class Shop:
    #: λ: customers an hour, all the tills together.
    arrivals_h: float = 54.0
    #: c: the open tills.
    tills: int = 1
    #: One line for all of them, or a line at each.
    lines: str = ONE
    #: Whether customers and service come by chance, or by the clock.
    chance: bool = True

    def __post_init__(self) -> None:
        if isinstance(self.tills, bool) or not isinstance(self.tills, int) or not 1 <= self.tills <= MOST_TILLS:
            raise ValueError(f"the tills are 1 to {MOST_TILLS}, whole")
        most = MOST_ARRIVALS_TILL_H * self.tills
        if not (math.isfinite(self.arrivals_h) and LEAST_ARRIVALS_H <= self.arrivals_h <= most):
            raise ValueError(f"the customers are {LEAST_ARRIVALS_H:g} to {MOST_ARRIVALS_TILL_H:g} a till and hour")
        if self.lines not in (ONE, EACH):
            raise ValueError(f"the lines are {ONE!r} or {EACH!r}")


@dataclass(frozen=True)
class QueueFigures:
    #: ρ: the share of its time a till is busy, over one where it cannot keep up.
    busy: float
    #: The minutes an hour a till has nothing to do.
    spare_min_h: float
    #: The chance that a customer has to wait.
    must_wait: float
    #: The long-run means: people at the tills, those of them who wait, the wait
    #: and the whole stay, minutes. None where the queue grows without end.
    people: float | None
    waiting: float | None
    wait_min: float | None
    stay_min: float | None


def erlang_c(tills: int, load: float) -> float:
    """Erlang's C formula: the chance that all ``tills`` are busy at a load of
    ``load`` tills' work, by way of the loss formula's stable recursion."""
    blocked = 1.0
    for k in range(1, tills + 1):
        blocked = load * blocked / (k + load * blocked)
    busy = load / tills
    return blocked / (1 - busy * (1 - blocked))


def chance_people(busy: float) -> float:
    """People at one till, customers and service by chance: ``ρ/(1 − ρ)``."""
    if not 0 <= busy < 1:
        raise ValueError("a till has a mean only while it is busy less than all its time")
    return busy / (1 - busy)


def even_people(busy: float) -> float:
    """People at one till, customers by chance but every service of the same
    length: ``ρ + ρ²/(2·(1 − ρ))``."""
    return busy + busy * chance_people(busy) / 2


def figures(shop: Shop) -> QueueFigures:
    """The long run's means for ``shop``."""
    per_min = shop.arrivals_h / 60
    load = per_min * SERVICE_MIN
    busy = load / shop.tills
    spare = 60 * max(0.0, 1 - busy)
    if busy > 1 or (shop.chance and busy >= 1):
        return QueueFigures(busy, spare, 1.0, None, None, None, None)
    if not shop.chance:
        return QueueFigures(busy, spare, 0.0, load, 0.0, 0.0, SERVICE_MIN)
    wait_chance = busy if shop.lines == EACH else erlang_c(shop.tills, load)
    served_by = 1 if shop.lines == EACH else shop.tills
    wait = wait_chance * SERVICE_MIN / (served_by * (1 - busy))
    # Little's law, for the line and for the whole.
    waiting = per_min * wait
    return QueueFigures(busy, spare, wait_chance, waiting + load, waiting, wait, wait + SERVICE_MIN)


# ── one day ──────────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Customer:
    """Minutes since opening: come, served from, gone; and at which till."""

    came: float
    served: float
    gone: float
    till: int


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def day(shop: Shop, seed: int) -> tuple[Customer, ...]:
    """Everybody who comes in the ten hours, in the order they come; the last of
    them are served after closing."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    per_min = shop.arrivals_h / 60
    free = [0.0] * shop.tills
    out: list[Customer] = []
    now, k = 0.0, 0
    while True:
        if shop.chance:
            now += -math.log(1 - _draw(seed, 3 * k)) / per_min
            takes = -math.log(1 - _draw(seed, 3 * k + 1)) * SERVICE_MIN
            line = int(_draw(seed, 3 * k + 2) * shop.tills)
        else:
            now, takes, line = (k + 1) / per_min, SERVICE_MIN, k % shop.tills
        if now >= DAY_MIN:
            return tuple(out)
        # One line: on to the till that is free first, the longest idle of several.
        till = line if shop.lines == EACH else free.index(min(free))
        served = max(now, free[till])
        free[till] = served + takes
        out.append(Customer(now, served, free[till], till))
        k += 1


def steps(customers: tuple[Customer, ...]) -> tuple[tuple[float, int], ...]:
    """How many are at the tills over the day: every time it changes and the
    number from then on, from an empty shop to closing."""
    changes = sorted([(c.came, 1) for c in customers] + [(c.gone, -1) for c in customers if c.gone < DAY_MIN])
    out, there = [(0.0, 0)], 0
    for minute, change in changes:
        there += change
        out.append((minute, there))
    return tuple(out)


@dataclass(frozen=True)
class SoFar:
    #: People at the tills, the mean over the time since opening; naught at opening.
    people: float
    #: The mean wait, minutes, of those who were served so far; None before the first.
    wait_min: float | None
    #: How many have come.
    came: int


def so_far(customers: tuple[Customer, ...], minute: float) -> SoFar:
    """What the day comes to by ``minute``."""
    if not (math.isfinite(minute) and 0 <= minute <= DAY_MIN):
        raise ValueError(f"the day runs from naught to {DAY_MIN:g} minutes")
    here = [c for c in customers if c.came <= minute]
    stood = sum(min(c.gone, minute) - c.came for c in here)
    waits = [c.served - c.came for c in here if c.served <= minute]
    people = stood / minute if minute > 0 else 0.0
    return SoFar(people, sum(waits) / len(waits) if waits else None, len(here))


# ── the mean of all days ─────────────────────────────────────────────────────


def _jump_means(come: float, tills: int, jumps: int) -> list[float]:
    """The mean number of people after 0 to ``jumps`` jumps of the chain, from an empty shop:
    a jump is a customer who comes, one who is served, or, with a till idle, nothing."""
    total = come + tills
    p, means = [1.0], [0.0]
    for _ in range(jumps):
        after = [0.0] * (len(p) + 1)
        for n, chance in enumerate(p):
            leave = min(n, tills)
            after[n + 1] += chance * come / total
            after[n] += chance * (tills - leave) / total
            if n:
                after[n - 1] += chance * leave / total
        if after[-1] < _TINY:
            after.pop()
        p = after
        means.append(sum(n * chance for n, chance in enumerate(p)))
    return means


def _poisson_mean(values: list[float], mean: float) -> float:
    """The mean of ``values[k]`` for a Poisson-distributed ``k``, from its likeliest outwards."""
    mode = int(mean)
    weight = total = 1.0
    out = values[mode]
    k = mode
    while k + 1 < len(values) and weight > _TINY:
        k += 1
        weight *= mean / k
        total += weight
        out += weight * values[k]
    weight, k = 1.0, mode
    while k > 0 and weight > _TINY:
        weight *= k / mean
        k -= 1
        total += weight
        out += weight * values[k]
    return out / total


def course(shop: Shop) -> tuple[float, ...]:
    """The mean number of people every ten minutes from opening to closing, over all
    the days there could be. Only for a shop with chance."""
    if not shop.chance:
        raise ValueError("by the clock every day is the same")
    several = shop.tills if shop.lines == EACH else 1
    tills = shop.tills // several
    come = shop.arrivals_h / 60 * SERVICE_MIN / several
    rate = (come + tills) / SERVICE_MIN
    most = rate * DAY_MIN
    means = _jump_means(come, tills, math.ceil(most + 9 * math.sqrt(most) + 30))
    count = round(DAY_MIN / COURSE_STEP_MIN)
    return tuple(several * _poisson_mean(means, rate * COURSE_STEP_MIN * k) for k in range(count + 1))
