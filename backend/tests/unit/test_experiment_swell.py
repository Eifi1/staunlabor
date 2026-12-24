"""The long waves that come first (``wave_dispersion``, the page ``swell``): the waves on deep water and the set of two,
the arrivals, the way back to the storm with the readings' rounding, and every figure the page's prose states."""

from __future__ import annotations

import math
from typing import Any

import pytest

from staunlabor.domain.checks import swell as checks
from staunlabor.domain.experiments import wave_dispersion as e

PAGE = e.figures(e.Setup())


def _reckoned(**change: Any) -> e.Reckoned:
    found = e.figures(e.Setup(**change)).reckoned
    assert found is not None
    return found


def test_the_two_waves_of_a_set_both_obey_the_deep_seas_law_and_add_up_to_its_product() -> None:
    s = e.Setup()
    omega = 2 * math.pi / s.period_s
    off = omega / (2 * s.set_waves)
    for x in (0.0, 123.0, 1700.0):
        for t in (0.0, 9.0, 400.0):
            both = sum(math.cos(w * w / e.G * x - w * t) for w in (omega - off, omega + off))
            water, outline = e.level(s, x, t)
            assert water == pytest.approx(both / 2, abs=1e-12)
            assert abs(water) <= outline + 1e-12


def test_the_set_runs_at_the_slope_of_the_law_and_a_crest_twice_as_fast() -> None:
    k = 2 * math.pi / e.length_m(14.0)
    slope = (math.sqrt(e.G * k * 1.0001) - math.sqrt(e.G * k * 0.9999)) / (0.0002 * k)
    assert e.group_ms(14.0) == pytest.approx(slope, rel=1e-8)
    assert e.crest_ms(14.0) == pytest.approx(2 * e.group_ms(14.0))
    assert PAGE.set_ms == pytest.approx(e.group_ms(14.0))
    crest, middle = e.marked(e.Setup(), 100.0)
    assert middle == pytest.approx(100 * PAGE.set_ms)
    # The set's two waves run a hair slower than their mean period alone: 1 in 4n².
    assert crest == pytest.approx(100 * PAGE.crest_ms / (1 + 1 / (4 * 12**2)))


def test_a_marked_crest_stays_a_crest_and_the_middle_of_a_set_its_middle() -> None:
    s = e.Setup()
    for seconds in (0.0, 13.0, 80.0):
        crest, middle = e.marked(s, seconds)
        water, outline = e.level(s, crest, seconds)
        assert water == pytest.approx(outline)
        assert e.level(s, middle, seconds)[1] == pytest.approx(1.0)


def test_the_waves_a_minute_rise_on_a_straight_line_from_the_storms_day() -> None:
    for km in (500.0, 5000.0, 15_000.0):
        a_day = 60 / e.period_at(km, 1.0)
        for days in (2.0, 3.5, 7.0):
            assert 60 / e.period_at(km, days) == pytest.approx(days * a_day)
        assert e.period_at(km, e.arrival_d(km, 13.0)) == pytest.approx(13.0)


@pytest.mark.parametrize(("days", "stage"), [(0, "calm"), (3.7, "calm"), (4, "first"), (4.8, "both"), (9.3, "over")])
def test_the_beach_goes_from_calm_over_one_reading_and_two_to_calm(days: float, stage: str) -> None:
    shown = e.figures(e.Setup(days=days))
    assert shown.stage == stage
    assert (shown.now_s is None) == (stage in ("calm", "over")) == (shown.a_minute is None)
    assert (shown.reckoned is None) == (stage != "both")


def test_the_first_swell_shows_on_the_very_day_it_is_due() -> None:
    for km in (500.0, 1350.0, 5000.0, 14_950.0):
        shown = e.figures(e.Setup(distance_km=km, days=PAGE.first_d * km / 5000))
        due = e.figures(e.Setup(distance_km=km, days=shown.first_d))
        assert due.stage == "first"
        assert due.now_s == pytest.approx(20.0)


def test_the_true_distance_always_lies_between_the_bounds() -> None:
    for km in (500.0, 2000.0, 5000.0, 12_000.0, 15_000.0):
        for gap in (6.0, 24.0, 96.0):
            for period in (8.1, 9.7, 12.0, 14.3, 17.0):
                shown = e.figures(e.Setup(distance_km=km, days=e.arrival_d(km, period), gap_h=gap))
                found = shown.reckoned
                if found is None:
                    continue
                assert found.least_km <= km
                assert found.most_km is None or found.most_km >= km
                if found.km is not None:
                    assert found.least_km < found.km


def test_readings_a_tenth_apart_have_no_upper_bound_and_two_alike_give_no_distance() -> None:
    near = e.reckon(12.44, 12.34, 6.0)
    assert (near.early_s, near.late_s) == (12.4, 12.3)
    assert near.km is not None
    assert near.most_km is None
    alike = e.reckon(12.41, 12.38, 6.0)
    assert (alike.km, alike.most_km, alike.days) == (None, None, None)
    assert alike.least_km > 0


def test_how_long_and_how_fast_waves_are() -> None:
    long, short = 20.0, e.SHORTEST_S
    assert (round(e.length_m(long)), round(3.6 * e.crest_ms(long))) == (625, 112)
    assert (round(e.length_m(short)), round(3.6 * e.crest_ms(short))) == (100, 45)
    # Deep means deeper than half a wave's length.
    assert round(e.length_m(long) / 2) == 312


def test_a_set_of_twelve_counted_at_the_beach_shows_six_on_a_photograph() -> None:
    assert (round(3.6 * PAGE.crest_ms), round(3.6 * PAGE.set_ms)) == (79, 39)
    assert round(PAGE.waves_seen, 1) == 6.0
    assert PAGE.set_s == pytest.approx(12 * 14)
    assert PAGE.crest_life_s == pytest.approx(PAGE.set_s, rel=0.004)


def test_over_5000_km_the_long_swell_takes_3_7_days_and_the_short_9_3() -> None:
    assert (round(PAGE.first_d, 1), round(PAGE.last_d, 1)) == (3.7, 9.3)


def test_the_nearer_the_storm_the_faster_the_waves_grow_shorter() -> None:
    a_day = [60 / e.period_at(km, 1.0) for km in (2000.0, 5000.0, 10_000.0)]
    assert [round(v, 2) for v in a_day] == [2.02, 0.81, 0.40]


def test_the_pages_start_finds_its_storm_again_but_for_the_rounding() -> None:
    found = _reckoned()
    assert (found.early_s, found.late_s) == (14.8, 12.4)
    assert found.km is not None
    assert found.days is not None
    assert found.most_km is not None
    assert [round(km, -1) for km in (found.least_km, found.km, found.most_km)] == [4950, 5160, 5390]
    assert round(found.days, 1) == 6.2


def test_munks_swell_off_guadalupe_gives_14_350_km_and_his_13_500_with_six_hours_less() -> None:
    found = _reckoned(distance_km=14_350.0, days=e.arrival_d(14_350.0, 14.0), gap_h=96.0)
    assert (found.early_s, found.late_s) == (19.0, 14.0)
    assert found.km is not None
    assert round(found.km, -1) == 14_350
    assert round(100 * (found.km / 13_500 - 1)) == 6
    shorter = e.reckon(19.0, 14.0, 3 * 24 + 18).km
    assert shorter is not None
    assert round(shorter, -2) == 13_500


def test_the_prose_has_the_sources_numbers() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for said in (
        "1200, 2800, and 6000 miles",
        "13,500 km",
        "8 October 1959",
        "15,100 km",
        "Heard Island",
        "not that big",
    ):
        assert said in quotes


def test_the_checks_hold_as_their_words_say() -> None:
    cases = {case.key: case for case in checks.CASES}
    assert list(cases) == ["tendays", "later", "guadalupe", "half", "waves", "origin"]
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    assert round(cases["tendays"].measured(), 2) == 9.88
    assert round(cases["waves"].measured(), 2) == 5.76
    assert round(100 * (cases["origin"].measured() / 6 - 1), 1) == 2.8
    assert round(14.8 / (14.8 - 12.4), 1) == 6.2


@pytest.mark.parametrize(
    "bad",
    [
        {"distance_km": 499},
        {"distance_km": 15_001},
        {"days": -0.1},
        {"days": 61},
        {"longest_s": 11.9},
        {"longest_s": 22.1},
        {"gap_h": 5},
        {"gap_h": 97},
        {"period_s": 7.9},
        {"period_s": 22.1},
        {"set_waves": 4.9},
        {"set_waves": math.nan},
    ],
)
def test_what_is_no_storm_and_no_set_is_refused(bad: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        e.Setup(**bad)
