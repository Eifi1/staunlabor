"""A reactor nobody built (``natural_reactor.py``): every figure the page, its checks and its catalogue text state; the
formula against its authors' own figures; where the neutrons go summing to all of them; the ticking joining without a
jump; the refusals; the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import natural_reactor as engine
from staunlabor.domain.experiments.natural_reactor import (
    Seam,
    best_water,
    figures,
    follow,
    latest_myr,
    least_water,
    share,
)

pytestmark = pytest.mark.unit

PAGE = Seam()
FULL = engine.ON_MIN / 2


def test_the_page_starts_two_billion_years_ago_with_water_in_the_pores() -> None:
    assert (PAGE.age_myr, PAGE.water, PAGE.poison_b) == (2000.0, 1.5, 2.0)
    # Lamoreaux and Torgerson's estimate for Oklo: "fH is about 3, with β = 2".
    assert (2 * PAGE.water, PAGE.poison_b) == (3.0, 2.0)
    f = figures(PAGE, FULL)
    assert f.stage == "ticks" and f.runs
    assert f"{f.k:.2f}" == "1.17" and f"{100 * f.k:.0f}" == "117"
    assert f.least_water is not None and f"{f.least_water:.2f}" == "0.77"
    # 47 of 100 neutrons split a nucleus, and each split gives 2.47 new ones.
    assert f"{100 * f.splits:.0f}" == "47"
    assert f.k == pytest.approx(engine.NEW_NEUTRONS * f.splits, rel=1e-14)
    assert [f"{100 * part:.0f}" for part in (f.in_238, f.in_water, f.in_poison, f.in_235)] == ["37", "2", "4", "9"]


def test_uranium_235_was_five_times_as_frequent_then() -> None:
    assert f"{100 * share(0):.2f}" == "0.72" and f"{100 * share(2000):.1f}" == "3.7"
    assert f"{share(2000) / share(0):.1f}" == "5.1"
    # Wikipedia's 3.1 % at 1.7 billion years belongs to 1.8 billion; the caption's 3.65 % at 2 billion holds.
    assert f"{100 * share(1700):.1f}" == "2.9" and f"{100 * share(1800):.1f}" == "3.1"
    # The review's figures for other times, each in its own digits.
    assert [f"{100 * share(a):.1f}" for a in (700, 1400, 2100)] == ["1.3", "2.3", "4.0"]
    # Both kinds halve: 235 every 704 million years, 238 every 4.47 billion.
    halves = [math.log(2) / rate for rate in (engine.RATE_235, engine.RATE_238)]
    assert f"{halves[0]:.0f}" == "704" and f"{halves[1] / 1000:.2f}" == "4.47"


def test_what_was_burnt_is_missing_to_this_day() -> None:
    """0.600 % where 0.7202 % is normal: a sixth is gone; run back two billion years, 3.1 % were left of 3.7 %."""
    assert f"{100 * (1 - 0.600 / 0.7202):.0f}" == "17"
    ratio = 0.994 / 0.006 * math.exp(-(engine.RATE_235 - engine.RATE_238) * 2000)
    assert f"{100 / (1 + ratio):.1f}" == "3.1"


def test_today_no_mixture_of_natural_uranium_and_water_will_do() -> None:
    pure = figures(Seam(0.0, 2.43, 0.0), 0)
    assert pure.stage == "never" and pure.least_water is None and not pure.runs
    assert f"{pure.best_k:.2f}" == "0.84" and f"{pure.best_water:.1f}" == "2.3"
    # The page's own seam, moved to today.
    today = figures(replace(PAGE, age_myr=0.0), 0)
    assert today.stage == "never" and f"{100 * today.k:.0f}" == "67" and f"{100 * today.best_k:.0f}" == "69"
    # The last possible times: 500 million years ago without foreign matter, 930 with the page's.
    assert f"{latest_myr(0):.0f}" == "500" and f"{latest_myr(2):.0f}" == "930"
    assert f"{100 * share(latest_myr(0)):.1f}" == "1.1" and f"{100 * share(latest_myr(2)):.1f}" == "1.5"


def test_the_formula_runs_four_to_six_percent_above_its_authors_own_even_chains() -> None:
    for x, hydrogen, poison in ((0.037, 1.5, 0.0), (0.037, 2.6, 5.0), (0.02, 5.8, 3.0)):
        assert 1.04 <= round(follow(x, hydrogen / 2, poison), 2) <= 1.06
    # Their textbook's best mixture today, 0.838, it meets; and it peaks where they say, near 2.4 molecules.
    assert f"{follow(0.00711, 2.43, 0.0):.3f}" == "0.837"


def test_the_best_water_is_the_peak_and_the_least_makes_an_even_chain() -> None:
    for age in (0.0, 700.0, 2000.0, 3000.0):
        for poison in (0.0, 2.0, 20.0):
            x = share(age)
            best = best_water(x, poison)
            top = follow(x, best, poison)
            assert top > follow(x, best * 0.99, poison) and top > follow(x, best * 1.01, poison)
            least = least_water(x, poison)
            assert (least is None) == (top < 1) == (latest_myr(poison) > age)
            if least is not None:
                assert follow(x, least, poison) == pytest.approx(1.0, abs=1e-12) and least < best
    at_last = share(latest_myr(2.0))
    assert follow(at_last, best_water(at_last, 2.0), 2.0) == pytest.approx(1.0, abs=1e-12)


def test_too_little_and_too_much_water_both_keep_it_still() -> None:
    dry = figures(replace(PAGE, water=0.5), FULL)
    assert dry.stage == "dry" and f"{100 * dry.k:.0f}" == "86"
    drowned = figures(Seam(800.0, 10.0, 0.0), FULL)
    assert drowned.stage == "drowned" and drowned.best_k > 1 > drowned.k
    none = figures(replace(PAGE, water=0.0), FULL)
    assert none.k == 0 and none.stage == "dry" and none.in_238 == 1.0
    # Two billion years ago even ten molecules an atom are not too much.
    assert figures(replace(PAGE, water=10.0), FULL).stage == "ticks"


def test_every_neutron_ends_somewhere() -> None:
    for age in (0.0, 2000.0, 3000.0):
        for water in (0.0, 0.5, 2.0, 10.0):
            for poison in (0.0, 2.0, 20.0):
                f = figures(Seam(age, water, poison), FULL)
                parts = (f.in_238, f.in_water, f.in_poison, f.in_235, f.splits)
                assert sum(parts) == pytest.approx(1.0, abs=1e-14) and min(parts) >= 0


def test_it_ticks_half_an_hour_on_and_two_and_a_half_off() -> None:
    assert (engine.ON_MIN, engine.OFF_MIN) == (30.0, 150.0)
    for seam in (PAGE, Seam(3000.0, 10.0, 0.0), Seam(3000.0, 1.5, 20.0)):
        for tenth in range(1, 1800, 7):
            f = figures(seam, tenth / 10)
            assert f.runs == (tenth <= 300)
            assert (f.k >= 1 - 1e-12) == f.runs or abs(f.k - 1) < 1e-12
    assert figures(PAGE, 0).k == pytest.approx(1.0, abs=1e-12)
    assert figures(PAGE, 30).water_now == pytest.approx(figures(PAGE, 30.0001).water_now, abs=1e-4)
    assert figures(PAGE, 105).water_now == pytest.approx(0.0, abs=1e-12)
    assert figures(PAGE, 195) == figures(PAGE, 15)
    # A seam that cannot tick keeps its water.
    assert figures(replace(PAGE, water=0.5), 105).water_now == 0.5


def test_the_oxygen_came_after_the_page_s_earliest_times() -> None:
    assert engine.OXYGEN_MYR == 2200.0 and PAGE.age_myr < engine.OXYGEN_MYR < engine.AGES_MYR[1]


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"age_myr": -1.0}, "0 to 3000 million"),
        ({"age_myr": math.nan}, "0 to 3000 million"),
        ({"water": 10.1}, "0 to 10 water"),
        ({"poison_b": 21.0}, "0 to 20 barns"),
    ],
)
def test_it_refuses_a_seam_off_the_sliders(change: dict[str, float], said: str) -> None:
    with pytest.raises(ValueError, match=said):
        replace(PAGE, **change)


def test_it_refuses_a_clock_that_runs_backwards() -> None:
    for minute in (-1.0, math.nan, math.inf):
        with pytest.raises(ValueError, match="forward"):
            figures(replace(PAGE, water=0.5), minute)


def test_the_checks_hold_and_say_what_their_words_say() -> None:
    found = {r.key: r for r in results("oklo")}
    assert list(found) == ["today", "ancient", "share", "start", "least", "latest"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["least", "latest"]
    assert f"{found['today'].measured:.3f}" == "0.842" and f"{found['ancient'].measured:.2f}" == "1.34"
    assert f"{found['share'].expected:.2f}" == "3.67" and f"{found['start'].expected:.3f}" == "1.173"
    assert f"{found['least'].expected:.3f}" == "0.771" and f"{found['latest'].expected:.0f}" == "930"
    # Worked by hand: the escape at three atoms of hydrogen, the page's share, what swallows and what splits.
    assert f"{math.exp(-0.7031 * 3**-0.58):.4f}" == "0.6895" and f"{100 * share(2000):.3f}" == "3.672"
    assert f"{580 * share(2000):.2f}" == "21.30"
    assert f"{690 * share(2000) + 2.7 * (1 - share(2000)) + 0.33 * 3 + 2:.2f}" == "30.93"
    assert f"{2 ** (2000 / 704):.2f}" == "7.16" and f"{2 ** (2000 / 4463):.2f}" == "1.36"
