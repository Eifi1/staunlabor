"""A cable wrapped in itself: the page's figures, what the layers do to it, the heat that runs away, the ends, the checks."""

from __future__ import annotations

import json
import math
import re
from itertools import pairwise, product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cable_reel as engine
from staunlabor.domain.experiments.cable_reel import Setup, course, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cablereel"
#: DIN VDE 0298-4's factors for one to five layers, as Lapp prints them.
STANDARD = (0.80, 0.61, 0.49, 0.42, 0.38)
#: What the current may be with none to six layers, as a share of the unrolled cable's.
SHARES = [figures(Setup(layers=n)).bears_w / 3680 for n in range(7)]


def _tens(watts: float) -> int:
    return math.floor(watts / 10) * 10


def test_the_numbers_are_the_data_sheets():
    assert (engine.OHM_M, engine.RATED_A, engine.THICK_M, engine.LASTING_C) == (0.0133, 16, 0.0082, 60)
    assert pytest.approx(0.115) == engine.COPPER_KG_M + engine.PLASTIC_KG_M
    assert engine.CONDUCTS == 1 / 5.0 and (engine.CORE_M, engine.TURNS) == (0.155, 13)
    assert (
        f"{engine.CAPACITY:.0f}" == "81"
        and f"{engine.LOSS:.3f}" == "0.263"
        and f"{engine.LOSS / math.pi:.3f}" == "0.084"
    )
    assert engine.RISE == 0.00393 and engine.SHORT_C == 160
    assert engine.STEP_S == 10 and engine.MOST_MIN == 8 * 60


def test_the_reel_holds_the_50_m_in_six_layers():
    for layers in range(7):
        lengths = engine.lengths_m(layers)
        assert len(lengths) == layers + 1 and sum(lengths) == pytest.approx(50) and min(lengths) >= 0
    full = engine.lengths_m(6)
    # The sixth layer is as good as full: 13 turns would take 9.8 to 10.1 m.
    assert full[0] == pytest.approx(0, abs=1e-9) and 0.98 < full[6] / (13 * math.pi * (0.155 + 11 * 0.0082)) <= 1
    assert all(inner < outer for inner, outer in pairwise(full[1:]))


def test_unrolled_it_bears_3680_w_and_wound_up_1010():
    shown = figures(Setup())
    assert (_tens(shown.bears_unrolled_w + 1e-6), _tens(shown.bears_w)) == (3680, 1010)
    assert 230 * 16 == 3680 and shown.off_m == pytest.approx(0, abs=1e-9)
    assert engine.rest_c(shown.bears_w, 6, 30.0) == pytest.approx(60) == engine.rest_c(shown.bears_unrolled_w, 0, 30.0)


def test_at_2000_w_the_unrolled_cable_stays_at_38_degrees_and_the_reel_passes_60():
    free, wound = course(Setup(layers=0)), course(Setup())
    assert f"{free.rows[-1][0]:.0f}" == "38" and free.lasting_s is None and free.short_s is None
    assert f"{max(wound.rows[10]):.0f}" == "46" and max(wound.rows[20]) > 60 and f"{wound.lasting_s / 60:.0f}" == "20"
    assert f"{wound.short_s / 60:.0f}" == "146" and max(wound.rows[-1]) >= 160
    assert f"{wound.rows[146][6]:.0f}" == "121" and f"{max(wound.rows[146]):.0f}" == "160"


def test_the_middle_layers_are_the_hottest_and_both_sides_alike():
    for layers in range(3, 7):
        row = course(Setup(layers=layers)).rows[15]
        wound = row[1:]
        assert wound == pytest.approx(wound[::-1]) and row[0] < wound[0]
        middle = (layers - 1) // 2
        assert all(a < b for a, b in pairwise(wound[: middle + 1]))


def test_what_the_skin_alone_would_leave_and_what_the_standard_allows():
    skin = [math.sqrt(2 / (math.pi * n)) for n in range(1, 7)]
    assert f"{100 * skin[0]:.0f}" == "80" and f"{100 * skin[5]:.0f}" == "33" and f"{100 * SHARES[6]:.0f}" == "27"
    assert [f"{100 * s:.0f}" for s in SHARES[1:6]] == ["80", "56", "43", "36", "31"]
    # One and two layers have no layer between them that touches no air; from three on the way through counts, too.
    assert SHARES[1:3] == pytest.approx(skin[:2], rel=1e-6) and all(
        s < k for s, k in zip(SHARES[3:], skin[2:], strict=True)
    )
    assert round(SHARES[1], 2) == STANDARD[0] and all(s < v for s, v in zip(SHARES[2:6], STANDARD[1:], strict=True))


def test_above_1840_w_the_full_reel_finds_no_rest_below_160_degrees():
    below, above = engine.rest_c(1840, 6, 30.0), engine.rest_c(1850, 6, 30.0)
    assert below is not None and above is not None and below < 160 < above
    # At 2000 W it would, but far above; at 3500 W the growing resistance outruns the loss.
    assert engine.rest_c(2000, 6, 30.0) > 160 and engine.rest_c(3500, 6, 30.0) is None
    assert engine.rest_c(3500, 0, 30.0) < 60


def test_the_voltage_and_the_heat_of_the_whole_cable():
    assert f"{2 * 0.0133 * 50 * 2000 / 230:.0f}" == "12"
    cold, hot = course(Setup()).rows[0], course(Setup()).rows[-1]
    assert f"{engine.lost_v(Setup(), cold):.0f}" == "12" and engine.lost_v(Setup(), hot) > 17


def test_at_rest_all_the_heat_leaves_through_the_two_outer_layers():
    setup = Setup(watts=1000.0)
    wound = course(setup).rows[-1][1:]
    power = (1000 / 230) ** 2 * 2 * 0.0133
    brought = sum(power * (1 + 0.00393 * (c - 20)) for c in wound)
    assert engine.LOSS / math.pi * (wound[0] + wound[-1] - 60) == pytest.approx(brought, rel=0.01)


def test_the_run_ends_at_the_rest_the_equations_give():
    for watts, layers in ((1000.0, 6), (2000.0, 1), (2000.0, 3), (3500.0, 0)):
        end = max(course(Setup(watts, layers)).rows[-1])
        assert end == pytest.approx(engine.rest_c(watts, layers, 30.0), abs=0.2)


ENDS = list(product(engine.WATTS, range(7), engine.ROOM_C))


@pytest.mark.parametrize(("watts", "layers", "room"), ENDS)
def test_at_the_sliders_ends_the_cable_warms_and_the_run_ends(watts, layers, room):
    run = course(Setup(watts, layers, room))
    hottest = [max(row) for row in run.rows]
    assert 1 < len(run.rows) <= engine.MOST_MIN + 1 and all(a <= b for a, b in pairwise(hottest))
    assert (run.short_s is not None) == (hottest[-1] >= 160) and (run.lasting_s is not None) == (hottest[-1] >= 60)
    shown = figures(Setup(watts, layers, room))
    assert shown.bears_w <= shown.bears_unrolled_w and shown.amps == watts / 230
    if run.short_s is not None:
        assert shown.rest_c is None or shown.rest_c >= 160


@pytest.mark.parametrize(
    "part",
    [{"watts": 99.0}, {"watts": math.nan}, {"layers": 7}, {"layers": -1}, {"room_c": 41.0}, {"room_c": math.inf}],
)
def test_a_setup_out_of_bounds_is_refused(part):
    with pytest.raises(ValueError):
        Setup(**part)


def test_the_check_cases_hold_and_read_as_their_words_state():
    held = {r.key: r for r in results("cablereel")}
    # The same 1000 W stand on a reel of 40 m of rubber cable and on one of 10 m.
    longer, shorter = held["coiled"].sources
    assert "40 m H07RN-F" in longer.cite and "10 m" in shorter.quote
    assert all("Aufgerollt: 1000 W" in source.quote for source in (longer, shorter))
    assert list(held) == ["one", "three", "five", "coiled", "unrolled", "alone"]
    assert [r.derived for r in held.values()] == [False] * 5 + [True]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [f"{held[k].measured:.3f}" for k in ("one", "three", "five")] == ["0.798", "0.433", "0.311"]
    assert [f"{held[k].deviation:.0%}" for k in ("three", "five")] == ["12%", "18%"]
    assert f"{held['coiled'].measured:.0f}" == "1012" and f"{held['unrolled'].measured:.0f}" == "3680"
    assert f"{held['alone'].measured:.1f}" == "39.1" and f"{(2000 / 230) ** 2 * 2 * 0.0133:.2f}" == "2.01"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_answer_carries_the_same_figures_in_every_language(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if code in ("es", "fr", "it", "hu"):
        text = re.sub(r"(?<=\d),(?=\d)", ".", text)
    sweet = json.loads(text)["experiments"]["cablereel"]["sweet"]
    found = {key: {int(n) for n in re.findall(r"\d+", sweet[key])} for key in ("answer", "slow", "runaway", "real")}
    assert found["answer"] == {30, 3680, 1010} and found["runaway"] == {1840, 160, 3500}
    assert found["slow"] == {2000, 46, 10, 20, 60, 146, 160, 121} and found["real"] == {1000, 3500, 65}
