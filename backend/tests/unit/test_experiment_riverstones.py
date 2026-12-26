"""The river that sorts its stones: the engine against what its page states.

Every figure in the page's sentences is asserted here: what the flood rolls along the river, where the page's stone rounds and comes to
lie and what it loses on the way, the five stones of the chart, the mud's fall, and what the page takes over from the papers.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import river_sorting as e
from staunlabor.domain.experiments import riverstones_at as at
from staunlabor.domain.experiments import riverstones_carried as carried
from staunlabor.domain.experiments import riverstones_fall as fall
from staunlabor.domain.experiments import riverstones_height as height
from staunlabor.domain.experiments import riverstones_journey as journey
from staunlabor.domain.experiments import riverstones_settles as settles
from staunlabor.domain.experiments import riverstones_weight as weight

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
PAGE = e.Setup()
#: Miller and others 2014 (abstract): the stones of a tropical montane stream round over about 1 km; over about 10 km abrasion takes
#: "more than one third of the mass". Paola and others 1992 (abstract): the median size falls by a factor of 1.3 over 21 m of flume.
ROUND_KM, FOLLOWED_KM, FLUME_M = 1, 10, 21


def words() -> dict:
    text = (LOCALES / "exhibits/riverstones/en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["riverstones"]


def told(text: str, *figures: object) -> None:
    assert [figure for figure in figures if str(figure) not in text] == []


def test_the_river_rises_1047_m_above_the_sea_and_its_slope_falls_to_37_per_cent_every_35_km():
    assert round(height(0)) == 1047
    assert height(e.LENGTH_KM) == pytest.approx(0, abs=1e-9)
    # The first metre falls by 3 cm.
    assert height(0) - height(1e-3) == pytest.approx(0.03, rel=1e-3)
    assert round(100 * math.exp(-1)) == 37
    told(words()["computed"]["river"], "200 km", "3%", "35 km", "37%", "1047 m")


def test_what_the_flood_rolls_shrinks_from_774_mm_to_3():
    assert [round(carried(km, 2)) for km in (0, 100)] == [774, 44]
    assert round(carried(200, 2), 1) == 2.6
    told(words()["model"]["example"], "774 mm", "44 mm", "2.6 mm")


def test_the_pages_stone_rounds_after_22_km_and_stays_at_kilometre_61():
    way = journey(PAGE)
    assert way.rolls_km == 0
    assert way.round_km == pytest.approx(21.57, abs=5e-3)
    assert round(way.end_km) == 61
    assert not way.sea
    end = at(PAGE, 200)
    assert end.width_mm == pytest.approx(carried(way.end_km, 2))
    assert round(end.width_mm) == 135
    assert end.width_mm / carried(0, 2) < 1 / 5
    assert 1 - end.width_mm / 200 == pytest.approx(1 / 3, abs=0.01)
    assert round(100 * (1 - end.left)) == 84
    start = weight(PAGE, at(PAGE, 0))
    assert [round(start - weight(PAGE, end)), round(start)] == [18, 21]
    told(
        words()["sweet"]["both"], "200 mm", "kilometre 61", "774 to 135 mm", "a fifth", "a third", "84%", "18 of 21 kg"
    )


def test_without_wear_it_would_stay_at_kilometre_47():
    assert round(e.FALL_KM * math.log(carried(0, 2) / 200)) == 47


def test_a_cube_without_its_corners_is_as_wide_and_has_52_per_cent_of_its_volume():
    ball = at(PAGE, journey(PAGE).round_km)
    assert ball.width_mm == pytest.approx(200)
    assert round(100 * ball.left) == 52
    assert ball.exponent == pytest.approx(2, abs=1e-6)
    told(words()["model"]["width"], "52%")
    told(words()["sweet"]["answer"], "almost half its weight")


@pytest.mark.parametrize("km", [0.5, 3, 10, 20])
def test_the_body_drawn_between_cube_and_ball_has_the_volume_left(km: float):
    stone = at(PAGE, km)
    n = stone.exponent
    # The volume of |x|ⁿ + |y|ⁿ + |z|ⁿ = 1, added up in slices, over the cube's 8.
    slices = 4000
    area = math.gamma(1 + 1 / n) ** 2 / math.gamma(1 + 2 / n)
    filled = sum(area * (1 - ((i + 0.5) / slices) ** n) ** (2 / n) for i in range(slices)) / slices
    assert filled == pytest.approx(stone.left, rel=1e-4)


@pytest.mark.parametrize(
    ("mm", "end", "sea"), [(500, 15, False), (200, 61, False), (30, 163, False), (1, 200, True), (0.02, 200, True)]
)
def test_the_five_stones_of_the_chart_end_where_they_are_drawn(mm: float, end: int, sea: bool):
    way = journey(e.Setup(stone_mm=mm))
    assert (round(way.end_km), way.sea) == (end, sea)
    told(words()["zones"]["caption"], "500, 200, 30, 1 and 0.02 mm", "2 m deep", "1% of wear")


def test_mud_floats_all_the_way_and_needs_47_minutes_for_a_metre():
    mud = e.Setup(stone_mm=0.02)
    assert at(mud, 199).floats
    assert at(mud, 200).left == 1
    assert round(1 / fall(0.02) / 60) == 47
    told(words()["sweet"]["mud"], "0.02 mm", "47 minutes")


def test_sand_keeps_its_size_and_rolls_from_kilometre_126():
    sand = e.Setup(stone_mm=1)
    assert round(settles(1, 2)) == 126
    assert at(sand, 126).floats
    assert not at(sand, 127).floats
    assert at(sand, 200).width_mm == 1


def test_a_stone_too_heavy_for_the_flood_stays_at_the_source():
    way = journey(e.Setup(stone_mm=1000))
    assert (way.end_km, way.sea) == (0, False)
    assert at(e.Setup(stone_mm=1000), 150).left == 1


def test_a_soft_stone_outruns_the_river_and_wears_down_to_sand():
    soft = replace(PAGE, wear_per_km=0.03)
    assert journey(soft).sea
    assert at(soft, 200).width_mm == e.SAND_MM


@pytest.mark.parametrize("mm", [2, 3, 10, 60, 200, 700])
@pytest.mark.parametrize("wear", [0.0003, 0.01, 0.0285, 0.03])
@pytest.mark.parametrize("depth", [0.5, 2, 5])
def test_every_stone_rolls_only_where_the_flood_can_roll_it(mm: float, wear: float, depth: float):
    setup = e.Setup(mm, wear, depth)
    way = journey(setup)
    assert way.rolls_km <= way.end_km or way.end_km == 0
    widths = [at(setup, way.end_km * i / 50).width_mm for i in range(51)]
    assert widths == sorted(widths, reverse=True)
    if way.end_km > 0:
        assert all(width <= carried(way.end_km * i / 50, depth) * (1 + 1e-9) for i, width in enumerate(widths))
    if 0 < way.end_km < e.LENGTH_KM:
        assert widths[-1] == pytest.approx(carried(way.end_km, depth))


@pytest.mark.parametrize("mm", [0.01, 0.1, 1])
@pytest.mark.parametrize("depth", [0.5, 5])
def test_no_grain_comes_to_lie_while_it_floats(mm: float, depth: float):
    way = journey(e.Setup(stone_mm=mm, depth_m=depth))
    assert way.end_km >= way.rolls_km


def test_the_page_takes_over_what_the_papers_say():
    told(words()["sweet"]["nature"], "about one kilometre", "about ten kilometres", "more than a third", f"{FLUME_M} m")
    told(words()["sweet"]["nature"], "long been debated", "model of wear")
    assert (ROUND_KM, FOLLOWED_KM) == (1, 10)


@pytest.mark.parametrize(
    "change",
    [{"stone_mm": 0.0}, {"stone_mm": 1001.0}, {"stone_mm": math.nan}, {"wear_per_km": 0.0}, {"depth_m": 6.0}],
)
def test_it_refuses_what_lies_outside_its_bounds(change: dict):
    with pytest.raises(ValueError, match="a stone of"):
        e.Setup(**change)
    with pytest.raises(ValueError, match="0 to 200 km"):
        at(PAGE, 201)


def test_every_check_case_holds_and_says_what_it_works_out():
    found = results("riverstones")
    assert [result.key for result in found] == ["largest", "fall", "first_km", "ball", "end", "sand"]
    assert all(result.deviation <= result.tolerance for result in found)
    text = (LOCALES / "exhibits/riverstones/en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    said = json.loads(text)["experiments"]["checks"]["cases"]["riverstones"]
    assert -math.log(0.9) / 0.09 == pytest.approx(1.17, abs=5e-3)
    told(said["first_km"]["why"], "1.17 km")
    told(said["end"]["step"], "21.57", "61.23 km")
    assert found[4].measured == pytest.approx(61.23, abs=5e-3)
    slope = 0.03 * math.exp(-found[5].measured / 35)
    assert [round(100 * slope, 3), round(fall(1), 4), round(found[5].measured, 1)] == [0.081, 0.1263, 126.3]
    told(said["sand"]["step"], "0.1263 m/s", "0.081%", "126.3 km")
    # "50% Suspended >1.2, <2.5": where the Rouse number of the same sand is 1.2.
    half = 35 * math.log(9.81 * 2 * 0.03 * (1.2 * 0.4 / fall(1)) ** 2)
    assert round(half) == 75
    told(said["sand"]["why"], "1.2", "kilometre 75")
