"""The trapezoid window: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import ames_window as e

pytestmark = pytest.mark.unit

EXHIBIT = e.Trapezoid()
TURNS_DEG = tuple(k * 3.7 - 40 for k in range(120))
WINDOWS = (
    EXHIBIT,
    e.Trapezoid(distance_m=0.8),
    e.Trapezoid(taper=0.3, distance_m=4.0),
    e.Trapezoid(width_m=2.0, tall_m=1.0, taper=0.8, distance_m=3.5),
    e.Trapezoid(taper=1.0),
)


def _rad(turn_deg: float) -> float:
    return math.radians(turn_deg)


def _turned(w: e.Trapezoid, turn_deg: float) -> tuple[tuple[float, float], tuple[float, float]]:
    """The tall end and the short end turned about the thread by a rotation
    matrix: the tall end starts at ``(0, −w/2)`` from the thread, towards the eye."""
    a = _rad(turn_deg)
    c, s = math.cos(a), math.sin(a)
    half = w.width_m / 2
    # (x, z) = R·(0, −half): x = half·sin a, z = −half·cos a, about the thread at (0, D).
    tall = (half * s, w.distance_m - half * c)
    return tall, (-tall[0], 2 * w.distance_m - tall[1])


@pytest.mark.parametrize("w", WINDOWS)
def test_each_end_appears_on_the_pane_by_similar_triangles(w: e.Trapezoid):
    for turn in TURNS_DEG:
        tall, short = _turned(w, turn)
        seen = e.picture(w, _rad(turn))
        # A height h at z appears f·h/z tall; a place x at z appears at f·x/z.
        assert seen.tall_h == pytest.approx(e.PANE_M * w.tall_m / tall[1], rel=1e-13)
        assert seen.short_h == pytest.approx(e.PANE_M * w.taper * w.tall_m / short[1], rel=1e-13)
        assert seen.tall_x == pytest.approx(e.PANE_M * tall[0] / tall[1], rel=1e-12, abs=1e-15)
        assert seen.short_x == pytest.approx(e.PANE_M * short[0] / short[1], rel=1e-12, abs=1e-15)


@pytest.mark.parametrize("w", WINDOWS)
def test_the_rectangle_the_eye_believes_faces_as_the_closed_form_says(w: e.Trapezoid):
    ratio = e.distance_ratio(w)
    for turn in TURNS_DEG:
        a = _rad(turn)
        closed = math.atan2(math.sin(a), math.cos(a) + ratio)
        assert e.believed_at_rad(w, a) == pytest.approx(closed, abs=1e-12), turn


@pytest.mark.parametrize("w", WINDOWS)
def test_the_believed_rectangle_has_the_window_s_very_picture_panes_and_all(w: e.Trapezoid):
    """The rectangle's ends on the picture's lines of sight, equally tall; its
    equal panes, seen from the eye, fall where the painted bars appear, and
    are as tall there: the painted window's picture is the rectangle's
    picture throughout, not only at its ends."""
    height = 0.37  # any: the rectangle's size the picture cannot tell
    for turn in TURNS_DEG:
        a = _rad(turn)
        seen = e.picture(w, a)
        near = (seen.tall_x / seen.tall_h * height, e.PANE_M / seen.tall_h * height)
        far = (seen.short_x / seen.short_h * height, e.PANE_M / seen.short_h * height)
        beta = e.believed_at_rad(w, a)
        span = math.hypot(near[0] - far[0], near[1] - far[1])
        assert (near[0] - far[0]) / span == pytest.approx(math.sin(beta), abs=1e-12)
        assert (near[1] - far[1]) / span == pytest.approx(-math.cos(beta), abs=1e-12)
        for j, share in enumerate(e.mullions(w), start=1):
            t = j / e.PANES
            x = far[0] + t * (near[0] - far[0])
            z = far[1] + t * (near[1] - far[1])
            bar_x, bar_h = e.picture_at(w, a, share)
            assert bar_x == pytest.approx(e.PANE_M * x / z, rel=1e-11, abs=1e-14), (turn, j)
            assert bar_h == pytest.approx(e.PANE_M * height / z, rel=1e-11), (turn, j)


def test_beyond_d0_the_tall_end_appears_taller_all_the_way_round_and_nearer_it_changes_places_twice():
    def flips(w: e.Trapezoid) -> list[float]:
        ratios = [(t, e.picture(w, _rad(t))) for t in (k * 0.25 for k in range(1441))]
        taller = [(t, p.tall_h > p.short_h) for t, p in ratios]
        return [t for (t, a), (_, b) in itertools.pairwise(taller) if a != b]

    assert flips(EXHIBIT) == []
    assert flips(e.Trapezoid(distance_m=0.95)) == []
    # A real rectangle's ends change places in the picture twice a turn, where it stands square-on.
    assert flips(e.Trapezoid(taper=1.0)) == pytest.approx([90.0, 270.0], abs=0.25)
    near = e.Trapezoid(distance_m=0.8)
    places = flips(near)
    assert len(places) == 2
    # Where the picture's ends are equally tall, the believed window is square-on.
    for t in places:
        believed = math.degrees(e.believed_at_rad(near, _rad(t + 0.125)))
        assert abs(abs(believed) - 90) < 0.5


def test_at_d0_the_tall_end_turned_away_appears_as_tall_as_the_short_end():
    w = e.Trapezoid(distance_m=e.turning_distance_m(EXHIBIT) or 0.0)
    seen = e.picture(w, math.pi)
    assert seen.tall_h == pytest.approx(seen.short_h, rel=1e-12)


def test_beyond_d0_the_believed_window_swings_and_nearer_it_goes_round_once_a_turn():
    for w, turns in ((EXHIBIT, 0), (e.Trapezoid(distance_m=2.5), 0), (e.Trapezoid(distance_m=0.8), 1)):
        _, believed = e.believed_path_deg(w)
        assert (believed[-1] - believed[0]) / 360 == pytest.approx(turns, abs=1e-9)
        assert e.figures(w).swings == (turns == 0)
    # A rectangle turns as it turns.
    rect = e.Trapezoid(taper=1.0)
    for turn in TURNS_DEG:
        assert math.degrees(e.believed_at_rad(rect, _rad(turn))) % 360 == pytest.approx(turn % 360, abs=1e-9)


@pytest.mark.parametrize("w", (EXHIBIT, e.Trapezoid(distance_m=0.95), e.Trapezoid(taper=0.3, distance_m=4.0)))
def test_the_swing_and_where_it_turns_back_are_the_believed_turn_s_extremes(w: e.Trapezoid):
    shown = e.figures(w)
    assert shown.swing_deg is not None and shown.reversal_deg is not None
    steps = 36000
    believed = [(360 * j / steps, math.degrees(e.believed_at_rad(w, _rad(360 * j / steps)))) for j in range(steps)]
    top = max(believed, key=lambda tb: tb[1])
    bottom = min(believed, key=lambda tb: tb[1])
    assert top[1] - bottom[1] == pytest.approx(shown.swing_deg, abs=1e-5)
    assert top[0] == pytest.approx(shown.reversal_deg, abs=0.01)
    assert bottom[0] == pytest.approx(360 - shown.reversal_deg, abs=0.01)
    # Where it turns back, the believed window stands square on the true one.
    assert shown.reversal_deg - shown.swing_deg / 2 == pytest.approx(90, abs=1e-9)
    # Less than half a turn, as the source says, and centred on the eye.
    assert shown.swing_deg < 180
    assert top[1] == pytest.approx(-bottom[1], abs=1e-5)


def test_the_swing_narrows_with_distance_and_with_a_stronger_taper_and_a_rectangle_turns():
    widths = [e.figures(e.Trapezoid(distance_m=d)).swing_deg for d in (0.95, 1.2, 2.0, 4.0)]
    assert all(a is not None and b is not None and a > b for a, b in itertools.pairwise(widths))
    tapers = [e.figures(e.Trapezoid(taper=k)).swing_deg for k in (0.55, 0.5, 0.4, 0.3)]
    assert all(a is not None and b is not None and a > b for a, b in itertools.pairwise(tapers))
    # A weaker taper turns from the page's distance: D₀ = 0.3·1.65/0.35 = 1.41 m.
    assert not e.figures(e.Trapezoid(taper=0.65)).swings
    rect = e.figures(e.Trapezoid(taper=1.0))
    assert rect.turning_distance_m is None and rect.distance_ratio == 0 and not rect.swings
    assert rect.swing_deg is None and rect.reversal_deg is None


def test_the_painted_bars_divide_a_rectangle_seen_at_a_slant_into_equal_panes():
    assert e.mullions(EXHIBIT) == pytest.approx((1 / 7, 1 / 3, 3 / 5), rel=1e-15)
    assert e.mullions(e.Trapezoid(taper=1.0)) == pytest.approx((0.25, 0.5, 0.75), rel=1e-15)


def test_every_figure_the_page_states():
    shown = e.figures(EXHIBIT)
    # The window: 60 cm wide, 40 and 20 cm high, the eye 1.2 m from the thread, once in 12 s.
    assert (EXHIBIT.width_m, EXHIBIT.tall_m, shown.short_m, EXHIBIT.distance_m) == (0.6, 0.4, 0.2, 1.2)
    assert shown.period_s == 12.0
    # D₀ = 0.3 · 0.6/0.2 = 0.9 m; D/D₀ = 4/3.
    assert shown.turning_distance_m == pytest.approx(0.9, rel=1e-15)
    assert shown.distance_ratio == pytest.approx(4 / 3, rel=1e-15)
    # A swing of 97.2°, 48.6° to either side, turning back at 138.6° and 221.4°.
    assert round(shown.swing_deg or 0, 1) == 97.2
    assert round((shown.swing_deg or 0) / 2, 1) == 48.6
    assert round(shown.reversal_deg or 0, 1) == 138.6
    assert round(360 - (shown.reversal_deg or 0), 1) == 221.4
    # Square-on, taken for a rectangle turned 53.1° from square-on; its tall end 36.9° from pointing at the eye.
    assert round(shown.square_on_deg, 1) == 53.1
    assert round(math.degrees(e.believed_at_rad(EXHIBIT, _rad(90))), 1) == 36.9
    # Turned straight away, the tall end still appears 1.2 times as tall; straight at the eye, 3.33 times.
    assert shown.far_ratio == pytest.approx(1.2, rel=1e-15)
    assert round(shown.near_ratio, 2) == 3.33
    # Straight away and straight at the eye alike, the eye takes the tall end to point at it.
    assert e.believed_at_rad(EXHIBIT, math.pi) == pytest.approx(0, abs=1e-12)
    assert e.believed_at_rad(EXHIBIT, 0.0) == 0.0
    # The swing back takes 2.8 s of the 12, the swing forward 9.2 s.
    back = (360 - 2 * (shown.reversal_deg or 0)) / 360 * shown.period_s
    assert round(back, 1) == 2.8
    assert round(shown.period_s - back, 1) == 9.2
    # Nearer than 0.9 m the window is seen to turn; from 0.8 m it does.
    assert not e.figures(e.Trapezoid(distance_m=0.8)).swings
    # The trick's rectangle, as wide and as far: its far end appears 0.6 times as tall as its near one.
    assert e.figures(e.Trapezoid(taper=1.0)).far_ratio == pytest.approx(0.6, rel=1e-15)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"width_m": 0.05}, "wide"),
        ({"width_m": 4.0}, "wide"),
        ({"tall_m": 0.01}, "high"),
        ({"taper": 0.05}, "tenth"),
        ({"taper": 1.01}, "tenth"),
        ({"distance_m": 0.3}, "outside the circle"),
        ({"distance_m": 51.0}, "outside the circle"),
        ({"rpm": 0.0}, "turns more"),
        ({"rpm": 61.0}, "turns more"),
    ],
)
def test_the_engine_refuses_what_is_no_such_window(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        e.Trapezoid(**change)


def test_its_checks_hold():
    for result in checks.results("trapezoid"):
        assert result.deviation <= result.tolerance, result.key


def test_the_checks_words_numbers():
    by_key = {r.key: r for r in checks.results("trapezoid")}
    assert round(by_key["farthest"].expected, 2) == 1.2
    assert round(by_key["slant"].expected, 2) == 53.13
    assert by_key["oscillates"].expected == 0
    assert round(by_key["swing"].expected, 1) == 97.2
    assert round(by_key["reversal"].expected, 1) == 138.6
