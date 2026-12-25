"""Positive, and mostly healthy still (the page ``bayestest``): what an alarm says when what it looks for is rare.

**The model.** Of a thousand people ``sick`` are ill. A test finds the ill with its sensitivity ``e`` and lets the
healthy pass with its specificity ``z``. What counts for the one who got the alarm is neither: it is the share of the
ill among all alarms, ``P = h·e / (h·e + (1 − h)(1 − z))`` with ``h = sick / 1000`` (Bayes' theorem; Wikipedia,
"Positive and negative predictive values"). In odds the same is one multiplication: ill to healthy goes from
``h : 1 − h`` to that times ``e / (1 − z)`` (Wikipedia, "Likelihood ratios in diagnostic testing"). A second test
of those who were positive multiplies once more, **if its errors have nothing to do with the first's** (J. Balayla, BMC
Medical Informatics and Decision Making 22, 6, 2022, who warns that the same test done again may err again).

The same sum sorts mail: ``MAIL`` is a spam filter that caught 92 % of the spam and 1.16 % of the good mail by mistake
(P. Graham, "Better Bayesian Filtering", 2003, on Pantel and Lin's). That half of the mail is spam is **ours**, not his.

**The crowd** is the drawing's: a thousand people in a fixed shuffled order, the means rounded to whole people. It is not
a draw: a real thousand scatters around these numbers.

**Left out:** illness by degrees, a test whose errors depend on how ill one is or on what else one has, and that who is
tested is seldom drawn at random: a complaint puts one into a group in which more are ill. Nothing here is advice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The thousand all counts are of.
PEOPLE = 1000
#: Bounds: ill of a thousand, what the test finds of the ill and lets pass of the healthy, %.
SICK = (1.0, 500.0)
SENSITIVITY_PCT = (50.0, 100.0)
SPECIFICITY_PCT = (80.0, 100.0)
KINDS = ("illness", "mail")
#: The crowd's order is shuffled from here, once and for all.
CROWD_SEED = 452


@dataclass(frozen=True)
class Setup:
    """What is sorted, how many of a thousand are ill (or spam), how good the test is, and how many tests must agree."""

    kind: str = "illness"
    sick: float = 3.0
    sensitivity_pct: float = 99.0
    specificity_pct: float = 99.0
    tests: int = 1


#: Pantel and Lin's spam filter as Graham reports it, on a mailbox of which half is spam (assumed).
MAIL = Setup("mail", 500.0, 92.0, 98.84, 1)


@dataclass(frozen=True)
class Figures:
    """Of a thousand on average: the ill with an alarm and without, the healthy with one; and what the results are
    worth."""

    hits: float
    missed: float
    false_alarms: float
    #: The share of the alarms that are right.
    alarm_right: float
    #: The share of the results without an alarm that are right.
    quiet_right: float
    #: The share of all results that are right.
    all_right: float
    #: What an alarm multiplies the odds by, ill to healthy; none for a test that never alarms by mistake.
    factor: float | None


def _check(setup: Setup) -> None:
    if setup.kind not in KINDS:
        raise ValueError(f"what is sorted is one of {', '.join(KINDS)}")
    for name, value, (low, high) in (
        ("the ill of a thousand", setup.sick, SICK),
        ("the sensitivity", setup.sensitivity_pct, SENSITIVITY_PCT),
        ("the specificity", setup.specificity_pct, SPECIFICITY_PCT),
    ):
        if not (math.isfinite(value) and low <= value <= high):
            raise ValueError(f"{name} must be from {low:g} to {high:g}")
    if setup.tests not in (1, 2):
        raise ValueError("one test or two")
    if setup.kind == "mail" and setup.tests != 1:
        raise ValueError("mail is filtered once")


def _alarms(setup: Setup, tests: int) -> tuple[float, float]:
    """The share of the ill and of the healthy for whom that many tests in a row gave an alarm."""
    found = setup.sensitivity_pct / 100
    mistaken = (100 - setup.specificity_pct) / 100
    return (found, mistaken) if tests == 1 else (found * found, mistaken * mistaken)


def figures(setup: Setup) -> Figures:
    """What a thousand tested come to on average."""
    _check(setup)
    found, mistaken = _alarms(setup, setup.tests)
    healthy = PEOPLE - setup.sick
    hits = setup.sick * found
    missed = setup.sick * (1 - found)
    false_alarms = healthy * mistaken
    passed = healthy * (1 - mistaken)
    return Figures(
        hits=hits,
        missed=missed,
        false_alarms=false_alarms,
        alarm_right=hits / (hits + false_alarms),
        quiet_right=passed / (passed + missed),
        all_right=(hits + passed) / PEOPLE,
        factor=found / mistaken if mistaken > 0 else None,
    )


def _order() -> tuple[int, ...]:
    """The thousand places, shuffled (Fisher and Yates) by the site's generator, mulberry32."""
    places = list(range(PEOPLE))
    state = CROWD_SEED
    for i in range(PEOPLE - 1, 0, -1):
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (1 | state)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        j = math.floor((t ^ (t >> 14)) / 4294967296 * (i + 1))
        places[i], places[j] = places[j], places[i]
    return tuple(places)


_ORDER = _order()


def crowd(setup: Setup) -> list[int]:
    """The thousand, one number each: how many alarms in a row (0, 1 or 2), and 3 more for the ill. The means, rounded
    to whole people; the ill are taken from the front of the shuffled order and the false alarms from its end, so a
    slider moved a little changes few."""
    _check(setup)
    people = [0] * PEOPLE
    for place in _ORDER[: math.floor(setup.sick + 0.5)]:
        people[place] = 3
    for tests in range(1, setup.tests + 1):
        found, mistaken = _alarms(setup, tests)
        for place in _ORDER[: math.floor(setup.sick * found + 0.5)]:
            people[place] += 1
        for place in _ORDER[PEOPLE - math.floor((PEOPLE - setup.sick) * mistaken + 0.5) :]:
            people[place] += 1
    return people
