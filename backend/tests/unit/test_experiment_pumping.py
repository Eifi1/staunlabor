"""The pumped pendulum's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
2 m rope, a pull of 5 % to 1.9 m, let go at 10°, a quality of 100; a quick pull
keeps the angular momentum, 1.108 times the spin, and the hand's work is the
swing's energy; pulled at the bottom, 1 − cos A grows 1.166 times a pull,
1.360 a swing, 8.0 % of a small amplitude, Butikov's 6m = 0.154 for m = 0.026;
the reverse divides by as much, braking 60° to 10° in 29 s where the swing
alone takes 160 s; a pendulum at rest stays at rest; the timing's 1.166, 1.085,
1.006 and 0.857 against the rule's 1.150, 1.075, 1.000 and 0.850; with Q = 100 a
swing halves in 22 swings, 63 s, and grows only above m = 0.0052, a pull of
1.04 %, 2.1 cm; the automatic hand past 45° in 35 s, the rope slack after 51 s
at 94°; the rope's pull at 45°, 1.59 and 0.71 weights, twice a swing each; the
Botafumeiro past 82° at the 8th pull after 36 s; the timing's tile, its gain
and its rule; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pumped_pendulum as pp
from staunlabor.domain.experiments import pumping_figures

pytestmark = pytest.mark.unit

PAGE = pp.Rope()
CENSER = pp.Rope(length_m=20.6, pull=2.9 / 20.6, start_deg=13.0, friction=False)


def _first_turn(r: pp.PumpRun, at_least: float | None = None, at_most: float | None = None) -> float:
    """When the run first turns at ``at_least``° or more (or ``at_most``° or less)."""
    for t, kind, value in r.events:
        if kind != "turn":
            continue
        if (at_least is not None and value >= at_least) or (at_most is not None and value <= at_most):
            return t
    raise AssertionError("never")


def test_the_page_s_rope_is_2_m_a_pull_of_5_percent_takes_it_to_1_9_m():
    assert pp.Rope(length_m=2.0, pull=0.05, start_deg=10.0, friction=True, timing_deg=0.0) == PAGE
    assert pp.START_HAND == "own" and pp.QUALITY == 100.0 and pp.STEP_S == 0.002 and pp.HALVINGS == 40
    f = pumping_figures(PAGE)
    assert f.short_m == pytest.approx(1.9, rel=1e-15)
    assert f"{f.spin:.3f}" == "1.108" and f"{f.gain:.3f}" == "1.166" and f"{f.gain**2:.3f}" == "1.360"
    # A small amplitude grows as the square root of 1 − cos A: (L₁/L₂)^1.5.
    assert f"{100 * (f.ratio**1.5 - 1):.1f}" == "8.0"
    assert f"{f.depth:.3f}" == "0.026" and f"{6 * f.depth:.3f}" == "0.154" and f"{f.gain - 1:.3f}" == "0.166"
    assert f"{f.period_long_s:.2f}" == "2.84" and f.period_short_s < f.period_long_s


def test_a_quick_pull_keeps_the_angular_momentum_and_the_hand_s_work_is_the_swing_s_energy():
    s = pp.State(t_s=0.0, theta_rad=0.1, omega_rad_s=0.5, short=False)
    pulled = pp.pull_in(PAGE, s)
    assert pulled.theta_rad == s.theta_rad and pulled.short
    assert 1.9**2 * pulled.omega_rad_s == pytest.approx(2.0**2 * s.omega_rad_s, rel=1e-14)
    assert pp.let_out(PAGE, pulled).omega_rad_s == pytest.approx(s.omega_rad_s, rel=1e-14)
    assert pp.pull_in(PAGE, pulled) == pulled and pp.let_out(PAGE, s) == s
    rope = pp.Rope(friction=False)
    r = pp.run(rope, 30.0)
    gained = pp.energy_j_kg(rope, r.end) - pp.energy_j_kg(rope, pp.start(rope))
    assert r.end.work_j_kg == pytest.approx(gained, rel=1e-8) and gained > 0
    # With friction the hand gives more than the swing keeps.
    with_friction = pp.run(PAGE, 30.0)
    assert with_friction.end.work_j_kg > pp.energy_j_kg(PAGE, with_friction.end) - pp.energy_j_kg(PAGE, pp.start(PAGE))


def test_pulled_at_the_bottom_each_pull_multiplies_1_minus_cos_a_by_the_cube_twice_a_swing():
    rope = pp.Rope(friction=False)
    r = pp.run(rope, 20.0)
    q3 = (2.0 / 1.9) ** 3
    turns = pp.turns(r)
    for a, b in zip([10.0, *turns], turns, strict=False):
        assert (1 - math.cos(math.radians(b))) / (1 - math.cos(math.radians(a))) == pytest.approx(q3, rel=1e-9)
    kinds = [kind for _, kind, _ in r.events]
    # A pull, then a turning point with the let-out at it, twice a swing.
    assert kinds[:6] == ["pull", "turn", "let_out", "pull", "turn", "let_out"]
    pulls = kinds.count("pull")
    assert pulls == kinds.count("turn") or pulls == kinds.count("turn") + 1
    assert pulls / (20.0 / pp.small_period_s(2.0)) > 1.9


def test_the_reverse_rhythm_divides_by_the_cube_and_brakes_60_degrees_to_10_in_29_s_where_alone_it_takes_160():
    q3 = (2.0 / 1.9) ** 3
    turns = pp.turns(pp.run(pp.Rope(start_deg=60.0, friction=False, timing_deg=90.0), 10.0))
    for a, b in itertools.pairwise(turns):
        assert (1 - math.cos(math.radians(b))) / (1 - math.cos(math.radians(a))) == pytest.approx(1 / q3, rel=1e-9)
    braked = _first_turn(pp.run(pp.Rope(start_deg=60.0, timing_deg=90.0), 60.0), at_most=10.0)
    alone = _first_turn(pp.run(pp.Rope(start_deg=60.0, pull=0.0), 200.0), at_most=10.0)
    assert f"{braked:.0f}" == "29" and f"{alone:.0f}" == "160"


def test_a_pendulum_at_rest_stays_at_rest_a_pull_only_lifts_it():
    rest = pp.Rope(start_deg=0.0)
    r = pp.run(rest, 20.0)
    assert r.events == [] and r.end.theta_rad == 0.0 and r.end.omega_rad_s == 0.0
    lifted = pp.pull_in(rest, pp.start(rest))
    assert lifted.omega_rad_s == 0.0 and lifted.work_j_kg == pytest.approx(9.80665 * 0.1, rel=1e-12)
    s, happened = pp.advance(rest, lifted, pp.STEP_S, True)
    assert s.theta_rad == 0.0 and s.omega_rad_s == 0.0 and happened == []


def test_the_timing_gains_most_at_the_bottom_nothing_at_45_and_brakes_at_the_turning_points():
    gains = {d: pp.gain_at(PAGE, d) for d in (-90.0, -45.0, -30.0, 0.0, 30.0, 45.0, 90.0)}
    assert [f"{gains[d]:.3f}" for d in (0.0, 30.0, 45.0, 90.0)] == ["1.166", "1.085", "1.006", "0.857"]
    rules = [f"{pp.gain_rule(PAGE, d):.3f}" for d in (0.0, 30.0, 45.0, 90.0)]
    assert rules == ["1.150", "1.075", "1.000", "0.850"]
    assert gains[0.0] == pytest.approx(pumping_figures(PAGE).gain, rel=1e-6)
    assert gains[90.0] == pytest.approx(gains[-90.0], rel=1e-9) == pytest.approx(0.95**3, rel=1e-9)
    assert gains[-30.0] == pytest.approx(gains[30.0], rel=1e-4) and gains[-45.0] == pytest.approx(gains[45.0], rel=1e-4)
    timed = pumping_figures(pp.Rope(timing_deg=30.0))
    assert timed.timing_gain == gains[30.0] and timed.timing_rule == pp.gain_rule(PAGE, 30.0)
    # The rule is the gain to first order: for a small pull they part by its square.
    small = pp.Rope(pull=0.002)
    for d in (0.0, 30.0, 60.0, 90.0):
        assert abs(pp.gain_at(small, d) - pp.gain_rule(small, d)) < 10 * small.pull**2


def test_with_q_100_a_swing_halves_in_22_swings_63_s_and_grows_only_above_1_04_percent():
    assert f"{pp.QUALITY * math.log(2) / math.pi:.0f}" == "22"
    gamma = pumping_figures(PAGE).damping_per_s / 2
    assert f"{math.log(2) / gamma:.0f}" == "63"
    idle = pp.turns(pp.run(PAGE, 70.0, auto=False))
    assert f"{idle[2 * 22 - 1]:.1f}" == "5.0"
    assert f"{math.pi / 600:.4f}" == "0.0052"
    assert f"{100 * pp.threshold_pull():.2f}" == "1.04" and f"{200 * pp.threshold_pull():.1f}" == "2.1"
    swings = 20
    grown = {}
    for k in (0.9, 1.0, 1.1):
        rope = pp.Rope(pull=k * pp.threshold_pull(), start_deg=5.0)
        grown[k] = pp.turns(pp.run(rope, 2 * swings * 3.0))[2 * swings - 1] / 5.0
    assert abs(grown[1.0] - 1) < 0.01
    assert f"{100 * (grown[1.1] - 1):.0f}" == "7" and f"{100 * (1 - grown[0.9]):.0f}" == "6"


def test_the_automatic_hand_pumps_past_45_in_35_s_and_the_rope_goes_slack_after_51_s_at_94():
    r = pp.run(PAGE, 120.0)
    assert f"{_first_turn(r, at_least=45.0):.0f}" == "35"
    assert r.slack_s is not None and f"{r.slack_s:.0f}" == "51"
    assert r.events[-1][1] == "slack" and f"{abs(r.events[-1][2]):.0f}" == "94"
    assert pp.tension(PAGE, r.end) < 0
    # No later sample: the run stops where the rope would go slack.
    assert r.t_s[-1] <= r.slack_s


def test_the_rope_pulls_1_59_weights_at_the_bottom_of_a_45_degree_swing_0_71_at_its_turning_points_twice_each():
    f = pumping_figures(pp.Rope(start_deg=45.0))
    assert f"{f.tension_bottom:.2f}" == "1.59" and f"{f.tension_turn:.2f}" == "0.71"
    swing = pp.Rope(start_deg=45.0, pull=0.0, friction=False)
    r = pp.run(swing, 2.0 * pp.small_period_s(2.0))
    assert max(r.tension) == pytest.approx(f.tension_bottom, abs=2e-3)
    assert min(r.tension) == pytest.approx(f.tension_turn, abs=1e-9)
    period = [t for t, kind, _ in r.events if kind == "turn"][1]
    one = [v for t, v in zip(r.t_s, r.tension, strict=True) if 0 < t < period]
    peaks = sum(1 for a, b, c in zip(one, one[1:], one[2:], strict=False) if b > a and b >= c)
    assert peaks == 2


def test_the_botafumeiro_passes_82_degrees_at_the_8th_pull_after_36_s():
    r = pp.run(CENSER, 60.0)
    pulls = 0
    for t, kind, value in r.events:
        pulls += kind == "pull"
        if kind == "turn" and value >= 82:
            assert pulls == 8 and f"{t:.0f}" == "36"
            break
    else:
        raise AssertionError("never past 82°")
    assert f"{20.6 - 2.9:.1f}" == "17.7"
    grow = (1 - math.cos(math.radians(82))) / (1 - math.cos(math.radians(13)))
    assert f"{grow:.1f}" == "33.6" and f"{math.log(grow) / (3 * math.log(20.6 / 17.7)):.1f}" == "7.7"


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match=r"0\.5 to 25 m"):
        pp.Rope(length_m=0.4)
    with pytest.raises(ValueError, match="quarter of the rope"):
        pp.Rope(pull=0.3)
    with pytest.raises(ValueError, match="naught to 90°"):
        pp.Rope(start_deg=-1.0)
    with pytest.raises(ValueError, match="on or off"):
        pp.Rope(friction=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="90° before and 90° after"):
        pp.Rope(timing_deg=math.nan)
    with pytest.raises(ValueError, match="at most 2 ms"):
        pp.advance(PAGE, pp.start(PAGE), 0.003, True)
    with pytest.raises(ValueError, match="at most 300 s"):
        pp.run(PAGE, 301.0)


def test_the_six_checks_hold():
    found = results("pumping")
    assert [r.key for r in found] == ["spin_up", "cubed", "brake", "threshold", "timing", "botafumeiro"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pumping")}
    assert f"{found['spin_up'].expected:.4f}" == "1.2346"
    assert f"{1 - math.cos(math.radians(10)):.6f}" == "0.015192" and f"{(2 / 1.8) ** 3:.4f}" == "1.3717"
    assert f"{(2 / 1.8) ** 3 * (1 - math.cos(math.radians(10))):.6f}" == "0.020840"
    assert f"{found['cubed'].expected:.2f}" == "11.72"
    assert f"{0.9**12:.4f}" == "0.2824" and f"{found['brake'].expected:.2f}" == "15.81"
    assert found["brake"].setting["timing_deg"] == 90.0 and found["brake"].setting["start_deg"] == 30.0
    keep = found["threshold"].setting
    assert f"{100 * float(keep['pull']):.2f}" == "1.04" and keep["start_deg"] == 5.0 and keep["friction"] == "on"
    assert found["timing"].expected == pytest.approx(1.0, abs=1e-15) and f"{found['timing'].measured:.3f}" == "1.006"
    assert found["timing"].setting["timing_deg"] == 45.0 and found["timing"].setting["pull"] == 0.05
    assert f"{100 * found['timing'].tolerance:.1f}" == "1.5"
    assert found["botafumeiro"].expected == 8.0
    for r in found.values():
        assert r.setting["hand"] == "auto"
