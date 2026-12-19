"""The rope round the bollard (``capstan.py``): every figure the page's words
state, the capstan equation against a rope cut into pieces, Euler's table, the
motion that remembers where the rope went, and the refusals."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks.capstan import CASES
from staunlabor.domain.experiments import capstan as c

pytestmark = pytest.mark.unit

PAGE = c.Bollard()
THREE = c.Bollard(turns=3.0)


def _pair(name: str, **values: float) -> c.Bollard:
    static, sliding = c.PAIRS[name]
    return c.Bollard(mu_static=static, mu_kinetic=sliding, **values)


def test_the_page_starts_with_one_turn_of_climbing_rope_that_slips_under_a_boat_of_two_tonnes():
    assert (PAGE.turns, PAGE.mu_static, PAGE.mu_kinetic) == (1.0, *c.PAIRS[c.START_PAIR])
    assert (PAGE.load_n, PAGE.hand_n, PAGE.radius_m) == (20_000.0, 200.0, 0.15)
    shown = c.figures(PAGE, "rest")
    assert shown.moving == "out"
    assert round(shown.load_t, 2) == 2.04 and round(shown.hand_kg, 1) == 20.4, "2 tonnes, 20 kg"
    # One turn: 4158 N to hold, 96.2 kN to haul in.
    assert round(shown.hold_n) == 4158 and round(shown.haul_n / 1000, 1) == 96.2


def test_each_turn_multiplies_by_the_same_factor_for_each_pair():
    factors = {name: c.per_turn(mu) for name, (mu, _) in c.PAIRS.items()}
    assert {k: round(v, 2) for k, v in factors.items()} == {"euler": 8.12, "climbing": 4.81, "wire": 2.57, "hmpe": 1.87}
    three = {name: c.per_turn(mu) ** 3 for name, (mu, _) in c.PAIRS.items()}
    assert round(three["climbing"]) == 111 and round(three["euler"]) == 535
    assert round(three["wire"], 1) == 16.9 and round(three["hmpe"], 1) == 6.6
    # The page's factor after three turns is the per-turn factor cubed, over a hundred.
    assert c.figures(THREE, "rest").factor == pytest.approx(three["climbing"], rel=1e-12)
    assert c.figures(THREE, "rest").factor > 100


def test_the_pairs_are_their_sources_numbers():
    assert c.PAIRS["euler"][0] == 1 / 3 and c.PAIRS["wire"][0] == 0.15 and c.PAIRS["hmpe"][0] == 0.10
    assert c.PAIRS["climbing"] == (0.25, 0.23)
    # Kane's steel rings: 0.23 to 0.29 static, 0.22 to 0.27 sliding; 93 % on average, 90 % for wire.
    assert 0.23 <= c.PAIRS["climbing"][0] <= 0.29 and 0.22 <= c.PAIRS["climbing"][1] <= 0.27
    assert c.FIBRE_KINETIC == 0.93 and c.WIRE_KINETIC == 0.90
    assert c.PAIRS["wire"][1] == pytest.approx(0.135) and c.PAIRS["hmpe"][1] == pytest.approx(0.093)


def test_three_turns_hold_the_boat_with_180_n_and_the_hand_s_200_n_is_enough():
    shown = c.figures(THREE, "rest")
    assert shown.moving == "rest"
    assert round(shown.hold_n) == 180 and shown.hold_n < 200
    assert round(c.turns_to(20_000.0, 200.0, 0.25), 2) == 2.93, "a ratio of 100"
    assert shown.enough_turns == 3.0
    # What the post takes along the rope: the boat's pull less the hand's.
    assert shown.friction_n == pytest.approx(19_800.0)
    assert (shown.load_end_n, shown.hand_end_n) == (20_000.0, 200.0)


def test_a_running_rope_needs_262_n_to_stop_46_percent_more_or_three_and_a_quarter_turns():
    shown = c.figures(THREE, "out")
    assert shown.moving == "out", "200 N do not stop it"
    assert round(shown.catch_n) == 262
    assert round(100 * (shown.catch_n / shown.hold_n - 1)) == 46
    assert shown.enough_turns == 3.25
    assert c.motion(c.Bollard(turns=3.25), "out") == "rest"
    assert c.motion(c.Bollard(turns=3.0, hand_n=262.0), "out") == "rest"
    # Below three turns the resting rope starts to slip.
    assert c.motion(c.Bollard(turns=2.75), "rest") == "out"


def test_the_motion_remembers_and_answers_itself_again():
    bollards = [PAGE, THREE, c.Bollard(turns=3.0, hand_n=240.0), c.Bollard(turns=0.5, hand_n=25_000.0)]
    bollards += [_pair("euler", turns=0.5, load_n=1000.0, hand_n=2700.0), c.Bollard(turns=0.0, hand_n=20_000.0)]
    for b in bollards:
        for before in c.MOTIONS:
            now = c.motion(b, before)
            assert c.motion(b, now) == now, (b, before)
    hauling = _pair("euler", turns=0.5, load_n=1000.0, hand_n=2700.0)
    assert c.motion(hauling, "rest") == "rest" and c.motion(hauling, "in") == "in", "between keeping and hauling"
    assert c.motion(c.Bollard(turns=0.0, hand_n=20_000.0), "out") == "rest", "equal holds"


def test_the_tension_falls_from_the_boat_by_the_capstan_equation_until_it_is_the_hand_s():
    phi = c.angle_rad(THREE)
    assert c.tension_n(THREE, "rest", 0.0) == 20_000.0
    assert c.tension_n(THREE, "rest", phi) == 200.0
    # dT/dθ = −μ·T where friction works: a central difference on the falling part.
    for theta in (0.5, 5.0, 15.0):
        h = 1e-5
        slope = (c.tension_n(THREE, "rest", theta + h) - c.tension_n(THREE, "rest", theta - h)) / (2 * h)
        assert slope == pytest.approx(-0.25 * c.tension_n(THREE, "rest", theta), rel=1e-8)
    # The turns nearest the hand lie idle at its pull.
    assert c.tension_n(THREE, "rest", phi - 0.1) == 200.0
    # Running out, the tension rises from the hand by the sliding coefficient.
    assert c.tension_n(THREE, "out", 0.0) == pytest.approx(200.0 * math.exp(0.23 * phi))


def test_a_rope_cut_into_pieces_comes_to_the_exponential():
    share = c.figures(THREE, "rest").share
    pieces = {k: (1 - 0.25 * 6 * math.pi / k) ** k for k in (12, 100, 1000)}
    assert round(100 * pieces[12], 2) == 0.25 and round(100 * pieces[100], 2) == 0.80
    assert round(100 * pieces[1000], 3) == 0.888 and round(100 * share, 3) == 0.898
    assert abs(pieces[1000] - share) < abs(pieces[100] - share) < abs(pieces[12] - share)


def test_euler_s_table_is_the_engine_s_shares_rounded_to_six_places():
    table = {0.5: 0.350920, 1: 0.123145, 1.5: 0.043214, 2: 0.015165, 2.5: 0.005322, 3: 0.001867}
    table |= {3.5: 0.000655, 4: 0.000230, 4.5: 0.000081, 5: 0.000028, 5.5: 0.000010, 6: 0.000003}
    for turns, printed in table.items():
        assert round(c.figures(_pair("euler", turns=turns), "rest").share, 6) == printed, turns
    half = _pair("euler", turns=0.5, load_n=1000.0)
    assert round(c.hold_n(half) / 1000, 5) == 0.35092 and round(c.haul_n(half) / 1000, 5) == 2.84965
    # 1000 livres held by a twelfth of a livre at four and a half turns, a hundredth at five and a half.
    assert round(1000 * c.figures(_pair("euler", turns=4.5), "rest").share, 3) == 0.081
    assert round(1000 * c.figures(_pair("euler", turns=5.5), "rest").share, 2) == 0.01


def test_the_post_s_radius_changes_the_press_not_the_hold():
    thick = c.Bollard(turns=3.0, radius_m=0.30)
    assert c.figures(thick, "rest").hold_n == c.figures(THREE, "rest").hold_n
    assert round(c.figures(THREE, "rest").press_n_cm) == 1333 and round(c.figures(thick, "rest").press_n_cm) == 667


def test_just_enough_turns_are_quarter_turns_and_none_where_no_turn_is_needed_or_too_many():
    assert c.enough_turns(c.Bollard(turns=0.1, load_n=1000.0, hand_n=999.0), "rest") == 0.25
    assert c.enough_turns(c.Bollard(hand_n=20_000.0), "rest") is None
    assert c.enough_turns(c.Bollard(mu_static=0.01, mu_kinetic=0.01, load_n=1e10, hand_n=1e-3), "rest") is None
    assert c.turns_to(10.0, 20.0, 0.3) == 0.0


def test_the_six_checks_and_their_words_figures():
    found = {r.key: r for r in checks.results("capstan")}
    assert set(found) == {"euler_table", "euler_half", "bollard", "samson", "nimitz", "catch"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert round(found["euler_table"].measured, 1) == 80.7 and round(1e6 / 12, 1) == 83333.3
    assert round(found["euler_half"].measured, 2) == 2849.65
    assert round(found["bollard"].measured, 4) == 0.0592
    assert round(found["samson"].measured) == 6435 and round(found["samson"].measured / c.G0 / 1000, 3) == 0.656
    assert round(found["nimitz"].measured) == 153_552_935
    assert round(2 * 97e6 / found["nimitz"].measured, 2) == 1.26
    assert round(found["catch"].measured, 3) == 1.458
    # Each case's "Set it up" holds as its words say: just held, or just hauled in.
    keys = ("turns", "mu_static", "mu_kinetic", "load_n", "hand_n", "radius_m")
    moving = {k.key: c.motion(c.Bollard(**{n: float(k.setting[n]) for n in keys}), "rest") for k in CASES}
    assert moving == dict.fromkeys(found, "rest") | {"euler_half": "in"}


def test_the_engine_refuses_what_it_cannot_answer():
    with pytest.raises(ValueError, match="naught to 10 turns"):
        c.Bollard(turns=10.5)
    with pytest.raises(ValueError, match=r"0\.01 to 1"):
        c.Bollard(mu_static=0.0)
    with pytest.raises(ValueError, match="at most the static"):
        c.Bollard(mu_kinetic=0.3)
    with pytest.raises(ValueError, match="1 mN to 10 GN"):
        c.Bollard(load_n=math.inf)
    with pytest.raises(ValueError, match="5 mm to 1 m"):
        c.Bollard(radius_m=2.0)
    with pytest.raises(ValueError, match="rests, runs out or is hauled in"):
        c.motion(PAGE, "up")
    with pytest.raises(ValueError, match="between its two ends"):
        c.tension_n(PAGE, "rest", 7.0)
    with pytest.raises(ValueError, match="both pulls"):
        c.turns_to(0.0, 1.0, 0.2)
    with pytest.raises(ValueError, match="coefficient is above naught"):
        c.turns_to(1.0, 1.0, 0.0)
