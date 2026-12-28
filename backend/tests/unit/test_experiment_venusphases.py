"""Venus as a crescent (the page ``venusphases``): the figures its texts state, what no picture of the world changes and what each never shows,
and the brightest day against a search over the round."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import venusphases_moment as moment
from staunlabor.domain.experiments.venus_phases import (
    CENTRE,
    DAY,
    EARTH_GM,
    EARTH_YEAR_D,
    RADIUS_KM,
    RATIO,
    SYNODIC_D,
    VENUS_YEAR_D,
    Setup,
    brightest_day,
    widest_day,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
#: Every tenth of a day of the round.
ROUND = [k / 10 for k in range(-2920, 2921)]


def test_the_round_lasts_584_days():
    assert (VENUS_YEAR_D, EARTH_YEAR_D) == (224.701, 365.256)
    assert round(SYNODIC_D, 1) == 583.9 and round(SYNODIC_D) == 584
    assert round(SYNODIC_D / 2) == DAY[1] == 292


def test_the_disc_grows_a_good_six_times_from_the_farthest_to_the_nearest():
    far, near = moment(Setup(-292)), moment(Setup(0))
    assert round(far.diameter_as, 1) == 9.7
    assert round(near.diameter_as) == 60 and round(near.diameter_as, 1) == 60.3
    assert 6.2 < near.diameter_as / far.diameter_as < 6.3
    assert round(RADIUS_KM) == 6052


@pytest.mark.parametrize("day", [-292, -200, -71, -36, -3, 0, 12, 90, 292])
def test_direction_and_size_are_the_same_in_all_three_pictures(day):
    seen = [moment(Setup(day, world)) for world in CENTRE]
    for one in seen[1:]:
        assert one.from_sun_deg == pytest.approx(seen[0].from_sun_deg, abs=1e-9)
        assert one.diameter_as == pytest.approx(seen[0].diameter_as)


def test_before_the_sun_never_half_beyond_it_always_more_around_it_everything():
    lit = {world: [moment(Setup(day, world)).lit_pct for day in ROUND] for world in CENTRE}
    assert min(lit["around"]) == pytest.approx(0, abs=1e-9) and max(lit["around"]) > 99.99
    assert min(lit["below"]) == pytest.approx(0, abs=1e-9) and round(max(lit["below"])) == 40
    assert round(min(lit["beyond"])) == 80 and max(lit["beyond"]) == pytest.approx(100)


def test_the_old_circles_just_clear_the_sun():
    assert CENTRE == {"around": 1.0, "below": 0.55, "beyond": 4.0}
    assert 0.9 < CENTRE["below"] * (1 + RATIO) < 1 < CENTRE["beyond"] * (1 - RATIO) < 1.15


def test_half_is_lit_on_the_circle_over_the_line_from_the_earth_to_the_sun():
    for world in CENTRE:
        for day in ROUND[::7]:
            now = moment(Setup(day, world))
            inside = math.hypot(now.ahead - 0.5, now.east) - 0.5
            if abs(inside) > 1e-9:
                assert (now.lit_pct < 50) == (inside < 0)


def test_venus_is_half_lit_where_she_stands_farthest_from_the_sun():
    assert round(widest_day()) == 71
    now = moment(Setup(-widest_day()))
    assert now.lit_pct == pytest.approx(50)
    assert max(moment(Setup(day)).from_sun_deg for day in ROUND) == pytest.approx(now.from_sun_deg, abs=1e-4)
    assert round(now.from_sun_deg) == 46


def test_she_is_the_evening_star_before_her_nearest_and_the_morning_star_after():
    assert moment(Setup(-50)).east > 0 > moment(Setup(50)).east
    assert moment(Setup(-50)).lit_pct == pytest.approx(moment(Setup(50)).lit_pct)


def test_the_largest_lit_area_is_36_days_from_her_nearest():
    best = max(ROUND, key=lambda day: moment(Setup(day)).area_as2)
    assert abs(best) == pytest.approx(brightest_day(), abs=0.06)
    assert round(brightest_day(), 1) == 36.2
    now = moment(Setup(-brightest_day()))
    assert round(now.lit_pct) == 27 and round(now.lit_pct, 1) == 26.6
    assert round(now.distance, 2) == 0.43 and round(now.distance * EARTH_GM) == 64
    assert now.area_as2 == pytest.approx(now.lit_pct / 100 * math.pi * (now.diameter_as / 2) ** 2)
    # More than the full disc, far away, has.
    assert now.area_as2 > 4 * moment(Setup(-292)).area_as2


def test_at_the_rounds_ends_she_is_farthest_and_in_line_with_the_sun_in_every_picture():
    for world in CENTRE:
        for end in DAY:
            now = moment(Setup(end, world))
            assert now.from_sun_deg < 0.1
            assert now.distance == pytest.approx(max(moment(Setup(day, world)).distance for day in ROUND), rel=1e-6)
    assert round(moment(Setup(-291)).lit_pct) == 100


def test_the_lit_area_differs_between_the_pictures_on_the_same_day():
    areas = {day: [round(moment(Setup(day, world)).area_as2) for world in CENTRE] for day in (-292, -150, -71, -36)}
    assert areas == {-292: [74, 0, 74], -150: [111, 54, 137], -71: [229, 139, 444], -36: [314, 213, 1089]}


def test_ptolemys_radius_is_todays_ratio_to_half_a_per_cent():
    ptolemy = (43 + 10 / 60) / 60
    assert round(ptolemy, 3) == 0.719 and round(RATIO, 3) == 0.723
    assert abs(ptolemy / RATIO - 1) < 0.006


def test_every_status_line_can_be_reached():
    """The page's shapes by the rounded share: dark 0, crescent to 44, half to 55, more than half to 99, full 100."""
    shown = {day: round(moment(Setup(day)).lit_pct) for day in (0, -36, -71, -200, -292)}
    assert shown == {0: 0, -36: 26, -71: 50, -200: 92, -292: 100}


def test_what_the_page_does_not_offer_is_refused():
    for day in (-292.1, 292.1, math.nan):
        with pytest.raises(ValueError, match="-292 to 292"):
            Setup(day)
    with pytest.raises(ValueError, match="around, below or beyond"):
        Setup(0, "flat")  # type: ignore[arg-type]


def test_the_texts_state_these_figures():
    text = (LOCALES / "exhibits/venusphases/en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    told = json.loads(text)["experiments"]["venusphases"]
    model, computed, sweet = told["model"], told["computed"], told["sweet"]
    assert "584 days" in told["at"]["page"] and "292 days" in told["area"]["far"]
    assert all(figure in model["disc"] for figure in ("9.7″", "60″", "a good 6 times"))
    assert all(figure in computed["synodic"] for figure in ("224.7", "365.3", "583.9"))
    assert all(figure in computed["ours"] for figure in ("0.55", "4 times", "40 %", "80 %", "0.719", "0.723"))
    # NASA's own, for the real orbits: the largest disc, 66.1″, and the tilt, 3.395°.
    assert "66″" in computed["left_out"] and "3.4°" in computed["left_out"]
    assert "36 days" in sweet["bright"] and "27 %" in sweet["bright"]
    assert "0.43" in sweet["best"] and "64 million km" in sweet["best"]
    # Mallama & Hilton 2018: "The visible hemisphere of Venus is only 22% illuminated".
    assert "22 %" in sweet["measured"]


def test_the_check_cases_hold():
    found = results("venusphases")
    assert [r.key for r in found] == ["near", "far", "half", "days", "lit", "old"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["old"]
    old = next(r for r in found if r.key == "old")
    assert round(old.expected, 1) == 30.1 and round(old.measured) == 30
    # The step's own figures: 0.382 from the earth and 0.784 from the sun.
    to_earth = 0.55 * math.sqrt(1 - 0.719444**2)
    to_sun = math.sqrt(1 + to_earth**2 - 2 * to_earth * math.sqrt(1 - 0.719444**2))
    assert (round(to_earth, 3), round(to_sun, 3)) == (0.382, 0.784)
    # The difference to Wikipedia's 28 %.
    assert round(100 * next(r for r in found if r.key == "lit").deviation) == 5
