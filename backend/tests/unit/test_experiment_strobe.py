"""The stroboscope: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import strobe as s

pytestmark = pytest.mark.unit

EXHIBIT = s.Strobe()
SPOKES = range(1, 13)
SPEEDS_RPM = (0.0, 37.0, 100.0, 120.0, 300.0, 997.0, 3600.0)
FLASHES_HZ = (1.0, 4.5, 7.5, 10.0, 24.0, 29.5, 30.0, 30.5, 59.0, 60.0, 61.0, 99.9)


def _looked(rpm: float, flash_hz: float, spokes: int) -> float | None:
    """The step seen from one flash to the next, degrees, found by looking: the
    wheel's spokes at the second flash, and of them the one nearest where a
    spoke stood at the first. None where two are equally near."""
    turned = 360 * (rpm / 60) / flash_hz
    spacing = 360 / spokes
    candidates = []
    for i in range(spokes):
        d = math.fmod(turned + i * spacing, 360)
        candidates += [d - 360, d, d + 360]
    candidates.sort(key=abs)
    if len(candidates) > 1 and abs(abs(candidates[0]) - abs(candidates[1])) < 1e-6:
        return None
    return candidates[0]


@pytest.mark.parametrize("spokes", SPOKES)
def test_the_step_seen_is_the_one_to_the_nearest_spoke_found_by_looking(spokes: int):
    for rpm, flash in itertools.product(SPEEDS_RPM, FLASHES_HZ):
        shown = s.figures(s.Strobe(rpm=rpm, flash_hz=flash, spokes=spokes))
        looked = _looked(rpm, flash, spokes)
        if looked is None:
            assert shown.motion == "undecided" and shown.seen_rpm is None, (rpm, flash)
            continue
        assert shown.seen_step_deg == pytest.approx(looked, abs=1e-9), (rpm, flash)
        # The turn seen a second is that step at every flash.
        seen_rpm = 60 * looked / 360 * flash
        assert shown.seen_rpm == pytest.approx(seen_rpm, abs=1e-7), (rpm, flash)


@pytest.mark.parametrize("spokes", SPOKES)
def test_the_turn_seen_is_the_picture_s_alias_within_half_the_flash_rate(spokes: int):
    for rpm, flash in itertools.product(SPEEDS_RPM, FLASHES_HZ):
        f = rpm / 60
        seen = s.seen_hz(f, flash, spokes)
        # The picture's frequency k·f, moved by a whole number of flash rates...
        moved = (spokes * f - spokes * seen) / flash
        assert moved == pytest.approx(round(moved), abs=1e-9)
        # ...into (−f_s/2, f_s/2].
        assert -flash / 2 < spokes * seen <= flash / 2 + 1e-9


def test_a_wheel_stands_still_where_its_spokes_pass_a_whole_number_of_times_a_flash():
    for spokes, rpm in itertools.product(SPOKES, (37.0, 120.0, 300.0, 3600.0)):
        rates = s.still_flash_hz(rpm / 60, spokes)
        # Spokes passing slower than the lamp's slowest flash stand at none of its rates.
        assert bool(rates) == (spokes * rpm / 60 >= s.LAMP_LOWEST_HZ), (spokes, rpm)
        for n, rate in enumerate(rates):
            wheel = s.Strobe(rpm=rpm, flash_hz=rate, spokes=spokes)
            assert s.figures(wheel).motion == "still"
            assert s.figures(wheel).seen_rpm == 0.0
            # k·f = n·f_s: a whole number of spokes a flash.
            assert spokes * rpm / 60 / rate == pytest.approx(round(spokes * rpm / 60 / rate))
            assert rate <= s.LAMP_HIGHEST_HZ and rate >= s.LAMP_LOWEST_HZ
            if n:
                assert rate < rates[n - 1]


def test_the_exhibit_creeps_backwards_at_5_turns_a_minute_one_turn_in_12_s():
    shown = s.figures(EXHIBIT)
    assert (EXHIBIT.rpm, EXHIBIT.flash_hz, EXHIBIT.spokes) == (300.0, 30.5, 6)
    assert shown.turn_hz == 5.0
    # 59.0° between two flashes, just short of a spoke's 60°; 30 spokes pass a place a second.
    assert round(shown.step_deg, 2) == 59.02 and round(shown.step_deg, 1) == 59.0
    assert 360 / EXHIBIT.spokes == 60.0 and EXHIBIT.spokes * shown.turn_hz == 30.0
    assert round(shown.seen_step_deg, 2) == -0.98
    assert shown.motion == "backwards"
    assert shown.seen_rpm == pytest.approx(-5.0)
    assert shown.seen_turn_s == pytest.approx(12.0)
    # It stands still at 30, 15, 10 and 7.5 flashes a second.
    assert shown.still_hz == (30.0, 15.0, 10.0, 7.5)


def test_the_marked_spoke_goes_round_at_the_wheel_s_own_300_and_stands_only_at_5_flashes_a_second():
    shown = s.figures(EXHIBIT)
    assert shown.mark_motion == "forwards"
    assert shown.mark_rpm == pytest.approx(300.0)
    assert round(shown.mark_step_deg, 2) == 59.02
    assert shown.mark_still_hz[:2] == (5.0, 2.5)
    assert [round(r, 2) for r in shown.mark_still_hz] == [5.0, 2.5, 1.67, 1.25]
    # At 30 flashes the spokes stand, the mark jumps a spoke, 60°, a flash.
    at_30 = s.figures(s.Strobe(flash_hz=30.0))
    assert at_30.motion == "still" and at_30.seen_rpm == 0.0
    assert at_30.mark_step_deg == 60.0 and at_30.mark_rpm == pytest.approx(300.0)
    # At 5, once a turn, both stand.
    at_5 = s.figures(s.Strobe(flash_hz=5.0))
    assert at_5.motion == at_5.mark_motion == "still"
    # Two spokes a flash at 15, three at 10, four at 7.5.
    for rate, spokes_a_flash in ((15.0, 2), (10.0, 3), (7.5, 4)):
        assert s.figures(s.Strobe(flash_hz=rate)).step_deg == 60.0 * spokes_a_flash


def test_a_little_slower_flashing_turns_it_forwards_and_above_60_flashes_it_is_seen_as_it_is():
    slower = s.figures(s.Strobe(flash_hz=29.5))
    assert slower.motion == "forwards" and slower.seen_rpm == pytest.approx(5.0)
    # At 60, twice the 30 spokes a second, half a spoke a flash: undecided.
    at_60 = s.figures(s.Strobe(flash_hz=60.0))
    assert at_60.motion == "undecided" and at_60.seen_rpm is None and at_60.seen_turn_s is None
    assert at_60.seen_step_deg == 30.0
    # Above it, up to the lamp's 100, the true 300 a minute.
    for tenth in range(601, 1001):
        shown = s.figures(s.Strobe(flash_hz=tenth / 10))
        assert shown.motion == "forwards" and shown.seen_rpm == pytest.approx(300.0), tenth
    # Just below it, backwards and fast.
    assert s.figures(s.Strobe(flash_hz=59.9)).motion == "backwards"


def test_the_literature_s_examples_come_out_as_it_says():
    # 60 turns a second under 60 flashes: stationary; under 61 backwards once
    # a second; under 59 forwards (once a second).
    assert s.seen_hz(60.0, 60.0, 1) == 0.0
    assert s.seen_hz(60.0, 61.0, 1) == -1.0
    assert s.seen_hz(60.0, 59.0, 1) == 1.0
    # Twelve spokes at two turns a second, filmed at 24 frames: stationary;
    # a little slower, backwards.
    assert s.seen_hz(2.0, 24.0, 12) == 0.0
    assert s.seen_hz(1.9, 24.0, 12) < 0
    # The four-spoke wheel: 75° a flash is seen as 15° back, 105° as 15° on, 90° as standing.
    for turned, seen in ((75.0, -15.0), (105.0, 15.0), (90.0, 0.0)):
        assert s.figures(s.Strobe(rpm=turned / 360 * 24 * 60, flash_hz=24.0, spokes=4)).seen_step_deg == pytest.approx(
            seen, abs=1e-12
        )


def test_a_float_a_hair_from_a_whole_or_a_half_spoke_still_counts_as_one():
    # 100 a minute is 1.666… a second: six spokes at ten flashes miss two whole
    # spokes by 2·10⁻¹⁶, at twenty half a spoke by as little.
    assert s.figures(s.Strobe(rpm=100.0, flash_hz=10.0)).motion == "still"
    assert s.figures(s.Strobe(rpm=100.0, flash_hz=20.0)).motion == "undecided"
    assert s.motion(0.5) == s.motion(-0.5) == "undecided"
    assert s.motion(0.0) == "still"
    assert s.motion(0.25) == "forwards" and s.motion(-0.25) == "backwards"
    # A wheel at rest stands at every rate and lists none.
    rest = s.figures(s.Strobe(rpm=0.0))
    assert rest.motion == rest.mark_motion == "still" and rest.still_hz == rest.mark_still_hz == ()


def test_the_nearest_whole_number_takes_a_half_down():
    assert [s.nearest(x) for x in (-1.5, -0.5, 0.0, 0.49, 0.5, 0.51, 1.5, 2.5)] == [-2, -1, 0, 0, 0, 1, 1, 2]
    for x in (-3.7, -0.5, 0.0, 0.5, 0.9, 12.5):
        assert -0.5 < x - s.nearest(x) <= 0.5


def test_the_wheel_stands_at_each_flash_where_its_steady_turn_has_taken_it():
    f, flash = 5.0, 30.5
    angles = [s.angle_deg(f, flash, j) for j in range(40)]
    assert angles[0] == 0.0
    assert all(0 <= a < 360 for a in angles)
    for a, b in itertools.pairwise(angles):
        assert math.fmod(b - a + 720, 360) == pytest.approx(math.fmod(360 * f / flash, 360), abs=1e-9)
    # Late in a visit, an hour of flashes on, still within a turn and on the steady turn.
    late = 30.5 * 3600
    assert s.angle_deg(f, flash, int(late)) == pytest.approx(math.fmod(360 * f * 3600, 360), abs=1e-6)


def test_the_flash_rates_a_fast_wheel_stands_at_are_listed_within_the_lamp_s_dial():
    # Twelve spokes at 3600 a minute pass 720 times a second: on the dial at
    # 720/8 = 90, 80, 72 and 65.45 flashes a second.
    assert [round(r, 2) for r in s.still_flash_hz(60.0, 12)] == [90.0, 80.0, 72.0, 65.45]
    # A slow wheel's single spoke passes under once a second: only that.
    assert s.still_flash_hz(1.0, 1) == (1.0,)
    assert s.still_flash_hz(0.5, 1) == ()


def test_the_engine_refuses_what_no_wheel_or_lamp_is():
    for bad in (
        {"rpm": -1.0},
        {"rpm": 6001.0},
        {"flash_hz": 0.0},
        {"flash_hz": 1001.0},
        {"spokes": 0},
        {"spokes": 25},
        {"spokes": 2.5},
        {"spokes": True},
    ):
        with pytest.raises(ValueError):
            s.Strobe(**bad)  # type: ignore[arg-type]


def test_the_six_check_cases_hold_with_the_numbers_their_words_give():
    found = checks.results("strobe")
    assert [r.key for r in found] == ["still", "backwards", "twelve_spokes", "four_spokes", "marked", "alias"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in found}
    assert by_key["still"].setting == {"rpm": 3600.0, "flash_hz": 60.0, "spokes": 1.0, "mark": "off"}
    assert by_key["backwards"].expected == -1.0
    assert by_key["twelve_spokes"].setting == {"rpm": 120.0, "flash_hz": 24.0, "spokes": 12.0, "mark": "off"}
    # 75° on the dial, 90° between spokes: 15° back.
    assert by_key["four_spokes"].expected == -15.0
    assert s.figures(s.Strobe(rpm=300.0, flash_hz=24.0, spokes=4)).step_deg == 75.0
    assert by_key["marked"].expected == 2.0 and by_key["marked"].setting["mark"] == "on"
    # The page's wheel: 30 + (−1)·30.5 = −0.5, a sixth of it: −0.0833 turns a second, 5 a minute.
    assert round(by_key["alias"].expected, 4) == -0.0833
    assert 60 * by_key["alias"].expected == pytest.approx(-5.0)
