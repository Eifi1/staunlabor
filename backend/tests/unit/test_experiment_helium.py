"""The creeping helium's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the share that flows without
friction at 1, 1.6, 2, 2.1 and 2.17 K; the film's 24 and 16 nm and its 35 and 39 cm/s;
the page's cup empty after 5.3 hours at 1.6 K, 4.5 at 1 K, 17 at 2.1 K and 89 at
2.17 K, never above the lambda point, and with friction after more than 3000 years;
Duthler's two beakers and the rates found before him; the closed form against small
steps; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import helium_figures
from staunlabor.domain.experiments import superfluid_film as engine

pytestmark = pytest.mark.unit

PAGE = engine.Cup()
#: A Julian year in hours.
YEAR_H = 365.25 * 24


def test_the_page_starts_with_a_cup_1_cm_across_full_to_5_mm_under_the_rim():
    assert engine.Cup(1.6, 10.0, 50.0, 45.0) == PAGE
    assert PAGE.depth_mm - PAGE.level_mm == engine.FULL_UNDER_MM == 5


@pytest.mark.parametrize(("temp_k", "percent"), [(1.0, 99), (1.6, 84), (2.0, 45), (2.1, 26), (2.17, 5), (2.18, 0)])
def test_the_colder_the_helium_the_more_of_it_flows_without_friction(temp_k, percent):
    assert round(100 * engine.superfluid_share(temp_k)) == percent


def test_the_share_falls_all_the_way_to_naught_at_the_lambda_point():
    shares = [engine.superfluid_share(1 + i / 1000) for i in range(1177)]
    assert shares == sorted(shares, reverse=True) and shares[-1] > 0
    assert engine.superfluid_share(engine.LAMBDA_K) == 0.0 == engine.superfluid_share(4.2)
    assert f"{engine.LAMBDA_K:.2f}" == "2.18" and round(engine.LAMBDA_K - 273.15) == -271
    # The row the table lacks, from the densities beside it.
    assert dict(engine.SHARES)[1.4] == round(0.13457 / (0.13457 + 0.01057), 3)


def test_the_film_is_24_nm_thin_and_runs_at_35_cm_a_second_whatever_the_temperature():
    full = helium_figures(PAGE)
    foot = helium_figures(engine.Cup(level_mm=0.0))
    assert (f"{full.film_nm:.0f}", f"{full.speed_cm_s:.0f}") == ("24", "35")
    assert (f"{foot.film_nm:.0f}", f"{foot.speed_cm_s:.0f}") == ("16", "39")
    assert helium_figures(engine.Cup(temp_k=2.1)).speed_cm_s == pytest.approx(full.speed_cm_s, rel=1e-12)
    # Between the 20 cm/s of Wikipedia and the 50 cm/s Duthler names as the largest seen.
    assert 20 < full.speed_cm_s < foot.speed_cm_s < 50


@pytest.mark.parametrize(("temp_k", "hours"), [(1.0, "4.5"), (1.6, "5.3"), (2.1, "17.2"), (2.17, "88.9")])
def test_the_cup_is_empty_the_sooner_the_colder_it_is(temp_k, hours):
    f = helium_figures(engine.Cup(temp_k=temp_k))
    assert f"{f.whole_h:.1f}" == hours and f.left_h == f.whole_h
    assert engine.level_after(engine.Cup(temp_k=temp_k), f.whole_h * 3600) == pytest.approx(0, abs=1e-9)


def test_above_the_lambda_point_nothing_creeps():
    warm = engine.Cup(temp_k=2.18)
    f = helium_figures(warm)
    assert (f.share, f.speed_cm_s, f.rate_cm2_h, f.sinks_mm, f.left_h, f.whole_h) == (0, 0, 0, 0, None, None)
    assert engine.level_after(warm, 1e9) == warm.level_mm


def test_with_friction_the_same_cup_would_take_more_than_3000_years():
    f = helium_figures(PAGE)
    assert 3000 < f.sticky_h / YEAR_H < 3200
    # Some five million times as long.
    assert round(f.sticky_h / f.whole_h, -6) == 5_000_000
    # Friction above the lambda point does not depend on what is set below it.
    assert helium_figures(engine.Cup(temp_k=2.5)).sticky_h == f.sticky_h


def test_a_cup_three_times_as_wide_takes_three_times_as_long():
    wide = helium_figures(engine.Cup(inside_mm=30.0))
    assert wide.whole_h == pytest.approx(3 * helium_figures(PAGE).whole_h, rel=1e-12)


def test_the_level_sinks_10_mm_in_the_first_hour_and_the_flow_thins_out_by_a_quarter():
    f = helium_figures(PAGE)
    assert f"{f.sinks_mm:.0f}" == "10"
    assert f"{f.rate_cm2_h:.2f}" == "0.25"
    assert helium_figures(engine.Cup(level_mm=0.0)).rate_cm2_h / f.rate_cm2_h == pytest.approx(0.75, abs=0.01)


@pytest.mark.parametrize("cup", [PAGE, engine.Cup(2.1, 3.0, 80.0, 40.0), engine.Cup(1.0, 30.0, 100.0, 95.0)])
def test_the_closed_form_follows_the_flow_step_by_step(cup):
    level, step = cup.level_mm, 1.0
    for _ in range(3600):
        # The flow over the inner edge, spread over the cup's circle; the middle of the step's flow.
        def falls(at: float, cup: engine.Cup = cup) -> float:
            rate = helium_figures(engine.Cup(cup.temp_k, cup.inside_mm, cup.depth_mm, at)).rate_cm2_h / 3600
            return 4 * rate / (cup.inside_mm / 10) * 10

        level -= step * falls(level - step / 2 * falls(level))
    assert engine.level_after(cup, 3600.0) == pytest.approx(level, rel=1e-8)
    # An hour in two halves is an hour.
    half = engine.level_after(cup, 1800.0)
    on = engine.Cup(cup.temp_k, cup.inside_mm, cup.depth_mm, half)
    assert engine.level_after(on, 1800.0) == pytest.approx(engine.level_after(cup, 3600.0), rel=1e-12)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"temp_k": 0.9}, "1 to 2.5 K"),
        ({"temp_k": math.nan}, "1 to 2.5 K"),
        ({"inside_mm": 1.0}, "2 to 30 mm"),
        ({"depth_mm": 101.0}, "20 to 100 mm"),
        ({"level_mm": 45.1}, "5 mm under the rim"),
        ({"level_mm": -0.1}, "5 mm under the rim"),
    ],
)
def test_a_cup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Cup(**change)


def test_a_time_or_a_temperature_outside_the_model_is_refused():
    with pytest.raises(ValueError, match="naught or more"):
        engine.level_after(PAGE, -1.0)
    with pytest.raises(ValueError, match="from 1 K up"):
        engine.superfluid_share(0.5)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("helium")}
    assert list(by_key) == ["warmer", "colder", "daunt", "speed", "empty", "friction"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    said = {k: (f"{r.expected:.3f}", f"{r.measured:.3f}") for k, r in by_key.items() if r.unit.startswith("cm³")}
    assert said == {"warmer": ("0.175", "0.169"), "colder": ("0.225", "0.203"), "daunt": ("0.270", "0.269")}
    # The law lies 4 % and 10 % under the two beakers.
    assert round(100 * by_key["warmer"].deviation) == 4 and round(100 * by_key["colder"].deviation) == 10
    assert f"{by_key['speed'].measured:.1f}" == "35.3" and f"{by_key['empty'].measured:.2f}" == "5.30"
    assert f"{by_key['friction'].measured / 1e6:.0f}" == "27"
