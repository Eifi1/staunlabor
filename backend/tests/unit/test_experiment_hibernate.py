"""The winter on a low flame (``hibernate``): the engine against what the page says.

The marmot awake and in torpor; what a waking costs; the four winters; the cooling and the winter's bookkeeping worked out by another
way; a burrow warm and cold; what is no burrow; the check cases; and that all seven languages name the page's figures.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hibernate_figures, hibernate_moment, hibernation

PAGE = hibernation.Den()
#: The weights of grown wild alpine marmots before and after the winter, g (Arnold and others 2011).
AUTUMN_G, SPRING_G = 4466.0, 2915.0
#: What alpine marmots lost in the laboratory, g a day, and how much of the time they were in torpor (Armitage and others 2003).
LAB_G_D, LAB_TORPID = 8.56, 0.628
#: Yellow-bellied marmots, % of the hibernation's energy: awake or waking, young and grown ones at 6 and 10 °C together; and
#: in torpor, grown ones only (Armitage and others 2003, § 3.7).
ACTIVE_PCT, GROWN_TORPOR_PCT = 69.4, 36.4
#: Alpine marmots: how far they lower their metabolism in deep torpor ("by ~ 95%", citing Ortmann and Heldmaier 2000), and
#: for how many months they hibernate (Ruf and others 2022, https://doi.org/10.1007/s00360-022-01466-1).
THROTTLED, HIBERNATION_MONTHS = 0.95, (6, 7)


def test_awake_a_marmot_burns_sixteen_times_as_much_as_in_torpor():
    f = hibernate_figures(PAGE)
    assert (f"{f.awake_g_d:.1f}", f"{f.torpid_g_d:.1f}") == ("11.9", "0.7")
    assert round(f.awake_g_d / f.torpid_g_d) == 16
    assert f"{f.coldest_c - PAGE.burrow_c:.1f}" == "1.8"
    assert hibernation.AWAKE_C - PAGE.burrow_c == 29


def test_awake_all_winter_the_fat_is_gone_before_spring():
    f = hibernate_figures(hibernation.WINTERS["awake"])
    assert math.floor(f.lasts_d) == 160 and f.verdict == "short"
    assert PAGE.fat_g == AUTUMN_G - SPRING_G == 1551
    # Day by day, the marmot a little lighter each time.
    mass, day = AUTUMN_G, 0
    while mass > SPRING_G:
        mass -= mass * 7.65 * 29 * 24 / 2e6
        day += 1
    assert day == pytest.approx(f.lasts_d, abs=1)


def test_one_waking_costs_as_much_as_weeks_of_torpor():
    f = hibernate_figures(PAGE)
    assert (f"{f.waking_g:.0f}", f"{f.waking_days:.0f}", f"{100 * f.waking_share:.0f}") == ("26", "36", "77")
    assert round(f.cycle_d) == 12
    assert (f"{f.burnt_g:.0f}", f"{f.unbroken_g:.0f}") == ("517", "143")
    assert f.verdict == "spring"


def test_warming_up_costs_mostly_the_heat_the_body_stores_and_a_little_less_than_staying_awake():
    f = hibernate_figures(PAGE)
    awake = f.awake_g_d * PAGE.awake_h / 24
    warming = f.waking_g - awake
    stored = 3.5 * 4.466 * (34 - f.coldest_c) / 37
    assert 0.9 < stored / warming < 1
    assert 1 < awake / warming < 1.2


def test_a_slow_warming_up_costs_a_twentieth_more_a_round(monkeypatch: pytest.MonkeyPatch):
    f = hibernate_figures(PAGE)
    hours = (34 - f.coldest_c) / hibernation.WARMING_C_H
    assert 3 < hours < 3.5
    fast = f.waking_g / f.waking_share
    monkeypatch.setattr(hibernation, "WARMING_C_H", (34 - f.coldest_c) / 10)
    slow = hibernate_figures(PAGE)
    assert slow.waking_g / slow.waking_share / fast == pytest.approx(1.05, abs=0.005)


def test_the_real_winter_costs_three_times_the_quiet_one_and_more_than_the_restless_one():
    assert round(PAGE.fat_g / hibernate_figures(PAGE).burnt_g) == 3
    den = hibernation.WINTERS["restless"]
    f = hibernate_figures(den)
    assert den.torpor_d / f.cycle_d == pytest.approx(LAB_TORPID, abs=0.002)
    assert f"{f.burnt_g / hibernation.WINTER_D:.1f}" == "5.0" and LAB_G_D > 5.0


def test_the_body_cools_to_a_third_of_the_gap_in_a_day():
    assert f"{hibernation.TAU_H:.1f}" == "24.7" and round(100 / math.e) == 37
    # Newton's law in steps of a minute, with the small flame burning: a millilitre of oxygen is 18.5 J.
    body = 34.0
    for _ in range(24 * 60):
        body += (13.6 - 7.65 * (body - 5)) * 18.5 / 3500 / 60
    after = hibernate_moment(PAGE, 1.0)
    assert after.phase == "torpid" and f"{after.body_c:.1f}" == "17.1"
    assert after.body_c == pytest.approx(body, abs=0.01)


@pytest.mark.parametrize("den", [*hibernation.WINTERS.values(), hibernation.Den(2.0, 6.0, 60.0, 900.0)])
def test_the_burnt_fat_adds_up_to_what_the_body_loses_and_stores(den: hibernation.Den):
    """The heat's balance in steps of a hundredth of a day: what burns is what is lost to the burrow and what the body gains."""
    days = 40
    n = days * 100
    burnt = 0.0
    before = hibernate_moment(den, 0.0)
    for i in range(1, n + 1):
        now = hibernate_moment(den, days * i / n)
        gap = (before.body_c + now.body_c) / 2 - den.burrow_c
        burnt += 7.65 * gap * 0.24 / 2000 + 3.5 * (now.body_c - before.body_c) / 37
        assert now.burnt_g >= before.burnt_g
        before = now
    assert before.burnt_g == pytest.approx(4466 * -math.expm1(-burnt / 1000), rel=0.005)


def test_the_temperature_and_the_fat_never_jump():
    for den in hibernation.WINTERS.values():
        moments = [hibernate_moment(den, i / 200) for i in range(200 * 30)]
        for a, b in itertools.pairwise(moments):
            assert abs(b.body_c - a.body_c) < 1.1 and 0 <= b.burnt_g - a.burnt_g < 0.8


def test_in_torpor_the_flame_is_throttled_by_about_ninety_five_per_cent():
    awake = hibernation.CONDUCTANCE * (hibernation.AWAKE_C - PAGE.burrow_c)
    assert 1 - hibernation.TORPID / awake == pytest.approx(THROTTLED, abs=0.015)


def test_the_winter_chosen_is_as_long_as_the_sources_hibernation():
    shortest, longest = (months * 365.25 / 12 for months in HIBERNATION_MONTHS)
    assert hibernation.WINTER_D == 200 and shortest < hibernation.WINTER_D < longest


def test_the_model_s_wakings_take_more_than_the_grown_marmots_did():
    model = 100 * hibernate_figures(replace(PAGE, burrow_c=6.0)).waking_share
    grown = 100 - GROWN_TORPOR_PCT
    assert (f"{model:.0f}", f"{grown:.0f}") == ("76", "64") and grown < ACTIVE_PCT < model


def test_a_burrow_below_five_degrees_makes_the_torpor_dear():
    cold, mild = hibernate_figures(hibernation.WINTERS["cold"]), hibernate_figures(PAGE)
    assert f"{cold.torpid_g_d:.1f}" == "2.8" and 3.5 < cold.torpid_g_d / mild.torpid_g_d < 4
    for burrow in (5.0, 9.0, 15.0):
        assert hibernate_figures(replace(PAGE, burrow_c=burrow)).torpid_g_d == mild.torpid_g_d
    assert min(hibernate_figures(replace(PAGE, burrow_c=b / 2)).coldest_c for b in range(31)) > 6
    # In a mild burrow a warm marmot burns its basal rate, however little it loses.
    assert hibernate_figures(replace(PAGE, burrow_c=15.0)).awake_g_d == pytest.approx(190 * 24 * 4.466 / 2000)


def test_the_measured_bodies_are_a_little_warmer_than_the_model_s():
    assert f"{hibernate_figures(PAGE).coldest_c:.1f}" == "6.8"
    assert f"{hibernate_figures(replace(PAGE, burrow_c=15.0)).coldest_c:.1f}" == "16.8"


def test_the_fat_is_gone_on_the_day_it_says_at_every_end_of_the_sliders():
    for burrow in hibernation.BURROW_C:
        for torpor in hibernation.TORPOR_D:
            for awake in hibernation.AWAKE_H:
                for fat in hibernation.FAT_G:
                    den = hibernation.Den(burrow, torpor, awake, fat)
                    f = hibernate_figures(den)
                    assert hibernate_moment(den, f.lasts_d).burnt_g == pytest.approx(fat, rel=1e-6)
                    assert (f.verdict == "spring") == (f.burnt_g <= fat)
                    assert f.unbroken_g < f.burnt_g < 2200


@pytest.mark.parametrize(
    "change",
    [
        {"burrow_c": -0.1},
        {"burrow_c": 15.1},
        {"torpor_d": 2.9},
        {"torpor_d": math.nan},
        {"awake_h": 0.5},
        {"awake_h": math.inf},
        {"fat_g": 299.0},
        {"fat_g": 2001.0},
    ],
)
def test_what_is_no_winter_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError, match=r"burrow|torpor|awake|fat"):
        hibernation.Den(**change)


def test_a_day_before_the_winter_is_refused():
    with pytest.raises(ValueError, match="day"):
        hibernate_moment(PAGE, -1.0)


def test_the_checks_hold_and_read_as_their_words_say():
    rows = {r.key: r for r in results("hibernate")}
    assert list(rows) == ["body", "share", "saving", "cold", "cooling", "awake"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['body'].measured:.1f}" == "16.8"
    assert (f"{rows['share'].measured:.0f}", f"{rows['saving'].measured:.0f}") == ("76", "76")
    assert f"{rows['cold'].expected:.1f}" == "2.8" and f"{rows['cooling'].expected:.1f}" == "17.1"
    assert f"{rows['awake'].expected:.0f}" == "160"


def test_every_language_names_the_page_s_figures():
    folder = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hibernate"
    paths = sorted(folder.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        words = json.loads(path.read_text(encoding="utf8"))["experiments"]["hibernate"]
        comma = path.stem in ("es", "fr", "it", "hu")
        for key, figures in {
            ("sweet", "answer"): ("29", "11.9", "1.8", "0.7", "1551", "160", "200"),
            ("sweet", "waking"): ("34", "26", "36", "77", "143", "517"),
            ("sweet", "real"): ("4466", "2915", "1551", "8.56", "62.8", "5.0"),
            ("model", "throttle"): ("95", "2.8", "0.7"),
            ("model", "measured"): ("17.6", "16.8", "7.8", "6.8", "69.4", "64", "76"),
            ("computed", "cooling"): ("24.7", "37"),
            ("computed", "sources"): ("190", "8.1", "200"),
            ("play", "awake_hint"): ("53", "27.8"),
        }.items():
            text = words[key[0]][key[1]].replace("\u00a0", " ")
            for figure in figures:
                assert (figure.replace(".", ",") if comma else figure) in text, f"{path.stem} {key} {figure}"
