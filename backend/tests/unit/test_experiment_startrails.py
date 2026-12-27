"""Circles round the pole star (``star_trails``): the turning, a star's place, its course over the horizon, the picture,
and every figure the page's prose states."""

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import startrails as checks
from staunlabor.domain.experiments import star_trails as sky
from staunlabor.domain.experiments.star_trails import Watch, direction, figures, picture

NORTH, EAST, SOUTH, WEST = 0.0, 90.0, 180.0, 270.0
#: The drawing's two (``startrails-views.tsx``): the marked star starts a quarter turn before its highest place, and the
#: pole star stood 0.66 degrees from the pole in 2018 (Wikipedia, "Polaris").
START_HOUR_DEG = -90.0
POLARIS_OFF_DEG = 0.66


def _height(latitude: float, declination: float, hour: float) -> float:
    return math.degrees(math.asin(max(-1.0, min(1.0, direction(latitude, declination, hour)[2]))))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_sky_turns_fifteen_degrees_an_hour_and_the_stars_come_four_minutes_earlier_each_day():
    assert figures(Watch(open_h=1)).turned_deg == pytest.approx(15.04, abs=0.005)
    assert figures(Watch(open_h=3)).turned_deg == pytest.approx(45, abs=0.2)
    minutes = sky.SIDEREAL_DAY_H * 60
    assert divmod(round(minutes), 60) == (23, 56)
    assert 24 * 60 - minutes == pytest.approx(3.9, abs=0.05)


def test_a_quarter_of_an_hour_draws_nearly_four_degrees_at_the_celestial_equator():
    assert figures(Watch(open_h=0.25, declination_deg=0)).trail_deg == pytest.approx(3.8, abs=0.05)
    # Next to the pole nearly nothing: half a degree in three hours.
    assert figures(Watch(open_h=3, declination_deg=90 - POLARIS_OFF_DEG)).trail_deg == pytest.approx(0.5, abs=0.05)


def test_the_trail_is_as_long_as_the_way_from_place_to_place():
    for declination in (-60.0, 0.0, 38.78, 80.0):
        turned = figures(Watch(open_h=5, declination_deg=declination)).turned_deg
        places = [direction(47, declination, -90 + turned * k / 4000) for k in range(4001)]
        way = math.degrees(sum(math.dist(a, b) for a, b in pairwise(places)))
        assert way == pytest.approx(figures(Watch(open_h=5, declination_deg=declination)).trail_deg, rel=1e-6)


def test_a_direction_has_length_one_and_keeps_its_distance_from_the_pole():
    for latitude in (-90.0, -34.0, 0.0, 47.0, 90.0):
        pole = direction(latitude, 90, 0)
        for hour in range(-180, 181, 20):
            star = direction(latitude, 38.78, hour)
            assert math.hypot(*star) == pytest.approx(1)
            away = math.degrees(math.acos(sum(a * b for a, b in zip(star, pole, strict=True))))
            assert away == pytest.approx(90 - 38.78)


def test_the_highest_and_the_lowest_place_and_the_hours_up_are_those_of_a_whole_turn():
    steps = 7200
    for latitude in (-80.0, -34.0, 10.0, 47.0, 70.0):
        for declination in (-70.0, -20.0, 0.0, 38.78, 66.0):
            shown = figures(Watch(latitude, 1, declination))
            heights = [_height(latitude, declination, 360 * k / steps) for k in range(steps)]
            assert max(heights) == pytest.approx(shown.highest_deg, abs=1e-6)
            assert min(heights) == pytest.approx(shown.lowest_deg, abs=1e-6)
            up = sum(h > 0 for h in heights) / steps * sky.SIDEREAL_DAY_H
            assert up == pytest.approx(shown.up_h, abs=0.01)


def test_the_angle_at_the_horizon_is_that_of_the_star_crossing_it():
    for latitude in (-60.0, -34.0, 0.0, 20.0, 47.0):
        for declination in (-25.0, 0.0, 25.0):
            shown = figures(Watch(latitude, 1, declination))
            rises = -180 * shown.up_h / sky.SIDEREAL_DAY_H
            before, after = (direction(latitude, declination, rises + d) for d in (-1e-4, 1e-4))
            steep = math.degrees(math.asin((after[2] - before[2]) / math.dist(before, after)))
            assert steep == pytest.approx(shown.steep_deg, abs=1e-4)


def test_the_marked_star_starts_a_quarter_turn_before_its_highest_place_at_some_places_below_the_horizon():
    # 47° north it is up, 34° south, the page's button, it has yet to rise.
    assert direction(47, 38.78, -90)[2] > 0 > direction(-34, 38.78, -90)[2]
    assert round(_height(-34, 38.78, -90), 1) == -20.5


def test_at_the_pole_every_star_keeps_its_height():
    for hour in range(0, 360, 30):
        assert _height(90, 38.78, hour) == pytest.approx(38.78)
    shown = figures(Watch(90))
    assert shown.course == "always" and shown.steep_deg is None
    assert shown.highest_deg == shown.lowest_deg == pytest.approx(38.78)


def test_on_the_equator_every_star_rises_straight_up_and_is_up_for_half_a_turn():
    for declination in (-80.0, -34.0, 0.0, 38.78, 80.0):
        shown = figures(Watch(0, 1, declination))
        assert shown.steep_deg == pytest.approx(90)
        assert shown.up_h == pytest.approx(sky.SIDEREAL_DAY_H / 2)
        # The page starts the marked star right on the horizon there.
        assert _height(0, declination, START_HOUR_DEG) == pytest.approx(0)


def test_over_47_degrees_vega_dips_a_little_below_the_horizon():
    shown = figures(Watch())
    assert shown.highest_deg == pytest.approx(81.8, abs=0.05)
    assert shown.lowest_deg == pytest.approx(-4.2, abs=0.05)
    assert shown.up_h == pytest.approx(19.9, abs=0.05)
    assert shown.never_sets_deg == pytest.approx(51.2, abs=0.05)
    assert figures(Watch(52)).course == "always"
    assert figures(Watch(-52)).course == "never"
    # The celestial equator meets the horizon at 43 degrees there; stars within 47 degrees of the pole never set.
    assert figures(Watch(47, 1, 0)).steep_deg == pytest.approx(43)
    assert figures(Watch(47, 1, 43.01)).course == "always"
    assert figures(Watch(47, 1, 42.99)).course == "crosses"


def test_the_courses_at_the_edges():
    assert figures(Watch(90, 1, 0)).course == "edge"
    assert figures(Watch(0, 1, 90)).course == "edge"
    assert figures(Watch(0, 1, -90)).course == "edge"
    assert figures(Watch(43, 1, 47)).course == "always"
    assert figures(Watch(-43, 1, 47)).course == "never"
    assert figures(Watch(-90, 1, 5)).course == "never"
    assert figures(Watch(0, 1, 0)).course == "crosses"
    assert figures(Watch(-43, 1, 47)).up_h == 0


def test_the_pole_star_tells_the_latitude_to_two_thirds_of_a_degree_some_70_km():
    shown = figures(Watch(47, 1, 90 - POLARIS_OFF_DEG))
    assert shown.highest_deg - 47 == pytest.approx(0.66)
    assert 47 - shown.lowest_deg == pytest.approx(0.66)
    # From the equator to the pole are 10,000 km.
    off_km = POLARIS_OFF_DEG * 10_000 / 90
    assert off_km == pytest.approx(70, abs=5)


def test_the_picture_keeps_circles_round_and_the_horizon_straight():
    for latitude, declination, azimuth in ((47, 70, NORTH), (47, 38.78, NORTH), (0, 30, EAST), (-34, -60, SOUTH)):
        points = [picture(*direction(latitude, declination, h), azimuth) for h in range(0, 360, 10)]
        xy = [p for p in points if p is not None]
        assert len(xy) > 8
        # The circle through three of them goes through all.
        (ax, ay), (bx, by), (cx, cy) = xy[0], xy[3], xy[6]
        d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
        a2, b2, c2 = ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy
        x0 = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d
        y0 = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d
        radius = math.hypot(ax - x0, ay - y0)
        for x, y in xy:
            assert math.hypot(x - x0, y - y0) == pytest.approx(radius)
    for azimuth in range(0, 360, 15):
        place = picture(math.cos(math.radians(azimuth)), math.sin(math.radians(azimuth)), 0, NORTH)
        assert place is None or place[1] == 0


def test_the_picture_has_the_zenith_on_top_east_on_the_right_of_north_and_leaves_out_what_is_behind():
    for azimuth in (NORTH, EAST, SOUTH, WEST):
        assert picture(0, 0, 1, azimuth) == pytest.approx((0, 1))
    assert picture(0, 1, 0, NORTH) == pytest.approx((1, 0))
    assert picture(0, 1, 0, SOUTH) == pytest.approx((-1, 0))
    assert picture(-1, 0, 0, EAST) == pytest.approx((1, 0))
    assert picture(-1, 0, 0, NORTH) is None
    # Over the equator the celestial equator is a straight upright line towards the east.
    for hour in (-90, -60, -30, 0):
        assert picture(*direction(0, 0, hour), EAST)[0] == pytest.approx(0)


def test_the_stars_turn_against_the_clock_in_the_north_and_with_it_in_the_south():
    def turn(latitude: float, pole: float, star: float, azimuth: float) -> float:
        px, py = picture(*direction(latitude, pole, 0), azimuth)
        (ax, ay), (bx, by) = (picture(*direction(latitude, star, h), azimuth) for h in (0, 5))
        return (ax - px) * (by - py) - (ay - py) * (bx - px)

    assert turn(47, 90, 70, NORTH) > 0
    assert turn(-34, -90, -70, SOUTH) < 0


def test_the_start_and_the_places():
    assert Watch() == Watch(latitude_deg=47.0, open_h=3.0, declination_deg=38.78)
    assert sky.PLACES == {"pole": 90.0, "middle": 47.0, "equator": 0.0, "south": -34.0}
    assert figures(Watch(sky.PLACES["south"])).pole_deg == 34


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"latitude_deg": 91}, "latitude is -90 to 90"),
        ({"open_h": -1}, "time is 0 to 23.9345"),
        ({"open_h": 24}, "time is 0 to 23.9345"),
        ({"declination_deg": math.nan}, "declination is -90 to 90"),
    ],
)
def test_what_lies_outside_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        Watch(**change)


def test_the_air_lifts_a_star_at_the_horizon_by_a_good_half_degree():
    # Wikipedia, "Atmospheric refraction": 35.4 arcminutes at the horizon; the model leaves it out and the page says so.
    lifted = 35.4 / 60
    assert 0.5 < lifted < 0.6
