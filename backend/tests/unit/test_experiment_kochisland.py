"""The island with an endless shore (the page ``kochisland``): the closed forms against the polygon as drawn, that no bump leaves the
circle, that the tip repeats itself under the lens, the plant's rule, the figures the texts state, the refusals and the check cases."""

import json
import math
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import kochisland as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import koch_snowflake as engine
from staunlabor.domain.experiments.koch_snowflake import Setup, figures, plant, side

CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/kochisland"
BENDS = (0.0, 10.0, 30.0, 45.0, 60.0, 67.0, 75.0)
#: The equator, km (Wikipedia, "Earth": 40,075.017), which the text's 71 steps are held to.
EQUATOR_KM = 40_075.0


def _shore(steps: int, bend: float, grown: float = 1.0) -> list[complex]:
    """The whole shore about the triangle's middle, mm, clockwise from the topmost tip; its last point is its first."""
    out = engine.SIDE_MM / math.sqrt(3)
    tips = [out * complex(math.sin(a), math.cos(a)) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3, 0)]
    one = [complex(*point) for point in side(steps, bend, grown)]
    return [a + (b - a) * z for a, b in pairwise(tips) for z in one]


@pytest.mark.parametrize("bend", BENDS)
def test_length_and_area_are_those_of_the_polygon_as_drawn(bend):
    for steps in range(6):
        shore = _shore(steps, bend)
        found = figures(Setup(steps, bend))
        assert sum(abs(b - a) for a, b in pairwise(shore)) == pytest.approx(found.edge_mm)
        # Clockwise, so the shoelace counts the area negative.
        assert -sum((a.conjugate() * b).imag for a, b in pairwise(shore)) / 2 == pytest.approx(found.area_mm2)
        assert 3 * (len(side(steps, bend, 1)) - 1) == found.pieces
        lengths = [abs(b - a) for a, b in pairwise(shore) if abs(b - a) > 1e-9]
        assert min(lengths) == pytest.approx(found.piece_mm)
        assert max(lengths) == pytest.approx(found.piece_mm)


@pytest.mark.parametrize("bend", BENDS)
def test_no_bump_ever_leaves_the_circle(bend):
    room = figures(Setup(0, bend)).room_mm / 2
    furthest = [max(abs(z) for z in _shore(steps, bend)) for steps in range(1, 7)]
    assert max(furthest) <= room * (1 + 1e-12)
    # And the circle is no larger than it has to be.
    assert furthest[0] == pytest.approx(room)
    corners = 2 * engine.SIDE_MM / math.sqrt(3)
    assert (2 * room > corners * (1 + 1e-9)) == (bend > 60)


def test_the_shore_grows_without_end_as_soon_as_the_bumps_are_not_flat():
    assert {figures(Setup(steps, 0.0)).edge_mm for steps in (0, 5, 80)} == {60.0}
    for bend in range(1, 76):
        found = figures(Setup(80, bend))
        assert found.growth_pct > 0
        assert found.dimension > 1
        # The area comes to rest at every steepness.
        assert found.area_mm2 == pytest.approx(found.area_limit_mm2, rel=1e-9)


def test_steeper_bumps_lengthen_the_shore_more_with_larger_pieces():
    found = [figures(Setup(5, bend)) for bend in range(76)]
    assert all(a.growth_pct < b.growth_pct for a, b in pairwise(found))
    assert all(a.shrink > b.shrink for a, b in pairwise(found))
    assert found[60].shrink == pytest.approx(3)


@pytest.mark.parametrize("bend", BENDS)
def test_the_tip_enlarged_is_the_tip_with_a_step_fewer(bend):
    k = figures(Setup(5, bend)).shrink
    five, four = side(5, bend, 1), side(4, bend, 1)
    first = [(k * x, k * y) for x, y in five[: len(four)]]
    assert max(math.dist(a, b) for a, b in zip(first, four, strict=True)) < 1e-12
    # The lens reaches 0.842 of its width from the tip, at its lower corners, and no other part of the shore comes that near.
    reach = math.hypot(0.5, 128 / 176 - 0.05)
    assert reach < 0.845
    assert min(math.hypot(k * x, k * y) for x, y in five[len(four) - 1 :]) > reach
    assert figures(Setup(5, bend, 3)).lens_mm == pytest.approx(20 / k**3)


@pytest.mark.parametrize("bend", BENDS)
def test_a_side_is_four_copies_of_itself_with_a_step_fewer(bend):
    k = figures(Setup(5, bend)).shrink
    five = [complex(*point) for point in side(5, bend, 1)]
    four = [complex(*point) for point in side(4, bend, 1)]
    for copy in range(4):
        part = five[copy * 4**4 : (copy + 1) * 4**4 + 1]
        way = part[-1] - part[0]
        assert abs(way) == pytest.approx(1 / k)
        assert max(abs(part[0] + way * z - at) for z, at in zip(four, part, strict=True)) < 1e-12


def test_flat_spikes_leave_the_corner_smooth_at_every_depth():
    assert all(y == pytest.approx(0, abs=1e-12) for steps in range(6) for _, y in side(steps, 0, 1))


def test_the_lens_reaches_every_shore_said_to_be_too_fine_for_the_drawing():
    for bend in range(1, 76):
        assert figures(Setup(0, bend)).atom_step - 1 <= engine.ZOOM[1]


def test_the_bumps_grow_from_flat_to_full_height():
    flat, half, full = (side(1, 60, grown)[2][1] for grown in (0, 0.5, 1))
    assert (flat, half, full) == pytest.approx((0, full / 2, math.sqrt(3) / 6))


def test_the_plant_follows_its_rule():
    strokes = plant(5)
    assert len(strokes) == 1488
    assert [len(plant(n)) for n in range(6)] == [0, 3, 18, 84, 360, 1488]
    assert all(math.dist(s[:2], s[2:]) == pytest.approx(1) for s in strokes)
    assert engine.PLANT_RULES["X"].count("X") == 4
    # The picture's room (kochisland-views.tsx): 3.4 a stroke, the foot at 93 of 400 and 240 of 250.
    xs = [93 + 3.4 * x for s in strokes for x in s[::2]]
    ys = [240 - 3.4 * y for s in strokes for y in s[1::2]]
    assert 80 < min(xs) < max(xs) < 320
    assert 8 < min(ys) < max(ys) <= 240


def test_koch_s_rule_written_as_a_text_draws_the_same_side():
    word = "F"
    for _ in range(3):
        word = word.replace("F", "F+F--F+F")
    at, way, drawn = 0j, 1 / 27 + 0j, [0j]
    for letter in word:
        if letter == "F":
            at += way
            drawn.append(at)
        else:
            way *= complex(0.5, math.sqrt(3) / 2 * (1 if letter == "+" else -1))
    assert max(abs(a - complex(*b)) for a, b in zip(drawn, side(3, 60, 1), strict=True)) < 1e-12


def test_the_figures_in_the_texts():
    five, ten, last = figures(Setup(5)), figures(Setup(10)), figures(Setup(80))
    start = figures(Setup())
    assert (start.edge_mm, round(start.area_mm2, 1)) == (60, 173.2)
    assert (round(five.edge_mm), five.pieces, round(five.piece_mm, 2)) == (253, 3072, 0.08)
    assert ten.edge_mm > 1000
    assert (round(ten.edge_mm / 60, 1), round(ten.area_mm2 / start.area_mm2, 1)) == (17.8, 1.6)
    assert round(last.area_limit_mm2, 1) == 277.1
    assert last.area_limit_mm2 / start.area_mm2 == pytest.approx(8 / 5)
    assert round(five.dimension, 3) == 1.262
    # Each step's new area is four ninths of the last one's.
    areas = [figures(Setup(n)).area_mm2 for n in range(4)]
    assert (areas[3] - areas[2]) / (areas[2] - areas[1]) == pytest.approx(4 / 9)
    assert start.atom_step == 18
    assert figures(Setup(17)).piece_mm > engine.ATOM_MM >= figures(Setup(18)).piece_mm
    assert round(start.atom_edge_mm / 1000, 1) == 10.6
    assert round(math.log(20 / engine.ATOM_MM) / math.log(3), 1) == 17.4
    assert round(20 / engine.ATOM_MM) == 200_000_000
    assert round(figures(Setup(71)).edge_mm / 1e6, -2) == 44_500
    assert figures(Setup(70)).edge_mm / 1e6 < EQUATOR_KM < figures(Setup(71)).edge_mm / 1e6


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"steps": -1}, "0 to 80 steps"),
        ({"steps": 81}, "0 to 80 steps"),
        ({"steps": 2.5}, "0 to 80 steps"),
        ({"bend_deg": -1.0}, "0 to 75 degrees"),
        ({"bend_deg": 76.0}, "0 to 75 degrees"),
        ({"bend_deg": math.nan}, "0 to 75 degrees"),
        ({"zoom": -1}, "0 to 20 times"),
        ({"zoom": 21}, "0 to 20 times"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"kochisland": checks.CASES})
    found = results("kochisland")
    assert [r.key for r in found] == ["edge", "area", "limit", "dimension", "bend", "atom"]
    assert all(r.deviation <= r.tolerance for r in found)
    expected = [252.839506, 275.325945, 277.128129, 1.26185951, 1.12895277, 10642.6189]
    assert [r.expected for r in found] == pytest.approx(expected)
    for case in checks.CASES:
        Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["kochisland"], words["checks"]["cases"]["kochisland"]
    thousands = "," if code in ("en", "zh") else " "

    def states(where: str, *values: str) -> None:
        for value in values:
            assert (value if code in ("de-CH", "en", "zh") else value.replace(".", ",")) in where

    states(page["growth"]["caption"], "17.8", "1.6")
    states(page["plant"]["caption"], "1488")
    states(page["at"]["here"], "20 mm", "28", "33 mm")
    states(page["model"]["numbers"], "60 mm", "253 mm", "3072")
    states(page["model"]["area"], "277.1", "173.2")
    states(page["model"]["dimension"], "1.262")
    states(page["model"]["history"], "1904", "1940", "2000")
    states(page["computed"]["solved"], "80", "0.08 mm")
    states(page["sweet"]["real"], "18", "10.6 m", "71")
    assert f"44{thousands}500 km" in page["sweet"]["real"]
    states(page["sweet"]["plant"], "1968", "25°")
    states(cases["edge"]["why"], "252.8 mm")
    states(cases["area"]["why"], "275.3 mm²")
    states(cases["limit"]["why"], "277.1 mm²")
    states(cases["dimension"]["why"], "1.262")
    states(cases["bend"]["why"], "1.129")
    assert f"10{thousands}643 mm" in cases["atom"]["why"]
    states(cases["atom"]["step"], "0.1 nm", "17.4", "18")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
