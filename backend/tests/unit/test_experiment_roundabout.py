"""Jumping onto a roundabout (the page ``roundabout``): the figures its texts state, the jump's law against the sum of the angular
momenta, the energy against the difference of before and after, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import jump_on_roundabout as e

pytestmark = pytest.mark.unit

PAGE = e.Ride()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/roundabout"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["roundabout"]


def test_the_page_s_roundabout_turns_0_30_times_a_second_its_rim_at_3_4_m_s():
    f = e.figures(PAGE)
    assert (PAGE.disc_kg, PAGE.radius_m, PAGE.turns_s, PAGE.child_kg, PAGE.run_m_s) == (120, 1.8, 0.3, 22, 2)
    assert f"{f.rim_m_s:.2f}" == "3.39" and f"{f.rim_m_s:.1f}" == "3.4"
    assert f"{f.disc_kg_m2:.1f}" == "194.4" and f"{f.rim_kg_m2:.1f}" == "71.3"
    assert f"{f.disc_kg_m2_s:.0f}" == "366" and f"{f.child_kg_m2_s:.0f}" == "79" and f"{f.total_kg_m2_s:.0f}" == "446"


def test_with_the_turn_straight_in_and_against_it_at_2_m_s_give_0_27_0_22_and_0_17():
    after = {way: e.figures(replace(PAGE, way=way)) for way in e.WAYS}
    assert {way: f"{f.landed_turns_s:.2f}" for way, f in after.items()} == {
        "with": "0.27",
        "in": "0.22",
        "against": "0.17",
    }
    assert {way: f"{f.lost_j:.0f}" for way, f in after.items()} == {"with": "16", "in": "137", "against": "234"}
    # Straight in is as if the child had stood at the rim and taken hold.
    stood = e.figures(replace(PAGE, run_m_s=0.0))
    assert stood.landed_turns_s == after["in"].landed_turns_s
    assert after["in"].axle_n_s > stood.axle_n_s


def test_faster_than_the_rim_speeds_it_up_as_fast_leaves_it_and_costs_nothing():
    rim = e.figures(PAGE).rim_m_s
    fast = e.figures(replace(PAGE, run_m_s=5.0))
    assert f"{fast.landed_turns_s:.2f}" == "0.34"
    same = e.figures(replace(PAGE, run_m_s=rim))
    assert same.landed_turns_s == pytest.approx(0.3, rel=1e-12)
    assert same.lost_j == pytest.approx(0, abs=1e-12) and same.axle_n_s == pytest.approx(0, abs=1e-12)
    for run in (0.0, 1.0, 3.3, 3.5, 6.0):
        after = e.figures(replace(PAGE, run_m_s=run)).landed_turns_s
        assert (after > 0.3) == (run > rim)
        # Between the rate before and the child's own, u/R.
        own = run / PAGE.radius_m / math.tau
        assert min(own, 0.3) <= after <= max(own, 0.3)


def test_in_the_middle_after_a_straight_jump_the_old_rate_is_back():
    straight = replace(PAGE, way="in")
    middle = e.figures(straight, 0.0)
    assert middle.now_turns_s == pytest.approx(0.3, rel=1e-12)
    assert f"{e.figures(straight, 0.5).now_turns_s:.2f}" == "0.27"
    # With the turn the child brought some of its own, which stays.
    assert f"{e.figures(PAGE, 0.0).now_turns_s:.2f}" == "0.36"
    # The walk's work is what both together win, 93 J; the roundabout alone wins 160 J, 68 J of them the riding child's.
    disc, child = 120 * 1.8**2 / 2, 22 * 1.8**2
    rim = (math.tau * middle.landed_turns_s) ** 2 / 2
    centre = (math.tau * middle.now_turns_s) ** 2 / 2
    assert disc * centre - (disc + child) * rim == pytest.approx(middle.walked_j, rel=1e-9)
    assert f"{middle.walked_j:.0f}" == "93"
    assert f"{disc * (centre - rim):.0f} {child * rim:.0f}" == "160 68"
    assert middle.carried_kg_m2_s == 0
    assert e.figures(straight, 1.0).walked_j == 0


def test_against_a_slow_turn_the_jump_turns_it_round():
    slow = replace(PAGE, turns_s=0.1, way="against")
    assert e.figures(replace(slow, run_m_s=3.0)).landed_turns_s > 0
    assert f"{e.figures(replace(slow, run_m_s=5.0)).landed_turns_s:.2f}" == "-0.05"


@pytest.mark.parametrize("way", e.WAYS)
@pytest.mark.parametrize("place", [0.0, 0.4, 1.0])
def test_the_angular_momentum_stays_and_the_energy_is_the_difference(way: str, place: float):
    for ride in (PAGE, e.Ride(50, 1.0, 0.6, 80, 6.0), e.Ride(300, 2.5, 0.0, 10, 0.1), e.Ride(77, 1.3, 0.45, 41, 3.7)):
        ride = replace(ride, way=way)
        f = e.figures(ride, place)
        disc, r, m = ride.disc_kg * ride.radius_m**2 / 2, ride.radius_m, ride.child_kg
        now, landed = math.tau * f.now_turns_s, math.tau * f.landed_turns_s
        assert (disc + m * (place * r) ** 2) * now == pytest.approx(f.total_kg_m2_s, abs=1e-9)
        assert (disc + m * r**2) * landed == pytest.approx(f.total_kg_m2_s, abs=1e-9)
        assert f.disc_kg_m2_s + f.child_kg_m2_s == pytest.approx(f.total_kg_m2_s, abs=1e-9)
        assert disc * now + f.carried_kg_m2_s == pytest.approx(f.total_kg_m2_s, abs=1e-9)
        before = disc * (math.tau * ride.turns_s) ** 2 / 2 + m * ride.run_m_s**2 / 2
        after = (disc + m * r**2) * landed**2 / 2
        assert f.lost_j == pytest.approx(before - after, abs=1e-9) and f.lost_j >= 0
        assert f.walked_j >= 0


def test_the_angular_momentum_does_not_ask_where_the_axle_pushes_the_linear_one_does():
    """The axle's push as a vector, from the child's momentum before and after: along the rim and towards the axle."""
    f = e.figures(replace(PAGE, way="in"))
    along = 22 * math.tau * f.landed_turns_s * 1.8
    assert f.axle_n_s == pytest.approx(math.hypot(along, 22 * 2.0), rel=1e-12)
    assert f"{f.axle_n_s:.0f}" == "70"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"disc_kg": 10}, "disc_kg must be 20 to 1000"),
        ({"radius_m": 6}, r"radius_m must be 0\.5 to 5"),
        ({"turns_s": -0.1}, "turns_s must be 0 to 2"),
        ({"child_kg": math.nan}, "child_kg must be 1 to 200"),
        ({"run_m_s": 13}, "run_m_s must be 0 to 12"),
        ({"way": "over"}, "one of these ways: with, in, against"),
    ],
)
def test_the_engine_refuses_what_no_roundabout_can_be(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("place", [-0.1, 1.1, math.nan])
def test_the_child_stands_on_the_disc(place: float):
    with pytest.raises(ValueError, match="from 0, the middle, to 1, the rim"):
        e.figures(PAGE, place)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("roundabout")}
    assert list(found) == ["runner", "middle", "grab", "straight", "lost", "axle"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    assert f"{found['grab'].expected:.3f}" == f"{found['straight'].expected:.3f}" == "0.366"
    assert f"{found['lost'].expected:.0f}" == "356" and f"{found['axle'].expected:.0f}" == "120"
    # The steps' own figures: the energies of problem 62's roundabout with a run of 3 m/s, before and after.
    spin = 194.4 * math.pi**2 / 2
    assert f"{spin:.0f}" == "959" and 22 * 3**2 / 2 == 99
    assert f"{265.68 * (math.tau * 0.5 * 60 / 82) ** 2 / 2:.0f}" == "702"
    # Problem 61's 300 kg·m² are a disc of 150 kg; problem 63's two who stay count as one of 210 kg.
    assert 150 * 2.0**2 / 2 == 300
    assert 210 * 1.6**2 / 2 == pytest.approx(268.8) == pytest.approx(100 * 1.6**2 / 2 + (22 + 33) * 1.6**2)
    assert pytest.approx(340.48) == 268.8 + 28 * 1.6**2
    assert f"{math.tau * 1.6 * 20 / 60:.2f}" == "3.35"
    assert f"{e.figures(e.Ride(150, 2.0, 0.0, 50, 4.0)).landed_turns_s:.3f}" == "0.127"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    page = words(code)
    figures = {
        ("sweet", "numbers"): ("3.4", "0.27", "0.22", "0.17", "0.34"),
        ("model", "numbers"): ("194.4", "71.3", "366", "79", "446", "0.27"),
        ("model", "walk_numbers"): ("0.22", "0.30", "93"),
        ("model", "energy_numbers"): ("16", "137", "234", "70"),
    }
    for (part, key), numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in page[part][key], (part, key, number)
