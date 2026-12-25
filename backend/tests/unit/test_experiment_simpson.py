"""Better, and yet worse (``simpson``): the engine against the sources' counts, the reversal's conditions tried at random, and
every figure the page's words state."""

from __future__ import annotations

import itertools
import math
import random
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.simpson_paradox import (
    DEPARTMENTS,
    EXAMPLES,
    Mix,
    admissions,
    ahead,
    outcome,
    weighted,
)

#: Successes and cases: A easy, A hard, B easy, B hard, as the sources count them.
COUNTS = {
    "stones": ((81, 87), (192, 263), (234, 270), (55, 80)),
    "berkeley": (
        (89 + 17, 108 + 25),
        (202 + 131 + 94 + 24, 593 + 375 + 393 + 341),
        (512 + 353, 825 + 560),
        (333, 1306),
    ),
    "baseball": ((45, 140), (104, 411), (183, 582), (12, 48)),
}
STONES = EXAMPLES["stones"]


def rate(count: tuple[int, int]) -> float:
    return 100 * count[0] / count[1]


def some_mix(rng: random.Random) -> Mix:
    rates = [rng.uniform(0, 100) for _ in range(4)]
    return Mix(rates[0], rates[1], rng.uniform(1, 99), rates[2], rates[3], rng.uniform(1, 99))


@pytest.mark.parametrize("name", list(EXAMPLES))
def test_the_examples_are_the_sources_counts(name: str) -> None:
    mix, (easy_a, hard_a, easy_b, hard_b) = EXAMPLES[name], COUNTS[name]
    shown = [mix.easy_a, mix.hard_a, mix.easy_b, mix.hard_b]
    assert shown == [round(rate(count), 3) for count in COUNTS[name]]
    assert mix.share_a == round(rate((hard_a[1], easy_a[1] + hard_a[1])), 3)
    assert mix.share_b == round(rate((hard_b[1], easy_b[1] + hard_b[1])), 3)
    found = outcome(mix)
    assert found.total_a == pytest.approx(rate((easy_a[0] + hard_a[0], easy_a[1] + hard_a[1])), abs=0.001)
    assert found.total_b == pytest.approx(rate((easy_b[0] + hard_b[0], easy_b[1] + hard_b[1])), abs=0.001)
    # In all three A is ahead with both kinds and B altogether.
    assert (found.easy, found.hard, found.all, found.verdict) == (1, 1, -1, "reversed")


def test_the_stones_figures_the_page_states() -> None:
    found = outcome(STONES)
    assert [round(x) for x in (STONES.easy_a, STONES.easy_b, STONES.hard_a, STONES.hard_b)] == [93, 87, 73, 69]
    assert (round(found.total_a), round(found.total_b)) == (78, 83)
    assert (round(STONES.share_a), round(STONES.share_b)) == (75, 23)
    assert (round(found.same_a, 1), round(found.same_b, 1)) == (83.3, 77.9)
    assert found.level_share is not None
    assert round(found.level_share, 1) == 48.4
    # "The kind of stone makes more difference than the treatment": 20 and 18 points against 6 and 4.
    assert round(STONES.easy_a - STONES.hard_a) == 20
    assert round(STONES.easy_b - STONES.hard_b) == 18
    assert (round(STONES.easy_a - STONES.easy_b), round(STONES.hard_a - STONES.hard_b)) == (6, 4)


def test_the_baseball_figures_the_words_state() -> None:
    justice, jeter = [rate(c) for c in COUNTS["baseball"][:2]], [rate(c) for c in COUNTS["baseball"][2:]]
    assert [round(x, 1) for x in justice] == [32.1, 25.3]
    assert [round(x, 1) for x in jeter] == [31.4, 25.0]
    assert round(outcome(EXAMPLES["baseball"]).total_a, 1) == 27.0
    assert round(outcome(EXAMPLES["baseball"]).total_b, 1) == 31.0


def test_with_the_same_mix_nothing_is_ever_reversed() -> None:
    rng = random.Random(5)
    for _ in range(3000):
        mix = some_mix(rng)
        assert outcome(replace(mix, share_b=mix.share_a)).verdict in ("agree", "split")
        found = outcome(mix)
        if found.easy == found.hard != 0:
            assert ahead(found.same_a, found.same_b) == found.easy


def test_a_reversal_needs_the_losers_easy_cases_above_the_winners_hard_ones() -> None:
    rng = random.Random(6)
    seen = 0
    for _ in range(20_000):
        mix = some_mix(rng)
        found = outcome(mix)
        if found.verdict != "reversed":
            continue
        seen += 1
        a, b = (mix.easy_a, mix.hard_a), (mix.easy_b, mix.hard_b)
        winner, loser = (a, b) if found.easy == 1 else (b, a)
        assert max(loser) > min(winner)
    assert seen > 100
    # And where it holds, some shares do reverse it: the ends of the sliders for the stones' rates.
    assert outcome(replace(STONES, share_a=99, share_b=1)).verdict == "reversed"


def test_the_total_lies_between_the_two_rates_and_counts_only_shares() -> None:
    rng = random.Random(7)
    for _ in range(500):
        mix = some_mix(rng)
        found = outcome(mix)
        assert min(mix.easy_a, mix.hard_a) <= found.total_a <= max(mix.easy_a, mix.hard_a)
        assert weighted((3.0, 9.0), (2.0, 6.0)) == weighted((3.0, 9.0), (200.0, 600.0)) == 7.5
        if found.level_share is not None and 1 <= found.level_share <= 99:
            assert outcome(replace(mix, share_b=found.level_share)).total_b == pytest.approx(found.total_a, abs=1e-9)


def test_the_verdicts_at_the_special_cases() -> None:
    assert outcome(replace(STONES, share_a=STONES.share_b, share_b=STONES.share_a)).verdict == "agree"
    assert outcome(replace(STONES, easy_a=STONES.easy_b)).verdict == "split"
    assert outcome(replace(STONES, hard_a=60.0)).verdict == "split"
    assert outcome(Mix(80.0, 40.0, 50.0, 70.0, 30.0, 25.0)).verdict == "level"
    # B's two rates the same: no share of hard cases changes its total.
    assert outcome(replace(STONES, easy_b=60.0, hard_b=60.0)).level_share is None
    assert outcome(replace(STONES, share_a=STONES.share_b)).level_share is None
    # The kinds changed round, and the sides: the same picture mirrored.
    other = Mix(STONES.easy_b, STONES.hard_b, STONES.share_b, STONES.easy_a, STONES.hard_a, STONES.share_a)
    assert (outcome(other).easy, outcome(other).all, outcome(other).verdict) == (-1, 1, "reversed")


def test_berkeley_department_by_department() -> None:
    found = admissions()
    assert sum(row[1] + row[3] for row in DEPARTMENTS) == 4526
    assert (round(found.men), round(found.women)) == (45, 30)
    assert (round(found.same_men), round(found.same_women)) == (39, 43)
    # "In four of the six the women are ahead."
    assert [d.name for d in found.departments if d.women > d.men] == ["A", "B", "D", "F"]
    # Wikipedia's table, which has whole per cents.
    assert [round(d.men) for d in found.departments] == [62, 63, 37, 33, 28, 6]
    assert [round(d.women) for d in found.departments] == [82, 68, 34, 35, 24, 7]
    assert sum(d.men_share for d in found.departments) == pytest.approx(100)
    # "Half of the men applied to A and B, of the women one in fourteen."
    two = found.departments[:2]
    assert round(sum(d.men_share for d in two)) == 51
    assert round(sum(d.women_share for d in two)) == 7


def test_one_table_in_sixty_filled_at_random_is_reversed() -> None:
    # Eight random shares of a whole, all equally likely (Pavlides and Perlman 2009; the proof there is Hadjicostas's).
    rng = random.Random(1)
    draws, reversals = 120_000, 0
    for _ in range(draws):
        a = [rng.expovariate(1.0) for _ in range(8)]
        easy, hard = a[0] * a[3] > a[1] * a[2], a[4] * a[7] > a[5] * a[6]
        whole = (a[0] + a[4]) * (a[3] + a[7]) > (a[1] + a[5]) * (a[2] + a[6])
        reversals += easy == hard != whole
    assert reversals / draws == pytest.approx(1 / 60, abs=4 * math.sqrt(1 / 60 / draws))


def test_the_ends_of_the_sliders_are_computed_and_what_lies_outside_is_refused() -> None:
    for easy, hard, share in itertools.product((0.0, 100.0), (0.0, 100.0), (1.0, 99.0)):
        assert 0 <= outcome(Mix(easy, hard, share, hard, easy, share)).total_a <= 100
    for change in ({"easy_a": -1.0}, {"hard_b": 101.0}, {"share_a": 0.0}, {"share_b": 100.0}, {"hard_a": math.nan}):
        with pytest.raises(ValueError, match="per cent"):
            Mix(**change)


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import simpson

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"simpson": simpson.CASES})
    found = results("simpson")
    assert [r.key for r in found] == ["open", "keyhole", "berkeley", "baseball", "level", "same_mix"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["level", "same_mix"]
