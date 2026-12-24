"""The grain in the brine: its engine against the theory its page states.

Every figure in the page's sentences is asserted here: 1.4 times saturated a critical radius of 1.37 nm, 243 pairs
of ions, a hill of 152 kT and 10³⁰ years to wait in a litre; at 1.6 times 0.98 nm, 89, 78 and three days; at 1.7 a
hundredth of a second; 9.4 nm at 1.05; a tenth of a millimetre more than 36,000 times as wide as critical; an hour's
limit from 1.62 in a litre to 1.71 in a microlitre; the activity's power law against the measured fit; the grain's
way against its own equation; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crystalgrow_figures
from staunlabor.domain.experiments import supersaturation as engine

pytestmark = pytest.mark.unit

YEAR_S = 365.25 * 86_400
#: The surface's cost across the works Cedeno et al. compare, J/m²: the lowest of their own fits, Na et al.'s.
LOWEST_J_M2, HIGHEST_J_M2 = 0.0453, 0.087


def _at(times: float, seed_nm: float = 2.0, water_ml: float = 1000.0, grown_nm: float = 0.0) -> engine.CrystalFigures:
    return crystalgrow_figures(engine.Setup(times, seed_nm, water_ml, grown_nm))


@pytest.mark.parametrize(
    ("times", "critical", "pairs", "barrier"),
    [(1.4, "1.37", "243", "152"), (1.6, "0.98", "89", "78")],
)
def test_the_critical_grain_has_a_few_dozen_to_a_few_hundred_pairs_of_ions(times, critical, pairs, barrier):
    f = _at(times)
    assert f"{f.critical_nm:.2f}" == critical
    assert f"{f.critical_pairs:.0f}" == pairs
    assert f"{f.barrier_kt:.0f}" == barrier


def test_the_nearer_to_saturated_the_larger_the_critical_grain():
    assert f"{_at(1.05).critical_nm:.1f}" == "9.4"
    assert f"{_at(1.05).critical_pairs:.0f}" == "79839"
    assert f"{_at(1.9).critical_pairs:.0f}" == "35"


def test_a_grain_one_can_just_see_is_far_beyond_critical():
    # A tenth of a millimetre across at 1.4 times; at the slider's end, and at the 1.01 of cooled brines, still thousands.
    assert 36_000 < 0.05e6 / _at(1.4).critical_nm < 37_000
    assert 0.05e6 / _at(1.05).critical_nm > 5000
    assert 0.05e6 / engine.critical_nm(1.01) > 1000


def test_without_a_grain_a_litre_waits_10_to_the_30_years_or_a_hundredth_of_a_second():
    years = _at(1.4).wait_log10_s - math.log10(YEAR_S)
    assert f"{years:.1f}" == "30.2"
    assert f"{10 ** _at(1.6).wait_log10_s / 86_400:.1f}" == "2.9"
    assert f"{10 ** _at(1.7).wait_log10_s:.2f}" == "0.01"


def test_with_the_lowest_surface_cost_of_other_works_a_litre_waits_only_a_few_thousand_years():
    assert (f"{LOWEST_J_M2:.3f}", f"{HIGHEST_J_M2:.3f}") == ("0.045", "0.087")
    assert LOWEST_J_M2 < engine.SURFACE_J_M2 < HIGHEST_J_M2
    # The hill goes as the cost cubed; the rate at 1.6 times stays the paper's.
    for cost in (0.045, LOWEST_J_M2):
        lower = (engine.barrier_kt(1.4) - engine.barrier_kt(1.6)) * (cost / engine.SURFACE_J_M2) ** 3
        years = math.exp(lower) / (engine.ANCHOR_RATE * 1e-3) / YEAR_S
        assert 4000 < years < 6000


def test_the_waiting_time_follows_from_the_calculated_rate_at_1_6_times():
    assert 10 ** _at(1.6).wait_log10_s == pytest.approx(1 / (0.004 * 1e-3))


def test_a_brine_stays_clear_for_an_hour_up_to_much_the_same_saltiness_whatever_its_volume():
    assert f"{_at(1.4).clear_hour:.2f}" == "1.62"
    assert f"{_at(1.4, water_ml=0.005).clear_hour:.2f}" == "1.70"
    assert f"{_at(1.4, water_ml=0.001).clear_hour:.2f}" == "1.71"
    # The limit and the waiting time say the same.
    for water in (0.001, 1.0, 1000.0):
        limit = engine.clear_until(water, 3600.0)
        assert 10 ** engine.wait_log10_s(limit, water) == pytest.approx(3600)


def test_one_grain_in_the_paper_s_volumes_needs_ten_million_times_the_paper_s_rate():
    # 5 µl and 5000 s; the docs and the module say so.
    assert pytest.approx(1e7) == 1 / (5e-9 * 5000) / engine.ANCHOR_RATE
    assert engine.clear_until(0.005, 5000.0) == pytest.approx(1.695, abs=5e-4)


def test_the_universe_is_younger_than_the_wait_at_1_45_times_and_older_at_1_5():
    # The trick's chart draws 13.8 thousand million years at 10^17.64 seconds.
    age = math.log10(13.8e9 * YEAR_S)
    assert age == pytest.approx(17.64, abs=5e-3)
    assert _at(1.45).wait_log10_s > age > _at(1.5).wait_log10_s


def test_the_activity_s_power_law_meets_the_measured_fit_where_it_was_measured_and_one_at_saturation():
    def fit(s: float) -> float:
        return 2.1889 / (1 + math.exp(-2.147 * (s - 1.241)))

    power = engine.ACTIVITY_POWER - 1
    for s in (1.6, 1.7, 1.8, 1.9, 2.0):
        assert s**power == pytest.approx(fit(s), rel=0.015)
    assert 1.4**power == pytest.approx(fit(1.4), rel=0.05)
    # The fit itself does not pass through one there, so it cannot serve near saturation.
    assert fit(1.0) < 0.85


def test_the_hill_is_the_surface_s_cost_less_the_volume_s_gain_and_its_top_the_critical_size():
    gain = 2 * engine.THERMAL_J * 1.86 * math.log(1.4)
    for r_nm in (0.5, 1.0, 1.368, 2.0, 3.0):
        r = r_nm * 1e-9
        by_hand = (4 * math.pi * r**2 * 0.08 - 4 / 3 * math.pi * r**3 * 2.27e28 * gain) / engine.THERMAL_J
        assert engine.energy_kt(1.4, r_nm) == pytest.approx(by_hand, rel=1e-9)
    f = _at(1.4)
    top = engine.energy_kt(1.4, f.critical_nm)
    assert top == pytest.approx(f.barrier_kt)
    assert top > engine.energy_kt(1.4, 0.99 * f.critical_nm) and top > engine.energy_kt(1.4, 1.01 * f.critical_nm)


def test_a_smaller_grain_vanishes_and_a_larger_one_fills_the_view():
    small, large = _at(1.4, 1.2), _at(1.4, 2.0)
    assert not small.grows and large.grows
    assert _at(1.4, 1.2, grown_nm=small.end_nm).radius_nm == 0
    assert _at(1.4, 2.0, grown_nm=large.end_nm).radius_nm == large.view_nm
    assert large.view_nm == pytest.approx(3 * large.critical_nm)
    assert _at(1.4, 20.0).view_nm == 30


@pytest.mark.parametrize(
    ("times", "seed"), [(1.4, 2.0), (1.4, 1.37), (1.4, 1.2), (1.9, 20.0), (1.05, 5.0), (1.05, 0.3)]
)
def test_the_grain_s_radius_follows_its_equation(times, seed):
    f = _at(times, seed)
    assert _at(times, seed).radius_nm == seed
    for share in (0.2, 0.5, 0.8):
        now, dt = share * f.end_nm, 1e-4 * f.end_nm
        before, r, after = (_at(times, seed, grown_nm=now + d).radius_nm for d in (-dt, 0.0, dt))
        assert (after - before) / (2 * dt) == pytest.approx(1 - f.critical_nm / r, rel=1e-3)


def test_a_grain_of_exactly_the_critical_size_stays_as_it_is():
    critical = engine.critical_nm(1.4)
    f = _at(1.4, critical, grown_nm=3.0)
    assert f.radius_nm == critical and not f.grows and f.end_nm == f.view_nm


def test_at_1_05_times_the_waiting_time_has_over_3000_digits():
    assert 3000 < _at(1.05).wait_log10_s < 3200


def test_the_salt_that_comes_out_is_what_was_too_much():
    assert f"{_at(1.4).crystals_g:.0f}" == "144"
    assert f"{_at(1.4).crystals_ml:.0f}" == "66"
    assert f"{6.15 * 58.44:.0f}" == "359"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"times": 1.04}, "1.05 to 1.9"),
        ({"times": 1.91}, "1.05 to 1.9"),
        ({"times": math.nan}, "1.05 to 1.9"),
        ({"seed_nm": 0.29}, "0.3 to 20 nm"),
        ({"seed_nm": 20.1}, "0.3 to 20 nm"),
        ({"water_ml": 0.0}, "0.001 ml to 1 litre"),
        ({"water_ml": 1001.0}, "0.001 ml to 1 litre"),
        ({"grown_nm": -1.0}, "naught to 1000"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


@pytest.mark.parametrize("times", [1.0, 0.5, math.inf, math.nan])
def test_a_brine_without_too_much_salt_has_no_critical_size(times):
    with pytest.raises(ValueError, match="too much salt"):
        engine.critical_nm(times)


def test_the_checks_hold_and_have_the_values_their_words_state():
    found = {r.key: r for r in results("crystalgrow")}
    assert list(found) == ["capillary", "radius", "barrier", "pairs", "salt"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['capillary'].measured:.2f}" == "1.70"
    assert f"{found['radius'].expected:.2f}" == "0.98"
    assert f"{found['barrier'].expected:.0f}" == "152"
    # The steps written out on the page.
    y = 2.1889 / (1 + math.exp(-2.147 * (1.6 - 1.241)))
    assert f"{y:.3f} {math.log(1.6 * y):.3f}" == "1.497 0.873"
    gain = 2 * 1.86 * math.log(1.4)
    per_m3 = gain * engine.THERMAL_J * 2.27e28
    assert f"{gain:.3f} {per_m3:.3e} {16 * math.pi * 0.08**3 / (3 * per_m3**2):.2e}" == "1.252 1.170e+08 6.27e-19"
    ball, cube = 4 / 3 * math.pi * found["radius"].expected ** 3, 0.56402**3
    assert f"{ball:.2f} {cube:.4f} {ball / cube:.0f} {4 / cube * 1e27:.2e}" == "3.95 0.1794 22 2.23e+28"
    assert f"{found['pairs'].expected:.0f}" == "88"
    assert f"{found['salt'].expected:.1f}" == "143.6"
