"""The bicycle's speedometer against the physics its page states.

Every figure of the page's sentences is asserted here: 2.105 m and a click every 0.379 s at 20 km/h; 19.7 km/h and 98.5 km on
28 mm tyres; the two tables; CatEye's 4.0 km/h as a wait of 1.9 s; the 0.66 s in which a standing bicycle's display still says
11.3 km/h; the counting's 15.2 and 22.7 km/h, its finer steps and longer wait at 5 s; the refusals; the checks held to their words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.bikecomputer import CASES
from staunlabor.domain.experiments import bicycle_computer as e
from staunlabor.domain.experiments import bikecomputer_figures

pytestmark = pytest.mark.unit

START = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bikecomputer"


def test_a_25_mm_tyre_clicks_every_0_379_s_at_20_km_h():
    f = bikecomputer_figures(START)
    assert (START.wheel_mm, START.set_mm, START.speed_kmh, START.method) == (2105.0, 2105.0, 20.0, "time")
    assert f"{f.period_s:.3f}" == "0.379"
    assert f.timed_kmh == pytest.approx(20.0, rel=1e-12)
    assert f.error_pct == 0.0 and f.per_100_km == 100.0


def test_on_28_mm_tyres_and_nothing_typed_in_it_shows_19_7_and_counts_98_5_km():
    f = e.figures(e.Setup(wheel_mm=2136.0))
    assert f"{f.timed_kmh:.1f}" == "19.7" and f"{f.per_100_km:.1f}" == "98.5"
    # The same share at every speed.
    for speed in (8.0, 25.0, 40.0):
        other = e.figures(e.Setup(speed_kmh=speed, wheel_mm=2136.0))
        assert other.timed_kmh / speed == pytest.approx(2105 / 2136, rel=1e-12)
    # The two tables' 2105 and 2146 mm are almost 2 % apart.
    assert 1.9 < e.figures(e.Setup(set_mm=2146.0)).error_pct < 2


@pytest.mark.parametrize(
    "s",
    [START, e.Setup(40.0, 1515.0, 2105.0), e.Setup(4.5), e.Setup(33.3, 2200.0, 1400.0), e.Setup(7.0, 2400.0, 2400.0)],
)
def test_the_clicks_are_where_a_wheel_rolled_in_small_steps_passes_the_switch(s: e.Setup):
    """The ride summed in steps of a ten-thousandth of a second, by the middle speed of each."""
    dt, way, next_way = 1e-4, 0.0, 0.5 * s.wheel_mm / 1000
    v = s.speed_kmh / 3.6
    found = []
    for i in range(160_000):
        middle = (i + 0.5) * dt
        way += max(0.0, v if middle <= 4 else v - 2 * (middle - 4)) * dt
        if way >= next_way:
            found.append((i + 1) * dt)
            next_way += s.wheel_mm / 1000
    clicks = e.figures(s).clicks_s
    assert len(clicks) == len(found)
    # Near the standstill the wheel creeps, so a click is found a few steps off.
    assert clicks == pytest.approx(found, abs=5e-3)


def test_the_ride_lasts_16_s_the_bicycle_braked_at_2_after_4():
    assert (e.CRUISE_S, e.BRAKE_MS2, e.END_S) == (4.0, 2.0, 16.0)
    f = e.figures(START)
    assert f.stop_s == pytest.approx(4 + 20 / 3.6 / 2)
    at_end = e.moment(START, 16.0)
    assert at_end.true_kmh == 0 and at_end.shown_kmh == 0
    v = 20 / 3.6
    assert at_end.rolled_m == pytest.approx(4 * v + v * v / 4)


def test_the_bicycle_stands_and_the_display_says_11_3_for_0_66_s_more():
    f = e.figures(START)
    assert e.LOWEST_KMH == 4.0 and f"{f.patience_s:.1f}" == "1.9" and f"{f.patience_s:.2f}" == "1.89"
    assert f"{f.zero_s - f.stop_s:.2f}" == "0.66"
    just_stopped = e.moment(START, f.stop_s + 0.01)
    assert just_stopped.true_kmh == 0 and f"{just_stopped.shown_kmh:.1f}" == "11.3"
    assert e.moment(START, f.zero_s - 0.01).shown_kmh > 11 and e.moment(START, f.zero_s + 0.01).shown_kmh == 0
    # That is the last whole turn's mean speed.
    last, before = f.clicks_s[-1], f.clicks_s[-2]
    assert just_stopped.shown_kmh == pytest.approx(2.105 / (last - before) * 3.6)


def test_below_4_km_h_it_shows_naught_at_4_it_shows_4():
    assert e.figures(e.Setup(speed_kmh=3.9)).timed_kmh == 0
    assert e.figures(e.Setup(speed_kmh=3.9)).steps == [(0.0, 0.0)]
    assert e.moment(e.Setup(speed_kmh=4.0), 2.0).shown_kmh == pytest.approx(4.0)


def test_counting_for_a_second_knows_only_15_2_and_22_7_km_h():
    f = e.figures(e.Setup(method="count"))
    assert (f.fewest, f.most) == (2, 3)
    assert f"{2 * f.step_kmh:.1f}" == "15.2" and f"{3 * f.step_kmh:.1f}" == "22.7"
    # In the even ride the display shows those two and nothing else.
    even = {f"{kmh:.1f}" for at, kmh in f.steps if at <= e.CRUISE_S}
    assert even == {"15.2", "22.7"}


def test_counting_for_5_s_has_steps_of_1_5_km_h_and_takes_8_2_s_to_naught():
    f = e.figures(e.Setup(method="count", gate_s=5))
    assert f"{f.step_kmh:.1f}" == "1.5" and f"{f.zero_s - f.stop_s:.1f}" == "8.2"


def test_a_whole_number_of_turns_in_a_gate_is_always_counted_whole():
    f = e.figures(e.Setup(speed_kmh=2 * 2.105 * 3.6, method="count"))
    assert f.fewest == f.most == 2


def test_the_display_ends_at_naught_whatever_the_sliders_say():
    for speed in (3, 4, 7.5, 20, 40):
        for wheel in (1400, 2105, 2400):
            for entered in (1400, 2105, 2400):
                for method, gate in (("time", 1), ("count", 1), ("count", 2), ("count", 5)):
                    f = e.figures(e.Setup(speed, wheel, entered, method, gate))  # type: ignore[arg-type]
                    assert f.steps[0].at_s == 0 and f.steps[-1].kmh == 0 and f.zero_s <= e.END_S
                    times = [at for at, _ in f.steps]
                    assert times == sorted(set(times))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_kmh": 2.9}, "3 to 40 km/h"),
        ({"speed_kmh": math.nan}, "3 to 40 km/h"),
        ({"wheel_mm": 1300}, "1400 to 2400 mm"),
        ({"set_mm": 2500}, "1400 to 2400 mm"),
        ({"method": "guess"}, "times the clicks or counts"),
        ({"gate_s": 3}, "1, 2 or 5 seconds"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_a_moment_outside_the_ride_is_refused():
    with pytest.raises(ValueError, match="0 to 16 s"):
        e.moment(START, -0.1)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bikecomputer")}
    assert list(found) == ["ticks", "tables", "course", "slowest", "whole", "standstill"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("slowest", "whole", "standstill"))
    said = {
        "ticks": "20.0",
        "tables": "1.95",
        "course": "2136",
        "slowest": "1.94",
        "whole": "7.578",
        "standstill": "0.66",
    }
    for key, words in said.items():
        digits = len(words.partition(".")[2])
        assert f"{found[key].expected:.{digits}f}" == words
    # The standstill's step: 1.23 s from the last click to the stop.
    f = e.figures(START)
    assert f"{f.stop_s - f.clicks_s[-1]:.2f}" == "1.23"
    assert all(case.setting["gate_s"] == 1.0 for case in CASES)


def test_the_german_words_carry_the_engine_s_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    page = words["experiments"]["bikecomputer"]
    f = e.figures(START)
    assert f"noch {f.zero_s - f.stop_s:.2f} s lang 11.3 km/h" in page["model"]["lag"]
    assert f"alle {f.period_s:.3f} s" in page["model"]["example"]
    assert "zwischen 15.2 und 22.7 km/h" in page["sweet"]["trick"]
    assert "Stufen von 1.5 km/h" in page["sweet"]["longer"] and "noch 8.2 s" in page["sweet"]["longer"]
