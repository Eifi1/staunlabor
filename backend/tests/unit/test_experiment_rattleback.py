"""The rattleback's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Garcia and
Hubbard's stone as Kondo and Nakanishi table it, 1 cm from its centre of mass
to its lowest point, its radii of 1.56 and 27.8 cm, its skew of −1.72° and α,
β, γ; its pitching at 7.17 Hz and rolling at 3.00 Hz, their axes 17.0° and
2.0° off the stone's; K_p = 0.553, K_r = 0.0968 and their ratio 5.72, the
squared frequencies' ratio; the page's first spin, 0.498 turns a second, half
the most; spun anticlockwise, back after 3.58 s and 1.37 turns (the formula
3.45 s and 1.33), clockwise after 25.9 s and 10.9 turns (26.6 s and 11.0),
7.2 times as late; Kondo and Nakanishi's 112 and 810 time units as 112.1 and
809.9; a tremble ten times smaller, 1.3 turns more; the energy kept to three
parts in a hundred million; a stone four times as high twice as slow with the
same turns; the mirrored stone the other way round, the stone without skew
never back; the taps' senses; the rocking under 45° at the fastest spin; the
step's 0.64 ms; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rattleback, rattleback_figures, rattleback_run

pytestmark = pytest.mark.unit

PAGE = rattleback.Stone()
UNIT = rattleback.time_unit_s(PAGE)
OMEGA = math.sqrt(rattleback.G / PAGE.height_m)


def _back(stone: rattleback.Stone, start: rattleback.State, units: float = 2000.0) -> rattleback.State:
    """``start`` run at full steps until the spin turns back, or ``units`` time units."""
    unit = rattleback.time_unit_s(stone)
    state = start
    while state.back_s is None and state.t_s < units * unit:
        state = rattleback_run(stone, state, 50 * unit, 50 * unit).last
    return state


def _spun(sense: float, stone: rattleback.Stone = PAGE) -> rattleback.State:
    return rattleback.spun(stone, sense * rattleback.START_SPIN * math.sqrt(rattleback.G / stone.height_m))


WRONG = _back(PAGE, _spun(1.0))
RIGHT = _back(PAGE, _spun(-1.0))


def test_the_page_s_stone_is_garcia_and_hubbard_s_1_cm_high():
    assert (PAGE.alpha, PAGE.beta, PAGE.gamma, PAGE.across, PAGE.along) == (13.04, 1.522, 12.28, 0.6429, 0.036)
    assert (PAGE.height_m, PAGE.skew_deg) == (0.01, -1.72)
    assert f"{PAGE.height_m / PAGE.across * 100:.2f}" == "1.56"
    assert f"{PAGE.height_m / PAGE.along * 100:.1f}" == "27.8"
    assert f"{UNIT * 1000:.2f}" == "31.93"


def test_it_pitches_at_7_17_hz_and_rolls_at_3_00_hz_their_axes_off_the_stone_s():
    m = rattleback.modes(PAGE)
    assert f"{m.pitch_rad_s / OMEGA:.2f}" == "1.44" and f"{m.roll_rad_s / OMEGA:.3f}" == "0.602"
    assert f"{m.pitch_rad_s / (2 * math.pi):.2f}" == "7.17"
    assert f"{m.roll_rad_s / (2 * math.pi):.2f}" == "3.00"
    assert f"{m.pitch_deg:.1f}" == "-17.0"
    assert f"{90 - m.roll_deg:.1f}" == "2.0"


def test_the_pitching_pushes_5_72_times_as_hard_the_squared_frequencies_ratio():
    k_pitch, k_roll = rattleback.coefficients(PAGE)
    m = rattleback.modes(PAGE)
    assert f"{k_pitch:.3f}" == "0.553" and f"{k_roll:.4f}" == "0.0968"
    assert k_pitch / k_roll == pytest.approx((m.pitch_rad_s / m.roll_rad_s) ** 2, rel=1e-12)
    assert f"{k_pitch / k_roll:.2f}" == "5.72"


def test_without_skew_or_with_equal_inertia_nothing_pushes():
    assert rattleback.coefficients(replace(PAGE, skew_deg=0.0)) == (0.0, 0.0)
    nearly = rattleback.Stone(alpha=1.523, beta=1.522, gamma=1.0)
    assert abs(rattleback.coefficients(nearly)[0]) < 1e-3 * rattleback.coefficients(PAGE)[0]


def test_the_first_spin_is_half_a_turn_a_second_and_the_fastest_twice_that():
    assert f"{rattleback.START_SPIN * OMEGA / (2 * math.pi):.3f}" == "0.498"
    assert f"{rattleback.START_SPIN * OMEGA / (2 * math.pi):.2f}" == "0.50"
    assert rattleback.MOST_SPIN == 2 * rattleback.START_SPIN


def test_spun_anticlockwise_it_turns_back_after_1_37_turns_and_3_58_s():
    assert f"{WRONG.back_s:.2f}" == "3.58"
    assert f"{WRONG.back_rad / (2 * math.pi):.2f}" == "1.37"
    assert f"{WRONG.back_s / UNIT:.1f}" == "112.1"
    start = _spun(1.0)
    assert f"{rattleback.gh_reversal_s(PAGE, start):.2f}" == "3.45"
    assert f"{rattleback.gh_turns(PAGE, start):.2f}" == "1.33"


def test_spun_clockwise_only_after_10_9_turns_and_25_9_s_7_2_times_as_late():
    assert f"{RIGHT.back_s:.1f}" == "25.9"
    assert f"{-RIGHT.back_rad / (2 * math.pi):.1f}" == "10.9"
    assert f"{RIGHT.back_s / UNIT:.1f}" == "809.9"
    assert f"{RIGHT.back_s / WRONG.back_s:.1f}" == "7.2"
    start = _spun(-1.0)
    assert f"{rattleback.gh_reversal_s(PAGE, start):.1f}" == "26.6"
    assert f"{rattleback.gh_turns(PAGE, start):.1f}" == "11.0"


def test_a_tremble_ten_times_smaller_adds_1_3_turns():
    start = _spun(1.0)
    calm = replace(start, w=(start.w[0] / 10, start.w[1] / 10, start.w[2]))
    more = _back(PAGE, calm).back_rad - WRONG.back_rad
    assert f"{more / (2 * math.pi):.1f}" == "1.3"
    assert f"{rattleback.gh_turns(PAGE, calm) - rattleback.gh_turns(PAGE, start):.1f}" == "1.3"


def test_the_energy_holds_to_three_parts_in_a_hundred_million_up_to_the_first_reversal():
    start = rattleback.energy(PAGE, _spun(1.0))
    drift = abs(rattleback.energy(PAGE, WRONG) - start) / start
    assert 1e-8 < drift < 4e-8
    assert abs(rattleback.energy(PAGE, RIGHT) - rattleback.energy(PAGE, _spun(-1.0))) < 1e-8


def test_nearly_all_the_energy_rocks_when_the_spin_passes_naught():
    state = _spun(1.0)
    while state.back_s is None:
        state = rattleback.advance(PAGE, state, rattleback.STEP * UNIT)
    assert rattleback_figures(PAGE, state).rocking > 0.99
    assert rattleback_figures(PAGE, _spun(1.0)).rocking < 0.02
    assert rattleback_figures(PAGE, rattleback.tapped(PAGE, "end")).rocking == pytest.approx(1.0, abs=1e-12)


def test_four_times_as_high_it_turns_back_twice_as_late_after_as_many_turns():
    tall = replace(PAGE, height_m=0.04)
    back = _back(tall, _spun(1.0, tall))
    assert back.back_s == pytest.approx(2 * WRONG.back_s, rel=1e-9)
    assert back.back_rad == pytest.approx(WRONG.back_rad, rel=1e-9)


def test_the_mirrored_stone_turns_back_the_other_way_and_without_skew_never():
    mirrored = replace(PAGE, skew_deg=1.72)
    back = _back(mirrored, _spun(-1.0, mirrored))
    assert back.back_s == pytest.approx(WRONG.back_s, rel=1e-9)
    assert back.back_rad == pytest.approx(-WRONG.back_rad, rel=1e-9)
    still = replace(PAGE, skew_deg=0.0)
    for sense in (1.0, -1.0):
        assert _back(still, _spun(sense, still), units=3000.0).back_s is None
        assert rattleback.gh_reversal_s(still, _spun(sense, still)) is None


def test_tapped_on_an_end_it_turns_clockwise_on_a_side_anticlockwise():
    end = rattleback_run(PAGE, rattleback.tapped(PAGE, "end"), 60 * UNIT, 60 * UNIT)
    side = rattleback_run(PAGE, rattleback.tapped(PAGE, "side"), 600 * UNIT, 600 * UNIT)
    assert end.spins_hz[-1] < -0.4 and 0.1 < side.spins_hz[-1] < 0.2
    assert end.last.push == 0 and end.last.back_s is None


def test_after_turning_back_the_model_slows_again_where_the_formula_does_not():
    start = _spun(1.0)
    ran = rattleback_run(PAGE, start, 1000 * UNIT, 4 * UNIT)
    formula = rattleback.gh_spin_rad_s(PAGE, start, ran.times_s[-1]) / (2 * math.pi)
    assert ran.spins_hz[-1] < 0 and abs(ran.spins_hz[-1]) < 0.8 * abs(formula)
    assert min(ran.spins_hz) == pytest.approx(formula, rel=1e-3)


def test_at_the_fastest_spin_the_rocking_stays_under_45_degrees():
    for skew in (-6.0, -1.72, 6.0):
        stone = replace(PAGE, skew_deg=skew)
        for sense in (1.0, -1.0):
            fast = rattleback.spun(stone, sense * rattleback.MOST_SPIN * OMEGA)
            assert max(rattleback_run(stone, fast, 1200 * UNIT, 5 * UNIT).tilts_deg) < 45


def test_the_page_s_frames_land_where_the_full_steps_do():
    state = _spun(1.0)
    while state.back_s is None:
        state = rattleback.advance(PAGE, state, 1 / 60)
    assert state.back_s == pytest.approx(WRONG.back_s, rel=1e-6)
    assert state.back_rad == pytest.approx(WRONG.back_rad, rel=1e-5)


def test_a_step_is_0_02_time_units_0_64_ms_ten_times_kondo_and_nakanishi_s():
    assert rattleback.STEP == 10 * 0.002
    assert f"{rattleback.STEP * UNIT * 1000:.2f}" == "0.64"


def test_the_contact_point_lies_on_the_bottom_with_its_normal_vertical():
    tilt = (0.1, -0.15, -math.sqrt(1 - 0.1**2 - 0.15**2))
    r = rattleback.contact_m(PAGE, tilt)
    a = PAGE.height_m
    xi = math.radians(PAGE.skew_deg)
    c, s = math.cos(xi), math.sin(xi)
    # The point in the curvatures' own axes: z = a − (θ·X² + φ·Y²)/(2a).
    big_x, big_y = c * r[0] + s * r[1], -s * r[0] + c * r[1]
    assert r[2] == pytest.approx(a - (PAGE.across * big_x**2 + PAGE.along * big_y**2) / (2 * a), rel=1e-12)
    normal = (
        (c * PAGE.across * big_x - s * PAGE.along * big_y) / a,
        (s * PAGE.across * big_x + c * PAGE.along * big_y) / a,
        1.0,
    )
    size = math.sqrt(sum(v * v for v in normal))
    assert [v / size for v in normal] == pytest.approx([-t for t in tilt], abs=1e-12)


def test_it_refuses_what_it_cannot_model():
    with pytest.raises(ValueError, match=r"0\.5 to 50 cm"):
        rattleback.Stone(height_m=1.0)
    with pytest.raises(ValueError, match="φ < θ"):
        rattleback.Stone(along=0.7)
    with pytest.raises(ValueError, match="−45°"):
        rattleback.Stone(skew_deg=50.0)
    with pytest.raises(ValueError, match="1 < β < α"):
        rattleback.Stone(beta=14.0)
    with pytest.raises(ValueError, match="triangle"):
        rattleback.Stone(gamma=20.0)
    with pytest.raises(ValueError, match="pitches faster"):
        rattleback.Stone(along=0.6, across=0.62)
    tap = rattleback.tapped(PAGE, "end")
    with pytest.raises(ValueError, match="one way or the other"):
        rattleback.spun(PAGE, 0.0)
    with pytest.raises(ValueError, match="at most"):
        rattleback.spun(PAGE, 10.0)
    with pytest.raises(ValueError, match="an end or a side"):
        rattleback.tapped(PAGE, "top")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="forwards"):
        rattleback.advance(PAGE, tap, -1.0)
    with pytest.raises(ValueError, match="starts from a spin"):
        rattleback.gh_reversal_s(PAGE, tap)
    with pytest.raises(ValueError, match="from the push on"):
        rattleback.gh_spin_rad_s(PAGE, rattleback.spun(PAGE, 1.0), -1.0)
    with pytest.raises(ValueError, match="5000 time units"):
        rattleback_run(PAGE, tap, 0.0, 0.01)
    with pytest.raises(ValueError, match="at least once"):
        rattleback_run(PAGE, tap, 1.0, 2.0)


def test_the_six_checks_hold():
    found = results("rattleback")
    assert [r.key for r in found] == ["pitch", "roll", "torque", "wrong_way", "right_way", "energy"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rattleback")}
    assert f"{found['pitch'].expected:.3f}" == "7.177"
    assert f"{found['roll'].expected:.3f}" == "3.000"
    assert found["torque"].expected == 0.553
    m = rattleback.modes(PAGE)
    assert f"{(m.pitch_rad_s / OMEGA) ** 2:.3f}" == "2.070" and f"{(m.roll_rad_s / OMEGA) ** 2:.3f}" == "0.362"
    assert f"{found['wrong_way'].expected:.3f}" == "3.576"
    assert f"{found['right_way'].expected:.2f}" == "25.87"
    assert f"{810 / 112:.1f}" == "7.2"
    assert f"{found['energy'].expected:.5f}" == "0.06200"
    assert f"{0.01 * math.cos(math.radians(17)):.6f}" == "0.009563"
    assert f"{0.01 * math.sin(math.radians(17)):.6f}" == "0.002924"
    assert f"{2 * PAGE.skew_deg:.2f}" == "-3.44"
    assert found["wrong_way"].setting == {
        "push": "spin",
        "height_m": 0.01,
        "skew_deg": -1.72,
        "spin_hz": 0.1 * OMEGA / (2 * math.pi),
    }
    assert found["right_way"].setting["spin_hz"] < 0
    assert {found[k].setting["push"] for k in ("pitch", "torque")} == {"end"} and found["roll"].setting[
        "push"
    ] == "side"
