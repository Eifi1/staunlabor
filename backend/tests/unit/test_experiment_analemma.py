"""The engine of the noon sun's figure eight against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the sundial 14.2 minutes behind in mid-February and 16.4
ahead in early November, 3.7 and 6.5 in May and July; the tilt alone with 9.9 minutes and two equal halves, the ellipse
alone with 7.7 and a line; the days up to 29.9 s longer and 21.4 s shorter; the eight 46.9° high and 7.4° wide, crossing
around 12 April and 29 August, and lost at an eccentricity of 0.045; Mars's drop; the formula of two waves within a minute;
the photo's coordinates against a turned sphere; the refusals; the checks held to their words.
"""

from __future__ import annotations

import datetime as dt
import itertools
import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.analemma import CASES
from staunlabor.domain.experiments import sun_analemma as sun

pytestmark = pytest.mark.unit

EARTH = sun.Setup()
TILT_ONLY = sun.Setup(eccentricity=0.0)
ELLIPSE_ONLY = sun.Setup(tilt_deg=0.0)
MARS = sun.Setup(sun.MARS_ECCENTRICITY, sun.MARS_TILT_DEG, sun.MARS_PERIHELION_DEG)
#: From the history the page tells (Wikipedia, "Analemma"): di Cicco's picture of 1978-79, exposures on one frame.
DI_CICCO_EXPOSURES = 44


def on(setup: sun.Setup, day: float) -> sun.Moment:
    return sun.moment(sun.Setup(setup.eccentricity, setup.tilt_deg, setup.perihelion_deg, day))


def date(day: float) -> tuple[int, int]:
    """The day's month and date in the leap year 2000, as the page writes them."""
    at = dt.date(2000, 1, 1) + dt.timedelta(days=int(day))
    return at.month, at.day


def lead(setup: sun.Setup, days: range) -> list[float]:
    return [on(setup, day).ahead_min for day in days]


def test_the_sundial_is_14_2_minutes_behind_in_february_and_16_4_ahead_in_november():
    f = sun.year_figures(EARTH)
    assert f"{f.behind_min:.1f} {f.ahead_min:.1f}" == "-14.2 16.4"
    assert date(f.behind_day) == (2, 11) or date(f.behind_day) == (2, 12)
    assert date(f.ahead_day) in {(11, 2), (11, 3)}
    # The two small turns between, and the marks on the slider of days.
    may, july = lead(EARTH, range(100, 170)), lead(EARTH, range(170, 240))
    assert f"{max(may):.1f} {min(july):.1f}" == "3.7 -6.5"
    turns = (f.behind_day, 100 + may.index(max(may)), 170 + july.index(min(july)), f.ahead_day)
    assert all(abs(turn - mark) <= 1 for turn, mark in zip(turns, (42, 132, 206, 306), strict=True))
    assert DI_CICCO_EXPOSURES <= 366 / 7


def test_the_tilt_alone_makes_an_even_eight_and_two_waves_of_9_9_minutes():
    f = sun.year_figures(TILT_ONLY)
    assert f.shape == "even" and f.crossing_deg == pytest.approx(0, abs=1e-6)
    assert f"{f.ahead_min:.1f} {f.behind_min:.1f}" == "9.9 -9.9"
    signs = [value > 0 for value in lead(TILT_ONLY, range(366))]
    assert sum(a != b for a, b in itertools.pairwise(signs)) == 4
    # A degree on the slanting path is 0.917° on the equator at the equinoxes, 1.090° at the solstices.
    slant = math.cos(math.radians(sun.TILT_DEG))
    assert f"{slant:.3f} {1 / slant:.3f}" == "0.917 1.090"


def test_the_ellipse_alone_makes_a_line_and_one_wave_of_7_7_minutes():
    f = sun.year_figures(ELLIPSE_ONLY)
    assert f.shape == "line" and f.crossing_deg is None
    assert f"{f.ahead_min:.1f} {f.behind_min:.1f}" == "7.7 -7.7"
    assert date(f.behind_day)[0] == 4 and date(f.behind_day)[1] <= 7
    assert date(f.ahead_day)[0] == 10 and date(f.ahead_day)[1] <= 7
    assert all(on(ELLIPSE_ONLY, day).declination_deg == pytest.approx(0, abs=1e-12) for day in range(0, 366, 30))
    # The earth is nearest the sun in early January: 283° for the sun's longitude.
    assert f"{sun.PERIHELION_DEG:.0f}" == "283"
    assert sun.year_figures(sun.Setup(0.0, 0.0)).shape == "point"


def test_the_two_waves_added_miss_the_full_reckoning_by_less_than_a_minute():
    worst = 0.0
    for day in range(366):
        # The mean sun's longitude: 280.46° at the start, 360° in a year.
        mean = math.radians(280.4607 + 0.98564736 * day)
        waves = -7.66 * math.sin(mean - math.radians(282.9381)) + 9.86 * math.sin(2 * mean)
        worst = max(worst, abs(waves - on(EARTH, day).ahead_min))
    assert 0.3 < worst < 1


def test_the_day_is_up_to_29_9_seconds_longer_and_21_4_shorter_than_24_hours():
    longer = [sun.noon_longer_s(sun.Setup(day=float(day))) for day in range(366)]
    assert f"{max(longer):.1f} {min(longer):.1f}" == "29.9 -21.4"
    assert date(longer.index(max(longer))) in {(12, 21), (12, 22), (12, 23)}
    assert date(longer.index(min(longer))) in {(9, 15), (9, 16), (9, 17)}
    # Noon to noon is what the sundial loses by the next day.
    assert longer[100] == pytest.approx(60 * (on(EARTH, 100).ahead_min - on(EARTH, 101).ahead_min), abs=0.05)
    # From early November to mid-February some hundred days, half an hour, 18 s a day.
    f = sun.year_figures(EARTH)
    days, lost = f.behind_day + 365.25 - f.ahead_day, f.ahead_min - f.behind_min
    assert 98 < days < 103 and 30 < lost < 31.5
    assert f"{60 * lost / days:.0f}" == "18"


def test_the_eight_is_46_9_degrees_high_and_7_4_wide_and_crosses_in_april_and_august():
    f = sun.year_figures(EARTH)
    heights = [on(EARTH, day).up_deg for day in range(366)]
    assert f"{max(heights) - min(heights):.1f}" == "46.9" == f"{2 * sun.TILT_DEG:.1f}"
    assert f"{f.width_deg:.1f}" == "7.4"
    assert f.shape == "eight" and f.crossing_deg is not None and f"{f.crossing_deg:.1f}" == "9.0"
    spring, summer = on(EARTH, 102.2), on(EARTH, 241.5)
    assert date(102.2) == (4, 12) and date(241.5) == (8, 29)
    assert spring.right_deg == pytest.approx(summer.right_deg, abs=0.02)
    assert spring.up_deg == pytest.approx(summer.up_deg, abs=0.1)


def test_the_eight_is_lost_at_an_eccentricity_of_0_045():
    assert f"{sun.ECCENTRICITY:.3f}" == "0.017"
    assert sun.year_figures(sun.Setup(eccentricity=0.044)).shape == "eight"
    assert sun.year_figures(sun.Setup(eccentricity=0.045)).shape == "loop"


def test_on_mars_the_figure_is_a_drop_and_the_sundial_51_1_minutes_behind():
    f = sun.year_figures(MARS)
    assert f.shape == "loop" and f"{f.behind_min:.1f} {f.ahead_min:.1f}" == "-51.1 39.9"
    assert 5 < sun.MARS_ECCENTRICITY / sun.ECCENTRICITY < 6
    assert f"{sun.MARS_ECCENTRICITY:.3f} {sun.TILT_DEG:.1f}" == "0.093 23.4"
    assert 1 < sun.MARS_TILT_DEG / sun.TILT_DEG < 1.1


def test_the_photo_is_a_turned_sphere_and_right_of_south_is_a_sundial_ahead():
    rng = random.Random(395)
    for _ in range(200):
        setup = sun.Setup(rng.uniform(0, 0.1), rng.uniform(0, 40), rng.uniform(0, 360), rng.uniform(0, 365))
        at = sun.moment(setup)
        hour, height = math.radians(at.ahead_min / 4), math.radians(at.declination_deg)
        south, west, north = math.cos(height) * math.cos(hour), math.cos(height) * math.sin(hour), math.sin(height)
        assert math.sin(math.radians(at.right_deg)) == pytest.approx(west, abs=1e-12)
        assert math.radians(at.up_deg) == pytest.approx(math.atan2(north, south), abs=1e-12)
        assert at.right_deg * at.ahead_min >= 0


def test_the_figures_hold_the_whole_year_whatever_the_world():
    rng = random.Random(20)
    for _ in range(25):
        setup = sun.Setup(rng.uniform(0, 0.1), rng.uniform(0, 40), rng.uniform(0, 360))
        f = sun.year_figures(setup)
        year = lead(setup, range(0, 366, 5))
        assert f.behind_min - 1e-6 <= min(year) and max(year) <= f.ahead_min + 1e-6
        assert f.shape in {"point", "line", "even", "eight", "loop"}
        assert (f.crossing_deg is None) == (f.shape not in {"even", "eight"})


@pytest.mark.parametrize(
    ("changed", "words"),
    [
        ({"eccentricity": 0.11}, "eccentricity"),
        ({"eccentricity": -0.01}, "eccentricity"),
        ({"tilt_deg": 41.0}, "40 degrees"),
        ({"perihelion_deg": 361.0}, "360 degrees"),
        ({"day": 366.0}, "year"),
        ({"day": float("nan")}, "year"),
    ],
)
def test_what_is_no_world_is_refused(changed: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        sun.Setup(**changed)


def test_the_checks_hold_and_say_what_the_page_says():
    answers = {answer.key: answer for answer in results("analemma")}
    assert all(answer.deviation <= answer.tolerance for answer in answers.values()), answers
    measured = {case.key: case.measured() for case in CASES}
    assert [f"{measured[key]:.{digits}f}" for key, digits in (("tilt", 3), ("ellipse", 3), ("november", 2))] == [
        "9.866",
        "7.659",
        "16.42",
    ]
    assert f"{measured['december']:.1f} {measured['mars']:.1f}" == "29.9 -51.1"
    assert divmod(round(60 * measured["year1246"]), 60) == (15, 39)
    five = next(case for case in CASES if case.key == "november").expected()
    assert f"{five:.2f} {60 * (five - measured['november']):.1f}" == "16.47 2.8"
    # In 1246 the two halves of the year are alike: as far behind in February as ahead in November.
    then = next(case for case in CASES if case.key == "year1246").setting
    f = sun.year_figures(sun.Setup(float(then["eccentricity"]), float(then["tilt_deg"]), 270.0))
    assert f.ahead_min == pytest.approx(-f.behind_min, abs=1e-6)
