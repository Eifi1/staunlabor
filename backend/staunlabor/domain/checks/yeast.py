"""Growth that levels off, checked: the yeast after ten hours against the value
Raymond Pearl's table gives for his fit to Carlson's measurements; the most yeast
grown in an hour against the most Carlson measured; the first doubling against
``ln 2/r``; the fastest growth, and so the largest lasting harvest, against
English Wikipedia's ``K·r/4``; the level a harvest of 50 an hour settles at,
against the balance ``r·N·(1 − N/K) = H`` solved by hand; and the hour a harvest of
100 empties the flask, against the time each unit takes to go, summed.

The task's references were written from memory. Carlson's paper (1913) was not
read; his nineteen amounts and Pearl's fit are read from the scan of Pearl's book
of 1925 at the Internet Archive, whose equation prints 66.5 for the 665 its table
is computed with, and days for hours. Pearl's article of 1927 (*Q. Rev. Biol.* 2,
532) was not read: the publisher refuses automated readers. Verhulst (1838) was
not read; Wikipedia credits him.

What is measured is the engine's :func:`~staunlabor.domain.experiments.logistic_growth.amount`
and :func:`~staunlabor.domain.experiments.logistic_growth.figures`, the numbers
the page shows through its port (``simulate/yeast.ts``, held to the engine by
``engine-cases.json``). The expected values are the sources' formulas worked by
hand, Pearl's numbers written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import logistic_growth as engine

_URL_PEARL = "https://archive.org/details/biologyofpopulat0000pear"
_URL_MSY = "https://en.wikipedia.org/wiki/Maximum_sustainable_yield"
_URL_LOGISTIC = "https://en.wikipedia.org/wiki/Logistic_function"
_CITE_PEARL = "R. Pearl, The Biology of Population Growth (New York: Knopf, 1925)"

_FIT = Source(
    cite=f"{_CITE_PEARL}, p. 10, eq. (iv)",
    url=_URL_PEARL,
    quote="The smooth curve is the graph of equation (iv) fitted to the observations in my laboratory. Carlson "
    "himself used a form of the logistic curve to describe this yeast growth. y = 66.5/(1 + e^(4.1896 − 0.5355x)), "
    "where y = quantity of yeast and x = time of growth in days.",
)
_TABLE = Source(
    cite=f"{_CITE_PEARL}, Appendix, Table 4, p. 217",
    url=_URL_PEARL,
    quote="The Growth of a Population of Yeast Cells. (Carlson's Data) … Days of Growth | Quantity of yeast: "
    "Observed | Calculated … 0 | 9.6 | 9.9 … 7 | 257.3 | 260.3 … 8 | 350.7 | 348.2 … 10 | 513.3 | 506.9 … "
    "18 | 661.8 | 662.1 … Root mean square deviation 3.59",
)
_HOURS = Source(
    cite="D. Lomen, D. Lovelock, Differential Equations: Graphics, Models, Data, data set for chapter 2, "
    "University of Arizona",
    url="https://math.arizona.edu/~dsl/byeast.htm",
    quote="This shows the amount of yeast (second column) as a function of time in hours (first column). Data from "
    "“Growth of Yeast” by T. Carlson, Biochemische Zeitschrift, Volume 57, 1913, page 313.",
)
_LAW = Source(
    cite="Wikipedia, “Logistic function”, §In ecology: modeling population growth",
    url=_URL_LOGISTIC,
    quote="Letting P represent population size (N is often used in ecology instead) and t represent time, this model "
    "is formalized by the differential equation: dP/dt = rP(1 − P/K), where the constant r defines the growth rate "
    "and K is the carrying capacity. In the equation, the early, unimpeded growth rate is modeled by the first term "
    "+rP.",
)
_DOUBLING = Source(
    cite="Wikipedia, “Doubling time”",
    url="https://en.wikipedia.org/wiki/Doubling_time",
    quote="When the relative growth rate (not the absolute growth rate) is constant, the quantity undergoes "
    "exponential growth and has a constant doubling time or period, which can be calculated directly from the growth "
    "rate. This time can be calculated by dividing the natural logarithm of 2 by the exponent of growth",
)
_MOST = Source(
    cite="Wikipedia, “Maximum sustainable yield”, §MSY model",
    url=_URL_MSY,
    quote="The formula for maximum sustained harvest (H) is one-fourth the maximum population or carrying capacity (K) "
    "times the intrinsic rate of growth (r). H = Kr/4",
)
_BALANCE = Source(
    cite="Wikipedia, “Maximum sustainable yield”, §MSY model, eq. 1.3",
    url=_URL_MSY,
    quote="The simplest way to model harvesting is to modify the logistic equation so that a certain number of "
    "individuals is continuously removed: dN/dt = rN(1 − N/K) − H … This occurs when the population growth rate is "
    "the same as the harvest rate: rN(1 − N/K) = H",
)
_TOO_MUCH = Source(
    cite="Wikipedia, “Maximum sustainable yield”, §Implications of MSY model",
    url=_URL_MSY,
    quote="If a constant number of individuals is harvested from a population at a level greater than the MSY, the "
    "population will decline to extinction. Harvesting below the MSY level leads to a stable equilibrium population "
    "if the starting population is above the unstable equilibrium population size.",
)

#: Pearl's fit, written out again by hand, and the hour the harvest begins.
_K = 665.0
_R = 0.5355
_A = 4.1896
_FROM_H = 18.0
#: The harvests of the last two cases.
_LASTS = 50.0
_EMPTIES = 100.0

_PAGE = engine.Flask()


def _setting(hour: float, harvest: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Carlson's yeast with Pearl's fit, the
    case's harvest, and the hour the flask is shown at."""
    return {
        "r_per_h": _R,
        "capacity": _K,
        "start": _K / (1 + math.exp(_A)),
        "harvest_per_h": harvest,
        "harvest_from_h": _FROM_H,
        "hour": hour,
    }


def _emptied_by_hand() -> float:
    """``18 + ∫₀^N dN/(H − r·N·(1 − N/K))`` from the 662.2 units of hour 18, by
    Simpson's rule: the time each unit takes to go, summed."""
    begun = _K / (1 + math.exp(_A - _R * _FROM_H))
    steps = 2000
    width = begun / steps

    def slowness(n: float) -> float:
        return 1 / (_EMPTIES - _R * n * (1 - n / _K))

    inner = sum((4 if i % 2 else 2) * slowness(i * width) for i in range(1, steps))
    return _FROM_H + (slowness(0.0) + inner + slowness(begun)) * width / 3


CASES: tuple[Case, ...] = (
    Case(
        key="pearl",
        unit="",
        # The table's "Calculated" at 10; the 66.5 of the printed equation would give 50.7.
        expected=lambda: 506.9,
        measured=lambda: engine.amount(_PAGE, 10.0),
        # Printed to a tenth: half of it, 0.05 of 506.9, is 1.0·10⁻⁴.
        tolerance=1e-4,
        sources=(_FIT, _TABLE, _HOURS),
        setting=_setting(10.0),
    ),
    Case(
        key="steepest",
        unit="",
        # Carlson's largest hour, the eighth: 350.7 − 257.3 = 93.4; the curve's 87.8.
        expected=lambda: 350.7 - 257.3,
        measured=lambda: engine.amount(_PAGE, 8.0) - engine.amount(_PAGE, 7.0),
        # The curve misses an amount by 3.59 on average, a difference of two by √2 of
        # it, 5.1; allowed twice that, 10.9 % of 93.4.
        tolerance=0.109,
        sources=(_TABLE, _HOURS),
        setting=_setting(8.0),
    ),
    Case(
        key="doubling",
        unit="h",
        # ln 2/0.5355 = 1.294 h; the first doubling, 9.9 to 19.9 units, takes 1.323 h.
        expected=lambda: math.log(2) / _R,
        measured=lambda: engine.figures(_PAGE).doubled_h or 0.0,
        # The rate holds where the flask is empty; of its room 1.5 % is taken at the
        # start and 3.0 % at the doubling, and by no more is the growth slowed.
        tolerance=0.03,
        sources=(_LAW, _DOUBLING),
        setting=_setting(0.0),
    ),
    Case(
        key="fastest",
        unit="1/h",
        # 665·0.5355/4 = 89.03 an hour, where the curve is half full.
        expected=lambda: _K * _R / 4,
        measured=lambda: engine.growth(_PAGE, engine.amount(_PAGE, engine.figures(_PAGE).turn_h or 0.0)),
        tolerance=1e-9,
        sources=(_MOST, _LAW),
        setting=_setting(_A / _R),
    ),
    Case(
        key="settles",
        unit="",
        # 332.5·(1 + √(1 − 50/89.03)) = 552.6, where as much grows back as is taken.
        expected=lambda: _K / 2 * (1 + math.sqrt(1 - 4 * _LASTS / (_R * _K))),
        measured=lambda: engine.amount(engine.Flask(harvest_per_h=_LASTS), 120.0),
        # 102 hours on, the stock is some 10⁻¹⁴ above its level.
        tolerance=1e-9,
        sources=(_BALANCE, _TOO_MUCH),
        setting=_setting(48.0, _LASTS),
        derived=True,
    ),
    Case(
        key="emptied",
        unit="h",
        # Eleven more an hour than can grow back at best: empty at hour 44.2.
        expected=_emptied_by_hand,
        measured=lambda: engine.figures(engine.Flask(harvest_per_h=_EMPTIES)).empty_h or 0.0,
        # Simpson's rule over 2000 steps: some 10⁻¹².
        tolerance=1e-9,
        sources=(_BALANCE, _TOO_MUCH),
        setting=_setting(_FROM_H, _EMPTIES),
        derived=True,
    ),
)
