"""The bird that stands still (``hummingbird``): the engine against what the page says.

The hummingbird, the swan and the birds between them; the power of the air worked out by another way; the beats against measured birds;
twice as long asks twice the work; how near the line the swan is; the day's nectar; the refusals; the checks; and the figures the seven
languages name.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hover_flight, hummingbird_figures

pytestmark = pytest.mark.unit

PAGE = hover_flight.Bird()
SWAN = hover_flight.BIRDS["swan"]


def _longer(bird: hover_flight.Bird, times: float) -> hover_flight.Bird:
    return hover_flight.Bird(bird.mass_g * times**3, bird.span_cm * times, bird.width_cm * times)


def test_the_page_s_hummingbird_hangs_with_little_work_a_beat():
    f = hummingbird_figures(PAGE)
    assert (f"{f.beats_hz:.0f}", f"{f.work_j_kg:.1f}", f"{f.air_m_s:.1f}", f"{f.power_w_kg:.0f}") == (
        "25",
        "3.6",
        "1.6",
        "18",
    )
    assert f.verdict == "easy" and f"{f.power_w * 1000:.0f}" == "92"


def test_the_swan_asks_for_sixteen_times_as_much_a_beat_from_only_twice_the_power():
    small, big = hummingbird_figures(PAGE), hummingbird_figures(SWAN)
    assert big.verdict == "never"
    assert (f"{big.beats_hz:.1f}", f"{big.work_j_kg:.0f}", f"{big.power_w_kg:.0f}", f"{big.air_m_s:.1f}") == (
        "3.4",
        "58",
        "39",
        "3.3",
    )
    assert f"{big.power_w:.0f}" == "348"
    assert f"{big.power_w_kg / small.power_w_kg:.1f}" == "2.1"
    assert f"{small.beats_hz / big.beats_hz:.1f}" == "7.6"
    assert f"{big.work_j_kg / small.work_j_kg:.0f}" == "16"
    # With the beats measured on the hummingbird it would be twenty times.
    measured = small.power_w_kg / hover_flight.MUSCLE / 31.5
    assert f"{big.work_j_kg / measured:.0f}" == "20"


def test_the_birds_between_them_climb_step_by_step():
    works = {key: hummingbird_figures(bird) for key, bird in hover_flight.BIRDS.items()}
    assert [f"{f.work_j_kg:.0f}" for f in works.values()] == ["4", "7", "12", "25", "41", "58"]
    assert [f.verdict for f in works.values()] == ["easy", "easy", "easy", "edge", "edge", "never"]
    assert hover_flight.BIRDS["hummingbird"] == PAGE


def test_the_wings_areas_are_the_sources():
    # Pohly's data (one wing's, m²: the wing's length times its mean chord, so twice that) and Pennycuick and others 2013, table 1.
    for key, area in {
        "hummingbird": 2 * 9.41e-4,
        "giant": 2 * 55.9e-4,
        "starling": 0.0251,
        "mallard": 0.107,
        "goose": 0.333,
        "swan": 0.683,
    }.items():
        bird = hover_flight.BIRDS[key]
        assert bird.span_cm * bird.width_cm / 1e4 == pytest.approx(area, rel=0.003), key


def test_the_power_is_the_weight_carried_by_air_pushed_down():
    """The weight is the air's mass a second times its speed far below, twice that in the wings; the power is that air's energy."""
    f = hummingbird_figures(PAGE)
    air_kg_s = hover_flight.RHO * hover_flight.STROKE_RAD * 0.058**2 * f.air_m_s
    assert air_kg_s * 2 * f.air_m_s == pytest.approx(0.00503 * hover_flight.G, rel=1e-12)
    assert hover_flight.WAKE * air_kg_s * (2 * f.air_m_s) ** 2 / 2 == pytest.approx(f.power_w, rel=1e-12)


def test_the_beats_are_the_swan_s_and_too_few_for_hummingbirds():
    # Cruising swans (Pennycuick 2001).
    assert hummingbird_figures(SWAN).beats_hz == pytest.approx(3.38, rel=0.01)
    # Hovering hummingbirds (Pohly's data): the page's fifteen, measured 31.49; the giant, 15; the one ruby-throated, 52.
    small = hummingbird_figures(PAGE).beats_hz
    assert f"{small:.1f}" == "25.5" and small / 31.49 == pytest.approx(0.81, abs=0.005)
    assert f"{hummingbird_figures(hover_flight.BIRDS['giant']).beats_hz:.0f}" == "11"
    assert f"{hummingbird_figures(hover_flight.Bird(3.77, 9.0, 1.5)).beats_hz:.0f}" == "33"


def test_twice_as_long_is_twice_the_work_and_four_times_over_is_past_the_limit():
    birds = [_longer(PAGE, 2**n) for n in range(5)]
    works = [hummingbird_figures(bird) for bird in birds]
    for shorter, longer in itertools.pairwise(works):
        assert longer.work_j_kg == pytest.approx(2 * shorter.work_j_kg, rel=1e-12)
    assert [f.verdict for f in works] == ["easy", "easy", "easy", "edge", "never"]
    room = works[0].room
    largest = _longer(PAGE, room)
    assert f"{room:.1f}" == "12.6"
    assert f"{largest.mass_g / 1000:.0f}" == "10" and f"{largest.span_cm / 100:.1f}" == "1.5"
    assert hummingbird_figures(largest).work_j_kg == pytest.approx(hover_flight.LIMIT_J_KG, rel=1e-12)


def test_with_the_same_wings_the_weight_hardly_counts_for_a_kilogram_of_muscle():
    # The heavier bird needs more power for each kilogram, but it beats faster too: m^(1/2) against m^(3/8).
    light, heavy = (hummingbird_figures(replace(SWAN, mass_g=m)) for m in (4000.0, 8000.0))
    once, twice = light.work_j_kg, heavy.work_j_kg
    # The whole bird's beat costs more than twice as much; it has twice the muscle for it.
    assert heavy.power_w / heavy.beats_hz > 2 * light.power_w / light.beats_hz
    assert heavy.beats_hz > light.beats_hz
    assert twice / once == pytest.approx(2 ** (1 / 8), rel=1e-12)
    assert f"{100 * (twice / once - 1):.0f}" == "9"


def test_the_two_lines_and_how_near_the_swan_is_to_the_upper_one():
    assert (f"{hover_flight.DOVE_J_KG:.0f}", f"{hover_flight.LIMIT_J_KG:.0f}") == ("21", "45")
    work = hummingbird_figures(SWAN).work_j_kg
    # A quarter of the body flight muscle, not a fifth; an even smaller loss in the wake, 0.9 instead of 1.2; twice the beats.
    assert f"{work * hover_flight.MUSCLE / 0.25:.0f}" == "46"
    assert f"{work * 0.9 / hover_flight.WAKE:.0f}" == "43"
    assert f"{work / 2:.0f}" == "29"


def test_a_day_s_nectar_is_nearly_twice_the_bird():
    f = hummingbird_figures(PAGE)
    assert (f"{f.day_kj:.0f}", f"{f.nectar_g:.1f}", f"{f.nectar_share:.2f}") == ("36", "8.8", "1.75")
    # Its own weight would do of a nectar with 44 % sugar.
    assert f"{100 * hover_flight.NECTAR * (f.nectar_share or 0):.0f}" == "44"
    assert hummingbird_figures(replace(PAGE, mass_g=hover_flight.HUMMINGBIRD_G)).nectar_g is not None
    assert hummingbird_figures(replace(PAGE, mass_g=24.1)).nectar_g is None
    assert hummingbird_figures(SWAN).day_kj is None and hummingbird_figures(SWAN).nectar_share is None


def test_every_bird_of_the_sliders_stands_in_the_chart():
    for mass in hover_flight.MASS_G:
        for span in hover_flight.SPAN_CM:
            for width in hover_flight.WIDTH_CM:
                assert 1 < hummingbird_figures(hover_flight.Bird(mass, span, width)).work_j_kg < 100


@pytest.mark.parametrize(
    "change",
    [
        {"mass_g": 1.9},
        {"mass_g": 25_001.0},
        {"mass_g": math.nan},
        {"span_cm": 7.9},
        {"span_cm": 301.0},
        {"width_cm": 0.5},
        {"width_cm": math.inf},
    ],
)
def test_what_is_no_bird_is_refused(change: dict[str, float]):
    with pytest.raises(ValueError, match=r"kg|cm"):
        hover_flight.Bird(**change)


def test_the_checks_hold_and_read_as_their_words_say():
    rows = {r.key: r for r in results("hummingbird")}
    assert list(rows) == ["swan", "power", "limit", "twice", "day"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['day'].measured:.1f}" == "32.4"
    assert f"{1000 * rows['power'].expected:.0f}" == "92"


def test_every_language_names_the_page_s_figures():
    folder = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hummingbird"
    paths = sorted(folder.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        words = json.loads(path.read_text(encoding="utf8"))["experiments"]["hummingbird"]
        comma = path.stem in ("es", "fr", "it", "hu")
        for key, figures in {
            ("sweet", "answer"): ("2.1", "7.6", "16", "58", "45"),
            ("sweet", "longer"): ("12.6", "10", "1.5"),
            ("sweet", "near"): ("46", "43", "29"),
            ("sweet", "nectar"): ("36", "8.8", "1.75"),
            ("model", "beats_numbers"): ("31.5", "25.5", "3.38", "3.37", "52", "33"),
            ("model", "work_numbers"): ("45", "206", "9.8", "21"),
        }.items():
            text = words[key[0]][key[1]].replace("\u00a0", " ").replace("\u202f", " ")
            for figure in figures:
                assert (figure.replace(".", ",") if comma else figure) in text, f"{path.stem} {key} {figure}"
