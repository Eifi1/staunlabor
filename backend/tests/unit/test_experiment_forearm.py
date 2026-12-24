"""The forearm's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: ten kilos in the hand and 1039 N in the muscle, as much as
106 kg weigh; the lever arms; 917 N in the elbow; the pull at 30° and 150°; 6.9 cm of muscle for 79.6 cm of the load's
way; hooked on twice as far out; the fibres' 12.8 cm; the work on both sides; the measured lever arm of 4.7 cm; the shares
of three muscles; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lever_arm_muscle as engine
from staunlabor.domain.experiments.lever_arm_muscle import Setup, figures

pytestmark = pytest.mark.unit

START = Setup()


def pull(**change: float) -> float:
    return figures(replace(START, **change)).muscle_n


def test_ten_kilos_in_the_hand_are_over_a_hundred_in_the_muscle():
    f = figures(START)
    assert (START.load_kg, START.reach_cm, START.attach_cm, START.arm_kg) == (10, 38, 4, 2.5)
    assert f"{f.muscle_n:.0f}" == "1039" and f"{f.muscle_kg:.0f}" == "106"
    assert f"{f.torque_nm:.1f}" == "41.2" and f"{f.lever_cm:.2f}" == "3.96"
    assert f"{f.load_lever_cm:.1f}" == "38.0"
    # More than ten times what the load weighs.
    assert f"{f.muscle_n / (10 * engine.G0):.1f}" == "10.6"
    # Without a load the forearm alone takes 99 N.
    assert f"{pull(load_kg=0.0):.0f}" == "99"


def test_the_elbow_bears_what_the_muscle_pulls_beyond_the_weights():
    f = figures(START)
    assert f"{f.joint_n:.0f}" == "917"
    # Pushed down and outwards; the three forces on the forearm add up to naught, and so do their turnings.
    length = math.hypot(4, 30)
    muscle = (-f.muscle_n * 4 / length, f.muscle_n * 30 / length)
    assert f.joint_x_n + muscle[0] == pytest.approx(0, abs=1e-9)
    assert f.joint_y_n + muscle[1] == pytest.approx(12.5 * engine.G0)
    assert f.joint_x_n > 0 > f.joint_y_n
    assert muscle[1] * 0.04 == pytest.approx(f.torque_nm)


def test_the_pull_hardly_changes_with_the_bend_since_both_lever_arms_shrink():
    assert f"{pull(angle_deg=30.0):.0f}" == "913" and f"{pull(angle_deg=150.0):.0f}" == "1151"
    bends = [pull(angle_deg=float(a)) for a in range(30, 151)]
    assert bends == sorted(bends)
    # The load's lever arm halves from 90° to either end.
    for angle in engine.ANGLES:
        assert figures(replace(START, angle_deg=angle)).load_lever_cm == pytest.approx(19)
    # The pull goes with the muscle's length alone.
    ratio = math.sqrt(916 + 240 * math.cos(math.radians(30))) / math.sqrt(916 - 240 * math.cos(math.radians(30)))
    assert bends[-1] / bends[0] == pytest.approx(ratio)


def test_the_muscle_shortens_little_while_the_load_goes_far():
    f = figures(START)
    assert f"{f.shorten_cm:.1f}" == "6.9" and f"{f.path_cm:.1f}" == "79.6"
    assert f"{f.path_cm / f.shorten_cm:.1f}" == "11.5"
    assert f"{f.work_j:.1f}" == "71.3"
    # The pull summed over the muscle's way is the work on the weights.
    steps = 2000
    edges = [150 - 120 * i / steps for i in range(steps + 1)]
    lengths = [math.sqrt(916 - 240 * math.cos(math.radians(a))) / 100 for a in edges]
    pulls = [pull(angle_deg=a) for a in edges]
    summed = sum((pulls[i] + pulls[i + 1]) / 2 * (lengths[i] - lengths[i + 1]) for i in range(steps))
    assert summed == pytest.approx(f.work_j, rel=1e-6)


def test_hooked_on_twice_as_far_out_it_pulls_half_and_would_need_more_way_than_its_fibres_are_long():
    out = figures(replace(START, attach_cm=8.0))
    assert f"{out.muscle_n:.0f}" == "533" and f"{out.shorten_cm:.1f}" == "13.7"
    assert out.muscle_n / pull() == pytest.approx(0.51, abs=0.005)
    assert engine.FIBRE_CM == 12.8 and out.shorten_cm > engine.FIBRE_CM
    # The page's line says so from about 7.5 cm on.
    assert figures(replace(START, attach_cm=7.4)).shorten_cm < 12.8 < figures(replace(START, attach_cm=7.5)).shorten_cm
    # The measured change of length: 56 % of 12.8 cm.
    assert f"{0.56 * engine.FIBRE_CM:.1f}" == "7.2"


def test_nearer_to_the_elbow_the_same_load_is_lighter_for_the_muscle():
    assert f"{pull(reach_cm=19.0):.0f}" == "569"
    # Half the load in the hand takes the same: only load times distance counts.
    assert pull(reach_cm=19.0) == pytest.approx(pull(load_kg=5.0))


def test_with_the_measured_lever_arm_of_4_7_cm_it_is_887_n():
    assert f"{pull(attach_cm=4.7):.0f}" == "887"


def test_the_assumed_sizes_are_the_ones_the_page_names():
    assert (engine.ANCHOR_CM, engine.ARM_CENTRE_CM, engine.ANGLES) == (30, 16, (30, 150))


def test_with_nothing_to_hold_there_is_no_pull():
    f = figures(replace(START, load_kg=0.0, arm_kg=0.0))
    assert (f.muscle_n, f.joint_n, f.work_j) == (0, 0, 0)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"load_kg": -0.1}, "0 to 25 kg"),
        ({"load_kg": math.nan}, "0 to 25 kg"),
        ({"reach_cm": 14.0}, "15 to 40 cm"),
        ({"reach_cm": 41.0}, "15 to 40 cm"),
        ({"attach_cm": 1.9}, "2 to 20 cm"),
        ({"attach_cm": 21.0}, "2 to 20 cm"),
        ({"arm_kg": 4.1}, "0 to 4 kg"),
        ({"angle_deg": 29.0}, "30 to 150 degrees"),
        ({"angle_deg": 151.0}, "30 to 150 degrees"),
    ],
)
def test_the_engine_refuses_what_is_no_such_arm(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        figures(replace(START, **change))


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("forearm")}
    assert list(found) == ["book", "joint", "lifter", "varies", "peak", "work"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    shown = {key: f"{r.measured:.1f}" for key, r in found.items()}
    assert shown == {
        "book": "474.9",
        "joint": "411.8",
        "lifter": "1817.6",
        "varies": "32.5",
        "peak": "4.0",
        "work": "71.3",
    }
    assert f"{found['peak'].setting['angle_deg']:.1f}" == "82.3"
    # The slant: at 90° the line leans by 7.6° and is 0.9 % longer than 30 cm, at the lifter's 60° it is 5.7 % shorter.
    assert f"{math.degrees(math.atan(4 / 30)):.1f}" == "7.6" and f"{100 * (math.hypot(4, 30) / 30 - 1):.1f}" == "0.9"
    lifter = math.sqrt(3.81**2 + 900 - 3.81 * 30)
    assert f"{100 * (1 - lifter / 30):.1f}" == "5.7"
    # Both sides of the work: the mean pull and the way; the weights and how high they go.
    assert f"{(pull(angle_deg=30.0) + pull(angle_deg=150.0)) / 2:.0f}" == "1032"
    assert asdict(START) == dict(found["work"].setting)


def test_the_measured_values_the_page_quotes_stand_in_its_sources():
    found = {r.key: r for r in results("forearm")}
    shares = found["book"].sources[1].quote
    assert all(share in shares for share in ("BRA had", "(47%)", "BIC (34%)", "BRD (19%)")) and 47 + 34 + 19 == 100
    fibres = found["peak"].sources[1].quote
    assert all(part in fibres for part in ("56%", "12.8cm", "4.7cm", "in 10 upper extremity specimens"))
    varies = found["varies"].sources[0].quote
    assert "in two anatomic specimens" in varies and "at least 30%" in varies
