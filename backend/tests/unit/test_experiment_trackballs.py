"""The followed balls' engine against what their page states.

Every figure in the page's catalogue sentences is asserted here: the sources' five of ten, eight and one, 7, 4 and 2.6
times a second, 87 and 40 %; the page's ten balls, four targets, 4 diameters a second and 70 ms a look; a round of
280 ms in which a ball goes 1.12 diameters; the model's limits of 7.1, 3.6, 2.4 and 1.8; what it keeps at 1, 4 and 8
diameters a second; the balls' own ways; the correction for guessing; the refusals; the checks.
"""

from __future__ import annotations

import math
from itertools import combinations, pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import object_tracking as ot
from staunlabor.domain.experiments import trackballs_figures

pytestmark = pytest.mark.unit

PAGE = ot.Setup()
#: Pylyshyn and Storm (1988), abstract: what a look going round could reach by their estimate, and what people did, %.
SERIAL_PCT, PEOPLE_PCT = 40, 87


def test_the_page_starts_with_four_of_ten_balls():
    assert (PAGE.balls, PAGE.targets, PAGE.speed, PAGE.look_ms) == (10, 4, 4.0, 70)
    assert (ot.MOVING_MS, ot.RUNS, ot.MOST_TARGETS, ot.MOST_BALLS) == (8000, 40, 8, 16)
    assert (ot.WIDTH, ot.HEIGHT) == (18.0, 12.0)
    assert SERIAL_PCT < PEOPLE_PCT / 2


def test_a_round_of_four_looks_takes_280_ms_and_a_ball_goes_a_diameter():
    f = trackballs_figures(PAGE)
    assert f.round_ms == 280 and f"{f.gone:.2f}" == "1.12"
    assert f"{f.limit_hz:.1f}" == "1.8"


def test_one_look_set_by_the_first_measurement_comes_near_the_other_two():
    assert ot.MEASURED_HZ == (7.0, 4.0, 2.6)
    model = [trackballs_figures(ot.Setup(targets=n)).limit_hz for n in (1, 2, 3)]
    assert [f"{hz:.1f}" for hz in model] == ["7.1", "3.6", "2.4"]
    # A tenth too low for two and three.
    assert [round(100 * (hz / seen - 1)) for hz, seen in zip(model, ot.MEASURED_HZ, strict=True)] == [2, -11, -8]
    # 70 ms is the nearest step of 10 to the first.
    assert min(range(20, 310, 10), key=lambda ms: abs(1000 / (2 * ms) - 7.0)) == PAGE.look_ms


def test_what_the_model_keeps_hangs_on_the_speed():
    slow, page, fast = (ot.means(ot.Setup(speed=v)) for v in (1.0, 4.0, 8.0))
    assert slow == [1, 2, 3, 4, 5, 6, 7, 8]
    assert page[:3] == [1, 2, 3] and f"{page[3]:.1f}" == "2.9"
    # Fast, only a single one is safe.
    assert fast[0] == 1 and f"{fast[1]:.1f}" == "1.1" and fast[2] < 1
    # With more balls about, fewer are left.
    assert f"{ot.means(ot.Setup(balls=16))[3]:.1f}" == "2.6"


def test_with_a_quicker_look_four_are_no_trouble():
    assert ot.means(ot.Setup(look_ms=40))[3] == 4
    assert ot.means(ot.Setup(look_ms=140))[3] < 1.5


def test_the_balls_keep_their_speed_their_distance_and_the_frame():
    for s in (PAGE, ot.Setup(balls=16, speed=20.0), ot.Setup(balls=16, targets=8, speed=0.5)):
        stride = s.speed * ot.STEP_MS / 1000
        for seed in (1, 77, 2**32 - 1):
            track = ot.tracks(s, seed)
            assert len(track) == 801 and all(len(now) == s.balls for now in track)
            for before, after in pairwise(track):
                for a, b in zip(before, after, strict=True):
                    assert math.dist(a, b) == pytest.approx(stride, rel=1e-9)
                    assert -stride <= b[0] - 0.5 <= ot.WIDTH - 1 + stride
                    assert -stride <= b[1] - 0.5 <= ot.HEIGHT - 1 + stride
            assert min(math.dist(a, b) for a, b in combinations(track[0], 2)) > ot.APART
            # They never lie on each other, however crowded.
            assert min(math.dist(a, b) for now in track[::5] for a, b in combinations(now, 2)) > 1


def test_a_seed_gives_the_same_field_whichever_balls_are_followed():
    assert ot.tracks(PAGE, 5) == ot.tracks(ot.Setup(targets=1), 5) != ot.tracks(PAGE, 6)
    # A look's length does not move the balls.
    assert ot.tracks(PAGE, 5) == ot.tracks(ot.Setup(look_ms=200), 5)


def test_the_look_goes_round_and_takes_the_nearest_ball():
    track = ot.tracks(PAGE, 3)
    row = ot.looks(PAGE, track)
    assert len(row) == 8000 // 70
    assert [look.target for look in row[:6]] == [0, 1, 2, 3, 0, 1]
    last = {k: track[0][k] for k in range(4)}
    for look in row:
        now = track[look.ms // 10]
        assert math.dist(now[look.ball], last[look.target]) == min(math.dist(b, last[look.target]) for b in now)
        last[look.target] = now[look.ball]


def test_two_looks_on_one_ball_count_once():
    row = [ot.Look(70, 0, 1), ot.Look(140, 1, 1), ot.Look(210, 2, 7)]
    # Balls 1, 1, 7 and the fourth not looked at yet: two targets left.
    assert ot.held(PAGE, row) == 2
    assert ot.held(PAGE, []) == 4


def test_the_correction_takes_lucky_guesses_out():
    assert ot.followed(10, 4, 3) == pytest.approx(2.8)
    assert ot.followed(10, 4, 4) == 4 and ot.followed(10, 4, 0) == ot.followed(10, 4, 1) == 0
    for balls in range(3, 17):
        for targets in range(1, min(8, balls - 2) + 1):
            for right in range(targets + 1):
                k = ot.followed(balls, targets, right)
                assert 0 <= k <= right
                if k:
                    # K are known; each of the other guesses falls on one of the other targets by chance.
                    assert k + (targets - k) ** 2 / (balls - k) == pytest.approx(right)
    # Blind guesses hit four tenths of the four.
    assert PAGE.targets**2 / PAGE.balls == 1.6


def test_the_engine_refuses_what_the_page_cannot_show():
    for change, words in (
        ({"targets": 0}, "1 to 8 balls"),
        ({"targets": 9, "balls": 16}, "1 to 8 balls"),
        ({"targets": True}, "1 to 8 balls"),
        ({"balls": 5}, "two balls more"),
        ({"balls": 17}, "at most 16"),
        ({"speed": 0.4}, "0.5 to 20"),
        ({"speed": math.nan}, "0.5 to 20"),
        ({"look_ms": 75}, "steps of 10"),
        ({"look_ms": 310}, "20 to 300 ms"),
    ):
        with pytest.raises(ValueError, match=words):
            ot.Setup(**change)  # type: ignore[arg-type]
    for seed in (-1, 2**32, 1.0, True):
        with pytest.raises(ValueError, match="32 bits"):
            ot.tracks(PAGE, seed)  # type: ignore[arg-type]
    for balls, targets, right in ((10, 4, 5), (10, 4, -1), (4, 4, 2)):
        with pytest.raises(ValueError, match="were named"):
            ot.followed(balls, targets, right)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("trackballs")}
    assert list(found) == ["one", "two", "three", "eight", "guess", "row"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert [f"{found[k].measured:.2f}" for k in ("one", "two", "three")] == ["7.14", "3.57", "2.38"]
    assert found["eight"].measured == 8 and found["guess"].expected == pytest.approx(2.8)
    assert f"{found['row'].measured:.2f}" == "1.79"
