"""The planet that turns back (``retrograde_loop``): every figure the page ``retrograde`` states.

Days count from noon of 1 January 2000, as in the engine; :func:`_date` reads them as dates.
"""

from __future__ import annotations

import datetime as dt
import math
from itertools import pairwise

import pytest

from staunlabor.domain.experiments import retrograde_circles, retrograde_loop_for, retrograde_sight
from staunlabor.domain.experiments import retrograde_loop as r

AU_MKM = 149.597870691
#: Light takes this long for one astronomical unit, seconds.
LIGHT_S = 499.0
NEAR_2035 = 13_042.0


def _date(day: float) -> str:
    moment = dt.datetime(2000, 1, 1, 12, tzinfo=dt.UTC) + dt.timedelta(days=day)
    return moment.strftime("%Y-%m-%d")


def _loops(planet: str) -> list[r.Loop]:
    """Every loop whose overtaking lies in the engine's days."""
    step = retrograde_circles(planet).synodic
    loops = [r.loop_near(planet, r.LEAST_DAY + step / 2)]
    while loops[-1].middle + step <= r.MOST_DAY:
        loops.append(r.loop_near(planet, loops[-1].middle + step))
    return loops


def test_mars_turns_back_from_10_january_to_1_april_2027() -> None:
    loop = retrograde_loop_for(r.Look())
    assert [_date(d) for d in (loop.start, loop.middle, loop.end)] == ["2027-01-10", "2027-02-19", "2027-04-01"]
    assert round(loop.end - loop.start) == 81
    assert round(loop.arc, 1) == 19.5
    assert _date(loop.nearest) == "2027-02-20"
    assert 8 < (loop.nearest - loop.middle) * 24 < 9
    assert round(loop.nearest_au, 2) == 0.68
    assert round(loop.nearest_au * AU_MKM) == 101
    assert loop.nearest_au * LIGHT_S / 60 > 5


def test_the_opposition_of_2027_falls_within_an_hour_of_the_almanacs() -> None:
    """J. D. Beish (ALPO): 1545 UT on 19 February 2027. The case allows 71 minutes, what the elements are good for."""
    almanac = dt.datetime(2027, 2, 19, 15, 45, tzinfo=dt.UTC) - dt.datetime(2000, 1, 1, 12, tzinfo=dt.UTC)
    assert abs(retrograde_loop_for(r.Look()).middle - almanac / dt.timedelta(days=1)) < 1 / 24


def test_the_page_opens_90_days_before_the_turn() -> None:
    assert _date(r.EXHIBIT_DAY) == "2026-10-12"
    assert abs(retrograde_loop_for(r.Look()).start - 90 - r.EXHIBIT_DAY) < 0.1


def test_in_2035_mars_is_near_the_sun_and_its_loop_is_short() -> None:
    near = r.loop_near("mars", NEAR_2035)
    assert _date(near.middle)[:7] == "2035-09"
    assert _date(near.nearest)[:7] == "2035-09"
    assert round(near.end - near.start) == 61
    assert round(near.nearest_au, 2) == 0.38
    assert round(near.nearest_au * AU_MKM) == 57
    far = retrograde_loop_for(r.Look())
    # Far from the sun and slow in 2027, near and faster in 2035: against its mean 1.524 au and 0.52° a day.
    from_sun = [math.hypot(*r.place("mars", loop.middle)) for loop in (far, near)]
    assert from_sun[0] > 1.65 and from_sun[1] < 1.40

    def pace(day: float) -> float:
        (x0, y0, _), (x1, y1, _) = r.place("mars", day - 0.5), r.place("mars", day + 0.5)
        return math.degrees(math.atan2(x0 * y1 - x1 * y0, x0 * x1 + y0 * y1))

    assert pace(far.middle) < 0.45 < 0.6 < pace(near.middle)


@pytest.mark.parametrize(
    ("day", "date", "au"),
    [
        # Courtney Seligman's table (cseligman.com/text/planets/marsoppositions.htm).
        (-1700.0, "1995-02-12", 0.67569),
        (1335.0, "2003-08-28", 0.37272),
        (6783.0, "2018-07-27", 0.38496),
        (9911.0, "2027-02-19", 0.67792),
        (NEAR_2035, "2035-09-15", 0.38041),
    ],
)
def test_the_oppositions_fall_on_the_tables_days_at_its_distances(day: float, date: str, au: float) -> None:
    loop = r.loop_near("mars", day)
    assert _date(loop.middle) == date
    assert loop.nearest_au == pytest.approx(au, rel=0.001)


def test_between_1900_and_2046_mars_goes_back_for_60_to_81_days() -> None:
    loops = _loops("mars")
    assert _date(loops[0].middle)[:4] in ("1901", "1900")
    assert _date(loops[-1].middle)[:4] == "2046"
    lasts = [loop.end - loop.start for loop in loops]
    assert (round(min(lasts)), round(max(lasts))) == (60, 81)
    arcs = [loop.arc for loop in loops]
    assert (round(min(arcs)), round(max(arcs), 1)) == (10, 19.5)


def test_on_circles_mars_goes_back_for_ten_weeks_every_780_days() -> None:
    mars = retrograde_circles("mars")
    assert round(mars.synodic) == 780
    assert mars.synodic / 365.25 > 2
    assert round(mars.at_sun, 1) == 16.8
    assert round(mars.lasts) == 73
    assert round(mars.lasts / 7) == 10
    assert round(mars.arc, 1) == 15.9
    assert mars.at_earth == pytest.approx(43.8, abs=0.05)


def test_jupiter_goes_back_for_121_days_and_venus_for_42() -> None:
    jupiter, venus = retrograde_circles("jupiter"), retrograde_circles("venus")
    assert (round(jupiter.synodic), round(jupiter.lasts)) == (399, 121)
    assert (round(venus.synodic), round(venus.lasts)) == (584, 42)


def test_the_periods_and_the_days_way_are_the_pages() -> None:
    assert round(r._a_day("earth"), 2) == 0.99
    assert round(r._a_day("mars"), 2) == 0.52
    assert round(360 / r._a_day("earth"), 3) == 365.256
    assert round(360 / r._a_day("mars"), 2) == 686.98
    assert round(r.ELEMENTS["mars"][0][0], 3) == 1.524
    assert round(r.ELEMENTS["mars"][0][1], 3) == 0.093


@pytest.mark.parametrize("planet", r.PLANETS)
def test_a_real_loop_is_about_the_circles(planet: str) -> None:
    circles = retrograde_circles(planet)
    lasts = [loop.end - loop.start for loop in _loops(planet)]
    assert sum(lasts) / len(lasts) == pytest.approx(circles.lasts, rel=0.05)


@pytest.mark.parametrize("planet", r.PLANETS)
def test_at_the_standstill_the_line_of_sight_moves_parallel_to_itself(planet: str) -> None:
    loop = r.loop_near(planet, r.EXHIBIT_DAY)
    for day in (loop.start, loop.end):
        directions = [retrograde_sight(planet, day + d).lon for d in (-0.5, 0.0, 0.5)]
        assert directions[0] == pytest.approx(directions[1], abs=0.01)
        assert directions[2] == pytest.approx(directions[1], abs=0.01)
        assert r.place("earth", day + 0.5) != r.place("earth", day)
    assert retrograde_sight(planet, loop.start - 5).speed > 0 > retrograde_sight(planet, loop.start + 5).speed
    assert retrograde_sight(planet, loop.end - 5).speed < 0 < retrograde_sight(planet, loop.end + 5).speed


@pytest.mark.parametrize("planet", r.PLANETS)
def test_the_line_swings_back_fastest_about_the_overtaking(planet: str) -> None:
    for loop in _loops(planet)[::9]:
        days = [loop.start + k for k in range(int(loop.end - loop.start))]
        fastest = min(days, key=lambda d: retrograde_sight(planet, d).speed)
        assert abs(fastest - loop.middle) < 0.12 * (loop.end - loop.start)


def test_mars_and_jupiter_stand_opposite_the_sun_and_venus_beside_it() -> None:
    for loop in _loops("mars")[::7]:
        assert retrograde_sight("mars", loop.middle).from_sun > 172
    for loop in _loops("jupiter")[::15]:
        assert retrograde_sight("jupiter", loop.middle).from_sun > 178
    for loop in _loops("venus")[::9]:
        assert retrograde_sight("venus", loop.middle).from_sun < 10


def test_mars_turns_back_in_leo_about_regulus() -> None:
    """Leo's brightest star lies between the two turns of 2027 (that both are in Leo is the almanac's)."""
    loop = retrograde_loop_for(r.Look())
    lon, lat = r.star("regulus")
    assert (round(lon, 1), round(lat, 1)) == (149.8, 0.5)
    assert retrograde_sight("mars", loop.end).lon < lon < retrograde_sight("mars", loop.start).lon


def test_with_the_earth_at_rest_the_two_circles_add_up_to_the_same_line() -> None:
    """The planet's orbit hung with the earth's, reversed, is the difference of the places."""
    for day in (9781.0, 9911.0, 10_100.0):
        planet, earth = r.place("mars", day), r.place("earth", day)
        carried = [p + (-e) for p, e in zip(planet, earth, strict=True)]
        assert carried == list(r._from_earth("mars", day))


def test_neither_planet_ever_goes_back_round_the_sun() -> None:
    for name in r.ELEMENTS:
        turns = [math.atan2(*r.place(name, d)[1::-1]) for d in range(9000, 13_600, 5)]
        steps = [(b - a) % (2 * math.pi) for a, b in pairwise(turns)]
        assert all(0 < s < 0.2 for s in steps)


def test_keplers_equation_is_solved_in_eight_steps() -> None:
    for e in (0.0068, 0.0167, 0.0934):
        for anomaly in (-3.0, -0.5, 0.0, 1.0, 3.1):
            ecc = anomaly + e * math.sin(anomaly)
            for _ in range(r.KEPLER_STEPS):
                ecc += (anomaly - ecc + e * math.sin(ecc)) / (1 - e * math.cos(ecc))
            assert ecc - e * math.sin(ecc) == pytest.approx(anomaly, abs=1e-14)
    assert r.KEPLER_STEPS == 8


@pytest.mark.parametrize(
    "look", [{"planet": "earth"}, {"planet": "pluto"}, {"day": -36_526.0}, {"day": 17_001.0}, {"day": math.nan}]
)
def test_a_look_out_of_bounds_is_refused(look: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match=r"a planet is|a day lies"):
        r.Look(**look)  # type: ignore[arg-type]
