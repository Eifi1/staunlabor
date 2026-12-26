"""The Sun on the scales, against the fact sheets and the words of the page ``weighsun``.

Every figure in the page's words is asserted here: 330 000 Earths from two laps and two distances alone, 318 from each of Jupiter's
four big moons, 1.99 and 0.91 Suns for Alpha Centauri, 4.26 million for the black hole; what falls 3.0, 1.4 and 356 mm in a second;
Newton's 28 700 Earths as a distance of 66 million km; the 0.3 per cent the Moon's weighing lacks, and that the Sun's pull at the Moon
explains it.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.weighsun import CASES
from staunlabor.domain.experiments import weigh_sun as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/weighsun"


def at(system: str = "sun", near: float = 1.0, long: float = 1.0, trial: float | None = None) -> e.WeighsunFigures:
    its = e.SYSTEMS[system]
    return e.figures(e.Setup(system, its.distance * near, its.lap * long, trial or its.guess))


def words(language: str) -> dict:
    page = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return page["experiments"]["weighsun"]


def test_the_suns_mass_comes_out_of_a_year_and_a_distance():
    assert at().weighed_kg == pytest.approx(1_988_400e24, rel=1e-3)
    assert round(at().weighed_kg / 1e30, 3) == 1.988
    assert at().weighed == pytest.approx(332_900, rel=1e-3)
    text = words("de-CH")["model"]
    assert "149.6 Millionen Kilometern und 365.3 Tagen" in text["mass"]
    assert "332 900" in text["earths"]


def test_how_many_earths_the_sun_weighs_needs_no_constant_of_gravitation():
    sun, moon = e.SYSTEMS["sun"], e.SYSTEMS["earth"]
    farther = sun.distance * sun.distance_km / (moon.distance * moon.distance_km)
    quicker = moon.lap / sun.lap
    assert (round(farther, 1), round(quicker, 4)) == (389.2, 0.0748)
    assert round(farther**3 * quicker**2, -4) == 330_000
    assert "389-mal" in words("de-CH")["model"]["earths"]
    assert "0.0748 Jahre" in words("de-CH")["model"]["earths"]


def test_the_moon_weighs_the_earth_and_itself_three_tenths_of_a_per_cent_too_light():
    lacks = 1 - at("earth").weighed_kg / (5.9724e24 + 0.07346e24)
    assert round(100 * lacks, 1) == 0.3
    # The Sun's pull at the Moon loosens the Earth's by half the square of month over year, on the mean of a lap.
    assert lacks == pytest.approx((e.SYSTEMS["earth"].lap / e.SYSTEMS["sun"].lap) ** 2 / 2, rel=0.03)
    assert e.SYSTEMS["earth"].share == pytest.approx(0.07346 / (5.9724 + 0.07346), abs=1e-4)
    assert "0.3 %" in words("de-CH")["computed"]["left_out"]


def test_every_big_moon_of_jupiter_gives_the_same_weight_and_every_planet_the_suns():
    moons = [e.weighed_kg(km, days) / e.EARTH_KG for km, days in e.SATELLITES["jupiter"]]
    assert [round(earths) for earths in moons] == [318] * 4
    planets = [e.weighed_kg(km, days) / e.SUN_KG for km, days in e.SATELLITES["sun"]]
    assert planets == pytest.approx([1.0] * 8, abs=0.026)
    assert "318 Erden" in words("de-CH")["sweet"]["trick"]


def test_a_double_star_is_weighed_together_and_shared_by_the_common_centre():
    stars = at("double")
    assert (round(stars.weighed, 2), round(stars.lighter, 2)) == (1.99, 0.91)
    assert e.SYSTEMS["double"].share == pytest.approx(0.9092 / (1.0788 + 0.9092), abs=1e-4)
    assert e.SYSTEMS["double"].distance == pytest.approx(17.493 / 0.75081, abs=5e-4)
    assert "1.99 Sonnen, der leichtere Stern davon 0.91" in words("de-CH")["model"]["double"]


def test_the_star_s2_weighs_the_black_hole():
    assert round(at("hole").weighed / 1e6, 2) == 4.26
    # An angle in arcseconds times parsecs is a distance in au.
    assert e.SYSTEMS["hole"].distance == pytest.approx(0.125058 * 8246.7, abs=0.02)
    text = words("de-CH")["model"]["hole"]
    assert "16.0 Jahren" in text
    assert "1031-mal" in text
    assert "4.26 Millionen Sonnen" in text


def test_what_circles_falls_all_the_time():
    fallen = [round(at(name).fall_mm, 1) for name in ("sun", "earth")]
    assert fallen == [3.0, 1.4]
    assert round(at("jupiter").fall_mm) == 356
    # Straight on for a second, and as much nearer again as it takes to be back on the circle.
    way_km, far_km = at().speed_km_s, 149.598e6
    assert at().fall_mm == pytest.approx(1e6 * way_km**2 / (2 * far_km), rel=1e-12)
    for part, key in (("model", "answer"), ("computed", "fall")):
        assert "3.0 mm" in words("de-CH")[part][key]
    assert "1.4 mm" in words("de-CH")["computed"]["fall"]
    assert "356 mm" in words("de-CH")["computed"]["fall"]


def test_the_distance_counts_to_the_third_power_and_the_lap_to_the_second():
    assert at(near=0.5).weighed / at().weighed == pytest.approx(1 / 8, rel=1e-12)
    assert round(100 * (at(near=1.01).weighed / at().weighed - 1)) == 3
    assert round(100 * (at(long=1.01).weighed / at().weighed - 1)) == -2
    assert "drei Prozent" in words("de-CH")["sweet"]["cube"]


def test_newtons_first_sun_would_have_stood_66_million_km_off():
    far = 149.598 * (28_700 / 332_900) ** (1 / 3)
    assert round(far) == 66
    assert round(far, 1) == 66.1
    # The page's button: that distance with the true year, his weight on the other pan, and the beam is level.
    shown = e.figures(e.Setup("sun", 66.1, 365.256, 28_700.0))
    assert float(f"{shown.weighed:.3g}") == 28_700
    assert abs(shown.ratio - 1) < e.EVEN
    assert shown.weighed / at().weighed < 0.1
    text = words("de-CH")["sweet"]["newton"]
    for figure in ("28 700", "66 Millionen", "169 282", "1687"):
        assert figure in text


def test_the_trials_companion_runs_as_the_root_of_the_weight():
    right = at().weighed
    assert at(trial=right).trial_lap == pytest.approx(365.256, rel=1e-12)
    assert at(trial=4 * right).laps == pytest.approx(2, rel=1e-12)
    assert at(trial=right / 2).trial_lap == pytest.approx(365.256 * math.sqrt(2), rel=1e-12)
    # Within half a per cent it counts as level, and slips a four-hundredth of a lap a lap.
    assert at(trial=right * (1 + e.EVEN)).laps - 1 == pytest.approx(1 / 400, rel=0.01)
    assert "ein halbes Prozent" in words("de-CH")["computed"]["trial"]


@pytest.mark.parametrize("system", e.SYSTEMS)
def test_every_setting_can_be_weighed_out(system: str):
    its = e.SYSTEMS[system]
    for near in e.SPAN:
        for long in e.SPAN:
            assert its.least < at(system, near, long).weighed < its.most
    # The first guess is wrong, or there were nothing to do.
    assert abs(at(system).ratio - 1) > 0.4


def test_the_law_holds_for_a_path_stepped_by_the_pull_alone():
    # Velocity Verlet round 1 Sun at 1 au, 20 000 steps a year: back at its start after the lap the law gives.
    pull = e.G * e.SUN_KG
    far = e.AU_KM * 1000
    lap_s = e.lap_of_d(e.AU_KM, e.SUN_KG) * e.DAY_S
    step = lap_s / 20_000
    x, y, vx, vy = far, 0.0, 0.0, math.sqrt(pull / far)
    ax, ay = -pull / far**2, 0.0
    for _ in range(20_000):
        x, y = x + vx * step + ax * step**2 / 2, y + vy * step + ay * step**2 / 2
        r3 = (x * x + y * y) ** 1.5
        bx, by = -pull * x / r3, -pull * y / r3
        vx, vy = vx + (ax + bx) * step / 2, vy + (ay + by) * step / 2
        ax, ay = bx, by
    assert math.hypot(x - far, y) / far < 1e-6


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"system": "moon"}, "no system"),
        ({"distance": 59.0}, "distance is 0.4 to 2"),
        ({"distance": math.nan}, "distance is 0.4 to 2"),
        ({"lap": 731.0}, "lap is 0.4 to 2"),
        ({"trial": 4999.0}, "trial weight is"),
        ({"trial": math.inf}, "trial weight is"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_the_law_refuses_naught():
    with pytest.raises(ValueError, match="more than naught"):
        e.weighed_kg(0.0, 1.0)
    with pytest.raises(ValueError, match="more than naught"):
        e.lap_of_d(1.0, 0.0)


def test_the_checks_hold():
    for result in results("weighsun"):
        assert result.deviation <= result.tolerance, result.key
    for case in CASES:
        setting = e.Setup(**case.setting)
        assert math.isfinite(e.figures(setting).weighed)


def test_every_language_carries_the_same_figures():
    point = {"de-CH": ".", "en": ".", "es": ",", "fr": ",", "it": ",", "hu": ",", "zh": "."}
    for language, mark in point.items():
        page = words(language)
        assert f"0{mark}0748" in page["model"]["earths"], language
        assert f"3{mark}0 mm" in page["model"]["answer"], language
        assert f"16{mark}0" in page["model"]["hole"], language
        assert "318" in page["sweet"]["trick"], language
        assert ("28,700" if language == "en" else "28 700") in page["sweet"]["newton"], language
        assert ("169,282" if language == "en" else "169 282") in page["sweet"]["newton"], language
