"""The bicycle pump gets warm: the page's figures, the two strokes, the tyre as a sum of strokes, the ends, the checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import adiabatic_pump as engine

PAGE = engine.Rig()
ATM = engine.OUTSIDE_PA / 1e5


def _at(**part) -> engine.BicyclepumpFigures:
    return engine.figures(replace(PAGE, **part))


def _torus_l(width_mm: float) -> float:
    """The air of a tyre on a 622 mm rim, a ring of round section (ISO 5775: section width and rim diameter)."""
    return math.pi * (622 + width_mm) * math.pi * width_mm**2 / 4 / 1e6


def test_the_page_starts_at_236_degrees():
    shown = _at()
    assert round(shown.stroke_cm3) == 147
    assert round(shown.hot_c) == 236 and round(shown.hot_c + 273.15) == 510
    assert round(shown.force_n) == 295 and round(shown.force_n / 9.81) == 30
    assert f"{shown.quick_j:.1f}" == "38.5" and f"{shown.slow_j:.1f}" == "28.9"
    assert round(100 * (shown.quick_j / shown.slow_j - 1)) == 34
    assert math.ceil(shown.strokes) == 53
    assert round(shown.total_j) == 1225 and f"{shown.total_j / 1000:.2f}" == "1.23" and round(shown.metal_k) == 14
    # Seven times the outside pressure, absolute.
    assert f"{1 + 6 / ATM:.1f}" == "6.9"
    assert round(100 * shown.opens) == 75 and round(100 * _at(manner="slow").opens) == 86


def test_the_heat_hangs_on_the_pressure_alone():
    assert [round(_at(bar=bar).hot_c) for bar in (0.5, 1, 2, 3, 12)] == [56, 84, 127, 161, 335]
    for part in ({"tyre_l": 6.0}, {"bore_mm": 15.0}, {"stroke_cm": 60.0}):
        assert _at(**part).hot_c == _at().hot_c
    assert _at(manner="slow").hot_c == pytest.approx(20, abs=1e-9)
    # The narrow pump: the same heat, half the push, many more strokes, the same work in all.
    narrow = _at(bore_mm=18.0, stroke_cm=15.0)
    assert round(narrow.force_n) == 153 and math.ceil(narrow.strokes) == 202
    assert narrow.total_j == pytest.approx(_at().total_j)


def test_the_metal_is_five_hundred_times_the_air():
    shown = _at()
    moles = engine.OUTSIDE_PA * shown.stroke_cm3 * 1e-6 / (8.314 * engine.ROOM_K)
    assert f"{moles * 28.96:.2f}" == "0.18"
    air_j_k = 3.5 * 8.314 * moles
    assert round(engine.METAL_KG * engine.ALUMINIUM_J_KG_K / air_j_k, -2) == 500


def test_the_tyres_volumes_are_rings():
    assert [f"{_torus_l(width):.1f}" for width in (28, 57)] == ["1.3", "5.4"]
    assert round(_at(bar=2, tyre_l=5.4).total_j) == 778


def test_a_tyre_that_kept_its_heat_and_one_ten_degrees_warm():
    assert f"{_at().kept_bar:.1f}" == "14.2" and f"{_at(bar=2).kept_bar:.1f}" == "3.6"
    assert f"{(6 + ATM) * 10 / engine.ROOM_K:.2f}" == "0.24"


@pytest.mark.parametrize("manner", engine.MANNERS)
def test_a_strokes_work_is_the_area_under_the_push(manner: str):
    rig = replace(PAGE, manner=manner)
    n = 40_000
    way_m = rig.stroke_cm / 100
    area = sum(engine.moment(rig, (k + 0.5) / n).force_n for k in range(n)) * way_m / n
    shown = engine.figures(rig)
    assert area == pytest.approx(shown.quick_j if manner == "quick" else shown.slow_j, rel=1e-6)


@pytest.mark.parametrize("manner", engine.MANNERS)
def test_the_whole_work_is_the_sum_of_the_strokes(manner: str):
    rig = replace(PAGE, manner=manner, bore_mm=15.0, stroke_cm=10.0)
    step = ATM * engine.figures(rig).stroke_cm3 / 1e3 / rig.tyre_l
    first = replace(rig, bar=1.0)
    count = round(5 / step)
    works = [engine.figures(replace(rig, bar=1 + (k + 0.5) * 5 / count)) for k in range(count)]
    summed = sum(w.quick_j if manner == "quick" else w.slow_j for w in works) * (5 / step) / count
    assert summed == pytest.approx(engine.total_j(rig) - engine.total_j(first), rel=1e-4)


def test_the_valve_opens_when_the_barrel_is_as_tight_as_the_tyre():
    opens = _at().opens
    before, after = engine.moment(PAGE, opens - 1e-6), engine.moment(PAGE, opens + 1e-6)
    assert not before.open and after.open
    assert before.bar == pytest.approx(6, abs=1e-3) and after.bar == pytest.approx(6)
    start = engine.moment(PAGE, 0.0)
    assert (start.bar, start.air_c, start.force_n) == (0, pytest.approx(20), 0)
    half = engine.moment(PAGE, 0.5)
    assert round(half.air_c) == 114 and f"{half.bar:.1f}" == "1.7"


@pytest.mark.parametrize(
    ("part", "message"),
    [
        ({"bar": 0.4}, "0.5 to 12 bar"),
        ({"bar": math.nan}, "0.5 to 12 bar"),
        ({"tyre_l": 6.1}, "0.5 to 6 litres"),
        ({"bore_mm": 14.0}, "15 to 40 mm"),
        ({"stroke_cm": 61.0}, "10 to 60 cm"),
        ({"manner": "idle"}, "quick or slow"),
    ],
)
def test_what_no_pump_is_gets_refused(part: dict, message: str):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **part)


@pytest.mark.parametrize("way", [-0.1, 1.1, math.nan])
def test_the_piston_stays_in_its_barrel(way: float):
    with pytest.raises(ValueError, match="from naught to one"):
        engine.moment(PAGE, way)


def test_the_checks_hold():
    rows = {row.key: row for row in results("bicyclepump")}
    assert list(rows) == ["sixth", "strokes", "kept", "work", "push"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['work'].measured:.1f}" == "19.3" and round(rows["push"].measured) == 118
    assert f"{rows['sixth'].setting['bar']:.1f}" == "11.4"
    assert f"{rows['strokes'].setting['tyre_l']:.2f}" == "1.77" and f"{2 * ATM:.2f}" == "2.03"
    assert f"{rows['kept'].measured:.3f}" == "4.656"
    # The steps of the derived cases: the whole work in p₀V₀, p₀V₀ itself, and the piston's area.
    assert f"{3.5 * 3 ** (2 / 7) - 2.5:.2f}" == "2.29" and f"{ATM * _at().stroke_cm3 / 10:.1f}" == "14.9"
    assert f"{_at().stroke_cm3 / PAGE.stroke_cm:.2f}" == "4.91"
