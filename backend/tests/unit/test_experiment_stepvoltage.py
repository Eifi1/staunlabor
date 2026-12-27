"""The engine of the lightning in the ground against the physics its page states.

Every figure in the page's sentences is asserted here: 716 V between the feet of a stride 20 m from an average stroke in
humus, 119 V with the feet together, 1.79 kV for a cow; four times as much at half the distance; twenty times as much on
rocky ground, and 573 V there still at 100 m; the trick's 32 kV, 35 kV and 5.3 kV; nothing at all along the circle. The
voltage against the field added up along the ground, the current through every half-sphere, the refusals, and the checks
with what their sources say.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import stepvoltage as checks
from staunlabor.domain.experiments import step_voltage as engine
from staunlabor.domain.experiments import step_voltage_figures, step_voltage_potential

pytestmark = pytest.mark.unit

PAGE = engine.Stance()
TOGETHER = replace(PAGE, span_m=engine.TOGETHER_M)
COW = replace(PAGE, span_m=engine.COW_M)


def _volts(stance: engine.Stance) -> float:
    return step_voltage_figures(stance).step_v


def test_the_page_starts_with_a_stride_20_m_from_an_average_stroke_in_humus():
    assert (PAGE.current_ka, PAGE.resistivity_ohm_m, PAGE.distance_m) == (30.0, 100.0, 20.0)
    assert (PAGE.span_m, PAGE.angle_deg) == (0.6, 0.0)
    assert (engine.TOGETHER_M, engine.STRIDE_M, engine.COW_M) == (0.1, 0.6, 1.5)
    # The two feet of the National Weather Service.
    assert round(2 * 0.3048, 2) == 0.61 and round(2 * 0.3048, 1) == engine.STRIDE_M


def test_a_stride_bridges_716_volts_feet_together_119_a_cow_1_79_kilovolts():
    assert f"{_volts(PAGE):.0f}" == "716"
    assert f"{_volts(TOGETHER):.0f}" == "119" == f"{step_voltage_figures(PAGE).together_v:.0f}"
    assert f"{_volts(COW) / 1000:.2f}" == "1.79"
    assert _volts(PAGE) / _volts(TOGETHER) == pytest.approx(6, rel=0.001)
    assert _volts(COW) / _volts(PAGE) == pytest.approx(2.5, rel=0.002)


def test_the_ground_under_the_feet_stands_at_24_kilovolts():
    f = step_voltage_figures(PAGE)
    assert (f.near_m, f.far_m) == pytest.approx((19.7, 20.3))
    assert (f"{f.near_v / 1000:.1f}", f"{f.far_v / 1000:.1f}") == ("24.2", "23.5")
    assert f"{step_voltage_potential(PAGE, 20) / 1000:.1f}" == "23.9"
    assert f.near_v - f.far_v == pytest.approx(f.step_v, abs=1e-6)


def test_half_the_distance_makes_four_times_the_voltage():
    near = _volts(replace(PAGE, distance_m=10.0))
    assert f"{near / 1000:.2f}" == "2.87"
    assert near / _volts(PAGE) == pytest.approx(4, rel=0.002)


def test_rocky_ground_has_twenty_times_the_voltage_and_573_volts_at_100_m():
    rock = replace(PAGE, resistivity_ohm_m=2000.0)
    assert f"{_volts(rock) / 1000:.1f}" == "14.3" and _volts(rock) / _volts(PAGE) == pytest.approx(20)
    assert f"{_volts(replace(rock, distance_m=100.0)):.0f}" == "573"


def test_the_trick_s_person_at_3_m_and_cow_at_4_6_m():
    person = replace(PAGE, distance_m=3.0)
    assert f"{_volts(person) / 1000:.0f}" == "32"
    assert f"{step_voltage_figures(person).together_v / 1000:.1f}" == "5.3"
    cow = _volts(replace(COW, distance_m=4.6))
    assert f"{cow / 1000:.0f}" == "35" and cow > _volts(person)


def test_the_short_formula_is_right_to_one_in_a_thousand_at_20_m_and_low_close_by():
    def short(stance: engine.Stance) -> float:
        slope = stance.resistivity_ohm_m * 1000 * stance.current_ka / (2 * math.pi * stance.distance_m**2)
        return slope * stance.span_m * math.cos(math.radians(stance.angle_deg))

    assert short(PAGE) == pytest.approx(_volts(PAGE), rel=1e-3)
    close = replace(COW, distance_m=3.0)
    # "gut 6 % zu tief": 6.25 % under the exact value.
    assert 0.06 < 1 - short(close) / _volts(close) < 0.065


def test_turning_onto_the_circle_takes_the_voltage_away_step_by_step():
    volts = [_volts(replace(COW, angle_deg=float(a))) for a in range(0, 91, 10)]
    assert volts == sorted(volts, reverse=True)
    assert volts[-1] == pytest.approx(0, abs=1e-6)
    assert f"{_volts(replace(PAGE, angle_deg=45.0)):.0f}" == "506"


def test_the_whole_current_runs_through_every_half_sphere():
    for r in (3.0, 20.0, 90.0):
        h = 1e-4 * r
        field = (step_voltage_potential(PAGE, r - h) - step_voltage_potential(PAGE, r + h)) / (2 * h)
        density = field / PAGE.resistivity_ohm_m
        assert density * 2 * math.pi * r * r == pytest.approx(30_000, rel=1e-6)


def test_the_voltage_is_never_negative_and_grows_with_current_ground_and_stride():
    for change in ({"current_ka": 60.0}, {"resistivity_ohm_m": 200.0}, {"span_m": 1.2}):
        assert _volts(replace(PAGE, **change)) == pytest.approx(2 * _volts(PAGE), rel=2e-3)
    for d in (3.0, 7.0, 100.0):
        for s in (0.1, 1.0, 2.0):
            for a in (0.0, 30.0, 89.0):
                assert _volts(engine.Stance(120.0, 5000.0, d, s, a)) > 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"current_ka": 121.0}, "5 to 120 kA"),
        ({"resistivity_ohm_m": 9.0}, "10 to 5000"),
        ({"distance_m": 2.0}, "3 to 100 m"),
        ({"span_m": 0.0}, "0.1 to 2 m"),
        ({"angle_deg": math.nan}, "0 to 90"),
    ],
)
def test_what_the_page_cannot_ask_is_refused(change: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_potential_at_the_strike_itself_is_refused():
    for r in (0.0, math.inf):
        with pytest.raises(ValueError, match="above naught"):
            step_voltage_potential(PAGE, r)


def test_every_check_holds():
    checked = {r.key: r for r in results("stepvoltage")}
    assert list(checked) == ["potential", "circle", "stride", "cow", "rock", "slant"]
    for r in checked.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in checked.items() if r.derived] == ["stride", "cow", "rock", "slant"]
    assert [f"{checked[k].expected:.0f}" for k in ("potential", "stride", "cow", "rock", "slant")] == [
        "23873",
        "716",
        "1793",
        "573",
        "506",
    ]


#: What the slider's hint tells of positive flashes, verbatim from Wikipedia, "Lightning", https://en.wikipedia.org/wiki/Lightning.
POSITIVE = (
    "The average positive ground flash has roughly double the peak current of a typical negative flash, and can produce peak "
    "currents up to 400 kA"
)


def test_positive_flashes_go_far_beyond_the_slider_s_end():
    assert "roughly double" in POSITIVE and "up to 400 kA" in POSITIVE
    assert engine.CURRENT_KA[1] == 120


def test_the_card_s_700_volts_are_the_page_s_stride():
    assert round(_volts(PAGE), -2) == 700


def test_the_page_s_words_are_the_sources():
    said = " ".join(s.quote for c in checks.CASES for s in c.sources)
    for words in (
        "30,000 amperes",
        "Humus, Lehmsandboden | 20–260 | 100",
        "felsiger Boden | 100–8000 | 2000",
        "im Umkreis von einigen 10 m",
        "bis zu 100 m",
        "(2 feet)",
        "in 1999 which killed 19 cows out of 30",
        "As opposed to the step voltage effect",
    ):
        assert words in said
