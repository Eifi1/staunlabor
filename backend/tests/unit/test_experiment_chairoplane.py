"""The swing ride (the page ``chairoplane``): the figures its texts state, the forces on both riders added up, the meeting point of the
chains, the plain conical pendulum, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import swing_ride as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/chairoplane"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def lean(**change: float) -> str:
    return f"{e.figures(replace(PAGE, **change)).angle_deg:.1f}"


def test_the_page_s_ride_leans_51_5_degrees_with_the_forces_its_text_states():
    f = e.figures(PAGE)
    assert (PAGE.turns_min, PAGE.arm_m, PAGE.chain_m, PAGE.child_kg, PAGE.adult_kg) == (11, 5, 5.5, 30, 90)
    assert f"{f.angle_deg:.1f}" == "51.5" and f"{f.turn_s:.1f}" == "5.5"
    assert (f"{f.child_weight_n:.0f}", f"{f.child_inward_n:.0f}") == ("294", "370")
    assert (f"{f.adult_weight_n:.0f}", f"{f.adult_inward_n:.0f}") == ("883", "1111")
    assert f"{f.child_inward_n / f.child_weight_n:.2f}" == f"{f.adult_inward_n / f.adult_weight_n:.2f}" == "1.26"


def test_a_metre_nearer_to_the_axis_it_is_47_5_degrees():
    assert lean(arm_m=4.0) == "47.5"


def test_the_leans_and_the_turns_that_go_together():
    pairs = {rate: e.figures(replace(PAGE, turns_min=rate)) for rate in (8.0, 11.0, 14.0)}
    assert [f"{f.angle_deg:.1f}" for f in pairs.values()] == ["28.7", "51.5", "65.5"]
    assert [f"{f.turn_s:.1f}" for f in pairs.values()] == ["7.5", "5.5", "4.3"]


def test_the_lean_is_the_same_for_every_mass():
    for child, adult in ((10.0, 120.0), (60.0, 40.0), (1.0, 500.0)):
        f = e.figures(replace(PAGE, child_kg=child, adult_kg=adult))
        assert f.angle_deg == e.figures(PAGE).angle_deg
        assert f.child_inward_n / f.child_weight_n == pytest.approx(f.adult_inward_n / f.adult_weight_n, rel=1e-12)


@pytest.mark.parametrize("rate", [0.5, 5.0, 11.0, 14.0, 30.0])
@pytest.mark.parametrize(("arm", "chain"), [(0.5, 2.0), (5.0, 5.5), (8.0, 8.0), (20.0, 0.5)])
def test_the_chain_carries_the_weight_and_keeps_both_on_their_circle(rate: float, arm: float, chain: float):
    s = e.Setup(rate, arm, chain)
    f = e.figures(s)
    speed, angle = f.speed_kmh / 3.6, math.radians(f.angle_deg)
    assert f.circle_m == pytest.approx(arm + chain * math.sin(angle), rel=1e-12)
    assert speed == pytest.approx(math.tau * f.circle_m / f.turn_s, rel=1e-12)
    for kg, weight, inward, pull in (
        (s.child_kg, f.child_weight_n, f.child_inward_n, f.child_pull_n),
        (s.adult_kg, f.adult_weight_n, f.adult_inward_n, f.adult_pull_n),
    ):
        assert weight == pytest.approx(kg * 9.80665, rel=1e-12)
        assert inward == pytest.approx(kg * speed**2 / f.circle_m, rel=1e-9)
        assert pull == pytest.approx(math.hypot(weight, inward), rel=1e-12)
        assert pull == pytest.approx(f.felt_g * weight, rel=1e-12)
    # Pendrill's equation 2, the time of a turn at this lean.
    assert f.turn_s == pytest.approx(math.tau * math.sqrt(f.circle_m / (9.80665 * math.tan(angle))), rel=1e-9)


def test_the_chains_meet_7_4_m_above_the_seats_and_only_the_rate_counts():
    assert f"{e.figures(PAGE).meet_m:.1f}" == "7.4"
    assert f"{e.figures(replace(PAGE, turns_min=8.0)).meet_m:.1f}" == "14.0"
    assert e.figures(replace(PAGE, turns_min=5.5)).meet_m == pytest.approx(4 * e.figures(PAGE).meet_m, rel=1e-12)
    for arm, chain in ((5.0, 5.5), (2.0, 5.5), (5.0, 3.0), (0.0, 8.0)):
        f = e.figures(e.Setup(14.0, arm, chain))
        assert f.angle_deg > 0
        assert f.meet_m == e.figures(replace(PAGE, turns_min=14.0)).meet_m
        assert f.meet_m == pytest.approx(f.circle_m / math.tan(math.radians(f.angle_deg)), rel=1e-9)


def test_hung_at_the_axis_itself_it_leaves_the_upright_only_past_the_root_of_g_over_l():
    edge = 60 / math.tau * math.sqrt(9.80665 / 5.5)
    below, above = (e.figures(e.Setup(edge * share, 0.0, 5.5)) for share in (0.99, 1.01))
    assert (below.angle_deg, below.circle_m, below.meet_m, below.felt_g) == (0, 0, 0, 1)
    assert above.angle_deg > 5


def test_a_ride_that_stands_hangs_straight_down():
    f = e.figures(replace(PAGE, turns_min=0.0))
    assert (f.angle_deg, f.speed_kmh, f.turn_s, f.meet_m, f.felt_g, f.child_inward_n) == (0, 0, 0, 0, 1, 0)
    assert f.child_pull_n == f.child_weight_n and f.circle_m == 5
    # The slowest the slider has already moves it, but by less than a tenth of a degree: "practically straight down".
    assert lean(turns_min=0.5, arm_m=2.0) == "0.0"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"turns_min": 31}, "turns_min must be 0 to 30"),
        ({"arm_m": -1}, "arm_m must be 0 to 20"),
        ({"chain_m": 0.4}, r"chain_m must be 0\.5 to 20"),
        ({"child_kg": 0}, "child_kg must be 1 to 500"),
        ({"adult_kg": math.nan}, "adult_kg must be 1 to 500"),
    ],
)
def test_the_engine_refuses_what_no_ride_can_be(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("chairoplane")}
    assert list(found) == ["pendulum", "copenhagen", "gothenburg", "timed", "turn", "riders"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    cone = math.tau * math.sqrt(8 * math.cos(math.pi / 4) / 9.80665)
    assert f"{cone:.2f}" == "4.77" and f"{60 / cone:.2f}" == "12.57"
    assert f"{found['timed'].measured:.2f}" == "1.59" and f"{100 * found['timed'].deviation:.0f}" == "3"
    assert f"{math.tau * math.sqrt(5.5 * math.sqrt(3) / 9.80665):.2f}" == "6.19"
    assert 5 * math.sin(math.radians(30)) == pytest.approx(2.5)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["chairoplane"]
    figures = {
        ("sweet", "numbers"): ("11", "51.5", "294", "370", "883", "1111", "1.26", "47.5"),
        ("model", "turn_numbers"): ("28.7", "7.5", "51.5", "5.5", "65.5", "4.3"),
        ("model", "meet_numbers"): ("11", "7.4", "14.0"),
        ("computed", "solved"): (str(e.HALVINGS),),
    }
    for (part, key), numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in page[part][key], (part, key, number)
