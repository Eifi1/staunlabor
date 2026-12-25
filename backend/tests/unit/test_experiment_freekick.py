"""The free kick round the wall (``curved_kick.py``): the page's kick, the wall and its shade, the two
coefficients, the drag crisis it never meets, every figure the page's text states, the ends a kick can have, the
bounds and the refusals, and the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import curved_kick as k

pytestmark = pytest.mark.unit

PAGE = k.Kick()
KMH = 3.6
#: Read off Kiratidis and Leinweber's Fig. 7 (the Teamgeist in a wind tunnel) at the page's spin factor, 0.22, between
#: the points on either side: Reynolds number to lift coefficient.
FASTER_LIFT = {364_137: 0.285, 394_482: 0.29}


def shown(kick: k.Kick) -> k.KickFigures:
    return k.figures(kick, k.fly(kick, kick.spin_rev_s), k.fly(kick, 0.0))


def test_the_page_s_kick_aims_2_6_m_beside_the_post_and_lands_in_the_net():
    assert (PAGE.speed_m_s * KMH, PAGE.spin_rev_s, PAGE.direction_deg, PAGE.elevation_deg) == (90.0, 8.0, 16.0, 15.0)
    assert (PAGE.distance_m, PAGE.players) == (22.0, 6)
    f = shown(PAGE)
    assert (f.outcome, f.plain_outcome) == ("goal", "wide")
    assert f"{f.aim_beyond_m:.1f}" == "2.6"
    assert f.bend_m is not None and f"{f.bend_m:.1f}" == "4.0"
    assert f"{f.end_x_m:.1f} {f.end_z_m:.1f} {f.end_s:.1f}" == "2.3 0.6 1.1"
    # Thirty centimetres of air between the ball and the last man.
    assert f.gap_m is not None and round(100 * f.gap_m) in range(28, 33)
    # A ball that flies straight on goes where the kick points.
    assert k.fly(PAGE, 0.0).moments[-1].x_m == pytest.approx(f.aim_m, rel=1e-9)


def test_without_spin_no_direction_scores_at_this_height():
    for tenth in range(-300, 301, 5):
        kick = replace(PAGE, spin_rev_s=0.0, direction_deg=tenth / 10)
        assert k.outcome(kick, k.fly(kick, 0.0)) != "goal", tenth


def test_over_the_wall_a_straight_ball_can_score_too():
    kick = k.Kick(spin_rev_s=0.0, direction_deg=0.0, elevation_deg=16.0)
    f = shown(kick)
    assert f.outcome == "goal" and f.gap_m is not None and f.gap_m < 0


def test_the_button_s_kick_over_the_wall_scores():
    f = shown(replace(PAGE, direction_deg=6.0, elevation_deg=19.0))
    assert f.outcome == "goal" and f.gap_m is not None and f.gap_m < 0


def test_the_wall_shades_the_whole_goal_with_six_and_not_with_five():
    assert k.shade_m(PAGE) == pytest.approx((3 * 0.5 + 0.11) * 22 / 9.15, rel=1e-12)
    assert f"{k.shade_m(PAGE):.1f}" == "3.9"
    assert k.shade_m(PAGE) > k.GOAL_HALF_M > k.shade_m(replace(PAGE, players=5))
    assert k.shade_m(replace(PAGE, players=0)) == 0.0
    # Two feet and yards, as the Laws have it.
    assert pytest.approx(8 * 0.9144, abs=0.005) == 2 * k.GOAL_HALF_M
    assert pytest.approx(8 * 0.3048, abs=0.002) == k.GOAL_HIGH_M


def test_the_force_is_4_newtons_nearly_the_ball_s_weight_and_bends_it_on_a_circle_of_67_m():
    f = shown(PAGE)
    assert f"{f.lift_n:.1f} {100 * f.lift_weights:.0f}" == "4.0 95"
    assert f.circle_m is not None and f"{f.circle_m:.0f}" == "67"
    assert f"{f.spin_factor:.2f} {f.drag_coefficient:.2f} {f.lift_coefficient:.2f}" == "0.22 0.30 0.27"
    assert f"{k.BALL_KG * k.G:.1f}" == "4.2" and round(k.reynolds(25.0), -3) == 377_000
    # The ball slows and its spin stays: the circle is a little smaller at the goal.
    v = f.end_m_s
    assert f"{k.BALL_KG * v * v / (k.push_n(v) * k.lift_coefficient(v, 8.0)):.0f}" == "61"
    # The coefficient still holds the speed: it rises on the way.
    assert f"{k.lift_coefficient(v, 8.0):.2f}" == "0.30"
    # Within what Bray and Kerwin found in videos of real free kicks.
    assert 0.25 <= f.drag_coefficient <= 0.30 and 0.23 <= f.lift_coefficient <= 0.29


def test_thinner_air_bends_the_ball_less(monkeypatch: pytest.MonkeyPatch):
    dense = shown(PAGE)
    monkeypatch.setattr(k, "AIR_KG_M3", k.AIR_KG_M3 / 2)
    thin = shown(PAGE)
    assert dense.circle_m is not None and thin.circle_m == pytest.approx(2 * dense.circle_m, rel=1e-12)
    assert dense.bend_m is not None and thin.bend_m is not None and thin.bend_m < dense.bend_m


def test_faster_measurements_of_another_ball_lie_a_little_above_the_page_s_coefficient():
    start = k.reynolds(PAGE.speed_m_s)
    assert min(FASTER_LIFT) < start < max(FASTER_LIFT) and min(FASTER_LIFT) > k.LIFT_TO
    mean = sum(FASTER_LIFT.values()) / len(FASTER_LIFT)
    assert f"{mean:.2f}" == "0.29" and f"{k.lift_coefficient(PAGE.speed_m_s, PAGE.spin_rev_s):.2f}" == "0.27"


def test_the_force_points_square_to_the_flight_and_level():
    state = (1.0, 5.0, 1.5, 6.0, 20.0, 3.0)
    turning, still = k.rates(state, 8.0), k.rates(state, 0.0)
    v = math.hypot(6.0, 20.0, 3.0)
    drag = (k.drag_coefficient(v, 8.0) - k.drag_coefficient(v, 0.0)) * k.push_n(v) / (k.BALL_KG * v)
    side = [turning[i] - still[i] + drag * state[i] for i in (3, 4, 5)]
    assert side[2] == pytest.approx(0.0, abs=1e-12)
    assert side[0] * 6.0 + side[1] * 20.0 == pytest.approx(0.0, abs=1e-9)
    # Anticlockwise from above: to the left; the other way: the mirror's flight.
    assert side[0] < 0
    mirrored = replace(PAGE, spin_rev_s=-8.0, direction_deg=-16.0)
    assert k.fly(mirrored, -8.0).moments[-1].x_m == pytest.approx(-k.fly(PAGE, 8.0).moments[-1].x_m, rel=1e-12)


def test_the_drag_falls_at_46_km_h_and_the_page_s_kick_never_gets_that_slow():
    assert f"{k.CRISIS_M_S * KMH:.0f}" == "46"
    # From more than 0.5 to under 0.2 without spin.
    assert k.drag_coefficient(8.0, 0.0) > 0.5 and k.drag_coefficient(17.0, 0.0) < 0.2
    middle = k.drag_coefficient(k.CRISIS_M_S, 0.0)
    assert middle == pytest.approx((0.5452 + 0.1657) / 2, abs=1e-3)
    # The slow rise beyond it, the h of the page's formula.
    assert 0 < k.DRAG_FAST - k.DRAG_LEAST < 0.03
    f = shown(PAGE)
    assert f"{f.slowest_m_s * KMH:.0f}" == "61" and f.slowest_m_s > k.CRISIS_M_S
    assert f.end_m_s == f.slowest_m_s


def test_what_spin_adds_to_the_drag_is_the_paper_s_514_times_its_own_correction():
    """Their Eq. 6 at 30 m/s: between the Teamgeist, the least drag, and the Brazuca, the most."""

    def still(low: float, high: float, start: float) -> float:
        return low + (30 - start) / (35 - start) * (high - low)

    tango, least, most = still(0.1657, 0.1953, 16.22), still(0.1440, 0.1540, 23.17), still(0.1657, 0.2112, 14.61)
    assert 0.514 * (1 + 0.05 * (tango - least) / (most - least)) == pytest.approx(k.DRAG_SPIN, abs=5e-4)


def test_the_lift_is_held_to_what_was_measured():
    assert k.reynolds(11.0) < k.LIFT_FROM < k.reynolds(15.0) and k.reynolds(20.0) > k.LIFT_TO
    # Faster than the measurements only the spin factor counts.
    assert k.lift_coefficient(25.0, 8.0) == pytest.approx(k.lift_coefficient(30.0, 9.6), rel=1e-12)
    # Beyond S = 0.5 the lift, beyond 0.4 the drag stands still.
    assert k.spin_factor(15.0, 12.0) > 0.5
    assert k.lift_coefficient(15.0, 12.0) == pytest.approx(
        0.35 * (1 - math.exp(-0.0000239 * k.reynolds(15.0) * 0.5)), rel=1e-12
    )
    assert k.drag_coefficient(15.0, 12.0) - k.drag_coefficient(15.0, 0.0) == pytest.approx(0.533 * 0.4, rel=1e-12)
    # The second term the engine leaves out, at its largest: c·S.
    assert 12150 * math.exp(-0.0000822 * 170_000) * 0.5 < 0.0055


def test_a_kick_ends_in_the_net_the_wall_the_frame_beside_above_or_short():
    ends = {
        "wall": k.Kick(spin_rev_s=0.0, direction_deg=0.0),
        "frame": k.Kick(direction_deg=20.0),
        "wide": k.Kick(direction_deg=25.0),
        "over": k.Kick(spin_rev_s=0.0, direction_deg=0.0, elevation_deg=25.0),
        "short": k.Kick(speed_m_s=18.5, spin_rev_s=10.2),
        "goal": PAGE,
    }
    for end, kick in ends.items():
        assert shown(kick).outcome == end
    stopped = shown(ends["wall"])
    assert stopped.end_y_m == pytest.approx(9.15, abs=1e-9)
    assert stopped.slowest_m_s == stopped.end_m_s
    short = shown(ends["short"])
    assert short.bend_m is None and short.end_y_m < 22 and short.end_z_m == pytest.approx(k.RADIUS_M, abs=1e-9)
    nobody = shown(replace(PAGE, players=0))
    assert nobody.gap_m is None and nobody.outcome == "goal"
    still = shown(ends["wall"])
    assert still.circle_m is None and still.lift_n == 0 and still.bend_m == pytest.approx(0, abs=1e-12)


def test_a_tenth_of_the_step_changes_the_goal_by_less_than_a_hundredth_of_a_millimetre(monkeypatch):
    coarse = k.fly(PAGE, 8.0).moments[-1]
    monkeypatch.setattr(k, "STEP_S", k.STEP_S / 10)
    fine = k.fly(PAGE, 8.0).moments[-1]
    assert abs(coarse.x_m - fine.x_m) < 1e-5 and abs(coarse.z_m - fine.z_m) < 1e-5


def test_every_kick_of_the_sliders_ends_before_the_longest_flight():
    for speed in k.SPEED_M_S:
        for up in k.ELEVATION_DEG:
            for spin in (0.0, k.SPIN_REV_S[1]):
                kick = k.Kick(speed_m_s=speed, elevation_deg=up, distance_m=35.0)
                assert k.fly(kick, spin).moments[-1].t_s < k.LONGEST_S


def test_the_engine_refuses_a_kick_beyond_its_bounds():
    for field, value, words in (
        ("speed_m_s", 14.0, "15 to 35 m/s"),
        ("spin_rev_s", 13.0, "-12 to 12 times a second"),
        ("direction_deg", math.nan, "-30 to 30 degrees"),
        ("elevation_deg", 4.0, "5 to 35 degrees up"),
        ("distance_m", 36.0, "17 to 35 m away"),
        ("players", 9, "0 to 8 whole players"),
        ("players", 2.5, "0 to 8 whole players"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **{field: value})


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("freekick")}
    assert list(found) == ["filmed", "tunnel", "force", "straight", "bar", "circle"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['filmed'].measured:.2f}" == "0.30" and f"{found['tunnel'].measured:.2f}" == "0.32"
    assert f"{found['force'].measured:.1f}" == "4.0" and f"{found['straight'].measured:.2f}" == "0.89"
    assert f"{found['bar'].expected:.2f} {found['bar'].measured:.2f}" == "2.33 2.27"
    assert f"{found['circle'].expected:.1f}" == "67.3"
    assert f"{100 * found['force'].measured / 3.5 - 100:.0f}" == "14"
    assert f"{100 * (found['bar'].expected - found['bar'].measured):.0f}" == "6"
    assert f"{26 * KMH:.0f} {18.5 * KMH:.0f}" == "94 67"
    # The window's flattest kick clears the wall as well.
    flattest = k.fly(k.Kick(direction_deg=4.0, elevation_deg=16.5, distance_m=18.3), 8.0).wall
    assert flattest is not None and f"{flattest.z_m:.1f}" == "2.0"
