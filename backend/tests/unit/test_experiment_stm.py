"""Feeling out atoms: every figure the page's words state, the control's law, and what the engine refuses."""

from __future__ import annotations

import math
import re
from dataclasses import replace

import pytest

from staunlabor.domain.checks.stm import CASES
from staunlabor.domain.experiments import scanning_tunnel as engine

PAGE = engine.Setup()


def touched_lines(gain: float) -> int:
    setup = replace(PAGE, gain=gain)
    return sum(engine.trace(setup, line).touches > 0 for line in range(engine.LINES))


def test_a_tenth_of_a_nanometre_costs_nine_tenths_of_the_current() -> None:
    assert engine.figures(PAGE).tenfold == pytest.approx(9.9, abs=0.05)
    assert engine.figures(replace(PAGE, wall_ev=4.0)).tenfold == pytest.approx(7.8, abs=0.05)
    assert engine.figures(replace(PAGE, wall_ev=6.0)).tenfold == pytest.approx(12.3, abs=0.05)
    ratio = engine.current_na(0.4, 5.0) / engine.current_na(0.5, 5.0)
    assert ratio == pytest.approx(engine.figures(PAGE).tenfold)


def test_the_wall_makes_kappa_ten_to_twelve_and_a_half() -> None:
    assert engine.kappa_per_nm(4.0) == pytest.approx(10.2, abs=0.05)
    assert engine.kappa_per_nm(5.0) == pytest.approx(11.5, abs=0.05)
    assert engine.kappa_per_nm(6.0) == pytest.approx(12.5, abs=0.05)


def test_one_nanoampere_flows_across_0_46_nm() -> None:
    gap = engine.set_gap_nm(PAGE)
    assert gap == pytest.approx(0.46, abs=0.005)
    assert engine.current_na(gap, 5.0) == pytest.approx(1.0)
    # Not two atoms' spacings wide.
    assert 1.7 < gap / engine.SPACING_NM < 2


def test_every_set_current_and_wall_leaves_a_gap_of_0_36_to_0_74_nm() -> None:
    gaps = [engine.set_gap_nm(engine.Setup(set_na=i, wall_ev=w)) for i in engine.SET_NA for w in engine.WALL_EV]
    assert min(gaps) == pytest.approx(0.36, abs=0.005)
    assert max(gaps) == pytest.approx(0.74, abs=0.005)


def test_a_picometre_changes_the_current_by_2_3_per_cent() -> None:
    assert engine.current_na(0.46, 5.0) / engine.current_na(0.461, 5.0) == pytest.approx(1.023, abs=5e-4)


def test_copper_as_its_cube_edge_makes_it() -> None:
    assert pytest.approx(0.256, abs=5e-4) == engine.SPACING_NM
    assert pytest.approx(0.209, abs=5e-4) == engine.LAYER_NM
    assert engine.SWELL_NM == 0.03
    assert engine.COLUMNS / engine.PER_NM == 3.2
    assert engine.LINES / engine.PER_NM == 2.4
    assert engine.COLUMNS * engine.LINES == 6912


def test_over_an_atom_flows_twice_the_current_of_a_hollow_and_119_times_a_layer_higher() -> None:
    shown = engine.figures(replace(PAGE, mode="height"))
    assert shown.atom_times == pytest.approx(1.99, abs=0.005)
    assert shown.layer_times == pytest.approx(119, abs=0.5)


def test_the_surface_swells_by_what_was_measured_and_steps_by_a_layer() -> None:
    row = engine.SPACING_NM * math.sqrt(3) / 2
    atom = engine.height_nm(0.0, 2 * row)
    hollow = engine.height_nm(engine.SPACING_NM / 2, 2 * row + engine.SPACING_NM / (2 * math.sqrt(3)))
    assert atom - hollow == pytest.approx(engine.SWELL_NM, abs=1e-3)
    # An atom of the upper layer stands over a hollow of the lower one.
    above = engine.height_nm(11.5 * engine.SPACING_NM, engine.SPACING_NM / (2 * math.sqrt(3)))
    assert above - atom == pytest.approx(engine.LAYER_NM, abs=1e-3)


def test_the_missing_atom_is_a_dip_of_a_tenth_of_a_nanometre() -> None:
    column, row = engine.HOLE
    x, y = (column + row / 2) * engine.SPACING_NM, row * engine.SPACING_NM * math.sqrt(3) / 2
    assert engine.height_nm(x, y) == pytest.approx(engine.SWELL_NM - engine.HOLE_NM, abs=1e-3)
    # The page starts on the line through it.
    assert PAGE.line / engine.PER_NM == pytest.approx(y, abs=0.5 / engine.PER_NM)


def test_a_steady_current_makes_the_needle_follow_the_surface() -> None:
    along = engine.trace(PAGE, PAGE.line)
    gap = engine.set_gap_nm(PAGE)
    late = zip(along.needle_nm[20:], along.surface_nm[20:], strict=True)
    assert max(abs(z - s - gap) for z, s in late) < 0.06
    assert engine.figures(PAGE).off_nm == pytest.approx(0.015, abs=5e-4)


def test_what_is_left_of_a_difference_shrinks_by_the_same_share_at_every_correction() -> None:
    gap = engine.set_gap_nm(PAGE)
    double = 2 * engine.kappa_per_nm(5.0)
    for gain in (0.3, 1.5, 2.1):
        off = 0.01
        for n in range(1, 6):
            off += gain * math.log(engine.current_na(gap + off, 5.0) / PAGE.set_na) / double
            assert off == pytest.approx(0.01 * (1 - gain) ** n)


def test_the_control_needs_four_corrections_at_a_half_and_never_settles_from_two_on() -> None:
    settle = {g: engine.settle_steps(g) for g in (0.05, 0.3, 0.5, 0.9, 1.0, 1.1, 1.5, 1.8, 1.95, 2.0, 2.2)}
    assert settle == {
        0.05: 45,
        0.3: 7,
        0.5: 4,
        0.9: 1,
        1.0: 1,
        1.1: 1,
        1.5: 4,
        1.8: 11,
        1.95: 45,
        2.0: None,
        2.2: None,
    }


def test_too_timid_smears_and_too_eager_hits() -> None:
    off = {g: engine.figures(replace(PAGE, gain=g)).off_nm or 0.0 for g in (0.05, 0.5, 1.0, 1.95, 2.0)}
    assert off[0.05] == pytest.approx(0.062, abs=5e-4)
    assert off[1.0] == pytest.approx(0.009, abs=5e-4)
    assert off[2.0] == pytest.approx(0.1, abs=5e-3)
    assert off[1.0] < off[0.5] < off[1.95] < off[0.05]
    assert touched_lines(1.95) == touched_lines(2.0) == 0
    assert touched_lines(2.1) == touched_lines(2.2) == engine.LINES


def test_up_to_a_share_of_two_the_needle_never_hits_whatever_is_set() -> None:
    for set_na in engine.SET_NA:
        for wall_ev in engine.WALL_EV:
            for gain in (0.05, 1.0, 2.0):
                setup = engine.Setup("current", set_na, wall_ev, gain)
                assert all(engine.trace(setup, line).touches == 0 for line in range(0, engine.LINES, 9))


def test_at_constant_height_the_needle_keeps_its_height_and_never_hits_here() -> None:
    for set_na in engine.SET_NA:
        for wall_ev in engine.WALL_EV:
            setup = engine.Setup("height", set_na, wall_ev)
            for line in (0, 27, 71):
                along = engine.trace(setup, line)
                assert along.touches == 0
                assert len(set(along.needle_nm)) == 1
    assert engine.figures(replace(PAGE, mode="height")).off_nm is None


def test_a_touch_is_told_as_one() -> None:
    setup = replace(PAGE, gain=2.2)
    along = engine.trace(setup, setup.line)
    hit = next(k for k, (z, s) in enumerate(zip(along.needle_nm, along.surface_nm, strict=True)) if z == s)
    shown = engine.figures(replace(setup, column=hit))
    assert shown.contact
    assert shown.gap_nm == 0
    assert shown.touches == along.touches > 0
    assert not engine.figures(PAGE).contact


@pytest.mark.parametrize(
    "change",
    [
        {"mode": "both"},
        {"set_na": 0.0},
        {"set_na": 6.0},
        {"wall_ev": 3.0},
        {"wall_ev": math.nan},
        {"gain": 0.0},
        {"gain": 2.3},
        {"line": 72},
        {"column": -1},
    ],
)
def test_the_engine_refuses_what_is_off_its_scales(change: dict[str, object]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: object) -> None:
    expected, measured = case.expected(), case.measured()  # type: ignore[attr-defined]
    assert abs(measured - expected) <= case.tolerance * abs(expected)  # type: ignore[attr-defined]


def test_the_measured_values_the_page_names_are_the_sources_own() -> None:
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for words in ("4.4 eV for Cu(111)", "less than a picometre", "≈ 0.3 Å", "between 4 and 6 eV"):
        assert words in quotes
    # Copper's work function, on the page 4.5 to 5.1 eV.
    low, high = re.search(r"Cu: ([\d.]+) – ([\d.]+)", quotes).groups()  # type: ignore[union-attr]
    assert (f"{float(low):.1f}", f"{float(high):.1f}") == ("4.5", "5.1")


def test_without_a_gap_38700_nanoamperes_would_flow() -> None:
    assert engine.current_na(0.0, 5.0) == pytest.approx(38_700, abs=50)
    assert math.log(engine.current_na(0.0, 5.0)) == pytest.approx(10.56, abs=0.006)
    assert 2 * engine.kappa_per_nm(5.0) == pytest.approx(22.9, abs=0.05)
