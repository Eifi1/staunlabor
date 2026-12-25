"""A mirror on the Moon (``lunar_laser_ranging.py``): every figure the page ``moonmirror`` states, the model against
simpler reckonings and against what the station measured, and what it refuses."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.lunar_laser_ranging import (
    LIGHT_M_S,
    PULSES_PER_S,
    Link,
    figures,
    tally,
)

PAGE = Link()
CLEAN = replace(PAGE, prisms="clean")
GROUND = replace(PAGE, target="ground")

#: Photons a pulse that APOLLO counted from Apollo 15's array: sustained (arXiv:0710.0890, §8), the record (arXiv:1309.6294,
#: table 2).
SUSTAINED, RECORD = 0.25, 3.15
#: How much further the Moon is each year, m (arXiv:1309.6294, §3.1).
AWAY_M = 0.038


def test_the_light_is_back_after_two_and_a_half_seconds():
    assert round(figures(PAGE).trip_s, 2) == 2.57
    assert round(figures(replace(PAGE, distance_km=356_500.0)).trip_s, 2) == 2.38
    assert round(figures(replace(PAGE, distance_km=406_700.0)).trip_s, 2) == 2.71


def test_from_telescope_to_mirror_it_is_up_to_8100_km_and_a_twentieth_of_a_second_less():
    # The mean radii of Earth and Moon, km (Wikipedia, "Earth" and "Moon").
    radii = 6371.0 + 1737.4
    assert round(radii, -2) == 8100
    assert round(2000 * radii / LIGHT_M_S, 2) == 0.05


def test_a_centimetre_is_67_picoseconds_there_and_back():
    assert round(2 * 0.01 / LIGHT_M_S * 1e12) == 67


def test_the_moon_goes_away_by_a_quarter_of_a_nanosecond_a_year():
    assert round(2 * AWAY_M / LIGHT_M_S * 1e9, 2) == 0.25


def test_a_metre_of_height_on_the_ground_is_almost_seven_nanoseconds():
    assert round(2 / LIGHT_M_S * 1e9, 1) == 6.7


def test_fifty_one_pulses_are_under_way_at_a_time():
    assert math.floor(figures(PAGE).trip_s * PULSES_PER_S) == 51


def test_of_a_pulse_one_photon_or_so_is_counted():
    f = figures(PAGE)
    assert f"{f.fired:.1e}" == "3.1e+17"
    assert f"{f.hit:.1e}" == "3.8e+10"
    assert round(f.caught) == 242
    assert round(f.counted, 1) == 1.2
    assert f"{f.one_in:.1e}" == "2.5e+17"
    assert round(f.per_second) == 24


def test_the_light_spreads_to_two_kilometres_there_and_fourteen_back():
    f = figures(PAGE)
    assert round(f.beam_km, 1) == 1.9
    assert f.return_km is not None and round(f.return_km) == 14


def test_one_photon_in_eight_million_meets_the_mirrors_and_one_in_sixteen_million_of_those_the_telescope():
    f = figures(CLEAN)
    assert round(f.fired / f.hit / 1e6) == 8
    assert round(f.hit / f.caught / 1e6) == 16
    dusty = figures(PAGE)
    assert round(dusty.hit / dusty.caught / 1e6) == 158


def test_the_count_lies_between_what_the_station_mostly_had_and_its_record():
    assert SUSTAINED < figures(PAGE).counted < RECORD


def test_the_light_falls_with_the_fourth_power_of_the_distance():
    near, far = (figures(replace(PAGE, distance_km=d)).counted for d in (356_500.0, 406_700.0))
    assert near / far == pytest.approx((406_700 / 356_500) ** 4)
    assert round(near / far, 1) == 1.7


def test_a_beam_twice_as_wide_leaves_a_quarter():
    assert figures(replace(PAGE, beam_arcsec=2.0)).counted == pytest.approx(figures(PAGE).counted / 4)


def test_the_bare_ground_sends_back_225_times_less_and_the_beam_does_not_matter():
    ground = figures(GROUND)
    assert round(figures(PAGE).counted / ground.counted) == 225
    assert round(figures(CLEAN).counted / ground.counted, -1) == 2250
    assert round(ground.caught, 1) == 1.1
    assert round(1 / ground.per_second) == 9
    assert figures(replace(GROUND, beam_arcsec=3.0)).counted == ground.counted
    assert (ground.return_km, ground.single_mm, ground.cm_photons, ground.cm_seconds, ground.mm_seconds) == (None,) * 5


def test_one_photon_is_good_to_three_centimetres_and_eleven_to_one():
    f = figures(PAGE)
    assert f.single_mm is not None and round(f.single_mm) == 33
    assert f.cm_photons is not None and math.ceil(f.cm_photons) == 11
    assert f.cm_seconds is not None and round(f.cm_seconds, 2) == 0.45
    assert f.mm_seconds is not None and round(f.mm_seconds) == 45
    assert round(f.single_mm**2) == 1096
    small = figures(replace(PAGE, target="apollo11"))
    assert small.single_mm is not None and round(small.single_mm) == 22
    assert small.mm_seconds is not None and round(small.mm_seconds) == 60


def test_the_two_arrays_errors_are_the_sources_picoseconds():
    # 200 ps RMS, and 265 ps full width at half maximum of a bell curve, one way.
    assert round(200e-12 * LIGHT_M_S / 2 * 1000) == 30
    assert round(265e-12 / (2 * math.sqrt(2 * math.log(2))) * LIGHT_M_S / 2 * 1000) == 17


def test_nothing_is_counted_before_the_first_pulse_is_back():
    f = figures(PAGE)
    assert tally(f, 2.5).pulses == 0
    assert tally(f, f.trip_s).pulses == 1
    # The echo of the third pulse, due just now.
    assert tally(f, f.trip_s + 2 / PULSES_PER_S).pulses == 3


def test_the_error_falls_with_the_root_of_the_photons_and_waits_for_the_first():
    f = figures(PAGE)
    minute = tally(f, 60.0)
    assert minute.photons == pytest.approx(minute.pulses * f.counted)
    assert f.single_mm is not None and minute.error_mm == pytest.approx(f.single_mm / math.sqrt(minute.photons))
    weak = figures(replace(PAGE, beam_arcsec=3.0))
    assert tally(weak, weak.trip_s).error_mm is None
    assert tally(figures(GROUND), 3600.0).error_mm is None


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"target": "apollo14"}, "Apollo 15's array"),
        ({"prisms": "wet"}, "dusty or clean"),
        ({"distance_km": 300_000.0}, "356,500 to 406,700 km"),
        ({"beam_arcsec": 0.4}, "0.5 to 3 arcseconds"),
        ({"telescope_m": math.nan}, "0.5 to 4 m"),
    ],
)
def test_a_link_out_of_its_bounds_is_refused(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("seconds", [-1.0, math.inf, math.nan])
def test_a_time_that_is_none_is_refused(seconds: float):
    with pytest.raises(ValueError, match="naught or more"):
        tally(figures(PAGE), seconds)


def test_every_check_holds():
    checked = {r.key: r for r in results("moonmirror")}
    assert list(checked) == ["trip", "pulse", "there", "back", "ground", "millimetre"]
    for r in checked.values():
        assert r.deviation <= r.tolerance, r.key
