"""The engine of the still picture that seems to turn against what its page states.

Every figure in the page's sentences is asserted here: 0.10 and 0.40 one way, 0.20 and 0.30 the other, 0.5 and 0.5 together,
bent to 0.93 against 1.02; 35 per cent of the curve's most at the start, 65 the other way at the measured opposite pair; the
measured regions and the degree a second. The fold to S(g2) − S(g1) and where it is naught, the reversed order, the paper's
second equation written out, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import driftillusion_figures as figures
from staunlabor.domain.experiments import peripheral_drift as engine

pytestmark = pytest.mark.unit

PAGE = engine.Pattern()
GREYS = [float(g) for g in range(0, 101, 5)]


def _net(first: float, second: float, curve: str = "saturating", steepness: float = 3.0) -> float:
    return figures(engine.Pattern(first, second, curve, steepness)).net


def test_the_page_starts_with_the_measured_best_greys_and_an_assumed_curve():
    assert (PAGE.first_percent, PAGE.second_percent) == engine.STRONGEST == (20.0, 60.0)
    assert (PAGE.curve, PAGE.steepness, engine.BEFORE) == ("saturating", 3.0, 0.5)


def test_what_was_measured_in_2017_is_kept_as_the_abstract_has_it():
    assert (engine.MARKED_FIRST, engine.MARKED_SECOND) == ((0.0, 25.0), (20.0, 75.0))
    assert engine.OPPOSITE == (70.0, 95.0)
    assert engine.MEASURED_DEG_S == 1.0


def test_before_the_curve_both_sides_pull_with_a_half_whatever_the_greys():
    f = figures(PAGE)
    assert [round(x, 2) for x in f.raw] == [-0.10, -0.40, 0.20, 0.30]
    for first in GREYS:
        for second in GREYS:
            a, b, c, d = figures(engine.Pattern(first, second)).raw
            assert -a - b == pytest.approx(0.5) and c + d == pytest.approx(0.5)
            assert _net(first, second, "straight") == 0


def test_the_curve_cuts_the_uneven_pair_more():
    f = figures(PAGE)
    assert [f"{x:.2f}" for x in f.bent] == ["-0.23", "-0.70", "0.43", "0.59"]
    assert (f"{f.against:.2f}", f"{f.along:.2f}", f"{f.net:.3f}") == ("0.93", "1.02", "0.085")
    assert f.direction == 1


def test_the_model_s_best_is_black_and_half_and_its_strengths_are_not_the_eye_s():
    best = max((_net(a, b), a, b) for a in GREYS for b in GREYS if a <= b)
    worst = min((_net(a, b), a, b) for a in GREYS for b in GREYS if a <= b)
    assert best[1:] == (0.0, 50.0) and worst[1:] == (50.0, 100.0)
    assert best[0] == pytest.approx(-worst[0])
    assert figures(engine.Pattern(0.0, 50.0)).share == pytest.approx(1)
    assert f"{100 * (figures(PAGE).share or 0):.0f}" == "35"
    assert f"{100 * (figures(engine.Pattern(*engine.OPPOSITE)).share or 0):.0f}" == "-65"


@pytest.mark.parametrize("curve", ["saturating", "accelerating"])
@pytest.mark.parametrize("steepness", [0.5, 3.0, 20.0])
def test_the_sum_is_naught_only_for_equal_greys_and_greys_that_add_up_to_white(curve: str, steepness: float):
    way = 1 if curve == "saturating" else -1
    for first in GREYS:
        for second in GREYS:
            f = figures(engine.Pattern(first, second, curve, steepness))
            # Nearer to the middle than the other: the greater S.
            nearer = abs(first - 50) - abs(second - 50)
            assert f.direction == way * ((nearer > 0) - (nearer < 0))
            assert -1 - 1e-9 <= (f.share or 0) <= 1 + 1e-9


def test_the_measured_region_lies_on_the_usual_side_of_the_model_but_for_its_corners():
    for first in (0.0, 10.0, 24.0):
        for second in (30.0, 60.0, 75.0):
            assert _net(first, second) > 0
    assert _net(25.0, 75.0) == 0 and _net(20.0, 20.0) == 0


def test_the_reversed_order_turns_the_other_way():
    for first, second in ((20.0, 60.0), (5.0, 50.0), (70.0, 95.0)):
        assert _net(second, first) == pytest.approx(-_net(first, second))


def test_the_sum_is_the_paper_s_second_equation():
    def f(x: float) -> float:
        return math.atan(4 * x) / math.atan(4)

    for g1, g2 in ((0.2, 0.6), (0.7, 0.95), (0.33, 0.12)):
        gp, gb, gw = 0.5, 0.0, 1.0
        whole = f(gp * gb - gp * g1) + f(gp * g1 - gp * gw) + f(gp * gw - gp * g2) + f(gp * g2 - gp * gb)
        assert _net(100 * g1, 100 * g2, steepness=4.0) == pytest.approx(whole)


def test_a_detector_taken_literally_gives_the_opposite_sign_and_the_regions_still_run_opposite_ways():
    def f(x: float) -> float:
        return math.atan(3 * x) / math.atan(3)

    def ring(before: list[float], now: list[float]) -> float:
        """Left before times right now, less the reverse, bent and summed round a ring: the detector of the page ``phi``."""
        places = range(len(now))
        return sum(f(before[i - 1] * now[i] - before[i] * now[i - 1]) for i in places)

    # It is a detector of movement to the right: each pattern really moved by one place gives a positive sum.
    for pattern in ([0.0, 0.0, 1.0, 0.0, 0.0], [1.0, 1.0, 0.0, 1.0, 1.0], [0.0, 0.2, 1.0, 0.6]):
        assert ring(pattern, pattern[-1:] + pattern[:-1]) > 0
    for first, second in (engine.STRONGEST, engine.OPPOSITE):
        appears = ring([engine.BEFORE] * 4, [0.0, first / 100, 1.0, second / 100])
        assert appears == pytest.approx(-_net(first, second))
    assert _net(*engine.STRONGEST) > 0 > _net(*engine.OPPOSITE)


def test_the_accelerating_curve_undoes_the_saturating_one_and_both_keep_the_ends():
    for k in (0.5, 3.0, 20.0):
        for x in (-1.0, -0.3, 0.0, 0.7, 1.0):
            there = engine._bend(x, "saturating", k)
            assert engine._bend(there, "accelerating", k) == pytest.approx(x)
        assert engine._bend(1.0, "saturating", k) == engine._bend(1.0, "straight", k) == 1


def test_a_straight_curve_has_no_strongest_pair():
    assert figures(replace(PAGE, curve="straight")).share is None


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"first_percent": -1.0}, "0 to 100"),
        ({"second_percent": 101.0}, "0 to 100"),
        ({"second_percent": math.nan}, "0 to 100"),
        ({"curve": "round"}, "saturating, straight or accelerating"),
        ({"steepness": 0.4}, r"0\.5 to 20"),
        ({"steepness": math.nan}, r"0\.5 to 20"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("driftillusion")}
    assert list(found) == ["straight", "valley", "opposite", "as_strong", "accelerating", "by_hand"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["by_hand"]
    assert f"{found['by_hand'].expected:.4f}" == "0.0846"
