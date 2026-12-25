"""First nothing, then all of it: the ketchup's engine against the figures its page states.

Every figure in the page's sentences is asserted here: the page's tube of 14 mm, whose weight pulls with 39.5 Pa where
45.0 are needed; the jolt that brings 79.0 and the ketchup that then runs on at 3.4 mm/s, empty in 35 s; the widest tubes
that hold; the doubled push that makes it 52 times as fast; the minutes one may wait after shaking; the flow's formula
against a sum over the tube's section; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ketchup_doubled, ketchup_figures
from staunlabor.domain.experiments import yield_stress as e

pytestmark = pytest.mark.unit

PAGE = e.Tube()


def at(**values: float) -> e.KetchupFigures:
    return ketchup_figures(replace(PAGE, **values))


def test_under_its_weight_the_page_s_ketchup_stays_and_a_jolt_of_1_g_frees_it():
    f = at()
    assert (PAGE.diameter_mm, PAGE.tilt_deg, PAGE.rest_pa, PAGE.wait_min, PAGE.jolt_g) == (14.0, 90.0, 45.0, 10.0, 1.0)
    assert f"{f.weight_pa:.1f}" == "39.5" and f"{f.start_pa:.1f}" == "45.0" and f"{f.jolted_pa:.1f}" == "79.0"
    assert not f.comes and f.freed and f.runs
    # A seventh of its weight on top would do.
    assert f"{f.least_jolt_g:.2f}" == "0.14"


def test_once_loose_the_same_weight_keeps_it_running():
    f = at()
    assert f.weight_pa > e.FLOW_PA and f"{e.FLOW_PA:.1f}" == "8.5"
    assert f"{1000 * f.speed_m_s:.1f}" == "3.4" and f"{f.empty_s:.0f}" == "35"
    assert f"{100 * f.core:.0f}" == "22"
    assert f.empty_s == pytest.approx(0.12 / f.speed_m_s)


def test_it_does_not_begin_slowly_at_16_mm_it_comes_at_9_mm_a_second():
    assert f"{at(wait_min=60.0).widest_mm:.0f}" == "16"
    assert not at(diameter_mm=15.9).comes and at(diameter_mm=16.0).comes
    assert f"{1000 * at(diameter_mm=16.0).speed_m_s:.1f}" == "8.7"
    # The lowest and the highest value of the 20 ketchups, at 23 and at 45 °C.
    assert f"{at(rest_pa=25.0).widest_mm:.0f}" == "9" and f"{at(rest_pa=65.0).widest_mm:.0f}" == "23"
    # Twice as wide as the page's tube: 12 cm in a third of a second.
    assert f"{at(diameter_mm=28.0).empty_s:.2f}" == "0.34"


def test_if_only_what_the_wall_s_pull_had_broken_flowed_the_leap_at_the_limit_would_be_small():
    """The page counts all the ketchup as loosened at once and says that the break really begins at the wall, so that near
    the limit it would run "much more slowly at first": the flow summed over the rings alone that bore 45 Pa."""

    def loosened(mm: float, broke_pa: float) -> float:
        stress, steps = e.wall_pa(mm, 1.0), 20_000
        rings = ((k + 0.5) / steps for k in range(steps))
        return mm / 2 * sum(r * r * e.shear_per_s(stress * r) / steps for r in rings if broke_pa * r >= 45.0)

    # 16 mm, coming by itself: 0.2 mm/s where the page has 8.7. 14 mm after the page's jolt: no difference.
    assert f"{loosened(16.0, e.wall_pa(16.0, 1.0)):.1f}" == "0.2"
    assert loosened(14.0, e.wall_pa(14.0, 2.0)) == pytest.approx(1000 * at().speed_m_s, rel=0.01)


def test_twice_the_push_makes_the_ketchup_52_times_as_fast_and_a_syrup_twice():
    d = ketchup_doubled(14.0)
    assert f"{1000 * d.single_m_s:.1f}" == "3.4" and f"{1000 * d.double_m_s:.0f}" == "177" and f"{d.times:.0f}" == "52"
    assert f"{2000 * d.single_m_s:.1f}" == "6.8"
    # Still within the measurement, which ends at 210 a second and 78.9 Pa, to a hundredth.
    assert e.shear_per_s(e.wall_pa(14.0, 2.0)) == pytest.approx(210.0, rel=0.01)
    with pytest.raises(ValueError, match="so narrow a tube"):
        ketchup_doubled(3.0)


def test_shaken_first_it_comes_by_itself_for_1_9_minutes():
    f = at()
    assert f"{f.comes_for_min:.1f}" == "1.9"
    assert at(wait_min=1.8).comes and not at(wait_min=2.0).comes
    # The assumed return: 95 per cent after three time constants, three minutes.
    assert e.RETURN_MIN == 1.0
    assert (e.start_pa(45.0, 3.0) - e.FLOW_PA) / (45.0 - e.FLOW_PA) == pytest.approx(0.95, abs=0.001)
    assert e.start_pa(45.0, 0.0) == e.FLOW_PA
    # A wide tube always lets it come; a flat one never.
    assert at(diameter_mm=20.0).comes_for_min is None and at(tilt_deg=0.0).comes_for_min == 0.0


def test_a_flat_tube_gives_nothing_and_a_jolt_only_as_long_as_it_lasts():
    f = at(tilt_deg=0.0)
    assert f.weight_pa == 0.0 and not f.comes and not f.runs and f.speed_m_s == 0.0 and f.empty_s is None
    assert f.widest_mm is None and f.core == 1.0
    assert at(tilt_deg=0.0, jolt_g=2.0).freed and not at(tilt_deg=0.0, jolt_g=2.0).runs
    assert not at(jolt_g=0.1).freed


def test_the_mean_speed_is_the_flow_curve_summed_over_the_tube():
    """The fluid shears by ``γ̇(τ_w·r/R)`` at ``r``; each ring adds what it shears to the speed of all inside it:
    ``Q = π·∫ r²·γ̇ dr``."""
    for mm in (10.0, 14.0, 20.0, 28.0):
        radius, stress, steps = mm / 2000, e.wall_pa(mm, 1.0), 20_000
        dr = radius / steps
        rings = ((k + 0.5) * dr for k in range(steps))
        flow = math.pi * sum(r * r * e.shear_per_s(stress * r / radius) * dr for r in rings)
        assert e.speed_m_s(mm, stress) == pytest.approx(flow / (math.pi * radius**2), rel=1e-6)


def test_the_flow_stays_laminar_and_starts_at_once():
    f = at(diameter_mm=28.0)
    viscosity = f.weight_pa / f.wall_per_s
    assert e.DENSITY * f.speed_m_s * 0.028 / viscosity < 100
    assert f.speed_m_s / e.G < 0.04


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"diameter_mm": 31.0}, "2 to 30 mm across"),
        ({"diameter_mm": math.nan}, "2 to 30 mm across"),
        ({"tilt_deg": 91.0}, "0 to 90 degrees"),
        ({"rest_pa": 8.0}, "8.544 to 200 Pa"),
        ({"wait_min": -1.0}, "naught to 60 minutes"),
        ({"jolt_g": 11.0}, "naught to 10 g"),
    ],
)
def test_the_engine_refuses_what_no_tube_can_be(wrong: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        at(**wrong)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("ketchup")}
    assert list(found) == ["curve", "core", "speed", "widest", "jolt", "tilt"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    # "Set it up" stays within the page's slider, which ends at ten minutes.
    assert all(r.setting["wait_min"] == 10.0 for r in found.values())
    said = {"core": ".4f", "speed": ".2f", "widest": ".2f", "jolt": ".3f", "tilt": ".1f"}
    assert {key: format(found[key].expected, digits) for key, digits in said.items()} == {
        "core": "0.1515",
        "speed": "39.83",
        "widest": "15.96",
        "jolt": "1.305",
        "tilt": "52.9",
    }
    assert f"{found['curve'].setting['diameter_mm']:.2f}" == "27.97"
    assert f"{8.544 + 22.5047 * 210**0.2131:.2f}" == "78.87"
    assert f"{e.wall_pa(20.0, 1.0):.2f}" == "56.41" and f"{e.wall_pa(10.0, 1.0):.2f}" == "28.20"
