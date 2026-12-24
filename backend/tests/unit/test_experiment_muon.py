"""The slow clock's engine against the physics its page states.

Every figure in the page's sentences is asserted here: light's 660 m in a muon's
2.2 µs; the light clock's 3, 4 and 5 at 0.8 of light's speed, and the twins' 6
and 10 years; the factors 1.67, 5.0, 10.2 and 70.7; an airliner's 30 ns a day; Mount
Washington's 6.4 and 0.63 µs, nearly three mean lives, 75 arrived of a hundred
against 5, a way of 188 m; from 15 km 11 of a hundred against not one in a
billion; Frisch and Smith's 412 of 563, 73 of a hundred, their
factors 8.8 and 8.4 and its fall from 10.2 to 6.8; the CERN ring's 64.4 µs;
the hundred's decays against the law; both views agreeing; the refusals; and the
checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import muon_figures
from staunlabor.domain.experiments import time_dilation as engine

pytestmark = pytest.mark.unit

ARRIVED = engine.Setup(flown=1.0)
LIGHT = engine.LIGHT_M_S
#: Frisch and Smith 1963, abstract: the factor observed and the one they calculated, each with its error.
OBSERVED, CALCULATED = (8.8, 0.8), (8.4, 2.0)
#: Wikipedia, "Experimental testing of time dilation": the speeds on the summit and at sea level, and their factors.
SUMMIT, SEA = ((0.9950, 0.9954), 10.2), ((0.9881, 0.9897), 6.8)


def test_light_itself_comes_660_m_in_a_muon_s_mean_life():
    assert f"{engine.LIFE_S * 1e6:.1f}" == "2.2"
    assert round(LIGHT * engine.LIFE_S, -1) == 660


def test_the_light_clock_at_four_fifths_of_light_is_a_triangle_of_3_4_and_5():
    slow = engine.gamma(engine.CLOCK_SPEED)
    # While the light rises 3, it goes 3·γ in all and the clock 0.8 of that on.
    assert 3 * slow == pytest.approx(5) and engine.CLOCK_SPEED * 3 * slow == pytest.approx(4)
    assert math.hypot(engine.CLOCK_SPEED * 5, 3) == pytest.approx(5)
    # The twins: 4 light years out and back.
    years = 2 * 4 / engine.CLOCK_SPEED
    assert years == pytest.approx(10) and years / slow == pytest.approx(6)


@pytest.mark.parametrize(("speed", "factor"), [(0.8, "1.67"), (0.98, "5.03"), (0.9952, "10.22"), (0.9999, "70.71")])
def test_the_factor_grows_without_end_as_the_speed_nears_light_s(speed, factor):
    assert f"{engine.gamma(speed):.2f}" == factor


def test_a_clock_at_rest_is_not_slowed_and_an_airliner_s_loses_30_billionths_of_a_second_a_day():
    assert engine.gamma(0.0) == 1.0
    assert (engine.gamma(250 / LIGHT) - 1) * 86_400 == pytest.approx(30e-9, rel=0.02)


def test_from_mount_washington_75_of_a_hundred_arrive_and_5_if_all_clocks_ran_alike():
    assert engine.Setup() == engine.Setup(0.9952, 1917.0, 0.0)
    f = muon_figures(ARRIVED)
    assert f"{f.ours_s * 1e6:.1f}" == "6.4" and f"{f.theirs_s * 1e6:.2f}" == "0.63"
    assert 2.9 < f.ours_s / engine.LIFE_S < 3
    assert (f.left, f.left_alike) == (75, 5)
    assert f"{100 * f.share:.1f}" == "75.1" and f"{100 * f.share_alike:.1f}" == "5.4"
    assert f"{f.way_m:.0f}" == "188" and f"{f.life_s * 1e6:.1f}" == "22.4"
    start = muon_figures(engine.Setup())
    assert (start.left, start.left_alike, start.ours_now_s) == (100, 100, 0.0)


def test_from_15_km_11_of_a_hundred_arrive_and_not_one_in_a_billion_if_all_clocks_ran_alike():
    f = muon_figures(engine.Setup(height_m=engine.MADE_M, flown=1.0))
    assert (f.left, f.left_alike) == (11, 0)
    assert f.share_alike < 1e-9


def test_frisch_and_smith_counted_73_of_a_hundred_a_little_less_than_the_page_s_unslowed_75():
    assert round(100 * 412 / 563) == 73 < muon_figures(ARRIVED).left


def test_frisch_and_smith_s_factor_follows_from_their_count_and_lies_between_summit_and_sea():
    for (slow, fast), factor in (SUMMIT, SEA):
        assert engine.gamma(slow) < factor < engine.gamma(fast)
    (seen, seen_error), (worked_out, error) = OBSERVED, CALCULATED
    assert SEA[1] < worked_out < seen < SUMMIT[1]
    assert abs(seen - worked_out) < min(seen_error, error)
    # 412 of 563 left after the fall at the middle of the speeds on the way.
    ours = 1917 / ((SEA[0][0] + SUMMIT[0][1]) / 2 * LIGHT)
    assert ours / engine.LIFE_S / math.log(563 / 412) == pytest.approx(seen, abs=seen_error)


def test_in_cern_s_ring_the_muons_lived_64_microseconds():
    speed = math.sqrt(1 - 1 / 29.33**2)
    life = muon_figures(engine.Setup(speed=speed)).life_s
    assert f"{life * 1e6:.1f}" == "64.4" == f"{64.419:.1f}"
    # Within the measurement's own 0.058 µs; the check allows the authors' 0.2 % at 95 % confidence.
    assert abs(life - 64.419e-6) < 0.058e-6


@pytest.mark.parametrize("speed", [0.8, 0.95, 0.9952, 0.9999])
@pytest.mark.parametrize("height_m", [100.0, 1917.0, 15_000.0])
def test_the_muons_with_their_short_way_find_the_same_time_and_so_the_same_share(speed, height_m):
    f = muon_figures(engine.Setup(speed, height_m, 1.0))
    theirs = f.way_m / (speed * LIGHT)
    assert theirs == pytest.approx(f.theirs_s, rel=1e-12)
    assert f.share == pytest.approx(math.exp(-theirs / engine.LIFE_S), rel=1e-12)
    assert f.share == pytest.approx(math.exp(-f.ours_s / f.life_s), rel=1e-12)
    assert f.share > f.share_alike


def test_the_hundred_decay_along_the_law_to_half_a_muon():
    lives = [engine.life_s(k) for k in range(engine.MUONS)]
    assert lives == sorted(lives) and lives[0] > 0
    assert sum(lives) / engine.MUONS == pytest.approx(engine.LIFE_S, rel=0.01)
    for tenth in range(11):
        f = muon_figures(engine.Setup(flown=tenth / 10))
        assert abs(f.left - 100 * engine.surviving(f.theirs_now_s)) <= 0.5
        assert abs(f.left_alike - 100 * engine.surviving(f.ours_now_s)) <= 0.5


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"speed": 0.79}, "0.8 to 0.9999"),
        ({"speed": 1.0}, "0.8 to 0.9999"),
        ({"speed": math.nan}, "0.8 to 0.9999"),
        ({"height_m": 99.0}, "100 m to 15 km"),
        ({"height_m": 15_001.0}, "100 m to 15 km"),
        ({"flown": 1.1}, "from 0 to 1"),
        ({"flown": -0.1}, "from 0 to 1"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


@pytest.mark.parametrize("speed", [1.0, -0.1, math.inf])
def test_nothing_with_a_clock_flies_as_fast_as_light(speed):
    with pytest.raises(ValueError, match="slower than light"):
        engine.gamma(speed)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("muon")}
    assert list(by_key) == ["twin", "five", "summit", "way", "half", "ring"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['summit'].measured:.2f}" == "10.22"
    assert f"{by_key['way'].measured:.1f}" == "187.6"
    assert f"{by_key['half'].setting['height_m']:.0f}" == "456"
    assert f"{by_key['ring'].measured * 1e6:.2f}" == "64.44"
