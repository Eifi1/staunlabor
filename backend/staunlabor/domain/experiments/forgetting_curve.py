"""How fast one forgets (the page ``forgetting``): what is left of a thing learned, and when one repeat helps it most.

**Once learned, then left** (:func:`saved`). Hermann Ebbinghaus learned rows of nonsense syllables and learned them again after
20 minutes to 31 days; what he measured is the share of the learning time he saved the second time. For it he wrote (*Memory*,
1885, English 1913, section 29) ``b = 100·k/((log t)^c + k)``, ``k = 1.84``, ``c = 1.25``, ``t`` in minutes "counting from one
minute before the end of the learning", so that all is saved at the moment the learning ends. A "shorthand statement", in his
own words, for one person: himself. Murre and Dros (PLoS ONE 10, 2015, e0120644) repeated it with one other person and give the
savings of all four people measured in this way (:data:`SAVINGS`, their Table 3).

**Repeated once** (:func:`recall`). Cepeda, Vul, Rohrer, Wixted and Pashler (Psychological Science 19, 2008, 1095) taught 1,354
people 32 facts, let them repeat after a gap of 0 to 105 days, and asked them 7 to 350 days after the repeat. Through the shares
recalled they laid a surface, of the gap ``g`` and the delay ``t``, both in days: ``A·(b·t + 1)^(−R)``, what is known right after
the repeat ``A = p + (1 − p)·e^(−a·g)``, the rate of forgetting ``R = 1 + c·(ln(g + 1) − d)²``. Its five numbers are theirs. From
it follow here the best gap (:func:`best_gap`), the time until half is gone, and the day from which a gap beats none.

**What it leaves out.** It is a fit to one experiment's means, not a mechanism; only one repeat; nothing about how well the facts
were learned, what they mean to someone, or sleep. In the corner "no gap, 350 days" it lies far below the measurement: it makes
best gap's recall five times that without one, where 77 % more was measured. Its best gaps are longer than those the authors read
from curves through their points for tests after 7, 35 and 70 days, and shorter for 350 (:data:`MEASURED_BEST_D`).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Ebbinghaus's two numbers.
K = 1.84
POWER = 1.25
#: The surface's five numbers (Cepeda et al. 2008, Fig. 4).
SCALE = 0.011
FLOOR = 0.760
FADE = 0.017
BEND = 0.092
MIDDLE = 3.453
#: What was measured: gaps and delays, days, and how many facts.
GAP_D = (0.0, 105.0)
DELAY_D = (7.0, 350.0)
FACTS = 32
#: The page's first card: from six minutes to 31 days after learning, hours.
AFTER_H = (0.1, 744.0)
#: Murre and Dros 2015, Table 3: hours after learning, and the share saved by Ebbinghaus, Mack, Seitz and Dros.
SAVINGS = (
    (1 / 3, 0.582, 0.544, 0.442, 0.472),
    (1.0, 0.442, 0.432, 0.325, 0.373),
    (9.0, 0.358, 0.285, 0.270, 0.276),
    (24.0, 0.337, 0.316, 0.270, 0.317),
    (48.0, 0.278, 0.365, 0.286, 0.230),
    (144.0, 0.254, 0.309, 0.205, 0.168),
    (744.0, 0.211, 0.258, 0.201, 0.041),
)
#: Cepeda et al. 2008: the delays, and the best gaps the authors read from smooth curves through their recall points, days.
MEASURED_BEST_D = ((7.0, 3.0), (35.0, 8.0), (70.0, 12.0), (350.0, 27.0))


@dataclass(frozen=True)
class Plan:
    """When to repeat and when it counts: the gap from learning to the repeat and the delay from there to the test, days; and
    for the first card, how long ago something was learned and then left, hours."""

    gap_d: float = 1.0
    delay_d: float = 70.0
    after_h: float = 1.0


@dataclass(frozen=True)
class Figures:
    #: The share of the learning time saved after ``after_h``.
    saved: float
    #: The share recalled on the test day with the gap, without one, and with the best one.
    recall: float
    recall_none: float
    recall_best: float
    #: The gap that is best for the delay, days.
    best_d: float
    #: Days after the repeat until half is gone, with the gap and without.
    half_d: float
    half_none_d: float
    #: Days after the repeat from which the gap beats none; nothing without a gap.
    overtakes_d: float | None


def _checked(p: Plan) -> None:
    if not GAP_D[0] <= p.gap_d <= GAP_D[1]:
        raise ValueError("the repeat comes 0 to 105 days after learning")
    if not DELAY_D[0] <= p.delay_d <= DELAY_D[1]:
        raise ValueError("the test comes 7 to 350 days after the repeat")


def saved(after_h: float) -> float:
    """The share of the learning time saved, ``after_h`` hours after learning (Ebbinghaus)."""
    if not 0 <= after_h <= AFTER_H[1]:
        raise ValueError("learned at most 31 days ago")
    return K / (math.log10(60 * after_h + 1) ** POWER + K)


def fresh(gap_d: float) -> float:
    """``A``: the share known right after a repeat ``gap_d`` days after learning."""
    return FLOOR + (1 - FLOOR) * math.exp(-FADE * gap_d)


def rate(gap_d: float) -> float:
    """``R``: how fast it is forgotten after that repeat."""
    return 1 + BEND * (math.log(gap_d + 1) - MIDDLE) ** 2


def recall(gap_d: float, day: float) -> float:
    """The share recalled ``day`` days after a repeat that came ``gap_d`` days after learning."""
    if not (gap_d >= 0 and day >= 0):
        raise ValueError("a gap and a day are naught or more")
    return fresh(gap_d) * (SCALE * day + 1) ** -rate(gap_d)


def best_gap(delay_d: float) -> float:
    """The gap with the highest recall ``delay_d`` days after the repeat: where a longer gap loses as much right after the repeat
    (``A``) as it wins in slower forgetting (``R``). It lies below ``e^d − 1``, 31 days, where ``R`` is smallest; found by halving."""
    stretch = math.log(SCALE * delay_d + 1)
    low, high = 0.0, math.exp(MIDDLE) - 1
    for _ in range(60):
        g = (low + high) / 2
        lost = (1 - FLOOR) * FADE * math.exp(-FADE * g) / fresh(g)
        won = 2 * BEND * (MIDDLE - math.log(g + 1)) / (g + 1) * stretch
        low, high = (g, high) if won > lost else (low, g)
    return (low + high) / 2


def half_life(gap_d: float) -> float:
    """Days after the repeat until half of all the facts are gone."""
    return ((2 * fresh(gap_d)) ** (1 / rate(gap_d)) - 1) / SCALE


def overtakes(gap_d: float) -> float | None:
    """Days after the repeat from which this gap beats none, whose curve starts higher and falls faster."""
    if gap_d <= 0:
        return None
    return (fresh(gap_d) ** (1 / (rate(gap_d) - rate(0.0))) - 1) / SCALE


def figures(p: Plan) -> Figures:
    """The page's numbers for ``p``."""
    _checked(p)
    best_d = best_gap(p.delay_d)
    return Figures(
        saved=saved(p.after_h),
        recall=recall(p.gap_d, p.delay_d),
        recall_none=recall(0.0, p.delay_d),
        recall_best=recall(best_d, p.delay_d),
        best_d=best_d,
        half_d=half_life(p.gap_d),
        half_none_d=half_life(0.0),
        overtakes_d=overtakes(p.gap_d),
    )
