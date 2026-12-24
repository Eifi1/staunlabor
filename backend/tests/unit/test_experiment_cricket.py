"""The cricket thermometer's engine against its sources and against every figure its page states.

Asserted here: the snowy tree cricket's 126 chirps a minute at 20 °C and 167 at 25 °C; the recipes and where they
come from (13.2 s and 40.5 °F, 7.3 s and 4.7 °C); what each reads for the right and the wrong cricket; Walker's 35
recordings, of which 32 lie within 1 °C of his line; the doubling from 15 to 25 °C and how far a curve with a fixed
Q10 leaves the line at 10 and 30 °C; the silence below 48 °F; Dolbear's own numbers, and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cricket_figures
from staunlabor.domain.experiments import cricket_thermometer as cricket

pytestmark = pytest.mark.unit


def at(temp_c: float, singer: str = "east", recipe: str = "celsius") -> cricket.CricketFigures:
    return cricket_figures(cricket.Setup(temp_c, singer, recipe))


def test_the_page_opens_at_20_degrees_and_the_count_says_so():
    assert cricket.Setup() == cricket.Setup(20.0, "east", "celsius")
    page = at(20)
    assert f"{page.rate_min:.0f}" == "126"
    assert (page.count, page.reading_c, page.error_c) == (15, 20.0, 0.0)
    assert f"{at(25).rate_min:.0f}" == "167"


def test_the_recipes_are_the_line_read_backwards():
    slope, intercept = cricket.LINES["east"]
    assert f"{60 / slope:.1f}" == "13.2" and f"{-intercept / slope:.1f}" == "40.5"
    # In Celsius a degree is 1.8 °F, so the line is 8.2 chirps a minute steep and starts at 4.7 °C.
    assert f"{slope * 1.8:.1f}" == "8.2"
    assert f"{60 / (slope * 1.8):.1f}" == "7.3" and f"{(-intercept / slope - 32) / 1.8:.1f}" == "4.7"
    assert cricket.RECIPES["walker"] == (13.0, 40.0, "F")
    assert cricket.RECIPES["celsius"] == (7.0, 5.0, "C")
    # The western line is Walker's own recipe for it, read backwards the same way.
    slope, intercept = cricket.LINES["west"]
    assert (60 / slope, -intercept / slope) == pytest.approx((12.5, 38.0), rel=1e-12)
    assert cricket.RECIPES["west"] == (12.5, 38.0, "F")


def test_both_recipes_for_the_eastern_cricket_read_it_to_a_degree_and_a_half():
    for recipe in ("celsius", "walker"):
        for tenth in range(90, 351):
            assert abs(at(tenth / 10, "east", recipe).error_c) < 1.5
    for tenth in range(90, 351):
        assert abs(at(tenth / 10, "west", "west").error_c) < 0.5


def test_the_wrong_recipe_misses_by_degrees():
    riley = at(20, "riley")
    assert (riley.count, riley.reading_c) == (10, 15.0)
    dolbear = at(25, "east", "dolbear")
    assert (dolbear.count, dolbear.reading_f) == (42, pytest.approx(82.0))
    assert f"{dolbear.reading_c:.1f}" == "27.8" and f"{dolbear.error_c:.1f}" == "2.8"
    assert at(20, "west").reading_c == 22.0


def test_dolbear_s_rule_is_15_seconds_and_40_and_gives_his_own_numbers():
    seconds, add, _ = cricket.RECIPES["dolbear"]
    for per_minute, temp_f in ((40, 50), (80, 60), (100, 65), (120, 70)):
        assert cricket.chirps(per_minute, seconds) + add == temp_f == 50 + (per_minute - 40) / 4


def test_one_chirp_more_is_one_degree_of_the_recipe_s_scale():
    assert at(20).worth_c == 1.0
    assert f"{at(20, recipe='walker').worth_c:.2f}" == "0.56"


def test_the_count_is_the_expected_number_rounded():
    for rate in (34.35, 125.55, 273.6):
        gap = 60 / rate
        for seconds in (0.0, 1.0, 7.0, 13.0, 15.0):
            begun = sum(1 for k in range(100) if (k + 0.5) * gap <= seconds)
            assert cricket.chirps(rate, seconds) == begun


def test_walker_s_recordings_lie_about_his_line_by_half_a_degree():
    assert len(cricket.MEASURED) == 35
    slope, intercept = cricket.LINES["east"]
    off = [abs(n - slope * f - intercept) / slope / 1.8 for f, n in cricket.MEASURED]
    assert sum(1 for c in off if c <= 1) == 32
    assert f"{max(off):.1f}" == "1.6"
    assert f"{at(20).spread_c:.1f}" == "0.6"
    assert (min(f for f, _ in cricket.MEASURED), max(f for f, _ in cricket.MEASURED)) == (
        cricket.COOLEST_F,
        cricket.WARMEST_F,
    )
    assert [f"{(f - 32) / 1.8:.0f}" for f in (64.0, 88.0)] == ["18", "31"]


def test_twice_as_fast_from_15_to_25_degrees_and_no_fixed_factor():
    assert f"{at(20).q10:.1f}" == "2.0"
    for temp in (15, 25):
        assert at(temp).steady_min == pytest.approx(at(temp).rate_min, rel=1e-12)
    # Ten degrees on give less the warmer it is: 1.7 times from 20 to 30 °C.
    assert f"{at(30).rate_min / at(20).rate_min:.1f}" == "1.7"
    assert (f"{at(10).rate_min:.0f}", f"{at(10).steady_min:.0f}") == ("43", "60")
    assert (f"{at(30).rate_min:.0f}", f"{at(30).steady_min:.0f}") == ("208", "234")


def test_it_is_silent_below_48_fahrenheit_and_unmeasured_below_64_and_above_88():
    assert f"{cricket.celsius(cricket.COLDEST_F):.1f}" == "8.9"
    assert f"{cricket.celsius(cricket.WARMEST_F):.1f}" == "31.1"
    cold = at(8)
    assert not cold.sings and cold.rate_min == cold.steady_min == cold.pulse_rate_s == cold.count == cold.pulses == 0
    assert cold.reading_c is cold.reading_f is cold.error_c is None
    assert at(9).sings
    assert not at(31).beyond and at(32).beyond
    # Walker's recordings from Ohio begin at 64 °F, 17.8 °C, and say nothing of the other two crickets.
    assert f"{cricket.celsius(cricket.COOLEST_F):.1f}" == "17.8"
    assert at(17.5).below and not at(18).below and not cold.below
    for singer in ("west", "riley"):
        assert not at(12, singer).below and not at(32, singer).beyond


def test_a_chirp_is_eight_pulses_at_52_a_second_and_ends_before_the_next():
    assert (at(25).pulses, at(25, "riley").pulses) == (8, 11)
    # "produced at ca. 52/sec" at 25 °C, Singing Insects of North America.
    assert f"{at(25).pulse_rate_s:.0f}" == "52"
    for singer in cricket.LINES:
        for temp in (9, 15, 25, 35):
            f = at(temp, singer)
            assert f.pulses / f.pulse_rate_s < 0.7 * 60 / f.rate_min


def test_the_western_cricket_chirps_as_fast_as_walker_says():
    assert f"{at(25, 'west').rate_min / 60:.1f}" == "3.1"
    # Fulton's Ohio cricket, 130 a minute at 71 °F, was slower than Walker's line for Ohio.
    assert f"{at(cricket.celsius(71)).rate_min:.0f}" == "139"


def test_the_engine_refuses_what_the_page_cannot_ask():
    for temp in (4.9, 35.1, math.nan):
        with pytest.raises(ValueError, match="5 to 35 degrees"):
            cricket.Setup(temp_c=temp)
    with pytest.raises(ValueError, match="snowy tree cricket or Riley's"):
        cricket.Setup(singer="field")
    with pytest.raises(ValueError, match="one of the page's four"):
        cricket.Setup(recipe="kelvin")


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cricket")}
    assert list(found) == ["dolbear", "second", "nebraska", "oregon", "riley", "doubling"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, False, True]
    said = {"dolbear": "18.3", "second": "2.8", "nebraska": "120.8", "oregon": "155.0", "riley": "90.0"}
    assert {key: f"{r.expected:.1f}" for key, r in found.items() if key in said} == said
    assert f"{found['doubling'].expected:.2f}" == "1.97"
    measured = {"nebraska": "119", "oregon": "158", "riley": "91"}
    assert {key: f"{found[key].measured:.0f}" for key in measured} == measured
    temps = {"dolbear": "16.9", "nebraska": "19.2", "oregon": "21.7", "riley": "21.1"}
    assert {key: f"{found[key].setting['temp_c']:.1f}" for key in temps} == temps
