"""The bowed string's engine against the physics its page states, and every figure of its prose.

The run is checked against what it was not told: Schelleng's two limits, the ideal corner's path, and the power that a
sawtooth leaves in the bridge.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bowed_string, bowed_string_figures

PAGE = bowed_string.Bowing()
#: The page's years: "In 1862 Helmholtz wrote a book" (Woodhouse, *Euphonics*, 9.1); Schelleng's "The bowed string and the
#: player", J. Acoust. Soc. Am. 53 (1973); the bowing machine of Schoonderwaldt, Guettler and Askenfelt (ISMA 2007).
HELMHOLTZ, SCHELLENG, MACHINE = 1862, 1973, 2007


def test_the_page_starts_with_a_full_tone_and_these_figures() -> None:
    f = bowed_string_figures(PAGE)
    assert (f.regime, f.slips_a_round, f.slip_share) == ("one", 1.0, 0.1)
    assert f"{f.least_n:.3f} {f.most_n:.2f}" == "0.032 0.65"
    assert f"{100 * f.slip_speed_m_s:.0f}" == "45"
    assert f"{1000 * f.stick_m:.2f} {1000 * f.swing_m:.2f}" == "0.31 0.43"
    assert f"{f.bridge_n:.2f} {1000 * f.power_w:.2f}" == "0.50 0.90"


def test_a_round_takes_seven_thousandths_of_a_second_and_the_string_sticks_for_nine_tenths_of_it() -> None:
    period_ms = 1000 / bowed_string.TONE_HZ
    assert f"{period_ms:.1f} {0.9 * period_ms:.1f} {0.1 * period_ms:.1f}" == "6.8 6.1 0.7"
    assert f"{bowed_string.ROUNDS / bowed_string.TONE_HZ:.1f}" == "1.4"
    # It slips nine times as fast as the bow goes.
    assert bowed_string.slip_speed_m_s(PAGE) / PAGE.speed_m_s == pytest.approx(9)


@pytest.mark.parametrize(("force", "regime", "slips"), [(0.013, "several", 9), (1.9, "rough", 1)])
def test_too_light_a_bow_lets_the_string_slip_often_and_too_heavy_a_one_makes_it_rough(
    force: float, regime: str, slips: float
) -> None:
    f = bowed_string_figures(replace(PAGE, force_n=force))
    assert f.regime == regime
    if regime == "several":
        assert f.slips_a_round > 1.5
    else:
        # Fewer slips than rounds: the string stays stuck when the corner comes by.
        assert f.slips_a_round < slips


def test_a_very_light_and_fast_bow_slides_almost_all_the_time() -> None:
    f = bowed_string_figures(bowed_string.Bowing(speed_m_s=0.2, force_n=0.01))
    assert f.regime == "sliding" and f.slip_share > 0.9


def test_the_check_cases_words_of_what_to_press_next_hold() -> None:
    light, hard = (bowed_string_figures(replace(PAGE, force_n=force)) for force in (0.02, 1.0))
    assert light.regime == "several" and light.slips_a_round > 1.5
    assert hard.regime == "rough"
    # Of the 200 rounds the page judges and shows the last 40, each of 400 steps.
    assert (bowed_string.ROUNDS, bowed_string.KEPT, bowed_string.STEPS) == (200, 40, 400)


def test_the_run_keeps_to_schellengs_two_limits_which_it_is_not_told() -> None:
    for speed in (0.08, 0.15):
        for place in (0.05, 0.08, 0.12, 0.16):
            b = bowed_string.Bowing(speed_m_s=speed, place=place)
            least, most = bowed_string.least_force_n(b), bowed_string.most_force_n(b)
            for force, wanted in (
                (least / 1.5, {"several", "sliding"}),
                (least * 1.5, {"one"}),
                (math.sqrt(least * most), {"one"}),
                (most / 1.5, {"one"}),
                (most * 1.5, {"rough"}),
            ):
                f = bowed_string_figures(replace(b, force_n=force))
                assert f.regime in wanted, (speed, place, force, f)


def test_at_the_page_s_start_the_run_meets_the_upper_limit_and_lies_a_quarter_above_the_lower_one() -> None:
    f = bowed_string_figures(PAGE)

    def regime(force: float) -> str:
        return bowed_string_figures(replace(PAGE, force_n=force)).regime

    assert [regime(force) for force in (0.033, 0.035, 0.038, 0.040)] == ["several"] * 4
    assert [regime(force) for force in (0.041, 0.044, 0.050)] == ["one"] * 3
    assert 0.040 / f.least_n < 1.25 < 0.041 / f.least_n
    assert regime(0.95 * f.most_n) == "one" and regime(1.05 * f.most_n) == "rough"


def test_a_hard_pressed_bow_too_can_let_the_string_slip_several_times_a_round() -> None:
    """Why the page's line for several slips asks on which side of the two limits' middle the bow is pressed."""
    b = bowed_string.Bowing(speed_m_s=0.02, place=0.13, force_n=0.18)
    f = bowed_string_figures(b)
    assert (f.regime, f.slips_a_round) == ("several", 2.0)
    assert math.sqrt(f.least_n * f.most_n) < b.force_n < f.most_n


def test_the_years_of_the_corner_the_limits_and_the_machine() -> None:
    locale = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/en.json"
    words = json.loads(locale.read_text(encoding="utf-8"))["experiments"]["bowedstring"]
    assert str(HELMHOLTZ) in words["at"]["lens"]
    assert str(SCHELLENG) in words["model"]["limits"] and str(MACHINE) in words["model"]["measured"]


def test_the_simulated_string_is_two_straight_lines_whose_corner_runs_the_ideal_way() -> None:
    run = bowed_string.simulate(PAGE)
    # The kept rounds begin where the string has just caught on the bow.
    assert run.slips[-1] and not run.slips[0]
    swing = bowed_string.swing_m(PAGE)
    for step in range(0, bowed_string.STEPS, 9):
        heights = bowed_string.shape_m(run, step)
        assert len(heights) == bowed_string.STEPS // 2 + 1 and heights[0] == 0 and abs(heights[-1]) < 1e-15
        at, height = bowed_string.corner(PAGE.place, step / bowed_string.STEPS)
        for i, y in enumerate(heights):
            x = 2 * i / bowed_string.STEPS
            ideal = height * (x / at if x < at else (1 - x) / (1 - at)) if 0 < at < 1 else 0.0
            # The bow's steady pull bends the string a little its way: a tenth of the lens and less, and a wave's step.
            assert abs(y / swing - ideal) < 0.2


def test_the_ideal_corner_goes_to_the_finger_and_comes_back_on_the_other_side() -> None:
    assert bowed_string.corner(0.1, 0.0) == (0.1, pytest.approx(-0.36))
    at, height = bowed_string.corner(0.1, 0.2)
    assert (at, height) == (pytest.approx(0.5), pytest.approx(-1.0))
    at, height = bowed_string.corner(0.1, 0.7)
    assert (at, height) == (pytest.approx(0.5), pytest.approx(1.0))
    # Back at the bow after nine tenths of the round: there the string tears loose.
    assert bowed_string.corner(0.1, 0.9) == (pytest.approx(0.1), pytest.approx(0.36))


def test_what_the_bow_gives_while_sticking_is_more_than_it_takes_while_slipping() -> None:
    run = bowed_string.simulate(PAGE)
    works = list(zip(run.pull, run.speed, run.slips, strict=True))
    given = math.fsum(f * v for f, v, slips in works if not slips)
    taken = -math.fsum(f * v for f, v, slips in works if slips)
    assert given > taken > 0
    # A sawtooth of 2·Z·v_b/β from top to foot leaves its mean square over R in the bridge.
    saw = 2 * bowed_string.IMPEDANCE_KG_S * PAGE.speed_m_s / PAGE.place
    lost = saw**2 / 12 / (bowed_string.BRIDGE_RATIO * bowed_string.IMPEDANCE_KG_S)
    assert bowed_string_figures(PAGE).power_w == pytest.approx(lost, rel=0.03)


def test_the_friction_on_the_sticking_string_swells_by_as_much_as_schelleng_reckoned() -> None:
    run = bowed_string.simulate(PAGE)
    stuck = [f for f, slips in zip(run.pull, run.slips, strict=True) if not slips]
    arch = bowed_string.IMPEDANCE_KG_S * PAGE.speed_m_s / (2 * bowed_string.BRIDGE_RATIO * PAGE.place**2)
    assert max(stuck) - PAGE.force_n * bowed_string.friction(0.5) == pytest.approx(arch, rel=0.05)


def test_half_as_far_from_the_bridge_the_force_must_be_greater_and_better_judged() -> None:
    near = replace(PAGE, place=0.05)
    f, g = bowed_string_figures(PAGE), bowed_string_figures(near)
    assert f"{g.least_n:.2f} {g.most_n:.1f}" == "0.13 1.3"
    assert f"{g.least_n / f.least_n:.1f} {g.most_n / f.most_n:.1f}" == "4.0 2.0"
    assert f"{f.most_n / f.least_n:.0f} {g.most_n / g.least_n:.0f}" == "20 10"
    # The page's stronger, louder lens near the bridge.
    assert g.swing_m == pytest.approx(2 * f.swing_m) and g.regime == "one"
    # Where the limits would meet: at Z/(4R), a two-hundredth of the string.
    assert 1 / (4 * bowed_string.BRIDGE_RATIO) == 0.005
    # Both limits grow with the bow's speed.
    fast = replace(PAGE, speed_m_s=0.1)
    assert bowed_string.most_force_n(fast) / f.most_n == pytest.approx(2, rel=0.01)
    assert bowed_string.least_force_n(fast) / f.least_n == pytest.approx(2, rel=0.01)


def test_the_friction_is_rosins_as_measured() -> None:
    assert f"{bowed_string.friction(0.0):.2f} {bowed_string.friction(0.5):.2f}" == "1.20 0.35"
    assert pytest.approx(1.2) == bowed_string.STICK_MU


def test_the_bridges_force_is_a_sawtooth_that_falls_once_a_round() -> None:
    force = bowed_string.bridge_force_n(bowed_string.simulate(PAGE))
    assert len(force) == bowed_string.KEPT * bowed_string.STEPS
    one = force[: bowed_string.STEPS]
    falls = [a - b for a, b in itertools.pairwise(one)]
    assert sum(fall > 0.4 for fall in falls) == 1
    assert sum(fall > 0.01 for fall in falls) == 1


def test_what_the_engine_refuses() -> None:
    for speed in (0.0, 0.3, math.nan):
        with pytest.raises(ValueError, match=r"0\.02 to 0\.2 m/s"):
            bowed_string.Bowing(speed_m_s=speed)
    for place in (0.0, 0.5):
        with pytest.raises(ValueError, match=r"0\.04 to 0\.18"):
            bowed_string.Bowing(place=place)
    for force in (0.0, 11.0):
        with pytest.raises(ValueError, match=r"0\.01 to 10 N"):
            bowed_string.Bowing(force_n=force)
    run = bowed_string.simulate(PAGE)
    for step in (-1, bowed_string.KEPT * bowed_string.STEPS, 1.5, True):
        with pytest.raises(ValueError, match="kept step"):
            bowed_string.shape_m(run, step)  # type: ignore[arg-type]


def test_every_check_case_agrees() -> None:
    found = {r.key: r for r in results("bowedstring")}
    assert list(found) == ["slip_speed", "slip_share", "way", "most", "least", "lens"]
    assert all(r.deviation <= r.tolerance for r in found.values()), found
    assert [k for k, r in found.items() if r.derived] == ["lens"]
