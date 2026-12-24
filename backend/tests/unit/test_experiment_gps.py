"""The satellites and the phone's clock (``satellite_position.py``, the page ``gps``): every figure
the page's words state, the rings against distances measured in the drawing, the blur against fixes
reckoned one by one, and what the engine refuses."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import satellite_position as e

START = e.Sky()
C_KM_PER_MS = 299.792458

#: GPS.gov, "Space Segment": "The United States is committed to maintaining the availability of at least 24
#: operational GPS satellites, 95% of the time"; "arranged into six equally-spaced orbital planes"; "Each plane
#: contains four "slots""; "users can view at least four satellites from virtually any point on the planet".
GPS_GOV = {"satellites": 24, "percent_of_the_time": 95, "planes": 6, "slots": 4, "in_view": 4}


def _apart(p, q):
    return math.hypot(p[0] - q[0], p[1] - q[1])


def _skies():
    for left in range(-60, 45, 12):
        for right in range(left + 16, 61, 11):
            for third in {left + 8, (left + right) / 2, right - 8}:
                for fast in (-5.0, 0.0, 5.0):
                    yield e.Sky(left_deg=left, right_deg=right, third_deg=third, fast_ms=fast)


# ── the rings ───────────────────────────────────────────────────────────────


def test_light_makes_300_km_in_a_millisecond_and_300_m_in_a_microsecond():
    assert pytest.approx(300, rel=0.001) == e.KM_PER_MS
    assert e.reading_m(1000) == pytest.approx(300, rel=0.001)
    assert e.reading_m(10) == pytest.approx(3.0, abs=0.01)


def test_the_signal_is_under_way_for_67_to_80_thousandths_of_a_second():
    overhead = e.Sky(left_deg=-60, right_deg=60, third_deg=0, fast_ms=0)
    side, _, above = (r / C_KM_PER_MS for r in e.ranges_km(overhead))
    assert above == pytest.approx(67.35, abs=0.01)
    assert side == pytest.approx(80.1, abs=0.05)


def test_rings_1_and_2_cross_on_both_rings_right_or_wrong():
    for sky in _skies():
        for taken in (-5.0, 0.0, 5.0):
            asked = replace(sky, taken_ms=taken)
            at = e.crossing_km(asked)
            if at is None:
                assert sum(e.rings_km(asked)[:2]) < _apart(*e.places_km(asked)[:2])
                continue
            for place, ring in zip(e.places_km(asked)[:2], e.rings_km(asked)[:2], strict=True):
                assert _apart(at, place) == pytest.approx(ring, rel=1e-9)


def test_all_three_rings_meet_at_the_phone_only_with_the_clock_put_right():
    for sky in _skies():
        right = e.figures(replace(sky, taken_ms=sky.fast_ms))
        assert right.off_km == pytest.approx(0, abs=1e-5)
        assert right.miss_km == pytest.approx(0, abs=1e-5)
        for taken in (-4.0, sky.fast_ms - 0.1, sky.fast_ms + 0.1, 4.0):
            if abs(taken) > e.MOST_CLOCK_MS:
                continue
            wrong = e.figures(replace(sky, taken_ms=taken))
            assert wrong.off_km is None or wrong.off_km > 29
            assert wrong.miss_km is None or abs(wrong.miss_km) > 0.05


def test_the_page_starts_1470_km_off_and_the_third_ring_misses_by_560():
    shown = e.figures(START)
    assert shown.off_km == pytest.approx(1466, abs=1)
    assert shown.miss_km == pytest.approx(564, abs=1)
    # A fast clock makes every ring too long: the crossing lies under the ground.
    assert shown.crossing_km[1] < e.EARTH_KM


def test_the_miss_falls_all_the_way_through_naught_as_the_correction_grows():
    misses = [e.miss_km(replace(START, taken_ms=k / 10)) for k in range(-50, 51)]
    assert all(a > b for a, b in pairwise(misses))
    assert misses[80] == pytest.approx(0, abs=1e-6)
    assert max(misses) == pytest.approx(1329, abs=1)
    assert min(misses) == pytest.approx(-436, abs=1)


def test_too_much_taken_off_and_the_rings_no_longer_touch():
    wide = e.Sky(left_deg=-60, right_deg=60, third_deg=0, fast_ms=0, taken_ms=5)
    assert e.figures(wide).crossing_km is None
    assert e.figures(wide).off_km is None
    assert e.figures(wide).miss_km is None


# ── the reckoning ───────────────────────────────────────────────────────────


def test_the_reckoning_finds_the_phone_and_its_clock_in_every_sky():
    for sky in _skies():
        steps = e.reckon(sky)
        x, y, fast = steps[-1]
        assert _apart((x, y), (0, e.EARTH_KM)) < 1e-5
        assert fast == pytest.approx(sky.fast_ms, abs=1e-6)
        assert len(steps) <= 8


def test_four_steps_from_the_earths_middle_bring_it_to_millimetres():
    off = [_apart(step[:2], (0, e.EARTH_KM)) for step in e.reckon(START)]
    assert off[0] == e.EARTH_KM
    assert off[1] == pytest.approx(1583, abs=1)
    assert off[2] == pytest.approx(86, abs=0.5)
    assert off[3] * 1000 == pytest.approx(261, abs=1)
    assert off[4] * 1e6 == pytest.approx(2.4, abs=0.1)


def test_readings_that_fit_no_place_are_refused():
    with pytest.raises(ValueError, match=r"no place|singular"):
        e.solved(((0.0, 26_562.0), (0.0, 26_562.0), (0.0, 26_562.0)), (2e4, 2e4, 2e4))


# ── the blur ────────────────────────────────────────────────────────────────


def test_the_page_blurs_ten_nanoseconds_to_9_metres_mostly_upwards():
    shown = e.figures(START)
    size = e.reading_m(START.jitter_ns)
    assert shown.across * size == pytest.approx(2.6, abs=0.06)
    assert shown.up * size == pytest.approx(9.1, abs=0.05)
    assert shown.blur_m == pytest.approx(9.5, abs=0.06)
    assert math.hypot(shown.across, shown.up) == pytest.approx(3.2, abs=0.05)


def test_satellites_far_apart_blur_to_6_metres_and_close_together_to_141():
    wide = e.figures(e.Sky(left_deg=-60, right_deg=60, third_deg=0))
    close = e.figures(e.Sky(left_deg=-10, right_deg=10, third_deg=0))
    assert wide.blur_m == pytest.approx(5.6, abs=0.05)
    assert close.blur_m == pytest.approx(141, abs=0.5)
    assert close.blur_m / wide.blur_m == pytest.approx(25, abs=0.2)


def test_upwards_is_worse_than_across_when_the_satellites_stand_on_both_sides():
    for side in range(10, 61, 10):
        shown = e.figures(e.Sky(left_deg=-side, right_deg=side, third_deg=0))
        assert shown.up > 2 * shown.across


def test_the_cloud_is_what_the_whole_reckoning_would_give():
    """The straightened equations against Newton's method on readings with the same errors."""
    places, ranges = e.places_km(START), e.ranges_km(START)
    g = e._undone(START)
    for errors in ((3.0, 0.0, 0.0), (0.0, -7.0, 0.0), (4.0, 2.0, -5.0)):
        x, y, _ = e.solved(places, [r + m / 1000 for r, m in zip(ranges, errors, strict=True)])[-1]
        across, up = (sum(a * m for a, m in zip(row, errors, strict=True)) for row in g[:2])
        assert x * 1000 == pytest.approx(across, abs=0.001)
        assert (y - e.EARTH_KM) * 1000 == pytest.approx(up, abs=0.001)


def test_the_clouds_scatter_is_the_dilution():
    dots = [dot for seed in range(20) for dot in e.fixes_m(START, seed)]
    assert len(dots) == 20 * e.FIXES == 4000
    size = e.reading_m(START.jitter_ns)
    shown = e.figures(START)
    for axis, share in ((0, shown.across), (1, shown.up)):
        spread = math.sqrt(sum(dot[axis] ** 2 for dot in dots) / len(dots))
        assert spread == pytest.approx(share * size, rel=0.05)


def test_four_satellites_in_space_spread_give_2_7_and_huddled_overhead_8_9():
    spread = math.hypot(*e.spread(((90, 0), (30, 0), (30, 120), (30, 240))))
    huddled = math.hypot(*e.spread(((90, 0), (60, 0), (60, 120), (60, 240))))
    assert spread == pytest.approx(2.7, abs=0.05)
    assert huddled == pytest.approx(8.9, abs=0.05)


# ── the orbit and its clocks ────────────────────────────────────────────────


def test_half_a_sidereal_day_puts_the_satellites_20_200_km_high():
    assert e.height_km() == pytest.approx(20_200, abs=15)
    assert e.height_km() + e.EARTH_KM == pytest.approx(e.ORBIT_KM, abs=0.5)
    assert pytest.approx(3.87, abs=0.01) == e.ORBIT_KM_S


def test_the_satellites_clocks_gain_38_6_microseconds_a_day_45_8_less_7_2():
    day_us = 86_400e6
    gain = e.clock_gain() * day_us
    motion = (e.ORBIT_KM_S / (C_KM_PER_MS * 1000)) ** 2 / 2 * day_us
    assert gain == pytest.approx(38.6, abs=0.05)
    assert motion == pytest.approx(7.2, abs=0.05)
    assert gain + motion == pytest.approx(45.8, abs=0.05)
    # Times the speed of light 11.6 km; in that time the satellite flies 15 cm.
    assert gain / 1000 * C_KM_PER_MS == pytest.approx(11.6, abs=0.05)
    assert gain * 1e-6 * e.ORBIT_KM_S * 1e5 == pytest.approx(15, abs=0.1)


def test_an_error_all_satellites_share_moves_the_clock_and_not_the_place():
    day_km = 11.6
    x, y, fast = e.solved(e.places_km(START), [r - day_km for r in e.ranges_km(START)])[-1]
    assert _apart((x, y), (0, e.EARTH_KM)) < 1e-6
    assert fast == pytest.approx(3 - day_km / C_KM_PER_MS, abs=1e-9)


def test_four_satellites_on_each_of_six_planes_are_the_24_the_page_names():
    assert GPS_GOV["planes"] * GPS_GOV["slots"] == GPS_GOV["satellites"] == 24
    assert GPS_GOV["percent_of_the_time"] == 95
    # In space the unknowns are three of the place and the clock's: as many as are in view.
    assert GPS_GOV["in_view"] == 3 + 1


def test_a_phone_is_typically_within_4_9_metres():
    # GPS.gov, "GPS Accuracy": "GPS-enabled smartphones are typically accurate to within a 4.9 m (16 ft.) radius
    # under open sky".
    assert pytest.approx(16 * 0.3048, abs=0.05) == e.PHONE_M


# ── bounds and checks ───────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"left_deg": -61}, "60 degrees to the side"),
        ({"right_deg": 61}, "60 degrees to the side"),
        ({"left_deg": math.nan}, "to the side"),
        ({"third_deg": 42}, "between the others"),
        ({"third_deg": -50}, "between the others"),
        ({"fast_ms": 5.1}, "at most 5 ms"),
        ({"taken_ms": math.nan}, "at most 5 ms"),
        ({"jitter_ns": 0.5}, "1 to 30 ns"),
        ({"jitter_ns": 31}, "1 to 30 ns"),
    ],
)
def test_a_sky_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(START, **change)


def test_a_wrong_height_or_seed_is_refused():
    with pytest.raises(ValueError, match="0 to 90 degrees"):
        e.side_deg(91)
    with pytest.raises(ValueError, match="32 bits"):
        e.fixes_m(START, -1)


def test_a_satellite_60_degrees_to_the_side_stands_17_above_the_horizon():
    assert e.side_deg(16.72) == pytest.approx(60, abs=0.01)
    assert e.side_deg(30) == pytest.approx(48.01, abs=0.01)
    assert e.side_deg(90) == pytest.approx(0, abs=1e-9)


def test_every_check_holds_and_its_setting_is_a_sky():
    results = {r.key: r for r in checks.results("gps")}
    assert list(results) == ["nanosecond", "orbit", "rate", "clock", "plane", "space"]
    for key, result in results.items():
        assert result.deviation <= result.tolerance, key
        e.Sky(**{name: float(value) for name, value in result.setting.items()})
    assert results["clock"].expected == pytest.approx(3.0, abs=0.0001)
    assert results["plane"].expected == pytest.approx(2.582, abs=0.001)
    assert results["space"].expected == pytest.approx(2.667, abs=0.001)
