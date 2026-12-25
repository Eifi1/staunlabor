"""The pass's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: what the climb costs and the way down gives back, at
other slopes and speeds; where it goes; the battery that takes no more; a slope too gentle; the stops on the level in
town and on the motorway; the ADAC's three cars; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import recuperation_figures as figures
from staunlabor.domain.experiments import recuperation_stop_share as stop_share
from staunlabor.domain.experiments import regenerative_braking as engine

pytestmark = pytest.mark.unit

PAGE = engine.Pass()
#: The bench's three cars: mass, kg; up and down, kWh/100 km; taken from and put into the battery on the two ways, kWh
#: (the ÖAMTC's table), and the share the ADAC states.
CARS = {
    "Dacia Spring": (1180.0, 26.35, 7.05, 1.53, 0.54, 35),
    "Tesla Model Y": (2186.0, 48.74, 17.6, 2.77, 1.18, 40),
    "BMW i7": (2830.0, 59.34, 26.27, 3.37, 1.77, 50),
}
#: The Kesselberg's height over Kochel am See, m; the bench's way, m.
PASS_M, KOCHEL_M, WAY_M = 858, 605, 5500
#: The mean of 19 cars, per cent (Green NCAP's measurements, the ADAC's evaluation): in town, on the motorway.
CARS_MEASURED, TOWN_PCT, MOTORWAY_PCT = 19, 33, 12


def at(**change: float) -> engine.PassFigures:
    return figures(replace(PAGE, **change))


def pct(share: float) -> str:
    return f"{100 * share:.0f}"


def bench(mass: float) -> engine.PassFigures:
    height = PASS_M - KOCHEL_M
    return at(height_m=height, grade_pct=100 * math.tan(math.asin(height / WAY_M)), mass_kg=mass)


def test_the_page_s_pass_costs_7_0_kwh_and_gives_3_3_back():
    f = figures(PAGE)
    assert (PAGE.height_m, PAGE.grade_pct, PAGE.speed_km_h, PAGE.mass_kg) == (1000, 8, 60, 1800)
    assert f"{f.up_kwh:.1f} {f.down_kwh:.1f} {pct(f.share)}" == "7.0 3.3 47"
    assert f"{1800 * 9.81 * 1000 / 3.6e6:.1f}" == "4.9"
    assert f.again_m == pytest.approx(1000 * f.share)
    assert f.friction_kwh == 0
    assert (engine.PASSAGE, engine.ROLLING, engine.DRAG_M2) == (0.84, 0.01, 0.65)


def test_the_height_leaves_the_share_and_the_slope_and_the_speed_do_not():
    page = figures(PAGE)
    high = at(height_m=2000)
    assert high.share == pytest.approx(page.share, rel=1e-12)
    assert high.up_kwh == pytest.approx(2 * page.up_kwh) and high.down_kwh == pytest.approx(2 * page.down_kwh)
    assert [pct(at(grade_pct=g).share) for g in (4, 12)] == ["30", "54"]
    assert pct(at(speed_km_h=100).share) == "35"


def test_nothing_ever_gives_more_than_71_per_cent_back():
    assert pct(engine.PASSAGE**2) == "71"
    for grade in (2, 8, 15):
        for speed in (20, 60, 100):
            for mass in (1000, 1800, 3500):
                f = at(grade_pct=grade, speed_km_h=speed, mass_kg=mass)
                assert 0 <= f.share < engine.PASSAGE**2
                weight, held = f.slope_n, f.tyres_n + f.air_n
                if weight > held and f.friction_kwh == 0:
                    assert f.share == pytest.approx(0.84**2 * (weight - held) / (weight + held), rel=1e-9)


@pytest.mark.parametrize("change", [{}, {"limit_kw": 0}, {"limit_kw": 15}, {"grade_pct": 2, "speed_km_h": 100}])
def test_all_the_battery_gave_is_accounted_for(change: dict[str, float]):
    f = at(**change)
    gave = f.up_kwh + max(0.0, -f.down_kwh)
    parts = (f.back_kwh, f.tyres_kwh, f.air_kwh, f.drive_kwh, f.friction_kwh)
    assert sum(parts) == pytest.approx(gave, rel=1e-12) and min(parts) >= 0
    assert f.net_kwh == pytest.approx(f.up_kwh - f.down_kwh)


def test_the_drive_stepped_in_half_seconds_ends_with_the_same_charge():
    trip = replace(PAGE, limit_kw=15.0)
    f = figures(trip)
    speed, step = 60 / 3.6, 0.5
    charge, way = 0.0, 0.0
    for rising in (1, -1):
        way = 0.0
        while way < f.way_km * 1000:
            part = min(step * speed, f.way_km * 1000 - way)
            watts = (rising * f.slope_n + f.tyres_n + f.air_n) * speed
            charge -= (watts / 0.84 if watts > 0 else max(watts * 0.84, -15_000)) * part / speed / 3.6e6
            way += part
    assert -charge == pytest.approx(f.net_kwh, rel=1e-9)


def test_a_full_battery_takes_nothing_and_the_brakes_have_it_all():
    f = at(limit_kw=0)
    assert f.down_kwh == f.share == f.again_m == 0
    assert f.friction_kwh == pytest.approx(f.wheels_kw * f.minutes / 60)
    slow = at(limit_kw=15)
    assert f"{slow.down_kwh:.1f} {pct(slow.share)}" == "3.1 45" and slow.battery_kw == 15 and slow.friction_kwh > 0


def test_too_gentle_a_slope_costs_even_downhill():
    f = at(grade_pct=2, speed_km_h=100)
    assert f.down_kwh < 0 and f.wheels_kw < 0 and f.share == f.back_kwh == f.friction_kwh == 0
    assert f.battery_kw == pytest.approx(f.wheels_kw / 0.84)
    assert f"{f.up_kwh:.1f}" == "13.8"


def test_town_gives_back_more_than_the_motorway_only_because_one_stops_more_often():
    assert [pct(stop_share(50, 0.5)), pct(stop_share(120, 20))] == ["41", "5"]
    assert [pct(stop_share(120, 1)), pct(stop_share(50, 1))] == ["44", "29"]
    assert f"{1800 * 1.0 * 120 / 3.6 / 1000:.0f}" == "60"
    # The measured cars: more in town, as here.
    assert CARS_MEASURED == 19 and TOWN_PCT > MOTORWAY_PCT
    assert (TOWN_PCT, MOTORWAY_PCT) == (33, 12)


def test_against_the_adac_s_three_cars():
    assert PASS_M - KOCHEL_M == 253
    measured = [pct(down / up) for _, up, down, *_ in CARS.values()]
    assert measured == ["27", "36", "44"]
    assert [pct(bench(mass).share) for mass, *_ in CARS.values()] == ["29", "36", "38"]
    # What the ADAC states is what flowed in over what was drawn, the draw on the way down not taken off: the Dacia's
    # fits, the others' lie within three points.
    stated = [(100 * into / out, said) for *_, out, into, said in CARS.values()]
    assert [said for _, said in stated] == [35, 40, 50]
    assert all(abs(share - said) < 3 for share, said in stated)
    _, up, down, *_ = CARS["Tesla Model Y"]
    f = bench(2186)
    assert 100 * f.up_kwh / f.way_km < 0.9 * up and 100 * f.down_kwh / f.way_km < 0.9 * down


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"height_m": 99}, "height in metres is 100 to 2000"),
        ({"grade_pct": 1}, "slope in per cent is 2 to 15"),
        ({"speed_km_h": 101}, "speed in km/h is 20 to 100"),
        ({"mass_kg": math.nan}, "mass in kilograms is 1000 to 3500"),
        ({"limit_kw": -1}, "kilowatts is 0 to 150"),
    ],
)
def test_refuses_what_no_slider_sets(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        engine.Pass(**change)


def test_refuses_stops_too_fast_or_too_close():
    with pytest.raises(ValueError, match="between the stops in km/h is 20 to 130"):
        stop_share(131, 1)
    with pytest.raises(ValueError, match=r"between the stops in km is 0\.3 to 30"):
        stop_share(50, 0.2)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("recuperation")}
    assert set(found) == {"spring", "model_y", "i7", "leaf", "limit", "gentle"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    spring, model_y, i7 = found["spring"], found["model_y"], found["i7"]
    assert f"{spring.expected:.1f} {spring.measured:.1f} {100 * spring.deviation:.1f}" == "26.8 28.7 7.4"
    assert f"{model_y.expected:.1f} {model_y.measured:.1f}" == "36.1 35.8"
    assert f"{i7.measured:.1f} {100 * i7.deviation:.1f}" == "55.0 7.3"
    assert f"{found['leaf'].measured:.1f}" == "70.6"
    assert f"{found['limit'].expected:.3f} {at(grade_pct=12).down_kwh:.3f}" == "2.224 3.564"
    steep = at(grade_pct=12)
    assert f"{steep.way_km:.3f} {steep.minutes:.3f}" == "8.393 8.393"
    assert f"{found['gentle'].expected:.3f}" == "-2.074"
    # The step written out, in megajoules.
    flat = at(grade_pct=2, speed_km_h=100)
    height, tyres, air = 17_658 * 1000 / 1e6, 176.58 * 50_000 / 1e6, flat.air_n * flat.way_km / 1000
    assert (
        f"{height:.3f} {tyres:.3f} {air:.3f} {flat.air_n:.2f} {flat.way_km:.2f}" == "17.658 8.829 15.101 301.95 50.01"
    )
    missing = tyres + air - height
    assert f"{missing:.3f} {missing / 3.6:.3f} {missing / 3.6 / 0.84:.3f}" == "6.272 1.742 2.074"
