"""The wall that feels only the depth (``dam_pressure.py``): the push, what holds the wall, how it gives way,
and every figure the page's texts state."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks.dam import CASES
from staunlabor.domain.experiments.dam_pressure import G0, Dam, figures, needed_m

PAGE = Dam()
#: What drains take away of the pressure, per cent, and the usual slope of such walls (EM 1110-2-2200, 3-3 d and 4-3 a).
DRAINED, SLOPE = (25, 50), (0.7, 0.8)
#: An arch dam is "thin, for b/h less than 0.2" (Wikipedia, "Arch dam", §Classification).
THIN_ARCH = 0.2
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
VALAIS = Dam(height_m=285.0, depth_m=284.0, base_m=200.0, crest_m=15.0)


def _words(language: str) -> dict[str, Any]:
    return json.loads((_LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]["dam"]


def tonnes(newtons: float) -> float:
    """The mass whose weight a force is."""
    return newtons / G0 / 1000


def forces(d: Dam) -> tuple[float, float, float]:
    """Push, weight and uplift added up strip by strip, and their moment about the toe, in units of ``ρ·g``."""
    n = 4000
    step = d.depth_m / n
    push = sum((d.depth_m - (k + 0.5) * step) * step for k in range(n))
    turn = -sum((d.depth_m - (k + 0.5) * step) * step * (k + 0.5) * step for k in range(n))
    step = d.height_m / n
    down = 0.0
    for k in range(n):
        wide = d.base_m + (d.crest_m - d.base_m) * (k + 0.5) / n
        down += 2.4 * wide * step
        turn += 2.4 * wide * step * (d.base_m - wide / 2)
    step = d.base_m / n
    for k in range(n):
        up = d.uplift * d.depth_m * (1 - (k + 0.5) / n) * step
        down -= up
        turn -= up * (d.base_m - (k + 0.5) * step)
    return push, down, turn


@pytest.mark.parametrize("d", [PAGE, VALAIS, Dam(200, 130, 90, 20, 1, 0.9), Dam(50, 50, 12, 12, 0.2, 0.6)])
def test_the_forces_added_up_strip_by_strip_are_the_closed_forms(d):
    push, down, turn = forces(d)
    f = figures(d)
    assert f.push_n == pytest.approx(1000 * G0 * push, rel=1e-6)
    assert f.weight_n - f.uplift_n == pytest.approx(1000 * G0 * down, rel=1e-6)
    assert (1 - f.meets) * d.base_m == pytest.approx(turn / down, rel=1e-5, abs=1e-5)
    assert f.grip == pytest.approx(push / down, rel=1e-6)


def test_the_lakes_length_changes_nothing_but_the_water_in_it():
    long, short = figures(PAGE), figures(replace(PAGE, lake_m=10.0))
    assert replace(long, lake_t=0) == replace(short, lake_t=0)
    assert (long.lake_t, short.lake_t) == pytest.approx((1_000_000, 1000))


def test_twice_as_deep_pushes_four_times_as_hard():
    d = Dam(height_m=200, base_m=150)
    pushes = [figures(replace(d, depth_m=h)).push_n for h in (50, 100, 200)]
    assert pushes[1] / pushes[0] == pytest.approx(4)
    assert pushes[2] / pushes[1] == pytest.approx(4)


def test_the_page_starts_with_a_wall_that_stands():
    f = figures(PAGE)
    assert f.state == "stands"
    assert f.gives_way_m is None
    assert (tonnes(f.push_n), tonnes(f.weight_n), tonnes(f.uplift_n)) == pytest.approx((5000, 10_200, 1875))
    assert f.push_n / 1e6 == pytest.approx(49, abs=0.5)
    assert f.bottom_kpa == pytest.approx(981, abs=0.5)
    assert f.grip == pytest.approx(0.60, abs=0.005)
    assert f.needed_m == pytest.approx(67.4, abs=0.05)


def test_the_same_wall_slides_once_no_drain_helps():
    f = figures(replace(PAGE, uplift=1.0))
    assert f.state == "slides"
    assert f.gives_way_m == pytest.approx(96, abs=0.5)
    assert tonnes(f.uplift_n) == pytest.approx(3750)
    assert f.uplift_n > f.weight_n / 3
    assert f.needed_m == pytest.approx(84.9, abs=0.05)


def test_a_wall_reckoned_without_the_water_under_it_is_too_thin():
    thin = replace(PAGE, base_m=61.0)
    assert figures(replace(thin, uplift=0.0)).state == "stands"
    assert figures(thin).state == "slides"
    full = figures(replace(thin, uplift=1.0))
    assert full.state == "slides"
    assert full.gives_way_m == pytest.approx(90, abs=0.5)


def test_a_pointed_wall_needs_two_thirds_to_all_of_its_height():
    """0.65, 0.75 and 1.02 of the depth, whatever the depth."""
    shares = (0.0, 0.645), (0.5, 0.752), (1.0, 1.020)
    for height in (10.0, 100.0, 300.0):
        for uplift, share in shares:
            d = Dam(height_m=height, depth_m=height, crest_m=0.0, uplift=uplift)
            assert needed_m(d) / height == pytest.approx(share, abs=0.0005)


def test_an_arch_dams_foot_would_not_hold_by_its_weight():
    """A foot of a fifth of the height, the bound of a thin arch dam."""
    thin = replace(PAGE, base_m=20.0)
    assert thin.base_m / thin.height_m == THIN_ARCH
    assert "ein Fünftel" in _words("de-CH")["model"]["arch"]
    assert "a fifth" in _words("en")["model"]["arch"]
    f = figures(thin)
    assert f.state == "tips"
    assert f.gives_way_m == pytest.approx(62, abs=0.5)


def test_grande_dixence_and_what_the_rule_says_of_it():
    f = figures(VALAIS)
    assert f.state == "stands"
    assert tonnes(f.push_n) == pytest.approx(40_300, abs=50)
    assert tonnes(f.weight_n) == pytest.approx(73_500, abs=50)
    assert [round(needed_m(replace(VALAIS, uplift=u))) for u in (0.0, 0.5, 1.0)] == [176, 197, 262]


def test_the_page_tells_of_bouzey_what_its_source_says():
    told = next(s.quote for c in CASES if c.key == "under" for s in c.sources if "Bouzey" in s.cite)
    for words in ("1880", "1884", "0.35 meters", "April 27, 1895", "180 meters", "killed 85", "near Epinal"):
        assert words in told


def test_the_page_tells_of_drains_and_slopes_what_the_manual_says():
    quotes = " ".join(s.quote for c in CASES if c.key == "slope" for s in c.sources)
    assert f"from {DRAINED[0]} to {DRAINED[1]} percent" in quotes
    assert f"{SLOPE[0]}H to 1V, to {SLOPE[1]}H to 1V" in quotes
    for language, to in (("de-CH", "bis"), ("en", "to")):
        words = _words(language)
        for text in (words["play"]["uplift_hint"], words["model"]["weight_numbers"]):
            assert f"{DRAINED[0]} {to} {DRAINED[1]} %" in text
        for text in (words["chart"]["caption"], words["model"]["manual"]):
            assert f"{SLOPE[0]} {to} {SLOPE[1]}" in text


def test_every_state_is_reached_in_its_order_as_the_foot_narrows():
    states = [figures(replace(PAGE, base_m=b)).state for b in (75, 66, 61, 20)]
    assert states == ["stands", "opens", "slides", "tips"]


@pytest.mark.parametrize("uplift", [0.0, 0.3, 1.0])
@pytest.mark.parametrize("friction", [0.55, 0.7, 1.0])
@pytest.mark.parametrize(("height", "crest"), [(10.0, 0.0), (100.0, 10.0), (300.0, 0.0), (300.0, 30.0)])
def test_the_foot_needed_is_the_narrowest_that_stands_and_the_slider_reaches_it(uplift, friction, height, crest):
    d = Dam(height_m=height, depth_m=height, crest_m=crest, uplift=uplift, friction=friction, base_m=400.0)
    needed = needed_m(d)
    assert math.ceil(needed) <= 400
    assert figures(replace(d, base_m=max(5.0, needed * 1.0001))).state == "stands"
    if needed * 0.999 >= max(crest, 5.0):
        assert figures(replace(d, base_m=needed * 0.999)).state != "stands"


@pytest.mark.parametrize("d", [replace(PAGE, base_m=b, uplift=u) for b in (12, 20, 40, 61) for u in (0.0, 0.5, 1.0)])
def test_the_wall_gives_way_at_the_depth_it_says(d):
    at = figures(d).gives_way_m
    if at is None:
        assert figures(d).state in ("stands", "opens")
        return
    assert figures(replace(d, depth_m=at * 0.9999)).state in ("stands", "opens")
    beyond = figures(replace(d, depth_m=at * 1.0001))
    assert beyond.state == figures(d).state
    assert beyond.grip > d.friction if beyond.state == "slides" else beyond.meets > 1


def test_an_empty_lake_pushes_on_nothing():
    f = figures(replace(PAGE, depth_m=0.0))
    assert (f.state, f.push_n, f.uplift_n, f.grip, f.lake_t) == ("stands", 0, 0, 0, 0)
    assert needed_m(replace(PAGE, depth_m=0.0)) == 10


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"height_m": 9.0}, "height is 10 to 300"),
        ({"depth_m": 101.0}, "from the ground to the crest"),
        ({"depth_m": math.nan}, "from the ground to the crest"),
        ({"base_m": 401.0}, "foot is 5 to 400"),
        ({"crest_m": 31.0}, "crest is 0 to 30"),
        ({"crest_m": 20.0, "base_m": 15.0}, "no wider at its crest"),
        ({"uplift": 1.1}, "0 to 1"),
        ({"friction": 0.5}, "friction is 0.55 to 1"),
        ({"lake_m": 5.0}, "length is 10 to 10000"),
    ],
)
def test_a_wall_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_values_are_the_texts():
    shown = {c.key: (c.expected(), c.measured()) for c in CASES}
    assert shown["push"] == pytest.approx((31.4, 31.38), abs=0.005)
    assert shown["slope"] == pytest.approx((75, 75.2), abs=0.05)
    assert shown["dixence"] == pytest.approx((200, 197.0), abs=0.05)
    assert shown["under"] == pytest.approx((36.8, 36.8), abs=0.05)
    assert shown["third"] == pytest.approx((64.5, 64.5), abs=0.05)
    assert shown["tips"] == pytest.approx((91.6, 91.6), abs=0.05)
