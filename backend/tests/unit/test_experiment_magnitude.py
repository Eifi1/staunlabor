"""One step, thirty-two times as much (the page ``magnitude``): the figures its texts state, what a step does to a quake's energy, swing, fault
and slip, and the law of how often against the USGS's counts."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import magnitude_figures as figures
from staunlabor.domain.experiments.earthquake_magnitude import (
    COUNTED,
    COUNTED_YEARS,
    MAGNITUDES,
    STRESS_DROP_PA,
    Setup,
    quake,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
TWH = 3.6e15


@pytest.mark.parametrize("weaker", [4.0, 5.3, 7.0, 8.5])
def test_a_step_is_316_times_the_energy_and_ten_times_the_swing(weaker):
    step = figures(Setup(weaker + 1, weaker))
    assert round(step.energy_ratio, 1) == 31.6
    assert step.swing_ratio == pytest.approx(10)
    assert step.first.energy_j / step.second.energy_j == pytest.approx(step.energy_ratio)
    assert step.first.moment_nm / step.second.moment_nm == pytest.approx(step.energy_ratio)
    assert step.second.per_year / step.first.per_year == pytest.approx(10)


def test_the_step_is_ten_times_the_area_and_the_root_of_ten_times_the_slip():
    step = figures(Setup(8.0, 7.0))
    assert step.area_ratio == pytest.approx(10)
    assert step.slip_ratio == pytest.approx(math.sqrt(10))
    assert round(step.slip_ratio, 2) == 3.16
    assert step.area_ratio * step.slip_ratio == pytest.approx(step.energy_ratio)


def test_two_steps_are_a_thousand_and_four_a_million():
    assert figures(Setup(7.0, 5.0)).energy_ratio == pytest.approx(1000)
    assert figures(Setup(9.0, 5.0)).energy_ratio == pytest.approx(1e6)


def test_the_order_of_the_two_does_not_matter_and_equal_ones_are_equal():
    one, other = figures(Setup(5.8, 8.7)), figures(Setup(8.7, 5.8))
    for name in ("energy_ratio", "swing_ratio", "area_ratio", "slip_ratio"):
        assert getattr(one, name) == pytest.approx(getattr(other, name)) == max(1, getattr(one, name))
        assert getattr(figures(Setup(6.0, 6.0)), name) == 1
    assert one.first == other.second


def test_the_energies_as_electricity():
    assert quake(8.0).energy_j == pytest.approx(6.3e16, rel=2e-3)
    assert round(quake(8.0).energy_j / TWH, 1) == 17.5
    assert round(1000 * quake(7.0).energy_j / TWH) == 554
    # The USGS's other estimate, log E = 5.24 + 1.44 M.
    assert round(10**1.44, 1) == 27.5


def test_the_magnitude_comes_back_from_the_moment():
    for magnitude in (4.0, 6.7, 9.5):
        assert 2 / 3 * (math.log10(quake(magnitude).moment_nm) - 9.1) == pytest.approx(magnitude)
    # Tohoku 2011, 3.9e22 N·m.
    assert round(2 / 3 * (math.log10(3.9e22) - 9.1), 1) == 9.0


def test_the_faults_of_a_5_a_7_and_a_9():
    five, seven, nine = quake(5.0), quake(7.0), quake(9.0)
    assert [round(q.area_m2 / 1e6 / size, 1) for q, size in ((five, 10), (seven, 1000), (nine, 100_000))] == [
        1.0,
        1.0,
        1.0,
    ]
    assert round(100 * five.slip_m) == 13
    assert round(seven.slip_m, 1) == 1.3
    assert round(nine.slip_m) == 13
    assert 500 * 200 == 100_000


def test_the_moment_is_rigidity_times_area_times_slip_and_the_stress_drop_the_circles():
    q = quake(6.4)
    assert 30e9 * q.area_m2 * q.slip_m == pytest.approx(q.moment_nm)
    assert STRESS_DROP_PA == 3e6
    assert 16 / 7 * STRESS_DROP_PA * math.sqrt(q.area_m2 / math.pi) ** 3 == pytest.approx(q.moment_nm)


def test_the_law_and_the_counts_of_22_years():
    assert len(range(2000, 2022)) == COUNTED_YEARS
    assert [round(count / COUNTED_YEARS) for _, count in COUNTED] == [1766, 152, 15, 1]
    assert [quake(m).per_year for m in (6.0, 7.0)] == [160, 16]
    assert COUNTED[-1] == (8.0, 27)
    assert round(COUNTED_YEARS * quake(8.0).per_year) == 35
    assert round(math.log10(16) + 7, 1) == 8.2
    # For every quake of 8 and more, nine between 7 and 8.
    assert quake(7.0).per_year / quake(8.0).per_year - 1 == pytest.approx(9)


def test_together_the_stronger_ones_contribute_more():
    step = figures(Setup(8.0, 7.0))
    assert round(step.energy_ratio * step.first.per_year / step.second.per_year, 1) == 3.2


def test_the_grid_stands_up_to_two_steps_apart():
    # ``magnitude-views.tsx``: the larger square is 150 wide, and one narrower than 4.7 is not ruled into it. The sliders go by 0.1.
    views = (LOCALES.parents[2] / "features/experiments/magnitude-views.tsx").read_text(encoding="utf-8")
    assert "side: 150, least: 2, cell: 4.7 }" in views

    def side(apart: float) -> float:
        return 150 / math.sqrt(figures(Setup(5 + apart, 5.0)).energy_ratio)

    assert side(2.0) > 4.7 > side(2.1)


def test_the_smaller_square_becomes_a_dot_two_and_a_half_steps_down():
    # A square of 150 units beside one of 2, the smallest drawn.
    assert 2.4 < math.log10((150 / 2) ** 2) / 1.5 < 2.6


def test_what_the_page_does_not_offer_is_refused():
    assert MAGNITUDES == (4.0, 9.5)
    for magnitude in (3.9, 9.6, math.nan):
        with pytest.raises(ValueError, match=r"4 to 9\.5"):
            Setup(first=magnitude)
        with pytest.raises(ValueError, match=r"4 to 9\.5"):
            Setup(second=magnitude)
        with pytest.raises(ValueError, match=r"4 to 9\.5"):
            quake(magnitude)


def test_the_texts_state_these_figures():
    told = json.loads((LOCALES / "exhibits/magnitude/en.json").read_text(encoding="utf-8").replace("\u00a0", " "))[
        "experiments"
    ]["magnitude"]
    model, computed, sweet = told["model"], told["computed"], told["sweet"]
    assert "31.6 times" in model["magnitude"]
    assert all(figure in model["energy"] for figure in ("6.3 · 10¹⁶ J", "17.5 TWh", "554 GWh"))
    assert all(figure in model["ratio"] for figure in ("31.6", "1,000", "a million", "1.44", "27.5"))
    assert all(figure in model["often"] for figure in ("16 earthquakes", "8.2", "ten times rarer"))
    assert all(figure in model["counted"] for figure in ("1,766", "152", "15 of 7", "27 in the 22 years", "35"))
    assert all(figure in computed["round"] for figure in ("3 MPa", "30 GPa"))
    assert all(
        figure in computed["numbers"] for figure in ("10 km²", "13 cm", "1,000 km²", "1.3 m", "100,000 km²", "13 m")
    )
    # The sources' own: Allmann & Shearer's range of stress drops, the first estimate for Tohoku, the strongest quake recorded.
    assert "0.3 to 50 MPa" in computed["left_out"] and "500 km by 200 km" in computed["numbers"]
    assert f"magnitude {MAGNITUDES[1]}, in Chile in 1960" in told["play"]["first_hint"]
    assert "3.16-fold" in sweet["three"] and "31.6 times" in sweet["product"]
    assert all(figure in sweet["small"] for figure in ("32 of magnitude 7", "only nine", "3.2 times"))
    caption = told["play"]["caption"]
    assert "Up to two steps apart, a grid" in caption["energy"] and "two and a half steps" in caption["energy"]
    card = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["magnitude"]
    assert all(figure in card["summary"] for figure in ("ten times", "32 times", "a million times"))


def test_the_check_cases_hold():
    found = results("magnitude")
    assert [r.key for r in found] == ["seismogram", "stronger", "energy", "area", "tohoku", "often"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["tohoku", "often"]
    # The texts of the cases: 794 and 22,387 times; 555 TWh; 14,000 against 10,100 km², a good quarter less; 13.0 m; 3,351 in 22 years.
    apart = figures(Setup(8.7, 5.8))
    assert round(apart.swing_ratio) == 794 and round(apart.energy_ratio) == 22_387
    expected = {r.key: r.expected for r in found}
    assert int(expected["energy"]) == 555
    assert round(expected["area"], -3) == 14_000 and round(quake(8.0).area_m2 / 1e6, -2) == 10_100
    assert 0.25 < 1 - quake(8.0).area_m2 / 1e6 / expected["area"] < 0.3
    assert round(expected["tohoku"], 1) == 13.0
    assert 3021 + 303 + 27 == COUNTED[1][1] == 3351 and round(expected["often"], 1) == 152.3
