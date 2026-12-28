"""Spam or not: the weights against the counts, the errors against a run through all mails worked out here and against drawn ones,
Graham's printed results, and every figure the page's texts state."""

from __future__ import annotations

import json
import math
import random
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.spamfilter import CASES
from staunlabor.domain.experiments import naive_bayes as bayes

PAGE = bayes.Setup()


def _mail(*words: str) -> int:
    return sum(1 << bayes.WORDS.index(word) for word in words)


def _percent(value: float, digits: int = 1) -> float:
    return round(100 * value, digits)


def _factors(setup: bayes.Setup) -> dict[str, float]:
    return {word: math.exp(w) for word, w in zip(bayes.WORDS, bayes.figures(setup).weights, strict=True)}


def _every_setting() -> list[bayes.Setup]:
    return [
        bayes.Setup(mailbox=box, learned=learned, limit_pct=limit)
        for box in bayes.MAILBOXES
        for learned in bayes.LEARNED
        for limit in bayes.LIMITS
    ]


def test_every_word_has_its_counts_and_a_mail_is_a_bit_a_word() -> None:
    assert len(bayes.WORDS) == 10 and bayes.MAILS == 1024
    for counts in bayes.COUNTS.values():
        assert len(counts) == 10 and all(0 <= n <= bayes.READ for n in counts)
    assert PAGE.mail == _mail("click", "now", "account", "regards")


def test_the_weights_are_the_logarithms_of_the_counts_ratios() -> None:
    factors = _factors(PAGE)
    # The page's words: 41 for the prize, 5 for the account, a quarter more for the invoice, an eighth for lunch.
    assert factors["prize"] == pytest.approx(41)
    assert factors["account"] == pytest.approx(36 / 7) and round(factors["account"]) == 5
    assert factors["invoice"] == pytest.approx(22 / 17)
    assert factors["lunch"] == pytest.approx(2 / 16)
    assert bayes.COUNTS["spam"][4] == 35 and bayes.COUNTS["private"][4] == 6 and bayes.COUNTS["bank"][4] == 65
    # At the bank the account speaks for good mail.
    assert _factors(replace(PAGE, mailbox="bank"))["account"] == pytest.approx(36 / 66)


def test_the_first_mail_is_spam_at_home_and_good_at_the_bank() -> None:
    home, bank = bayes.figures(PAGE), bayes.figures(replace(PAGE, mailbox="bank"))
    assert _percent(home.chance) == 95.0 and home.spam
    assert _percent(bank.chance) == 66.3 and not bank.spam
    # 19 to 1 and 2 to 1.
    assert round(math.exp(home.total)) == 19 and round(math.exp(bank.total)) == 2
    # The products as the page writes them out.
    assert math.exp(home.total) == pytest.approx(3.92 * 2.15 * 5.14 * 0.44, rel=0.01)
    factors = _factors(PAGE)
    assert [round(factors[w], 2) for w in ("click", "now", "account", "regards")] == [3.92, 2.15, 5.14, 0.44]


def test_a_stricter_limit_loses_less_good_mail_and_lets_more_spam_through() -> None:
    figures = [bayes.figures(replace(PAGE, limit_pct=limit)) for limit in bayes.LIMITS]
    assert [_percent(f.false_alarms, 2) for f in figures] == [19.94, 1.87, 0.09]
    assert [_percent(f.missed) for f in figures] == [7.6, 33.9, 67.4]


def test_another_ones_filter_loses_far_more_good_mail_at_the_bank() -> None:
    own = bayes.figures(replace(PAGE, mailbox="bank"))
    other = bayes.figures(replace(PAGE, mailbox="bank", learned="other"))
    assert _percent(own.false_alarms, 2) == 0.65 and _percent(other.false_alarms, 2) == 7.11
    assert round(other.false_alarms / own.false_alarms) == 11
    assert round(1 / other.false_alarms) == 14 and round(1 / own.false_alarms) == 154
    # And its spam is caught a little better: 33.9 instead of 43.7 % get through.
    assert _percent(own.missed) == 43.7 and _percent(other.missed) == 33.9


def test_the_errors_are_those_of_drawn_mails() -> None:
    luck = random.Random(2002)
    f = bayes.figures(PAGE)
    for kind, wrong in (("private", f.false_alarms), ("spam", f.missed)):
        count = 0
        for _ in range(20_000):
            words = [luck.random() < (n + 1) / 102 for n in bayes.COUNTS[kind]]
            over = sum(w for w, there in zip(f.weights, words, strict=True) if there) > math.log(9)
            count += over if kind == "private" else not over
        assert count / 20_000 == pytest.approx(wrong, abs=0.012)


def test_the_bars_hold_all_mail_and_agree_with_the_limit_line() -> None:
    for setup in _every_setting():
        f = bayes.figures(setup)
        assert sum(f.good_bars) == pytest.approx(1) and sum(f.spam_bars) == pytest.approx(1)
        # The limit stands inside a bar, or at 50 % between two: what lies wholly above it is sorted out.
        above = math.ceil(f.limit) + bayes.REACH
        assert sum(f.good_bars[above:]) <= f.false_alarms + 1e-12
        assert sum(f.spam_bars[: math.floor(f.limit) + bayes.REACH]) <= f.missed + 1e-12


def test_the_page_never_writes_a_chance_that_looks_like_the_limit() -> None:
    """The status line takes a second decimal near a limit; with it no mail but the empty one reads as the limit itself."""
    for box in bayes.MAILBOXES:
        for mail in range(1, bayes.MAILS):
            p = 100 * bayes.figures(replace(PAGE, mailbox=box, mail=mail)).chance if mail % 101 == 0 else None
            weights = _WEIGHTS[box]
            here = 100 / (1 + math.exp(-sum(w for i, w in enumerate(weights) if mail >> i & 1)))
            assert p is None or p == pytest.approx(here)
            assert round(here, 2) not in (50, 90, 99, 100, 0)


_WEIGHTS = {box: bayes.figures(replace(PAGE, mailbox=box)).weights for box in bayes.MAILBOXES}


def test_a_mail_without_a_known_word_says_nothing() -> None:
    for setup in _every_setting():
        f = bayes.figures(replace(setup, mail=0))
        assert f.total == 0 and f.chance == 0.5 and not f.spam


def test_the_same_evidence_twice_counts_double() -> None:
    # Two words that always come together, each ten times as frequent in spam: 10 to 1 in truth, 100 to 1 to the filter.
    ten = bayes.weight(0.5, 0.05)
    assert _percent(bayes.chance(ten)) == 90.9
    assert _percent(bayes.chance(2 * ten)) == 99.0


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [{"mail": -1}, {"mail": 1024}, {"mail": 1.5}, {"mailbox": "office"}, {"learned": "both"}, {"limit_pct": 80}],
)
def test_it_refuses_what_is_no_mail_or_filter(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_the_texts_figures_are_the_sources() -> None:
    """Graham's own (2002, quoted from "A Plan for Spam"), and the year the older filters are known from (Wikipedia)."""
    corpora = "At the moment each one has about 4000 messages in it."
    errors = "we now miss less than 5 per 1000 spams, with 0 false positives"
    since = "Bayesian algorithms were used for email filtering as early as 1996."
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spamfilter/en.json"
    text = json.loads(path.read_text(encoding="utf-8"))["experiments"]["spamfilter"]["model"]["history"]
    assert set(re.findall(r"\d+", corpora + errors + since)) - {"0"} | {"2002"} == set(re.findall(r"\d+", text))
