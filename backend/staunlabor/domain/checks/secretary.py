"""When to take it, checked: three applicants, the first only looked at, the
six orders counted (German Wikipedia's worked example, Ferguson's table);
Kepler's eleven, the best rule taking from the fifth on (Ferguson 1989, and his
book's eq. 4); a hundred, 37 looked at, Ferguson's sum by hand; a thousand
against the limit ``1/e``; one of the best two among a hundred against the
two sums of Ferguson's exercise 3, the best pair of thresholds found by hand;
and a thousand rounds played by the rule against the exact chance.

The task's references were written from memory. Ferguson's "Who solved the
secretary problem?" (Statistical Science 4, 1989) was read from a copy of the
JSTOR scan (Project Euclid's own page served a bot challenge); his book's
chapter 2 from his UCLA pages; Wikipedia's articles from their wikitext.
Gilbert and Mosteller (JASA 61, 1966) and Lindley (1961) sit behind paywalls
and were not read: what the page takes from them comes through Ferguson.

What is measured is the engine as the page runs it: its :func:`figures` and
:func:`rounds`. The expected values are the sources' formulas worked by hand,
in fractions where they are sums, never the engine's stage-by-stage product or
its backward induction.
"""

from __future__ import annotations

import itertools
import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import secretary as engine

_URL_BOOK = "https://www.math.ucla.edu/~tom/Stopping/sr2.pdf"
_CITE_BOOK = "T. S. Ferguson, Optimal Stopping and Applications, ch. 2, “Finite Horizon Problems”"
_URL_1989 = "https://doi.org/10.1214/ss/1177012493"
_CITE_1989 = "T. S. Ferguson, “Who Solved the Secretary Problem?”, Statistical Science 4 (1989)"
_URL_EN = "https://en.wikipedia.org/wiki/Secretary_problem"
_URL_DE = "https://de.wikipedia.org/wiki/Sekret%C3%A4rinnenproblem"

_RULE = Source(
    cite=f"{_CITE_BOOK}, §2.1, eq. 3",
    url=_URL_BOOK,
    quote="Nr : Reject the first r−1 applicants and then accept the next relatively best applicant, if any. … "
    "The probability of win using Nr is Pr = Σ_{k=r}^{n} P(kth applicant is best and is selected) = … = "
    "Σ_{k=r}^{n} (1/n)·(r−1)/(k−1) = ((r−1)/n)·Σ_{k=r}^{n} 1/(k−1), where (r−1)/(r−1) represents 1 if r = 1.",
)
_TABLE = Source(
    cite=f"{_CITE_BOOK}, §2.1, eq. 4 and its table",
    url=_URL_BOOK,
    quote="we see that the optimal rule is to select the first candidate that appears among applicants from stage r1 "
    "on, where r1 = min{r ≥ 1 : Σ_{r+1}^{n} 1/(k−1) ≤ 1}. (4) The following table is easily constructed. "
    "n = 1 2 3 4 5 6 7 8 / r1 = 1 1 2 2 3 3 3 4 / Pr1 = 1.0 .500 .500 .458 .433 .428 .414 .410",
)
_EXAMPLE_DE = Source(
    cite="Wikipedia (de), “Sekretärinnenproblem”, §Beispiel",
    url=_URL_DE,
    quote="Es gibt drei Bewerberinnen, die sich in zufälliger Reihenfolge bewerben. Dabei sei 1 die schlechteste "
    "Bewerberin und 3 die beste. … Geschickter ist die folgende Strategie: Die erste Bewerberin wird abgelehnt. "
    "Falls die zweite besser als die erste ist, wird die zweite eingestellt, anderenfalls die dritte. Mit dieser "
    "Strategie bekommt man die beste Bewerberin in den Fällen (1,3,2), (2,3,1) und (2,1,3), also in 3 von 6 Fällen. "
    "Die Wahrscheinlichkeit ist somit 3/6 = 1/2.",
)
_KEPLER = Source(
    cite=f"{_CITE_1989}, §5, “Kepler's Problem”, pp. 284–285",
    url=_URL_1989,
    quote="Suffice it to say that of the eleven candidates interviewed, Kepler eventually decided on the fifth. It may "
    "be noted that when n = 11, the function φn(r) of (2.1) takes on its maximum value when r = 5.",
)
_SUM_1989 = Source(
    cite=f"{_CITE_1989}, §2, eqs. 2.1 and 2.3, p. 283",
    url=_URL_1989,
    quote="the probability, φn(r), of selecting the best applicant is 1/n for r = 1, and, for r > 1, φn(r) = "
    "Σ_{j=r}^{n} P(jth applicant is best and you select it) = Σ_{j=r}^{n} (1/n)((r−1)/(j−1)) = ((r−1)/n) "
    "Σ_{j=r}^{n} 1/(j−1). … Thus for large n, it is approximately optimal to wait until about 37% of the applicants "
    "have been interviewed and then to select the next relatively best one. The probability of success is also about "
    "37%.",
)
_LIMIT_1989 = Source(
    cite=f"{_CITE_1989}, §2, eqs. 2.2 and 2.3, p. 283",
    url=_URL_1989,
    quote="If we let n tend to infinity and write x as the limit of r/n, then using t for j/n and dt for 1/n, the sum "
    "becomes a Riemann approximation to an integral, φn(r) = ((r−1)/n) Σ_{j=r}^{n} (n/(j−1))(1/n) → x ∫_x^1 (1/t) dt "
    "= −x log(x). … (2.3) optimal x = 1/e = .367879 ···, and optimal probability = 1/e.",
)
_RULE_EN = Source(
    cite="Wikipedia, “Secretary problem”, lead and §Deriving the optimal policy",
    url=_URL_EN,
    quote="Its solution is also known as the 37% rule. … For an arbitrary cutoff r, the probability that the best "
    "applicant is selected is P(r) = … = ((r−1)/n) Σ_{i=r}^{n} 1/(i−1).",
)
_PROPORTION = Source(
    cite=f"{_CITE_BOOK}, §2.1",
    url=_URL_BOOK,
    quote="Hence, for large n it is approximately optimal to pass up a proportion e−1 = 36.8% of the applicants and "
    "then select the next candidate. The probability of obtaining the best applicant is then approximately e−1.",
)
_TWO = Source(
    cite=f"{_CITE_BOOK}, §2.6, exercise 3, “One of the best two”",
    url=_URL_BOOK,
    quote="(Gilbert and Mosteller (1966), Gusein-Zade (1966)) Consider the secretary problem with U(3) = ... = U(n) = "
    "Z∞ = 0 and U(1) = a ≥ U(2) = b ≥ 0. An optimal rule is of the form, Nr,s : do not stop in stages 1 through "
    "r − 1 ; in stages r through s − 1 , select an object if it has relative rank 1; in stages s through n , select "
    "an object if it has relative rank 1 or 2. (a) Show P(select the best|Nr,s) = ((r−1)/n)[Σ_r^{s−1} 1/(k−1) + "
    "(s−2) Σ_s^n 1/((k−1)(k−2))]. (b) Show P(select second best|Nr,s) = ((r − 1)/n)[(1/(n − 1)) Σ_r^{s−1} "
    "(n − k)/(k − 1) + (s − 2) Σ_s^n 1/((k − 1)(k − 2))]. … (e) Specialize to the case a = b = 1. (Ans. x = .3475 ···, "
    "y = 2/3 and limiting probability of selecting one of the best two = .574 ···.",
)
_LAST = Source(
    cite=f"{_CITE_1989}, §6, “The Game of Googol”, p. 285, quoting Gardner (1960)",
    url=_URL_1989,
    quote="One at a time you turn the slips face up. The aim is to stop turning when you come to the number that you "
    "guess to be the largest of the series. You cannot go back and pick up a previously turned slip. If you turn over "
    "all slips, then of course you must pick the last one turned.",
)

#: The cases' numbers of applicants; the exhibit's first round's seed and the rounds at a press.
_KEPLER_N = 11
_HUNDRED = 100
_THOUSAND = 1000
_SEED = 1960
_ROUNDS = 1000


def _sum_1989(n: int, r: int) -> Fraction:
    """Ferguson's ``φ_n(r) = ((r − 1)/n)·Σ_{j=r}^{n} 1/(j − 1)``, ``1/n`` for ``r = 1``, in fractions."""
    if r == 1:
        return Fraction(1, n)
    return Fraction(r - 1, n) * sum(Fraction(1, j - 1) for j in range(r, n + 1))


def _best_by_sum(n: int) -> tuple[int, Fraction]:
    """The ``r`` that maximises Ferguson's sum, found by trying every one, and its value."""
    values = [(_sum_1989(n, r), -r) for r in range(1, n + 1)]
    value, minus_r = max(values)
    return -minus_r, value


def _first_by_eq4(n: int) -> int:
    """Ferguson's eq. 4: the smallest ``r`` with ``Σ_{k=r+1}^{n} 1/(k − 1) ≤ 1``, in fractions."""
    return min(r for r in range(1, n + 1) if sum(Fraction(1, k - 1) for k in range(r + 1, n + 1)) <= 1)


def _three_by_hand() -> float:
    """German Wikipedia's example: the six orders of qualities 1, 2, 3 (3 the
    best); the first turned away, the second taken if better than the first,
    otherwise the third. The share of the orders that end with the 3."""
    wins = 0
    orders = list(itertools.permutations((1, 2, 3)))
    for first, second, third in orders:
        taken = second if second > first else third
        wins += taken == 3
    return wins / len(orders)


def _two_by_exercise(n: int) -> float:
    """Ferguson's exercise 3(a) plus 3(b) for every pair ``2 ≤ r ≤ s ≤ n``, in
    fractions, and the largest: the best pair of thresholds by hand."""
    # The sums from k = 2 up to each bound, and the tails from each s to n, kept once.
    ones, weighted, tails = [Fraction(0)] * (n + 2), [Fraction(0)] * (n + 2), [Fraction(0)] * (n + 2)
    for k in range(2, n + 1):
        ones[k + 1] = ones[k] + Fraction(1, k - 1)
        weighted[k + 1] = weighted[k] + Fraction(n - k, k - 1)
    for k in range(n, 2, -1):
        tails[k] = tails[k + 1] + Fraction(1, (k - 1) * (k - 2))
    best = Fraction(0)
    for r in range(2, n + 1):
        for s in range(max(r, 3), n + 1):
            tail = (s - 2) * tails[s]
            first = ones[s] - ones[r] + tail
            second = Fraction(1, n - 1) * (weighted[s] - weighted[r]) + tail
            best = max(best, Fraction(r - 1, n) * (first + second))
    return float(best)


def _rounds_share() -> float:
    """The share of the page's thousand rounds, 37 of 100 looked at, that end with the best."""
    found = engine.rounds(engine.Rule(applicants=_HUNDRED, look=37, look_two=_HUNDRED), _SEED, _ROUNDS)
    return sum(1 for _, place in found if place == 1) / len(found)


def _setting(
    n: int, look: int, goal: str = "best", look_two: int | None = None, **more: float
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the applicants, those only looked at,
    those before a second best counts (all of them for the best), the goal,
    the exhibit's first round, and what the case adds."""
    out: dict[str, float | str] = {
        "applicants": float(n),
        "look": float(look),
        "look_two": float(n if look_two is None else look_two),
        "goal": goal,
        "seed": float(_SEED),
    }
    out.update(more)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="three",
        unit="",
        # Three of six orders end with the best: 1/2, as for the second taken blind.
        expected=_three_by_hand,
        measured=lambda: engine.figures(engine.Rule(applicants=3, look=1, look_two=3), "best").chance,
        # Halves and thirds in floating point: only the last bits may differ.
        tolerance=1e-12,
        sources=(_EXAMPLE_DE, _TABLE),
        setting=_setting(3, 1),
    ),
    Case(
        key="kepler",
        unit="",
        # Σ_{k=6}^{11} 1/(k−1) = 0.8456 ≤ 1 < 1.0956 = Σ_{k=5}^{11}: take from the fifth on, the first four looked at.
        expected=lambda: float(_first_by_eq4(_KEPLER_N)),
        measured=lambda: float(
            engine.figures(engine.Rule(applicants=_KEPLER_N, look=0, look_two=11), "best").best_look + 1
        ),
        # A whole number either way.
        tolerance=1e-12,
        sources=(_KEPLER, _TABLE),
        setting=_setting(_KEPLER_N, 4),
    ),
    Case(
        key="hundred",
        unit="",
        # (37/100)·(1/37 + 1/38 + … + 1/99) = 0.371043, the largest of the hundred r.
        expected=lambda: float(_best_by_sum(_HUNDRED)[1]),
        measured=lambda: engine.figures(engine.Rule(applicants=_HUNDRED, look=37, look_two=_HUNDRED), "best").chance,
        # A sum of 63 fractions against the engine's stage by stage: rounding only.
        tolerance=1e-12,
        sources=(_SUM_1989, _RULE, _RULE_EN),
        setting=_setting(_HUNDRED, 37),
    ),
    Case(
        key="limit",
        unit="",
        # 1/e = 0.367879; a thousand applicants, 368 looked at, give 0.368196, 0.086 % more.
        expected=lambda: math.exp(-1),
        measured=lambda: (
            engine.figures(engine.Rule(applicants=_THOUSAND, look=0, look_two=_THOUSAND), "best").best_chance
        ),
        # The sum approaches its integral in steps of 1/n: a thousandth at a thousand.
        tolerance=1e-3,
        sources=(_LIMIT_1989, _PROPORTION),
        setting=_setting(_THOUSAND, 368),
    ),
    Case(
        key="two_best",
        unit="",
        # The best pair: from the 35th a best so far, from the 67th a second best too, 0.579561.
        expected=lambda: _two_by_exercise(_HUNDRED),
        measured=lambda: engine.figures(engine.Rule(applicants=_HUNDRED, look=0, look_two=_HUNDRED), "two").best_chance,
        # Two sums in fractions, every pair tried, against the backward induction: rounding only.
        tolerance=1e-12,
        sources=(_TWO, _LAST),
        setting=_setting(_HUNDRED, 34, "two", 66),
    ),
    Case(
        key="rounds",
        unit="",
        # 372 of 1000 rounds end with the best, against 0.371043.
        expected=lambda: float(_sum_1989(_HUNDRED, 38)),
        measured=_rounds_share,
        # Three standard errors of a thousand rounds, √(0.371·0.629/1000) = 0.0153 each: 12.4 % of the chance.
        tolerance=0.124,
        sources=(_RULE, _SUM_1989),
        setting=_setting(_HUNDRED, 37, rounds=float(_ROUNDS)),
    ),
)
