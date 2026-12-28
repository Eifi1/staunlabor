"""Spam or not, checked: Paul Graham's fifteen words and his two, as he prints their result; and derived: what a word never seen in
good mail weighs, the first mail in both mailboxes, and how much good mail the filter sorts out, counted in fractions.

The counts of words are the page's own invention and held to nothing outside. The page draws the browser port
(``simulate/spamfilter.ts``), held to this engine by ``simulate/cases``. The expected values are worked from the sources' numbers
and formulas, never the engine's.
"""

from __future__ import annotations

import math
from fractions import Fraction
from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import naive_bayes as engine

_PLAN = "https://www.paulgraham.com/spam.html"
_FIFTEEN = Source(
    cite='P. Graham, "A Plan for Spam" (August 2002), Appendix: Examples of Filtering',
    url=_PLAN,
    quote="madam 0.99 promotion 0.99 republic 0.99 shortest 0.047225013 mandatory 0.047225013 standardization 0.07347802 sorry "
    "0.08221981 supported 0.09019077 people's 0.09019077 enter 0.9075001 quality 0.8921298 organization 0.12454646 investment "
    "0.8568143 very 0.14758544 valuable 0.82347786 … If you combine these numbers according to Bayes' Rule, the resulting "
    "probability is .9027.",
)
_TWO = Source(
    cite='P. Graham, "A Plan for Spam" (August 2002)',
    url=_PLAN,
    quote='Based on my corpus, "sex" indicates a .97 probability of the containing email being a spam, whereas "sexy" indicates '
    ".99 probability. And Bayes' Rule, equally unambiguous, says that an email containing both words would, in the (unlikely) "
    "absence of any other evidence, have a 99.97% chance of being a spam.",
)
_RATIOS = Source(
    cite='Wikipedia, "Naive Bayes classifier", Document classification',
    url="https://en.wikipedia.org/wiki/Naive_Bayes_classifier",
    quote="Thus, the probability ratio p(S | D) / p(¬S | D) can be expressed in terms of a series of likelihood ratios. The actual "
    "probability p(S | D) can be easily computed from log (p(S | D) / p(¬S | D)) based on the observation that "
    "p(S | D) + p(¬S | D) = 1.",
)
_INDEPENDENT = Source(
    cite='Wikipedia, "Naive Bayes classifier", Document classification',
    url="https://en.wikipedia.org/wiki/Naive_Bayes_classifier",
    quote="Then the probability that a given document D contains all of the words w_i, given a class C, is p(D | C) = ∏_i p(w_i | C)",
)
_SUCCESSION = Source(
    cite='Wikipedia, "Rule of succession", Statement of the rule of succession',
    url="https://en.wikipedia.org/wiki/Rule_of_succession",
    quote="if we know nothing more about them, P(X_{n+1} = 1 | X_1 + ⋯ + X_n = s) = (s + 1)/(n + 2).",
)
#: Graham's fifteen, as quoted.
_WORDS = (
    *(0.99, 0.99, 0.99, 0.047225013, 0.047225013, 0.07347802, 0.08221981, 0.09019077),
    *(0.09019077, 0.9075001, 0.8921298, 0.12454646, 0.8568143, 0.14758544, 0.82347786),
)


def _combined(chances: tuple[float, ...]) -> float:
    """The engine's answer to words that say spam with these chances."""
    return 100 * engine.chance(sum(engine.weight(p, 1 - p) for p in chances))


def _setting(mailbox: str) -> dict[str, float | str]:
    return {"mail": engine.Setup().mail, "mailbox": mailbox, "learned": "own", "limit_pct": 90}


def _first_mail(good: tuple[int, ...]) -> float:
    """The first mail's chance, %: click, now, account and regards, with these counts in good mail and 50, 55, 35 and 30 in spam."""
    odds = math.prod((s + 1) / (g + 1) for s, g in zip((50, 55, 35, 30), good, strict=True))
    return 100 * odds / (1 + odds)


def _counted() -> float:
    """The good private mail sorted out at 90 %, %, in fractions: all mails whose odds are more than 9 to 1."""
    spam = [Fraction(n + 1, 102) for n in engine.COUNTS["spam"]]
    good = [Fraction(n + 1, 102) for n in engine.COUNTS["private"]]
    lost = Fraction(0)
    for mail in product((False, True), repeat=10):
        odds = math.prod((s / g for s, g, there in zip(spam, good, mail, strict=True) if there), start=Fraction(1))
        if odds > 9:
            lost += math.prod((g if there else 1 - g for g, there in zip(good, mail, strict=True)), start=Fraction(1))
    return float(100 * lost)


CASES: tuple[Case, ...] = (
    Case(
        key="fifteen",
        unit="%",
        expected=lambda: 90.27,
        measured=lambda: _combined(_WORDS),
        # He cuts after four digits: 0.90277.
        tolerance=1e-4,
        sources=(_FIFTEEN,),
        # Nothing to set: his words are not the page's.
        setting={},
    ),
    Case(
        key="two",
        unit="%",
        expected=lambda: 99.97,
        measured=lambda: _combined((0.97, 0.99)),
        # He gives four digits.
        tolerance=5e-5,
        sources=(_TWO,),
        setting={},
    ),
    Case(
        key="unseen",
        unit="",
        expected=lambda: (40 + 1) / (0 + 1),
        measured=lambda: math.exp(engine.figures(engine.Setup()).weights[0]),
        tolerance=1e-9,
        sources=(_SUCCESSION, _RATIOS),
        derived=True,
        setting={**_setting("private"), "mail": 1},
    ),
    Case(
        key="private",
        unit="%",
        expected=lambda: _first_mail((12, 25, 6, 70)),
        measured=lambda: 100 * engine.figures(engine.Setup()).chance,
        tolerance=1e-9,
        sources=(_RATIOS, _SUCCESSION),
        derived=True,
        setting=_setting("private"),
    ),
    Case(
        key="bank",
        unit="%",
        expected=lambda: _first_mail((10, 25, 65, 85)),
        measured=lambda: 100 * engine.figures(engine.Setup(mailbox="bank")).chance,
        tolerance=1e-9,
        sources=(_RATIOS, _SUCCESSION),
        derived=True,
        setting=_setting("bank"),
    ),
    Case(
        key="lost",
        unit="%",
        expected=_counted,
        measured=lambda: 100 * engine.figures(engine.Setup()).false_alarms,
        tolerance=1e-9,
        sources=(_INDEPENDENT, _RATIOS),
        derived=True,
        setting=_setting("private"),
    ),
)
