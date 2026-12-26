"""Rolling, not sliding (``ball_bearing.py``): the page's start, the rolling without slipping, the hub that turns, who carries the
load and how much, the coasting, how many balls fit, every figure the page's text states, the refusals, and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ball_bearing as e

pytestmark = pytest.mark.unit

PAGE = e.Bearing()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ballbearing"
#: NASA/TM-2012-217115, table I: number of balls, load distribution factor Q.
TABLE_I = {5: 1.106, 6: 1.354, 7: 1.614, 8: 1.841, 9: 2.052, 10: 2.284}


def test_the_page_s_start_is_a_6205_whose_balls_make_two_fifths_of_a_turn():
    assert (PAGE.driven, PAGE.ball_mm, PAGE.balls, PAGE.mass_kg, PAGE.turns_min) == ("inner", 7.94, 9, 100.0, 300.0)
    assert f"{e.PITCH_MM:.1f} {2 * e.SHAFT_MM:.0f} {200 * e.WHEEL_M:.0f}" == "39.0 25 40"
    f = e.figures(PAGE)
    assert f"{f.cage_ratio:.3f} {f.cage_ratio:.2f} {f.ball_ratio:.2f}" == "0.398 0.40 2.36"
    assert f"{f.cage_min:.0f} {f.ball_min:.0f} {f.passes_hz:.1f}" == "119 707 17.9"
    assert f"{f.weight_n:.0f} {f.heaviest_n:.0f} {f.carrying}" == "981 478 5"
    assert 0.45 < f.heaviest_n / f.weight_n < 0.5


@pytest.mark.parametrize("driven", ["inner", "outer"])
@pytest.mark.parametrize("ball_mm", [3.0, 7.94, 12.0])
def test_where_a_ball_touches_a_ring_both_go_equally_fast(driven: e.Driven, ball_mm: float):
    f = e.figures(e.Bearing(driven, ball_mm, 5))
    inner, outer = (1.0, 0.0) if driven == "inner" else (0.0, 1.0)
    # In turns per turn of the driven ring, clockwise plus; a ball turns against the inner ring's way, seen from the cage.
    own = f.cage_ratio + (-f.ball_ratio if driven == "inner" else f.ball_ratio)
    middle = f.cage_ratio * e.PITCH_MM
    assert middle + own * ball_mm == pytest.approx(outer * (e.PITCH_MM + ball_mm), abs=1e-9)
    assert middle - own * ball_mm == pytest.approx(inner * (e.PITCH_MM - ball_mm), abs=1e-9)
    # The middle is half as fast as the ring that turns.
    assert middle == pytest.approx((inner * (e.PITCH_MM - ball_mm) + outer * (e.PITCH_MM + ball_mm)) / 2)


def test_with_the_hub_turning_it_is_more_than_half_and_the_two_make_one():
    shaft, hub = e.figures(PAGE), e.figures(replace(PAGE, driven="outer"))
    assert f"{hub.cage_ratio:.3f}" == "0.602" and shaft.cage_ratio + hub.cage_ratio == pytest.approx(1)
    assert hub.ball_ratio == shaft.ball_ratio
    # At both ends of the slider the shaft's balls stay under a half, the hub's over it, and small balls come closest and turn most.
    ratios = [e.figures(replace(PAGE, ball_mm=mm)) for mm in (3.0, 7.94, 12.0)]
    assert 0.5 > ratios[0].cage_ratio > ratios[1].cage_ratio > ratios[2].cage_ratio
    assert ratios[0].ball_ratio > ratios[1].ball_ratio > ratios[2].ball_ratio


@pytest.mark.parametrize(("balls", "factor"), TABLE_I.items())
def test_the_heaviest_ball_carries_what_nasa_s_table_says(balls: int, factor: float):
    f = e.figures(replace(PAGE, balls=balls))
    assert f.weight_n / f.heaviest_n == pytest.approx(factor, abs=6e-4)
    assert f.carrying == 1 + 2 * ((balls - 1) // 4)


@pytest.mark.parametrize("balls", range(5, 16))
def test_the_balls_hold_the_weight_wherever_they_are(balls: int):
    bearing = replace(PAGE, balls=balls)
    most = 0.0
    for deg in range(0, 360, 7):
        loads = e.ball_loads(bearing, deg)
        angles = [math.radians(deg + 360 * k / balls) for k in range(balls)]
        assert sum(q * math.cos(a) for q, a in zip(loads, angles, strict=True)) == pytest.approx(981)
        assert all(q == 0 for q, a in zip(loads, angles, strict=True) if math.cos(a) < 0)
        most = max(most, *loads)
    if balls == 9:
        # "Up to": in between, no ball carries more.
        assert most <= e.figures(bearing).heaviest_n * (1 + 1e-9)


def test_the_wheel_coasts_an_hour_on_balls_and_the_mass_cancels():
    f = e.figures(PAGE)
    assert f"{f.rolling_s / 60:.0f} {f.oiled_s:.0f} {f.dry_s:.0f}" == "57 171 17"
    assert (e.ROLLING, e.OILED, e.DRY) == (0.0015, 0.03, 0.3)
    assert f.rolling_s / f.oiled_s == pytest.approx(20) and f.rolling_s / f.dry_s == pytest.approx(200)
    heavy = e.figures(replace(PAGE, mass_kg=200.0))
    assert heavy.rolling_s == pytest.approx(f.rolling_s) and heavy.moment_nm == pytest.approx(2 * f.moment_nm)
    assert heavy.heaviest_n == pytest.approx(2 * f.heaviest_n)


def test_no_more_balls_than_find_room():
    assert [e.most_balls(mm) for mm in (3.0, 7.94, 10.0, 12.0)] == [16, 15, 12, 10]
    # Neighbours' middles are at least a ball apart.
    for mm in (8.0, 10.0, 12.0):
        n = e.most_balls(mm)
        assert e.PITCH_MM * math.sin(math.pi / n) >= mm > e.PITCH_MM * math.sin(math.pi / (n + 1))
    # The thickest balls still leave the inner ring wider than its bore.
    assert e.PITCH_MM - e.BALL_MM[1] > 2 * e.SHAFT_MM


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"driven": "both"}, "inner or the outer"),
        ({"ball_mm": 2.9}, "3 to 12 mm"),
        ({"balls": 4}, "5 to 16 balls"),
        ({"balls": 9.5}, "whole number"),
        ({"ball_mm": 12.0, "balls": 11}, "do not fit"),
        ({"mass_kg": math.nan}, "50 to 200 kg"),
        ({"turns_min": 601.0}, "30 to 600 times"),
    ],
)
def test_it_refuses_bearings_outside_the_bounds(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_cage_turns_less_than_half_with_the_shaft_and_more_with_the_hub_at_every_setting():
    for mm in (3.0, 7.94, 12.0):
        shaft = replace(PAGE, ball_mm=mm, balls=5)
        assert e.figures(shaft).cage_ratio < 0.5 < e.figures(replace(shaft, driven="outer")).cage_ratio


def test_every_check_holds_and_the_words_say_what_the_page_gets():
    held = {r.key: r for r in results("ballbearing")}
    assert list(held) == ["cage", "spin", "passes", "hub", "heaviest", "coast"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    says = {"passes": "35.848", "hub": "0.628", "heaviest": "956", "coast": "6832"}
    for key, text in says.items():
        digits = len(text.partition(".")[2])
        assert f"{held[key].measured:.{digits}f}" == text, key
    assert f"{200 * e.GRAVITY_M_S2:.0f} {200 * e.GRAVITY_M_S2 / 9:.0f}" == "1962 218"
    # The derived case's step.
    momentum = 0.5 * 100 * e.WHEEL_M**2 * 2 * math.pi * 10
    assert f"{momentum:.1f} {e.figures(PAGE).moment_nm:.4f}" == "125.7 0.0184"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_page_s_figures_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["ballbearing"]
    text = json.dumps([words["sweet"], words["model"], words["computed"]], ensure_ascii=False)
    if code in {"es", "fr", "it", "hu"}:
        text = text.replace(",", ".")
    figures = "0.398 0.602 2.36 981 478 90° 0.0015 0.03 0.3 300 57 171 17 25 7.94 39.0 0.5 20 200"
    for figure in figures.split():
        assert figure in text, figure
