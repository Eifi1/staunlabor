"""The whip that outruns sound: every figure the page's prose states, and the model against what it was derived from."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import whip_crack as engine
from staunlabor.domain.experiments.whip_crack import Whip, figures

PAGE = Whip()
STILL = replace(PAGE, pull_m_s=0.0)
EVEN = replace(PAGE, tip_share=1.0)
CORNERS = [
    Whip(length, tip, hand, pull, loop)
    for length, tip, hand, pull, loop in itertools.product(
        engine.LENGTH_M, engine.TIP_SHARE, engine.HAND_M_S, (0.0, 5.0), engine.LOOP_M
    )
]


def end(whip: Whip) -> engine.WhipFigures:
    return figures(whip, whip.loop_m)


def mass(tip: float, length: float, slices: int = 4000) -> float:
    """The last ``length`` of a cord of 3 m, summed over thin slices."""
    width = length / slices
    return sum((tip + (1 - tip) * (k + 0.5) * width / 3) ** 2 * width for k in range(slices))


def test_the_pages_whip_starts_at_10_and_its_tip_ends_at_727_metres_a_second():
    assert figures(PAGE, 3.0).tip_m_s == pytest.approx(10)
    assert end(PAGE).end_tip_m_s == pytest.approx(727, abs=0.5)
    assert end(PAGE).end_loop_m_s == pytest.approx(361, abs=0.5)
    assert engine.clock(PAGE)[-1] == pytest.approx(0.168, abs=0.0005)


def test_the_tip_outruns_sound_first_but_the_loop_cracks_with_11_centimetres_left():
    at = end(PAGE)
    assert at.tip_sound_m == pytest.approx(0.24, abs=0.005)
    assert at.crack_m == pytest.approx(0.107, abs=0.0005)
    assert figures(PAGE, at.crack_m).loop_m_s == pytest.approx(engine.SOUND_M_S)
    assert figures(PAGE, at.tip_sound_m).tip_m_s == pytest.approx(engine.SOUND_M_S)
    # The tip then has twice the speed of sound, and the pull on top.
    assert figures(PAGE, at.crack_m).tip_m_s == pytest.approx(2 * engine.SOUND_M_S + 5)


def test_at_the_end_a_2400th_of_the_mass_carries_all_the_energy_49_times_as_fast():
    at = end(PAGE)
    assert 1 / at.share == pytest.approx(2400, rel=0.01)
    assert at.gain == pytest.approx(49, abs=0.2)
    # Seen from the hand: 15 m/s at the start, 732 at the end.
    assert PAGE.hand_m_s + PAGE.pull_m_s == 15
    assert at.end_tip_m_s + PAGE.pull_m_s == pytest.approx(732, abs=0.5)
    assert at.momentum == pytest.approx(0.02, abs=0.0006)
    assert at.share * at.gain**2 == pytest.approx(1)
    assert at.momentum == pytest.approx(at.share * at.gain)


def test_without_the_pull_the_tip_reaches_488_and_nothing_cracks():
    at = end(STILL)
    assert at.end_tip_m_s == pytest.approx(488, abs=0.5)
    assert at.end_loop_m_s == pytest.approx(244, abs=0.5)
    assert at.tip_sound_m is not None
    assert at.crack_m is None
    # The least pull that cracks, to a tenth.
    assert end(replace(PAGE, pull_m_s=4.2)).crack_m is None
    assert end(replace(PAGE, pull_m_s=4.3)).crack_m is not None


def test_an_even_cord_stays_far_below_sound():
    at = end(EVEN)
    assert at.end_tip_m_s == pytest.approx(77, abs=0.5)
    assert at.gain == pytest.approx(5.5, abs=0.05)
    assert at.tip_sound_m is None and at.crack_m is None


def test_an_even_cord_never_cracks_at_any_setting():
    fastest = Whip(engine.LENGTH_M[1], 1.0, engine.HAND_M_S[1], engine.PULL_M_S[1], engine.LOOP_M[0])
    assert end(fastest).end_tip_m_s == pytest.approx(240, abs=0.5)


def test_the_last_half_of_the_cord_holds_a_seventh_of_the_mass():
    assert 1 / figures(PAGE, 1.5).share == pytest.approx(7, abs=0.1)


def test_the_end_of_the_run_lands_near_the_papers_rod():
    # Goriely and McMillen: loops of height L/5 and L/10; "between 2 and 3" even, "up to 9" at 1/20 of the area.
    thin = math.sqrt(1 / 20)
    gains = [end(Whip(2.0, tip, 10.0, 0.0, loop)).gain for tip in (1.0, thin) for loop in (0.4, 0.2)]
    assert gains == pytest.approx([2.2, 3.2, 4.8, 7.8], abs=0.05)
    # The page's loop is a thirtieth of its cord.
    assert PAGE.loop_m / PAGE.length_m == pytest.approx(1 / 30)


def test_the_energy_stays_and_the_momentum_falls_all_along():
    for whip in CORNERS:
        places = [whip.length_m + (whip.loop_m - whip.length_m) * k / 50 for k in range(51)]
        run = [figures(whip, max(whip.loop_m, x)) for x in places]
        start = whip.hand_m_s + whip.pull_m_s
        for at in run:
            assert at.share * (at.tip_m_s + whip.pull_m_s) ** 2 == pytest.approx(start**2)
            # Seen from the hand the loop runs half as fast as the tip.
            assert at.loop_m_s + whip.pull_m_s == pytest.approx((at.tip_m_s + whip.pull_m_s) / 2)
        assert [r.tip_m_s for r in run] == sorted(r.tip_m_s for r in run)
        assert [r.momentum for r in run] == sorted((r.momentum for r in run), reverse=True)


def test_the_moving_mass_is_the_cones_summed_slice_by_slice():
    for tip in (0.05, 0.3, 0.999999, 1.0):
        whip = replace(PAGE, tip_share=tip)
        for left in (0.1, 1.0, 2.9):
            assert engine.moving_share(whip, left) == pytest.approx(mass(tip, left) / mass(tip, 3.0), rel=1e-6)
            assert engine.left_at_share(whip, engine.moving_share(whip, left)) == pytest.approx(left, rel=1e-6)


def test_the_clock_agrees_with_small_steps_of_the_loop():
    for whip in (PAGE, EVEN):
        t, s, dt, times = 0.0, 0.0, 1e-6, engine.clock(whip)
        while s < whip.length_m - whip.loop_m:
            s += dt * engine.strand_m_s(whip, whip.length_m - s) / 2
            t += dt
        assert t == pytest.approx(times[-1], rel=1e-3)
        assert times == sorted(times)
        assert len(times) == engine.STEPS + 1


def test_every_corner_has_finite_figures_and_the_loop_never_runs_backwards():
    for whip in CORNERS:
        for left in (whip.length_m, whip.loop_m):
            at = figures(whip, left)
            assert at.loop_m_s >= 0
            assert all(math.isfinite(v) for v in vars(at).values() if v is not None)
        crack = figures(whip, whip.loop_m).crack_m
        assert (crack is not None) == (figures(whip, whip.loop_m).end_loop_m_s >= engine.SOUND_M_S)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"length_m": 0.9}, "length"),
        ({"tip_share": 0.0}, "thickness"),
        ({"hand_m_s": 16.0}, "hand's speed"),
        ({"pull_m_s": -1.0}, "pull"),
        ({"loop_m": math.nan}, "loop's height"),
        ({"hand_m_s": 5.0, "pull_m_s": 6.0}, "no faster"),
    ],
)
def test_it_refuses_a_whip_out_of_bounds(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_it_refuses_a_place_the_loop_does_not_reach():
    with pytest.raises(ValueError, match="as long as it is high"):
        figures(PAGE, 0.05)
    with pytest.raises(ValueError, match="piece of the cord"):
        engine.moving_share(PAGE, 0.0)


def test_every_check_case_holds():
    from staunlabor.domain.checks import whipcrack

    assert len(whipcrack.CASES) == 6
    for case in whipcrack.CASES:
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * abs(expected), case.key


def test_the_check_cases_state_these_figures():
    held = {r.key: r.measured for r in results("whipcrack")}
    assert held["mach"] == pytest.approx(2)
    assert held["even_rod"] == pytest.approx(3.16, abs=0.005)
    assert held["quarter"] == pytest.approx(20)
    assert held["cone"] == pytest.approx(0.145, abs=0.0005)
    assert held["clock"] == pytest.approx(0.4, abs=0.005)


def test_the_catalogue_carries_the_cases():
    assert {r.key for r in results("whipcrack")} == {"mach", "even_rod", "thin_rod", "quarter", "cone", "clock"}
