"""Water that stands (``gelatin_gel.py``): the helices measured, their melting, the net's threshold and stiffness, the
piece on the plate, the check cases, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.jelly import CASES
from staunlabor.domain.experiments.gelatin_gel import (
    COLDEST_C,
    HOTTEST_C,
    MOST_G,
    MOST_KNOTS,
    MOST_SAG,
    THRESHOLD_G,
    WARMEST_SET_C,
    WOUND,
    Jelly,
    figures,
)
from tests.unit.written_files import words_of

FRIDGE = Jelly()
ROOM = Jelly(2.0, 20.0, 20.0)
THIN = Jelly(0.4, 5.0, 5.0)
#: What the texts take from sources: the range of the trade's gelatines, g Bloom; the seconds water needs for a centimetre
#: of such a net, in the researchers' estimate; the leanest net seen, g, after two weeks in the room; the measured gel's
#: hours in the cold; the year of the measurements; the wound share after ten hours at 28 °C, %.
BLOOM = (90, 300)
DRAIN_S = 1e7
SEEN_G = 0.5
FIRM_HOURS = 15
YEARS = (1988, 2006)
AFTER_TEN_HOURS = 18
#: Part I, §1.2.4: gels formed at 20 to 28 °C have a second peak of melting around 36 °C.
WARM_FROM_C, SECOND_PEAK_C = 20, 36


def test_a_jelly_has_the_helices_measured_where_it_set():
    for set_c, share in WOUND[:-1]:
        assert figures(Jelly(4.7, set_c, set_c)).share == pytest.approx(share, abs=1e-12)
    # Table I, 4.7 %, after a hundred hours.
    assert [figures(Jelly(4.7, c, c)).share for c in (26.5, 20.0, 10.0)] == pytest.approx([0.275, 0.445, 0.58])
    shares = [figures(Jelly(4.7, c, c)).share for c in (5.0 + k / 4 for k in range(93))]
    assert shares == sorted(shares, reverse=True)


def test_the_melting_has_its_measured_middle_and_width():
    for set_c, middle, width in ((10.0, 25.5, 9.0), (5.0, 24.5, 12.0), (22.0, 29.5, 5.0)):
        jelly = Jelly(4.7, set_c, set_c)
        top = figures(jelly).melting_c
        # The two it does not stand on are the measured ones to a degree, and to two degrees of width.
        assert top == pytest.approx(middle, abs=1.1)

        def slope(now: float, jelly: Jelly = jelly) -> float:
            return (
                figures(replace(jelly, now_c=now - 1e-4)).share - figures(replace(jelly, now_c=now + 1e-4)).share
            ) / 2e-4

        half = next(d / 100 for d in range(2000) if slope(top + d / 100) < slope(top) / 2)
        assert 2 * half == pytest.approx(width, abs=2.0)


def test_the_net_begins_at_seven_per_cent_of_four_point_seven_grams():
    assert pytest.approx(0.329) == THRESHOLD_G
    least = figures(FRIDGE).least_g
    below, above = (
        figures(replace(FRIDGE, gelatine_g=0.999 * least)),
        figures(replace(FRIDGE, gelatine_g=1.001 * least)),
    )
    assert (below.state, below.stiffness_pa, below.mesh_nm, below.sag, below.runs_c) == ("liquid", 0, None, None, None)
    assert above.stiffness_pa > 0
    assert above.state == "soft"
    # 14 % of 4.7 g: 1500 dyn/cm², 150 Pa.
    at_twice = figures(Jelly(2 * THRESHOLD_G / 0.615, 5.0, 5.0))
    assert at_twice.stiffness_pa == pytest.approx(150)
    # Measured in the same work: 10 and 100 dyn/cm² (1 and 10 Pa) at a tenth and nearly four tenths over the
    # threshold; at another frequency and warmth, a good half as stiff as this curve.
    for over, pa in ((0.1, 1.0), (0.37, 10.0)):
        assert 1 < figures(Jelly((1 + over) * THRESHOLD_G / 0.615, 5.0, 5.0)).stiffness_pa / pa < 3


def test_warming_softens_and_the_net_falls_apart_where_it_says():
    for jelly in (FRIDGE, ROOM, Jelly(4.7, 10.0, 10.0), Jelly(MOST_G, WARMEST_SET_C, WARMEST_SET_C)):
        runs = figures(jelly).runs_c
        assert runs is not None
        assert figures(replace(jelly, now_c=runs - 0.01)).state != "liquid"
        assert figures(replace(jelly, now_c=runs + 0.01)).state == "liquid"
        warmer = [jelly.set_c + (HOTTEST_C - jelly.set_c) * k / 50 for k in range(51)]
        stiff = [figures(replace(jelly, now_c=c)).stiffness_pa for c in warmer]
        assert stiff == sorted(stiff, reverse=True)
    assert figures(replace(FRIDGE, now_c=20.0)).runs_c == figures(FRIDGE).runs_c


def test_no_jelly_of_the_page_holds_above_thirty_five_degrees():
    sets = [COLDEST_C + (WARMEST_SET_C - COLDEST_C) * k / 92 for k in range(93)]
    held = [figures(Jelly(MOST_G, c, c)).runs_c for c in sets]
    assert 34 < max(held) < 35
    # The warming of the page goes to 40 °C, the preview's to 32: liquid by then.
    assert all(figures(Jelly(MOST_G, c, 40.0)).state == "liquid" for c in sets)
    assert figures(replace(FRIDGE, now_c=32.0)).state == "liquid"


def test_the_piece_loses_the_height_its_weight_presses_out():
    f = figures(FRIDGE)
    # Layer by layer: the weight above it over three times the stiffness against shearing.
    layers = 2000
    pressed = sum(1000 * 9.80665 * 0.05 * (k + 0.5) / layers / (3 * f.stiffness_pa) for k in range(layers)) / layers
    assert f.sag == pytest.approx(pressed, rel=1e-9)
    assert f.state == "stands"
    soft = figures(replace(FRIDGE, gelatine_g=1.0))
    assert soft.sag > MOST_SAG
    assert soft.state == "soft"


def test_the_hundred_grams_are_shared_out():
    for jelly in (FRIDGE, Jelly(10.0, 5.0, 5.0)):
        f = figures(jelly)
        assert jelly.gelatine_g + f.bound_g + f.free_g == pytest.approx(100)


def test_the_picture_gets_its_knots():
    assert figures(Jelly(THRESHOLD_G / 0.615, 5.0, 5.0)).knots == 20
    assert figures(Jelly(MOST_G, 5.0, 5.0)).knots == MOST_KNOTS == 120
    assert figures(FRIDGE).knots == 75


def test_the_figures_the_texts_state():
    cold, room, half = figures(FRIDGE), figures(ROOM), figures(replace(FRIDGE, gelatine_g=1.0))
    assert round(cold.helices_g, 2) == 1.23
    assert round(THRESHOLD_G, 2) == 0.33
    assert 3.5 < cold.helices_g / THRESHOLD_G < 4
    assert round(cold.stiffness_pa / half.stiffness_pa) == 8
    assert (round(cold.stiffness_pa, -1), round(room.stiffness_pa, -2)) == (940, 400)
    assert (round(cold.runs_c, 1), round(room.runs_c, 1)) == (26.4, 30.5)
    assert (round(cold.bound_g, 1), round(cold.free_g, 1)) == (0.9, 97.1)
    # A hundred-thousandth of a millimetre is 10 nm.
    assert 5 < cold.mesh_nm < 20
    assert 3.5 < DRAIN_S / 86400 / 30.4 < 4
    assert round(room.least_g, 2) == 0.74
    assert room.least_g > SEEN_G
    assert round(figures(Jelly(10.0, 5.0, 19.0)).stiffness_pa / 1000) == 19
    assert figures(THIN).runs_c is None
    # The constants the formulas print.
    assert round((36 - 25.5) / 26, 3) == 0.404
    assert round(7 / 26, 3) == 0.269
    assert round(2 * math.log(3 + math.sqrt(8)), 2) == 3.53


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"gelatine_g": 0.1}, "0.2 to 10 g"),
        ({"gelatine_g": math.nan}, "0.2 to 10 g"),
        ({"set_c": 4.0}, "5 to 28 °C"),
        ({"set_c": 28.5, "now_c": 30.0}, "5 to 28 °C"),
        ({"now_c": 4.9}, "up to 45 °C"),
        ({"now_c": 45.1}, "up to 45 °C"),
    ],
)
def test_a_jelly_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(FRIDGE, **change)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert round(values["least"][1], 2) == 0.53
    assert round(100 * (values["least"][1] / values["least"][0] - 1)) == 7
    assert round(values["peak"][1], 1) == 32.2
    assert round(values["warmed"][1]) == 31
    assert round(values["firm"][1] / values["firm"][0], 1) == 1.7
    assert round(values["bloom"][1]) == 231
    assert values["bloom"][0] == sum(BLOOM) / 2 == 195
    assert round(values["falls"][1], 2) == 26.44
    stiff = figures(Jelly(6.67, 10.0, 10.0)).stiffness_pa
    assert round(stiff / 1000, 1) == 11.3
    assert round(8 * stiff * 0.00625 * 0.004, 2) == 2.26


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    everything = words_of(language)["experiments"]
    words, cases = everything["jelly"], everything["checks"]["cases"]["jelly"]

    def stated(text: str, *numbers: object) -> None:
        for number in map(str, numbers):
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["trick"], 0.33, 1.23, 100)
    stated(words["sweet"]["water"], 0.45, 0.9, 97.1)
    stated(words["model"]["wound"], YEARS[0], 58, 44.5, 27.5, 26.5)
    stated(words["model"]["stiffness"], 1.82, 4.7, 7)
    stated(words["model"]["strong"], 10, 19, 11, 0.74, SEEN_G)
    stated(words["model"]["middle"], 940, 400, 26.4, 30.5, WARM_FROM_C, SECOND_PEAK_C)
    stated(cases["peak"]["why"], 32.2, SECOND_PEAK_C)
    stated(everything["exhibits"]["jelly"]["summary"], round(100 - FRIDGE.gelatine_g))
    stated(words["model"]["mouth"], 36, 35)
    stated(words["computed"]["sag"], 30)
    stated(words["computed"]["picture"], 20)
    stated(words["play"]["caption"], MOST_KNOTS, 5)
    stated(cases["firm"]["reads"], YEARS[1], FIRM_HOURS, 11)
    stated(cases["warmed"]["reads"], 30, AFTER_TEN_HOURS)
    stated(cases["bloom"]["why"], 231)
