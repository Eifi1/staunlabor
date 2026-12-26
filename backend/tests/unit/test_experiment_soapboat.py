"""The boat driven by soap: every figure the page's prose states, the balance of pull and drag, the width that changes nothing,
and what the engine refuses."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import soapboat as checks
from staunlabor.domain.experiments import soap_boat as e

PAGE = e.Setup()
CAMPHOR = e.Setup(fuel="camphor", drop_mn_m=1.1)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/soapboat"


def _shown(setup: e.Setup) -> e.SoapboatFigures:
    return e.figures(setup, e.track(setup))


def _at(setup: e.Setup, at_s: float) -> e.Moment:
    return e.moment(setup, e.track(setup), at_s)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_boat_at_rest_is_pulled_forward_by_the_clean_water() -> None:
    start = _at(PAGE, 0.0)
    assert (start.covered, start.speed_cm_s, start.way_m) == (0.0, 0.0, 0.0)
    assert start.front_mn == pytest.approx(2.18, abs=0.005)
    assert start.back_mn == pytest.approx(1.10, abs=0.005)
    shown = _shown(PAGE)
    assert shown.push_mn == pytest.approx(start.front_mn - start.back_mn)
    assert shown.push_mn == pytest.approx(1.08)
    # The weight of a tenth of a gram, on a boat of 0.9 g.
    assert shown.push_mn / 9.81 == pytest.approx(0.11, abs=0.001)
    assert shown.boat_g == pytest.approx(0.9)


def test_the_figures_of_the_soap_run() -> None:
    shown = _shown(PAGE)
    assert shown.steady_cm_s == pytest.approx(25.0, abs=0.05)
    assert shown.top_cm_s == pytest.approx(24.0, abs=0.05)
    assert shown.full_s == pytest.approx(10.05, abs=0.005)
    assert shown.way_m == pytest.approx(1.65, abs=0.005)
    assert shown.skin_mn == pytest.approx(0.61, abs=0.005)
    assert shown.bow_mn == pytest.approx(0.47, abs=0.005)
    assert shown.skin_mn + shown.bow_mn == pytest.approx(shown.push_mn)
    assert shown.last_cm_s == 0.0
    # The page's sentences: after the first second it only gets slower; at 10 s it still coasts.
    speeds = [_at(PAGE, at).speed_cm_s for at in range(1, 41)]
    assert speeds == sorted(speeds, reverse=True)
    assert speeds[9] == pytest.approx(3.7, abs=0.06)


def test_half_the_difference_leaves_two_thirds_of_the_speed_and_a_deeper_boat_is_slower() -> None:
    full = _shown(PAGE).steady_cm_s
    assert _shown(replace(PAGE, drop_mn_m=18.0)).steady_cm_s / full == pytest.approx(2 / 3, abs=0.002)
    assert _shown(replace(PAGE, draft_mm=1.0)).steady_cm_s == pytest.approx(20.5, abs=0.05)


def test_the_width_changes_no_speed() -> None:
    narrow, wide = (e.track(replace(PAGE, width_cm=width)) for width in e.WIDTH_CM)
    assert narrow.speeds_cm_s == pytest.approx(wide.speeds_cm_s, rel=1e-9, abs=1e-12)
    assert _shown(replace(PAGE, width_cm=5.0)).push_mn == pytest.approx(5 * _shown(replace(PAGE, width_cm=1.0)).push_mn)


def test_camphor_pushes_weakly_and_keeps_on() -> None:
    shown = _shown(CAMPHOR)
    assert shown.push_mn == pytest.approx(0.033)
    assert shown.top_cm_s == pytest.approx(3.0, abs=0.05)
    assert _at(CAMPHOR, 40.0).speed_cm_s == pytest.approx(2.9, abs=0.05)
    assert shown.last_cm_s == pytest.approx(2.7, abs=0.05)
    assert shown.share_end == pytest.approx(0.18, abs=0.005)
    assert shown.full_s is None
    # It takes 56 s until a share of 1/e is left of what has been given off; the smallest dish does not fill either.
    assert 1 / e.LEAVES_S["camphor"] == pytest.approx(56, abs=0.5)
    assert _shown(replace(CAMPHOR, dish_cm=30.0)).share_end < 0.32


def test_the_soap_fills_every_dish_of_the_page_within_what_is_shown() -> None:
    assert _shown(replace(PAGE, dish_cm=70.0)).full_s == pytest.approx(30.8, abs=0.05)
    assert e.covered(replace(PAGE, dish_cm=70.0), e.END_S) == 1.0
    assert e.covered(PAGE, 5.0) == pytest.approx(5 / _shown(PAGE).full_s)
    full = _at(PAGE, 12.0)
    assert full.front_mn == pytest.approx(full.back_mn)


def test_without_a_difference_nothing_moves() -> None:
    shown = _shown(replace(PAGE, drop_mn_m=0.0))
    assert (shown.push_mn, shown.top_cm_s, shown.way_m, shown.steady_cm_s) == (0.0, 0.0, 0.0, 0.0)


def test_the_sources_figures_as_the_page_tells_them() -> None:
    # Burton and others: about 10 cm/s, about 10 s. The model runs faster.
    assert _shown(PAGE).steady_cm_s / 10 == pytest.approx(2.5, abs=0.01)
    # A tension of 26.0 mN/m under water's 72.8.
    assert pytest.approx(46.8) == e.WATER_MN_M - 26.0
    # No wave on water is slower than 23 cm/s; the page's boat is just above that.
    assert _shown(PAGE).top_cm_s > 23


def test_it_refuses_what_the_sliders_do_not_offer() -> None:
    for change in (
        {"fuel": "petrol"},
        {"drop_mn_m": -1.0},
        {"drop_mn_m": math.nan},
        {"length_cm": 2.0},
        {"width_cm": 6.0},
        {"draft_mm": 0.0},
        {"dish_cm": 100.0},
    ):
        with pytest.raises(ValueError, match=r"the boat|the tension|the dish"):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="40 s"):
        _at(PAGE, 40.1)


def test_the_german_text_says_these_figures() -> None:
    text = json.dumps(json.loads((LOCALES / "de-CH.json").read_text(encoding="utf8")), ensure_ascii=False).replace(
        "\u00a0", " "
    )
    for figure in ("1.08 mN", "0.9 g", "25 cm/s", "1.65 m", "20.5 cm/s", "2.7 cm/s", "56 s", "23 cm/s", "72.8 mN/m"):
        assert figure in text, figure
