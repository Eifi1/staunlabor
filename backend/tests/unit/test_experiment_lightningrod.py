"""What a lightning rod protects: the engine against the figures its page states.

Asserted here: a ball rolled place by place over a thousand houses finds the same catch, share and open roof as the
closed forms; two rods of 3 m at the edges, 2.6 m of sag for 45 m, 6.8 m and 13 % for 20 m, 1.5 m with a third; the
quarter of the depth at half the distance; 2.9 kA and 91 m; the strip from 87 to 93 m; the levels as the standard has
them; that a stronger flash never finds a roof a weaker one misses; the refusals; the checks.
"""

from __future__ import annotations

import random

import pytest

from staunlabor.domain.checks import lightningrod, results
from staunlabor.domain.experiments import lightning_figures as figures
from staunlabor.domain.experiments import lightning_protection as e

pytestmark = pytest.mark.unit

#: What the page quotes. The mean negative flash, kA (Wikipedia, "Lightning": "an average bolt of negative lightning
#: creates an electric current of 30,000 amperes"). A leader's step, m (US National Weather Service, "Understanding
#: Lightning: Negative Flash": "Each step is typically about 50 meters"). Adekitan 2022 (Scientific Reports 12, 5742):
#: a cuboid 40 m by 40 m and 10 m high, per cent caught by one rod in the middle and by wires along the edges.
MEAN_KA, STEP_M = 30.0, 50.0
CUBOID_M, CUBOID_HIGH_M, ONE_ROD, WIRES = (40.0, 40.0), 10.0, 61.0, 99.1


def _houses(count: int) -> list[e.Setup]:
    rng = random.Random(62305)
    return [
        e.Setup(rng.uniform(*e.RADIUS_M), rng.randint(*e.RODS), rng.uniform(*e.ROD_M), rng.uniform(*e.HOUSE_M), 0.0)
        for _ in range(count)
    ]


def test_the_ball_rolled_place_by_place_finds_what_the_closed_forms_say():
    side, places = 90.0, 1800
    step = 2 * side / places
    for s in _houses(250):
        shown = figures(s)
        struck = [e.rest(s, -side + (k + 0.5) * step).struck for k in range(places)]
        caught = sum(what != "ground" for what in struck)
        roof = sum(what in ("roof", "edge") for what in struck)
        on_top = sum(what == "roof" for what in struck)
        assert caught * step == pytest.approx(shown.catch_m, abs=2.1 * step)
        assert roof / caught == pytest.approx(shown.roof_share, abs=0.01)
        assert on_top * step == pytest.approx(sum(b - a for a, b in shown.open_roof), abs=6.1 * step)
        if shown.safe:
            assert roof == 0


def test_the_ball_touches_what_it_rests_on_and_nothing_lies_inside_it():
    for s in _houses(200):
        for x in (-50.0, -22.0, -7.5, 0.0, 3.0, 15.0, 31.0, 50.0):
            at = e.rest(s, x)
            assert (at.x_m - x) ** 2 + (at.y_m - at.head_m) ** 2 == pytest.approx(s.radius_m**2)
            points = [(p, s.house_m + s.rod_m) for p in e.rod_places(s.rods)]
            points += [(-15.0 + k, s.house_m) for k in range(31)] + [(x, 0.0)]
            for px, py in points:
                assert (px - x) ** 2 + (py - at.head_m) ** 2 >= s.radius_m**2 * (1 - 1e-12)


def test_a_stronger_flash_never_finds_a_roof_a_weaker_one_misses():
    for s in _houses(400):
        if figures(s).safe:
            for radius in (s.radius_m + 0.5, (s.radius_m + 60) / 2, 60.0):
                assert figures(e.Setup(min(60.0, radius), s.rods, s.rod_m, s.house_m, 0.0)).safe


def test_the_page_opens_on_a_flash_that_passes_the_middle_rod_and_strikes_the_edge():
    shown = figures(e.Setup())
    assert (shown.rest.struck, shown.rest.x_m, shown.rest.y_m) == ("edge", 15.0, 10.0)
    assert not shown.safe
    assert round(100 * shown.roof_share) == 63
    assert shown.open_roof == [[-15.0, -15.0], [15.0, 15.0]]


def test_two_rods_at_the_edges_keep_the_strong_flash_off_and_let_the_weak_one_in():
    strong, weak = figures(e.Setup(45.0, 2)), figures(e.Setup(20.0, 2))
    assert strong.safe and not weak.safe
    assert (round(strong.sag_m, 1), round(weak.sag_m, 1)) == (2.6, 6.8)
    assert round(100 * weak.roof_share) == 13
    assert figures(e.Setup(20.0, 2, leader_m=0.0)).rest.struck == "roof"


def test_a_third_rod_in_the_middle_clears_the_roof_even_for_level_one():
    three = figures(e.Setup(20.0, 3))
    assert round(three.sag_m, 1) == 1.5
    assert three.safe


def test_half_the_distance_is_about_a_quarter_of_the_depth():
    for _, radius, _, _ in e.CLASSES:
        ratio = figures(e.Setup(radius, 3)).sag_m / figures(e.Setup(radius, 2)).sag_m
        assert 0.21 < ratio < 0.25


def test_the_current_goes_with_the_striking_distance():
    assert round(figures(e.Setup(20.0)).current_ka, 1) == 2.9
    assert round(e.FACTOR * MEAN_KA**e.POWER) == 91
    assert figures(e.Setup(60.0)).current_ka < MEAN_KA
    for _, radius, least, _ in e.CLASSES:
        assert e.current_ka(radius) == pytest.approx(least, rel=0.09)


def test_the_levels_are_the_standards():
    assert e.CLASSES == (("I", 20, 3, 99), ("II", 30, 5, 97), ("III", 45, 10, 91), ("IV", 60, 16, 84))


def test_two_rods_draw_from_a_strip_eight_per_cent_wider():
    bare, rods = figures(e.Setup(45.0, 0)).catch_m, figures(e.Setup(45.0, 2)).catch_m
    assert (round(bare), round(rods)) == (87, 93)
    assert round(100 * (rods / bare - 1)) == 8


def test_no_height_of_a_middle_rod_is_enough_for_the_small_ball():
    assert figures(e.Setup(20.0, 1, 15.0)).needed_m is None
    assert figures(e.Setup(60.0, 1, 14.3)).safe
    assert not figures(e.Setup(60.0, 1, 14.2)).safe


def test_without_a_rod_every_flash_to_the_house_strikes_the_roof():
    shown = figures(e.Setup(rods=0))
    assert shown.roof_share == 1.0
    assert (shown.needed_m, shown.sag_m) == (None, None)


def test_the_study_the_page_quotes_has_the_houses_height_and_favours_the_edge():
    assert CUBOID_M == (40.0, 40.0) and e.Setup().house_m == CUBOID_HIGH_M
    assert ONE_ROD < 99 < WIRES
    assert STEP_M == 50


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"radius_m": 19.9}, "20 to 60 m"),
        ({"radius_m": float("nan")}, "20 to 60 m"),
        ({"rods": 5}, "0 to 4 rods"),
        ({"rods": -1}, "0 to 4 rods"),
        ({"rod_m": 0.4}, r"0\.5 to 15 m"),
        ({"house_m": 21.0}, "4 to 20 m"),
        ({"leader_m": 51.0}, "-50 to 50 m"),
    ],
)
def test_a_setting_beyond_the_sliders_is_refused(wrong: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**wrong)


def test_the_checks_hold():
    found = {r.key: r for r in results("lightningrod")}
    assert list(found) == [c.key for c in lightningrod.CASES] == ["sag", "dense", "single", "current", "catch", "slip"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert round(found["sag"].measured, 2) == 2.57 and round(found["dense"].measured, 2) == 1.46
    assert round(found["single"].measured, 1) == 16.3 and round(found["current"].measured, 1) == 15.7
    assert round(found["catch"].measured, 1) == 86.6 and round(found["slip"].measured, 1) == 4.8
    # The steps the page spells out: 28.3 m beside the house, 13.08 m of roof a rod, 3.85 m open, 24.72 m of ground.
    assert round(e.reach_m(45.0, 10.0), 1) == 28.3
    assert round(e.reach_m(30.0, 3.0), 2) == 13.08 and round(e.reach_m(30.0, 13.0), 2) == 24.72
    slip = figures(e.Setup(30.0, 2))
    assert round(slip.open_roof[0][1] - slip.open_roof[0][0], 2) == 3.85 and round(slip.catch_m, 2) == 79.44
