"""The holes one does not see: the engine against what its page states.

Every figure of the page's sentences is asserted here: Wald's example with its areas, holes and results, and the root
he rounded; the page's fleet, its returned planes, their holes per part and per square metre; the armour's planes; how
far one fleet's reckoning strays; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace
from statistics import mean, stdev

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import planeholes_figures, survivorship_bias

pytestmark = pytest.mark.unit

e = survivorship_bias
PAGE = e.Fleet()


def test_the_outline_has_the_areas_of_wald_s_example():
    areas = [sum(w * h for _, _, w, h in boxes) for boxes in e.BOXES.values()]
    assert e.PARTS == ("engines", "fuselage", "fuel", "rest") and areas == [35, 45, 20, 30]
    assert [f"{g:.3f}" for g in e.shares()] == ["0.269", "0.346", "0.154", "0.231"]
    assert f"{sum(areas) * e.SQFT_M2:.1f}" == "12.1"
    # No box lies on another, or a hit there would be drawn on two parts.
    boxes = [box for part in e.BOXES.values() for box in part]
    for k, (x, y, w, h) in enumerate(boxes):
        for a, b, c, d in boxes[k + 1 :]:
            apart = max(a - x - w, x - a - c, b - y - h, y - b - d)
            assert apart > -1e-9


def test_wald_s_planes_give_his_chances():
    assert e.WALD_SENT == 400 and sum(e.WALD_BY_HITS) == 359 and sum(e.WALD_SEEN) == 202
    assert sum(j * n for j, n in enumerate(e.WALD_BY_HITS)) == 202
    found = e.reckon(e.WALD_SENT, e.WALD_BY_HITS, e.WALD_SEEN)
    assert found is not None and f"{1 - found.down:.3f}" == "0.847"
    # Shown as 39, 6, 16 and 2 %, where Wald has 39, 5, 15 and 2.
    assert [f"{100 * p:.0f}" for p in found.parts] == ["39", "6", "16", "2"]

    # 0.847 solves his equation; his 0.850 misses by 1.2 planes.
    def left(q: float) -> float:
        return sum(n / q**j for j, n in enumerate(e.WALD_BY_HITS) if j > 0)

    assert left(1 - found.down) == pytest.approx(160, abs=1e-9)
    assert f"{160 - left(0.850):.1f}" == "1.2"
    # With his rounded root his own four figures come out.
    his = [1 - 0.850 * n / sum(e.WALD_SEEN) / g for n, g in zip(e.WALD_SEEN, e.shares(), strict=True)]
    assert [f"{100 * p:.0f}" for p in his] == ["39", "5", "15", "2"]


def test_the_first_example_of_part_i_gives_his_0_851():
    found = e.reckon(400, (320, 32, 20, 4, 2, 2), (30, 40, 20, 12))
    assert found is not None and f"{1 - found.down:.3f}" == "0.851"


def test_wald_s_fewest_holes_are_on_the_fuel_system_but_the_engines_have_fewest_per_square_metre():
    areas = [35, 45, 20, 30]
    per_m2 = [n / (a * e.SQFT_M2) for n, a in zip(e.WALD_SEEN, areas, strict=True)]
    assert min(e.WALD_SEEN) == e.WALD_SEEN[2] == 31 and e.WALD_SEEN[0] == 39
    assert min(per_m2) == per_m2[0]
    assert [f"{n:.0f}" for n in per_m2] == ["12", "19", "17", "19"]


def test_the_page_s_fleet_loses_56_of_400_and_its_engines_show_the_fewest_holes_per_square_metre():
    f = planeholes_figures(PAGE)
    assert f"{f.down:.2f}" == "0.15" and f"{f.back:.0f}" == "344" and f"{400 - f.back:.0f}" == "56"
    assert [f"{n:.0f}" for n in f.seen] == ["57", "113", "45", "78"]
    assert [f"{n:.0f}" for n in f.seen_m2] == ["17", "27", "24", "28"] and f"{f.all_m2:.0f}" == "33"
    # Per square metre in the ratio of the chances to survive a hit.
    for n, p in zip(f.seen_m2, (0.39, 0.05, 0.15, 0.02), strict=True):
        assert n / f.all_m2 == pytest.approx((1 - p) * f.back / 400, rel=1e-12)
    # All 400 would show 108 holes in the engines.
    assert f"{400 * e.shares()[0]:.0f}" == "108"


def test_armour_on_the_engines_brings_home_19_planes_on_the_fuselage_3():
    assert e.ARMOUR == 0.5
    saved = [planeholes_figures(replace(PAGE, armour=part)).saved for part in e.PARTS]
    assert [f"{n:.0f}" for n in saved] == ["19", "3", "4", "1"]
    assert planeholes_figures(PAGE).saved == 0


def test_a_large_part_almost_as_dangerous_gains_more_from_armour_than_the_one_with_the_fewest_holes_per_square_metre():
    large = replace(PAGE, fuselage=0.35)
    seen = planeholes_figures(large).seen_m2
    saved = [planeholes_figures(replace(large, armour=part)).saved for part in e.PARTS]
    assert min(seen) == seen[0] and max(saved) == saved[1] > saved[0]
    # For each square foot of it the engines' armour still does the most.
    each = [n / area for n, area in zip(saved, (35, 45, 20, 30), strict=True)]
    assert max(each) == each[0]


def test_an_engine_that_no_plane_survives_shows_no_hole():
    sure = replace(PAGE, engines=1.0)
    assert planeholes_figures(sure).seen[0] == 0 and f"{planeholes_figures(sure).back:.0f}" == "292"
    flown = e.tally(e.fly(sure))
    assert flown.seen[0] == 0 and flown.unseen[0] > 80


def test_many_fleets_have_the_means_and_the_hits_fall_evenly():
    fleets = [e.tally(e.fly(PAGE, seed)) for seed in range(200)]
    f = planeholes_figures(PAGE)
    assert mean(t.back for t in fleets) == pytest.approx(f.back, rel=0.01)
    for part, (g, seen) in enumerate(zip(e.shares(), f.seen, strict=True)):
        assert mean(t.seen[part] for t in fleets) == pytest.approx(seen, rel=0.03)
        assert mean(t.seen[part] + t.unseen[part] for t in fleets) == pytest.approx(400 * g, rel=0.03)


def test_every_hit_lies_on_its_part():
    for hit in (hit for hits in e.fly(replace(PAGE, planes=1000, hits=3.0), 5) for hit in hits):
        assert any(x <= hit.x <= x + w and y <= hit.y <= y + h for x, y, w, h in e.BOXES[e.PARTS[hit.part]])


def test_one_fleet_s_reckoning_strays_by_7_points_and_with_50_planes_by_20():
    def strays(planes: int) -> tuple[float, float, float]:
        flown = [e.tally(e.fly(replace(PAGE, planes=planes), seed)) for seed in range(400)]
        found = [r.parts for t in flown if (r := e.reckon(t.sent, t.by_hits, t.seen)) is not None]
        wrong = sum(max(parts) > parts[0] for parts in found) / len(found)
        return mean(parts[0] for parts in found), stdev(parts[0] for parts in found), wrong

    middle, wide, wrong = strays(400)
    assert middle == pytest.approx(0.39, abs=0.015)
    assert f"{wide:.2f}" == "0.07" and wrong < 0.05
    _, wide, wrong = strays(50)
    # With 50 planes four fleets of ten have another part look the most dangerous.
    assert 0.18 < wide < 0.22 and 0.35 < wrong < 0.45


def test_the_page_s_first_fleet():
    flown = e.tally(e.fly(PAGE))
    assert e.SEED == 2 and flown == e.Tally(400, 336, [135, 132, 51, 15, 1, 2], [56, 109, 47, 81], [55, 28, 17, 16])
    # The same shots with the engines armoured: 17 more come home, none fewer.
    assert e.tally(e.fly(replace(PAGE, armour="engines"))).back == 353


def test_nothing_to_reckon_with_and_nothing_lost():
    assert e.reckon(20, (3,), (0, 0, 0, 0)) is None
    assert e.reckon(10, (8, 2), (1, 1, 0, 0)) == e.Reckoned(0.0, [0.0] * 4)
    assert e.tally([]) == e.Tally(0, 0, [0], [0] * 4, [0] * 4)


def test_refusals():
    for change, said in (
        ({"planes": 19}, "20 to 1000"),
        ({"planes": 40.0}, "whole number of planes"),
        ({"hits": math.nan}, "hits on average"),
        ({"engines": 1.1}, "between 0 and 1"),
        ({"rest": math.nan}, "between 0 and 1"),
        ({"armour": "crew"}, "the armour goes on"),
    ):
        with pytest.raises(ValueError, match=said):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="a seed"):
        e.fly(PAGE, -1)
    with pytest.raises(ValueError, match="no more planes"):
        e.reckon(10, (11,), (0, 0, 0, 0))
    with pytest.raises(ValueError, match="no more planes"):
        e.reckon(10, (5, 1), (0, 0, 0, 2))


def test_the_checks_hold_and_have_the_figures_of_their_words():
    found = {r.key: r for r in results("planeholes")}
    assert list(found) == ["wald_plane", "wald_engines", "wald_fuselage", "back", "engine_holes", "armour"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 3 + [True] * 3
    assert f"{found['wald_plane'].measured:.3f}" == "0.847"
    assert f"{found['wald_engines'].measured:.3f}" == "0.393"
    assert f"{found['wald_fuselage'].measured:.3f}" == "0.944"
    assert f"{found['back'].expected:.1f}" == "344.3"
    assert f"{found['engine_holes'].expected:.1f}" == "56.5"
    assert f"{found['armour'].expected:.1f}" == "18.6"
