"""Trapped electrons (``flashmemory``): every figure its page states, the wall's current against the sources' limits, and what
the engine refuses."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flash_memory as e

PAGE = e.Cell()
DAY_S = 86400.0
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/flashmemory/de-CH.json"

#: Readings the page quotes and does not compute: US patent 8 163 626 (100 electrons at 30 nm, 1000 at 90 nm) and a thesis at Pavia,
#: arXiv:1810.10528 (200 at 20 nm); Spinelli et al., Computers 6 (2017) 16 (walls of 7 to 8 nm); Wikipedia, "Floating-gate MOSFET"
#: ("typically longer than 10 years in modern devices") and "Flash memory" (the field; the study of 2015: "1 year at room temperature").
QUOTED = {
    "computed.chosen": ("Ein Patent nennt ungefähr 100 und 1000", "für 20 nm rund 200"),
    "play.wall_hint": ("7 bis 8 nm",),
    "sweet.real": (
        "rund 10 Millionen Volt pro Zentimeter",
        "Wikipedia nennt für solche Zellen meist mehr als 10 Jahre",
        "Untersuchung von 2015",
        "typisch 1 Jahr bei Raumtemperatur",
    ),
}


def _near(value: float, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert round(value, digits) == stated


def test_the_pages_cell_is_written_in_a_quarter_of_a_millisecond_and_keeps_every_electron() -> None:
    shown = e.figures(PAGE)
    assert shown.electrons == 110
    _near(1000 * shown.write_s, 0.26, 2)
    _near(1e6 * shown.erase_s, 2.6, 1)
    assert shown.kept == 110
    # The page's clock ends after a thousand years: none has left.
    assert shown.out_s > 1e9 * 1000 * e.YEAR_S


def test_the_same_wall_lets_one_in_at_once_and_none_out() -> None:
    shown = e.figures(PAGE)
    _near(1e9 * shown.in_s, 95, 0)
    _near(shown.out_s / e.YEAR_S / 1e12, 5.5, 1)
    _near(shown.write_v, 9.6, 1)
    _near(shown.rest_v, 1.8, 1)
    # A fifth of the voltage, a number with 27 noughts between the waits.
    _near(shown.write_v / shown.rest_v, 5.3, 1)
    assert 1e27 < shown.out_s / shown.in_s < 2e27
    # The glass has some ten million volts a centimetre to stand while it is written.
    assert 1e7 < shown.write_v / 8e-7 < 1.25e7


def test_with_four_bits_four_missing_electrons_are_misread() -> None:
    steps = [e.figures(replace(PAGE, bits=bits)).step_electrons for bits in (1, 2, 3, 4)]
    assert [round(step, 1) for step in steps] == [110.0, 36.7, 15.7, 7.3]
    _near(steps[3] / 2, 3.7, 1)
    _near(e.figures(PAGE).shift_mv, 27, 0)


def test_a_thin_wall_forgets() -> None:
    thin = e.figures(replace(PAGE, wall_nm=4.5))
    _near(thin.out_s / DAY_S, 2.9, 1)
    _near(thin.misread_s / DAY_S, 109, 0)
    assert thin.kept == 43
    middling = e.figures(replace(PAGE, wall_nm=5.0))
    assert middling.kept == 104
    _near(middling.misread_s / e.YEAR_S, 56, 0)
    # At 5 nm four bits are misread within ten years, two are not.
    _near(e.figures(replace(PAGE, wall_nm=5.0, bits=4)).misread_s / e.YEAR_S, 5.8, 1)
    _near(e.figures(replace(PAGE, wall_nm=3.0)).misread_s, 0.8, 1)


def test_four_volts_less_cost_fifty_thousand_times_as_long() -> None:
    _near(e.figures(replace(PAGE, volts=12.0)).write_s, 13, 0)
    assert 50_000 < e.figures(replace(PAGE, volts=12.0)).write_s / e.figures(PAGE).write_s < 52_000


def test_the_electrons_go_with_the_islands_area() -> None:
    held = {size: e.figures(replace(PAGE, size_nm=size)).electrons for size in (20.0, 30.0, 45.0, 90.0)}
    assert held == {20.0: 49, 30.0: 110, 45.0: 247, 90.0: 988}


def test_the_wall_takes_six_tenths_of_the_plates_voltage() -> None:
    _near(e.figures(PAGE).write_v / PAGE.volts, 0.6, 2)


def test_the_two_shapes_of_the_barrier_join_where_the_voltage_is_the_barrier() -> None:
    below, above = (e.wait_s(8.0, 30.0, e.BARRIER_EV * part) for part in (1 - 1e-9, 1 + 1e-9))
    assert below == pytest.approx(above, rel=1e-3)
    # Above it, Fowler and Nordheim's formula alone: a straight line of ln(J/E²) over 1/E, 239 MV/cm steep.
    fields = (6e8, 1.2e9)
    logs = [math.log(1 / e.wait_s(8.0, 30.0, field * 8e-9) / field**2) for field in fields]
    steep = (logs[1] - logs[0]) / (1 / fields[0] - 1 / fields[1])
    _near(steep / 1e8, 239, 0)


def test_the_wait_falls_with_the_voltage_and_grows_with_the_wall() -> None:
    waits = [e.wait_s(8.0, 30.0, volts / 10) for volts in range(1, 140)]
    assert waits == sorted(waits, reverse=True)
    walls = [e.wait_s(wall / 10, 30.0, 1.8) for wall in range(30, 101)]
    assert walls == sorted(walls)


def test_an_interrupted_run_goes_on_where_it_stood() -> None:
    whole = e.crossings(PAGE, "write", 0)
    rest = e.crossings(PAGE, "write", 60)
    assert len(whole) == 110 and len(rest) == 50
    assert whole[59] + rest[-1] == pytest.approx(whole[-1], rel=1e-9)
    assert e.crossings(PAGE, "write", 110) == () and e.crossings(PAGE, "rest", 0) == ()


def test_every_setting_can_be_worked_out() -> None:
    for wall in (3.0, 4.5, 8.0, 10.0):
        for size in e.SIZE_NM:
            for volts in e.VOLTS:
                for bits in (1, 2, 3, 4):
                    shown = e.figures(e.Cell(wall, size, volts, bits))
                    assert 0 < shown.in_s <= shown.write_s < 3600
                    assert 0 < shown.erase_s < shown.write_s
                    assert 0 < shown.out_s <= shown.misread_s < math.inf


def test_what_makes_no_sense_is_refused() -> None:
    for wall in (2.9, 10.1, math.nan):
        with pytest.raises(ValueError, match="3 to 10 nm"):
            e.Cell(wall_nm=wall)
    for size in (19.0, 91.0, math.nan):
        with pytest.raises(ValueError, match="20 to 90 nm"):
            e.Cell(size_nm=size)
    for volts in (11.9, 20.1, math.inf):
        with pytest.raises(ValueError, match="12 to 20 V"):
            e.Cell(volts=volts)
    for bits in (0, 5):
        with pytest.raises(ValueError, match="1 to 4 bits"):
            e.Cell(bits=bits)
    for volts in (0.0, math.nan):
        with pytest.raises(ValueError, match="above naught"):
            e.wait_s(8.0, 30.0, volts)
    for start in (-1, 111):
        with pytest.raises(ValueError, match="0 to 110 electrons"):
            e.crossings(PAGE, "rest", start)
    with pytest.raises(ValueError, match="written, left at rest or erased"):
        e.crossings(PAGE, "read", 0)  # type: ignore[arg-type]


def test_the_sentences_quote_the_readings_as_the_sources_have_them() -> None:
    words = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["flashmemory"]
    for key, readings in QUOTED.items():
        text = words
        for part in key.split("."):
            text = text[part]
        for reading in readings:
            assert reading in text.replace("\u00a0", " "), (key, reading)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("flashmemory")}
    assert list(found) == ["shift", "levels", "patent", "thinnest", "into", "out"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    _near(found["shift"].expected, 27.3, 1)
    _near(found["levels"].expected, 7.33, 2)
    _near(found["patent"].measured, 988, 0)
    _near(found["thinnest"].measured, 4.57, 2)
    _near(found["into"].expected, 94.6, 1)
    _near(found["out"].expected / 1e20, 1.73, 2)


def test_a_photograph_of_three_megabytes_needs_twelve_million_cells_of_two_bits() -> None:
    assert 3_000_000 * 8 / PAGE.bits == 12_000_000
    # The page's thousand years at 4.5 nm leave nothing.
    thin = replace(PAGE, wall_nm=4.5)
    assert e.crossings(thin, "rest", 110)[-1] < 1000 * e.YEAR_S
