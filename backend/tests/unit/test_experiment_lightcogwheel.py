"""The cogwheel that times light (the page ``lightcogwheel``): every figure the page's prose states, the brightness against a count of its own,
and the light under way against a clock."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import lightcogwheel as checks
from staunlabor.domain.experiments import fizeau_wheel as engine

PAGE = engine.Setup()
FIZEAU = replace(PAGE, turns=12.6)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lightcogwheel"
VACUUM_KM_S = 299_792.458
#: Fizeau's mean of 28 observations, leagues a second, 25 of them to a degree of the Earth's 40 000 km (Comptes rendus 29, 1849).
LEAGUES, LEAGUE_KM = 70_948, 40_000 / 360 / 25
#: Cornu's last result, km/s, and the highest darkness he watched (Wikipedia, after Lauginie 2004 and Cornu 1876).
CORNU_KM_S, CORNU_ORDER = 300_400, 21


def test_the_light_needs_as_long_as_the_wheel_from_gap_to_tooth():
    assert (PAGE.turns, PAGE.distance_km, PAGE.teeth) == (6.0, 8.633, 720)
    f = engine.figures(PAGE)
    assert f"{f.travel_us:.0f} {f.travel_us:.2f}" == "58 57.61"
    assert f"{engine.figures(replace(PAGE, turns=12.0)).tooth_us:.0f}" == "58"
    dark = engine.figures(replace(PAGE, turns=f.first_dark))
    assert dark.tooth_us == pytest.approx(dark.travel_us, rel=1e-12)
    assert dark.brightness_pct == pytest.approx(0, abs=1e-9)
    assert dark.reading_km_s == pytest.approx(engine.AIR_KM_S, rel=1e-12)


def test_the_first_darkness_today_and_fizeaus():
    f = engine.figures(FIZEAU)
    assert f"{f.first_dark:.2f}" == "12.05"
    assert f"{f.reading_km_s:.0f} {f.error_pct:.1f} {f.brightness_pct:.1f}" == "313274 4.5 4.5"
    # Just within what the page takes for dark: the assumption is made for that.
    assert f.brightness_pct < engine.DARK_PCT == 5
    assert f"{LEAGUES * LEAGUE_KM / 100:.0f}" == "3153"
    # His mean, beyond the 12.6 he gives as "about": 12.68 turns.
    assert f"{LEAGUES * LEAGUE_KM / (4 * 720 * 8.633):.2f}" == "12.68"
    # Twice the turns: bright again, 91 per cent; three times: the second darkness, not quite.
    assert engine.figures(replace(PAGE, turns=25.2)).brightness_pct > 90
    assert engine.figures(replace(PAGE, turns=37.8)).order == 2


def test_light_in_air_and_in_empty_space():
    assert f"{VACUUM_KM_S:.0f} {engine.AIR_KM_S:.0f}" == "299792 299704"
    assert 85 < VACUUM_KM_S - engine.AIR_KM_S < 90
    assert f"{100 * (1 - engine.AIR_KM_S / VACUUM_KM_S):.2f}" == "0.03"
    # Against either, Fizeau's 12.6 turns are 4.5 per cent off.
    assert f"{100 * (313_274.304 / VACUUM_KM_S - 1):.1f}" == "4.5"


def test_a_later_darkness_forgives_more():
    first = engine.figures(PAGE)
    second = engine.figures(replace(PAGE, turns=3 * first.first_dark))
    assert f"{3 * first.first_dark:.1f} {second.order} {first.blur_pct:.1f} {second.blur_pct:.1f}" == "36.2 2 5.0 1.7"
    assert 3 * first.first_dark < engine.FIZEAU_MOST == 41 < 5 * first.first_dark
    for order in (1, 2, 4):
        odd = 2 * order - 1
        middle = replace(PAGE, turns=odd * first.first_dark)
        blur = engine.figures(middle).blur_pct
        for side in (-1, 1):
            # At the edge of the dark range the reading is off by the leeway, no more.
            edge = engine.figures(replace(PAGE, turns=middle.turns * (1 + side * blur / 100)))
            assert edge.order == order
            assert edge.brightness_pct == pytest.approx(engine.DARK_PCT, rel=1e-9)
            assert edge.error_pct == pytest.approx(side * blur, rel=1e-9)
    assert f"{100 * (CORNU_KM_S / VACUUM_KM_S - 1):.1f}" == "0.2"
    assert engine.DARK_PCT / (2 * CORNU_ORDER - 1) < 0.2


def test_the_brightness_against_a_count_of_flashes():
    def counted(s: engine.Setup) -> float:
        moved = 2 * s.distance_km / engine.AIR_KM_S * s.teeth * s.turns
        n = 5000
        return 100 * sum(((k + 0.5) / n / 2 + moved) % 1 < 0.5 for k in range(n)) / n

    for turns in (1.0, 6.0, 12.6, 20.0, 25.2, 36.2, 41.0, 90.0):
        s = replace(PAGE, turns=turns)
        assert engine.figures(s).brightness_pct == pytest.approx(counted(s), abs=0.03)
    assert f"{engine.figures(PAGE).brightness_pct:.1f}" == "50.2"


def test_a_short_way_or_few_teeth_never_go_dark_on_the_slider():
    near = engine.figures(replace(PAGE, distance_km=1.0, turns=90.0))
    assert near.first_dark > engine.TURNS[1] and near.brightness_pct > engine.DARK_PCT and near.order == 1
    assert len(engine.corners(replace(PAGE, distance_km=1.0))) == 2


def test_the_zigzag_runs_through_every_brightness():
    zigzag = engine.corners(PAGE)
    assert (zigzag[0].turns, zigzag[0].brightness_pct) == (0, 100)
    assert zigzag[-1].turns == engine.TURNS[1]
    for a, b in pairwise(zigzag):
        middle = (a.turns + b.turns) / 2
        if middle >= engine.TURNS[0]:
            pct = engine.figures(replace(PAGE, turns=middle)).brightness_pct
            assert pct == pytest.approx((a.brightness_pct + b.brightness_pct) / 2, abs=1e-9)


@pytest.mark.parametrize("wheel", [(6.0, 8.633, 720), (12.6, 8.633, 720), (41.0, 8.633, 720), (90.0, 25.0, 1000)])
def test_the_light_under_way_is_what_left_through_a_gap(wheel):
    s = engine.Setup(*wheel)
    moved = engine.figures(s).widths / 2
    for passed in (0.0, 0.3, 3.3, 7.8, 20.1):
        now = engine.film(s, passed)
        for i in range(200):
            place = (i + 0.5) / 200
            # Light at this place left the wheel so many gaps ago, on its way out and on its way back.
            for stretches, ago in ((now.out, place / 2 * moved), (now.back, (1 - place / 2) * moved)):
                there = any(from_ <= place <= to for from_, to in stretches)
                left = (passed - ago) % 1
                if min(left, abs(left - 0.5), 1 - left) > 1e-9:
                    assert there == (left < 0.5)
    # What passes the wheel again, taken over many moments, is half the brightness: the wheel is open half of the time.
    seen = sum(engine.film(s, (k + 0.5) / 2000).seen for k in range(2000)) / 2000
    assert seen == pytest.approx(engine.figures(s).brightness_pct / 200, abs=0.001)


def test_what_the_check_cases_say_in_words():
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    spelt = {c.key: round(c.measured(), 2) for c in checks.CASES}
    assert spelt == {
        "product": 313_274.3,
        "error": 4.53,
        "first": 12.05,
        "marseille": 85.9,
        "travel": 57.61,
        "counted": 50.22,
    }
    assert f"{100 * (12.6 / spelt['first'] - 1):.1f}" == "4.6"


def test_the_figures_stand_in_the_text():
    text = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["lightcogwheel"]
    said = {
        ("at", "light"): ("8.6 km",),
        # Wikipedia: "just less than 41 revolutions per second"; Suresnes and Montmartre are Fizeau's own.
        ("play", "turns_hint"): ("knapp 41",),
        ("play", "distance_hint"): ("8.633 km",),
        ("play", "teeth_hint"): ("720",),
        ("play", "chart_caption"): ("5 %", "Annahme"),
        ("model", "intro"): ("58 Millionstelsekunden", "720", "12 Umdrehungen"),
        ("model", "history"): ("12.6", "313 274 km/s", "28 Beobachtungen", "315 300 km/s", "299 792 km/s", "90 km/s"),
        ("computed", "left_out"): ("0.03 %",),
        ("sweet", "fizeau"): ("12.05", "12.6", "4.5 %", "unsere Annahme"),
        ("sweet", "later"): ("5 %", "36.2", "1.7 %", "in diesem Modell"),
        ("sweet", "cornu"): ("1872 bis 1876", "21.", "300 400 km/s", "0.2 %"),
    }
    for (part, key), figures in said.items():
        words = text[part][key].replace("\u00a0", " ")
        for figure in figures:
            assert figure in words, (part, key, figure)


@pytest.mark.parametrize(
    "wrong",
    [
        {"turns": 0.9},
        {"turns": 90.1},
        {"turns": math.nan},
        {"distance_km": 0.9},
        {"distance_km": 25.1},
        {"teeth": 99},
        {"teeth": 1001},
        {"teeth": 720.5},
    ],
)
def test_what_is_no_wheel_is_refused(wrong):
    with pytest.raises(ValueError):
        replace(PAGE, **wrong)


@pytest.mark.parametrize("passed", [-0.1, math.nan, math.inf])
def test_the_gaps_gone_by_are_a_number(passed):
    with pytest.raises(ValueError):
        engine.film(PAGE, passed)
