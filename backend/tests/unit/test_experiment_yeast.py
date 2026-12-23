"""The engine of the growth that levels off against what its page states.

Every figure in the page's catalogue sentences is asserted here: Carlson's
nineteen amounts, 9.6 to 661.8 in 18 hours, every hour more than the one before
up to the eighth (93.4) and then less, to 2.2 in the last; Pearl's fit, ``K`` 665,
``r`` 0.5355, 9.9 sown, all of his table's "Calculated" and its 3.59; 1.29 hours to
double without a limit, 229 full flasks after 18 hours; 1.32 hours for the first
doubling, 2.05 from a quarter to a half, half full after 7.8 at 89 an hour;
Richards' 65 %, 432; the harvests of 89 that lasts at 338, of 90 and 100 that empty
the flask at hours 122.8 and 44.2, of 50 between 112.4 and 552.6, begun at hour 5 and at
hour 4; a least-squares fit of our own; a unit's pace in the third, the eighth and
the last hour; the closed forms against small Runge–Kutta steps; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import logistic_growth as yeast
from staunlabor.domain.experiments import yeast_figures

pytestmark = pytest.mark.unit

PAGE = yeast.Flask()
#: "Calculated" in Pearl's Table 4, hour 0 to 18.
PEARL = (9.9, 16.8, 28.2, 46.7, 76.0, 120.1, 181.9, 260.3, 348.2, 433.9)
PEARL += (506.9, 562.3, 600.8, 625.8, 641.5, 651.0, 656.7, 660.1, 662.1)
#: Richards' yeast (1928) with 1.2 % of alcohol added, as a share of the control's (Gause 1934, p. 73).
RICHARDS_SHARE = 0.65


def _harvest(h: float, start: float = 18.0) -> yeast.Flask:
    return replace(PAGE, harvest_per_h=h, harvest_from_h=start)


def _stepped(f: yeast.Flask, hours: float, steps: int = 4000) -> float:
    """The amount ``hours`` after the harvest began, by classical Runge–Kutta."""
    n = yeast.amount(f, f.harvest_from_h)
    dt = hours / steps

    def slope(x: float) -> float:
        return yeast.growth(f, x) - f.harvest_per_h

    for _ in range(steps):
        a = slope(n)
        b = slope(n + dt / 2 * a)
        c = slope(n + dt / 2 * b)
        n += dt / 6 * (a + 2 * b + 2 * c + slope(n + dt * c))
    return n


def test_carlson_s_yeast_gained_more_every_hour_up_to_the_eighth_then_less():
    seen = yeast.CARLSON
    assert len(seen) == 19 and seen[0] == 9.6 and seen[-1] == 661.8
    gains = [b - a for a, b in itertools.pairwise(seen)]
    best = gains.index(max(gains))
    assert best == 7 and f"{gains[best]:.1f}" == "93.4", "the eighth hour, from 7 to 8"
    assert all(a < b for a, b in itertools.pairwise(gains[: best + 1]))
    assert all(a > b for a, b in itertools.pairwise(gains[best:]))
    assert f"{gains[-1]:.1f}" == "2.2"


def test_the_page_s_flask_is_pearl_s_fit_and_gives_his_table():
    assert PAGE.capacity == 665.0 and PAGE.r_per_h == 0.5355
    assert PAGE.harvest_per_h == 0.0 and PAGE.harvest_from_h == 18.0
    assert f"{PAGE.start:.1f}" == "9.9"
    # His last digit is cut, not rounded, in five of the nineteen: 562.35 is printed 562.3.
    assert all(-0.05 <= yeast.amount(PAGE, float(h)) - n < 0.1 for h, n in enumerate(PEARL))
    his = math.sqrt(sum((a - b) ** 2 for a, b in zip(PEARL, yeast.CARLSON, strict=True)) / 19)
    assert f"{his:.2f}" == "3.59"
    assert f"{yeast_figures(PAGE).misses:.1f}" == "3.6"
    # The 66.5 his equation prints would level off at a tenth of the yeast.
    assert f"{66.5 / (1 + math.exp(4.1896 - 5.355)):.1f}" == "50.7"


def test_without_a_limit_it_doubles_every_1_29_hours_to_229_flasks_after_18():
    assert f"{math.log(2) / PAGE.r_per_h:.2f}" == "1.29"
    assert yeast.free(PAGE, math.log(2) / PAGE.r_per_h) == pytest.approx(2 * PAGE.start, rel=1e-12)
    assert f"{yeast_figures(PAGE).free_18h / PAGE.capacity:.0f}" == "229"
    assert yeast.free(PAGE, 0.0) == PAGE.start


def test_the_first_doubling_takes_1_32_hours_a_quarter_to_a_half_2_05():
    f = yeast_figures(PAGE)
    assert f.doubled_h is not None and f"{f.doubled_h:.2f}" == "1.32"
    assert yeast.amount(PAGE, f.doubled_h) == pytest.approx(2 * PAGE.start, rel=1e-12)
    # From N to 2N: K/N − 1 falls from 3 to 1.
    assert f"{math.log(3) / PAGE.r_per_h:.2f}" == "2.05"
    quarter = replace(PAGE, start=PAGE.capacity / 4)
    assert yeast.amount(quarter, math.log(3) / PAGE.r_per_h) == pytest.approx(PAGE.capacity / 2, rel=1e-12)
    assert yeast.amount(PAGE, 1000.0) == pytest.approx(PAGE.capacity, rel=1e-12), "twice the half is never passed"
    half = yeast_figures(replace(PAGE, start=PAGE.capacity / 2))
    assert half.doubled_h is None and half.turn_h is None


def test_it_is_half_full_after_7_8_hours_and_grows_fastest_there_89_an_hour():
    f = yeast_figures(PAGE)
    assert f.turn_h is not None and f"{f.turn_h:.1f}" == "7.8"
    assert f.turn_h == pytest.approx(4.1896 / 0.5355, rel=1e-12)
    assert yeast.amount(PAGE, f.turn_h) == pytest.approx(PAGE.capacity / 2, rel=1e-12)
    assert f"{f.most_growth:.1f}" == "89.0"
    assert yeast.growth(PAGE, PAGE.capacity / 2) == pytest.approx(f.most_growth, rel=1e-12)
    assert all(yeast.growth(PAGE, n * PAGE.capacity / 100) < f.most_growth for n in range(101) if n != 50)
    # The room still free: all, half and none of it.
    assert yeast.growth(PAGE, PAGE.capacity) == 0.0
    assert f"{RICHARDS_SHARE * PAGE.capacity:.0f}" == "432"


def test_a_harvest_of_89_lasts_at_338_one_of_90_empties_the_flask():
    lasts = yeast_figures(_harvest(89.0))
    assert lasts.settles is not None and f"{lasts.settles:.0f}" == "338" and lasts.empty_h is None
    empties = yeast_figures(_harvest(90.0))
    assert empties.settles is None and empties.watershed is None
    assert f"{empties.empty_h:.1f}" == "122.8"
    hundred = yeast_figures(_harvest(100.0))
    assert f"{hundred.empty_h:.1f}" == "44.2" and f"{hundred.begun:.1f}" == "662.2"
    assert yeast.amount(_harvest(100.0), 44.2) > 0.0 == yeast.amount(_harvest(100.0), 44.3)
    # Exactly the most: one level, half the flask, reached from above but never passed.
    f = yeast.Flask(0.5, 800.0, 10.0, 100.0, 18.0)
    exact = yeast_figures(f)
    assert exact.settles == exact.watershed == 400.0 and exact.empty_h is None
    assert 400.0 < yeast.amount(f, 1000.0) < 405.0


def test_a_harvest_of_50_lasts_begun_at_hour_5_and_empties_the_flask_begun_at_hour_4():
    f = yeast_figures(_harvest(50.0))
    assert f"{f.settles:.1f}" == "552.6" and f"{f.watershed:.1f}" == "112.4"
    for level in (f.settles, f.watershed):
        assert level is not None and yeast.growth(PAGE, level) == pytest.approx(50.0, rel=1e-12)
    late, early = yeast_figures(_harvest(50.0, 5.0)), yeast_figures(_harvest(50.0, 4.0))
    assert f"{late.begun:.0f}" == "120" and late.empty_h is None
    assert f"{early.begun:.0f}" == "76" and f"{early.empty_h:.1f}" == "6.8"
    assert yeast.amount(_harvest(50.0, 5.0), 200.0) == pytest.approx(f.settles, rel=1e-9)


def test_after_a_bad_year_the_same_largest_harvest_empties_the_stock():
    f = yeast.Flask(0.5, 800.0, 400.0, 100.0, 0.0)
    assert yeast_figures(f).empty_h is None and yeast.amount(f, 500.0) == 400.0
    assert yeast_figures(replace(f, start=390.0)).empty_h is not None


def test_the_closed_forms_agree_with_small_steps_to_ten_digits():
    cases = [(50.0, 18.0, 10.0), (100.0, 18.0, 20.0), (89.0, 18.0, 30.0), (50.0, 4.0, 2.0), (50.0, 5.0, 10.0)]
    for h, start, hours in cases:
        f = _harvest(h, start)
        assert yeast.amount(f, start + hours) == pytest.approx(_stepped(f, hours), rel=1e-10)
    exact = yeast.Flask(0.5, 800.0, 10.0, 100.0, 18.0)
    assert yeast.amount(exact, 48.0) == pytest.approx(_stepped(exact, 30.0), rel=1e-10)
    fresh = yeast.Flask(harvest_from_h=0.0)
    assert yeast.amount(fresh, 18.0) == pytest.approx(_stepped(fresh, 18.0), rel=1e-10)
    # The hour the flask is empty is where the steps cross naught.
    empty = yeast_figures(_harvest(100.0)).empty_h
    assert empty is not None
    assert _stepped(_harvest(100.0), empty - 18.0) == pytest.approx(0.0, abs=1e-6)


def test_more_than_the_flask_holds_dwindles_to_it():
    f = yeast.Flask(0.3, 400.0, 1000.0)
    course = [yeast.amount(f, float(h)) for h in range(0, 60, 5)]
    assert course[0] == 1000.0 and all(a > b > 400.0 for a, b in itertools.pairwise(course))
    assert yeast_figures(f).doubled_h is None


def test_our_own_least_squares_fit_misses_by_3_2_with_663_0_and_0_5470():
    def off(r: float, k: float, start: float) -> float:
        return yeast.misses(yeast.Flask(r, k, start))

    fit = (0.5469947, 663.02199, 9.135517)
    least = off(*fit)
    assert f"{least:.1f}" == "3.2" and f"{fit[1]:.1f}" == "663.0"
    assert f"{fit[0]:.4f}" == "0.5470" and f"{fit[2]:.1f}" == "9.1"
    # The bottom: any small step in any of the three misses by more.
    for signs in itertools.product((-1, 0, 1), repeat=3):
        if any(signs):
            assert off(*(v * (1 + 1e-3 * s) for v, s in zip(fit, signs, strict=True))) > least


def test_a_unit_s_pace_falls_on_a_straight_line_to_the_full_flask():
    pace = yeast.per_unit()
    assert len(pace) == 18
    assert f"{pace[2][1]:.2f}" == "0.49" and f"{pace[7][1]:.2f}" == "0.31" and f"{pace[-1][1]:.3f}" == "0.003"
    line = [PAGE.r_per_h * (1 - n / PAGE.capacity) for n, _ in pace]
    off = [abs(seen - by) for (_, seen), by in zip(pace, line, strict=True)]
    # The dots scatter most at the start.
    assert max(off[:6]) > 0.1 and max(off[6:]) < 0.03
    # The model's own hours: ln(N₂/N₁) is the line at the hour's mean amount.
    a, b = yeast.amount(PAGE, 7.0), yeast.amount(PAGE, 8.0)
    assert math.log(b / a) == pytest.approx(PAGE.r_per_h * (1 - (a + b) / 2 / PAGE.capacity), rel=2e-3)


def test_the_engine_refuses_what_no_flask_can_be():
    for bad, words in (
        ({"r_per_h": 0.0}, r"0\.01 to 3"),
        ({"capacity": 5.0}, "holds 10 to 10000"),
        ({"start": 0.0}, "are sown"),
        ({"harvest_per_h": -1.0}, "naught to 10000"),
        ({"harvest_from_h": math.nan}, "hour 0 to 1000"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **bad)
    with pytest.raises(ValueError, match="followed from hour 0"):
        yeast.amount(PAGE, -1.0)
    with pytest.raises(ValueError, match="followed from hour 0"):
        yeast.free(PAGE, 1001.0)


def test_the_six_checks_hold():
    found = results("yeast")
    assert [r.key for r in found] == ["pearl", "steepest", "doubling", "fastest", "settles", "emptied"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("yeast")}
    assert found["pearl"].expected == 506.9 and yeast.CARLSON[10] == 513.3
    steepest = found["steepest"]
    assert f"{steepest.expected:.1f}" == "93.4" and f"{steepest.measured:.1f}" == "87.8"
    assert f"{100 * steepest.deviation:.1f}" == "5.9"
    assert f"{3.59 * math.sqrt(2):.1f}" == "5.1"
    assert f"{100 * 2 * 3.59 * math.sqrt(2) / 93.4:.1f}" == "10.9"
    doubling = found["doubling"]
    assert f"{doubling.expected:.3f}" == "1.294" and f"{doubling.measured:.3f}" == "1.323"
    assert f"{100 * doubling.deviation:.1f}" == "2.2"
    assert f"{100 * PAGE.start / 665:.1f}" == "1.5" and f"{200 * PAGE.start / 665:.1f}" == "3.0"
    assert f"{found['fastest'].expected:.2f}" == "89.03"
    assert f"{found['settles'].expected:.1f}" == "552.6"
    assert f"{found['emptied'].expected:.1f}" == "44.2"
    assert f"{found['emptied'].expected - 18:.1f}" == "26.2"
    assert [r.setting["hour"] for r in found.values()] == pytest.approx([10, 8, 0, 4.1896 / 0.5355, 48, 18])
