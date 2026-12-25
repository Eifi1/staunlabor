"""Not how far, but how much rope (``climbing_fall.py``): the greatest pull against the energy and against the motion
stepped through, one pull for one fall factor, the static rope, the standard's drop, and every figure the page's texts
state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.climbingrope import CASES
from staunlabor.domain.experiments.climbing_fall import (
    STATIC_KN,
    TEST_FALL_M,
    TEST_KG,
    TEST_ROPE_M,
    Setup,
    figures,
    moment,
    peak_kn,
    pull_kn,
)
from staunlabor.domain.experiments.constants import G
from tests.unit.written_files import words_of

PAGE = Setup()
STATIC = replace(PAGE, stiffness_kn=STATIC_KN)
#: What a climbing rope may do in the standard's first drop (Petzl, BMC), and how far one may stretch when the load rises
#: from 5 to 80 kg (Edelrid's summary of EN 892).
LIMIT_KN, LIMIT_STRETCH, SLOW_STRETCH = 12, 0.40, 0.10
SETUPS = [PAGE, STATIC, Setup(1.0, 0.0, 40.0, 80.0, 120.0, 20.0), Setup(2.6, 4.6, 40.0, 2.0, 40.0, 80.0)]


def falls(setup: Setup):
    shown = figures(setup)
    return ((setup.left_rope_m, setup.left_fall_m, shown.left), (setup.right_rope_m, setup.right_fall_m, shown.right))


@pytest.mark.parametrize("setup", SETUPS)
def test_the_weight_has_lost_what_the_rope_holds_at_the_lowest_point(setup):
    for rope, fall, shown in falls(setup):
        lost = setup.mass_kg * G * (fall + shown.stretch_m)
        assert lost == pytest.approx(1000 * setup.stiffness_kn / rope * shown.stretch_m**2 / 2)


@pytest.mark.parametrize("setup", SETUPS)
def test_the_film_ends_where_the_pull_is_greatest(setup):
    for rope, fall, shown in falls(setup):
        args = (setup.mass_kg, setup.stiffness_kn, rope, fall)
        depth, pull = moment(*args, shown.fall_s + shown.brake_s)
        assert pull == pytest.approx(shown.peak_kn)
        assert depth == pytest.approx(rope + shown.stretch_m)
        assert moment(*args, math.inf) == pytest.approx((depth, pull))
        for near in (0.99, 1.01):
            assert pull_kn(*args, near * shown.brake_s) < pull
        assert moment(*args, 0.0)[0] == pytest.approx(rope - fall)


@pytest.mark.parametrize("setup", SETUPS)
def test_the_rope_takes_the_momentum_away(setup):
    for rope, fall, shown in falls(setup):
        steps = 20_000
        dt = shown.brake_s / steps
        pulls = (pull_kn(setup.mass_kg, setup.stiffness_kn, rope, fall, (k + 0.5) * dt) for k in range(steps))
        taken = sum((1000 * pull - setup.mass_kg * G) * dt for pull in pulls)
        assert taken == pytest.approx(setup.mass_kg * shown.speed_m_s, rel=1e-6, abs=1e-3)


def test_one_fall_factor_is_one_pull_whatever_the_depth():
    for factor in (0.0, 0.3, 1.0, 2.0):
        pulls = [figures(Setup(rope, factor * rope, 40.0, factor * 40.0)) for rope in (1.0, 7.0, 40.0)]
        assert [f.left.peak_kn for f in pulls] == pytest.approx([f.right.peak_kn for f in pulls])


def test_the_page_starts_with_the_same_pull_on_both_sides():
    left, right = figures(PAGE).left, figures(PAGE).right
    assert (PAGE.right_fall_m / PAGE.left_fall_m, PAGE.right_rope_m / PAGE.left_rope_m) == (4, 4)
    assert left.factor == right.factor == pytest.approx(0.8)
    assert left.peak_kn == right.peak_kn == pytest.approx(6.33, abs=0.005)
    assert left.peak_kn * 1000 / (80 * G) == pytest.approx(8, abs=0.1), "about eight times the weight"
    assert right.stretch_m == pytest.approx(5.3, abs=0.05)
    assert (round(left.brake_s, 2), round(right.brake_s, 2)) == (0.22, 0.44)
    assert right.brake_s == pytest.approx(2 * left.brake_s)
    assert (round(3.6 * left.speed_m_s), round(3.6 * right.speed_m_s)) == (32, 64)
    assert (round(80 * left.speed_m_s), round(80 * right.speed_m_s)) == (709, 1417)


def test_more_rope_for_the_same_fall_pulls_less():
    more = figures(replace(PAGE, right_fall_m=4.0)).right
    assert (more.factor, round(more.peak_kn, 2)) == (0.2, 3.64)


def test_a_static_rope_pulls_a_quarter_harder():
    still, stretchy = figures(STATIC).right, figures(PAGE).right
    assert pytest.approx(39.2, abs=0.05) == STATIC_KN
    assert (round(still.peak_kn, 2), round(still.stretch_m, 1)) == (7.85, 4.0)
    assert still.peak_kn / stretchy.peak_kn == pytest.approx(1.25, abs=0.02)


def test_the_pull_grows_more_slowly_than_the_factor():
    assert (round(peak_kn(80, 24, 2), 2), round(peak_kn(80, 24, 0.5), 2)) == (9.50, 5.19)
    assert peak_kn(80, 24, 0) == pytest.approx(2 * 80 * G / 1000)


def test_the_standards_drop():
    assert (TEST_KG, round(TEST_FALL_M / TEST_ROPE_M, 2)) == (80, 1.77)
    page, static = figures(PAGE), figures(STATIC)
    assert (round(page.test_kn, 1), round(100 * page.test_stretch)) == (9.0, 37)
    assert page.test_kn < LIMIT_KN and page.test_kn < static.test_kn
    assert page.test_stretch < LIMIT_STRETCH
    assert static.test_kn == pytest.approx(11.2, abs=0.05)


def test_a_rope_is_stiffer_in_a_fall_than_when_pulled_slowly():
    slowly = (80 - 5) * G / SLOW_STRETCH / 1000
    assert slowly == pytest.approx(7.4, abs=0.05)
    assert slowly < PAGE.stiffness_kn
    assert pytest.approx(102, abs=0.1) == 1000 / G, "a kilonewton is what a good 100 kg weigh"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"left_rope_m": 0.5}, "1 to 40 m long"),
        ({"right_rope_m": math.nan}, "1 to 40 m long"),
        ({"left_fall_m": 10.1}, "at most twice as deep"),
        ({"right_fall_m": -1.0}, "at most twice as deep"),
        ({"mass_kg": 130.0}, "40 to 120 kg"),
        ({"stiffness_kn": 10.0}, "20 to 80 kN"),
    ],
)
def test_a_fall_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert values["generic"][1] == pytest.approx(3.19, abs=0.005)
    assert values["quarter"][1] == pytest.approx(0.55, abs=0.005)
    assert values["static"][0] == pytest.approx(11.2, abs=0.05)
    assert values["braking"][0] == pytest.approx(0.442, abs=0.0005)
    feet = {case.key: case.setting for case in CASES}["same"]
    assert [round(feet[k], 2) for k in ("left_fall_m", "left_rope_m")] == [0.61, 1.22]
    assert [round(feet[k], 1) for k in ("right_fall_m", "right_rope_m")] == [6.1, 12.2]


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    words = words_of(language)["experiments"]["climbingrope"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["trick"], "0.8", "6.33")
    stated(words["sweet"]["stretch"], "5.3", "4.0", "7.85")
    stated(words["sweet"]["deep"], "64", "32")
    stated(words["model"]["numbers"], "0.8", "6.33", "0.2", "3.64")
    stated(words["model"]["root"], "9.50", "5.19", "0.5")
    stated(words["model"]["momentum_numbers"], "1417", "709", "0.44", "0.22")
    stated(words["model"]["test"], "4.6", "2.6", "1.77", "12", "40", "9.0", "37")
    stated(words["model"]["static"], "2.5", "50", "150", "39.2", "11.2", "9.0")
    stated(words["model"]["slow"], "10", "80", "7.4", "24")
    stated(words["play"]["stiffness_hint"], "24", "39.2")
