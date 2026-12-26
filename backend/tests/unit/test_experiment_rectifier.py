"""From to-and-fro to forwards (``rectifier``): the engine against what the page says.

One diode and four; the capacitor and its rule; two thousand times the frequency; the whole circuit stepped through time by another
way; the sliders' ends; what is no supply; the check cases; and that all seven languages name the page's figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import diode_bridge, rectifier_figures, rectifier_moment

OLD = diode_bridge.CIRCUITS["old"]
NEW = diode_bridge.CIRCUITS["new"]
BARE = replace(OLD, diodes=0, smoothed=False)
ONE = replace(OLD, diodes=1, smoothed=False)
FOUR = replace(OLD, smoothed=False)
ENDS = [
    diode_bridge.Supply(diodes, True, farad, ohm, hertz, drop)
    for diodes in (1, 4)
    for farad in diode_bridge.CAPACITOR_UF
    for ohm in diode_bridge.LOAD_OHM
    for hertz in diode_bridge.HERTZ
    for drop in diode_bridge.DROP_V
]


def test_the_page_starts_with_four_valves_and_the_capacitor():
    assert diode_bridge.Supply() == OLD


def test_without_a_valve_the_source_pushes_as_much_back_as_forth():
    f = rectifier_figures(BARE)
    assert f"{f.highest_v:.0f}" == "17" and f.lowest_v == -f.highest_v and f.mean_v == 0
    assert f.verdict == "alternating" and f.pulses_hz == 50
    assert sum(rectifier_moment(BARE, i / 1000).load_v for i in range(1000)) == pytest.approx(0, abs=1e-9)


def test_one_valve_lets_every_other_half_through_and_four_let_both():
    one, four = rectifier_figures(ONE), rectifier_figures(FOUR)
    assert (f"{one.mean_v:.1f}", f"{four.mean_v:.1f}") == ("5.1", "9.4")
    assert (f"{one.highest_v:.1f}", f"{four.highest_v:.1f}") == ("16.3", "15.6")
    assert (one.pulses_hz, four.pulses_hz) == (50, 100)
    assert one.feeding < 0.5 and round(100 * four.feeding) == 95
    for supply in (ONE, FOUR):
        loads = [rectifier_moment(supply, i / 400) for i in range(400)]
        assert min(m.load_v for m in loads) == 0
        assert {m.way for m in loads} == ({0, 1} if supply is ONE else {-1, 0, 1})


def test_the_capacitor_fills_the_gaps():
    f = rectifier_figures(OLD)
    assert (f"{f.lowest_v:.1f}", f"{f.highest_v:.1f}", f"{f.ripple_v:.1f}") == ("13.0", "15.6", "2.6")
    assert (f"{f.mean_v:.1f}", f"{f.mean_a:.2f}", round(100 * f.feeding)) == ("14.3", "0.72", 20)
    assert f.rule_v is not None and f"{f.rule_v:.1f}" == "3.3"
    assert f.verdict == "rippled"


def test_the_rule_is_better_the_smaller_the_ripple():
    off = []
    for ohm in (20.0, 50.0, 200.0, 500.0):
        f = rectifier_figures(replace(OLD, load_ohm=ohm))
        assert f.rule_v is not None and f.rule_v > f.ripple_v
        off.append(f.rule_v / f.ripple_v - 1)
    assert off == sorted(off, reverse=True) and off[0] == pytest.approx(0.24, abs=0.01) and off[-1] < 0.05


def test_two_thousand_times_as_fast_a_two_thousandth_of_the_capacitor_does_the_same():
    old, new = rectifier_figures(OLD), rectifier_figures(NEW)
    assert NEW.hertz / OLD.hertz == 2000 and OLD.capacitor_uf / NEW.capacitor_uf == pytest.approx(2000)
    assert new.ripple_v == pytest.approx(old.ripple_v, rel=1e-9) and new.pulses_hz == 200_000
    # With the big one left in, the ripple all but goes: less than 2 mV.
    big = rectifier_figures(replace(OLD, hertz=NEW.hertz))
    assert big.ripple_v < 0.002 and big.verdict == "steady"


def test_the_mains_at_its_crest():
    assert round(230 * math.sqrt(2)) == 325
    assert f"{diode_bridge.CREST_V:.1f}" == "17.0" and f"{2 * OLD.drop_v:.1f}" == "1.4"
    # From crest to crest behind the bridge; and what is left after the time R times C.
    assert 1 / rectifier_figures(OLD).pulses_hz == 0.01 and 1 / rectifier_figures(NEW).pulses_hz == 5e-6
    assert round(100 / math.e) == 37


@pytest.mark.parametrize(
    "supply", [OLD, NEW, ONE, FOUR, replace(OLD, diodes=1), replace(OLD, capacitor_uf=300, load_ohm=8)]
)
def test_the_circuit_stepped_through_time_gives_the_same_waves(supply: diode_bridge.Supply):
    """The capacitor drained by the load, step by step, and lifted whenever the source stands higher."""
    n = 40_000
    in_the_way = {1: 1, 4: 2}[supply.diodes] * supply.drop_v
    keep = math.exp(-1e6 / (supply.hertz * n * supply.load_ohm * supply.capacitor_uf)) if supply.smoothed else 0.0
    volts, wave = 0.0, []
    for i in range(3 * n):
        source = 12 * math.sqrt(2) * math.sin(2 * math.pi * i / n)
        offered = (abs(source) if supply.diodes == 4 else source) - in_the_way
        volts = max(volts * keep, offered, 0.0)
        wave.append(volts)
    last = wave[2 * n :]
    f = rectifier_figures(supply)
    assert max(last) == pytest.approx(f.highest_v, abs=2e-3)
    assert min(last) == pytest.approx(f.lowest_v, abs=5e-3)
    assert sum(last) / n == pytest.approx(f.mean_v, abs=2e-3)
    for i in range(0, n, 997):
        assert last[i] == pytest.approx(rectifier_moment(supply, i / n).load_v, abs=5e-3)


@pytest.mark.parametrize("supply", ENDS)
def test_at_the_sliders_ends_the_load_never_sees_less_than_naught_nor_a_jump(supply: diode_bridge.Supply):
    f = rectifier_figures(supply)
    assert -1e-9 <= f.lowest_v <= f.mean_v <= f.highest_v
    assert 0 < f.feeding <= 1 and (f.rule_v is None or f.ripple_v <= f.rule_v * (1 + 1e-6))
    loads = [rectifier_moment(supply, i / 4000).load_v for i in range(4001)]
    assert min(loads) >= -1e-9 and max(loads) == pytest.approx(f.highest_v, abs=1e-4)
    assert all(abs(b - a) < 0.2 for a, b in itertools.pairwise(loads))


@pytest.mark.parametrize(
    "change",
    [
        {"diodes": 2},
        {"capacitor_uf": 0.05},
        {"capacitor_uf": math.nan},
        {"load_ohm": 4.9},
        {"load_ohm": 501.0},
        {"hertz": 49.0},
        {"hertz": 100_001.0},
        {"drop_v": -0.1},
        {"drop_v": 1.1},
    ],
)
def test_what_is_no_supply_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(OLD, **change)


@pytest.mark.parametrize("cycles", [-0.1, math.inf, math.nan])
def test_a_moment_before_the_start_is_refused(cycles: float):
    with pytest.raises(ValueError):
        rectifier_moment(OLD, cycles)


def test_every_check_case_holds():
    found = {r.key: r for r in results("rectifier")}
    assert list(found) == ["four", "one", "rule", "crest", "gaps", "fast"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['rule'].expected:.2f}" == "0.35" and f"{found['gaps'].expected:.1f}" == "5.3"
    assert f"{found['four'].expected:.1f}" == "10.8" and found["one"].expected == found["four"].expected / 2
    assert f"{found['crest'].expected:.1f}" == "15.6" and f"{found['fast'].expected:.1f}" == "2.6"


#: Wikipedia, "Rectifier": the voltage a Schottky diode keeps for itself, V.
SCHOTTKY_V = 0.3

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_names_the_page_s_figures(code: str):
    own = json.loads((LOCALES / f"exhibits/rectifier/{code}.json").read_text(encoding="utf8"))["experiments"][
        "rectifier"
    ]
    text = json.dumps(own, ensure_ascii=False).replace("\u00a0", " ")
    point = (lambda s: s) if code in ("de-CH", "en", "zh") else (lambda s: s.replace(".", ","))
    for figure in ("0.7", "1.4", "5.1", "9.4", "2.6", "3.3", "2200", "1.1"):
        assert point(figure) in text, figure
    for figure in ("325", "230", "2000", "17", "1895", "1897"):
        assert figure in text, figure
    hint = own["play"]["drop_hint"].replace("\u00a0", " ")
    assert point(f"{OLD.drop_v} V") in hint and point(f"{SCHOTTKY_V} V") in hint
