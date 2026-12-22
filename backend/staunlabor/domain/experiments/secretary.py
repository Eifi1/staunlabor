"""When to take it: applicants come one by one in random order, each must be
taken or turned away at once, and only the best of them all will do (the
secretary problem, the marriage problem, Gardner's game of googol).

**The problem** as Ferguson states it (*Optimal Stopping and Applications*,
ch. 2, §2.1, the "classical secretary problem"): ``n`` applicants, ``n`` known;
they can be ranked from best to worst without ties; they come in random order,
each of the ``n!`` orders as likely; each is accepted, which ends it, or
rejected for good; the decision may use only the ranks among those seen so far;
the aim is the best of all, worth 1, anything else naught. Gardner's version
(Scientific American, February 1960, as Wikipedia quotes it) adds that whoever
turns every slip "must pick the last one turned": here too the last applicant
is taken if nobody was before (it changes no chance of the best, which then sat
among those only looked at).

**Ranks so far.** The ``k``-th applicant's place among the first ``k``,
``x_k``, is independent of the others' and even over ``1 … k`` (Ferguson). A
place ``x`` among the first ``k`` is the place ``b`` among all with the
negative hypergeometric chance ``C(b−1, x−1)·C(n−b, k−x)/C(n, k)`` (§2.2), so
taking the ``k``-th applicant, the best so far, wins with ``k/n`` (his eq. 2),
and for one of the best two (:func:`worth`) the best so far wins with
``k/n + k(n − k)/(n(n − 1))``, the second best so far with
``k(k − 1)/(n(n − 1))``.

**The rule** (:class:`Rule`). Only look at the first ``r − 1`` (``look``),
then take the first who is best so far; for one of the best two, from the
``s``-th on (after ``look_two``) take a second best so far too. Ferguson shows
the best rule is of this form (§2.1 for the best, the Lemma of §2.2 for any
payoff that falls with the place). **The chance** (:func:`chance`) is summed
stage by stage: the rule reaches applicant ``k`` with ``∏_{j<k} (1 − a_j/j)``,
``a_j`` the places it takes there, and takes it with ``1/k`` for each, worth
:func:`worth`. For the best this is Ferguson's eq. 3,
``P_r = (r − 1)/n · Σ_{k=r}^{n} 1/(k − 1)``; for one of the best two his
exercise 3's two sums. **The best rule** (:func:`best_rule`) by backward
induction (his eq. 1): from the last applicant back, going on is worth the
mean of what the next one is worth taken at its best, and an applicant is
taken where taking is worth at least as much (Ferguson: "optimal to stop at
``j`` if ``j/n ≥ W_j``"). For the best that is his eq. 4,
``r₁ = min{r ≥ 1 : Σ_{k=r+1}^{n} 1/(k − 1) ≤ 1}``: 3 of 8 looked at, 41.0 %
(his table: ``n = 8``, ``r₁ = 4``, .410), 37 of 100 (37.1 %); for eleven,
Kepler's suitors, ``r = 5`` (Ferguson 1989: Kepler "eventually decided on the
fifth"). **The limit** (:func:`limit`): with ``x = r/n`` the sum is
``x·∫ₓ¹ dt/t = −x·ln x``, largest at ``x = 1/e``, where it is ``1/e`` too
(Ferguson 1989, eqs. 2.2 and 2.3); for one of the best two Ferguson's
exercise 3(c–e): ``y = 2/3`` and ``x`` from ``ln x = x − 1 + ln y``, 0.3470
(his ".3475" is off in its fourth digit, his own equation gives 0.34698), and
the chance 0.5736, his ".574".

**A round** (:func:`order`) comes from a generator of this module's own,
Mulberry32 (the birthday paradox's, written again here so a change there
unchecks nothing here), whose 32-bit integer steps a browser repeats bit for
bit; the places ``1 … n`` are shuffled by Fisher and Yates, the ``i``-th swap
taking draw ``i``. A round ``i`` of many is the round of the seed
``seed + i`` (:func:`rounds`).

**What it leaves out.** Applicants who say no or can be called back (Kepler
asked his fourth again, and she declined: Ferguson 1989); a number of
applicants not known beforehand (Bruss's 1/e-law); the applicants' worth
itself, known from a known spread (Gilbert and Mosteller's "full
information", whose limit Ferguson quotes as .58016); a cost of looking.
"""

from __future__ import annotations

import math
from bisect import bisect_left, insort
from dataclasses import dataclass

#: What counts as a win: the best of all, or one of the best two.
GOALS = ("best", "two")
_PLACES = {"best": 1, "two": 2}

#: The most applicants the engine takes, and rounds at a press and in all.
MOST_APPLICANTS = 10_000
ROUNDS_A_PRESS = 1_000
MOST_ROUNDS = 10_000

#: The exhibit: a hundred applicants, the best of them wanted, the first round's
#: seed (Gardner's column, February 1960), and the rule the page starts with:
#: ten only looked at, far fewer than the best rule's 37.
EXHIBIT_APPLICANTS = 100
EXHIBIT_GOAL = "best"
EXHIBIT_SEED = 1960
START_LOOK = 10

#: Where taking and going on are worth the same, taking counts as best: the
#: backward induction's comparisons allow this share of rounding (the one exact
#: tie for the best is two applicants, the first taken or the second).
TIE = 1e-12
#: Bisections for the limit of one of the best two: the bracket's width halves
#: each time, below a double's last bit long before.
BISECTIONS = 200

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


def _whole(value: int, lowest: int, highest: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"{what} is a whole number from {lowest} to {highest}")


def _goal(goal: str) -> None:
    if goal not in GOALS:
        raise ValueError(f"a goal is one of {', '.join(GOALS)}")


@dataclass(frozen=True)
class Rule:
    """A rule of thresholds: ``n`` applicants; the first ``look`` (``r − 1``)
    only looked at; then, up to and with the ``look_two``-th, only a best so
    far taken; after it a best or a second best so far (``s − 1 = look_two``;
    ``look_two = n``: never a second best). The last is taken if it is reached."""

    applicants: int = EXHIBIT_APPLICANTS
    look: int = START_LOOK
    look_two: int = EXHIBIT_APPLICANTS

    def __post_init__(self) -> None:
        _whole(self.applicants, 1, MOST_APPLICANTS, "the applicants")
        _whole(self.look, 0, self.applicants - 1, "those only looked at")
        _whole(self.look_two, self.look, self.applicants, "those before a second best counts")


def accepted(rule: Rule, k: int) -> int:
    """How many places so far the rule takes at applicant ``k`` (from 1):
    naught while only looking, 1 (a best so far), 2 (a best or second best so
    far), and every place at the last, who must be taken."""
    _whole(k, 1, rule.applicants, "an applicant")
    if k == rule.applicants:
        return k
    if k <= rule.look:
        return 0
    return 1 if k <= rule.look_two else min(2, k)


def worth(n: int, k: int, x: int, goal: str) -> float:
    """``P(place among all ≤ g | place x among the first k)``: what taking
    applicant ``k`` is worth if it is ``x``-th best so far, ``g`` = 1 for the
    best, 2 for one of the best two (the negative hypergeometric, summed)."""
    _goal(goal)
    _whole(n, 1, MOST_APPLICANTS, "the applicants")
    _whole(k, 1, n, "an applicant")
    _whole(x, 1, k, "a place so far")
    if x == 1:
        best = k / n
        return best if goal == "best" or n == 1 else best + k * (n - k) / (n * (n - 1))
    if x == 2 and goal == "two":
        return k * (k - 1) / (n * (n - 1))
    return 0.0


def _taken(n: int, k: int, places: int, goal: str) -> float:
    """What the ``places`` best places so far are worth together at ``k``:
    beyond the goal's places nothing."""
    return sum(worth(n, k, x, goal) for x in range(1, min(places, _PLACES[goal]) + 1))


def chance(rule: Rule, goal: str) -> float:
    """The rule's chance of the goal: ``Σ_k ∏_{j<k}(1 − a_j/j) · (1/k) ·
    Σ_{x ≤ a_k} worth(x)``, the applicants' places so far being independent
    and even (Ferguson, §2.2)."""
    _goal(goal)
    n = rule.applicants
    reach, total = 1.0, 0.0
    for k in range(1, n + 1):
        a = accepted(rule, k)
        if a:
            total += reach * _taken(n, k, a, goal) / k
            reach *= 1 - a / k
    return total


def reach_last(rule: Rule) -> float:
    """``∏_{k<n}(1 − a_k/k)``: the chance the rule gets to the last applicant,
    who is then taken whoever it is; for the best, ``look/(n − 1)``."""
    reach = 1.0
    for k in range(1, rule.applicants):
        reach *= 1 - accepted(rule, k) / k
    return reach


def best_rule(n: int, goal: str) -> tuple[Rule, float]:
    """The best rule for ``n`` applicants and its chance, by backward
    induction: the last is worth what it is; going on after ``k`` is worth the
    mean over the next one's places of the larger of taking it and going on;
    a place is taken from the first applicant on where taking is worth as much
    as going on."""
    _goal(goal)
    _whole(n, 1, MOST_APPLICANTS, "the applicants")
    places = _PLACES[goal]
    going_on = [0.0] * (n + 1)
    mean = min(places, n) / n
    for k in range(n - 1, 0, -1):
        going_on[k] = mean
        counted = min(places, k)
        total = sum(max(worth(n, k, x, goal), mean) for x in range(1, counted + 1))
        mean = (total + (k - counted) * mean) / k
    look, look_two = n - 1, n
    for k in range(n - 1, 0, -1):
        if worth(n, k, 1, goal) >= going_on[k] * (1 - TIE):
            look = k - 1
        if k >= 2 and worth(n, k, 2, goal) >= going_on[k] * (1 - TIE):
            look_two = k - 1
    return Rule(applicants=n, look=look, look_two=max(look, look_two)), mean


def two_limit_shares() -> tuple[float, float]:
    """Ferguson's exercise 3(d) with ``a = b = 1``: ``y = 2/3`` and the ``x``
    with ``ln x = x − 1 + ln y``, by halving its bracket ``(0, y)``."""
    y = 2 / 3
    lo, hi = 0.0, y
    for _ in range(BISECTIONS):
        mid = (lo + hi) / 2
        if mid > 0 and math.log(mid) - mid + 1 - math.log(y) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2, y


def limit(goal: str) -> float:
    """The best chance for very many applicants: ``1/e`` for the best;
    ``2x(ln(y/x) + 1 − y) − x(y − x)`` for one of the best two (Ferguson's
    exercise 3(c) with ``a = b = 1``)."""
    _goal(goal)
    if goal == "best":
        return math.exp(-1)
    x, y = two_limit_shares()
    return 2 * x * (math.log(y / x) + 1 - y) - x * (y - x)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def order(n: int, seed: int) -> tuple[int, ...]:
    """A round: each applicant's place among all (1 the best) in the order
    they come, the places ``1 … n`` shuffled by Fisher and Yates from ``seed``."""
    _whole(n, 1, MOST_APPLICANTS, "the applicants")
    _whole(seed, 0, _MASK, "a seed")
    places = list(range(1, n + 1))
    for i in range(n - 1, 0, -1):
        j = math.floor(_draw(seed, n - 1 - i) * (i + 1))
        places[i], places[j] = places[j], places[i]
    return tuple(places)


def places_so_far(places: tuple[int, ...]) -> tuple[int, ...]:
    """Each applicant's place among those come so far, itself included: all a
    visitor learns as they come."""
    seen: list[int] = []
    out = []
    for p in places:
        out.append(bisect_left(seen, p) + 1)
        insort(seen, p)
    return tuple(out)


def takes(rule: Rule, k: int, x: int) -> bool:
    """Whether the rule takes applicant ``k`` (from 1), ``x``-th best so far."""
    _whole(x, 1, k, "a place so far")
    return x <= accepted(rule, k)


def play(rule: Rule, places: tuple[int, ...]) -> int:
    """The applicant (from 1) the rule takes in a round: the first it takes,
    the last if none before. Only whether each is the best or second best so
    far is needed, so the two best places seen are kept."""
    if len(places) != rule.applicants:
        raise ValueError("a round has as many places as the rule has applicants")
    best = second = rule.applicants + 1
    for k, p in enumerate(places, start=1):
        x = 1 if p < best else 2 if p < second else min(3, k)
        if takes(rule, k, x):
            return k
        best, second = (p, best) if p < best else (best, min(second, p))
    raise AssertionError("the last applicant is always taken")


def rounds(rule: Rule, seed: int, count: int) -> tuple[tuple[int, int], ...]:
    """``count`` rounds played by the rule, round ``i`` from the seed
    ``seed + i`` (past 2³² − 1 from naught again): who was taken and their
    place among all."""
    _whole(seed, 0, _MASK, "a seed")
    _whole(count, 0, MOST_ROUNDS, "the rounds")
    out = []
    for i in range(count):
        places = order(rule.applicants, (seed + i) & _MASK)
        k = play(rule, places)
        out.append((k, places[k - 1]))
    return tuple(out)


@dataclass(frozen=True)
class SecretaryFigures:
    #: n, those only looked at and their share of all.
    applicants: int
    look: int
    looked_share: float
    #: The rule's chance of the goal, of the best and of one of the best two.
    chance: float
    chance_best: float
    chance_two: float
    #: The chance the rule waits for the last, who is then taken.
    reach_last: float
    #: The best rule for the goal: only looked at, before a second best, its chance.
    best_look: int
    best_look_two: int
    best_chance: float
    #: The best chance for very many applicants.
    limit: float


def figures(rule: Rule, goal: str) -> SecretaryFigures:
    """The page's numbers for ``rule`` and ``goal``."""
    best, best_value = best_rule(rule.applicants, goal)
    return SecretaryFigures(
        applicants=rule.applicants,
        look=rule.look,
        looked_share=rule.look / rule.applicants,
        chance=chance(rule, goal),
        chance_best=chance(rule, "best"),
        chance_two=chance(rule, "two"),
        reach_last=reach_last(rule),
        best_look=best.look,
        best_look_two=best.look_two,
        best_chance=best_value,
        limit=limit(goal),
    )
