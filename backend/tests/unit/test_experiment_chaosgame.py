"""The chaos game (``chaosgame``): the jumps, the small copies their draws name, the shares at which copies touch, the rounds the
point runs into without lots, and the fern, held against closed forms and against what each jump must do.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import json
import math
from collections import Counter
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import chaosgame as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chaos_game as engine
from staunlabor.domain.experiments import chaosgame_fern, chaosgame_figures, chaosgame_jumps

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/chaosgame"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
SIDES = (3, 4, 5, 6)
TOUCH = {3: 1 / 2, 4: 1 / 2, 5: (math.sqrt(5) - 1) / 2, 6: 2 / 3}


def _setup(sides: int = 3, draw: engine.Draw = "free", points: int = 10_000, share: float | None = None, seed: int = 1):
    return engine.Setup(sides, TOUCH[sides] if share is None else share, draw, points, seed)


def _weights(jump: engine.Jump) -> list[float]:
    """The place in the triangle by its corners' weights, which are 1 together and none negative inside."""
    # Each weight is the height above the opposite side, in thirds of the height 3/2.
    return [(1 + 2 * (jump.x * x + jump.y * y)) / 3 for x, y in engine.corners(3)]


def test_the_corners_make_a_polygon_that_stands_on_a_side_or_a_tip():
    for sides in SIDES:
        at = engine.corners(sides)
        lengths = [math.dist(a, b) for a, b in pairwise((*at, at[0]))]
        assert lengths == pytest.approx([2 * math.sin(math.pi / sides)] * sides)
        assert [math.hypot(*corner) for corner in at] == pytest.approx([1] * sides)
    assert engine.corners(3)[0] == pytest.approx((0, 1))
    top = engine.corners(4)
    assert top[0][1] == pytest.approx(top[3][1])


@pytest.mark.parametrize("draw", engine.DRAWS)
@pytest.mark.parametrize("share", [0.4, 0.5, 0.8])
def test_every_jump_covers_its_share_of_the_way_to_its_corner(draw, share):
    at = engine.corners(5)
    before = (0.0, 0.0)
    for jump in chaosgame_jumps(_setup(5, draw, 200, share)):
        corner = at[jump.corner]
        landed = (jump.x, jump.y)
        assert math.dist(before, landed) == pytest.approx(share * math.dist(before, corner))
        assert math.dist(landed, corner) == pytest.approx((1 - share) * math.dist(before, corner))
        before = landed


def test_the_corners_come_as_they_are_asked_for():
    free = Counter(jump.corner for jump in chaosgame_jumps(_setup(4)))
    assert set(free) == {0, 1, 2, 3}
    assert all(abs(count - 2500) < 4 * math.sqrt(10_000 * 3 / 16) for count in free.values())
    pairs = Counter((a.corner, b.corner) for a, b in pairwise(chaosgame_jumps(_setup(4, "no_repeat"))))
    assert len(pairs) == 12
    assert all(a != b for a, b in pairs)
    in_turn = [jump.corner for jump in chaosgame_jumps(_setup(6, "in_turn", 13))]
    assert in_turn == [n % 6 for n in range(13)]


def test_a_run_begins_as_a_shorter_one_and_another_seed_draws_other_corners():
    assert chaosgame_jumps(_setup(points=1000))[:50] == chaosgame_jumps(_setup(points=50))
    assert chaosgame_jumps(_setup(points=50, seed=2)) != chaosgame_jumps(_setup(points=50))


def test_two_starts_draw_together_by_the_same_share_at_every_jump():
    at = engine.corners(3)
    # The same draws from a start at the first corner instead of the middle, 1 away.
    x, y = at[0]
    for n, jump in enumerate(chaosgame_jumps(_setup(points=12)), start=1):
        x += (at[jump.corner][0] - x) / 2
        y += (at[jump.corner][1] - y) / 2
        assert math.dist((x, y), (jump.x, jump.y)) == pytest.approx(chaosgame_figures(_setup(points=n)).memory)
    # "less than a thousandth after ten jumps"
    assert chaosgame_figures(_setup(points=10)).memory == 1 / 1024
    assert chaosgame_figures(_setup(points=0)).memory == 1


def test_no_jump_leads_back_into_the_large_hole_of_the_triangle():
    for jump in chaosgame_jumps(_setup()):
        weights = _weights(jump)
        assert sum(weights) == pytest.approx(1)
        # In the hole every corner weighs less than a half.
        assert max(weights) == weights[jump.corner] >= 0.5


def test_the_last_draws_name_the_small_copy_a_place_lies_in():
    done = chaosgame_jumps(_setup(points=300))
    for n in range(engine.DEPTH, len(done) + 1):
        weights = _weights(done[n - 1])
        named = [0.0, 0.0, 0.0]
        for back in range(engine.DEPTH):
            named[done[n - 1 - back].corner] += 0.5 ** (back + 1)
        # The copy's corners weigh as named and a 32nd more, one each.
        assert all(-1e-12 <= has - name <= 1 / 32 + 1e-12 for has, name in zip(weights, named, strict=True))


def test_the_copies_touch_at_the_shares_the_page_states_and_meet_in_no_more_than_a_line():
    for sides in SIDES:
        touch = chaosgame_figures(_setup(sides)).touch_share
        assert touch == pytest.approx(TOUCH[sides])
        # Two neighbouring copies, their extent along the shared side: the one ends where the other begins.
        at = engine.corners(sides)
        a, b = at[0], at[-1]
        along = [(b[i] - a[i]) / math.dist(a, b) for i in (0, 1)]
        spread = [sum(p * q for p, q in zip(corner, along, strict=True)) for corner in at]
        end = touch * spread[0] + (1 - touch) * max(spread)
        begin = touch * spread[-1] + (1 - touch) * min(spread)
        assert end == pytest.approx(begin)
    assert round(TOUCH[5], 3) == 0.618
    assert round(TOUCH[6], 3) == 0.667


def test_the_copies_overlap_below_that_share_and_lie_apart_above_it():
    for sides in SIDES:
        found = [chaosgame_figures(_setup(sides, share=TOUCH[sides] + off)) for off in (-0.01, -0.0004, 0.0004, 0.01)]
        assert [f.contact for f in found] == ["overlap", "touch", "touch", "apart"]
        assert found[0].dimension is None
        assert found[0].covered is None
        assert found[3].covered < found[1].covered


def test_the_dimensions_and_areas_are_the_ones_the_page_states():
    triangle = chaosgame_figures(_setup())
    assert round(triangle.dimension, 3) == 1.585
    assert round(100 * triangle.covered, 1) == 23.7
    assert round(triangle.covered, 4) == 0.2373
    square = chaosgame_figures(_setup(4))
    assert (square.dimension, square.covered) == pytest.approx((2, 1))
    banned = chaosgame_figures(_setup(4, "no_repeat"))
    assert banned.dimension == pytest.approx(triangle.dimension)
    assert (triangle.tiles, square.tiles, banned.tiles) == (243, 1024, 324)


def test_the_first_run_finds_as_many_small_triangles_as_the_page_says():
    hit = {n: chaosgame_figures(_setup(points=n)).hit for n in (0, 4, 5, 100, 1000, 10_000)}
    assert hit == {0: 0, 4: 0, 5: 1, 100: 85, 1000: 240, 10_000: 243}
    assert chaosgame_figures(_setup(4, "no_repeat")).hit == 324


@pytest.mark.parametrize("sides", SIDES)
def test_without_lots_the_point_goes_round_through_as_many_places_as_there_are_corners(sides):
    shown = chaosgame_figures(_setup(sides, "in_turn"))
    assert (shown.tiles, shown.hit, shown.dimension, shown.covered) == (sides, sides, None, None)
    late = chaosgame_jumps(_setup(sides, "in_turn"))[-10 * sides :]
    assert len({(round(jump.x, 9), round(jump.y, 9)) for jump in late}) == sides


def test_without_lots_the_triangle_s_corners_weigh_four_two_and_one_seventh():
    last = chaosgame_jumps(_setup(draw="in_turn"))[-1]
    weights = _weights(last)
    order = [weights[(last.corner - back) % 3] for back in range(3)]
    assert order == pytest.approx([4 / 7, 2 / 7, 1 / 7])
    assert round(chaosgame_figures(_setup(draw="in_turn")).corner_gap, 3) == 0.378
    assert chaosgame_figures(_setup(points=0)).corner_gap is None


def test_if_no_corner_comes_twice_running_every_copy_lacks_its_tip():
    # The tip at a corner, a quarter of the triangle's side long, is reached only by two draws of it running.
    twice = [max(_weights(jump)) for jump in chaosgame_jumps(_setup(draw="no_repeat"))]
    assert max(twice) < 0.75
    assert max(max(_weights(jump)) for jump in chaosgame_jumps(_setup())) > 0.99


def test_the_fern_follows_its_four_rules():
    points = chaosgame_fern(8000, 1)
    x = y = 0.0
    for jump in points:
        a, b, c, d, up, _ = engine.FERN[jump.corner]
        x, y = a * x + b * y, c * x + d * y + up
        assert (jump.x, jump.y) == (x, y)
    assert sum(rule[5] for rule in engine.FERN) == pytest.approx(1)
    assert [round(100 * rule[5]) for rule in engine.FERN] == [1, 85, 7, 7]
    drawn = Counter(jump.corner for jump in points)
    for rule, (*_, chance) in enumerate(engine.FERN):
        assert abs(drawn[rule] - 8000 * chance) < 4 * math.sqrt(8000 * chance * (1 - chance))
    # The picture's room (chaosgame-views.tsx): 37 a unit, the foot at 288, 388 of 400, the words left of 200.
    assert min(288 + 37 * jump.x for jump in points) > 200
    assert max(288 + 37 * jump.x for jump in points) < 392
    assert min(388 - 37 * jump.y for jump in points) > 10
    # The third rule's leaflet is on the left, the fourth's on the right.
    assert sum(jump.x for jump in points if jump.corner == 2) < 0 < sum(jump.x for jump in points if jump.corner == 3)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"sides": 2}, "3 to 6 corners"),
        ({"sides": 7}, "3 to 6 corners"),
        ({"sides": 3.5}, "3 to 6 corners"),
        ({"share": 0.3}, "0.4 to 0.8 of the way"),
        ({"share": math.nan}, "0.4 to 0.8 of the way"),
        ({"draw": "dice"}, "free, never twice running, or in turn"),
        ({"points": -1}, "0 to 10000 jumps"),
        ({"points": 10_001}, "0 to 10000 jumps"),
        ({"points": 0.5}, "0 to 10000 jumps"),
        ({"seed": -1}, "32 bits"),
        ({"seed": 2**32}, "32 bits"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"chaosgame": checks.CASES})
    found = {r.key: r for r in results("chaosgame")}
    assert list(found) == ["dimension", "area", "copies", "pentagon", "hexagon", "turn"]
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    expected = [r.expected for r in found.values()]
    assert expected == pytest.approx([1.5849625, 0.23730469, 243, 0.61803399, 0.66666667, 0.37796447])
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["chaosgame"], words["checks"]["cases"]["chaosgame"]
    number = (lambda value: value) if code in ("de-CH", "en", "zh") else (lambda value: value.replace(".", ","))
    most = "10,000" if code in ("en", "zh") else "10 000"

    def states(where: str, *values: str) -> None:
        for value in values:
            assert number(value) in where

    assert most in page["at"]["here"]
    assert most in page["computed"]["solved"]
    states(page["model"]["area"], "243", "23.7")
    states(page["model"]["dimension"], "1.585", "2")
    states(page["computed"]["solved"], "100", "85", "243", "1000", "240")
    states(page["computed"]["touch"], "0.618")
    states(page["computed"]["ban_dimension"], "1.585")
    states(page["sweet"]["genes"], "1990")
    states(page["fern"]["caption"], "8000")
    states(cases["dimension"]["why"], "1.585")
    states(cases["area"]["why"], "0.2373")
    states(cases["copies"]["why"], "243")
    states(cases["pentagon"]["why"], "0.618")
    states(cases["hexagon"]["why"], "0.667")
    states(cases["turn"]["why"], "0.378")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
    assert set(page["play"]["draws"]) == set(engine.DRAWS)
    assert set(page["play"]["shapes"]) == {str(sides) for sides in SIDES}
