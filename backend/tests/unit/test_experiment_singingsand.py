"""The dune that hums: the engine, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import singingsand as checks
from staunlabor.domain.experiments import booming_dune as engine

PAGE = engine.Dune()


def _swing(dune: engine.Dune) -> float:
    """From the surface's lowest to its highest within two beats, in grain diameters."""
    heights = [engine.surface(dune, 2 * k / 6000 / engine.figures(dune).tone_hz) for k in range(6001)]
    return max(heights) - min(heights)


def test_the_page_s_grain_falls_99_times_a_second_and_the_slope_sings() -> None:
    f = engine.figures(PAGE)
    assert f.tone_hz == pytest.approx(99, abs=0.5)
    assert f.in_step
    # "about the G on a cello's second lowest string", a G2 of 98.0 Hz: within a quarter of a semitone.
    assert abs(12 * math.log2(f.tone_hz / 98.0)) < 0.25
    # "hundred times a second", slowed 150 times: two falls in three seconds.
    assert f.tone_hz / 150 == pytest.approx(0.66, abs=0.005)


def test_a_grain_four_times_as_wide_halves_the_tone() -> None:
    assert engine.beat(0.64) == pytest.approx(engine.beat(0.16) / 2)
    assert engine.beat(0.15) == pytest.approx(102, abs=0.5)
    assert engine.beat(0.35) == pytest.approx(67, abs=0.5)


def test_the_paper_s_table_comes_out_within_its_errors() -> None:
    for grain, predicted, measured, error in (
        (0.16, 100, 105, 10),
        (0.21, 87, 90, 10),
        (0.27, 77, 75, 10),
        (0.34, 68, 63, 5),
    ):
        assert engine.beat(grain) == pytest.approx(predicted, abs=1)
        assert abs(engine.beat(grain) - measured) <= error


def test_six_dunes_agree_with_the_grain_to_within_8_per_cent() -> None:
    assert len(engine.DUNES) == 6
    offs = [abs(engine.beat(grain) / tone - 1) for grain, tone in engine.DUNES]
    assert max(offs) == pytest.approx(0.078, abs=0.001)
    assert (min(d for d, _ in engine.DUNES), max(d for d, _ in engine.DUNES)) == (0.163, 0.34)
    assert (min(f for _, f in engine.DUNES), max(f for _, f in engine.DUNES)) == (63, 103)


def test_the_layer_account_agrees_at_nine_of_twelve_places_if_both_errors_are_added_up() -> None:
    assert len(engine.DUMONT) == 12
    agree = [abs(calculated - measured) <= a + b for calculated, a, measured, b in engine.DUMONT]
    assert sum(agree) == 9
    # Within the calculation's errors alone it is one fewer.
    assert sum(abs(calculated - measured) <= a for calculated, a, measured, _ in engine.DUMONT) == 8
    calculated = [row[0] for row in engine.DUMONT]
    measured = [row[2] for row in engine.DUMONT]
    assert (min(calculated), max(calculated)) == (60, 136)
    assert (min(measured), max(measured)) == (81, 92)
    assert (min(row[1] for row in engine.DUMONT), max(row[1] for row in engine.DUMONT)) == (18, 42)


def test_the_waveguide_formula_gives_the_table_s_tones() -> None:
    assert engine.layer_tone(1.7) == pytest.approx(105, abs=0.5)
    assert engine.layer_tone(3.4) == pytest.approx(engine.layer_tone(1.7) / 2)
    assert engine.layer_tone(1.0) == pytest.approx(179, abs=0.5)
    assert engine.layer_tone(4.0) == pytest.approx(45, abs=0.5)


def test_neither_account_knows_the_other_s_quantity() -> None:
    coarse, deep = engine.figures(replace(PAGE, grain_mm=0.34)), engine.figures(replace(PAGE, dry_m=3.0))
    page = engine.figures(PAGE)
    assert (coarse.layer_hz, deep.tone_hz) == (page.layer_hz, page.tone_hz)


def test_under_2_3_mm_the_page_s_layer_falls_out_of_step() -> None:
    f = engine.figures(PAGE)
    assert f.least_mm == pytest.approx(2.3, abs=0.05)
    assert f.least_mm / PAGE.grain_mm == pytest.approx(14.5, abs=0.05)
    assert f.surface_ms == pytest.approx(0.50, abs=0.005)
    assert f.grains == pytest.approx(31, abs=0.5)
    assert not engine.figures(replace(PAGE, flow_mm=2.3)).in_step
    assert engine.figures(replace(PAGE, flow_mm=2.4)).in_step


def test_every_grain_sings_in_a_thick_layer_and_none_in_the_thinnest() -> None:
    for grain in (0.15, 0.2, 0.25, 0.3, 0.35):
        assert engine.figures(replace(PAGE, grain_mm=grain, flow_mm=8.0)).in_step
        assert not engine.figures(replace(PAGE, grain_mm=grain, flow_mm=1.0)).in_step


def test_in_step_the_surface_swings_by_0_8_of_a_grain_and_out_of_step_by_a_33rd_of_that() -> None:
    together = _swing(PAGE)
    assert together == pytest.approx(6 * (1 - math.sqrt(3) / 2))
    assert together == pytest.approx(0.80, abs=0.005)
    assert 1000 * together * PAGE.grain_mm == pytest.approx(129, abs=0.5)
    assert together / _swing(replace(PAGE, flow_mm=2.0)) == pytest.approx(33, abs=1)
    # One layer: "13 per cent of a grain", the most the paper has.
    assert engine.lift(0.5) == pytest.approx(0.134, abs=0.0005)
    assert engine.lift(3.0) == 0


def test_out_of_step_the_small_rest_is_six_times_as_fast() -> None:
    thin = replace(PAGE, flow_mm=2.0)
    beat = 1 / engine.figures(thin).tone_hz
    for t in (0.0, 0.0013, 0.0041):
        assert engine.surface(thin, t + beat / 6) == pytest.approx(engine.surface(thin, t), abs=1e-9)


def test_the_mixed_sand_spreads_over_half_an_octave() -> None:
    mixed = replace(PAGE, sand="mixed")
    f = engine.figures(mixed)
    assert (f.low_hz, f.high_hz) == (pytest.approx(83, abs=0.5), pytest.approx(118, abs=0.5))
    assert f.high_hz / f.low_hz == pytest.approx(math.sqrt(2))
    sizes = engine.sizes(mixed)
    assert max(sizes) / min(sizes) == pytest.approx(2)
    assert sorted(engine.ORDER) == list(range(engine.LAYERS))
    # They start together, and the slowest and the fastest are half a beat apart after 14 ms.
    turned = engine.turns(mixed, 0.0145)
    assert max(turned) - min(turned) == pytest.approx(0.5, abs=0.005)
    assert engine.surface(mixed, 0.0) == 0


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_a_check_holds(case: checks.Case) -> None:
    expected, measured = case.expected(), case.measured()
    assert abs(measured - expected) <= case.tolerance * abs(expected)
    engine.Dune(**case.setting)  # type: ignore[arg-type]


@pytest.mark.parametrize(
    "change",
    [{"sand": "wet"}, {"grain_mm": 0.1}, {"flow_mm": 9.0}, {"dry_m": 0.5}, {"dry_m": math.nan}],
)
def test_it_refuses_what_it_cannot_know(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_readings_the_text_quotes_are_the_papers() -> None:
    assert (engine.DRY_MS, engine.BELOW_MS) == (230, 300)
    assert (min(row[3] for row in engine.DUMONT), max(row[3] for row in engine.DUMONT)) == (4, 10)
    assert "below 0.23 m/s" in checks.CASES[3].sources[0].quote
