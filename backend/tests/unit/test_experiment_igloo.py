"""How snow keeps one warm: the engine against the figures its page states.

Asserted here: heat in equals heat out for five hundred random houses; the wall that melts stays at naught and the room at
its most, however thick; the wall that stops, against a fine time loop and to the balance; +4.5 °C at −40 with two
people and a lamp of 600 W, −25 without the lamp, −25 behind solid ice; 16.8 cm that hold, 7.4 with 1500 W after a
week; Kershaw's houses, a third leakier than the model; Koppes' four occupants; the refusals; the checks.
"""

from __future__ import annotations

import math
import random
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import igloo, results
from staunlabor.domain.experiments import igloo_course as course
from staunlabor.domain.experiments import igloo_figures as figures
from staunlabor.domain.experiments import igloo_warmth as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
#: Kershaw, Scott and Welch 1996 (Arctic 49, 328): the small test house and what the page quotes of it.
SMALL = replace(PAGE, outside_c=-30.0, wall_cm=14.7, density=416.4, floor_m=3.05)
FLUX_W_M2K, SMALL_WALL_M2, EMPTY_K, PEOPLE_SHARE = 2.24, 13.41, 5.0, (0.08, 0.14)
FAT_KG_DAY, FAT_SETTING = 2.3, (-30.0, 5.0)
#: The same paper's table 1, °C: outside, door well, platform, middle, roof.
STEFANSSON = (-45.6, -40.0, -6.7, 2.8, 13.9)
MATHIASSEN = ((-34.0, -6.0, -3.1, 1.6), (-41.0, -7.0, -1.0, 4.0), (-30.0, 0.5, 5.2, 9.8))
#: Koppes 1948 in Elsner and Pruitt 1959 (Arctic 12, 20): 50 °F, 11 feet across, 9 inches of 1.48 BTU·in/(ft²·h·°F).
KOPPES_K, KOPPES_FLOOR_M, KOPPES_WALL_CM, KOPPES_CONDUCTIVITY = 50 / 1.8, 11 * 0.3048, 9 * 2.54, 1.48 * 0.14423
#: Holihan and others 2003, behind Wikipedia's 16 °C "by body heat alone": outside, K, and the bare body's skin, K.
HOLIHAN = (261.0, 310.0)
#: What the page tells of skins, °C without and with them (Boas and Mathiassen in Kershaw), and the test houses' vent, cm.
BARE_C, LINED_C, VENT_CM = (1, 3), (10, 20), 8


def _houses(count: int) -> list[e.Setup]:
    rng = random.Random(1996)
    ranges = (e.LAMP_W, e.WALL_CM, e.DENSITY, e.FLOOR_M)
    return [
        e.Setup(rng.uniform(*e.OUTSIDE_C), rng.randint(*e.PEOPLE), *(rng.uniform(*r) for r in ranges))
        for _ in range(count)
    ]


def test_what_comes_in_goes_out_or_melts_snow():
    for s in _houses(500):
        f = figures(s)
        r1, r2 = s.floor_m / 2, s.floor_m / 2 + s.wall_cm / 100
        snow = 2 * math.pi * f.conductivity * (f.wall_c - f.outer_c) / (1 / r1 - 1 / r2)
        assert snow == pytest.approx((f.outer_c - s.outside_c) * 2 * math.pi * r2**2 / 0.04, abs=1e-6)
        assert f.heat_w == pytest.approx((f.air_c - f.wall_c) * 2 * math.pi * r1**2 / 0.13, abs=1e-6)
        assert f.heat_w == pytest.approx(snow + f.melt_kg_day * 333_550 / 86_400, abs=1e-6)
        assert f.wall_c <= 0
        assert f.melts == (f.holds_cm is not None and s.wall_cm > f.holds_cm)


def test_a_wall_that_melts_keeps_the_room_at_its_most_however_thick():
    for s in _houses(300):
        f = figures(s)
        assert f.air_c <= f.most_c + 1e-12
        if f.melts:
            assert (f.wall_c, f.air_c) == (0.0, f.most_c)
        else:
            assert f.air_c == pytest.approx(s.outside_c + f.heat_w / f.loss_w_k)


def test_the_wall_melts_down_to_the_one_that_holds_as_a_fine_time_loop_has_it():
    for s in (replace(PAGE, lamp_w=1500.0), replace(PAGE, wall_cm=40.0), replace(PAGE, outside_c=-10.0)):
        left, fine = course(s), s.wall_cm
        per_cm = s.density * e.MELT_J_KG * math.pi * s.floor_m**2 / 2 / 100
        slices = 200
        for k in range(1, len(left)):
            for _ in range(slices):
                kilograms = figures(s, fine).melt_kg_day
                fine -= kilograms * e.MELT_J_KG * e.STEP_DAYS / slices / per_cm
            if k % 100 == 0:
                assert left[k] == pytest.approx(fine, abs=0.05)
        assert all(b <= a for a, b in pairwise(left))
        assert left[-1] >= figures(s).holds_cm


def test_no_house_melts_below_the_wall_that_holds():
    for s in _houses(60):
        left, holds = course(s), figures(s).holds_cm
        assert len(left) == 601
        if holds is None or holds >= s.wall_cm:
            assert set(left) == {s.wall_cm}
        else:
            assert min(left) >= holds
            assert figures(s, left[-1]).air_c == figures(s).air_c


def test_the_page_opens_just_above_freezing_at_forty_below():
    f = figures(PAGE)
    assert (round(f.air_c, 1), round(f.wall_c, 1), round(f.most_c, 1)) == (4.5, -3.7, 8.2)
    assert (round(f.heat_w), round(f.loss_w_k, 1), round(f.conductivity, 2)) == (891, 20.0, 0.25)
    assert not f.melts
    assert round(f.fat_kg_day, 1) == 1.3
    assert round(e.PERSON_W) == 145


def test_two_people_alone_do_not_get_the_room_above_freezing():
    alone = figures(replace(PAGE, lamp_w=0.0))
    assert round(alone.air_c) == -25
    assert round(alone.air_c + 40, 1) == 14.5
    assert figures(replace(PAGE, lamp_w=0.0, wall_cm=60.0)).air_c < 0


def test_ice_lets_out_three_times_as_much_and_more_than_half_the_snow_is_air():
    ice = figures(replace(PAGE, density=917.0))
    assert round(ice.loss_w_k / figures(PAGE).loss_w_k, 1) == 3.0
    assert round(ice.air_c) == -25
    assert round(ice.conductivity / figures(PAGE).conductivity) == 8
    assert round(100 * (1 - 400 / 917)) == 56


def test_thicker_snow_stops_helping_at_seventeen_centimetres():
    assert round(figures(PAGE).holds_cm, 1) == 16.8
    airs = [round(figures(replace(PAGE, wall_cm=d)).air_c, 1) for d in (10.0, 15.0, 20.0, 60.0)]
    assert airs == [-6.1, 4.5, 8.2, 8.2]


def test_a_big_fire_halves_the_wall_within_a_week_and_no_further():
    hot = replace(PAGE, lamp_w=1500.0)
    left = course(hot)
    assert round(figures(hot).holds_cm, 1) == 7.4
    assert round(figures(hot).air_c, 1) == 16.5
    assert round(figures(hot).melt_kg_day, -1) == 210
    assert left[round(2 / e.STEP_DAYS)] < 10
    assert left[round(7 / e.STEP_DAYS)] == pytest.approx(7.4, abs=0.05)
    assert round(left[-1], 1) == 7.4


def test_the_test_houses_lost_a_third_more_than_the_model():
    lost = FLUX_W_M2K * SMALL_WALL_M2
    assert (round(lost), round(figures(SMALL).loss_w_k)) == (30, 23)
    assert lost / figures(SMALL).loss_w_k == pytest.approx(1.33, abs=0.01)
    # The fat the authors reckon for +5 °C at −30, their flux over their wall, W.
    outside, inside = FAT_SETTING
    assert pytest.approx(lost * (inside - outside), rel=0.01) == FAT_KG_DAY * e.FAT_J_KG / e.DAY_S
    # With that much more loss the page's first room stays below freezing.
    start = figures(PAGE)
    assert -7 < PAGE.outside_c + start.heat_w / (start.loss_w_k * lost / figures(SMALL).loss_w_k) < -6
    assert EMPTY_K == 5
    assert [round(100 * share) for share in PEOPLE_SHARE] == [8, 14]


def test_koppes_found_four_occupants_enough_for_fifty_fahrenheit():
    house = replace(PAGE, people=4, floor_m=KOPPES_FLOOR_M, wall_cm=KOPPES_WALL_CM, density=372.0)
    assert figures(house).conductivity == pytest.approx(KOPPES_CONDUCTIVITY, rel=0.02)
    assert round(KOPPES_K) == 28
    assert 100 < figures(house).loss_w_k * KOPPES_K / 4 < 120 < e.PERSON_W


def test_the_measured_houses_are_coldest_at_the_door_and_warmest_on_top():
    assert list(STEFANSSON) == sorted(STEFANSSON)
    assert round(STEFANSSON[-1] - STEFANSSON[1]) == 54
    for row in MATHIASSEN:
        assert list(row) == sorted(row)


def test_what_the_page_tells_beside_the_model():
    assert max(BARE_C) < min(LINED_C)
    # A tennis ball is 6.5 to 6.9 cm across: the test houses' vent was no smaller.
    assert VENT_CM > 6.9
    assert round(e.MELT_J_KG / 1000) == 334
    assert round(100 * (1 - figures(replace(PAGE, density=917.0)).conductivity / 2.2)) == 12


def test_the_sixteen_degrees_by_body_heat_alone_were_reckoned_for_a_mild_day():
    outside, skin = HOLIHAN
    assert (round(outside - 273.15), round(skin - 273.15)) == (-12, 37)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"outside_c": -51.0}, "-50 to -5 °C"),
        ({"people": 6}, "0 to 5 people"),
        ({"lamp_w": float("nan")}, "0 to 1500 W"),
        ({"wall_cm": 4.0}, "5 to 60 cm"),
        ({"density": 918.0}, "200 to 917 kg/m³"),
        ({"floor_m": 2.0}, "2.5 to 5 m"),
    ],
)
def test_what_no_snow_house_is_is_refused(wrong, says):
    with pytest.raises(ValueError, match=says):
        e.Setup(**wrong)


@pytest.mark.parametrize("left", [0.0, -1.0, 15.1, float("nan")])
def test_no_wall_and_more_than_was_built_are_refused(left):
    with pytest.raises(ValueError, match="what is left of the wall"):
        figures(PAGE, left)


def test_the_checks_hold():
    found = {r.key: r for r in results("igloo")}
    assert list(found) == [c.key for c in igloo.CASES] == ["snow", "ice", "resolute", "alone", "most", "holds"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [True, False, True, True, True, True]
    shown = {key: round(r.measured, 2) for key, r in found.items()}
    assert shown == {"snow": 0.25, "ice": 1.93, "resolute": 22.64, "alone": 14.51, "most": 16.47, "holds": 16.84}
    # The steps the page spells out.
    assert round(found["snow"].measured, 4) == 0.2513
    assert round(found["resolute"].expected, 1) == 30.0
    assert (round(2 * e.PERSON_W), round(1500 + 2 * e.PERSON_W)) == (291, 1791)
    assert round(2 * math.pi * 1.5**2, 2) == 14.14
    snow = (1 / 1.5 - 1 / 1.65) / (2 * math.pi * figures(PAGE).conductivity)
    films = (0.13 / (2 * math.pi * 1.5**2), 0.04 / (2 * math.pi * 1.65**2))
    assert [round(1000 * r, 1) for r in (films[0], snow, films[1])] == [9.2, 38.4, 2.3]
    assert round(1000 / figures(PAGE).loss_w_k, 1) == 49.9
    assert round(1000 * 40 / figures(PAGE).heat_w, 1) == 44.9
