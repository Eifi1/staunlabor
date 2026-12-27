"""The club that takes the swing (``golfswing``): the engine against the two papers it stands on, against what energy and
angular momentum demand, and every figure the page states.

The published swing's speed, energies and gains; a push begun too early and too late; the energy's balance and the
shoulders' angular momentum added up along the way, for swings all over the sliders; White's coasting swing and its
efficiency; the handover in the last moments; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import golf_swing as engine
from staunlabor.domain.experiments import golfswing_figures as figures
from staunlabor.domain.experiments import run_golfswing as run

pytestmark = pytest.mark.unit

PAGE = engine.Swing()
SWINGS = [
    engine.Swing(*setting)
    for setting in itertools.product((60.0, 90.0, 120.0, 150.0), (60.0, 160.0), (0.0, 7.0, 20.0), (0.0, 75.0, 180.0))
]


def at(**change: float) -> engine.SwingFigures:
    return figures(replace(PAGE, **change))


def test_the_page_s_swing_is_the_published_one():
    f = figures(PAGE)
    assert (PAGE.cock_deg, PAGE.shoulder_nm, PAGE.push_nm, PAGE.push_from_deg) == (90, 110, 0, 120)
    assert f.speed_ms == pytest.approx(47.0741, rel=3e-4)
    # Its table 2, natural release: 431.5 J in all, 386.0 of it the shoulders', 45.5 gravity's, 142.7 left in the arms.
    assert f.arm_j + f.club_j == pytest.approx(431.5, abs=0.1)
    assert (f.shoulder_j, f.gravity_j, f.arm_j) == pytest.approx((386.0, 45.5, 142.7), abs=0.2)


def test_the_figures_of_the_page_s_swing():
    f = figures(PAGE)
    assert f"{f.speed_ms:.1f} {3.6 * f.speed_ms:.0f} {f.hands_top_ms:.1f} {f.hands_ms:.1f}" == "47.1 169 10.5 9.7"
    assert f"{f.release_deg:.0f} {f.turn_deg:.0f} {f.release_s:.3f} {f.time_s:.3f}" == "54 201 0.165 0.330"
    assert f"{f.shoulder_j:.0f} {f.gravity_j:.0f} {100 * f.club_j / (f.club_j + f.arm_j):.0f}" == "386 46 67"
    assert f"{f.stiff_ms:.1f} {f.wrist_j:.0f}" == "34.5 0"


def test_in_the_last_moments_the_arms_lose_24_j_although_the_shoulders_give_116():
    swung = run(PAGE)
    fastest = max(range(len(swung.states)), key=lambda k: swung.states[k][1])
    then, end = swung.states[fastest], swung.states[-1]
    (arms, club), (arms_end, club_end) = engine.energies_j(then), engine.energies_j(end)
    assert f"{swung.times_s[-1] - swung.times_s[fastest]:.3f} {arms:.0f}" == "0.065 166"
    assert f"{arms - arms_end:.0f} {110 * (end[0] - then[0]):.0f} {club_end - club:.0f}" == "24 116 147"


def test_a_push_from_the_start_costs_speed_and_a_late_one_gains_the_paper_s_5_6_per_cent():
    early, late, free = at(push_nm=15, push_from_deg=0), at(push_nm=15), figures(PAGE)
    assert (
        f"{early.speed_ms:.1f} {early.release_deg:.0f} {early.turn_deg:.0f} {late.speed_ms:.1f}" == "45.8 20 175 49.7"
    )
    assert early.shoulder_j < free.shoulder_j
    # The paper's 5.6 % is of its greatest speed, up to 0.0797 m/s above the one with the shaft vertical (its p. 28).
    gain = late.speed_ms / free.speed_ms - 1
    assert gain < 0.056 < gain + 0.0797 / free.speed_ms + 5e-4
    # The paper's table 2 for this push: 18.2 J from the wrists.
    assert late.wrist_j == pytest.approx(18.2, abs=0.2)
    # Its figure 7: begun at 180° of its angle 0.8 % less, at 230° 0.3 % less; the page counts from 90° on.
    for turn, loss in ((90.0, 0.008), (140.0, 0.003)):
        assert 1 - at(push_nm=15, push_from_deg=turn).speed_ms / late.speed_ms == pytest.approx(loss, abs=5e-4)
    best = max(range(0, 181, 10), key=lambda turn: at(push_nm=15, push_from_deg=turn).speed_ms)
    assert best == 120


def test_a_club_little_angled_gains_by_an_early_push_too_and_does_not_slow_the_hands():
    wide = at(cock_deg=150)
    assert at(cock_deg=150, push_nm=15, push_from_deg=0).speed_ms > wide.speed_ms + 1
    assert wide.hands_ms == wide.hands_top_ms
    assert at(cock_deg=60).speed_ms > figures(PAGE).speed_ms > wide.speed_ms > wide.stiff_ms
    for cock, torque in itertools.product(range(60, 151, 5), (60, 110, 160)):
        f = at(cock_deg=cock, shoulder_nm=torque)
        if cock <= 100:
            assert f.hands_top_ms - f.hands_ms > 0.1, (cock, torque)


@pytest.mark.parametrize("swing", SWINGS)
def test_no_energy_appears_or_goes_missing(swing: engine.Swing):
    f = figures(swing)
    assert f.arm_j + f.club_j == pytest.approx(f.shoulder_j + f.wrist_j + f.gravity_j, abs=1e-5)


@pytest.mark.parametrize("swing", SWINGS[::3])
def test_the_angular_momentum_about_the_shoulders_is_the_torques_added_up(swing: engine.Swing):
    swung = run(swing)
    pull = 9.80665 * math.sin(math.radians(60))

    def torque(y: engine.State) -> float:
        arms = (engine.ARM_KG * engine.ARM_CENTRE_M + engine.CLUB_KG * engine.ARM_M) * math.cos(y[0])
        return swing.shoulder_nm - pull * (arms + engine.CLUB_KG * engine.CLUB_CENTRE_M * math.cos(y[0] + y[2]))

    given = 0.0
    for k in range(1, len(swung.states)):
        step = swung.times_s[k] - swung.times_s[k - 1]
        given += step * (torque(swung.states[k - 1]) + torque(swung.states[k])) / 2
    _, rate, wrist, opening = swung.states[-1]
    # The club as a body of its own: its centre's velocity against the arm to it, and its spin.
    a, centre, whole = engine.ARM_M, engine.CLUB_CENTRE_M, rate + opening
    crossed = a * a * rate + centre**2 * whole + a * centre * math.cos(wrist) * (rate + whole)
    has = engine.ARM_INERTIA * rate + engine.CLUB_KG * crossed + engine.CLUB_INERTIA * whole
    assert has == pytest.approx(given, rel=1e-4)


@pytest.mark.parametrize("swing", SWINGS)
def test_every_swing_comes_free_before_the_ball_opens_and_never_folds_back(swing: engine.Swing):
    swung = run(swing)
    assert swung.times_s[swung.release] < swung.times_s[-1] < 0.5
    # A push set to any turn of the slider still finds the club on its way.
    assert swing.push_nm == 0 or swing.push_from_deg == 0 or swung.pushed_rad > 0
    assert min(y[2] for y in swung.states) >= swung.states[0][2] - 1e-9
    assert swung.states[-1][0] + swung.states[-1][2] == pytest.approx(math.radians(270))


def test_a_straight_rod_steps_to_the_speed_its_work_gives():
    # Arms and club as one body, stepped by hand: midpoint steps over half a turn.
    pull = 9.80665 * math.sin(math.radians(60))
    lever = 7.312 * 0.326 + 0.394 * (0.615 + 0.753)
    inertia = 1.150 + 0.077 + 0.394 * (0.615 + 0.753) ** 2
    angle, rate, h = math.pi / 2, 0.0, 1e-5
    while angle < 1.5 * math.pi:
        middle = angle + rate * h / 2
        rate += h * (110 - pull * lever * math.cos(middle)) / inertia
        angle = middle + rate * h / 2
    assert figures(PAGE).stiff_ms == pytest.approx(1.72 * rate, rel=1e-4)


def test_white_s_coasting_swing():
    share, stop = engine.coast(90)
    assert (engine.COAST_ARM_KG, engine.COAST_HEAD_KG, engine.COAST_ARM_M, engine.COAST_CLUB_M) == (3, 0.2, 0.67, 1)
    assert stop == pytest.approx(1.005)
    assert f"{100 * share:.0f} {100 * engine.coast(150)[0]:.0f} {stop / 0.2:.0f}" == "67 42 5"
    # "More than twice" the efficiency of a swing with the club stretched out.
    reach = 0.2 * 1.67**2
    assert share > 2 * reach / (3 * 0.67**2 + reach)
    # Energy and angular momentum before and after, for the head's share the function gives.
    arms, before = 3 * 0.67**2, 3 * 0.67**2 + 0.2 * (0.67**2 + 1)
    club_rate = math.sqrt(share * before / reach)
    arm_rate = (before - reach * club_rate) / arms
    assert arms * arm_rate**2 + reach * club_rate**2 == pytest.approx(before)


def test_white_s_optimum_of_41_per_cent(monkeypatch: pytest.MonkeyPatch):
    # His figure 2: a head of 167 g, times what a ball of 46 g takes over from it.
    monkeypatch.setattr(engine, "COAST_HEAD_KG", 0.167)
    passed_on = 4 * 0.167 * 0.046 / (0.167 + 0.046) ** 2
    assert engine.coast(90)[0] * passed_on == pytest.approx(0.41, abs=5e-3)


def test_it_refuses_what_lies_outside_its_sliders():
    for change, words in (
        ({"cock_deg": 59}, "60 to 150"),
        ({"cock_deg": math.nan}, "60 to 150"),
        ({"shoulder_nm": 161}, "60 to 160"),
        ({"push_nm": -1}, "0 to 20"),
        ({"push_from_deg": 181}, "0 to 180"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_a_swing_that_never_reaches_the_ball_is_refused(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(engine, "MOST_S", 0.1)
    with pytest.raises(ValueError, match=r"within 0\.1 s"):
        run(PAGE)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("golfswing")}
    assert set(found) == {"speed", "arms", "shoulders", "late", "standing", "stiff"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert (
        f"{found['speed'].expected:.2f} {found['late'].expected:.2f} {found['stiff'].expected:.2f}"
        == "47.07 49.71 34.50"
    )
    pull = 9.80665 * math.sin(math.radians(60))
    lever = 7.312 * 0.326 + 0.394 * (0.615 + 0.753)
    inertia = 1.150 + 0.077 + 0.394 * 1.368**2
    assert f"{lever:.3f} {pull:.3f} {math.pi * 110 + 2 * pull * lever:.1f} {inertia:.3f}" == "2.923 8.493 395.2 1.964"
    # The symbols' legends: the club about the wrists, and the coupling.
    assert f"{0.077 + 0.394 * 0.753**2:.3f} {0.394 * 0.753 * 0.615:.3f}" == "0.300 0.182"
