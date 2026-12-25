"""Positive, and mostly healthy still, checked: the question doctors were asked in Boston; Wikipedia's drug test, its
screening of 2030 people and its even odds; a second test in a row by Balayla's formula (derived); and the spam filter
Graham reports, on a mailbox half full of spam (derived, the half is ours)."""

from __future__ import annotations

from dataclasses import asdict
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import positive_test as engine

_BAYES = "https://en.wikipedia.org/wiki/Bayes%27_theorem"
_SURVEY = Source(
    cite="A. K. Manrai, G. Bhatia, J. Strymish, I. S. Kohane and S. H. Jain, “Medicine’s Uncomfortable Relationship With "
    "Math: Calculating Positive Predictive Value”, JAMA Internal Medicine 174, 991 (2014)",
    url="https://doi.org/10.1001/jamainternmed.2014.1059",
    quote="“If a test to detect a disease whose prevalence is 1/1000 has a false positive rate of 5%, what is the chance "
    "that a person found to have a positive result actually has the disease, assuming you know nothing about the "
    "person’s symptoms or signs?” […] we surveyed a convenience sample of 24 attending physicians, 26 house officers, "
    "10 medical students, and 1 retired physician at a Boston-area hospital […] Assuming a perfectly sensitive test, we "
    "calculated that the correct answer is 1.96% […] 14 of 61 respondents (23%) gave a correct response […] In both "
    "studies the most common answer was “95%,” given by 27 of 61 respondents (44%) in our study",
)
_DRUG = Source(
    cite="Wikipedia, “Bayes’ theorem”, Drug testing",
    url=_BAYES,
    quote="Assuming 0.3% of people use the drug, Bayes' theorem gives the probability that a random person who tests "
    "positive is a drug user: […] (0.99 × 0.003) / (0.99 × 0.003 + 0.01 × 0.997) ≈ 23%. Consequently, even though the "
    "drug test is “99% accurate”, most of its positive results will be false.",
)
_ODDS = Source(
    cite="Wikipedia, “Bayes’ theorem”, In odds form",
    url=_BAYES,
    quote="suppose that a disease has a prevalence of 1% […] suppose that a test for the disease returns the correct "
    "result with 99% probability. […] the posterior odds of infection are one to one, and the posterior probability of "
    "infection is 50%.",
)
_SCREEN = Source(
    cite="Wikipedia, “Positive and negative predictive values”, Worked example",
    url="https://en.wikipedia.org/wiki/Positive_and_negative_predictive_values",
    quote="Suppose the fecal occult blood (FOB) screen test is used in 2,030 people to look for bowel cancer: […] True "
    "positive (TP) = 20 […] False negative (FN) = 10 […] False positive (FP) = 180 […] True negative (TN) = 1820 […] "
    "Negative predictive value (NPV) = TN / (FN + TN) = 1820 / (10 + 1820) ≈ 99.45%",
)
_TWICE = Source(
    cite="J. Balayla, “Bayesian updating and sequential testing: overcoming inferential limitations of screening tests”, "
    "BMC Medical Informatics and Decision Making 22, 6 (2022)",
    url="https://doi.org/10.1186/s12911-021-01738-w",
    quote="P(D|T₁T₂...Tₙ) = P(T|D)ⁿP(D) / (P(T|D)ⁿP(D) + P(T|¬D)ⁿ(1−P(D))) […] repeating the same test under the same "
    "conditions, in a similar time-frame, perhaps even by the same interpreter/provider may not constitute a true "
    "independent observation",
)
_FILTER = Source(
    cite="P. Graham, “Better Bayesian Filtering” (2003)",
    url="https://www.paulgraham.com/better.html",
    quote="Pantel and Lin's filter was the more effective of the two, but it only caught 92% of spam, with 1.16% false "
    "positives.",
)

_PAGE = engine.Setup()
_ASKED = engine.Setup("illness", 1.0, 100.0, 95.0, 1)
_EVEN = engine.Setup("illness", 10.0, 99.0, 99.0, 1)
_SCREENED = engine.Setup("illness", 30_000 / 2030, 200 / 3, 91.0, 1)
_AGAIN = engine.Setup("illness", 3.0, 99.0, 99.0, 2)


def _twice() -> float:
    ill = Fraction(3, 1000) * Fraction(99, 100) ** 2
    healthy = Fraction(997, 1000) * Fraction(1, 100) ** 2
    return float(100 * ill / (ill + healthy))


def _spam() -> float:
    """Half and half: 0.92 against 0.0116."""
    return float(100 * Fraction(92, 100) / (Fraction(92, 100) + Fraction(116, 10_000)))


CASES: tuple[Case, ...] = (
    Case(
        key="asked",
        unit="%",
        expected=lambda: 1.96,
        measured=lambda: 100 * engine.figures(_ASKED).alarm_right,
        # Three printed digits: 1.963 against 1.96.
        tolerance=0.0026,
        sources=(_SURVEY,),
        setting=asdict(_ASKED),
    ),
    Case(
        key="rare",
        unit="%",
        expected=lambda: 23.0,
        measured=lambda: 100 * engine.figures(_PAGE).alarm_right,
        # Two printed digits.
        tolerance=0.022,
        sources=(_DRUG,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="even",
        unit="%",
        expected=lambda: 50.0,
        measured=lambda: 100 * engine.figures(_EVEN).alarm_right,
        tolerance=1e-9,
        sources=(_ODDS,),
        setting=asdict(_EVEN),
    ),
    Case(
        key="quiet",
        unit="%",
        expected=lambda: 99.45,
        measured=lambda: 100 * engine.figures(_SCREENED).quiet_right,
        # Four printed digits.
        tolerance=5e-5,
        sources=(_SCREEN,),
        setting=asdict(_SCREENED),
    ),
    Case(
        key="twice",
        unit="%",
        expected=_twice,
        measured=lambda: 100 * engine.figures(_AGAIN).alarm_right,
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=asdict(_AGAIN),
        derived=True,
    ),
    Case(
        key="spam",
        unit="%",
        expected=_spam,
        measured=lambda: 100 * engine.figures(engine.MAIL).alarm_right,
        tolerance=1e-9,
        sources=(_FILTER,),
        setting=asdict(engine.MAIL),
        derived=True,
    ),
)
