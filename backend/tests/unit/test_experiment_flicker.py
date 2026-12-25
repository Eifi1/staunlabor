"""When a light holds still (`flicker`): the model against its paper's own figures and laws, the limit against a walk
along the rates, the lamp's hard swing against its faster parts, the jumping gaze, and every figure the page states.
"""

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flicker_fusion as engine
from staunlabor.domain.experiments.flicker_fusion import Lamp, contrast_sensitivity, figures, limit_hz, trolands

PAGE = Lamp()
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
#: From a dim lamp to one that dazzles, ten steps to every tenfold.
LUMINANCES = [0.5 * 10 ** (k / 10) for k in range(51)]
#: Of the 27 people Kang and others asked, those who saw no row of images at 1000 Hz and were left out.
ASKED, SAW_NONE = 27, 6
#: Davis and others' ten people: where flicker ended on an even surface, and for half of them with a sharp edge, Hz.
EVEN_HZ, EDGE_HZ = 65, 500


def limit(luminance: float, **change: object) -> float:
    found = figures(replace(PAGE, luminance=luminance, **change)).limit_hz
    assert found is not None
    return found


def through(rate_hz: float, corner_hz: float) -> float:
    """What one smoothing stage lets through of a swing."""
    return corner_hz / math.hypot(rate_hz, corner_hz)


def test_the_page_starts_with_a_lamp_that_flickers():
    now = figures(PAGE)
    assert now.ripple == pytest.approx(20.5, abs=0.05)
    assert now.limit_hz == pytest.approx(58.9, abs=0.05)
    assert now.needed == pytest.approx(0.062, abs=0.0005)


def test_ten_times_the_light_lifts_the_limit_by_fifteen_hertz():
    assert limit(200) == pytest.approx(59, abs=0.5)
    assert limit(20) == pytest.approx(43, abs=0.5)
    assert limit(2) == pytest.approx(28, abs=0.5)
    assert 15 <= limit(20) - limit(2) < 16 and 15 <= limit(200) - limit(20) < 16


def test_the_limit_stops_rising_at_67_hertz():
    limits = [limit(luminance) for luminance in LUMINANCES]
    assert limits == sorted(limits)
    assert limits[-1] == pytest.approx(67, abs=0.1)
    assert limit(5000) == pytest.approx(66.5, abs=0.05)
    # The stages have reached their roof before 450 cd/m²: from there on only the gain moves.
    assert engine.corner_hz(trolands(450)) == engine.CORNER_ROOF_HZ > engine.corner_hz(trolands(350))


def test_at_48_flashes_the_bright_lamp_flickers_and_the_dim_one_does_not():
    assert figures(replace(PAGE, rate_hz=48)).ripple > 2.5
    assert figures(replace(PAGE, rate_hz=48, luminance=20)).ripple < 0.6
    assert figures(replace(PAGE, rate_hz=24, luminance=20)).ripple > 10


def test_the_mains_lamp_ripples_an_eighteenth_of_what_is_seen():
    assert 1 / figures(replace(PAGE, rate_hz=100)).ripple == pytest.approx(18, abs=0.5)
    corner = engine.corner_hz(trolands(200))
    # One smoothing stage hardly touches a slow swing; the whole eye holds it back.
    assert through(1, corner) > 0.99
    assert contrast_sensitivity(trolands(200), 1) < contrast_sensitivity(trolands(200), 10) / 3
    assert corner == pytest.approx(16.4, abs=0.05)
    assert 1 / through(100, corner) == pytest.approx(6.2, abs=0.05)
    assert through(100, corner) ** 4 < 1 / 1000
    # At its own corner frequency a stage lets 71 % through.
    assert through(corner, corner) == pytest.approx(0.71, abs=0.005)


def test_half_the_swing_and_a_soft_swing_hold_still_sooner():
    assert limit(200, swing=0.5) == pytest.approx(51, abs=0.5)
    assert limit(200, swing=0.1) == pytest.approx(36, abs=0.5)
    assert limit(200, hard=False) == pytest.approx(56, abs=0.5)
    # In dim light so small a swing is seen at no rate.
    assert figures(Lamp(luminance=0.5, swing=0.02, hard=False)).limit_hz is None


@pytest.mark.parametrize("swing", [0.02, 0.1, 1.0])
@pytest.mark.parametrize("hard", [True, False])
def test_a_lamp_flickers_exactly_below_its_limit(swing, hard):
    for luminance in LUMINANCES[::5]:
        for rate in [10 * 1.07**k for k in range(60)]:
            now = figures(Lamp(rate, luminance, swing, hard))
            assert (now.ripple >= 1) == (now.limit_hz is not None and rate <= now.limit_hz)


def test_the_limit_is_where_a_walk_along_the_rates_finds_it():
    for luminance in (0.5, 20, 200, 50000):
        retina = trolands(luminance)
        seen = [k / 100 for k in range(1000, 10000) if 4 / math.pi * contrast_sensitivity(retina, k / 100) >= 1]
        assert limit(luminance) == pytest.approx(seen[-1], abs=0.011)
    assert limit_hz(200, 1e-3) is None


def test_the_hard_swings_faster_parts_are_weaker_still():
    """Why the fundamental is enough: a third, a fifth, a seventh of the swing, and the eye holds them back more."""
    for luminance in LUMINANCES[::5]:
        retina = trolands(luminance)
        for rate in (10, 12, 15, 20, 30, 60, 100):
            own = contrast_sensitivity(retina, rate)
            assert all(contrast_sensitivity(retina, n * rate) / n < 0.07 * own for n in (3, 5, 7))


def test_the_needed_swing_grows_by_a_steady_factor_with_the_rate():
    """The straight lines of the trick's chart: from 30 to 60 Hz every ten hertz multiply it about threefold."""
    needed = [figures(replace(PAGE, rate_hz=rate)).needed for rate in (30, 40, 50, 60)]
    assert all(2.4 < b / a < 3.3 for a, b in pairwise(needed))


def test_the_model_lies_within_the_range_its_paper_gives():
    assert math.log10(trolands(engine.LUMINANCE[0])) > 0.4
    assert math.log10(trolands(engine.LUMINANCE[1])) < 5.7
    assert trolands(200) == pytest.approx(1283, abs=0.5)
    # The rim's loss: 9 % at a pupil of 3 mm.
    assert trolands(1) / (math.pi * 9 / 4) == pytest.approx(0.91, abs=0.005)


def test_a_jumping_gaze_lays_the_flashes_side_by_side():
    assert engine.spacing_deg(450, 100) == pytest.approx(4.5)
    assert engine.spacing_deg(450, 1000) == pytest.approx(0.45)
    assert 10 / engine.spacing_deg(450, 1000) == pytest.approx(22, abs=0.5)
    assert ASKED - SAW_NONE == 21


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"rate_hz": 9}, "10 to 2000 Hz"),
        ({"rate_hz": math.nan}, "10 to 2000 Hz"),
        ({"luminance": 0.4}, "0.5 to 50000"),
        ({"luminance": 50001}, "0.5 to 50000"),
        ({"swing": 1.1}, "0.02 to 1"),
        ({"swing": 0.01}, "0.02 to 1"),
    ],
)
def test_a_lamp_outside_the_model_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_a_gaze_outside_the_model_is_refused():
    for speed in (49, 701, math.inf):
        with pytest.raises(ValueError, match="50 to 700"):
            engine.spacing_deg(speed, 100)


def test_the_checks_hold_and_are_what_their_words_say():
    held = {result.key: result for result in results("flicker")}
    assert all(result.deviation <= result.tolerance for result in held.values())
    assert held["slope"].measured == pytest.approx(15.35, abs=0.005)
    assert held["retina"].measured == pytest.approx(4.51, abs=0.005)
    assert held["projector"].measured == pytest.approx(59.6, abs=0.05)
    assert held["projector"].expected == EVEN_HZ
    assert held["projector"].deviation == pytest.approx(0.08, abs=0.005)
    assert held["hard"].measured == pytest.approx(1.273, abs=0.0005)
    assert held["mains"].measured == pytest.approx(0.056, abs=0.0005)
    assert held["jump"].measured == pytest.approx(0.449, abs=0.0005)
    assert [key for key, result in held.items() if result.derived] == ["hard", "mains", "jump"]


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_these_figures_in_every_language(code):
    own = json.loads((LOCALES / f"exhibits/flicker/{code}.json").read_text(encoding="utf-8"))["experiments"]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["flicker"]
    mark = "." if code in ("de-CH", "en", "zh") else ","
    words = own["flicker"]
    stated = {
        card["summary"]: ("59", "43"),
        words["play"]["luminance_hint"]: ("200", "20"),
        words["sweet"]["stages"]: ("100", "1/1000"),
        words["sweet"]["light"]: ("2", "20", "200", "28", "43", "59", "15", "67"),
        words["sweet"]["jump"]: ("1000", "21", "27"),
        words["model"]["real"]: (str(EVEN_HZ), str(EDGE_HZ), "90", "100"),
        words["model"]["corner"]: (f"16{mark}4", f"18{mark}5"),
    }
    for text, wanted in stated.items():
        for figure in wanted:
            assert figure in text, (figure, text)
