"""Bacteria that wait for company: the engine against the numbers its page states and against what others give.

Every figure in the page's sentences is asserted here: the run's rise, the two numbers at which the light jumps, the room each has, one alone in
still water, the sources' own values, the refusals and the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.quorum_sensing import (
    CULTURE,
    GROWTH_H,
    HILL,
    MAKE_NM_H,
    THRESHOLD_NM,
    Setup,
    State,
    advance,
    balance_cells,
    begin,
    figures,
    folds_nm,
    share,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/quorum"
TEXTS = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]
PAGE = Setup()
STAY = replace(PAGE, grows=False)
#: Boedicker, Vincent, Ismagilov, Angew. Chem. Int. Ed. 48 (2009) 5908: droplets of some 100 fL (100 µm³); after 10 h this share of the groups that
#: began as one cell of *P. aeruginosa* had switched on.
DROPLET_UM3, LONE_GROUPS_PCT = 100.0, 20
#: Pérez and Hagen, PLoS ONE 5 (2010) e15473: "V. fischeri may attain 10⁹–10¹⁰ cells/cm³" in the squid's light organ.
ORGAN_CM3 = (1e9, 1e10)
#: English Wikipedia, "Aliivibrio fischeri": "About 90% of A. fischeri are ejected by the squid every morning".
VENTED_PCT = 90
#: Williams and others, Mol. Syst. Biol. 4 (2008) 234: hysteresis "in the 0–50 nM AI range" in *E. coli* with a part of the lux genes.
MEMORY_NM = 50
#: Cubic centimetres in the page's cube, 0.1 mm across.
CUBE_CM3 = 0.01**3


def _text(path: str) -> str:
    node = TEXTS
    for key in path.split("."):
        node = node[key]
    return node.replace("\u00a0", " ")


def _after(setup: Setup, hours: float, signal_nm: float = 0.0) -> State:
    return advance(setup, State(0.0, setup.cells, signal_nm), hours)


def test_the_run_stays_dark_for_nine_hours_and_is_alight_two_later():
    light = {h: 100 * share(_after(PAGE, h).signal_nm) for h in (0, 8, 9, 10, 11)}
    assert light[0] == 0
    assert light[9] == pytest.approx(4.4, abs=0.05)
    assert light[11] == pytest.approx(92.1, abs=0.05)
    assert "nach 9 Stunden erst 4 % des Lichts an, zwei Stunden später 92 %" in _text("quorum.model.loop")


def test_one_alone_stays_dark():
    f = figures(STAY, _after(STAY, 48))
    assert f.light_pct < 0.01
    assert f.rest_pct is not None
    assert f.rest_pct < 0.01
    # At the page's start, which the first paragraph names: one change an hour, more than the 0.081 below which one is enough.
    assert "Zu Beginn wechselt das Wasser einmal in der Stunde" in _text("quorum.at.see")
    assert PAGE.loss_h == 1 > 10 * 0.081
    assert f.alone_h == pytest.approx(0.081, abs=0.0005)


def test_the_light_goes_on_from_12_3_and_out_below_10_2():
    f = figures(PAGE, begin(PAGE))
    assert (f.on_cells, f.off_cells) == (pytest.approx(12.32, abs=0.005), pytest.approx(10.22, abs=0.005))
    assert "ab 12.3 Bakterien an, aber erst unter 10.2" in _text("quorum.model.memory")
    ends = {}
    for cells in (10.0, 11.0, 12.0, 13.0):
        for signal in (0.0, 50.0):
            end = figures(replace(STAY, cells=cells), State(0.0, cells, signal)).rest_pct
            assert end is not None
            ends[cells, signal] = end > 50
    assert ends == {
        (10, 0): False,
        (10, 50): False,
        (11, 0): False,
        (11, 50): True,
        (12, 0): False,
        (12, 50): True,
        (13, 0): True,
        (13, 50): True,
    }


@pytest.mark.parametrize(("cells", "signal"), [(1.0, 0.0), (10.0, 50.0), (11.0, 0.0), (11.0, 50.0), (20.0, 0.0)])
def test_the_rest_is_where_the_run_in_time_ends(cells: float, signal: float):
    setup = replace(STAY, cells=cells)
    state = _after(setup, 48, signal)
    assert state.signal_nm == pytest.approx(figures(setup, State(0.0, cells, signal)).rest_nm, rel=1e-3)


def test_the_turning_points_are_the_equation_s_and_need_an_amplification_over_4_4():
    limit = ((HILL + 1) / (HILL - 1)) ** 2 - 1
    assert limit == pytest.approx(4.44, abs=0.005)
    assert folds_nm(limit - 1e-6) is None
    assert folds_nm(limit + 1e-6) is not None
    assert folds_nm(0) is None
    assert "über 4.4" in _text("quorum.computed.jump")
    # The same rule for n = 2 is the 8 that Williams and others give for their switch.
    assert (3 / 1) ** 2 - 1 == 8
    for feedback in (4.5, 9.0, 20.0):
        folds = folds_nm(feedback)
        assert folds is not None
        low, high = folds
        for x, sign in ((low, 1), (high, -1)):
            here = balance_cells(x, 1.0, feedback)
            assert all(sign * balance_cells(x * nudge, 1.0, feedback) < sign * here for nudge in (0.99, 1.01))


def test_below_that_the_light_grows_without_a_jump():
    setup = replace(STAY, feedback=4.0)
    f = figures(setup, begin(setup))
    assert (f.on_cells, f.off_cells, f.room_um, f.alone_h) == (None, None, None, None)
    ends = []
    for tenths in range(100, 400):
        many = replace(setup, cells=tenths / 10)
        ends.append(figures(many, begin(many)).rest_pct or 0)
    assert all(0 < after - before < 8 for before, after in itertools.pairwise(ends))


def test_the_number_grows_with_the_change_of_water_and_one_is_enough_in_still_water():
    page = figures(PAGE, begin(PAGE))
    slow = figures(replace(PAGE, loss_h=0.25), begin(PAGE))
    assert page.on_cells is not None
    assert slow.on_cells == pytest.approx(page.on_cells / 4)
    assert page.room_um == pytest.approx(43.3, abs=0.05)
    assert page.alone_h is not None
    assert 1 / page.alone_h == pytest.approx(12.3, abs=0.05)
    rule = _text("quorum.sweet.rule")
    assert all(words in rule for words in ("12.3 Bakterien", "43 µm", "alle 12 Stunden"))
    for loss, bright in ((page.alone_h * 0.99, True), (page.alone_h * 1.01, False)):
        rest = figures(replace(STAY, loss_h=loss), begin(STAY)).rest_pct
        assert rest is not None
        assert (rest > 50) is bright


def test_the_trick_s_three_cubes():
    rests = [figures(s, begin(s)).rest_pct for s in (STAY, replace(STAY, cells=13.0), replace(STAY, loss_h=0.05))]
    assert rests == pytest.approx([0.0, 84.9, 95.6], abs=0.05)
    assert "alle 20 Stunden" in _text("quorum.trick.caption")


def test_the_switch_s_shares_and_the_basic_amount():
    assert [round(100 * share(x)) for x in (4, 10, 25)] == [9, 50, 91]
    assert "bei 4 nmol/l sind es 9 %, bei 10 nmol/l die Hälfte, bei 25 nmol/l 91 %" in _text("quorum.model.switch")
    assert pytest.approx(0.178, abs=0.0005) == MAKE_NM_H
    assert "0.178 nmol/l" in _text("quorum.model.balance")
    # Per bacterium and hour: 1.78·10⁻¹⁹ mol, beside the 2.3·10⁻¹⁹ measured in another species (Fekete and others 2010, in Hense's paper).
    assert pytest.approx(1.78e-19, rel=0.002) == MAKE_NM_H * 1e-9 * 1e-9
    assert (THRESHOLD_NM, GROWTH_H, CULTURE) == (10.0, 0.32, 18.0)
    assert math.log(2) / GROWTH_H == pytest.approx(2.2, abs=0.05)
    assert "alle 2.2 h" in _text("quorum.computed.steps")


def test_the_cube_is_a_nanolitre_and_the_squid_s_organ_is_full():
    assert pytest.approx(1e6) == 1 / CUBE_CM3
    assert "eine Million in jedem Milliliter" in _text("quorum.play.cells_hint")
    assert [round(n * CUBE_CM3) for n in ORGAN_CM3] == [1000, 10_000]
    squid = _text("quorum.sweet.squid")
    assert "1000 bis 10 000" in squid
    assert f"etwa {VENTED_PCT} %" in squid


def test_what_others_measured_is_told_as_they_have_it():
    single = _text("quorum.sweet.single")
    assert f"rund {DROPLET_UM3:.0f} µm³" in single
    assert f"{DROPLET_UM3 ** (1 / 3):.1f} µm" in single
    assert f"{LONE_GROUPS_PCT} % der Gruppen" in single
    assert f"Bis {MEMORY_NM} nmol/l" in _text("quorum.model.memory")


def test_closed_water_piles_the_signal_up_without_a_rest():
    setup = replace(STAY, loss_h=0.0)
    f = figures(setup, _after(setup, 10))
    assert (f.rest_nm, f.rest_pct, f.room_um) == (None, None, None)
    assert (f.on_cells, f.off_cells) == (0, 0)
    assert _after(setup, 20).signal_nm > _after(setup, 10).signal_nm > 0


def test_the_steps_are_fine_enough_and_the_bacteria_stop_at_a_thousand():
    whole = _after(PAGE, 11)
    parts = begin(PAGE)
    for _ in range(1100):
        parts = advance(PAGE, parts, 0.01)
    assert (parts.hours, parts.cells, parts.signal_nm) == pytest.approx(
        (whole.hours, whole.cells, whole.signal_nm), rel=1e-6
    )
    assert _after(PAGE, 30).cells == 1000
    assert _after(STAY, 30).cells == 1
    assert _after(PAGE, 0) == begin(PAGE)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"cells": 0.05}, "0.1 to 1000"),
        ({"cells": math.nan}, "0.1 to 1000"),
        ({"loss_h": 5.1}, "0 to 5"),
        ({"feedback": -1}, "0 to 20"),
    ],
)
def test_a_setting_beyond_the_page_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


@pytest.mark.parametrize("hours", [-1, 49, math.nan])
def test_a_run_beyond_the_page_is_refused(hours: float):
    with pytest.raises(ValueError, match="0 to 48"):
        advance(PAGE, begin(PAGE), hours)


def test_the_checks_hold_and_state_what_the_page_prints():
    checked = {result.key: result for result in results("quorum")}
    assert list(checked) == ["culture", "tenfold", "on", "off", "room", "fill"]
    assert all(result.deviation <= result.tolerance for result in checked.values())
    assert checked["culture"].measured == pytest.approx(9.79, abs=0.005)
    assert checked["fill"].measured == pytest.approx(1.124, abs=0.0005)
    assert "9.79 nmol/l" in _text("checks.cases.quorum.culture.why")
    assert 18 * math.exp(-0.32 * 12) == pytest.approx(0.39, abs=0.005)
    # The two turning points as the steps work them out by hand.
    for key, signal, light, times, number in (("on", 3.90, 8.66, 1.779, 12.32), ("off", 10.22, 51.3, 5.621, 10.22)):
        folds = folds_nm(9)
        assert folds is not None
        x = folds[key == "off"]
        assert x == pytest.approx(signal, abs=0.005)
        assert 100 * share(x) == pytest.approx(light, abs=0.05)
        assert 1 + 9 * share(x) == pytest.approx(times, abs=0.0005)
        assert x / (0.1778 * times) == pytest.approx(number, abs=0.005)
    assert pytest.approx(2.310, abs=0.0005) == 12.32 ** (1 / 3)
    assert 100 * (1 - math.exp(-1)) == pytest.approx(63.2, abs=0.05)
