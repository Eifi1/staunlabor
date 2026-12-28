"""The arm that holds the cathedral (the page ``buttress``): the figures its texts state, the straight crack against the stress law
stepped down the stone, the limits against the balance of moments and of friction, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flying_buttress as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/buttress"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def at(**change: float | str) -> e.ButtressFigures:
    return e.figures(replace(PAGE, **change))


def words(code: str) -> dict:
    """The page's own words, their hard spaces as plain ones."""
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def test_the_page_starts_with_mallorcas_loads_on_a_pier_that_cracks_and_stands():
    assert (PAGE.thrust_kn, PAGE.foot_m, PAGE.depth_m, PAGE.pinnacle_kn, PAGE.wall_m) == (340, 15, 5, 100, 1)
    assert (e.STONE_KN_M3, e.ARM_KN, e.ARM_SPAN_M, e.FRICTION) == (18, 408, 9, 0.75)
    assert (e.ARM_FALL_M, e.TOP_M, e.PIER_WIDE_M, e.BAY_M) == (5, 2, 1.5, 8) and e.VAULT_RATIO == 64 / 39
    f = at()
    assert f.outcome == "cracked" and f.leaves_m is None
    assert f"{f.crack_m:.2f}" == "7.89" and f"{f.bearing_m:.2f}" == "1.88" and f"{f.line[-1][1]:.2f}" == "0.63"
    assert f"{f.bears_kn:.0f}" == "406" and f"{f.solid_kn:.0f}" == "573" and f"{f.slide_kn:.0f}" == "738"
    assert f"{100 * (1 - f.bears_kn / f.solid_kn):.0f}" == "29"
    # The arm brings 393 kN, 763 rest under its foot, 2788 on the ground.
    arm = 408 / 2 + 340 * 5 / 9
    assert f"{arm:.0f}" == "393" and 18 * 1.5 * 5 * 2 == 270 and f"{arm + 100 + 270:.0f}" == "763"
    assert f"{f.ground_kn:.0f}" == "2788"
    assert f"{f.top_deg:.1f}" == "24.0" and f"{f.ground_deg:.1f}" == "7.0"


def test_the_same_stone_stood_across_bears_six_times_as_much():
    f = at()
    thin, page = f.turned_kn[e.TURNED_M.index(1.0)], f.turned_kn[e.TURNED_M.index(5.0)]
    assert (e.TURNED_M[0], e.TURNED_M[-1]) == (1.0, 7.0) and 1.5 * 5 == 7.5
    assert f"{thin:.0f}" == "66" and f"{page:.0f}" == "406" and f"{page / thin:.1f}" == "6.1"
    assert page == pytest.approx(f.bears_kn, rel=1e-12)
    # The chart's axis ends at 800 kN.
    assert max(f.turned_kn) < 800 and list(f.turned_kn) == sorted(f.turned_kn)


def test_the_pinnacle_steepens_the_force_and_helps_little_against_toppling():
    bare = at(pinnacle_kn=0.0)
    assert f"{bare.top_deg:.1f}" == "27.2" and f"{bare.ground_deg:.1f}" == "7.2" and f"{bare.bears_kn:.0f}" == "386"
    # The same 100 kN as more depth: 22 cm.
    more = 100 / (18 * 1.5 * 17)
    assert f"{100 * more:.0f}" == "22"
    assert f"{at(pinnacle_kn=0.0, depth_m=5 + more).bears_kn:.0f}" == "421"
    # At 400 kN it is what keeps the pier up.
    assert at(thrust_kn=400.0).outcome == "cracked" and at(thrust_kn=400.0, pinnacle_kn=0.0).outcome == "topples"


def test_the_pinnacle_counts_in_full_where_the_stone_slides_first():
    low = replace(PAGE, foot_m=8.0, depth_m=8.0)
    with_it, bare = e.figures(low), e.figures(replace(low, pinnacle_kn=0.0))
    assert f"{with_it.bears_kn:.0f}" == "946" and f"{bare.bears_kn:.0f}" == "818"
    assert with_it.bears_kn == with_it.slide_kn and bare.bears_kn == bare.slide_kn
    # At that push the level under the arm's foot is just held by friction.
    push = with_it.bears_kn
    assert push == pytest.approx(0.75 * (204 + push * 5 / 9 + 18 * 1.5 * 8 * 2 + 100), rel=1e-12)
    assert at(thrust_kn=800.0, foot_m=8.0, depth_m=7.0, pinnacle_kn=0.0).outcome == "slides"


def test_the_wall_alone_topples_and_would_have_to_be_2_44_m_thick():
    f = at(way="wall")
    assert f.outcome == "topples" and f.slide_kn is None and f.leaves_m is not None and 0 < f.leaves_m < 20
    assert f"{f.least_m:.2f}" == "2.44"
    assert at(way="wall", wall_m=2.45).outcome == "cracked" and at(way="wall", wall_m=2.43).outcome == "topples"
    assert at(way="wall", wall_m=6.0, thrust_kn=250.0, foot_m=8.0).outcome == "whole"
    # No setting of the sliders asks for a wall thicker than theirs.
    worst = at(way="wall", thrust_kn=800.0, foot_m=25.0).least_m
    assert worst is not None and worst < 6


def test_the_least_depth_just_bears_the_push_and_is_missing_where_8_m_do_not():
    least = at().least_m
    assert least is not None and at(depth_m=least + 1e-6).outcome == "cracked"
    assert at(depth_m=least - 1e-6).outcome == "topples"
    assert at(thrust_kn=800.0, foot_m=25.0).least_m is None


def test_the_line_runs_from_the_push_to_the_ground_or_to_where_it_leaves_the_stone():
    stands, falls = at(), at(depth_m=2.5)
    assert stands.line[0][0] == 15 and stands.line[-1][0] == pytest.approx(0, abs=1e-12)
    assert falls.outcome == "topples" and falls.leaves_m is not None
    assert falls.line[-1] == (pytest.approx(falls.leaves_m, rel=1e-12), pytest.approx(0, abs=1e-12))
    # Where the crack begins the line is a third of the depth from the edge.
    whole = at(thrust_kn=250.0, foot_m=8.0, depth_m=8.0)
    assert whole.outcome == "whole" and whole.crack_m is None and whole.bearing_m == 8 and whole.line[-1][1] > 8 / 3


def test_just_under_the_push_the_line_runs_near_the_inner_edge_which_the_page_says_it_does_not_follow():
    for f, wide in (
        (at(), 5.0),
        (at(thrust_kn=250.0, foot_m=8.0, depth_m=8.0), 8.0),
        (at(way="wall", wall_m=3.0), 3.0),
    ):
        assert f.line[0][1] > 2 * wide / 3
        # A little lower it is back in the middle third.
        assert min(place for level, place in f.line if level > f.line[0][0] - 1.5) < 2 * wide / 3


@pytest.mark.parametrize("push", [300.0, 340.0, 400.0])
def test_the_straight_crack_follows_the_stress_law(push: float):
    """``N·x' = w·x²/2 − 3H``, ``N' = w·x`` stepped from the crack's beginning down to the ground (midpoint)."""
    f = at(thrust_kn=push)
    assert f.crack_m is not None
    weight = 27 * 5 * (17 - f.crack_m) + 100 + 204 + push * 5 / 9
    x, steps = 5.0, 20_000
    dy = f.crack_m / steps
    for _ in range(steps):
        half = x + (13.5 * x**2 - 3 * push) / weight * dy / 2
        heavier = weight + 27 * x * dy / 2
        x += (13.5 * half**2 - 3 * push) / heavier * dy
        weight += 27 * half * dy
    assert x == pytest.approx(f.bearing_m, abs=1e-6)


def test_every_corner_of_the_sliders_has_an_outcome_that_agrees_with_its_limit():
    for way in e.WAYS:
        for push in (250.0, 800.0):
            for foot in (8.0, 25.0):
                for depth, wall in ((2.0, 0.5), (8.0, 6.0)):
                    for pinnacle in (0.0, 600.0):
                        f = e.figures(e.Setup(push, foot, depth, pinnacle, wall, way))
                        assert (f.outcome in ("whole", "cracked")) == (push < f.bears_kn)
                        assert all(place >= 0 for _, place in f.line)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"thrust_kn": 249.0}, "thrust_kn must be 250 to 800"),
        ({"foot_m": 26.0}, "foot_m must be 8 to 25"),
        ({"depth_m": 1.9}, "depth_m must be 2 to 8"),
        ({"pinnacle_kn": -1.0}, "pinnacle_kn must be 0 to 600"),
        ({"wall_m": math.nan}, r"wall_m must be 0\.5 to 6"),
        ({"way": "rope"}, "one of these: arm, wall"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("buttress")}
    assert list(found) == ["solid", "cracked", "crack", "turned", "bearing", "limit"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['turned'].expected:.1f}" == "24.0" and f"{found['bearing'].expected:.2f}" == "1.88"
    assert f"{found['limit'].expected:.0f}" == "406"
    assert f"{100 * (found['crack'].measured - 8.7):.0f}" == "11"
    assert f"{2.7 * 13.4 * 25:.1f}" == "904.5" and f"{100 * (1 - 69 / 112):.1f}" == "38.4"


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str):
    comma = code in ("es", "fr", "it", "hu")
    text = words(code)
    page, cases = text["buttress"], text["checks"]["cases"]["buttress"]
    figures = {
        page["sweet"]["turned"]: ("7.5 m", "66 kN", "1.5 m", "406 kN"),
        page["sweet"]["outside"]: ("2.44 m",),
        page["sweet"]["pinnacle"]: (
            "100 kN",
            "24.0°",
            "27.2°",
            "7.0°",
            "7.2°",
            "406 kN",
            "386 kN",
            "22 cm",
            "421 kN",
            "946 kN",
            "818 kN",
        ),
        page["model"]["intro"]: ("340 kN",),
        page["model"]["line_numbers"]: ("393 kN", "763 kN", "2788 kN", "24.0°", "7.0°", "0.63 m"),
        page["model"]["crack_numbers"]: ("7.89 m", "1.88 m", "573 kN", "406 kN", "29", "40"),
        page["model"]["slide"]: ("738 kN",),
        page["model"]["loads"]: ("340 kN", "408 kN", "9 m", "18 kN/m³", "0.75", "64", "39"),
        page["chart"]["caption"]: ("7.5 m²",),
        cases["crack"]["why"]: ("1.5", "11 cm"),
        cases["turned"]["step"]: ("270 kN", "393 kN", "763 kN", "340 kN"),
        cases["bearing"]["title"]: ("1.88 m",),
        cases["limit"]["title"]: ("406 kN",),
    }
    for sentence, numbers in figures.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in sentence, (number, sentence)
