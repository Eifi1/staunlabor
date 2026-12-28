"""Two squares fill a third (the page ``pythagoras``): the figures its texts state, the water really poured, other shapes and other angles,
and the squares sheared into the big one."""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pythagoras_boxes as boxes
from staunlabor.domain.experiments import pythagoras_figures as figures
from staunlabor.domain.experiments import pythagoras_pour as pour
from staunlabor.domain.experiments import pythagoras_sheared as sheared
from staunlabor.domain.experiments.water_pythagoras import DEPTH_CM, PASSAGE_CM2, STEP_S, STRIP_CM, Setup

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/pythagoras"
#: Read in Wikipedia, used in the text only, years BC: when the tablet was written ("YBC 7289": "between 1800 and 1600 BC"); the end of the time
#: when the rule was in widespread use in Mesopotamia ("Pythagorean theorem": "20th to 16th centuries BC"); Pythagoras's birth, about; Euclid's
#: Elements ("Law of cosines": "compiled c. 300 BC").
TABLET_BC, RULE_UNTIL_BC, PYTHAGORAS_BC, EUCLID_BC = (1800, 1600), 1600, 570, 300
#: "More than a thousand years" as each language writes it.
THOUSAND = {
    "de-CH": "mehr als tausend Jahre vor Pythagoras",
    "en": "more than a thousand years before Pythagoras",
    "es": "más de mil años antes de Pitágoras",
    "fr": "plus de mille ans avant Pythagore",
    "it": "più di mille anni prima di Pitagora",
    "hu": "több mint ezer évvel Pitagorasz előtt",
    "zh": "在毕达哥拉斯之前一千多年",
}


def outline_area(outline):
    pairs = zip(outline, outline[1:] + outline[:1], strict=True)
    return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in pairs)) / 2


def poured(setup, turn=180.0, seconds=12.0):
    shown = figures(setup)
    return pour(setup, turn, (shown.a_l, shown.b_l, 0.0), seconds)


def test_with_a_right_angle_two_squares_are_as_large_as_the_third():
    shown = figures(Setup())
    assert (shown.c_cm, shown.area_a_cm2, shown.area_b_cm2, shown.area_c_cm2) == (50, 900, 1600, 2500)
    assert (shown.a_l, shown.b_l) == (pytest.approx(2.7), pytest.approx(4.8))
    assert shown.water_l == pytest.approx(7.5)
    assert shown.room_l == pytest.approx(7.5)
    assert shown.missing_l == 0
    assert shown.share_percent == 100


@pytest.mark.parametrize("shape", ["square", "triangle"])
@pytest.mark.parametrize(("a", "b"), [(20, 20), (20, 40), (40, 20), (23, 37), (40, 40)])
def test_it_comes_out_for_every_right_triangle_and_for_every_shape_that_is_the_same_on_all_sides(a, b, shape):
    shown = figures(Setup(a, b, 90, shape))
    assert shown.missing_l == 0
    assert shown.area_a_cm2 + shown.area_b_cm2 == pytest.approx(shown.area_c_cm2, rel=1e-12)


def test_without_the_right_angle_water_is_left_over_or_room_stays_empty():
    acute, obtuse, nearly = (figures(Setup(angle_deg=angle)) for angle in (60, 120, 89))
    assert acute.c_cm == pytest.approx(math.sqrt(1300))
    assert round(acute.c_cm, 2) == 36.06
    assert acute.missing_l == pytest.approx(-3.6)
    assert obtuse.missing_l == pytest.approx(3.6)
    assert round(nearly.missing_l, 2) == -0.13


def test_strips_of_one_height_are_always_too_much():
    assert STRIP_CM == 20
    assert figures(Setup(shape="strip")).missing_l == pytest.approx(-1.2)
    for a in range(20, 41, 5):
        for b in range(20, 41, 5):
            for angle in range(60, 121, 10):
                assert figures(Setup(a, b, angle, "strip")).missing_l < 0


def test_an_equilateral_triangle_is_0433_of_the_square_on_its_side():
    square, triangle = figures(Setup()), figures(Setup(shape="triangle"))
    assert triangle.area_c_cm2 / square.area_c_cm2 == pytest.approx(0.433, abs=5e-4)
    assert round(triangle.area_a_cm2 + triangle.area_b_cm2, 1) == 1082.5


@pytest.mark.parametrize("shape", ["square", "triangle", "strip"])
@pytest.mark.parametrize(("a", "b", "angle"), [(30, 40, 90), (40, 20, 60), (20, 40, 120)])
def test_the_boxes_stand_on_the_sides_with_their_areas_however_the_wheel_is_turned(a, b, angle, shape):
    setup = Setup(a, b, angle, shape)
    shown = figures(setup)
    for turn in (0, 71, 180, 304):
        on_a, on_b, on_c = boxes(setup, turn)
        found = [outline_area(box) for box in (on_a, on_b, on_c)]
        assert found == pytest.approx([shown.area_a_cm2, shown.area_b_cm2, shown.area_c_cm2])
        for one, other in ((on_a[1], on_b[0]), (on_b[1], on_c[0]), (on_c[1], on_a[0])):
            assert one == pytest.approx(other)


@pytest.mark.parametrize(("a", "b", "angle"), [(a, b, g) for a in (20, 40) for b in (20, 40) for g in (60, 90, 120)])
def test_the_passages_are_the_lowest_corners_of_the_small_boxes_when_the_third_is_below_and_the_highest_when_above(
    a, b, angle
):
    for shape in ("square", "triangle", "strip"):
        for turn, extreme, sign in ((180, min, 1), (0, max, -1)):
            on_a, on_b, on_c = boxes(Setup(a, b, angle, shape), turn)
            assert on_a[0][1] == pytest.approx(extreme(y for _, y in on_a), abs=1e-9)
            assert on_b[1][1] == pytest.approx(extreme(y for _, y in on_b), abs=1e-9)
            # And the third box begins there: its top edge below them, or its lower edge above.
            assert on_c[0][1] == pytest.approx(on_c[1][1], abs=1e-9)
            assert all(sign * (on_c[0][1] - y) >= -1e-9 for _, y in on_c)


def test_the_water_runs_over_and_back_and_none_is_lost():
    water = poured(Setup())
    assert (water.a_l, water.b_l) == (0, 0)
    assert water.c_l == pytest.approx(7.5)
    back = pour(Setup(), 360, (0.0, 0.0, water.c_l), 15)
    assert (back.a_l, back.b_l) == (pytest.approx(2.7), pytest.approx(4.8))
    assert back.c_l == pytest.approx(0, abs=1e-9)
    half_way = poured(Setup(), seconds=2)
    assert half_way.a_l + half_way.b_l + half_way.c_l == pytest.approx(7.5)
    assert half_way.from_b_l_s > half_way.from_a_l_s > 0


def test_a_full_third_box_leaves_the_rest_at_one_level_in_the_two_others():
    water = poured(Setup(angle_deg=60))
    assert water.c_l == pytest.approx(3.9)
    assert water.a_l + water.b_l == pytest.approx(3.6)
    # A little later nothing has changed: the two have evened out.
    later = pour(Setup(angle_deg=60), 180, (water.a_l, water.b_l, water.c_l), 3)
    assert later.a_l == pytest.approx(water.a_l, abs=1e-6)


def test_the_water_runs_as_fast_as_torricelli_says():
    shown = figures(Setup())
    one = poured(Setup(), seconds=STEP_S)
    # The box on b, full: its highest corner stands 24 + 32 cm above the passage, no water below.
    assert one.from_b_l_s == pytest.approx(PASSAGE_CM2 * math.sqrt(2 * 981 * 56) / 1000, rel=1e-6)
    assert (PASSAGE_CM2, DEPTH_CM, STEP_S) == (4, 3, 0.01)
    assert one.c_l < shown.room_l


def test_before_the_wheel_is_turned_nothing_runs():
    water = poured(Setup(), turn=0, seconds=1)
    assert (water.a_l, water.b_l, water.c_l) == (pytest.approx(2.7), pytest.approx(4.8), 0)
    assert (water.from_a_l_s, water.from_b_l_s) == (0, 0)


@pytest.mark.parametrize("stage", [0, 0.3, 1, 1.6, 2, 2.5, 3])
def test_a_shear_changes_no_area(stage):
    on_a, on_b = sheared(30, 40, stage)
    assert outline_area(on_a) == pytest.approx(900)
    assert outline_area(on_b) == pytest.approx(1600)


def test_the_squares_end_as_two_strips_of_18_and_32_cm_in_the_big_one():
    on_a, on_b = sheared(30, 40, 3)
    assert (min(x for x, _ in on_a), max(x for x, _ in on_a)) == (pytest.approx(32), pytest.approx(50))
    assert (min(x for x, _ in on_b), max(x for x, _ in on_b)) == (pytest.approx(0, abs=1e-9), pytest.approx(32))
    for strip in (on_a, on_b):
        heights = [y for _, y in strip]
        assert (min(heights), max(heights)) == (pytest.approx(-50), pytest.approx(0, abs=1e-9))
    assert 18 * 50 == 900
    assert 32 * 50 == 1600


@pytest.mark.parametrize("angle", [60, 89, 90, 91, 120])
def test_the_first_shear_gives_sides_as_long_as_c_at_the_right_angle_only(angle):
    a, b = 30.0, 40.0
    c = figures(Setup(a, b, angle)).c_cm
    # The upright side over the end of b: b over the cosine of the angle between b and c.
    upright = b / ((b * b + c * c - a * a) / (2 * b * c))
    assert (upright == pytest.approx(c)) is (angle == 90)


def test_the_tablet_s_diagonal_is_right_to_less_than_a_ten_thousandth():
    written = 42 + 25 / 60 + 35 / 3600
    assert round(written, 3) == 42.426
    assert abs(written / math.hypot(30, 30) - 1) < 1e-4


@pytest.mark.parametrize(
    "wrong",
    [{"a_cm": 19}, {"b_cm": 41}, {"angle_deg": 59}, {"angle_deg": 121}, {"a_cm": math.nan}],
)
def test_it_refuses_a_triangle_the_page_cannot_ask_for(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


def test_it_refuses_other_shapes_turns_and_waters():
    with pytest.raises(ValueError, match="squares, triangles or strips"):
        Setup(shape="star")
    with pytest.raises(ValueError, match="0 to 60 s"):
        pour(Setup(), 361, (1, 1, 0), 1)
    with pytest.raises(ValueError, match="naught or more"):
        pour(Setup(), 180, (-1, 1, 0), 1)
    with pytest.raises(ValueError, match="stages 0 to 3"):
        sheared(30, 40, 3.1)


def test_the_texts_state_these_figures():
    told = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["pythagoras"]
    model, sweet = told["model"], told["sweet"]
    assert "900\u00a0cm² and 1600\u00a0cm² make 2500\u00a0cm²" in model["theorem"]
    assert "2.7\u00a0L and 4.8\u00a0L make 7.5\u00a0L" in model["theorem"]
    assert "3.6\u00a0L" in model["cosines"]
    assert "0.13\u00a0L" in model["cosines"]
    assert "0.433" in model["similar"]
    assert "1.2\u00a0L" in model["strips"]
    assert "42.426" in model["history"]
    assert "18\u00a0cm and 32\u00a0cm" in sweet["strips"]
    assert "4\u00a0cm²" in told["computed"]["full"]


@pytest.mark.parametrize("code", THOUSAND)
def test_the_dates_are_the_sources_in_every_language(code):
    told = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["pythagoras"]
    history, strips = told["model"]["history"], told["sweet"]["strips"]
    assert RULE_UNTIL_BC - PYTHAGORAS_BC > 1000 and THOUSAND[code] in history
    assert all(str(year) in history for year in TABLET_BC)
    assert str(EUCLID_BC) in strips


def test_the_check_cases_hold():
    found = results("pythagoras")
    assert [r.key for r in found] == ["triple", "tablet", "acute", "triangles", "poured", "strips"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["poured", "strips"]
