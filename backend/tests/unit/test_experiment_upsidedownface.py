"""The face with its eyes and mouth turned over (the page ``upsidedownface``): the figures its texts state, the late hand worked
out step by step, the standard error against the textbook's, the guessing against a count of pairs, the refusals and the check
cases."""

import json
import statistics
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import thatcher_effect as engine
from staunlabor.domain.experiments.thatcher_effect import Turning, figures, parts_deg, read_marks, told_apart

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/upsidedownface"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Turning()


def test_the_page_starts_at_the_measured_middle_and_overlap() -> None:
    assert sum(engine.TIPPING_2000_DEG) / 2 == PAGE.centre_deg == 97
    assert PAGE.overlap_deg == engine.OVERLAP_2000_DEG == 15
    assert (PAGE.speed_deg_s, PAGE.delay_s) == (12, 0.4)
    assert (engine.TIPPING_2000_DEG, engine.TIPPING_2003_DEG) == ((94, 100), 72)


def test_the_face_tips_at_89_5_on_the_way_up_and_at_104_5_on_the_way_back() -> None:
    shown = figures(PAGE)
    assert (shown.tips_toward_deg, shown.tips_away_deg) == (89.5, 104.5)
    assert shown.sweep_s == 15


def test_a_late_hand_spreads_the_marks_and_leaves_their_middle() -> None:
    """The turning walked in steps of a millisecond, the hand 0.4 s after the tipping."""
    shown = figures(PAGE)
    for way, tips, marked in (
        (-1, shown.tips_toward_deg, shown.marked_toward_deg),
        (1, shown.tips_away_deg, shown.marked_away_deg),
    ):
        angle, late = 90.0 - way * 90, None
        for _ in range(15000):
            angle += way * PAGE.speed_deg_s / 1000
            if late is None and way * (angle - tips) >= 0:
                late = 400
            elif late:
                late -= 1
                if late == 0:
                    break
        assert angle == pytest.approx(marked, abs=0.02)
    assert (shown.marked_toward_deg, shown.marked_away_deg) == pytest.approx((84.7, 109.3))
    assert (shown.marked_overlap_deg, shown.hand_deg) == pytest.approx((24.6, 9.6))
    assert (shown.marked_toward_deg + shown.marked_away_deg) / 2 == pytest.approx(97)


def test_an_overlap_can_be_the_hand_s_alone() -> None:
    shown = figures(replace(PAGE, overlap_deg=0.0))
    assert shown.tips_toward_deg == shown.tips_away_deg == 97
    assert shown.marked_overlap_deg == pytest.approx(9.6) == shown.hand_deg
    assert figures(replace(PAGE, delay_s=0.0)).hand_deg == 0


def test_half_the_speed_halves_the_hand_s_part() -> None:
    assert figures(replace(PAGE, speed_deg_s=6.0)).hand_deg == pytest.approx(4.8)


def test_every_setting_keeps_the_marks_on_the_half_turn() -> None:
    for centre in (60.0, 120.0):
        shown = figures(Turning(centre, 40.0, 30.0, 1.0))
        assert 10 <= shown.marked_toward_deg < shown.marked_away_deg <= 170


def test_upside_down_the_turned_parts_are_the_upright_ones() -> None:
    assert (parts_deg(0), parts_deg(90), parts_deg(180)) == (180, 90, 0)
    # From 90° on the eyes and the mouth stand nearer to upright than the face.
    assert all((parts_deg(a) < a) == (a > 90) for a in range(181))


def test_marks_are_read_as_two_means_and_their_error() -> None:
    toward, away = (80.0, 84.0, 91.0), (99.0, 104.0, 108.0, 101.0)
    found = read_marks(toward, away)
    assert (found.toward_deg, found.away_deg) == (statistics.mean(toward), statistics.mean(away))
    assert found.centre_deg == pytest.approx((85 + 103) / 2)
    assert found.overlap_deg == pytest.approx(18)
    error = (statistics.variance(toward) / 3 + statistics.variance(away) / 4) ** 0.5
    assert found.error_deg == pytest.approx(error)


def test_fewer_than_three_marks_a_way_give_no_error() -> None:
    assert engine.FEWEST == 3
    assert read_marks((80.0, 81.0), (100.0, 101.0, 102.0)).error_deg is None
    assert read_marks((100.0,), (80.0,)).overlap_deg == -20


def test_upside_down_nine_changed_pairs_of_a_hundred_were_told_apart_upright_83() -> None:
    whole, eyes, mouth = engine.RIGHT_2014_PCT
    assert (whole, eyes, mouth) == ((83.7, 94.6, 14.8, 93.4), (87.2, 95.4, 40.1, 87.7), (87.2, 93.5, 47.9, 94.5))
    told = [(round(told_apart(a, b)), round(told_apart(c, d))) for a, b, c, d in engine.RIGHT_2014_PCT]
    assert told == [(83, 9), (87, 32), (86, 45)]


def test_guessing_is_taken_out_as_a_count_of_pairs_says() -> None:
    # 1000 changed pairs, 400 of them seen; of the other 600 a tenth is called different all the same.
    assert told_apart(100 * (400 + 60) / 1000, 90) == pytest.approx(40)
    assert told_apart(6.6, 93.4) == pytest.approx(0)


def test_upside_down_two_right_answers_in_five_are_false_hits() -> None:
    changed, same = engine.RIGHT_2014_PCT[0][2:]
    told = told_apart(changed, same)
    false = (100 - told) * (100 - same) / 100
    assert told + false == pytest.approx(changed)
    assert false / changed == pytest.approx(2 / 5, abs=0.01)


def test_what_makes_no_sense_is_refused() -> None:
    for field, values in {
        "centre_deg": (59.0, 121.0, float("nan")),
        "overlap_deg": (-1.0, 41.0),
        "speed_deg_s": (3.0, 31.0),
        "delay_s": (-0.1, 1.1),
    }.items():
        for value in values:
            with pytest.raises(ValueError):
                replace(PAGE, **{field: value})
    with pytest.raises(ValueError, match="from upright"):
        parts_deg(181)
    for toward, away in (((), (90.0,)), ((90.0,), ())):
        with pytest.raises(ValueError, match="on each way"):
            read_marks(toward, away)
    with pytest.raises(ValueError, match="0 to 180"):
        read_marks((90.0,), (200.0,))
    for changed, same in ((101.0, 90.0), (50.0, 0.0), (50.0, 101.0)):
        with pytest.raises(ValueError, match="per cent"):
            told_apart(changed, same)


def test_the_check_cases_hold() -> None:
    found = {r.key: r for r in results("upsidedownface")}
    assert list(found) == ["apart", "toward", "hand", "middle", "upright", "inverted"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    values = {key: round(r.measured, 1) for key, r in found.items()}
    assert values == {"apart": 15, "toward": 89.5, "hand": 24.6, "middle": 97, "upright": 82.8, "inverted": 8.8}


@pytest.mark.parametrize("code", CODES)
def test_the_texts_carry_these_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["upsidedownface"]
    comma = "." if code in ("de-CH", "en", "zh") else ","
    for figure in ("94", "100", "72", "18", "15", "83", "9", "1980"):
        assert figure in json.dumps(words["model"]) + json.dumps(words["sweet"]), figure
    for figure in ("89.5", "104.5", "24.6", "9.6"):
        assert figure.replace(".", comma) in words["model"]["late"] + words["model"]["ways"], figure
