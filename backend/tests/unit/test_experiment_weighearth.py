"""Weighing the Earth (``cavendish_balance.py``): every figure the page's prose states, the arm against its closed solution,
and Cavendish's own table."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import weighearth as checks
from staunlabor.domain.experiments import cavendish_balance as engine

PAGE = engine.Balance()
GRAIN_KG = 6.479891e-5

#: The densities of his table, p. 520, experiments 1 to 17.
HIS_DENSITIES = [
    5.5, 5.61, 4.88, 5.07, 5.26, 5.55, 5.36, 5.29, 5.58, 5.65, 5.57, 5.53, 5.62, 5.29, 5.44,
    5.34, 5.79, 5.1, 5.27, 5.39, 5.42, 5.47, 5.63, 5.34, 5.46, 5.3, 5.75, 5.68, 5.85,
]  # fmt: skip

#: His arm after half an hour beside lead warmed by lamps, and beside lead that was not, divisions aside (1798).
WARM_DIVISIONS, USUAL_DIVISIONS = 14, 3


def read(balance: engine.Balance, moved_at: int | None = None) -> tuple[float | None, float | None]:
    """The places read on side A and then on side B, the lead moved after the kept moment ``moved_at``, or at the end."""
    first = engine.run(balance, -1, engine.rest_mm(balance, 0) or 0.0, 0.0)
    at = len(first.s_mm) - 1 if moved_at is None else moved_at
    return first.reading_mm, engine.run(balance, 1, first.s_mm[at], first.v_mm_s[at]).reading_mm


def test_the_lead_draws_the_ball_almost_four_millimetres_aside():
    shown = engine.figures(PAGE)
    assert shown.pull_nn == pytest.approx(152, abs=0.5)
    assert shown.aside_mm == pytest.approx(3.7, abs=0.05)
    assert engine.rest_mm(PAGE, 1) == pytest.approx(3.8, abs=0.05)
    assert engine.rest_mm(PAGE, -1) == pytest.approx(-engine.rest_mm(PAGE, 1), rel=1e-12)
    assert engine.rest_mm(PAGE, 0) == 0


def test_the_earth_follows_from_the_lead_by_comparison_alone():
    millions = engine.figures(PAGE).weight_millions
    further = engine.EARTH_M / (PAGE.gap_cm / 100)
    assert millions == pytest.approx(47, abs=0.5)
    assert further == pytest.approx(28e6, rel=0.02)
    assert PAGE.lead_kg * millions * 1e6 * further**2 == pytest.approx(6e24, rel=0.01)
    earth = engine.figures(PAGE).earth
    assert earth.density_g_cm3 == pytest.approx(5.51, abs=0.005)
    assert earth.earth_kg == pytest.approx(5.972e24, rel=0.002)


def test_the_balance_is_cavendishs():
    assert pytest.approx(0.73, abs=0.001) == engine.BALL_KG
    assert 1.8 < engine.ARM_M < 1.9
    assert pytest.approx(158, abs=0.1) == 2_439_000 * GRAIN_KG
    assert pytest.approx(22.5, abs=0.03) == 8.85 * 2.54
    # Half a swing: 6'57", and about a quarter of an hour with the first wire.
    assert pytest.approx(PAGE.swing_min) == 2 * 417 / 60
    first = [2 * half / 60 for half, _ in engine.READINGS if half > 600]
    assert all(29 < minutes < 30 for minutes in first)
    assert all(14 < minutes / 2 < 15 for minutes in first)


def test_the_time_of_vibration_is_half_a_swing():
    """The pendulum of 39.14 inches beats seconds: its whole swing takes two."""
    assert 2 * math.pi * math.sqrt(39.14 * 0.0254 / 9.812) == pytest.approx(2, rel=1e-3)
    place = engine.rest_mm(PAGE, 1)
    true, wrong = (
        engine.weigh(PAGE, None, place),
        engine.weigh(replace(PAGE, swing_min=PAGE.swing_min / 2), None, place),
    )
    assert true and wrong
    assert wrong.g_m3_kg_s2 / true.g_m3_kg_s2 == pytest.approx(4)


def test_twice_the_time_gives_four_times_the_way():
    slow, fast = replace(PAGE, swing_min=28.0), replace(PAGE, swing_min=14.0)
    assert engine.aside_mm(slow) / engine.aside_mm(fast) == pytest.approx(4)


def test_his_readings_lie_within_six_per_cent_of_the_curve():
    for minutes, mm in engine.his_points():
        assert mm == pytest.approx(engine.aside_mm(replace(PAGE, swing_min=minutes)), rel=0.06)


def test_his_table_gives_5_448():
    assert len(HIS_DENSITIES) == 29
    assert sum(HIS_DENSITIES) / 29 == pytest.approx(5.448, abs=0.0005)
    # A good per cent below today's value; the crust, 80 % lighter by the source, comes out near 3.
    assert 0.01 < 1 - 5.448 / 5.514 < 0.013
    assert pytest.approx(3.0, abs=0.05) == 5.448 / 1.8
    # His formula, N²/(10844 B), at the last row: 7'3" and 5.64 divisions between the two sides.
    assert pytest.approx(5.85, abs=0.005) == 423**2 / (10_844 * 5.64 / 2)


def test_what_is_left_out_makes_the_way_3_7_per_cent_smaller():
    # The arm swung along, the arm and the rods pulled along with the far ball, the weights not quite opposite the balls.
    assert pytest.approx(0.037, abs=0.0005) == 1 - 1.0199 * 0.9779 / 1.0353
    assert engine.figures(PAGE).far_share == pytest.approx(0.0017, abs=0.00005)


def test_the_arm_swings_as_the_closed_solution_says():
    """Without lead the arm is a damped spring: one kept moment after another against the formula."""
    out = engine.run(PAGE, 0, 5.0, 0.0)
    period = 60 * PAGE.swing_min
    alpha = -2 * math.log(engine.SWING_LEFT) / period
    omega = math.sqrt((2 * math.pi / period) ** 2 - alpha**2)
    for k, place in enumerate(out.s_mm):
        t = k * period / engine.KEPT
        exact = 5 * math.exp(-alpha * t) * (math.cos(omega * t) + alpha / omega * math.sin(omega * t))
        assert place == pytest.approx(exact, abs=1e-5)
    assert len(out.s_mm) == engine.RUN_SWINGS * engine.KEPT + 1
    # From one swing to the next 92.5 % is left, as in his example: 5.1 to 3.2 divisions in six.
    places = [5.0, *(place for _, place in out.turns)]
    assert abs(places[2] / places[1]) == pytest.approx(0.925, abs=0.0005)
    assert pytest.approx(engine.SWING_LEFT, abs=0.001) == (3.2 / 5.1) ** (1 / 6)


def test_three_turning_points_give_the_place_of_rest():
    out = engine.run(PAGE, 1, 0.0, 0.0)
    assert out.reading_mm == pytest.approx(engine.rest_mm(PAGE, 1), rel=0.003)
    assert max(out.s_mm) == pytest.approx(7.3, abs=0.05)
    first, second, third = (place for _, place in out.turns[:3])
    assert out.reading_mm == pytest.approx(((first + third) / 2 + second) / 2)
    # His own example, p. 475: 27.2, 22.1 and 27 give 24.6.
    assert pytest.approx(24.6) == ((27.2 + 27) / 2 + 22.1) / 2


def test_the_page_reads_the_density_built_in_to_half_a_per_cent():
    built = engine.figures(PAGE).earth.density_g_cm3
    third = engine.run(PAGE, -1, 0.0, 0.0).turns[2][0] / (60 * PAGE.swing_min) * engine.KEPT
    for moved_at in (None, *range(math.ceil(third), engine.RUN_SWINGS * engine.KEPT)):
        seen = engine.weigh(PAGE, *read(PAGE, moved_at))
        assert seen and seen.density_g_cm3 == pytest.approx(built, rel=0.005)
    seen = engine.weigh(PAGE, *read(PAGE))
    assert seen and seen.density_g_cm3 == pytest.approx(5.49, abs=0.005)
    assert seen.earth_kg == pytest.approx(5.95e24, rel=0.001)


def test_warm_lead_draws_more_than_gravity_does():
    # The page: 14 divisions aside instead of about 3, so the warm lead's current outdoes the pull it is mistaken for.
    assert WARM_DIVISIONS - USUAL_DIVISIONS > 3 * USUAL_DIVISIONS


def test_a_steady_draught_drops_out_of_both_sides_and_spoils_one():
    windy = replace(PAGE, push_nn=20.0)
    below, above = read(windy)
    both, one = engine.weigh(windy, below, above), engine.weigh(windy, None, above)
    assert both and one
    assert both.density_g_cm3 == pytest.approx(5.5, abs=0.05)
    assert one.density_g_cm3 == pytest.approx(4.9, abs=0.05)
    stronger = replace(PAGE, push_nn=30.0)
    seen = engine.weigh(stronger, *read(stronger))
    assert seen and 1 - seen.density_g_cm3 / 5.5058 == pytest.approx(0.002, abs=0.0005)
    # So strong a draught that the arm stands on the wrong side: no Earth from that side alone.
    assert engine.weigh(PAGE, None, -1.0) is None


def test_his_first_wire_lets_the_ball_touch_the_case():
    first = replace(PAGE, swing_min=29.4)
    assert engine.rest_mm(first, 1) is None
    out = engine.run(first, 1, 0.0, 0.0)
    assert out.reading_mm is None
    assert out.s_mm[-1] == pytest.approx(engine.CASE_MM)
    assert pytest.approx(19, abs=0.1) == engine.CASE_MM
    # Standing aside to begin with, as his arm did, it does come to rest.
    assert engine.rest_mm(replace(first, push_nn=-50.0), 1) == pytest.approx(13.1, abs=0.05)


def test_the_lead_never_reaches_the_ball():
    """The largest lead ball at the nearest place still leaves room for the small ball at the case's wall."""
    radius = (3 * engine.LEADS_KG[1] / (4 * math.pi * 11_340)) ** (1 / 3)
    assert radius + 0.0254 + engine.CASE_MM / 1000 < engine.GAPS_CM[0] / 100


def test_the_checks_hold():
    for case in checks.CASES:
        expected = case.expected()
        assert abs(case.measured() - expected) <= case.tolerance * abs(expected), case.key
    aside, share, _, wire, density, draught = (case.expected() for case in checks.CASES)
    assert (aside, share, wire) == (
        pytest.approx(3.59, abs=0.005),
        pytest.approx(47.6, abs=0.05),
        pytest.approx(71.8, abs=0.05),
    )
    assert (density, draught) == (5.514, pytest.approx(5.506, abs=0.0005))


@pytest.mark.parametrize(
    "change",
    [{"lead_kg": 9}, {"gap_cm": 51}, {"swing_min": math.nan}, {"push_nn": -101}],
)
def test_a_balance_out_of_bounds_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError, match="the balance has"):
        replace(PAGE, **change)


def test_a_bad_side_start_or_reading_is_refused():
    with pytest.raises(ValueError, match="side -1 or 1"):
        engine.rest_mm(PAGE, 2)
    with pytest.raises(ValueError, match="inside the case"):
        engine.run(PAGE, 1, 20.0, 0.0)
    with pytest.raises(ValueError, match="inside the case"):
        engine.weigh(PAGE, None, 20.0)
