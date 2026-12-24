"""The engine of the sun that laps itself against what its page states.

Every figure in the page's sentences is asserted here: the rounds at the equator, at 30° and at 40°, from the earth and
from the stars; how far the higher spot falls behind in one round, and when it is lapped; the steps on the disc; the
earth's way during one turn; the poles after Snodgrass and Ulrich; Babcock's turns; the refusals; the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sun_rotation as sun
from staunlabor.domain.experiments import sunspots_figures
from staunlabor.domain.experiments.sun_rotation import Watch

pytestmark = pytest.mark.unit


def days(latitude: float, seen_from: str) -> str:
    return f"{sunspots_figures(Watch(latitude, 0.0, seen_from)).spot_days:.1f}"


def test_the_page_begins_after_27_days_with_the_second_spot_at_30_degrees_seen_from_the_earth():
    assert Watch() == Watch(30.0, 27.0, "earth")
    assert (sun.EQUATOR_DEG, sun.SLOWER_DEG) == (14.522, 2.840)


def test_the_equator_needs_24_8_days_against_the_stars_and_the_higher_spots_more():
    assert [days(at, "stars") for at in (0, 30, 40)] == ["24.8", "26.1", "27.0"]


def test_from_the_earth_a_round_takes_26_6_days_at_the_equator_and_28_1_at_30_degrees():
    assert [days(at, "earth") for at in (0, 30, 40)] == ["26.6", "28.1", "29.1"]


def test_during_one_turn_the_earth_goes_on_by_24_degrees_and_the_sun_needs_1_8_days_more():
    turn = sunspots_figures(Watch(0.0, 0.0, "stars")).equator_days
    assert f"{turn * 360 / sun.YEAR_DAYS:.0f}" == "24"
    assert f"{sunspots_figures(Watch(0.0)).equator_days - turn:.1f}" == "1.8"


def test_in_one_round_the_spot_at_30_degrees_falls_19_degrees_behind():
    shown = sunspots_figures(Watch(30.0, 0.0))
    assert f"{sun.gained(30.0):.2f}" == "0.71"
    assert f"{sun.gained(30.0) * shown.equator_days:.0f}" == "19"
    assert f"{sunspots_figures(Watch()).lag_deg:.0f}" == "19"


def test_the_equator_has_lapped_30_degrees_after_507_days_and_40_degrees_after_307():
    assert f"{sunspots_figures(Watch(30.0)).lap_days:.0f}" == "507"
    assert f"{sunspots_figures(Watch(40.0)).lap_days:.0f}" == "307"
    assert sunspots_figures(Watch(0.0)).lap_days is None
    # The check is set to the first full day after it.
    assert [sunspots_figures(Watch(30.0, day)).laps for day in (507.0, 508.0)] == [0, 1]


@pytest.mark.parametrize("seen_from", ["earth", "stars"])
def test_after_the_lap_both_spots_have_turned_a_whole_round_apart(seen_from: str):
    lap = sunspots_figures(Watch(30.0, 0.0, seen_from)).lap_days
    apart = (sun.rate(0.0, seen_from) - sun.rate(30.0, seen_from)) * lap
    assert apart == pytest.approx(360, rel=1e-12)


def test_the_lag_is_told_in_laps_and_the_rest_and_is_the_same_from_anywhere():
    near, far = (sunspots_figures(Watch(40.0, 600.0, s)) for s in ("earth", "stars"))
    assert near.laps == 1 and near.rest_deg == pytest.approx(near.lag_deg - 360)
    assert (near.lag_deg, near.laps) == (far.lag_deg, far.laps)


def test_the_next_round_ends_with_the_equator_s_spot_in_the_middle():
    day = 0.0
    for turn in range(1, 5):
        day = sunspots_figures(Watch(30.0, day)).next_day
        assert day == pytest.approx(turn * 360 / sun.rate(0.0, "earth"))
        x, _, front = sun.place(0.0, sun.rate(0.0, "earth") * day)
        assert abs(x) < 1e-9 and front == pytest.approx(1)
    assert sunspots_figures(Watch(30.0, 600.0)).next_day is None


def test_a_spot_moves_23_percent_of_the_radius_on_the_first_day_and_6_on_the_sixth():
    x = [sun.place(0.0, sun.rate(0.0, "earth") * day)[0] for day in range(7)]
    assert f"{100 * (x[1] - x[0]):.0f}" == "23"
    assert f"{100 * (x[6] - x[5]):.0f}" == "6"
    # Seen for half a round.
    assert f"{180 / sun.rate(0.0, 'earth'):.0f}" == "13"
    assert f"{sun.rate(0.0, 'earth'):.1f}" == "13.5"


def test_a_spot_stays_on_the_ball_and_on_its_height():
    for latitude in (0.0, 17.0, 40.0):
        for turned in (0.0, 80.0, 200.0, 1000.0):
            x, y, z = sun.place(latitude, turned)
            assert x * x + y * y + z * z == pytest.approx(1)
            assert y == pytest.approx(math.sin(math.radians(latitude)))
    assert sun.place(30.0, 180.0)[2] < 0 < sun.place(30.0, 10.0)[2]


def test_the_poles_take_almost_38_days_after_snodgrass_and_ulrich():
    pole = 14.713 - 2.396 - 1.787
    assert f"{360 / sun.seen_rate(pole):.1f}" == "37.7"


def test_babcock_s_three_years_wind_the_line_5_8_times():
    assert f"{sun.gained(55.0) * 3 * sun.YEAR_DAYS / 360:.1f}" == "5.8"


def test_carrington_s_two_and_a_half_days_are_2_7_here():
    at_45 = sunspots_figures(Watch(45.0, 0.0, "stars"))
    assert f"{at_45.spot_days - at_45.equator_days:.1f}" == "2.7"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"latitude_deg": -1.0}, "0 to 60 degrees"),
        ({"latitude_deg": 61.0}, "0 to 60 degrees"),
        ({"latitude_deg": math.nan}, "0 to 60 degrees"),
        ({"day": -0.1}, "0 to 600 days"),
        ({"day": 601.0}, "0 to 600 days"),
        ({"seen_from": "moon"}, "from the earth or from the stars"),
    ],
)
def test_what_the_page_cannot_show_is_refused(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Watch(**change)


def test_the_checks_hold_and_come_out_as_their_words_say():
    found = {r.key: r for r in results("sunspots")}
    assert list(found) == ["equator", "thirty", "carrington", "winding", "lapped", "step"]
    for r in found.values():
        assert abs(r.measured - r.expected) <= r.tolerance * abs(r.expected), r.key
    assert f"{found['thirty'].expected:.2f}" == "13.78" and f"{found['thirty'].measured:.2f}" == "13.81"
    assert f"{found['carrington'].measured:.4f}" == "27.2752"
    assert f"{25.38 * 365.25 / (365.25 - 25.38):.4f}" == "27.2753"
    assert f"{found['lapped'].expected:.0f}" == "507"
    assert f"{found['step'].expected:.3f}" == "0.234"
    # The latitude to which 25.4 days belong on the page's law, for Carrington's setting.
    assert days(20.0, "stars") == "25.4"
    assert days(20.0, "earth") == "27.3"
