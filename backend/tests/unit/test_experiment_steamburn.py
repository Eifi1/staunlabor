"""The heat hidden in steam: the engine against the numbers its page states and against what others state or weighed.

Every figure in the page's sentences is asserted here: a gram's 2257, 418 and 2675 J down to 0 °C, 2529 and 272 J down to 35 °C; the ratios
5.4, 6.4, 9.3 and 14.5; the jug of 200 g with 17.1 g of steam or 248 g of boiling water; the coffee school's 17 g and its 10 to 12 %; the
order of the drawn run; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import steamburn_figures as figures
from staunlabor.domain.experiments.steam_heat import DRY, END_C, GOAL_C, MILK_G, START_C, Setup, gram_figures, moment

pytestmark = pytest.mark.unit

ICE = gram_figures(0.0)
SKIN = gram_figures(35.0)
JUG = Setup(scene="milk")
MILK = figures(JUG)
MACHINE = figures(Setup(scene="milk", milk_g=250.0, start_c=8.0))
#: Kaffeemacher: grams of milk before and after, and the share of water usual machines add.
WEIGHED_G = (250.0, 267.0)
USUAL = (0.10, 0.12)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/steamburn/de-CH.json"


def test_down_to_0_c_a_gram_of_steam_gives_off_six_times_what_boiling_water_does():
    assert f"{ICE.latent_j:.0f} {ICE.water_j:.0f} {ICE.steam_j:.0f}" == "2257 418 2675"
    assert f"{ICE.latent_times:.1f} {ICE.times:.1f}" == "5.4 6.4"
    assert f"{100 * ICE.latent_j / ICE.steam_j:.0f}" == "84"


def test_down_to_a_skin_s_35_c_it_is_nine_times_and_down_to_60_c_fourteen():
    assert f"{SKIN.steam_j:.0f} {SKIN.water_j:.0f} {SKIN.times:.1f}" == "2529 272 9.3"
    assert f"{gram_figures(60.0).times:.1f}" == "14.5"


def test_the_condensing_gives_the_same_everywhere_and_the_lead_grows_with_the_end():
    grams = [gram_figures(float(end)) for end in range(0, 91)]
    assert {g.latent_j for g in grams} == {2257.0}
    assert all(a.times < b.times for a, b in itertools.pairwise(grams))
    # Near 100 °C the water has hardly anything left, the steam still a lot.
    assert grams[-1].water_j < 0.02 * grams[-1].steam_j


def test_a_jug_of_milk_takes_17_g_of_steam_or_more_boiling_water_than_milk():
    assert f"{MILK.heat_kj:.1f} {MILK.steam_g:.1f} {100 * MILK.steam_share:.1f}" == "41.5 17.1 8.6"
    assert f"{MILK.water_g:.0f} {MILK.cold_c:.1f}" == "248 13.2"
    assert MILK.water_g > 200 and MILK.water_g / (200 + MILK.water_g) > 0.5
    # So for milk from 5 to 60 °C, as the sentence says; not for every jug.
    assert (JUG.start_c, JUG.goal_c) == (5, 60)
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["steamburn"]["sweet"]["milk"]
    assert "von 5 auf 60 °C" in text.replace("\u00a0", " ")
    lukewarm = figures(Setup(scene="milk", start_c=8.0, goal_c=50.0))
    assert lukewarm.water_g / (200 + lukewarm.water_g) < 0.5
    # The steam's share goes by the gram's ratio at the milk's end.
    assert MILK.water_g / MILK.steam_g == pytest.approx(gram_figures(60.0).times)


def test_with_a_tenth_of_droplets_it_takes_18_9_g():
    assert f"{figures(Setup(scene='milk', dry=0.9)).steam_g:.1f}" == "18.9"


def test_the_coffee_school_weighed_17_g_and_the_model_gives_19_per_cent_more():
    added = WEIGHED_G[1] - WEIGHED_G[0]
    assert added == 17
    assert f"{MACHINE.steam_g:.1f} {100 * (MACHINE.steam_g / added - 1):.0f}" == "20.2 19"
    # Between that device's 6.8 % and the 10 to 12 % of usual machines.
    assert f"{100 * MACHINE.steam_share:.1f}" == "8.1"
    assert added / WEIGHED_G[0] < MACHINE.steam_share < USUAL[0] < USUAL[1]


def test_the_steps_worked_by_hand_are_the_engine_s():
    assert f"{4.184 * 65:.0f} {(2257 + 272) / 272:.2f} {SKIN.times:.2f}" == "272 9.30 9.30"
    assert f"{1000 * MILK.heat_kj:.0f} {2257 + 4.184 * 40:.1f} {4.184 * 40:.2f}" == "41470 2424.4 167.36"
    assert f"{41470 / 2424.4:.1f} {41470 / 167.36:.1f}" == "17.1 247.8"


def test_the_milk_takes_up_what_comes_in():
    for grams, latent, end in (
        (MILK.steam_g, 2257.0, 60.0),
        (MILK.water_g, 0.0, 60.0),
        (MILK.steam_g, 0.0, MILK.cold_c),
    ):
        given = grams * (latent + 4.184 * (100 - end))
        assert given == pytest.approx(200 * 3.77 * (end - 5), rel=1e-12)


@pytest.mark.parametrize("end", [0.0, 35.0, 90.0])
def test_the_steam_stays_at_100_c_until_all_of_it_is_water(end):
    run = [moment(Setup(end_c=end), i / 1000) for i in range(1001)]
    phases = [phase for phase, _ in itertools.groupby(m.phase for m in run)]
    assert phases == ["ready", "both", "condensing", "cooling", "done"]
    assert all(m.steam_c == 100 for m in run if m.condensed < 1)
    # The boiling water is through before a fifth of the steam has condensed.
    through = next(m for m in run if m.phase == "condensing")
    assert through.condensed < 0.2 and through.water_c == pytest.approx(end)
    assert run[-1].steam_c == pytest.approx(end) and run[-1].water_c == pytest.approx(end)


def test_both_jugs_take_in_the_same_until_the_steam_s_is_warm():
    run = [moment(JUG, i / 1000) for i in range(1001)]
    phases = [phase for phase, _ in itertools.groupby(m.phase for m in run)]
    assert phases == ["ready", "both", "pouring", "done"]
    assert all(m.steam == pytest.approx(m.water) for m in run if m.phase == "both")
    turn = next(m for m in run if m.phase == "pouring")
    assert turn.steam_c == pytest.approx(60) and turn.water_c == pytest.approx(MILK.cold_c)
    assert run[-1].steam_c == pytest.approx(60) and run[-1].water_c == pytest.approx(60)
    assert run[-1].water == pytest.approx(MILK.water_g)


def test_at_every_corner_the_boiling_water_lags_behind_the_steam():
    for milk, start, goal, dry in itertools.product(MILK_G, START_C, GOAL_C, DRY):
        shown = figures(Setup("milk", 0.0, milk, start, goal, dry))
        assert start < shown.cold_c < goal and shown.steam_g < shown.water_g / 4


@pytest.mark.parametrize(
    "change",
    [
        {"scene": "tea"},
        {"end_c": -1.0},
        {"end_c": 91.0},
        {"milk_g": 99.0},
        {"milk_g": 401.0},
        {"start_c": 1.0},
        {"start_c": 21.0},
        {"goal_c": 39.0},
        {"goal_c": 76.0},
        {"dry": 0.69},
        {"dry": 1.01},
        {"end_c": math.nan},
    ],
)
def test_a_setting_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        Setup(**change)


def test_an_end_or_a_moment_out_of_bounds_is_refused():
    for end in (END_C[0] - 1, END_C[1] + 1, math.nan):
        with pytest.raises(ValueError):
            gram_figures(end)
    for progress in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError):
            moment(JUG, progress)


def test_every_check_case_holds():
    held = {r.key: r for r in results("steamburn")}
    assert set(held) == {"five", "table", "machine", "skin", "jug", "pour"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert held["five"].deviation < 0.001 and f"{held['five'].expected:.1f}" == "5.4"
    assert f"{held['table'].expected:.0f} {held['machine'].expected:.0f}" == "2528 17"
    assert f"{held['skin'].expected:.1f} {held['jug'].expected:.1f} {held['pour'].expected:.0f}" == "9.3 17.1 248"
