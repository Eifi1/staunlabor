"""The engine of the bang that came by seven times against the physics its page states.

Every figure in the page's sentences is asserted here: 104.55 degrees and 11 626 km to London, 132 000 km and 3.3 rounds by
the seventh passage there; the ring's 40 030 km at its longest, 28 000 km after 15 000 against 94 000 on a flat world; one
speed, 313 m/s, for 26 readings within two hours; two speeds within 18, 10 and 48 minutes; the 15.8 and 21.0 hours of 2022. The
ring drawn against the passages, the records against the report's tables, the refusals, and the checks with their sources.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import krakatoa as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import atmospheric_pulse as engine
from staunlabor.domain.experiments import pulse_figures, pulse_fit, pulse_front, pulse_ring_km

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
READ_1883 = ("kew", "toronto", "mauritius", "sydney")
TONGA = engine.Setup("hunga", "hohenpeissenberg")
#: Strachey's origin of the phase read off, and the great explosion, minutes after midnight in Greenwich.
STRACHEY_ORIGIN_MIN, STRACHEY_BANG_MIN = 3 * 60 + 32, 2 * 60 + 56
#: Figures the page only tells. Gabrielson (2010), fig. 1: the wave "was recorded at more than 50 stations around the world".
STATIONS_1883 = 50
#: Strachey: the wave took "nearly two hours" to pass; the rounds are means over "twenty-seven" and "twenty-four stations" (p. 73).
PASSING, ROUND_STATIONS = "fast zwei Stunden", {"round": 27, "back": 24}
#: The German weather service on the second passage of 2022: "nur noch etwa ein Drittel so groß".
SECOND_2022 = "etwa ein Drittel so stark"
ROUND_KM = 2 * math.pi * engine.EARTH_KM


def _at(station: str, **change: float) -> engine.Setup:
    return engine.Setup("krakatau", station, **change)


def _best(setup: engine.Setup) -> engine.Setup:
    """The button's values, rounded as the page rounds them."""
    found = pulse_fit(setup)
    assert found is not None
    return replace(setup, speed_m_s=round(found[0], 1), wind_m_s=round(found[1], 1))


def test_the_page_starts_with_krakatoa_and_london_at_313_metres_a_second():
    assert (PAGE.volcano, PAGE.station, PAGE.speed_m_s, PAGE.wind_m_s) == ("krakatau", "kew", 313.0, 0.0)
    assert round(313 * 3.6, -1) == 1130
    assert engine.END_H == 6 * 24


def test_london_is_104_55_degrees_or_11_626_km_from_krakatoa():
    f = pulse_figures(PAGE)
    assert (f"{f.away_deg:.2f}", f"{f.away_km:.0f}") == ("104.55", "11626")
    assert f.away_km + f.back_km == pytest.approx(ROUND_KM)


def test_the_distances_are_the_report_s_within_five_minutes_of_arc():
    table = {"kew": (104, 32), "toronto": (142, 12), "mauritius": (48, 29), "sydney": (50, 33)}
    for station, (deg, minutes) in table.items():
        assert pulse_figures(_at(station)).away_deg == pytest.approx(deg + minutes / 60, abs=5.1 / 60), station


def test_the_seventh_passage_in_london_comes_after_132_000_km_and_3_3_rounds():
    way = pulse_figures(PAGE).passages_h[6] * 3.6 * 313
    assert round(way, -3) == 132_000 and f"{way / ROUND_KM:.1f}" == "3.3"
    for volcano in engine.VOLCANOES:
        for station in engine.STATIONS:
            f = pulse_figures(engine.Setup(volcano, station))
            assert f.passages_h[6] - f.passages_h[0] == pytest.approx(3 * f.round_out_h)
            assert f.passages_h[6] * 3.6 * 313 > 3 * ROUND_KM


def test_the_ring_is_longest_a_quarter_round_and_gone_at_the_antipode():
    assert f"{pulse_ring_km(ROUND_KM / 4):.0f}" == "40030"
    assert pulse_ring_km(ROUND_KM / 2) == pytest.approx(0, abs=1e-6)
    lengths = [pulse_ring_km(ROUND_KM / 2 * k / 40) for k in range(41)]
    assert max(lengths) == lengths[20]
    assert round(pulse_ring_km(15_000), -3) == 28_000 and round(2 * math.pi * 15_000, -3) == 94_000
    assert round(ROUND_KM / 2, -3) == 20_000


def test_the_ring_s_length_is_that_of_the_drawn_one():
    points = pulse_front(PAGE, 8.0)
    drawn = engine.EARTH_KM * sum(math.dist(a, b) for a, b in zip(points, points[1:] + points[:1], strict=True))
    assert drawn == pytest.approx(pulse_ring_km(8 * 3.6 * 313), rel=1e-3)


def test_one_speed_meets_26_readings_within_two_hours_and_313_is_the_best():
    def miss(speed: int) -> float:
        off = [
            t - seen
            for station in READ_1883
            for t, seen in zip(
                pulse_figures(_at(station, speed_m_s=float(speed))).passages_h,
                engine.records(_at(station)),
                strict=True,
            )
            if seen is not None
        ]
        assert len(off) == 26
        return math.sqrt(sum(x * x for x in off) / len(off))

    assert min(range(290, 341), key=miss) == 313
    assert 1.9 < miss(313) < 2.0
    last = max(t for station in READ_1883 for t in engine.records(_at(station)) if t is not None)
    assert 5 <= last / 24 < 5.2


@pytest.mark.parametrize(
    ("station", "speed", "wind", "minutes"),
    [("kew", 311.9, -7.8, 18), ("mauritius", 315.8, 5.2, 10), ("toronto", 315.6, -12.8, 48)],
)
def test_two_speeds_meet_a_barometer_far_better(station: str, speed: float, wind: float, minutes: int):
    best = _best(_at(station))
    assert (best.speed_m_s, best.wind_m_s) == (speed, wind)
    miss = pulse_figures(best).miss_h
    assert miss is not None and round(miss * 60) == minutes


def test_the_best_speeds_are_a_least_squares_minimum():
    c, w = pulse_fit(PAGE) or (0.0, 0.0)
    least = engine.miss_h(replace(PAGE, speed_m_s=c, wind_m_s=w))
    assert least is not None
    for dc, dw in ((0.2, 0), (-0.2, 0), (0, 0.2), (0, -0.2), (0.2, 0.2), (-0.2, 0.2)):
        near = engine.miss_h(replace(PAGE, speed_m_s=c + dc, wind_m_s=w + dw))
        assert near is not None and near > least


def test_every_button_s_values_lie_on_the_sliders():
    for volcano, stations in engine.RECORDS.items():
        for station in stations:
            _best(engine.Setup(volcano, station))


def test_the_direct_wave_runs_west_to_london_and_mauritius():
    for station in ("kew", "mauritius"):
        _, bearing = engine.away(_at(station))
        assert math.sin(bearing) < 0


def test_the_wind_helps_one_wave_and_slows_the_other():
    calm, windy = pulse_figures(PAGE), pulse_figures(replace(PAGE, wind_m_s=10.0))
    for k, (a, b) in enumerate(zip(calm.passages_h, windy.passages_h, strict=True)):
        assert b < a if k % 2 == 0 else b > a


def test_the_drawn_ring_lies_on_the_barometer_at_every_passage():
    for setup in (PAGE, _at("toronto", wind_m_s=-12.8), engine.Setup("hunga", "zurich", 300.0, 9.0)):
        there = engine.seen_from(setup.volcano, *engine.STATIONS[setup.station])
        for k, at in enumerate(pulse_figures(setup).passages_h):
            # The bearing to the barometer is the first point's, the opposite one that half way round.
            point = pulse_front(setup, at)[0 if k % 2 == 0 else engine.BEARINGS // 2]
            assert math.dist(point, there) < 1e-9


def test_all_passages_fit_into_the_six_days_at_every_setting():
    for volcano in engine.VOLCANOES:
        for station in engine.STATIONS:
            for wind in engine.WIND_M_S:
                assert max(pulse_figures(engine.Setup(volcano, station, 290.0, wind)).passages_h) < engine.END_H


def test_313_metres_a_second_is_sound_at_29_degrees_below_naught():
    assert f"{pulse_figures(PAGE).air_c:.0f}" == "-29"
    assert pulse_figures(replace(PAGE, speed_m_s=331.3)).air_c == pytest.approx(0, abs=1e-9)


def test_the_page_counts_from_the_report_s_origin_36_minutes_after_the_bang():
    assert STRACHEY_ORIGIN_MIN - STRACHEY_BANG_MIN == 36
    kew = engine.records(PAGE)
    assert kew[0] == pytest.approx(10 + 16 / 60) and kew[6] == pytest.approx(120 + 38 / 60)
    assert engine.records(_at("sydney"))[5:] == (None, None)
    assert engine.records(_at("zurich")) == () and pulse_fit(_at("zurich")) is None
    assert pulse_figures(_at("zurich")).miss_h is None


def test_in_2022_the_wave_came_by_after_15_8_and_21_hours():
    first, second = engine.records(TONGA)[:2]
    assert first is not None and second is not None
    assert (f"{first:.1f}", f"{second:.1f}") == ("15.8", "21.0")


def test_the_bangs_were_reported_4800_and_10_000_km_away():
    assert (pulse_figures(PAGE).ear_km, pulse_figures(TONGA).ear_km) == (4800.0, 10_000.0)
    # Rodrigues, 19.7 S 63.4 E, Strachey's "very nearly 3,000 English miles".
    x, y, z = engine.seen_from("krakatau", -19.7, 63.42)
    assert engine.EARTH_KM * math.atan2(math.hypot(x, y), z) == pytest.approx(4800, abs=50)


def test_it_refuses_what_is_not_on_the_page():
    for change, words in (
        ({"volcano": "etna"}, "krakatau or hunga"),
        ({"station": "bern"}, "no barometer"),
        ({"speed_m_s": 341.0}, "290 to 340"),
        ({"wind_m_s": math.nan}, "-15 to 15"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="0 to 144"):
        pulse_front(PAGE, 144.5)
    with pytest.raises(ValueError, match="naught or more"):
        pulse_ring_km(-1)


def test_every_check_holds_and_its_numbers_stand_in_its_source():
    checked = {r.key: r for r in results("krakatoa")}
    assert set(checked) == {"distance", "first", "round", "back", "second_way", "ring"}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [r.key for r in checked.values() if r.derived] == ["ring"]
    assert f"{checked['distance'].expected:.2f}" == "104.53" and f"{checked['first'].expected:.2f}" == "4.70"
    assert f"{checked['ring'].expected:.0f}" == "20015"
    assert (checks._C, checks._W) == (312.6, -7.1)
    assert f"{checks._WAY_KM:.0f}" == "3336" and f"{checks._WAY_KM / 3.6 / 313:.2f}" == "2.96"
    for number, source in (("104 32", checks._TABLE_II), ("10·31", checks._SPEED), ("36 hrs. 24", checks._OUT)):
        assert number in source.quote


def test_the_german_words_carry_these_numbers():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/krakatoa/de-CH.json"
    page = json.loads(root.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]
    words, cases = page["krakatoa"], page["checks"]["cases"]["krakatoa"]
    assert f"mehr als {STATIONS_1883} Wetterstationen" in words["at"]["barometers"]
    assert PASSING in words["model"]["ear"] and SECOND_2022 in words["model"]["tonga"]
    assert f"Bei {ROUND_STATIONS['round']} europäischen Stationen" in cases["round"]["reads"]
    assert f"Bei {ROUND_STATIONS['back']} Stationen" in cases["back"]["reads"]
    # The page's errors are root mean squares, as the engine's are, and it says so.
    assert "quadratische Mittel" in words["model"]["one_speed"] and "quadratisches Mittel" in words["play"]["miss_tile"]
    assert "132 000 km" in words["sweet"]["answer"] and "3.3 Erdumrundungen" in words["sweet"]["answer"]
    assert "28 000 km" in words["sweet"]["ring"] and "94 000 km" in words["sweet"]["ring"]
    assert "104.55°, also 11 626 km" in words["model"]["angle"]
    for number in ("311.9 m/s und 7.8 m/s", "18 Minuten", "315.8 m/s und 5.2 m/s", "10 Minuten", "48 Minuten"):
        assert number in words["model"]["with_wind"]
    assert "313 m/s gehören zu −29 °C" in words["model"]["sound"]
