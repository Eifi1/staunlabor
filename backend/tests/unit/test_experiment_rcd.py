"""The switch that counts: every figure the page's prose states, and the model against its own limits.

The words themselves are read here too: the numbers asserted below stand in the seven catalogues.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import residual_current as engine
from staunlabor.domain.experiments.residual_current import Circuit, figures, moment

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/rcd"
WITH_COMMA = ("es", "fr", "it", "hu")
PAGE = Circuit()
#: IEC 479-1 (1984), table I, at 220 V: what 5 % and 50 % of people do not exceed, ohms.
BODY_OHM = {5: 1000, 50: 1350}
#: The whole of the resistance's track, 1 to 100 kΩ.
TRACK = [10 ** (2 * k / 800) for k in range(801)]
TRACK[-1] = 100.0


def test_the_page_starts_with_230_ma_past_a_30_ma_device():
    assert Circuit(10.0, 1.0, 30.0, "ground") == PAGE
    f = figures(PAGE)
    assert f.astray_ma == f.missing_ma == 230 and f.back_a == 10
    assert f"{f.out_a:.2f}" == "10.23" and f"{f.missing_pct:.1f}" == "2.2"
    assert f.answer == "must" and f.limit_ms == 40


def test_230_ma_reach_the_curve_after_three_tenths_of_a_second_long_after_the_device_is_off():
    f = figures(PAGE)
    assert f"{f.curve_ms / 1000:.1f}" == "0.3" and f.limit_ms / 1000 == 0.04


def test_the_slider_starts_at_what_five_percent_of_people_do_not_exceed():
    assert engine.PATH_KOHM[0] * 1000 == BODY_OHM[5] == PAGE.path_kohm * 1000
    assert figures(replace(PAGE, path_kohm=BODY_OHM[50] / 1000)).answer == "must"


def test_nothing_is_missing_without_a_side_path_whatever_the_load():
    for load in (1.0, 16.0):
        for ms in range(-40, 0):
            m = moment(replace(PAGE, load_a=load), ms)
            assert m.out_a == m.back_a and m.missing_ma == 0 and m.on


def test_a_kettle_of_2300_w_takes_10_a():
    assert 2300 / engine.VOLTS == 10


def test_a_circuit_breaker_of_16_a_carries_18_1_a_for_an_hour_and_never_sees_as_much_here():
    assert f"{engine.BREAKER_A * engine.BREAKER_HOLDS:.1f}" == "18.1"
    assert f"{figures(PAGE).breaker_pct:.0f}" == "57"
    assert figures(Circuit(16.0, 1.0)).breaker_pct < 100
    assert 7 < figures(PAGE).missing_ma / 30 < 8


def test_under_30_ma_no_current_reaches_the_curve_under_100_ma_it_may_within_half_a_second():
    # What a device need not cut off, however long it lasts.
    let_through = {
        rated: [f for f in (figures(Circuit(0.0, r, rated)) for r in TRACK) if f.answer != "must"]
        for rated in (30.0, 100.0)
    }
    assert all(f.curve_ms is None for f in let_through[30.0])
    most = max(let_through[100.0], key=lambda f: f.missing_ma)
    assert most.missing_ma > 99 and most.curve_ms == pytest.approx(500, rel=0.01)
    assert engine.curve_ms(100.0) == 500 and engine.CURVE[-1][1] == 40


def test_whenever_a_device_must_cut_off_it_does_so_before_the_curve():
    for rated in engine.RATED_MA:
        for r in TRACK:
            f = figures(Circuit(0.0, r, rated))
            if f.limit_ms is not None and f.curve_ms is not None:
                assert f.limit_ms < f.curve_ms, (rated, r)


@pytest.mark.parametrize(
    ("missing", "limit"), [(29.9, None), (30.0, 300), (59.9, 300), (60.0, 150), (149.9, 150), (150.0, 40), (5000.0, 40)]
)
def test_the_three_steps_of_the_standard(missing, limit):
    assert engine.limit_ms(missing, 30.0) == limit


def test_up_to_half_it_must_stay_on_between_half_and_the_whole_it_may():
    assert figures(replace(PAGE, path_kohm=15.4)).answer == "not"
    assert figures(replace(PAGE, path_kohm=15.3)).answer == "may"
    assert figures(replace(PAGE, path_kohm=7.7)).answer == "may"
    assert figures(replace(PAGE, path_kohm=7.6)).answer == "must"


def test_the_curve_goes_through_the_reports_points_and_only_falls():
    for ms, ma in engine.CURVE[1:-1]:
        assert engine.curve_ms(ma) == pytest.approx(ms, rel=1e-12)
    assert engine.curve_ms(500.0) == pytest.approx(10) and engine.curve_ms(40.0) is None
    times = [engine.curve_ms(ma) for ma in range(41, 501)]
    assert times == sorted(times, reverse=True)


def test_from_wire_to_wire_the_ring_sees_nothing_and_every_device_stays_on():
    for rated in engine.RATED_MA:
        circuit = replace(PAGE, rated_ma=rated, path="wires")
        f = figures(circuit)
        assert f.missing_ma == 0 and f.out_a == f.back_a > 10 and f.answer == "not" and f.limit_ms is None
        assert f.astray_ma == 230 and f.curve_ms is not None
        assert moment(circuit, 5000).on


def test_the_waves_have_the_figures_effective_values_and_the_crest_is_1_41_times_as_high():
    f = figures(PAGE)
    crest = moment(PAGE, 5.0)
    assert crest.missing_ma / f.missing_ma == pytest.approx(math.sqrt(2)) and f"{math.sqrt(2):.2f}" == "1.41"
    for ms in (1.0, 7.3, 12.0, 38.0):
        m = moment(PAGE, ms)
        assert 1000 * (m.out_a - m.back_a) == pytest.approx(m.missing_ma, abs=1e-9)


def test_the_switch_is_off_from_the_longest_time_allowed_on():
    assert moment(PAGE, 39.999).on
    off = moment(PAGE, 40.0)
    assert not off.on and off.out_a == off.back_a == off.missing_ma == 0


def test_the_checks_hold():
    found = {r.key: r for r in results("rcd")}
    assert list(found) == ["body", "fast", "half", "second", "wires", "sum"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["sum"]
    assert f"{figures(replace(PAGE, path_kohm=1.5)).missing_ma:.0f}" == "153"
    assert f"{figures(replace(PAGE, path_kohm=15.4)).missing_ma:.1f}" == "14.9"


@pytest.mark.parametrize(
    "wrong",
    [
        {"load_a": -0.1},
        {"load_a": 16.1},
        {"path_kohm": 0.9},
        {"path_kohm": 101.0},
        {"path_kohm": math.nan},
        {"rated_ma": 20.0},
        {"path": "air"},
    ],
)
def test_what_the_page_cannot_set_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)


def test_a_moment_needs_a_time():
    with pytest.raises(ValueError):
        moment(PAGE, math.inf)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_figures_stand_in_every_language(code):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["rcd"]
    said = {
        ("model", "any_load"): ("10.23 A", "230 mA", "2.2 %"),
        ("model", "resistance"): ("1000 Ω", "1350 Ω", "220 V", "1984"),
        ("model", "curve"): ("500 mA", "50 mA", "40 mA", "230 mA", "0.3 s", "0.04 s"),
        ("computed", "closed"): ("50 Hz", "230 V", "1.41"),
        ("computed", "chosen"): (
            "500 mA",
            "400 mA",
            "365 mA",
            "200 mA",
            "100 mA",
            "50 mA",
            "40 mA",
            "350 ms",
            "500 ms",
        ),
        ("sweet", "trick"): ("10.23 A", "18.1 A", "230 mA", "30 mA"),
        ("sweet", "thirty"): ("30 mA", "40 mA", "100 mA"),
        ("compare", "caption"): ("10 A", "230 mA", "18.1 A", "30 mA"),
        ("play", "load_hint"): ("2300 W", "10 A"),
    }
    for (part, key), figures_said in said.items():
        for figure in figures_said:
            want = figure.replace(".", ",") if code in WITH_COMMA else figure
            assert want.replace(" ", "") in page[part][key].replace(" ", "").replace("-", ""), (code, part, key, want)
