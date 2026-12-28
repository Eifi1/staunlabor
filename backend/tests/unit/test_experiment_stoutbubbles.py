"""The bubbles that sink: the engine against the numbers its page states and against the papers they come from.

Every figure in the page's sentences is asserted here: a bubble's own speed, the clear film and its stream, the three ways a wall can stand, what
the bubbles' size and the slope change, the papers' numbers beside them; the refusals; the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stoutbubbles_figures as figures
from staunlabor.domain.experiments.sinking_bubbles import (
    ANGLE_DEG,
    BEER_KG_M3,
    BUBBLE_UM,
    GAS_KG_M3,
    GAS_PERCENT,
    GLASS_M,
    SLOPE_M,
    VISCOSITY,
    G,
    Setup,
)

pytestmark = pytest.mark.unit

PINT = Setup()
#: What the papers state beside the model: the pattern's speed down the glass, mm/s (Watamura and others), the time a glass takes to settle, s,
#: measured in Limerick, and the bubbles of lager and champagne, µm (Watamura and others).
PATTERN_MM_S = 35
SETTLED_S = 120
#: Limerick's own reckoning of that time, s, with bubbles of 122 µm and 2 % of gas: it "does not agree" with what they measured, they write.
RECKONED_S = 43
#: The share of gas in canned Guinness, %: measured in Osaka, and as Limerick gives it.
CANNED_PERCENT = (8, 5)
COARSE_UM = (300, 500)


def test_in_a_pint_glass_the_film_runs_35_mm_a_second_down_and_a_bubble_rises_only_1():
    f = figures(PINT)
    assert (round(f.stream_mm_s, 1), round(f.own_mm_s, 2), round(f.sinking_mm_s, 1)) == (35.2, 0.99, 34.3)
    assert round(f.stream_mm_s / f.own_mm_s) == 36
    assert (round(f.film_mm, 2), round(1000 * f.film_mm / PINT.bubble_um)) == (0.44, 7)
    assert round(f.ready_s, 1) == 1.7
    # The pattern in a real glass runs as fast, to the millimetre: a wave, not the beer itself, so the page calls it chance.
    assert f.stream_mm_s == pytest.approx(PATTERN_MM_S, rel=0.01)


def test_the_film_carries_the_clear_beer_that_the_slope_above_has_made():
    for setup in (PINT, Setup(5.0, 100.0, 3.0), Setup(20.0, 30.0, 10.0)):
        f = figures(setup)
        lean = math.radians(setup.angle_deg)
        thick = f.film_mm / 1000
        pull = (BEER_KG_M3 - GAS_KG_M3) * setup.gas_percent / 100 * G * math.cos(lean)
        steps = 2000
        # The speed at y from the wall: naught at the wall, no drag at the film's edge; added up over the film.
        speeds = [pull / VISCOSITY * (thick * y - y * y / 2) for y in ((i + 0.5) / steps * thick for i in range(steps))]
        assert sum(speeds) * thick / steps == pytest.approx(f.own_mm_s / 1000 * math.sin(lean) * SLOPE_M, rel=1e-6)
        assert max(speeds) == pytest.approx(f.stream_mm_s / 1000, rel=1e-5)
        assert f.film_mm == pytest.approx(f.ready_s * f.own_mm_s * math.sin(lean))


def test_the_steps_of_the_derived_cases_are_the_engines():
    f = figures(PINT)
    leaves = f.own_mm_s * math.sin(math.radians(15))
    made = leaves * 1000 * SLOPE_M
    assert (round(leaves, 3), round(made, 1), round(f.film_mm, 3)) == (0.256, 10.3, 0.436)
    assert (round(made / f.film_mm, 1), round(f.ready_s, 2)) == (23.5, 1.70)
    assert 1.5 * made / f.film_mm == pytest.approx(f.stream_mm_s)
    # On a wall of 1° the film is only as thick as three bubbles.
    assert round(1000 * figures(Setup(1.0)).film_mm / 61) == 3
    assert (round(1000 * SLOPE_M), round(100 * GLASS_M), round(BEER_KG_M3 - GAS_KG_M3)) == (40, 15, 1006)


def test_an_upright_wall_has_no_film_and_an_overhanging_one_lets_the_bubbles_rise():
    upright = figures(Setup(0.0))
    assert (upright.film_mm, upright.stream_mm_s, upright.ready_s) == (0, 0, 0)
    assert upright.sinking_mm_s == -upright.own_mm_s
    over = figures(Setup(-15.0))
    assert (over.film_mm, over.stream_mm_s) == (0, 0)
    assert round(over.sinking_mm_s, 2) == -0.96
    assert over.own_mm_s == upright.own_mm_s


def test_every_slope_from_one_degree_on_makes_every_bubble_of_the_sliders_sink():
    corners = [Setup(a, d, g) for a in range(1, 21) for d in range(30, 151, 10) for g in range(1, 11)]
    assert all(figures(s).sinking_mm_s > 0 for s in corners)
    assert all(figures(Setup(float(a), *BUBBLE_UM[:1], GAS_PERCENT[0])).sinking_mm_s < 0 for a in range(-20, 1))
    # Stokes's law and a smooth film hold at all of them.
    assert max(figures(s).reynolds for s in corners) < 0.5
    assert max(figures(s).film_mm for s in corners) < 1.8
    assert max(figures(s).stream_mm_s for s in corners) < 151


def test_five_degrees_already_bring_half_the_stream():
    five = figures(Setup(5.0))
    assert (round(five.film_mm, 2), round(five.stream_mm_s, 1)) == (0.30, 17.2)
    assert five.stream_mm_s / figures(PINT).stream_mm_s == pytest.approx(0.5, abs=0.02)


def test_twice_as_large_is_four_times_as_fast_by_itself():
    small, large = figures(Setup(bubble_um=61.0)), figures(Setup(bubble_um=122.0))
    assert large.own_mm_s / small.own_mm_s == pytest.approx(4)
    # The stream grows too, but by less: the bubbles sink fewer times as fast as they would rise.
    assert large.stream_mm_s / small.stream_mm_s == pytest.approx(4 ** (2 / 3))
    assert large.sinking_mm_s / large.own_mm_s < small.sinking_mm_s / small.own_mm_s
    # Lager's and champagne's are five to eight times as large as stout's.
    assert [round(coarse / PINT.bubble_um) for coarse in COARSE_UM] == [5, 8]


def test_the_glass_clears_in_two_and_a_half_minutes_where_two_were_measured():
    f = figures(PINT)
    assert round(f.settle_s / 60, 1) == 2.5
    assert SETTLED_S / 60 == 2
    assert f.settle_s == pytest.approx(1000 * GLASS_M / f.own_mm_s)


def test_with_limericks_bubbles_the_glass_clears_far_too_fast_here_as_in_their_own_reckoning():
    coarse = figures(Setup(bubble_um=122.0, gas_percent=2.0))
    assert round(coarse.settle_s) == 38
    assert coarse.settle_s < RECKONED_S < SETTLED_S / 2


def test_the_page_starts_with_the_gas_measured_in_osaka_and_its_slider_reaches_limericks():
    assert PINT.gas_percent == CANNED_PERCENT[0]
    assert GAS_PERCENT[0] < CANNED_PERCENT[1] < GAS_PERCENT[1]


def test_the_papers_numbers_for_a_bubble_of_122_micrometres_come_out():
    f = figures(Setup(bubble_um=122.0, gas_percent=2.0))
    assert f.own_mm_s == pytest.approx(3.96, abs=0.005)
    assert f.reynolds == pytest.approx(0.24, abs=0.005)


@pytest.mark.parametrize(
    "wrong",
    [
        {"angle_deg": ANGLE_DEG[0] - 1},
        {"angle_deg": ANGLE_DEG[1] + 1},
        {"bubble_um": 29.0},
        {"bubble_um": 151.0},
        {"gas_percent": 0.9},
        {"gas_percent": 10.1},
        {"angle_deg": math.nan},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


def test_the_check_cases_hold():
    found = results("stoutbubbles")
    assert [r.key for r in found] == ["own", "reynolds", "slower", "film", "stream", "ready"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["film", "stream", "ready"]
