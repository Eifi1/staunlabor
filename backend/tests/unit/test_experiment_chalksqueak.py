"""The squeaking chalk's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the pitch at the start and of longer and shorter chalk; the
silence of a dragged, a quicker and a broken chalk; the dots of a steep one and the angle at which it wedges; that a dragged
chalk never leaves the board; the line written twice as finely; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chalk_squeak as chalk
from staunlabor.domain.experiments import chalksqueak_figures as figures

pytestmark = pytest.mark.unit

PAGE = chalk.Chalk()
#: A chalk's length as sold, mm (madehow.com, "Chalk").
STICK_MM = 80


def at(**changes: object) -> chalk.ChalkFigures:
    return figures(replace(PAGE, **changes))


def test_the_page_starts_with_a_pushed_chalk_that_squeaks_at_1890_hz():
    f = figures(PAGE)
    assert (PAGE.way, PAGE.angle_deg, PAGE.press_n, PAGE.speed_m_s, PAGE.free_mm) == ("pushed", 45, 3, 0.15, 45)
    assert f.state == "squeak"
    assert f"{f.hz:.0f} {f.own_hz:.0f} {f.board_n:.1f} {f.limit_m_s:.2f}" == "1888 1926 5.0 0.26"
    # The tip sways by some 15 thousandths of a millimetre, there and back about 30.
    assert f"{1e6 * f.swing_m:.0f}" == "15"


def test_dragged_the_same_chalk_is_quiet():
    f = at(way="dragged")
    assert f.state == "quiet"
    assert f"{f.board_n:.1f} {f.limit_m_s:.2f}" == "2.1 0.11"


def test_quicker_or_lighter_it_is_quiet_too():
    assert at(speed_m_s=0.3).state == "quiet"
    assert at(press_n=1.5).state == "quiet"


def test_broken_in_two_it_is_quiet_until_it_is_pressed_harder():
    half = at(free_mm=22.5)
    assert half.state == "quiet"
    assert half.limit_m_s == pytest.approx(figures(PAGE).limit_m_s / 2)
    assert half.own_hz == pytest.approx(4 * figures(PAGE).own_hz)
    louder = at(free_mm=22.5, press_n=4)
    assert louder.state == "squeak" and f"{louder.hz:.0f}" == "7655"


def test_a_slow_stroke_squeaks_lower():
    slow = at(speed_m_s=0.05)
    assert f"{slow.hz:.0f} {1e6 * slow.swing_m:.1f}" == "1546 8.7"
    # Sticking takes almost half the round there.
    assert f"{slow.stick_s * slow.hz:.2f}" == "0.47"
    tones = [at(speed_m_s=v).hz for v in (0.05, 0.1, 0.15, 0.2, 0.25)]
    assert tones == sorted(tones) and tones[-1] < figures(PAGE).own_hz


def test_steeper_it_writes_dots_and_steeper_still_it_wedges():
    f = at(angle_deg=55)
    assert f.state == "dots"
    assert f"{f.pitch_mm:.1f} {f.gap_mm:.1f} {f.dots_hz:.0f} {f.arm_n:.0f}" == "9.9 3.2 15 22"
    states = [at(angle_deg=a).state for a in range(20, 71)]
    assert [s for i, s in enumerate(states) if i == 0 or s != states[i - 1]] == ["squeak", "dots", "stuck"]
    assert 20 + states.index("dots") == 52
    assert f"{f.wedge_deg:.0f}" == "59"
    # At 58° it could still be torn loose, with more than the hand gives; past the wedging angle nothing does it.
    assert at(angle_deg=58).state == "stuck" and at(angle_deg=58).arm_n > chalk.GIVE_UP_N
    assert at(angle_deg=60).arm_n is None


def test_from_50_degrees_on_another_speed_or_pressure_brings_the_dots():
    # The page's ``HOPS_FROM_DEG``: with 3 N just above the squeak's limit; a degree less steep nowhere.
    strokes = [(n, round(0.01 * v, 2)) for n in (1, 3, 5) for v in range(5, 51, 1) if 0.08 < 0.01 * v / n < 0.12]
    hops = {a: [s for s in strokes if at(angle_deg=a, press_n=s[0], speed_m_s=s[1]).state == "dots"] for a in (49, 50)}
    assert hops[49] == [] and (3, 0.28) in hops[50]
    # At 53° a light push hops where a strong one squeaks, and the strong one hops when it is quicker.
    assert [at(angle_deg=53, press_n=n).state for n in (2, 3, 4, 6, 8)] == ["dots"] * 3 + ["squeak"] * 2
    assert at(angle_deg=53, press_n=6, speed_m_s=0.2).state == "dots"
    assert at(angle_deg=53, speed_m_s=0.4).state == "quiet" and at(angle_deg=53, speed_m_s=0.3).state == "dots"
    assert all(at(angle_deg=55, press_n=n).state == "dots" for n in range(1, 9))


def test_with_the_greater_force_of_sticking_the_squeak_would_be_lower_and_its_limit_higher():
    f = figures(PAGE)
    # Pushed at 45°: 3/(1 − 0.6) N on the board while it sticks, 3/(1 − 0.4) while it slides.
    drop = 0.6 * 3 / 0.4 - 0.4 * 3 / 0.6
    omega = 2 * math.pi * f.own_hz
    mass = chalk.DENSITY_KG_M3 * math.pi * chalk.THICK_M**2 / 4 * 0.045 / 4
    stick = 2 * drop / (mass * omega**2 * PAGE.speed_m_s)
    slip = 2 * (math.pi - math.atan(drop / (PAGE.speed_m_s * mass * omega))) / omega
    limit = drop / (math.sqrt(4 * math.pi * chalk.CHALK_ZETA) * mass * omega)
    assert f"{1 / (stick + slip):.0f} {limit:.2f}" == "1642 0.65"
    assert 1 / (stick + slip) < f.hz and limit > f.limit_m_s


def test_the_faster_the_hand_the_farther_apart_the_dots():
    pitches = [at(angle_deg=55, speed_m_s=v).pitch_mm for v in (0.05, 0.15, 0.3, 0.5)]
    assert pitches == sorted(pitches)
    assert f"{at(angle_deg=55, speed_m_s=0.3).pitch_mm:.0f}" == "16"


def test_a_dragged_chalk_never_leaves_the_board():
    for angle in (20, 45, 55, 70):
        for press in chalk.PRESSES_N:
            for speed in (0.05, 0.15, 0.5):
                line = chalk.write(chalk.Chalk("dragged", angle, press, speed))
                assert len(line.touches) == 1
                assert max(y for _, y in line.tip) == 0


def test_the_chalk_of_the_whole_line_would_write_dots_if_pushed():
    dragged = chalk.Chalk("dragged", 55, 8)
    assert len(chalk.write(dragged).touches) == 1
    assert figures(replace(dragged, way="pushed")).state == "dots"


def test_the_next_own_tone_of_a_clamped_rod_is_6_3_times_the_first():
    # Wikipedia's roots: 0.596864 π and 1.49418 π; Zlokapa's overtones lay at 2, 3 and 4 times.
    assert f"{(1.49418 / 0.596864) ** 2:.1f}" == "6.3"


def test_the_line_is_followed_in_20000_steps_a_second():
    assert round(1 / chalk.STEP_S) == 20_000


def test_the_wedging_is_the_friction_angle_from_the_upright():
    wedge = math.radians(figures(PAGE).wedge_deg)
    assert math.tan(wedge) == pytest.approx(1 / 0.6)
    # Less friction wedges later.
    assert f"{90 - math.degrees(math.atan(0.5)):.0f}" == "63"


def test_a_line_written_more_finely_has_the_same_dots(monkeypatch: pytest.MonkeyPatch):
    coarse = at(angle_deg=55)
    monkeypatch.setattr(chalk, "STEP_S", 1e-5)
    chalk.write.cache_clear()
    fine = at(angle_deg=55)
    chalk.write.cache_clear()
    assert fine.pitch_mm == pytest.approx(coarse.pitch_mm, rel=2e-3)
    assert fine.gap_mm == pytest.approx(coarse.gap_mm, rel=1e-2)


def test_the_arm_and_the_chalk_are_springs_of_very_different_size():
    f = figures(PAGE)
    arm_hz = math.sqrt(chalk.ARM_N_M / chalk.ARM_KG) / (2 * math.pi)
    assert f"{arm_hz:.0f}" == "71" and f.own_hz > 20 * arm_hz
    assert PAGE.free_mm < STICK_MM


@pytest.mark.parametrize(
    "changes",
    [
        {"way": "thrown"},
        {"angle_deg": 19},
        {"angle_deg": math.nan},
        {"press_n": 9},
        {"speed_m_s": 0.6},
        {"free_mm": 14},
    ],
)
def test_it_refuses_what_no_chalk_does(changes: dict[str, object]):
    with pytest.raises(ValueError, match=r"pushed or dragged|, is \d"):
        replace(PAGE, **changes)


def test_the_checks_pass_with_the_figures_their_words_state():
    rows = {r.key: r for r in results("chalksqueak")}
    assert list(rows) == ["recorded", "own", "limit", "slow", "line", "wedge"]
    assert all(r.deviation <= r.tolerance for r in rows.values())
    assert f"{100 * rows['recorded'].deviation:.0f}" == "6"
    assert [f"{rows[k].measured:.4g}" for k in ("own", "limit", "slow", "line", "wedge")] == [
        "1926",
        "0.2605",
        "1546",
        "1",
        "59.04",
    ]
