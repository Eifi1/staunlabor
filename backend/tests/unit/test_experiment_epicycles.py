"""The engine of the circles on circles (``fourier_epicycles.py``) against the mathematics its page states.

Every figure in the page's sentences is asserted here: the square's circles, 81 and 9 hundredths of the way to a
corner, that turn once and three times the other way; what 5, 10, 20 and 21 of them leave at a corner, and that twice as
many halve it; the eight, which has no corner, and what it gains from 20 to 40; the star's and the heart's count; the
largest circles as the best choice in the mean; the corners' formula against the integral it was worked out from; a
line drawn by hand; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import cmath
import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import epicycle_figures
from staunlabor.domain.experiments import fourier_epicycles as engine

pytestmark = pytest.mark.unit

DRAWN = {shape: engine.drawing(engine.corners(shape)) for shape in engine.SHAPES}
SQUARE = DRAWN["square"]


def pen(middle: engine.Point, circles: tuple[engine.Circle, ...], share: float) -> engine.Point:
    """Where the pen is after ``share`` of a round: the middle and every arm, end to end."""
    arms = [middle, *(engine.arm(circle, share) for circle in circles)]
    return sum(x for x, _ in arms), sum(y for _, y in arms)


def percent(shape: str, circles: int, digits: int = 1) -> str:
    return f"{100 * epicycle_figures(DRAWN[shape], circles).furthest:.{digits}f}"


def test_the_square_is_made_of_circles_that_turn_1_3_5_7_times_by_turns_the_other_way():
    for k, circle in enumerate(SQUARE.circles[:100]):
        n = 2 * k + 1
        assert circle.turns == (n if k % 2 == 0 else -n)
        assert circle.radius == pytest.approx(8 / (math.pi * n) ** 2, rel=1e-9)
    first, second = SQUARE.circles[:2]
    assert f"{100 * first.radius:.0f}" == "81" and f"{100 * second.radius:.0f}" == "9"
    assert first.radius / second.radius == pytest.approx(9)
    assert SQUARE.reach == pytest.approx(1) and SQUARE.middle == pytest.approx((0, 0))


def test_5_10_and_20_circles_miss_the_square_s_corner_by_4_2_and_1_hundredths():
    assert [percent("square", k) for k in (5, 10, 20)] == ["4.0", "2.0", "1.0"]
    assert percent("square", 1, 0) == "19"
    # The furthest is at a corner: as far as the pen is short of it there.
    corner = engine.corners("square")[0]
    for k in (1, 5, 20, 200):
        x, y = pen(SQUARE.middle, SQUARE.circles[:k], 0)
        assert math.hypot(corner[0] - x, corner[1] - y) == pytest.approx(SQUARE.furthest[k - 1], rel=1e-9)


def test_the_line_itself_is_nearer_at_the_corner_some_0_7_times_as_far():
    """The page's distance is from where the pen should be; short of the corner aslant, it is 1/√2 as far off a side."""
    side = math.sqrt(0.5)
    for k in (1, 5, 21, 200):
        x, y = pen(SQUARE.middle, SQUARE.circles[:k], 0)
        assert f"{min(side - x, side - y) / SQUARE.furthest[k - 1]:.1f}" == "0.7"


def test_circles_may_turn_equally_fast_the_opposite_way():
    assert [c.turns for c in DRAWN["eight"].circles[:4]] == [1, -1, 2, -2]


def test_twice_as_many_circles_halve_what_is_missing_and_no_number_ends_it():
    for k in (5, 10, 20, 50, 100):
        assert SQUARE.furthest[2 * k - 1] / SQUARE.furthest[k - 1] == pytest.approx(0.5, rel=0.01)
        assert SQUARE.furthest[k - 1] == pytest.approx(2 / (math.pi**2 * k), rel=0.01)
    assert f"{100 * SQUARE.furthest[-1]:.1f}" == "0.1"


def test_21_circles_bring_the_square_within_a_hundredth_26_the_star_82_the_heart_15_the_eight():
    needed = {shape: epicycle_figures(d, 1).needed for shape, d in DRAWN.items()}
    assert needed == {"square": 21, "star": 26, "heart": 82, "eight": 15}
    # And it stays within: no later circle takes it out again.
    for shape, k in needed.items():
        assert k is not None and max(DRAWN[shape].furthest[k - 1 :]) <= engine.CLOSE


def test_the_eight_without_a_corner_gains_17_times_from_20_to_40_circles_and_the_square_twice():
    assert percent("eight", 20, 2) == "0.46" and percent("eight", 40, 2) == "0.03"
    assert percent("square", 40, 1) == "0.5"
    eight = DRAWN["eight"].furthest
    assert 17 < eight[19] / eight[39] < 18
    assert SQUARE.furthest[19] / SQUARE.furthest[39] == pytest.approx(2, rel=0.01)


def test_the_eight_and_the_heart_bend_too_little_between_their_pieces_to_matter():
    for shape in ("heart", "eight"):
        line = engine.corners(shape)
        ways = [complex(q[0] - p[0], q[1] - p[1]) for p, q in zip(line, line[1:] + line[:1], strict=True)]
        bends = sorted(abs(cmath.phase(b / a)) for a, b in zip(ways, ways[1:] + ways[:1], strict=True))
        # But for the heart's two tips, no bend is a corner.
        assert math.degrees(bends[-3]) < 10
        assert (math.degrees(bends[-2]) > 60) == (shape == "heart")


def test_the_corners_formula_is_the_integral():
    line = ((0.0, 0.0), (1.2, 0.1), (0.9, 0.9), (0.2, 0.5), (-0.3, 0.8))
    pieces, whole = engine._pieces(line)
    steps = 40_000
    points = []
    before = 0.0
    k = 0
    for j in range(steps):
        gone = whole * (j + 0.5) / steps
        while before + pieces[k][1] < gone:
            before += pieces[k][1]
            k += 1
        (x, y), _, (ux, uy) = pieces[k]
        points.append(complex(x + (gone - before) * ux, y + (gone - before) * uy))
    drawn = engine.drawing(line)
    assert complex(*drawn.middle) == pytest.approx(sum(points) / steps, abs=1e-6)
    for circle in drawn.circles[:12]:
        c = sum(z * cmath.exp(-2j * math.pi * circle.turns * (j + 0.5) / steps) for j, z in enumerate(points)) / steps
        assert complex(circle.x, circle.y) == pytest.approx(c, abs=1e-6)


def test_the_mean_left_is_the_mean_square_measured_and_the_largest_circles_leave_least():
    line = engine.corners("star")
    star = DRAWN["star"]
    along = engine.points_along(line)

    def left(circles: tuple[engine.Circle, ...]) -> float:
        off = [pen(star.middle, circles, j / len(along)) for j in range(len(along))]
        return math.sqrt(
            sum((x - a) ** 2 + (y - b) ** 2 for (x, y), (a, b) in zip(off, along, strict=True)) / len(along)
        )

    assert left(star.circles[:5]) == pytest.approx(star.typical[4], rel=0.01)
    rng = random.Random(330)
    for _ in range(20):
        assert left(tuple(rng.sample(star.circles[:30], 5))) >= star.typical[4]


def test_a_line_drawn_there_and_back_is_the_flat_case_and_its_circles_come_in_pairs():
    flat = engine.drawing(((-1.0, 0.0), (1.0, 0.0)))
    assert [c.turns for c in flat.circles[:4]] == [1, -1, 3, -3]
    assert flat.circles[0].radius == pytest.approx(4 / math.pi**2)
    assert pen(flat.middle, flat.circles, 0.3)[1] == pytest.approx(0, abs=1e-12)


def test_a_shaky_circle_drawn_by_hand_is_nearly_one_circle_and_a_point_twice_changes_nothing():
    rng = random.Random(1)
    line = tuple((math.cos(k / 50) + 0.05 * rng.random(), math.sin(k / 50)) for k in range(310))
    hand = engine.drawing(line)
    assert hand.circles[0].turns == 1 and hand.circles[0].radius > 30 * hand.circles[1].radius
    again = engine.drawing((*line[:100], line[99], *line[100:]))
    assert again.furthest == pytest.approx(hand.furthest)


def test_a_line_with_many_small_corners_may_need_more_than_200_circles():
    comb = tuple((k / 40, 0.5 * (k % 2)) for k in range(81))
    assert epicycle_figures(engine.drawing(comb), 200).needed is None


def test_refuses_what_no_line_is():
    with pytest.raises(ValueError, match="the shapes are"):
        engine.corners("circle")
    for line in (((0.0, 0.0),), ((0.0, 0.0),) * 601):
        with pytest.raises(ValueError, match="2 to 600 points"):
            engine.drawing(line)
    for v in (math.nan, math.inf, 10.5):
        with pytest.raises(ValueError, match="within 10 of naught"):
            engine.drawing(((0.0, 0.0), (v, 0.0)))
    with pytest.raises(ValueError, match=r"at least 0\.2 long"):
        engine.drawing(((0.0, 0.0), (0.05, 0.0)))
    for circles in (0, 201, True, 2.0):
        with pytest.raises(ValueError, match="1 to 200"):
            epicycle_figures(SQUARE, circles)  # type: ignore[arg-type]


def test_the_checks_hold_and_give_the_values_their_titles_state():
    found = {r.key: r for r in results("epicycles")}
    assert set(found) == {"first", "turns", "corner", "needed", "mean", "star"}
    for r in found.values():
        assert r.measured == pytest.approx(r.expected, rel=r.tolerance)
    assert f"{found['first'].expected:.4f}" == "0.8106"
    assert found["turns"].expected == pytest.approx(-3)
    assert f"{found['corner'].expected:.4f}" == "0.0404"
    assert found["needed"].expected == 21
    assert f"{found['mean'].expected:.4f}" == "0.0982"
    assert f"{found['star'].expected:.4f}" == "0.1770"
