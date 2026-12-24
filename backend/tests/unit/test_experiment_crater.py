"""A crater far bigger than its stone: the engine against what its page states.

Every figure in the prose is asserted here: the three impacts of the authors' table, the real
craters beside them, what size, speed and angle do, the energy in TNT, the depth and how often.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import crater_figures
from staunlabor.domain.experiments import crater_size as e

PAGE = e.Impact()
RIES = e.Impact("stone", 1750.0, 20.0, 45.0, "crystalline")
CHICXULUB = e.Impact("stone", 18_000.0, 20.0, 45.0, "crystalline")

#: The real craters as Wikipedia has them: the body, m, and the crater, m. The bodies are estimates.
REAL = {"arizona": (50.0, 1200.0), "ries": (1500.0, 24_000.0), "chicxulub": (10_000.0, 200_000.0)}
#: Meteor Crater's depth and rim, m, and the iron's speed, km/s (Wikipedia).
REAL_DEPTH_M, REAL_RIM_M, REAL_SPEED_KM_S = 170.0, 45.0, 12.8
#: Wikipedia, "Impact event": the largest stone in its table of bursts in the air and the smallest
#: that leaves a crater, m, at 17 km/s and 45°; and a kilometre's mean time, years.
BURSTS_M, STRIKES_M = 85.0, 100.0
KILOMETRE_YEARS = 500_000.0
#: The authors' share of iron among the asteroids near the earth (Table 6, note a).
IRON_SHARE = 0.05


def test_the_page_opens_with_forty_metres_of_iron_and_a_crater_of_1200():
    f = crater_figures(PAGE)
    assert (PAGE.stuff, PAGE.diameter_m, PAGE.speed_km_s, PAGE.angle_deg) == ("iron", 40.0, 10.0, 45.0)
    assert f"{f.crater_m / 1000:.1f}" == "1.2" and round(f.times) == 29
    assert (f"{f.least_m:.1g}", f"{f.most_m / 1000:.1f}") == ("8e+02", "1.5")
    assert not f.caved_in and not f.breaks
    assert f"{f.megatons:.1f}" == "3.2"


def test_the_bigger_the_stone_the_fewer_times_its_size():
    ries, chicxulub = crater_figures(RIES), crater_figures(CHICXULUB)
    assert (round(ries.crater_m / 1000), round(ries.times)) == (24, 14)
    assert (round(chicxulub.crater_m / 1000), round(chicxulub.times)) == (186, 10)
    assert ries.caved_in and chicxulub.caved_in
    # The sentence names the speeds, for they count: 40 m of iron at the stones' 20 km/s dig 40 times their size.
    assert (PAGE.speed_km_s, RIES.speed_km_s, CHICXULUB.speed_km_s) == (10.0, 20.0, 20.0)
    assert round(crater_figures(replace(PAGE, speed_km_s=20.0)).times) == 40
    # The chart's rings (Wikipedia's bodies) and the buttons (the authors') are two sets of estimates.
    assert [body for body, _ in REAL.values()] == [50.0, 1500.0, 10_000.0]
    assert [i.diameter_m for i in (PAGE, RIES, CHICXULUB)] == [40.0, 1750.0, 18_000.0]
    assert [round(crater / body) for body, crater in REAL.values()] == [24, 16, 20]


def test_twice_the_size_twice_the_speed_and_the_angle():
    f = crater_figures(PAGE)
    twice = crater_figures(replace(PAGE, diameter_m=80.0))
    assert f"{twice.first_m / f.first_m:.1f}" == f"{twice.crater_m / f.crater_m:.1f}" == "1.7"
    assert twice.energy_j == pytest.approx(8 * f.energy_j)
    assert f"{twice.years / f.years:.0f}" == "5"
    fast = crater_figures(replace(PAGE, speed_km_s=20.0))
    assert f"{fast.crater_m / f.crater_m:.1f}" == "1.4" and fast.energy_j == pytest.approx(4 * f.energy_j)
    flat = crater_figures(replace(PAGE, angle_deg=15.0))
    steep = crater_figures(replace(PAGE, angle_deg=90.0))
    assert (round(flat.crater_m, -1), round(steep.crater_m, -1)) == (840, 1320)
    assert round(100 * flat.crater_m / steep.crater_m) == 64


def test_the_energy_in_tnt():
    assert round(e.tnt_times(10.0)) == 12 and round(e.tnt_times(20.0)) == 48
    assert e.tnt_times(2.9) == pytest.approx(1, abs=0.01)


def test_the_real_crater_beside_the_rule():
    body, crater = REAL["arizona"]
    f = crater_figures(e.Impact("iron", body, REAL_SPEED_KM_S))
    assert f"{f.crater_m / 1000:.1f}" == "1.6" and round(100 * (f.crater_m / crater - 1)) == 30
    # Inside the range the rule claims for itself.
    assert f.least_m < crater < f.most_m
    page = crater_figures(PAGE)
    assert page.rim_m is not None
    assert (round(page.depth_m, -1), round(page.rim_m)) == (250, 34)
    assert page.depth_m > 1.4 * REAL_DEPTH_M and page.rim_m < REAL_RIM_M


def test_a_bowl_is_a_fifth_as_deep_as_wide_and_a_caved_in_crater_is_flat():
    for i in (PAGE, replace(PAGE, diameter_m=30.0, stuff="ice"), replace(PAGE, diameter_m=80.0)):
        f = crater_figures(i)
        assert not f.caved_in and f.crater_m == pytest.approx(1.25 * f.first_m)
        assert f"{f.depth_m / f.crater_m:.3f}" == "0.213"
        # Worked again from the shares: hole, rim, rubble.
        hole, rim = 0.8 / math.sqrt(8), 0.07 * 0.8**4
        assert f.depth_m / f.crater_m == pytest.approx(hole + rim - 2.8 * 0.032 * (hole + rim) / hole)
        assert f.hole_m > f.depth_m
    ries = crater_figures(RIES)
    assert ries.rim_m is None and round(ries.crater_m / ries.depth_m) == 23
    assert f"{ries.depth_m / 1000:.1f}" == "1.0"


def test_the_two_rules_do_not_meet_at_the_border():
    below, above = e.crater_m(2560.0), e.crater_m(2560.001)
    assert (f"{below / 1000:.1f}", f"{above / 1000:.1f}") == ("3.2", "2.9")
    assert not e.caves_in(2560.0) and e.caves_in(2560.001)


def test_how_often():
    assert round(crater_figures(PAGE).years, -1) == 280
    kilometre = crater_figures(replace(RIES, diameter_m=1000.0)).years
    assert round(kilometre, -4) == 540_000 and kilometre == pytest.approx(KILOMETRE_YEARS, rel=0.1)
    assert round(crater_figures(RIES).years / 1e6) == 2
    assert round(crater_figures(CHICXULUB).years / 1e6, -1) == 490
    assert 1 / IRON_SHARE == 20


def test_small_stones_burst_in_the_air_and_iron_does_not():
    assert BURSTS_M < e.BREAKS_UNDER_M == STRIKES_M
    small = replace(PAGE, diameter_m=99.0)
    assert not crater_figures(small).breaks
    for stuff in ("stone", "ice"):
        assert crater_figures(replace(small, stuff=stuff)).breaks
        assert not crater_figures(replace(small, stuff=stuff, diameter_m=100.0)).breaks


def test_a_lighter_body_digs_less_and_harder_rock_a_little_less():
    widths = [crater_figures(replace(PAGE, stuff=stuff)).crater_m for stuff in e.STUFFS]
    assert widths == sorted(widths, reverse=True)
    assert e.STUFFS["ice"] == (500 + 1500) / 2
    hard = crater_figures(replace(PAGE, ground="crystalline")).crater_m / crater_figures(PAGE).crater_m
    assert round(100 * (1 - hard)) == 3


def test_it_refuses_what_the_rules_do_not_hold_for():
    for change, words in (
        ({"stuff": "gold"}, "the body is one of"),
        ({"ground": "sea"}, "the ground is one of"),
        ({"diameter_m": 29.0}, "30 m to 20 km"),
        ({"diameter_m": 20_001.0}, "30 m to 20 km"),
        ({"diameter_m": math.nan}, "30 m to 20 km"),
        ({"speed_km_s": 4.9}, "5 to 72 km/s"),
        ({"speed_km_s": 73.0}, "5 to 72 km/s"),
        ({"angle_deg": 14.0}, "15 to 90 degrees"),
        ({"angle_deg": 91.0}, "15 to 90 degrees"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_every_check_case_holds_and_the_words_give_the_deviations():
    found = {r.key: r for r in results("crater")}
    assert list(found) == ["arizona", "ries", "chicxulub", "energy", "rare", "real"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in found.values())
    assert f"{found['arizona'].measured:.2f}" == "1.18"
    assert round(100 * found["rare"].deviation) == 3
    assert round(100 * found["real"].deviation) == 30
    assert (round(100 * (0.8 / 1.161 - 1)), round(100 * (1.5 / 1.161 - 1))) == (-31, 29)
    assert found["ries"].deviation < 0.005 and found["chicxulub"].deviation < 0.005
