"""The rope walker's engine against the physics its page states.

Every figure in the page's sentences is asserted here: 1.4 s and 2.2 s from 1° to 30°, the 0.8 s
between them; the moment of inertia 2.8 times and the slowness 1.56 times as large; what a 1 m pole of the
same weight, one of half the length and a droop of 2 m do; the 7 m its centre would have to hang; the latest
answers 0.49 s and 0.77 s, the 19 % and 46 % at 0.27 s; the stick on the hand; the hand that turns
round too late; that the reckoned walker does stand and fall where the page says; the refusals; the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import balance_walk as engine
from staunlabor.domain.experiments import ropewalk_figures

pytestmark = pytest.mark.unit

ALONE = engine.Setup(pole_kg=0.0)
POLE = engine.Setup()


def _runs(s: engine.Setup, holder: str, seconds: float = 10.0) -> engine.Walk:
    return engine.later(s, engine.begin(s), round(seconds / engine.STEP_S), holder)


def test_a_fall_takes_1_4_s_and_with_the_pole_2_2_s():
    alone, pole = ropewalk_figures(ALONE), ropewalk_figures(POLE)
    assert f"{alone.fall_s:.1f}" == "1.4" and f"{pole.fall_s:.1f}" == "2.2"
    assert f"{pole.fall_s - alone.fall_s:.1f}" == "0.8"
    # The time loop falls as the integral says, to its step.
    for s, f in ((ALONE, alone), (POLE, pole)):
        walk = _runs(s, "none")
        assert walk.fallen and 0 <= walk.t_s - f.fall_s < engine.STEP_S + 1e-9
    assert math.degrees(engine.START_RAD) == pytest.approx(1) and math.degrees(engine.FALL_RAD) == pytest.approx(30)


def test_the_pole_makes_the_moment_of_inertia_2_8_times_and_the_slowness_1_56_times_as_large():
    f = ropewalk_figures(POLE)
    assert f"{f.inertia_times:.1f}" == "2.8" and f"{f.slowness_times:.2f}" == "1.56"
    assert f"{f.inertia_kg_m2:.0f}" == "261" and f"{ropewalk_figures(ALONE).inertia_kg_m2:.0f}" == "92"
    assert f"{ropewalk_figures(ALONE).slowness_s:.2f}" == "0.35" and f"{f.slowness_s:.2f}" == "0.54"
    # The pole is a seventh of all the weight: 13 of 91 kg.
    assert pytest.approx(1 / 7) == engine.POLE_KG / (engine.POLE_KG + engine.BODY_KG)


def test_it_is_the_length_that_counts_above_all_and_weight_only_far_out():
    alone = ropewalk_figures(ALONE).fall_s
    short, half = ropewalk_figures(engine.Setup(pole_m=1.0)), ropewalk_figures(engine.Setup(pole_m=6.0))
    # 13 kg at a metre's length: no longer than without, even a hair shorter.
    assert f"{short.fall_s:.1f}" == "1.4" and short.fall_s < alone
    # Half the length: a quarter of the inertia the length adds, 0.2 of the 0.8 s.
    assert f"{half.fall_s:.2f}" == "1.65" and f"{half.fall_s - alone:.1f}" == "0.2"
    grown = [ropewalk_figures(engine.Setup(pole_m=m)).fall_s for m in range(1, 15)]
    assert grown == sorted(grown)
    # A long pole helps more the heavier it is.
    light, heavy = (ropewalk_figures(engine.Setup(pole_kg=kg)).fall_s for kg in (1.0, 25.0))
    assert f"{light:.1f}" == "1.5" and f"{heavy:.1f}" == "2.6"


def test_a_droop_of_2_m_gives_less_than_a_tenth_of_a_second_and_never_makes_him_stand():
    f, straight = ropewalk_figures(engine.Setup(droop_m=2.0)), ropewalk_figures(POLE)
    assert f"{f.fall_s:.2f}" == "2.30" and 0.08 < f.fall_s - straight.fall_s < 0.1
    assert f"{100 * (straight.centre_m - f.centre_m):.0f}" == "10" and f"{f.centre_m:.2f}" == "0.90"
    # The pole's centre 7 m below the hands puts the whole centre of mass at the rope.
    assert f"{straight.hang_m:.1f}" == "7.0" and ropewalk_figures(ALONE).hang_m is None
    sum_n_m = engine.BODY_KG * engine.CENTRE_M + engine.POLE_KG * (engine.CENTRE_M - straight.hang_m)
    assert sum_n_m == pytest.approx(0, abs=1e-9)
    # At a sixth of its length in droop a pole would be 7 % longer than its span.
    n = 20_000
    arc = sum(math.hypot(1 / n, 4 * engine.MOST_DROOP * 2 * ((i + 0.5) / n - 0.5) / n) for i in range(n))
    assert f"{arc:.2f}" == "1.07"


def test_the_latest_answer_and_the_share_he_may_misjudge():
    alone, pole = ropewalk_figures(ALONE), ropewalk_figures(POLE)
    assert f"{alone.critical_s:.2f}" == "0.49" and f"{pole.critical_s:.2f}" == "0.77"
    assert engine.REACTION_S == 0.27
    assert f"{100 * alone.tolerance:.0f}" == "19" and f"{100 * pole.tolerance:.0f}" == "46"
    assert f"{100 * engine.NOVICE_SHARE:.1f}" == "14.1"
    assert (alone.room, pole.room) == ("wide", "wide")
    assert ropewalk_figures(engine.Setup(0.0, delay_s=0.3)).room == "narrow"
    assert ropewalk_figures(engine.Setup(delay_s=0.77)).room == "none"
    assert ropewalk_figures(engine.Setup(delay_s=0.77)).tolerance is None


def test_from_1_degree_he_falls_a_little_before_the_latest_answer_though_he_makes_no_error():
    for kg, stands, falls in ((0.0, 0.44, 0.45), (13.0, 0.69, 0.70)):
        held, lost = engine.Setup(kg, delay_s=stands), engine.Setup(kg, delay_s=falls)
        assert ropewalk_figures(lost).room == "narrow"
        assert not _runs(held, "reflex", 60).fallen and _runs(lost, "reflex", 30).fallen
    # The same close to the limit for poles of other lengths and weights.
    for kg, length in ((25.0, 14.0), (13.0, 6.0), (25.0, 1.0)):
        latest = ropewalk_figures(engine.Setup(kg, length)).critical_s
        for share, fallen in ((0.88, False), (0.95, True)):
            s = engine.Setup(kg, length, delay_s=round(share * latest, 3))
            assert _runs(s, "reflex", 40).fallen is fallen


def test_from_rest_the_first_time_t_brings_one_and_a_half_times_the_tilt():
    slow = ropewalk_figures(POLE).slowness_s
    tilts = [_runs(POLE, "none", k * slow).past[-1][0] / engine.START_RAD for k in (1, 2, 3)]
    assert f"{tilts[0]:.1f}" == "1.5"
    assert f"{tilts[2] / tilts[1]:.1f}" == "2.7"


def test_the_gains_lie_in_the_region_where_no_swing_grows():
    # Inside: on the region's edge p(ω), d(ω) every ω with this d has a larger p.
    for s in (ALONE, POLE):
        slow, tau = engine.slowness_s(s), s.delay_s
        p, d, share = engine.gains(slow, tau)
        a = 1 / slow**2
        edge = [((a + w * w) * math.cos(w * tau), (a + w * w) * math.sin(w * tau) / w) for w in _turns(tau)]
        assert a < p < max(e[0] for e in edge)
        assert p * (1 - share) == pytest.approx(a) and p * (1 + share) == pytest.approx(max(e[0] for e in edge))
        nearest = min(edge, key=lambda e: abs(e[1] - d))
        assert nearest[0] > p
    # Too weak he may be by the share itself, too strong by a little less: 43 % with the pole.
    assert f"{100 * (nearest[0] / p - 1):.0f}" == "43"


def _turns(tau: float) -> list[float]:
    return [k / 2000 * math.pi / 2 / tau for k in range(1, 2000)]


def test_the_reckoned_walker_stands_while_there_is_room_and_falls_when_he_answers_too_late():
    for kg in (0.0, 13.0):
        for delay in (0.05, 0.15, 0.27, 0.4, 0.6, 0.8, 1.0):
            s = engine.Setup(kg, delay_s=delay)
            room, walk = ropewalk_figures(s).room, _runs(s, "reflex")
            if room == "none":
                assert walk.fallen, s
            if room == "wide":
                assert not walk.fallen and abs(walk.past[-1][0]) < math.radians(1), s
                later = engine.later(s, engine.pushed(s, walk), 2000, "reflex")
                assert not later.fallen, s


def test_the_same_push_turns_him_2_8_times_less_with_the_pole():
    speeds = [engine.pushed(s, engine.begin(s)).past[-1][1] for s in (ALONE, POLE)]
    assert f"{speeds[0] / speeds[1]:.1f}" == "2.8"


@pytest.mark.parametrize(("s", "limit"), [(ALONE, "0.24"), (POLE, "0.38")])
def test_a_hand_that_always_pushes_in_full_must_turn_round_in_time(s, limit):
    f = ropewalk_figures(s)
    assert f"{f.hand_limit_s:.2f}" == limit
    for late, falls in ((0.9, False), (1.1, True)):
        steps = round(late * f.hand_limit_s / engine.STEP_S)
        walk, hands = engine.begin(s), [0.0] * steps
        for _ in range(4000):
            tilt, speed = walk.past[-1]
            hands.append(-math.copysign(1.0, tilt + f.slowness_s * speed))
            walk = engine.later(s, walk, 1, "own", hands[-1 - steps])
        assert walk.fallen is falls


def test_a_short_stick_on_the_hand_tips_too_fast():
    # A rod on its end: T = √(2l/(3g)), so l = (3/4)·g·τ² at the latest answer √2·T.
    shortest = 0.75 * engine.G_M_S2 * engine.REACTION_S**2
    assert f"{100 * shortest:.0f}" == "54"
    rod = math.sqrt(2 * shortest / (3 * engine.G_M_S2))
    assert engine.critical_delay_s(rod) == pytest.approx(engine.REACTION_S)
    assert engine.gains(rod * 0.999, engine.REACTION_S) is None
    # A metre of stick tips faster than the walker does without his pole.
    assert f"{math.sqrt(2 / (3 * engine.G_M_S2)):.2f}" == "0.26"


@pytest.mark.parametrize(
    ("wrong", "message"),
    [
        ({"pole_kg": -1}, "0 to 25 kg"),
        ({"pole_kg": math.nan}, "0 to 25 kg"),
        ({"pole_m": 15.1}, "1 to 15 m"),
        ({"droop_m": 2.1}, "a sixth of its length"),
        ({"delay_s": 0.0}, "0.05 to 1.5 s"),
    ],
)
def test_a_pole_or_an_answer_out_of_bounds_is_refused(wrong, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**wrong)


def test_an_unknown_holder_and_more_than_a_full_hand_are_refused():
    with pytest.raises(ValueError, match="none, reflex or own"):
        engine.later(POLE, engine.begin(POLE), 1, "wind")
    with pytest.raises(ValueError, match="-1 to 1"):
        engine.later(POLE, engine.begin(POLE), 1, "own", 2.0)


def test_the_six_checks_hold_and_their_words_state_their_figures():
    found = {r.key: r for r in results("ropewalk")}
    assert list(found) == ["alone", "pole", "latest", "misjudge", "fall", "droop"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["fall", "droop"]
    assert f"{found['latest'].expected:.3f}" == "0.766" and f"{found['fall'].expected:.3f}" == "2.221"
    assert f"{found['droop'].expected:.1f}" == "254.3"
    assert f"{found['misjudge'].setting['delay_s']:.2f}" == "0.32"
    # The paper's 0.707 m belongs to 0.31 s, not to the 0.3 s it names, and so does its 6.432 m for 50 %.
    assert f"{0.75 * 9.81 * 0.31**2:.3f}" == "0.707" and f"{0.75 * 9.81 * 0.3**2:.3f}" == "0.662"
    assert engine.gains(math.sqrt(2 * 6.432 / (3 * 9.81)), 0.31)[2] == pytest.approx(0.5, abs=1e-4)
