"""The string of lights with a gap: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import lightstring as checks
from staunlabor.domain.experiments import lightstring_figures
from staunlabor.domain.experiments import series_parallel as engine

PAGE = engine.Setup()


def test_one_of_twenty_gone_the_nineteen_left_share_the_mains():
    assert (PAGE.supply_v, PAGE.lamps, PAGE.failed, PAGE.lamp_w, PAGE.bridge) == (230.0, 20, 1, 1.0, 0.0)
    f = lightstring_figures(PAGE)
    assert f"{f.lamp_v:.1f} {f.left_v:.1f}" == "11.5 12.1"
    assert 19 * f.left_v == pytest.approx(230, rel=1e-12)
    # A nineteenth too much voltage: a fifth more light, less than half the life.
    assert f.ratio == pytest.approx(20 / 19, rel=1e-12)
    assert f"{100 * (f.ratio - 1):.1f} {100 * (f.light - 1):.0f} {100 * f.life:.0f}" == "5.3 19 44"
    assert not f.rough
    # The string as a whole: an eighth brighter with a lamp fewer, and it draws 3 % more.
    assert f"{100 * (f.string_light - 1):.0f}" == "13"
    assert f"{100 * (f.bridged_a / f.whole_a - 1):.0f}" == "3"


def test_every_wiring_draws_the_same_while_all_are_lit():
    f = engine.figures(replace(PAGE, failed=0))
    assert f.ratio == f.light == f.life == f.string_light == 1
    assert f.whole_a == f.bridged_a == f.parallel_a == pytest.approx(20 / 230)
    assert f"{1000 * f.whole_a:.0f} {1000 * f.whole_a / 20:.1f}" == "87 4.3"


def test_side_by_side_only_the_lost_lamp_is_missing():
    f = engine.figures(replace(PAGE, failed=3))
    assert f.parallel_a == pytest.approx(17 / 230, rel=1e-12)


def test_the_more_lamps_the_less_one_of_them_matters():
    fifty = engine.figures(replace(PAGE, lamps=50))
    ten = engine.figures(replace(PAGE, lamps=10))
    assert f"{100 * (fifty.ratio - 1):.0f} {100 * fifty.life:.0f}" == "2 72"
    assert f"{100 * (ten.ratio - 1):.0f} {100 * ten.life:.0f}" == "11 19"


def test_each_further_lamp_lost_wears_the_others_faster():
    lives = [engine.figures(replace(PAGE, failed=k)).life for k in range(4)]
    assert [f"{100 * life:.0f}" for life in lives] == ["100", "44", "19", "7"]
    assert engine.figures(replace(PAGE, failed=3)).ratio < 1.2 < engine.figures(replace(PAGE, failed=4)).ratio
    assert [engine.figures(replace(PAGE, failed=k)).rough for k in (3, 4)] == [False, True]
    assert not engine.figures(replace(PAGE, lamps=12, failed=2)).rough


def test_the_volts_add_up_to_the_supply_whatever_the_bridge_takes():
    for lamps, failed, bridge in itertools.product((4, 20, 50), (1, 2), (0.0, 0.1, 0.5, 1.0)):
        setup = engine.Setup(120.0, lamps, failed, 0.4, bridge)
        f = engine.figures(setup)
        bridge_ohm = bridge * f.lamp_v / f.whole_a
        assert (lamps - failed) * f.left_v + failed * bridge_ohm * f.bridged_a == pytest.approx(120, rel=1e-12)
        # The current is the power by the voltage, the power going as the voltage to 1.6.
        assert f.bridged_a * f.left_v == pytest.approx(0.4 * f.ratio**1.6, rel=1e-12)


def test_a_bridge_as_resistive_as_the_lamp_leaves_the_others_as_they_were():
    f = engine.figures(replace(PAGE, bridge=1.0))
    assert f.ratio == pytest.approx(1, abs=1e-12)
    assert f.bridged_a == pytest.approx(f.whole_a, rel=1e-12)
    half = engine.figures(replace(PAGE, bridge=0.5))
    assert 1 < half.ratio < engine.figures(PAGE).ratio


def test_the_powers_against_the_words_of_their_source():
    # The source says that 5 % less voltage doubles the life and takes about 16 % of the light.
    assert engine.life_at(0.95) == pytest.approx(2.27, abs=0.005)
    assert 1 - engine.light_at(0.95) == pytest.approx(0.16, abs=0.001)
    # A fifth too much: 1.86 times the light, 5 % of the life.
    assert f"{engine.light_at(1.2):.2f} {100 * engine.life_at(1.2):.1f}" == "1.86 5.4"


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = [f"{c.measured():.{d}f}" for c, d in zip(checks.CASES, (0, 0, 3, 2, 3, 2), strict=True)]
    assert spelt == ["3", "6", "0.177", "1.86", "0.054", "1.13"]
    assert 120 / 50 == 2.4 and round(2.5 * 0.17, 3) == 0.425
    assert f"{20 / 19:.4f} {(20 / 19) ** 3.4:.3f} {19 / 20 * (20 / 19) ** 3.4:.2f}" == "1.0526 1.191 1.13"


def test_the_figures_stand_in_the_text_as_they_are_worked_out():
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lightstring"
    text = json.loads((root / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["lightstring"]
    said = {
        ("model", "row"): ("230 V", "11.5 V"),
        ("model", "power"): ("87 Tausendstel", "4.3 Tausendstel"),
        ("sweet", "volts"): ("12.1 V", "11.5 V"),
        ("sweet", "powers"): ("5.3 % mehr", "20/19", "19 %", "44 %"),
        ("sweet", "string"): ("13 %", "3 %"),
        ("sweet", "next"): ("44 %", "19 %", "7 %", "72 %"),
        ("computed", "limits"): ("20 %", "95 %", "1.86", "5.4 %"),
        # English Wikipedia on holiday lighting: sets of 50 with lamps for 2.5 V.
        ("model", "real"): ("50 Lampen", "2.5 V", "120 V"),
    }
    for (part, key), numbers in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for number in numbers:
            assert number in words, (part, key, number)


@pytest.mark.parametrize(
    "wrong",
    [
        {"supply_v": 11.0},
        {"supply_v": math.nan},
        {"lamps": 3},
        {"lamps": 51},
        {"lamps": 20.5},
        {"failed": -1},
        {"failed": 11, "lamps": 50},
        {"failed": 3, "lamps": 4},
        {"failed": 1.5},
        {"lamp_w": 0.1},
        {"bridge": 1.1},
    ],
)
def test_what_is_no_string_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)
