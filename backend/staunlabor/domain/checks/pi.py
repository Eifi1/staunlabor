"""Your birthday in π, checked: the engine's digits against published ones (the
six 9s from the 762nd decimal, the count of every digit in the first million),
its chance to find a string against the Pi-Search page's formula, for six
digits in a million decimals and in ten million, the real decimals against
that chance, and the wait for a string that overlaps itself against the fair
casino's payout.

The expected values are worked here: the published counts one by one, the
chance by the source's binomial ``1 − (1 − 0.1^d)^N`` (the
engine takes the Poisson form over ``N − d + 1`` places), the wait by paying
out every gambler of the casino still in the game, and the share's allowance
from the binomial's moments.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pi_digits as engine

_SIX_NINES = Source(
    cite="Wikipedia, “Six nines in pi”, introduction and §Related statistics",
    url="https://en.wikipedia.org/wiki/Six_nines_in_pi",
    quote="A sequence of six consecutive nines occurs in the decimal representation of the number pi (π), starting "
    "at the 762nd decimal place. […] The next sequence of six consecutive identical digits is again composed of "
    "9s, starting at position 193,034.",
)
_COUNTS = Source(
    cite="University of Exeter, Quantum Systems and Nanomaterials, “Digits of pi”",
    url="https://www.exeter.ac.uk/research-centres/quantum-systems-and-nanomaterials/pi/",
    # The page's first fifty decimals, which it prints unbroken before this,
    # are left out: fifty digits in a row ran past a phone's screen.
    quote="The value of Pi here is taken from Scott Hemphill's computed value. The first 1000000 decimal places "
    "contain: 99959 0s, 99758 1s, 100026 2s, 100229 3s, 100230 4s, 100359 5s, 99548 6s, 99800 7s, 99985 8s and "
    "100106 9s. […] There are no occurrences of the sequence 123456 in the first million digits […] The millionth "
    "digit after the decimal point is a '1'",
)
_ODDS = Source(
    cite="D. Andersen, The Pi-Search Page, “Probability of Finding Strings In Pi”",
    url="https://www.angio.net/pi/whynotpi.html",
    quote="if we view Pi as a big, random string of numbers (which is close enough for our purposes), then we can "
    "figure out the odds of finding any string in the first 100 million digits of Pi: Number Length / Chance of "
    "Finding […] 7 / 99.995% […] 8 / 63% […] Putting that all together, we know that the chances of finding a "
    'search string at any position are 0.1^d, where "d" is the length of our search string. So the entire '
    "probability is 1 - (1 - 0.1^d)^N.",
)
_MOMENTS = Source(
    cite="Wikipedia, “Binomial distribution”, §Properties, Expected value and variance",
    url="https://en.wikipedia.org/wiki/Binomial_distribution",
    quote="If X ~ B(n, p), that is, X is a binomially distributed random variable, n being the total number of "
    "experiments and p the probability of each experiment yielding a successful result, then the expected value "
    "of X is: \\operatorname{E}[X] = np.",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)
_CASINO = Source(
    cite="A. Lelkes, “Martingales and the Optional Stopping Theorem”, Math ∩ Programming (J. Kun), 2014, §The "
    "Geometric Distribution and the ABRACADABRA Problem",
    url="https://jeremykun.com/2014/03/03/martingales-and-the-optional-stopping-theorem/",
    quote="Note that the only winners in the last round are the players who bet on A. How many of them are there? "
    "There is one that just came in before the last keystroke and this was his first bet. He wins 26 dollars. "
    "There was one who came three keystrokes earlier and he made four successful bets (ABRA). He wins $ 26^4$. "
    "Finally there is the luckiest gambler who went through the whole ABRACADABRA sequence, his prize will be "
    "$ 26^{11}$. Thus our casino will have to give out $ 26^{11}+26^4+26$ dollars in total […] Our income is $ T$ "
    "dollars, the expected value of our expenses is $ 26^{11}+26^4+26$ dollars, thus $ E(T)=26^{11}+26^4+26$.",
)

#: The source's counts of 0 … 9 in the first million decimals.
_PUBLISHED = (99959, 99758, 100026, 100229, 100230, 100359, 99548, 99800, 99985, 100106)
_DECIMALS = 1_000_000
_STATION = 10_000_000
_DIGITS = 6
_FEYNMAN = "999999"
_REPEATED = "111111"


def _agreeing(counts: tuple[int, ...]) -> float:
    """How many of the ten digits stand as often as the source counts them."""
    return float(sum(mine == theirs for mine, theirs in zip(counts, _PUBLISHED, strict=True)))


def _odds(decimals: int, digits: int) -> float:
    """The source's ``1 − (1 − 0.1^d)^N``, its power taken through logarithms
    so that a million factors of ``1 − 10⁻⁶`` keep their digits."""
    return -math.expm1(decimals * math.log1p(-(0.1**digits)))


def _casino(string: str, symbols: int = 10) -> int:
    """The casino's payout when ``string`` first appears: a gambler who came in
    ``j`` symbols before the end has won every bet, ``symbols^j``, exactly when
    the last ``j`` symbols are the first ``j``; every other has lost."""
    return sum(symbols**j for j in range(1, len(string) + 1) if string[-j:] == string[:j])


def _share_tolerance() -> float:
    """Three standard errors of the share of the 10⁶ strings, √(p·(1 − p)/M),
    over p: a share further off would happen about three times in a thousand
    for random digits."""
    p = _odds(_DECIMALS, _DIGITS)
    return 3 * math.sqrt(p * (1 - p) / 10**_DIGITS) / p


#: The engine takes N − d + 1 places where the source takes N, and the
#: exponential where the source takes the power: together 3.2 parts in a
#: million at a million decimals, a third of the allowance.
_FORM = 1e-5


CASES: tuple[Case, ...] = (
    Case(
        key="feynman",
        unit="",
        expected=lambda: 762.0,
        measured=lambda: float(engine.search(_FEYNMAN).first or 0),
        tolerance=0.0,
        sources=(_SIX_NINES,),
        setting={"string": _FEYNMAN},
    ),
    Case(
        key="counts",
        unit="",
        expected=lambda: float(len(_PUBLISHED)),
        measured=lambda: _agreeing(engine.digit_counts()),
        tolerance=0.0,
        sources=(_COUNTS,),
        setting={"decimals": _DECIMALS},
    ),
    Case(
        key="million",
        unit="",
        expected=lambda: _odds(_DECIMALS, _DIGITS),
        measured=lambda: engine.found_chance(_DECIMALS, _DIGITS),
        tolerance=_FORM,
        sources=(_ODDS,),
        setting={"decimals": _DECIMALS, "digits": _DIGITS},
    ),
    Case(
        key="station",
        unit="",
        expected=lambda: _odds(_STATION, _DIGITS),
        measured=lambda: engine.found_chance(_STATION, _DIGITS),
        tolerance=_FORM,
        sources=(_ODDS,),
        setting={"decimals": _STATION, "digits": _DIGITS},
    ),
    Case(
        key="share",
        unit="",
        expected=lambda: _odds(_DECIMALS, _DIGITS),
        measured=lambda: engine.string_share(_DIGITS),
        tolerance=_share_tolerance(),
        sources=(_ODDS, _MOMENTS, _STANDARD_ERROR),
        derived=True,
        setting={"decimals": _DECIMALS, "digits": _DIGITS},
    ),
    Case(
        key="wait",
        unit="",
        expected=lambda: float(_casino(_REPEATED)),
        measured=lambda: float(engine.expected_wait(_REPEATED)),
        tolerance=0.0,
        sources=(_CASINO,),
        derived=True,
        setting={"string": _REPEATED},
    ),
)
