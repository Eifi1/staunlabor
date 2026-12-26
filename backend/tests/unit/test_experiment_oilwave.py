"""Oil calms the waves: every figure the page's prose states, the waves without a film, the film that is best and the one that does
not stretch, the thin layer below, and what the engine refuses."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import oilwave as checks
from staunlabor.domain.experiments import oil_on_waves as e

PAGE = e.Setup()
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/oilwave"


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_pages_waves_die_23_times_as_fast_under_the_film() -> None:
    shown = e.figures(PAGE)
    assert shown.times == pytest.approx(23, abs=0.05)
    assert shown.clean_half_s == pytest.approx(88, abs=0.3)
    assert shown.oil_half_s == pytest.approx(3.8, abs=0.05)
    assert shown.clean_run_m == pytest.approx(18.6, abs=0.05)
    assert shown.oil_run_m == pytest.approx(0.81, abs=0.005)
    assert shown.layer_mm == pytest.approx(0.28, abs=0.005)
    assert shown.hz == pytest.approx(4, abs=0.02)


def test_the_height_halves_in_the_time_the_figures_give() -> None:
    shown = e.figures(PAGE)
    assert e.moment(PAGE, shown.oil_half_s).oiled == pytest.approx(0.5)
    assert e.moment(PAGE, 0.0) == e.Moment(1.0, 1.0)
    end = e.moment(PAGE, e.END_S)
    assert end.clean == pytest.approx(0.79, abs=0.005)
    assert end.oiled < 0.01


def test_without_a_film_both_waters_are_alike() -> None:
    for wave_cm in (2.0, 10.0, 60.0):
        bare = e.Setup(wave_cm, 0.0)
        assert e.figures(bare).times == 1.0
        assert e.figures(bare).most_cm is None
        now = e.moment(bare, 17.0)
        assert now.clean == now.oiled
        clean, oiled = e.drift(bare, 0.2, 0.7)
        assert clean == pytest.approx(oiled)


def test_waves_half_as_long_die_four_times_as_fast_on_clean_water() -> None:
    assert e.figures(PAGE).clean_half_s / e.figures(replace(PAGE, wave_cm=5.0)).clean_half_s == pytest.approx(4)


def test_the_swell_hardly_notices_the_film() -> None:
    shown = e.figures(PAGE)
    assert shown.swell_times == pytest.approx(1.04, abs=0.005)
    assert shown.swell_half_h == pytest.approx(21, abs=0.05)
    assert e.figures(replace(PAGE, film_mn_m=0.0)).swell_half_h == pytest.approx(22, abs=0.06)
    # A swell of 3 m comes once in 1.4 s, by gravity alone; the short waves four times a second.
    assert math.sqrt(2 * math.pi * e.SWELL_M / 9.81) == pytest.approx(1.4, abs=0.02)


def test_the_stiffest_film_is_not_the_best() -> None:
    shown = e.figures(PAGE)
    assert shown.best_mn_m == pytest.approx(44.5, abs=0.05)
    assert shown.best_times == pytest.approx(28, abs=0.3)
    assert shown.stiff_times == pytest.approx(14, abs=0.2)
    assert shown.best_times / shown.stiff_times == pytest.approx(2, abs=0.01)
    # No other stiffness does better, and a film far stiffer than any slides back to half of it.
    assert max(e.times_faster(film / 10, 10.0) for film in range(3000)) <= shown.best_times
    assert e.times_faster(1e7, 10.0) == pytest.approx(shown.stiff_times, rel=1e-3)
    # The longer the waves, the stiffer the best film.
    best = [e.figures(replace(PAGE, wave_cm=wave)).best_mn_m for wave in (2.0, 5.0, 10.0, 30.0, 60.0)]
    assert best == sorted(best)


def test_at_the_best_stiffness_the_surface_swings_as_wide_and_a_quarter_late() -> None:
    film = replace(PAGE, film_mn_m=44.5)
    turns = [2 * math.pi * k / 360 for k in range(360)]
    swings = [e.drift(film, 0.0, turn)[1] for turn in turns]
    assert max(swings) == pytest.approx(1, abs=0.03)
    # Clean water is furthest to the right at 0; the film's surface a quarter of a turn before or after it.
    assert abs(math.degrees(turns[swings.index(max(swings))]) - 270) < 3


def test_every_film_has_its_waves() -> None:
    shown = e.figures(PAGE)
    assert shown.most_cm == pytest.approx(8.8, abs=0.05)
    assert shown.most_hz == pytest.approx(4.30, abs=0.005)
    assert shown.most_times == pytest.approx(24, abs=0.05)
    assert max(e.times_faster(30.0, cm / 10) for cm in range(10, 3001)) <= shown.most_times + 1e-9
    assert e.times_faster(30.0, 60.0) == pytest.approx(1.7, abs=0.02)
    assert e.times_faster(30.0, 300.0) == pytest.approx(1.04, abs=0.005)
    # A film too weak has its waves below the chart's end.
    assert e.figures(replace(PAGE, film_mn_m=1.0)).most_cm is None


def test_the_chart_holds_every_film_of_the_slider() -> None:
    films = [film / 2 for film in range(101)]
    waves = [math.exp(k / 60 * math.log(300)) for k in range(61)]
    assert all(1 <= e.times_faster(film, wave) < 40 for film in films for wave in waves)


def test_the_water_rubs_only_in_the_thin_layer() -> None:
    layer = e.figures(PAGE).layer_mm
    held = [
        max(abs(e.drift(PAGE, mm, k / 10)[1] - e.drift(PAGE, mm, k / 10)[0]) for k in range(63))
        for mm in (0, layer, 1.5)
    ]
    assert held[1] / held[0] == pytest.approx(math.exp(-1), abs=0.01)
    assert held[2] < 0.01
    # The arrows stay within their columns: 74 of the drawing's units at 52 to one.
    for wave_cm in (2.0, 10.0, 60.0):
        for film in range(51):
            top = [e.drift(e.Setup(wave_cm, film), mm / 10, k / 10)[1] for mm in range(16) for k in range(63)]
            assert max(map(abs, top)) * 52 <= 74


def test_the_formula_is_close_to_the_full_equations() -> None:
    off = [abs(e.figures(e.Setup(cm / 10)).oil_half_s / checks._full_half_s(cm / 1000) - 1) for cm in range(20, 601, 5)]
    assert max(off) < 0.022
    assert abs(e.figures(PAGE).oil_half_s / checks._full_half_s(0.1) - 1) == pytest.approx(0.004, abs=0.0005)
    assert checks._full_half_s(0.1) == pytest.approx(3.83, abs=0.005)
    assert checks._full_half_s(3.0) / 3600 == pytest.approx(21.0, abs=0.05)


def test_the_clean_waves_by_the_loss_per_metre() -> None:
    assert checks._clean_half_s() == pytest.approx(87.8, abs=0.05)
    k = 2 * math.pi / 0.1
    assert (checks._beat(1.0001 * k) - checks._beat(0.9999 * k)) / (0.0002 * k) == pytest.approx(0.212, abs=0.0005)


def test_what_the_page_tells_of_others_stands_in_the_sources() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for said in (
        "0.03 N m−1",
        "3.77 Hz",
        "about 11 cm",
        "3.2 and 16 Hz",
        "about 40 to 60%",
        "the swell continued",
        "6 m s−1",
    ):
        assert said in quotes
    square_metres = 2420 * 0.9144**2  # half an acre, a yard being 0.9144 m
    assert square_metres == pytest.approx(2000, rel=0.02)


@pytest.mark.parametrize("change", [{"wave_cm": 1.9}, {"wave_cm": 61.0}, {"wave_cm": math.nan}])
def test_waves_outside_the_slider_are_refused(change) -> None:
    with pytest.raises(ValueError, match="2 to 60 cm long"):
        replace(PAGE, **change)


def test_other_values_outside_are_refused() -> None:
    for film in (-1.0, 51.0, math.inf):
        with pytest.raises(ValueError, match="0 to 50 mN/m"):
            replace(PAGE, film_mn_m=film)
    for at in (-0.1, 30.1):
        with pytest.raises(ValueError, match="30 s shown"):
            e.moment(PAGE, at)


def test_the_words_carry_the_figures_in_every_language() -> None:
    files = sorted(LOCALES.glob("*.json"))
    assert len(files) == 7
    for file in files:
        words = json.loads(file.read_text(encoding="utf-8"))["experiments"]["oilwave"]
        comma = file.stem in ("es", "fr", "it", "hu")
        said = {
            words["model"]["clean_intro"]: ("88",),
            words["model"]["film"]: ("23", "3.8"),
            words["model"]["film_rub"]: ("0.28",),
            words["model"]["swell"]: ("3", "4", "21"),
            words["model"]["wind"]: ("6",),
            words["model"]["real"]: ("3.2", "16", "40", "60"),
            words["computed"]["near"]: ("0.4", "2.2"),
            words["sweet"]["stiff"]: ("14", "44.5", "28"),
            words["sweet"]["long"]: ("8.8", "24", "1.7", "1.04"),
            words["play"]["swell_note"]: ("22",),
        }
        for text, figures in said.items():
            for figure in figures:
                assert (figure.replace(".", ",") if comma else figure) in text, (file.stem, figure)
