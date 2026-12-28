"""The float that reads the sugar (the page ``hydrometer``): the figures its texts state, the marks and the float against ways of their
own, the tables between their rows, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import hydrometer as checks
from staunlabor.domain.experiments import hydrometer as engine
from staunlabor.domain.experiments.hydrometer import Dip, apparent, figures, mark_mm, oechsle

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hydrometer"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Dip()


def _text(code: str = "de-CH") -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"][
        "hydrometer"
    ]


def test_the_page_starts_with_180_grams_a_stem_of_6_mm_and_20_degrees():
    assert astuple(PAGE) == (180.0, 6.0, 20.0)
    f = figures(PAGE)
    assert f"{f.reads:.1f} {f.risen_mm:.0f} {f.sugar_read:.0f}" == "79.0 104 180"
    assert f"{engine.MASS_G / engine.WATER:.1f} {f.displaced_cm3:.1f}" == "40.1 37.1"
    assert f"{engine.MASS_G / engine.WATER - f.displaced_cm3:.1f}" == "2.9"
    # "not quite 8 % denser", and in water at 20 °C the naught stands at the surface.
    assert 0.078 < f.density / engine.WATER - 1 < 0.08
    assert f.water_reads == f.water_mm == f.body_out_mm == 0


def test_the_float_displaces_its_own_weight_wherever_it_stands():
    for sugar in (120.0, 180.0, 300.0):
        for stem in (4.0, 6.0, 10.0):
            for celsius in (10.0, 20.0, 30.0):
                f = figures(Dip(sugar, stem, celsius))
                area, body = math.pi * stem**2 / 4, math.pi * engine.BODY_MM**2 / 4
                stem_in = max(0.0, engine.SCALE_MM - f.risen_mm)
                under = area * stem_in + body * (f.body_mm - f.body_out_mm)
                shown = engine.WATER * (1 + f.reads / 1000)
                assert under / 1000 * shown == pytest.approx(engine.MASS_G, rel=1e-9)
                assert f.on_scale == (f.risen_mm <= engine.SCALE_MM)


def test_the_marks_crowd_together_downwards():
    assert f"{mark_mm(6, 0.5) - mark_mm(6, -0.5):.2f} {mark_mm(6, 130.5) - mark_mm(6, 129.5):.2f}" == "1.42 1.11"
    for d in (PAGE, Dip(250.0, 8.0, 25.0)):
        n = figures(d).reads
        slope = (mark_mm(d.stem_mm, n + 0.01) - mark_mm(d.stem_mm, n - 0.01)) / 0.02
        assert figures(d).degree_mm == pytest.approx(slope, rel=1e-6)
    # Half as thick, four times as wide.
    assert mark_mm(4, 50) == pytest.approx(4 * mark_mm(8, 50), rel=1e-12)


def test_how_far_the_scales_reach():
    assert {stem: math.floor(figures(Dip(stem_mm=stem)).last_oe) for stem in (4.0, 6.0, 8.0)} == {
        4.0: 56,
        6.0: 136,
        8.0: 140,
    }
    assert mark_mm(6, figures(PAGE).last_oe) == pytest.approx(engine.SCALE_MM)
    assert not figures(replace(PAGE, stem_mm=4.0)).on_scale and figures(Dip(120.0, 4.0)).on_scale
    # With 6 mm no juice of the page's leaves the scale.
    assert figures(Dip(300.0, 6.0, 10.0)).on_scale


def test_the_other_tables():
    # The row for 19.2 °Brix: 79.4 in the Swiss ordinance, 80.2 on the page.
    assert f"{figures(Dip(182.9)).oechsle:.1f}" == "80.2"
    # 1084 g a litre is 84 where the grams above 1000 are counted: almost two degrees less.
    assert 84 - oechsle(1.084) == pytest.approx(-1.95, abs=0.01)
    assert f"{1000 * engine.WATER:.0f}" == "998"
    # The rows between the engine's own, (density, sugar, alcohol).
    for density, sugar, alcohol in (
        (1.0577, 130.6, 7.76),
        (1.0707, 163.8, 9.73),
        (1.0931, 220.5, 13.10),
        (1.1214, 290.9, 17.29),
    ):
        f = figures(Dip(sugar_g_l=sugar))
        assert f.density == pytest.approx(density, abs=1e-4) and f.alcohol == pytest.approx(alcohol, abs=0.02)


def test_a_warm_juice_reads_too_little():
    f = figures(replace(PAGE, celsius=30.0))
    assert f"{f.reads:.1f} {f.oechsle:.1f} {f.sugar_read:.0f}" == "75.6 79.0 171"
    assert f.water_reads < 0 < figures(replace(PAGE, celsius=10.0)).water_reads
    assert figures(replace(PAGE, celsius=10.0)).reads > f.oechsle
    # The table's rows between the engine's own: (°C, the density read, the correction), below 20 °C to be taken off.
    for celsius, reads, c in (
        (12, 1.08, -2.21),
        (17, 1.07, -0.86),
        (22, 1.08, 0.64),
        (27, 1.12, 2.74),
        (28, 1.05, 2.39),
    ):
        assert apparent(reads + c / 1000, celsius) == pytest.approx(reads, abs=6e-5)
    # Eight steps are enough: one more changes nothing.
    shown = apparent(1.12, 30.0)
    assert apparent(1.12, 20.0) == 1.12 and shown == pytest.approx(1.12 - 0.00402, abs=1e-4)


def test_the_rim_of_liquid_that_is_left_out():
    # π·d·σ with water's 0.072 N/m, as grams, over the stem's cross-section: about 5 mm.
    grams = 1000 * math.pi * 0.006 * 0.072 / 9.80665
    assert 10 * grams / (math.pi * 0.6**2 / 4) / engine.WATER == pytest.approx(5, abs=0.15)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"sugar_g_l": 119.9}, "sugar_g_l must be 120 to 300"),
        ({"sugar_g_l": math.nan}, "sugar_g_l must be 120 to 300"),
        ({"stem_mm": 3.9}, "stem_mm must be 4 to 10"),
        ({"stem_mm": 10.1}, "stem_mm must be 4 to 10"),
        ({"celsius": 9.0}, "celsius must be 10 to 30"),
        ({"celsius": math.inf}, "celsius must be 10 to 30"),
    ],
)
def test_it_refuses_what_its_tables_do_not_hold(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_what_the_check_cases_say_in_words():
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    said = {c.key: c.measured() for c in checks.CASES}
    assert f"{said['swiss']:.1f} {said['alcohol']:.1f} {said['warm']:.2f}" == "80.2 10.8 2.40"
    assert f"{said['rise']:.1f} {said['thin']:.2f} {said['thin']:.3f}" == "109.5 0.68 0.679"
    assert f"{figures(Dip(182.5)).oechsle:.1f}" == "80.0"
    warm = figures(Dip(193.4, 6.0, 27.0))
    assert f"{engine.WATER * (1 + warm.reads / 1000):.3f}" == "1.080"
    # The steps by hand.
    assert f"{40 / 0.998203:.3f} {40 / 1.0818:.3f} {40 / 0.998203 - 40 / 1.0818:.3f}" == "40.072 36.975 3.097"
    assert f"{math.pi * 0.6**2 / 4:.4f} {math.pi * 0.4**2 / 4:.5f}" == "0.2827 0.12566"
    assert f"{40 * 0.998203 / (1000 * 0.12566 * 1.0818**2):.4f}" == "0.2715"


@pytest.mark.parametrize("code", CODES)
def test_every_language_has_the_same_figures(code: str):
    text = _text(code)
    comma = code in ("es", "fr", "it", "hu")
    said = {
        ("model", "float"): ("40.1", "37.1", "180"),
        ("model", "rise"): ("2.9", "104"),
        ("model", "degrees"): ("79",),
        # The wine ordinance (SR 916.140), article 21 and annex 2, as of 1 January 2026.
        ("model", "harvest"): ("15.8", "17.0", "64.5", "69.7"),
        ("computed", "table"): ("79.4", "80.2", "998"),
        ("computed", "warm"): ("75.6", "79.0", "171"),
        ("computed", "left_out"): ("0.072", "5 mm"),
        ("sweet", "degree"): ("1.42", "1.11", "130"),
        ("sweet", "set"): ("56", "136"),
    }
    for (part, key), numbers in said.items():
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text[part][key], (code, part, key, number)
