"""The well that flows by itself: where it does, what it gives, and what is left of the neighbour's.

Every figure the page's prose states is asserted here (CLAUDE.md, "The prose states only what a test asserts").
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import artesian_well as e
from staunlabor.domain.experiments import wellwater_figures

PAGE = e.Setup()
SHUT = e.Setup(take_l_s=0.0)
FOOT = 0.3048


def test_the_pressure_line_stands_twenty_metres_over_the_valley_floor() -> None:
    f = wellwater_figures(PAGE)
    assert (f.ground_m, f.natural_m) == (pytest.approx(30.0), pytest.approx(50.0))
    assert min((e.ground_m(k / 100), k / 100) for k in range(50, 951))[1] == 5.0
    assert e.natural_m(0.0) == 60.0
    assert e.natural_m(3.0) - e.natural_m(4.0) == pytest.approx(2.0)
    # The sand lies 78 m under the valley's floor.
    assert f"{f.ground_m - e.sand_top_m(5.0):.0f}" == "78"


def test_it_flows_by_itself_only_in_the_valley() -> None:
    flowing = [k / 100 for k in range(50, 951) if e.natural_m(k / 100) > e.ground_m(k / 100)]
    assert (f"{flowing[0]:.1f}", f"{flowing[-1]:.1f}") == ("2.1", "7.1")
    # One stretch, with no gap in it.
    assert len(flowing) == round((flowing[-1] - flowing[0]) * 100) + 1
    # With the neighbour's flowing too, the page's places give water from 2.2 to 6.9 km.
    for sand in (2e-5, 1e-4, 5e-4):
        giving = [k / 10 for k in range(5, 96) if wellwater_figures(e.Setup(k / 10, 0.0, sand)).free_l_s > 0]
        assert (giving[0], giving[-1]) == (2.2, 6.9)


def test_in_the_coarse_sand_more_comes_by_itself_than_the_page_lets_one_take() -> None:
    coarse = wellwater_figures(e.Setup(take_l_s=e.MOST_L_S, sand_m_s=5e-4))
    assert e.MOST_L_S == 60.0
    assert coarse.by_itself
    assert f"{coarse.free_l_s:.1f}" == "111.9"


def test_the_shut_well_stands_under_pressure_and_the_open_one_gives_22_litres() -> None:
    shut = wellwater_figures(SHUT)
    assert f"{shut.level_m - shut.ground_m:.1f}" == "19.2"
    assert not shut.by_itself
    assert f"{shut.free_l_s:.1f}" == "22.4"
    opened = wellwater_figures(e.Setup(take_l_s=shut.free_l_s))
    assert opened.by_itself
    assert opened.level_m == pytest.approx(opened.ground_m, abs=1e-9)
    assert not wellwater_figures(e.Setup(take_l_s=23.0)).by_itself


def test_every_litre_costs_the_neighbour_and_31_dry_his_well() -> None:
    assert f"{wellwater_figures(SHUT).neighbour_l_s:.1f}" == "5.1"
    assert wellwater_figures(PAGE).neighbour_alone_l_s == wellwater_figures(SHUT).neighbour_l_s
    assert f"{wellwater_figures(PAGE).neighbour_l_s:.1f}" == "3.5"
    opened = wellwater_figures(e.Setup(take_l_s=wellwater_figures(PAGE).free_l_s))
    assert f"{opened.neighbour_l_s:.1f}" == "1.4"
    assert f"{opened.stops_l_s:.1f}" == "30.7"
    assert wellwater_figures(e.Setup(take_l_s=30.0)).neighbour_l_s > 0
    dry = wellwater_figures(e.Setup(take_l_s=31.0))
    assert dry.neighbour_l_s == 0.0
    assert dry.neighbour_level_m < e.ground_m(e.NEIGHBOUR_KM)


def test_ten_litres_lower_the_own_well_by_nine_metres_and_the_neighbours_by_one_and_a_half() -> None:
    transmissivity = 1e-4 * 20
    own = e.drawdown_m(0.010, transmissivity, 10_000, e.RADIUS_M)
    beside = e.drawdown_m(0.010, transmissivity, 11_750, 1750)
    assert (f"{own:.1f}", f"{beside:.1f}") == ("8.8", "1.5")
    # 4.66 m of head to spare at the neighbour's; the page's 1.75 km between the wells.
    assert f"{e.natural_m(e.NEIGHBOUR_KM) - e.ground_m(e.NEIGHBOUR_KM):.2f}" == "4.66"
    assert e.NEIGHBOUR_KM - PAGE.place_km == 1.75


def test_a_flowing_neighbour_holds_its_water_at_the_ground() -> None:
    for take in (0.0, 10.0, 30.0):
        assert wellwater_figures(e.Setup(take_l_s=take)).neighbour_level_m == pytest.approx(e.ground_m(6.75))


def test_the_head_along_the_line_passes_through_both_wells_and_is_untouched_at_the_hill() -> None:
    f = wellwater_figures(PAGE)
    assert e.head_m(PAGE, f, 5.0) == pytest.approx(f.level_m)
    assert e.head_m(PAGE, f, e.NEIGHBOUR_KM) == pytest.approx(f.neighbour_level_m)
    assert e.head_m(PAGE, f, 0.0) == 60.0
    assert all(e.head_m(PAGE, f, k / 10) < e.natural_m(k / 10) for k in range(1, 104))


def test_the_water_is_two_hundred_years_on_its_way() -> None:
    f = wellwater_figures(PAGE)
    assert f"{f.years:.0f}" == "198"
    assert f"{f.speed_m_year:.0f}" == "25"
    # A coarser sand five times as fast, a finer one five times as slow.
    assert f"{wellwater_figures(e.Setup(sand_m_s=5e-4)).years:.0f}" == "40"
    assert f"{wellwater_figures(e.Setup(sand_m_s=2e-5)).years:.0f}" == "990"
    # Under the foot a day that the US Geological Survey calls a high rate, over its foot a year.
    assert FOOT < f.speed_m_year < FOOT * 365.25
    assert f"{FOOT:.1f}" == "0.3"
    # A quarter of the sand is gaps: four times as long without them; wells 30 cm across.
    assert (1 / e.POROSITY, 2 * e.RADIUS_M, e.THICKNESS_M) == (4.0, 0.3, 20.0)


def test_a_finer_sand_gives_out_at_the_top_of_the_sand() -> None:
    fine = wellwater_figures(e.Setup(take_l_s=60.0, sand_m_s=2e-5))
    assert f"{fine.limit_l_s:.1f}" == "22.2"
    assert fine.given_l_s == fine.limit_l_s
    assert fine.level_m == pytest.approx(e.sand_top_m(5.0))
    # At every place and in every sand the neighbour's is dry only when the reader's already needs a pump.
    for k in range(5, 96):
        for sand in (2e-5, 1e-4, 5e-4):
            f = wellwater_figures(e.Setup(k / 10, 0.0, sand))
            assert f.stops_l_s > f.free_l_s
            assert f.level_m > e.sand_top_m(k / 10)


def test_the_figures_of_the_well_at_franklin_are_the_sources_in_metres() -> None:
    # US Geological Survey, Circular 1186: about 600 ft deep, 7 ft over the land, now 150 to more than 200 ft under it.
    assert [f"{feet * FOOT:.0f}" for feet in (600, 7, 150, 200)] == ["183", "2", "46", "61"]


def test_the_engine_refuses_what_the_page_cannot_ask() -> None:
    for place in (0.4, 9.6, math.nan):
        with pytest.raises(ValueError, match=r"0\.5 to 9\.5 km"):
            e.Setup(place_km=place)
    with pytest.raises(ValueError, match="at least 40 m apart"):
        e.Setup(place_km=6.76)
    for take in (-1.0, 61.0, math.nan):
        with pytest.raises(ValueError, match="0 to 60 litres"):
            e.Setup(take_l_s=take)
    for sand in (0.0, 1.0, math.nan):
        with pytest.raises(ValueError, match=r"0\.00001 to 0\.001"):
            e.Setup(sand_m_s=sand)


def test_every_check_holds() -> None:
    found = results("wellwater")
    assert [r.key for r in found] == ["exercise", "double", "hill", "free", "neighbour", "years"]
    for r in found:
        assert r.deviation <= r.tolerance, (r.key, r.deviation)
    values = {r.key: r.measured for r in found}
    assert f"{values['exercise']:.3f}" == "0.863"
    assert f"{values['exercise'] / FOOT:.2f}" == "2.83"
    assert f"{found[0].expected:.3f}" == "0.866"
    assert f"{values['free']:.1f}" == "22.4"
    assert f"{values['neighbour']:.1f}" == "30.7"
    assert f"{values['years']:.0f}" == "198"
