"""The sheet that melts: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 224 atoms, 205 with the hole; the spacing without force,
0.378 nm; the warm-up from 11 to 53 K and the fall to 48 K while the heater goes on; what is stored of the heat; the hole's
48 K, a far smaller overshoot, and its rise afterwards; the crystal's three dimensions; the balance, the step's reverse, the refusals; and the checks'
figures held to their words. The recorded runs' first rows are run again here; ``simulate.test.ts`` runs them to the end.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import melting as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import melting_crystal as e

pytestmark = pytest.mark.unit


@pytest.fixture(scope="module")
def whole() -> e.Run:
    return e.begin(e.Setup())


def _read(run: e.Run) -> e.Reading:
    assert run.reading is not None
    return run.reading


def _energy(run: e.Run) -> float:
    n = len(run.x)
    return (run.motion + run.stored + e.INERTIA * n * run.growth**2 / 2) / n


def test_the_sheet_has_224_atoms_at_the_spacing_without_force():
    xs = e._places(False)[0]
    assert len(xs) == e.COLUMNS * e.ROWS == 224
    s12, s6 = 1 + 1 / 3**6 + 1 / 2**12, 1 + 1 / 3**3 + 1 / 2**6
    assert abs((2 * s12 / s6) ** (1 / 6) - e.SPACING) < 1e-15
    assert f"{e.SPACING * e.SIGMA_NM:.3f}" == "0.378"
    assert f"{2 ** (1 / 6) * e.SIGMA_NM:.3f}" == "0.382"
    # The hole: an atom and its two rings.
    assert len(e._places(True)[0]) == 224 - e.HOLE_ATOMS == 205
    assert e.HOLE_ATOMS == 1 + 6 + 12


def test_argons_units():
    assert f"{e.KJ_MOL:.2f}" == "1.00"
    assert f"{1e3 * e.UNIT_NS:.2f}" == "2.15"
    assert f"{1e6 * e.STEP * e.UNIT_NS:.1f}" == "21.5"
    assert f"{1e3 * e.READING * e.STEP * e.UNIT_NS:.1f}" == "8.6"
    # The potential at the cut, as Wikipedia has it: "VLJ(rend=2.5σ)=−0.0163ε".
    assert f"{e.SHIFT:.4f}" == "-0.0163"
    # Neighbours are nearer than 0.51 nm, and the attraction ends at 0.85.
    assert (f"{e.NEAR * e.SIGMA_NM:.2f}", f"{e.CUT * e.SIGMA_NM:.2f}") == ("0.51", "0.85")


def test_every_atom_of_the_cold_sheet_has_six_neighbours(whole: e.Run):
    r = _read(whole)
    assert r.order == 1 and set(r.neighbours) == {6}
    assert r.heat == 0 and r.stored == 0 and whole.steps == 0
    # Half of the 20 K went into the springs.
    assert e.GIVEN_K == 20 and f"{r.kelvin:.1f}" == "9.6"
    # The neighbours' distances scatter by 3 % then, and by some 9 % as the order goes, in the replay of the port.
    assert f"{100 * r.tremble:.0f}" == "3"


def test_the_heat_shows_up_in_the_balance_and_nothing_else_does(whole: e.Run):
    hot = replace(e.Setup(), heat_kj_mol_ns=4.0)
    after = e.advance(whole, hot, 800)
    assert _energy(after) - _energy(whole) == pytest.approx(after.heat, abs=3e-4)
    assert _read(after).heat == pytest.approx(4.0 * 800 * e.STEP * e.UNIT_NS, rel=1e-9)
    left_alone = e.advance(whole, replace(hot, heat_kj_mol_ns=0.0), 800)
    assert _energy(left_alone) == pytest.approx(_energy(whole), abs=1e-4)
    assert left_alone.heat == 0
    # The push of the whole sheet stays naught.
    assert abs(sum(after.vx)) < 1e-9 and abs(sum(after.vy)) < 1e-9


@pytest.mark.parametrize("hole", [False, True])
def test_the_recorded_runs_begin_as_the_engine_runs_them(hole: bool):
    setup = e.Setup(hole=hole)
    run, readings = e.begin(setup), []
    for _ in range(3):
        run = e.advance(run, setup, 400)
        readings.append(_read(run))
    row = (e.HOLE if hole else e.WHOLE)[0]
    mean = [sum(getattr(r, name) for r in readings) / 3 for name in ("heat", "kelvin", "order", "stored")]
    assert [round(mean[0], 4), round(mean[1], 2), round(mean[2], 4), round(mean[3], 4)] == list(row)


def test_the_whole_sheet_warms_to_53_kelvin_then_falls_to_48_while_heated_on():
    kelvins = [row[1] for row in e.WHOLE]
    top = max(range(len(kelvins)), key=kelvins.__getitem__)
    assert f"{kelvins[0]:.0f}" == "11" and f"{kelvins[top]:.0f}" == "53"
    assert f"{min(kelvins[top:]):.0f}" == "48"
    # The hottest moment comes after half a nanosecond, 1.02 kJ a mole at 2 a nanosecond; 72 % still have six neighbours.
    assert f"{e.WHOLE[top][0]:.2f}" == "1.02" and f"{e.WHOLE[top][0] / 2:.2f}" == "0.51"
    assert f"{100 * e.WHOLE[top][2]:.0f}" == "72"
    # Four rows later it is a third, 0.21 kJ further on.
    assert f"{100 * e.WHOLE[top + 4][2]:.0f}" == "32" and f"{e.WHOLE[top + 4][0] - e.WHOLE[top][0]:.2f}" == "0.21"
    assert kelvins[top + 4] == min(kelvins[top:])


def test_the_same_heat_warms_the_crystal_by_17_kelvin_and_the_melting_sheet_not_at_all():
    heats, kelvins = [row[0] for row in e.WHOLE], [row[1] for row in e.WHOLE]
    assert f"{heats[6] - heats[0]:.1f}" == "0.3" and f"{kelvins[6] - kelvins[0]:.0f}" == "17"
    assert f"{heats[-1] - heats[20]:.1f}" == "0.3" and -2 < kelvins[-1] - kelvins[20] < 0


def test_three_quarters_of_the_heat_are_stored_in_the_end():
    heat, _, order, stored = e.WHOLE[-1]
    assert f"{heat:.2f}" == "1.36" and f"{stored:.2f}" == "1.03" and f"{e.WHOLE[-1][1]:.1f}" == "48.9"
    # Which the heater gives in some 0.7 ns, "about a billionth of a second".
    assert f"{heat / 2:.1f}" == "0.7"
    assert f"{100 * stored / heat:.0f}" == "76"
    assert f"{100 * order:.0f}" == "29"
    # In the cold crystal it is about half.
    assert 0.45 < (e.WHOLE[4][3] - e.WHOLE[0][3]) / (e.WHOLE[4][0] - e.WHOLE[0][0]) < 0.56


def test_with_a_hole_the_sheet_overshoots_far_less_and_warms_again_once_molten():
    before = [kelvin for _, kelvin, order, _ in e.HOLE if order > 0.6]
    assert f"{max(before):.0f}" == "48"
    assert max(before) < max(kelvin for _, kelvin, _, _ in e.WHOLE) - 4
    # Below 49 K until the order is gone, and that comes sooner than in the whole sheet.
    assert all(kelvin < 49 for _, kelvin, order, _ in e.HOLE if order >= e.GONE)
    gone = [next(heat for heat, _, order, _ in rows if order < e.GONE) for rows in (e.HOLE, e.WHOLE)]
    assert gone[0] < gone[1]
    molten = [kelvin for _, kelvin, order, _ in e.HOLE if order < e.GONE]
    assert (f"{min(molten):.1f}", f"{max(molten):.1f}") == ("45.8", "51.0")
    # The coldest comes first, the warmest last: heated on, the molten sheet warms again.
    assert molten[0] == min(molten) and molten[-1] == max(molten)
    whole = [kelvin for _, kelvin, order, _ in e.WHOLE if order < e.GONE]
    assert (f"{min(whole):.1f}", f"{max(whole):.1f}") == ("47.7", "49.2")


def test_what_the_sources_have():
    # The flat sheet's 0.40815 and, in three dimensions, Wikipedia's 0.69 ± 0.005 for the triple point, in argon's kelvin;
    # solid argon's triple point is 83.8058 K.
    assert f"{0.40815 * e.EPS_K:.1f}" == "49.0" and f"{0.40815:.3f}" == "0.408"
    assert f"{0.69 * e.EPS_K:.1f}" == "82.8"
    assert f"{e.melt_k(e.WHOLE):.1f}" == "48.6" and f"{e.melt_k(e.HOLE):.1f}" == "48.2"


def test_the_heater_and_the_cooler_go_off_by_themselves(whole: e.Run):
    hot = replace(whole, reading=replace(_read(whole), hot=True), motion_sum=0.0)
    assert e.advance(hot, e.Setup(), 10).heat == 0
    assert e.advance(hot, e.Setup(heat_kj_mol_ns=-1.0), 10).heat < 0
    cold = replace(whole, reading=replace(_read(whole), cold=True))
    assert e.advance(cold, e.Setup(heat_kj_mol_ns=-1.0), 10).heat == 0
    assert e.advance(cold, e.Setup(), 10).heat > 0


def test_going_on_leaves_the_run_it_started_from_alone(whole: e.Run):
    x, steps = list(whole.x), whole.steps
    after = e.advance(whole, e.Setup(), 50)
    assert whole.x == x and whole.steps == steps and after.steps == steps + 50


def test_another_seed_pushes_the_atoms_another_way():
    first, second = next(e._draws(1)), next(e._draws(2))
    assert first != second and 0 <= first < 1


def test_refusals(whole: e.Run):
    for heat in (math.nan, 4.1, -4.1):
        with pytest.raises(ValueError, match="heater gives"):
            e.Setup(heat_kj_mol_ns=heat)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="seed"):
            e.Setup(seed=seed)
    for steps in (-1, 5001):
        with pytest.raises(ValueError, match="one call"):
            e.advance(whole, e.Setup(), steps)


def test_the_checks_hold_and_say_what_the_page_says():
    assert [case.key for case in checks.CASES] == ["spacing", "melts", "layer", "half", "tremble", "stored"]
    found = {r.key: r for r in results("melting")}
    shown = {key: (round(r.expected, 3), round(r.measured, 3)) for key, r in found.items()}
    assert shown["spacing"] == (0.382, 0.378)
    assert shown["melts"] == (48.978, 48.627)
    assert shown["layer"] == (49.7, 48.205)
    assert shown["half"] == (10.0, 9.556)
    assert shown["tremble"] == (2.571, 2.671)
    assert shown["stored"] == (1.032, 1.034)
    for case in checks.CASES:
        r = found[case.key]
        assert r.measured == pytest.approx(r.expected, rel=case.tolerance)
