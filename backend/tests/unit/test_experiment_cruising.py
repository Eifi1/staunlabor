"""The car on its way against the physics its page states.

Every figure of the page's sentences is asserted here: the tyres' level and the air's square; what
100 km cost at 50, 120 and 130 km/h; the headwind and the wind from behind; the speed at which air and
tyres cost alike and the one with the least electricity; the coasting tests of the EPA's list; what a
heavier and a taller car add; the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cruising_figures
from staunlabor.domain.experiments import driving_energy as drive

pytestmark = pytest.mark.unit

PAGE = drive.Car()
#: The passenger cars ("Vehicle Type" Car) of the EPA's Test Car List of 2025, 563 different settings
#: without the cold tests: the medians of the test's mass in kg, of the drag area their part with the
#: square stands for, in m², and of the whole force at 100 km/h, in N. Worked out from the list.
EPA_MIDDLE = {"mass_kg": 2041.0, "drag_m2": 0.706, "force_n": 560.6}
#: The mean of the 2019 fleet's rolling part: 104.5 N and 0.455 N for each km/h (Moskalik, SAE 2020-01-1064).
FLEET_ROLLING = (104.5, 0.455)


def at(speed: float, **change: float) -> drive.CruisingFigures:
    return cruising_figures(replace(PAGE, speed_km_h=speed, **change))


def test_the_page_starts_at_50_km_h_with_the_tyres_taking_70_per_cent():
    assert (PAGE.speed_km_h, PAGE.wind_km_h, PAGE.drag_m2, PAGE.mass_kg, PAGE.aux_kw) == (50.0, 0.0, 0.65, 1800.0, 0.5)
    f = cruising_figures(PAGE)
    assert f"{100 * f.air_share:.0f}" == "30" and f"{f.total_kwh:.1f}" == "9.5" and f.minutes == 120


def test_at_120_km_h_the_air_takes_71_per_cent_not_all():
    f = at(120)
    assert f"{100 * f.air_share:.0f}" == "71" and f"{f.total_kwh:.1f}" == "21.0" and f.minutes == 50
    assert f"{at(100).total_kwh:.1f}" == "16.6"
    faster = at(130)
    assert f"{faster.total_kwh:.1f}" == "23.5" and f"{faster.minutes:.0f}" == "46"


def test_twice_the_speed_costs_the_air_four_times_the_work_and_eight_times_the_power_the_tyres_nothing_more():
    slow, fast = at(50), at(100)
    assert fast.air_kwh == pytest.approx(4 * slow.air_kwh, rel=1e-14)
    assert fast.air_kw == pytest.approx(8 * slow.air_kw, rel=1e-14)
    assert (f"{slow.air_kwh:.1f}", f"{fast.air_kwh:.1f}") == ("2.1", "8.4")
    assert f"{slow.tyres_kwh:.1f}" == "4.9" and fast.tyres_kwh == slow.tyres_kwh
    assert (f"{slow.air_n:.0f}", f"{fast.air_n:.0f}", f"{slow.tyres_n:.0f}") == ("75", "302", "177")


def test_36_newtons_cost_a_kilowatt_hour_over_100_km_and_the_parts_add_up():
    assert pytest.approx(3.6e6 / 1e5) == drive.N_PER_KWH
    for car in (PAGE, drive.Car(130, 40, 1.1, 2500, 3), drive.Car(10, -30, 0.4, 900, 0)):
        f = cruising_figures(car)
        assert f.tyres_kwh + f.air_kwh + f.drive_kwh + f.aux_kwh == pytest.approx(f.total_kwh, rel=1e-14)
        # Power by time gives the same: the battery's kilowatts for the hours of the way.
        assert (f.wheels_kw / drive.DRIVE + car.aux_kw) * f.minutes / 60 == pytest.approx(f.total_kwh, rel=1e-14)


def test_against_30_km_h_of_wind_100_feels_like_130_and_the_way_back_does_not_make_up_for_it():
    ahead, behind = at(100, wind_km_h=30), at(100, wind_km_h=-30)
    assert ahead.air_n == pytest.approx(at(130).air_n, rel=1e-14)
    assert (f"{ahead.wind_kwh:.1f}", f"{behind.wind_kwh:.1f}") == ("7.0", "-5.2")
    # The least mass, the most area and wind the engine takes: the wind from behind never outdoes the tyres.
    assert cruising_figures(drive.Car(10, -30, 1.5, 500, 0)).wheels_kw > 0


def test_a_wind_as_fast_as_the_car_leaves_only_the_tyres_and_a_faster_one_pushes():
    still, pushed = at(30, wind_km_h=-30), at(20, wind_km_h=-30)
    assert still.air_n == 0 and still.air_share == 0
    assert pushed.air_n < 0 and pushed.air_km_h == -10 and pushed.drive_kwh > 0


def test_air_and_tyres_cost_alike_at_76_km_h_a_heavy_car_later_a_tall_one_earlier():
    equal = cruising_figures(PAGE).equal_km_h
    assert equal is not None and f"{equal:.0f}" == "76"
    assert at(equal).air_share == pytest.approx(0.5, rel=1e-14)
    heavy, tall = at(50, mass_kg=2300).equal_km_h, at(50, drag_m2=1.0).equal_km_h
    assert heavy is not None and tall is not None and tall < equal < heavy
    assert at(50, mass_kg=500, drag_m2=1.5, wind_km_h=60).equal_km_h is None


def test_what_runs_besides_makes_a_thriftiest_speed_29_km_h_or_53_and_without_it_there_is_none():
    best, heated = cruising_figures(PAGE).best_km_h, at(50, aux_kw=3).best_km_h
    assert best is not None and heated is not None
    assert (f"{best:.0f}", f"{heated:.0f}") == ("29", "53")
    assert at(50, aux_kw=0).best_km_h is None
    for wind in (-30.0, 0.0, 45.0):
        car = replace(PAGE, wind_km_h=wind, aux_kw=2.0)
        found = cruising_figures(car).best_km_h
        assert found is not None
        least = drive.total_kwh(replace(car, speed_km_h=found))
        assert all(drive.total_kwh(replace(car, speed_km_h=v / 2)) >= least for v in range(20, 401))
        # The page's formula for it holds there, wind and all.
        speed, against = found / 3.6, (found + wind) / 3.6
        assert drive.AIR_KG_M3 * car.drag_m2 * against * speed**2 == pytest.approx(drive.DRIVE * 2000, rel=1e-9)


def test_a_measured_car_too_draws_least_at_a_middling_speed():
    assert drive.ZOE_ECO == (37.0, 12.2) and drive.ZOE_NORMAL == (50.0, 14.5)


def test_the_two_forces_come_near_the_coasting_tests_but_lack_the_part_that_grows_evenly():
    corolla = {r.key: r for r in results("cruising")}["coasting"]
    assert f"{corolla.expected:.1f}" == "478.5" and f"{corolla.measured:.1f}" == "464.7"
    assert f"{100 * (1 - corolla.measured / corolla.expected):.1f}" == "2.9"
    # The drag area the list's own C stands for, and the test's 3375 pounds.
    assert f"{2 * 0.018321 * 4.4482216 / 0.44704**2 / drive.AIR_KG_M3:.3f}" == "0.677"
    assert f"{3375 * 0.45359237:.0f}" == "1531"
    middle = at(100, mass_kg=EPA_MIDDLE["mass_kg"], drag_m2=EPA_MIDDLE["drag_m2"])
    assert f"{100 * (1 - (middle.tyres_n + middle.air_n) / EPA_MIDDLE['force_n']):.0f}" == "6"
    assert drive.EPA_EQUAL_KM_H == 80.0
    fixed, grows = FLEET_ROLLING
    assert round((fixed + 105 * grows) / (fixed + 24 * grows) - 1, 1) == 0.3


def test_the_drive_s_share_is_the_middle_of_15_to_20_per_cent_lost():
    assert pytest.approx(1 - (0.15 + 0.20) / 2) == drive.DRIVE


def test_500_kg_more_cost_the_same_at_any_speed_a_taller_car_most_when_fast():
    more = [at(v, mass_kg=2300).total_kwh - at(v).total_kwh for v in (50, 120)]
    assert f"{more[0]:.1f}" == "1.7" and more[0] == pytest.approx(more[1], rel=1e-12)
    taller = [at(v, drag_m2=1.0).total_kwh - at(v).total_kwh for v in (50, 120)]
    assert [f"{x:.1f}" for x in taller] == ["1.4", "7.9"]


def test_the_check_cases_hold_and_their_words_have_their_figures():
    checked = {r.key: r for r in results("cruising")}
    assert len(checked) == 6 and all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['headwind'].expected:.3f}" == "14.175"
    assert f"{checked['equal'].expected:.1f}" == "76.5" and f"{checked['equal'].expected / 3.6:.2f}" == "21.24"
    assert f"{checked['thrifty'].expected:.2f}" == "52.84" and f"{cruising_figures(PAGE).tyres_n:.2f}" == "176.58"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"speed_km_h": 9.0}, "the speed in km/h is 10 to 200"),
        ({"wind_km_h": -31.0}, "the wind in km/h is -30 to 60"),
        ({"drag_m2": math.nan}, "the drag area in square metres is 0.3 to 1.5"),
        ({"mass_kg": 4001.0}, "the mass in kilograms is 500 to 4000"),
        ({"aux_kw": -0.1}, "the power besides in kilowatts is 0 to 8"),
    ],
)
def test_refuses_what_is_no_car_on_its_way(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)
