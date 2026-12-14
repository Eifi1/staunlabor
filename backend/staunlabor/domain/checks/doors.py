"""The three doors, checked: switching with three doors against the two thirds
the sources state; with ten doors, one opened and all but one, against D. L.
Ferguson's generalisation; a host who opens a door at random against
Rosenthal's half ("Monty Fall"); and a thousand seeded games of switching
against the two thirds, within three standard errors.

The chances here are the sources' formulas, worked as fractions; the engine
counts every place of the car, every first pick and every set of doors the
host may open there. A share counted from random games is allowed three of
its standard errors, and the case's words say why.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import monty_hall as engine

_WIKIPEDIA = Source(
    cite="Wikipedia, “Monty Hall problem”, introduction",
    url="https://en.wikipedia.org/wiki/Monty_Hall_problem",
    quote="By the standard assumptions, the switching strategy has a 2/3 probability of winning the car, while the "
    "strategy of keeping the initial choice has only a 1/3 probability. When the player first makes their choice, "
    "there is a 2/3 chance that the car is behind one of the doors not chosen. This probability does not change "
    "after the host reveals a goat behind one of the unchosen doors.",
)
_ROSENTHAL_HALL = Source(
    cite="J. S. Rosenthal, “Monty Hall, Monty Fall, Monty Crawl”, Math Horizons, September 2008, pp. 5–7, §2",
    url="https://probability.ca/jeff/writing/montyfall.pdf",
    quote="Most people believe, upon first hearing this problem, that the car is equally likely to be behind either "
    "of the two unopened doors, so the probability of winning is 1/2 regardless of whether you stick or switch. "
    "However, in fact the probabilities of winning are 1/3 if you stick, and 2/3 if you switch [3].",
)
_FERGUSON = Source(
    cite="Wikipedia, “Monty Hall problem”, §Variants, N doors (D. L. Ferguson, in S. Selvin, “On the Monty Hall "
    "problem”, The American Statistician 29 (3), 1975, p. 134)",
    url="https://en.wikipedia.org/wiki/Monty_Hall_problem#N_doors",
    quote="D. L. Ferguson suggests an N-door generalization of the original problem in which the host opens p "
    "losing doors and then offers the player the opportunity to switch; in this variant switching wins with "
    "probability \\frac{1}{N} \\cdot \\frac{N-1}{N-p-1}. This probability is always greater than 1/N, therefore "
    "switching always brings an advantage.",
)
_ALL_BUT_ONE = Source(
    cite="Wikipedia, “Monty Hall problem”, §Variants, N doors",
    url="https://en.wikipedia.org/wiki/Monty_Hall_problem#N_doors",
    quote="At the other extreme, if the host opens all losing doors but one (p = N − 2) the advantage increases as "
    "N grows large (the probability of winning by switching is (N − 1)/N, which approaches 1 as N grows very "
    "large).",
)
_SAVANT = Source(
    cite="M. vos Savant, “Ask Marilyn”, Parade, 9 September 1990, as quoted in Wikipedia, “Monty Hall problem”",
    url="https://en.wikipedia.org/wiki/Monty_Hall_problem",
    quote="Suppose there are a million doors, and you pick door #1. Then the host, who knows what's behind the "
    "doors and will always avoid the one with the prize, opens them all except door #777,777. You'd switch to that "
    "door pretty fast, wouldn't you?",
)
_ROSENTHAL_FALL = Source(
    cite="J. S. Rosenthal, “Monty Hall, Monty Fall, Monty Crawl”, Math Horizons, September 2008, pp. 5–7, §2 and §4",
    url="https://probability.ca/jeff/writing/montyfall.pdf",
    quote="Monty Fall Problem: In this variant, once you have selected one of the three doors, the host slips on a "
    "banana peel and accidentally pushes open another door, which just happens not to contain the car. […] In the "
    "Monty Fall problem, suppose you select Door #1, and the host then falls against Door #3. The probabilities "
    "that Door #3 happens not to contain a car, if the car is behind Door #1, #2, and #3, are respectively 1, 1, "
    "and 0. Hence, the probabilities that the car is actually behind each of these three doors are respectively "
    "1/2, 1/2, and 0.",
)
_FALL_TABLE = Source(
    cite="Wikipedia, “Monty Hall problem”, §Variants, table “Possible host behaviors in unspecified problem”",
    url="https://en.wikipedia.org/wiki/Monty_Hall_problem",
    quote='"Monty Fall" or "Ignorant Monty": The host does not know what lies behind the doors, and opens one '
    "at random that happens not to reveal the car. | Switching wins the car half of the time.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np. […] The variance is: \\operatorname{Var}(X) = npq = np(1 - p).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)


def _not_chosen() -> Fraction:
    """Three doors: the car is behind one of the two not chosen with 2/3, and
    all of it rests on the one the host leaves closed."""
    return 1 - Fraction(1, 3)


def _ferguson(doors: int, opened: int) -> Fraction:
    """Ferguson's (1/N)·(N − 1)/(N − p − 1), with N doors and p opened."""
    return Fraction(1, doors) * Fraction(doors - 1, doors - opened - 1)


def _fall() -> Fraction:
    """Rosenthal's proportionality: the chances that the door the host falls
    against shows no car, if the car is behind door 1, 2 or 3, are 1, 1 and
    0; the car's chances after it are in the same proportion."""
    likelihoods = (Fraction(1), Fraction(1), Fraction(0))
    return likelihoods[1] / sum(likelihoods)


def _setting(doors: int, opened: int, host: str, **more: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the doors, how many the host opens,
    who he is and, for a run, its games and seed."""
    return {"doors": doors, "opened": opened, "host": host, **more}


#: The run: the exhibit's three doors, a thousand games, the exhibit's seed.
_RUN_GAMES = 1000


def _run_share() -> float:
    run = engine.play(engine.EXHIBIT_DOORS, engine.EXHIBIT_OPENED, "knows", _RUN_GAMES, engine.EXHIBIT_SEED)
    return run.switch[-1] / run.counted[-1]


def _run_tolerance() -> float:
    """Three standard errors of the share of a thousand games, √(p·(1 − p)/N)
    with p = 2/3, over p: a run strays further about three times in a
    thousand."""
    p = 2 / 3
    return 3 * math.sqrt(p * (1 - p) / _RUN_GAMES) / p


CASES: tuple[Case, ...] = (
    Case(
        key="three_doors",
        unit="",
        expected=lambda: float(_not_chosen()),
        measured=lambda: engine.chances(3, 1, "knows").switch,
        # Whole numbers of cases, divided once: rounding only.
        tolerance=1e-12,
        sources=(_WIKIPEDIA, _ROSENTHAL_HALL),
        setting=_setting(3, 1, "knows"),
    ),
    Case(
        key="ten_one",
        unit="",
        expected=lambda: float(_ferguson(10, 1)),
        measured=lambda: engine.chances(10, 1, "knows").switch,
        tolerance=1e-12,
        sources=(_FERGUSON,),
        setting=_setting(10, 1, "knows"),
    ),
    Case(
        key="ten_all_but_one",
        unit="",
        expected=lambda: float(_ferguson(10, 8)),
        measured=lambda: engine.chances(10, 8, "knows").switch,
        tolerance=1e-12,
        sources=(_FERGUSON, _ALL_BUT_ONE, _SAVANT),
        setting=_setting(10, 8, "knows"),
    ),
    Case(
        key="monty_fall",
        unit="",
        expected=lambda: float(_fall()),
        measured=lambda: engine.chances(3, 1, "random").switch,
        tolerance=1e-12,
        sources=(_ROSENTHAL_FALL, _FALL_TABLE),
        setting=_setting(3, 1, "random"),
    ),
    Case(
        key="seeded_run",
        unit="",
        expected=lambda: 2 / 3,
        measured=_run_share,
        tolerance=_run_tolerance(),
        sources=(_MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting=_setting(3, 1, "knows", games=_RUN_GAMES, seed=engine.EXHIBIT_SEED),
    ),
)
