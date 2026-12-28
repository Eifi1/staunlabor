"""The high throw into the basket: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

import pytest

from staunlabor.domain.checks import freethrow as checks
from staunlabor.domain.experiments import basketball_arc as engine
from staunlabor.domain.experiments import freethrow_figures

PAGE = engine.Place()
HAND = engine.Hand()
BASKET = engine.basket(PAGE)
PAPER = engine.Place(2.0, 4.6)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/freethrow"

#: Barzykina's Table I: the angle of each of the 25 throws, degrees, and whether it went in.
TABLE_I = (
    *((55.71, 1), (56.69, 1), (58.29, 0), (55.68, 1), (55.10, 0), (58.46, 0), (56.74, 1), (54.65, 0), (57.38, 1)),
    *((57.09, 1), (55.40, 1), (56.28, 0), (56.58, 1), (56.24, 0), (56.10, 1), (56.32, 1), (56.04, 0), (54.86, 0)),
    *((56.68, 0), (53.89, 0), (54.74, 1), (55.79, 1), (53.28, 0), (55.10, 0), (56.18, 1)),
)
#: As the same paper quotes the NBA's data: players 190 cm tall on average, Stephen Curry, James Harden, degrees.
NBA_DEG = (54.6, 58.1, 49.6)
#: FIBA's rules: the free-throw line from the end line, and the ring's middle from it, m.
LINE_M, RING_FROM_END_M = 5.80, 1.575


def best(place: engine.Place = PAGE, hand: engine.Hand = HAND) -> engine.Best:
    return engine.best_aim(engine.basket(place), hand)


def nearest(place: engine.Place, aim: engine.Aim, edge_x: float) -> float:
    """How near the ball's middle comes to an edge of the ring, by small steps along the flight past it."""
    a = math.radians(aim.angle_deg)
    least = math.inf
    for i in range(-15_000, 15_001):
        x = edge_x + i / 50_000
        y = place.height_m + x * math.tan(a) - 4.905 * (x / (aim.speed_m_s * math.cos(a))) ** 2
        least = min(least, math.hypot(x - edge_x, y - 3.05))
    return least


def test_the_page_starts_at_a_free_throw_that_only_just_goes_in():
    aim = engine.Aim()
    assert (PAGE.height_m, PAGE.distance_m, aim.angle_deg, aim.speed_m_s) == (2.0, 4.2, 45.0, 7.45)
    assert freethrow_figures(PAGE, aim).outcome == "back"
    assert f"{100 * engine.chance(BASKET, aim, HAND):.0f}" == "15"
    assert round(LINE_M - RING_FROM_END_M, 3) == 4.225
    assert (2 * engine.BALL_M, 2 * engine.RING_M, engine.RIM_M) == (0.24, 0.46, 3.05)


def test_the_best_throw_and_forty_five_degrees():
    top = best()
    assert f"{top.angle_deg:.0f} {top.speed_m_s:.2f} {100 * top.chance:.0f}" == "58 7.40 56"
    assert f"{100 * engine.best_at(BASKET, 45.0, HAND).chance:.0f}" == "15"
    # A few degrees do not matter: at most a tenth less from 54° to 63°.
    assert all(engine.best_at(BASKET, angle, HAND).chance > 0.9 * top.chance for angle in range(54, 64))
    # A hundred throws scatter by about five about the mean.
    assert f"{math.sqrt(100 * top.chance * (1 - top.chance)):.0f}" == "5"


def test_the_opening_and_the_room_in_the_speed():
    told = []
    for angle in (45.0, 58.0):
        speed = engine.best_at(BASKET, angle, HAND).speed_m_s
        f = freethrow_figures(PAGE, engine.Aim(angle, speed))
        told.append(f"{f.descent_deg:.0f} {100 * f.slit_m:.0f} {100 * (f.fast_m_s - f.slow_m_s):.0f}")
    assert told == ["27 21 3", "48 34 13"]


def test_the_speeds():
    f = freethrow_figures(PAGE, engine.Aim())
    assert f"{f.slowest_deg:.1f} {f.slowest_m_s:.2f}" == "52.0 7.26"
    assert f"{engine.best_at(BASKET, f.slowest_deg, HAND).speed_m_s:.1f}" == "7.3"
    assert f"{engine.best_at(BASKET, 70.0, HAND).speed_m_s:.1f}" == "8.4"


def test_other_hands_and_other_heights():
    hands = [best(hand=engine.Hand(1.0, 2.0)), best(hand=engine.Hand(2.0, 1.0))]
    assert [f"{b.angle_deg:.0f}" for b in hands] == ["64", "55"]
    places = [best(engine.Place(2.4)), best(engine.Place(1.6))]
    assert [f"{b.angle_deg:.0f}" for b in places] == ["55", "61"]


def test_where_the_window_opens_and_where_nothing_is_touched():
    assert f"{freethrow_figures(PAGE, engine.Aim()).flattest_deg:.1f}" == "42.3"

    def clean(angle: float) -> bool:
        f = freethrow_figures(PAGE, engine.Aim(angle, 7.4))
        return f.clean_m_s is not None

    first = next(i / 100 for i in range(4500, 5500) if clean(i / 100))
    assert f"{first:.1f}" == "48.1"
    # On a straight path: clear of both edges, and in by the paper's rule.
    assert f"{math.degrees(math.asin(0.12 / 0.23)):.0f} {math.degrees(math.asin(0.12 / 0.34)):.0f}" == "31 21"


@pytest.mark.parametrize(
    "place",
    [PAGE, PAPER, engine.Place(1.2, 1.5), engine.Place(2.6, 1.5), engine.Place(1.2, 8.0), engine.Place(2.6, 8.0)],
)
def test_through_a_slit_narrower_than_the_ball_nothing_passes_untouched(place: engine.Place):
    for angle in range(30, 81):
        f = freethrow_figures(place, engine.Aim(float(angle), 7.0))
        if f.clean_m_s is None:
            continue
        for share in (0.001, 0.5, 0.999):
            speed = f.slow_m_s + share * (f.clean_m_s - f.slow_m_s)
            now = freethrow_figures(place, engine.Aim(float(angle), speed))
            assert now.outcome == "clean"
            assert now.slit_m > 0.24


def test_the_real_throwers():
    assert len(TABLE_I) == 25
    assert sum(scored for _, scored in TABLE_I) == 13
    assert f"{sum(angle for angle, _ in TABLE_I) / 25:.0f}" == "56"
    text = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["freethrow"]["model"]["players"]
    assert re.findall(r"([\d.]+)°", text) == [*map(str, NBA_DEG), "56"]


@pytest.mark.parametrize("aim", [(45.0, 7.45), (50.0, 7.29), (58.0, 7.34), (58.0, 7.43), (58.0, 7.44), (70.0, 8.4)])
def test_the_outcome_by_following_the_ball(aim: tuple[float, float]):
    thrown = engine.Aim(*aim)
    outcome = freethrow_figures(PAGE, thrown).outcome
    assert outcome in ("clean", "back")
    assert nearest(PAGE, thrown, 4.2 - 0.23) >= 0.12 - 1e-6
    assert (nearest(PAGE, thrown, 4.2 + 0.23) >= 0.12) == (outcome == "clean")


@pytest.mark.parametrize("place", [PAGE, PAPER, engine.Place(1.2, 1.5), engine.Place(2.8, 9.0)])
def test_the_bounds_graze_the_edges(place: engine.Place):
    flattest = freethrow_figures(place, engine.Aim()).flattest_deg
    for angle in (flattest + 1, (flattest + 80) / 2, 80.0):
        f = freethrow_figures(place, engine.Aim(angle, 8.0))
        assert nearest(place, engine.Aim(angle, f.slow_m_s), place.distance_m - 0.23) == pytest.approx(0.12, abs=1e-5)
        if f.clean_m_s is not None:
            grazing = engine.Aim(angle, f.clean_m_s)
            assert nearest(place, grazing, place.distance_m + 0.23) == pytest.approx(0.12, abs=1e-5)
            assert f.slow_m_s <= f.clean_m_s <= f.fast_m_s


def test_the_chance_is_what_many_throws_come_to():
    aim = engine.Aim(58.4, 7.4)
    hits = sum(t.scores for seed in range(1, 11) for t in engine.throws(PAGE, aim, HAND, 1000, seed))
    # 10 000 throws: one standard deviation is half a per cent.
    assert hits / 10_000 == pytest.approx(engine.chance(BASKET, aim, HAND), abs=0.015)


def test_the_best_aim_beats_a_grid():
    top = best().chance
    grid = [engine.chance(BASKET, engine.Aim(a / 2, v / 100), HAND) for a in range(100, 140) for v in range(720, 780)]
    assert top >= max(grid) > top - 1e-3


@pytest.mark.parametrize("hand", [(0.1, 0.1), (0.3, 0.1), (5.0, 0.1), (0.1, 5.0)])
@pytest.mark.parametrize("distance_m", [4.2, 6.75, 8.0])
def test_the_best_aim_beats_a_grid_at_the_sliders_ends(distance_m: float, hand: tuple[float, float]):
    b, held = engine.basket(engine.Place(2.0, distance_m)), engine.Hand(*hand)
    top = engine.best_aim(b, held).chance
    assert top > 0.1
    for angle in range(44, 76, 4):
        at = engine.best_at(b, float(angle), held).chance
        slowest = min(b.slow)
        grid = max(engine.chance(b, engine.Aim(float(angle), slowest * (0.95 + i / 500)), held) for i in range(200))
        assert at > grid - 0.02
        assert top > grid - 1e-3


def test_four_outcomes_and_a_throw_that_stays_below():
    seen = [freethrow_figures(PAGE, engine.Aim(58.0, v)).outcome for v in (7.2, 7.4, 7.44, 7.6)]
    assert seen == ["short", "clean", "back", "long"]
    low = freethrow_figures(PAGE, engine.Aim(30.0, 4.0))
    assert low.outcome == "short"
    assert low.descent_deg is None
    assert low.slit_m is None
    assert low.slow_m_s is None


def test_the_engine_refuses():
    for bad in (1.1, 2.9, math.nan):
        with pytest.raises(ValueError, match=r"1\.2 to 2\.8 m up"):
            engine.Place(bad)
    with pytest.raises(ValueError, match=r"1\.5 to 9 m away"):
        engine.Place(2.0, 9.1)
    with pytest.raises(ValueError, match="20 to 85 degrees"):
        engine.Aim(86.0)
    with pytest.raises(ValueError, match="3 to 20 m/s"):
        engine.Aim(45.0, math.inf)
    with pytest.raises(ValueError, match=r"0\.1 to 5 degrees"):
        engine.Hand(0.0)
    with pytest.raises(ValueError, match=r"0\.1 to 10 per cent"):
        engine.Hand(1.0, 11.0)
    for count in (0, 1001, True):
        with pytest.raises(ValueError, match="1 to 1000 throws"):
            engine.throws(PAGE, engine.Aim(), HAND, count, 1)


def test_the_checks_hold():
    assert [c.key for c in checks.CASES] == ["flattest", "room", "halfway", "slit", "share", "steady"]
    for case in checks.CASES:
        assert abs(case.measured() / case.expected() - 1) <= case.tolerance, case.key
    figures = {c.key: c.measured() for c in checks.CASES}
    assert f"{figures['flattest']:.2f} {figures['halfway']:.2f} {figures['slit']:.2f}" == "40.82 52.02 20.57"
    assert f"{figures['share']:.0f} {figures['steady']:.2f}" == "59 52.94"
    # The other end of the paper's range: the same least speed at 47° as at 57.5°.
    assert f"{freethrow_figures(PAPER, engine.Aim(47.0, 7.6)).slow_m_s:.2f}" == "7.59"
