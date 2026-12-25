"""Pencil or diamond: every figure the page states, the drawn crystals against the bonds counted by formula, the refusals."""

from __future__ import annotations

import math
from collections import Counter
from pathlib import Path

import pytest

from staunlabor.domain.checks import diamond as checks
from staunlabor.domain.experiments import carbon_forms as engine

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/diamond/de-CH.json"


def _figures(cut: str, sheets_pm: float = engine.SHEETS_PM) -> engine.CarbonFigures:
    return engine.figures(engine.Piece(cut, sheets_pm))


def _words() -> str:
    return WORDS.read_text(encoding="utf-8").replace("\u00a0", " ")


def _middles(shown: engine.CarbonFigures) -> list[tuple[float, float]]:
    """Where the bonds of the drawn piece go through the cut."""
    ends = [(shown.atoms[i], shown.atoms[j]) for i, j in shown.bonds]
    return [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in ends if a[2] * b[2] < 0]


def _nearest(points: list[tuple[float, float]]) -> float:
    return min(math.dist(p, q) for i, p in enumerate(points) for q in points[:i])


def test_the_page_starts_with_graphite_cut_between_its_sheets() -> None:
    assert engine.Piece() == engine.Piece("between", 335.0)


def test_diamond_is_one_and_a_half_times_as_dense() -> None:
    graphite, diamond = _figures("between"), _figures("face")
    assert f"{graphite.density:.2f} {diamond.density:.2f}" == "2.27 3.52"
    assert f"{diamond.density / graphite.density:.2f}" == "1.55"
    assert _figures("cube").density == diamond.density


def test_the_sheets_pressed_to_217_pm_are_as_dense_as_diamond() -> None:
    level = _figures("between").level_pm
    assert f"{level:.0f}" == "217"
    assert _figures("between", level).density == pytest.approx(_figures("face").density)


def test_a_bond_in_a_sheet_is_worth_a_third_more_than_one_in_diamond() -> None:
    graphite, diamond = _figures("between").bond_kj, _figures("face").bond_kj
    assert f"{graphite:.0f} {diamond:.0f}" == "474 357"
    assert f"{graphite / diamond:.2f}" == "1.33"


def test_what_the_four_cuts_take() -> None:
    shown = {cut: _figures(cut) for cut in engine.CUTS}
    assert [f"{f.crossing:.1f}" for f in shown.values()] == ["0.0", "12.1", "18.2", "31.4"]
    assert [f"{f.energy:.2f}" for f in shown.values()] == ["0.39", "9.55", "10.77", "18.66"]
    # As the page rounds them, in the text, the status line, the tile and the bars.
    assert [f"{shown[cut].energy:.1f}" for cut in ("through", "face", "cube")] == ["9.5", "10.8", "18.7"]
    assert [f"{f.times:.0f}" for f in shown.values()] == ["1", "24", "28", "48"]


def test_the_other_way_round_the_cube_face_takes_root_three_times_the_octahedrons() -> None:
    assert _figures("cube").crossing / _figures("face").crossing == pytest.approx(math.sqrt(3))


def test_the_drawn_bonds_lie_as_close_as_the_formula_counts() -> None:
    """Each bond through the cut has the area its neighbours leave it, nm²."""
    face = _nearest(_middles(_figures("face"))) / 1000
    assert 1 / (face**2 * math.sqrt(3) / 2) == pytest.approx(_figures("face").crossing)
    # Through a cube's face: the bonds in one of its squares, counted, the square laid clear of every bond.
    half = engine.CUBE_PM / 2
    inside = [p for p in _middles(_figures("cube")) if -half < p[0] - 10 < half and -half < p[1] - 10 < half]
    assert len(inside) / (engine.CUBE_PM / 1000) ** 2 == pytest.approx(_figures("cube").crossing)
    middles = _middles(_figures("through"))
    along = _nearest([p for p in middles if p[1] == 0.0]) / 1000
    assert 1 / (along * 0.335) == pytest.approx(_figures("through").crossing)
    assert {y for _, y in middles} == {-335.0, 0.0, 335.0}
    assert _middles(_figures("between")) == []


@pytest.mark.parametrize("cut", engine.CUTS)
def test_no_drawn_atom_has_more_neighbours_than_its_form_allows(cut: str) -> None:
    shown = _figures(cut)
    held = Counter(k for pair in shown.bonds for k in pair)
    assert max(held.values()) == shown.neighbours
    assert len(held) == len(shown.atoms)
    # None lies in the cut, and the piece has two sides.
    assert min(abs(z) for _, _, z in shown.atoms) > 30
    assert {z > 0 for _, _, z in shown.atoms} == {True, False}


def test_diamonds_bonds_stand_at_the_tetrahedrons_angle() -> None:
    shown = _figures("cube")
    held = Counter(k for pair in shown.bonds for k in pair)
    middle = next(k for k, count in held.items() if count == 4)
    ends = [shown.atoms[i + j - middle] for i, j in shown.bonds if middle in (i, j)]
    at = shown.atoms[middle]
    arms = [[c - m for c, m in zip(end, at, strict=True)] for end in ends]
    for i, a in enumerate(arms):
        for b in arms[:i]:
            cosine = sum(p * q for p, q in zip(a, b, strict=True)) / shown.bond_pm**2
            assert cosine == pytest.approx(-1 / 3)


def test_holds_join_atoms_of_neighbouring_sheets_only() -> None:
    for sheets in (200.0, 335.0, 400.0):
        shown = _figures("between", sheets)
        assert shown.holds
        assert all(shown.atoms[i][:2] == pytest.approx(shown.atoms[j][:2]) for i, j in shown.holds)
    assert _figures("face").holds == _figures("cube").holds == ()


def test_pressed_sheets_have_a_density_but_no_energy() -> None:
    for cut in ("between", "through"):
        shown = _figures(cut, 300.0)
        assert shown.density == pytest.approx(_figures(cut).density * 335 / 300)
        assert shown.energy is None
        assert shown.times is None
    assert _figures("face", 300.0) == _figures("face")


def test_the_pressure_from_which_on_diamond_is_the_steady_form() -> None:
    """Wikipedia, "Diamond": the line runs straight from 1.7 GPa at 0 K to 12 GPa at 5000 K."""
    line = [1.7 + (12 - 1.7) * (celsius + 273.15) / 5000 for celsius in (20, 1500)]
    assert [f"{p:.1f}" for p in line] == ["2.3", "5.4"]
    # In bar: some 23 000 times the air's pressure.
    assert round(line[0] * 1e4 / 1.013, -3) == 23000


def test_the_german_words_state_these_figures() -> None:
    words = _words()
    for said in (
        "28-mal",
        "474 kJ/mol",
        "357 kJ/mol",
        "0.39 J/m²",
        "9.5 J/m²",
        "10.8 J/m²",
        "217 pm",
        "716.68 kJ/mol",
        "2.27 g/cm³",
        "3.52 g/cm³",
        "2.3 GPa",
        "5.4 GPa",
        "23 000",
        "335 pm",
        "142 pm",
    ):
        assert said in words, said


def test_the_checks_hold() -> None:
    assert [case.key for case in checks.CASES] == ["dense", "light", "sheet", "bond", "split", "cube"]
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * expected, case.key


@pytest.mark.parametrize("cut", ["", "along"])
def test_an_unknown_cut_is_refused(cut: str) -> None:
    with pytest.raises(ValueError, match="between, through, face, cube"):
        engine.Piece(cut)


@pytest.mark.parametrize("sheets", [199.0, 401.0, math.nan])
def test_sheets_out_of_reach_are_refused(sheets: float) -> None:
    with pytest.raises(ValueError, match="200 to 400 pm"):
        engine.Piece("between", sheets)
