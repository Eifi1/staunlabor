"""The slide drawn by hand against the physics its page states.

Every figure of the page's sentences is asserted here: the straight slide's 1.43 s against 1.02 s, 40 % more, over 3.16 and
3.57 m; both blocks after 0.3 s; the first corner's 0.16 s; the price of a centimetre across; Galileo's arc 1.6 % off; five
corners never better than the cycloid and within 1 % of it; the refusals; the checks held to their words.
"""

from __future__ import annotations

import json
import math
import random
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.fastestslide import CASES
from staunlabor.domain.experiments import drawn_slide as e
from staunlabor.domain.experiments import fastestslide_figures
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

START = e.Slide()
RUNS = (1.0, 1.3, math.pi / 2, 2.0, 3.0, 4.5, 6.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fastestslide"


def slide(run: float, depths: tuple[float, ...]) -> e.Slide:
    a, b, c, d, f = depths
    return e.Slide(run, (a, b, c, d, f))


def excess(run: float, depths: tuple[float, ...]) -> float:
    return e.figures(slide(run, depths)).excess_pct


def best_by_hand(run: float) -> tuple[float, ...]:
    """The five depths with the least time, each corner in turn by the golden section."""
    depths = list(e.best_depths(run))
    share = (math.sqrt(5) - 1) / 2
    for _ in range(12):
        for i in range(5):
            low, high = e.SHALLOWEST_M, e.deepest_m(run)
            for _ in range(30):
                a, b = high - share * (high - low), low + share * (high - low)
                with_a, with_b = [*depths], [*depths]
                with_a[i], with_b[i] = a, b
                if excess(run, tuple(with_a)) < excess(run, tuple(with_b)):
                    high = b
                else:
                    low = a
            depths[i] = (low + high) / 2
    return tuple(depths)


def test_the_page_starts_on_a_straight_slide_that_takes_40_percent_longer_than_the_fastest():
    f = fastestslide_figures(START)
    assert (START.run_m, e.DROP_M) == (3.0, 1.0)
    assert f"{f.time_s:.2f}" == "1.43" and f.time_s == pytest.approx(f.line_s, rel=1e-12)
    assert f"{f.best_s:.2f}" == "1.02" and f"{f.excess_pct:.0f}" == "40"
    assert f"{f.line_m:.2f}" == "3.16" and f"{f.best_m:.2f}" == "3.57"
    assert f.length_m == pytest.approx(f.line_m, rel=1e-12)


def test_the_time_of_a_crooked_slide_is_the_one_a_stepped_block_takes():
    """Newton's law along the pieces in steps of a tenth of a millisecond."""
    s = e.Slide(3.0, (0.3, 0.9, 0.7, 1.4, 0.5))
    points = list(zip((x * 3.0 for x in e.SHARES), (0.0, *s.depths_m, 1.0), strict=True))
    v = t = 0.0
    dt = 1e-5
    for (x1, y1), (x2, y2) in pairwise(points):
        length = math.hypot(x2 - x1, y2 - y1)
        a, way = G * (y2 - y1) / length, 0.0
        while way < length:
            way += v * dt + a * dt * dt / 2
            v += a * dt
            t += dt
    assert e.figures(s).time_s == pytest.approx(t, rel=1e-3)
    assert v == pytest.approx(e.figures(s).finish_m_s, rel=1e-3)


@pytest.mark.parametrize("run", RUNS)
def test_the_fastest_track_goes_through_the_finish_and_its_time_is_its_way_over_its_speed(run: float):
    f = e.figures(e.Slide(run_m=run, depths_m=(0.1, 0.2, 0.4, 0.6, 0.8)))
    end = e.best_place(run, f.best_s)
    assert end.x_m == pytest.approx(run, rel=1e-9) and end.y_m == pytest.approx(1.0, rel=1e-9)
    # Its chords, twenty thousand of them, each timed by the mean of its two speeds.
    bits = [e.best_place(run, f.best_s * i / 20_000) for i in range(20_001)]
    ways = [math.hypot(b.x_m - a.x_m, b.y_m - a.y_m) for a, b in pairwise(bits)]
    assert sum(ways) == pytest.approx(f.best_m, rel=1e-6)
    time = sum(2 * way / (a.speed_m_s + b.speed_m_s) for way, (a, b) in zip(ways, pairwise(bits), strict=True))
    assert time == pytest.approx(f.best_s, rel=1e-6)
    assert max(p.y_m for p in bits) == pytest.approx(f.best_deepest_m, rel=1e-6)
    assert f.best_deepest_m < e.deepest_m(run)


def test_after_three_tenths_the_fastest_block_is_39_cm_down_and_three_times_as_fast():
    best, line = e.best_place(3.0, 0.3), e.place(START, 0.3)
    assert f"{100 * best.x_m:.0f}" == "16" and f"{100 * line.x_m:.0f}" == "13"
    assert f"{100 * best.y_m:.0f}" == "39"
    assert 2.9 < best.speed_m_s / line.speed_m_s < 3.1


def test_the_first_corner_pulled_from_5_to_20_cm_saves_16_hundredths_and_helps_most():
    pulled = e.figures(e.Slide(3.0, (0.2, 0.2, 0.4, 0.6, 0.8)))
    f = e.figures(START)
    assert f"{f.time_s - pulled.time_s:.2f}" == "0.16"
    saved = []
    for i in range(5):
        times = []
        for cm in range(1, 221):
            depths = [*START.depths_m]
            depths[i] = cm / 100
            times.append(e.figures(slide(3.0, tuple(depths))).time_s)
        saved.append(f.time_s - min(times))
    assert max(saved) == saved[0]


def test_the_fastest_dips_24_cm_below_the_finish_and_every_block_arrives_at_the_same_speed():
    f = e.figures(START)
    assert f"{100 * (f.best_deepest_m - 1):.0f}" == "24"
    assert f"{f.finish_m_s:.2f}" == "4.43"
    for s in (START, e.Slide(3.0, (0.3, 0.9, 0.2, 1.4, 0.5))):
        assert e.place(s, 99.0).speed_m_s == pytest.approx(f.finish_m_s, rel=1e-12)
    # On its deepest point faster than at the finish, and more time saved than its longer way costs.
    assert math.sqrt(2 * G * f.best_deepest_m) > f.finish_m_s and f.best_m > f.line_m and f.best_s < f.line_s
    # Deeper than the finish from 1.6 m on.
    assert e.figures(e.Slide(1.5)).best_deepest_m == 1.0 and e.figures(e.Slide(1.6)).best_deepest_m > 1.0


def test_a_centimetre_across_costs_19_ms_at_the_top_of_the_straight_slide_and_2_on_the_fastest():
    f = e.figures(START)
    assert [f"{p:.1f}" for p in (f.prices[0], f.prices[-1], f.best_price)] == ["19.2", "2.3", "2.0"]
    laid = e.figures(slide(3.0, e.best_depths(3.0)))
    # Laid on the fastest, all but the first piece, which has the bend's sharpest part, cost the same to 4 %.
    assert max(laid.prices[1:]) / min(laid.prices[1:]) < 1.04
    # On the bend itself the same everywhere: the sine of its angle to the vertical over the speed.
    for t in (0.2, 0.5, 0.9):
        a, b = e.best_place(3.0, t - 1e-5), e.best_place(3.0, t + 1e-5)
        sine = (b.x_m - a.x_m) / math.hypot(b.x_m - a.x_m, b.y_m - a.y_m)
        assert 10 * sine / e.best_place(3.0, t).speed_m_s == pytest.approx(f.best_price, rel=1e-6)


@pytest.mark.parametrize("run", RUNS)
def test_a_corner_between_a_dear_piece_and_a_cheap_one_is_better_lower_unless_the_slide_climbs_after_it(run: float):
    """The chart's advice, on drawn slides: a bar half as tall again as the next, the corner between them 2 cm lower."""
    draw, tried = random.Random(1), 0
    for _ in range(800):
        depths = [round(draw.uniform(0.05, e.deepest_m(run) - 0.05), 2) for _ in range(5)]
        f = e.figures(slide(run, tuple(depths)))
        for i, after in enumerate([*depths[1:], e.DROP_M]):
            if f.prices[i] > 1.5 * f.prices[i + 1] and after >= depths[i]:
                lower = [*depths]
                lower[i] += 0.02
                assert e.figures(slide(run, tuple(lower))).time_s < f.time_s
                tried += 1
    assert tried > 100
    # Where it climbs, the same step can cost time.
    if run == 3.0:
        climbs = (0.5, 1.0, 1.6, 2.1, 2.1)
        assert e.figures(slide(run, climbs)).time_s < e.figures(slide(run, (*climbs[:4], 2.15))).time_s


def test_the_price_is_what_a_piece_costs_more_when_its_end_moves_across():
    y1, y2, dx, more = 0.05, 0.2, 0.45, 1e-6
    mean = (math.sqrt(2 * G * y1) + math.sqrt(2 * G * y2)) / 2
    slope = (math.hypot(dx + more, y2 - y1) - math.hypot(dx - more, y2 - y1)) / (2 * more * mean)
    # Seconds a metre are tenths of milliseconds a centimetre.
    assert e.figures(START).prices[1] == pytest.approx(10 * slope, rel=1e-6)


def test_galileos_quarter_circle_takes_1_6_percent_longer():
    round_way = next(c for c in CASES if c.key == "galileo").expected()
    assert f"{100 * (round_way / e.figures(e.Slide(1.0)).best_s - 1):.1f}" == "1.6"
    # The arc's corners lie on a circle of 1 m about a point 1 m right of the start.
    for share, depth in zip(e.SHARES[1:-1], e.arc_depths(1.0), strict=True):
        assert math.hypot(1.0 - share, depth) == pytest.approx(1.0, rel=1e-12)


@pytest.mark.parametrize("run", RUNS)
def test_five_corners_on_the_fastest_are_at_most_one_percent_slower_and_hardly_better_by_hand(run: float):
    laid = excess(run, e.best_depths(run))
    assert 0.4 < laid < 1.0
    found = excess(run, best_by_hand(run))
    assert 0.3 < found <= laid and laid - found < 0.1


def test_the_places_run_through_the_corners_and_stop_at_the_finish():
    s = e.Slide(3.0, (0.3, 0.9, 0.2, 1.4, 0.5))
    f = e.figures(s)
    assert e.place(s, 0.0) == e.Place(0.0, 0.0, 0.0)
    ways = [e.place(s, f.time_s * i / 400) for i in range(401)]
    assert all(b.x_m > a.x_m for a, b in pairwise(ways))
    assert (ways[-1].x_m, ways[-1].y_m) == pytest.approx((3.0, 1.0), rel=1e-9)
    # On a climb it slows down.
    assert e.place(s, f.time_s * 0.5).speed_m_s == pytest.approx(math.sqrt(2 * G * e.place(s, f.time_s * 0.5).y_m))


def test_impossible_slides_are_refused():
    with pytest.raises(ValueError, match="1 to 6 m along"):
        e.Slide(run_m=6.1)
    with pytest.raises(ValueError, match="1 to 6 m along"):
        e.best_place(0.5, 0.1)
    with pytest.raises(ValueError, match="five corners"):
        e.Slide(depths_m=(0.5,))  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="1 cm below the start"):
        e.Slide(depths_m=(0.0, 0.2, 0.4, 0.6, 0.8))
    with pytest.raises(ValueError, match="1 cm below the start"):
        e.Slide(depths_m=(0.1, 0.2, 2.3, 0.6, 0.8))


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("fastestslide")}
    assert len(found) == 6 and all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["straight", "price"]
    said = {
        "level": "0.709",
        "midway": "0.285",
        "way": "2.000",
        "galileo": "0.592",
        "straight": "1.428",
        "price": "2.028",
    }
    assert {k: f"{r.expected:.3f}" for k, r in found.items()} == said
    assert f"{found['galileo'].measured:.3f}" == "0.593" and f"{found['price'].measured:.2f}" == "2.04"
    f = e.figures(e.Slide(math.pi / 2))
    assert f"{f.best_s / 2:.3f}" == "0.355" and f"{f.line_m:.2f}" == "1.86"
    assert found["midway"].expected / (math.pi / 2) < 1 / 5
    assert f"{found['galileo'].expected * math.sqrt(G):.3f}" == "1.854"
    assert f"{e.figures(START).best_deepest_m:.3f}" == "1.239"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "hu", "it", "zh"])
def test_every_language_says_the_figures(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))
    page = json.dumps(words["experiments"]["fastestslide"], ensure_ascii=False).replace("\u00a0", " ")
    if code in ("es", "fr", "it", "hu"):
        page = page.replace(",", ".")
    said = (
        "3.57 m",
        "3.16 m",
        "1.02 s",
        "1.43 s",
        "39 cm",
        "0.16 s",
        "24 cm",
        "4.43 m/s",
        "19.2 ms",
        "2.3 ms",
        "2.0 ms",
    )
    for figure in said:
        assert figure in page, figure
