"""The engine of "Why the table has such gaps" (``shell_filling.py``) against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the seats of rooms and levels, where
the rows end by the three orders, the empty boxes, NIST's twenty exceptions and that none of them
moves the beginning of a row; the energies the prose quotes, highest and lowest in each of the first six
rows; Slater's charges worked by hand and how rough his energies are; the sources' own figures
(Mendeleev's forecast); the refusals; and the checks held to their words.
"""

from __future__ import annotations

import itertools

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import periodic_figures
from staunlabor.domain.experiments import shell_filling as e

pytestmark = pytest.mark.unit

NUMBER = {symbol: z for z, symbol in enumerate(e.SYMBOLS, 1)}
ROW_ENDS = [2, 10, 18, 36, 54, 86, 118]
#: The first element of each row, and the first six noble gases.
OPENERS = [1, 3, 11, 19, 37, 55, 87]
#: Wikipedia, "Mendeleev's predicted elements" (1871) and "Germanium": mass and density, g/cm³.
EKA_SILICON, GERMANIUM = (72, 5.5), (72.630, 5.323)


def ev(symbol: str) -> float:
    found = periodic_figures(e.State(NUMBER[symbol])).energy_ev
    assert found is not None
    return found


def test_the_rooms_have_2_6_10_and_14_seats_and_the_levels_2n_squared():
    assert [e.seats(shape) for shape in range(4)] == [2, 6, 10, 14]
    assert (
        [sum(e.seats(shape) for shape in range(n)) for n in range(1, 6)]
        == [2, 8, 18, 32, 50]
        == [2 * n * n for n in range(1, 6)]
    )
    assert len(e.SYMBOLS) == len(set(e.SYMBOLS)) == 118 and len(e.GROUND) == len(e.ENERGIES_EV) == 108


def test_by_the_rule_the_rooms_come_as_the_page_lists_them_and_the_rows_end_at_the_noble_gases():
    assert e.rooms("rule")[:8] == [(1, 0), (2, 0), (2, 1), (3, 0), (3, 1), (4, 0), (3, 2), (4, 1)]
    assert e.closings("rule") == ROW_ENDS
    assert [b - a for a, b in itertools.pairwise([0, *ROW_ENDS])] == [2, 8, 8, 18, 18, 32, 32]
    assert [e.SYMBOLS[z - 1] for z in ROW_ENDS] == ["He", "Ne", "Ar", "Kr", "Xe", "Rn", "Og"]
    # The f rooms begin in the sixth row, the d rooms in the fourth.
    first = {l: next(z for z in range(1, 119) if (n, l) in e.shells(e.State(z))) for n, l in ((3, 2), (4, 3))}  # noqa: E741
    assert {l: e.place(z)[0] for l, z in first.items()} == {2: 4, 3: 6}  # noqa: E741


def test_level_by_level_the_rows_would_end_at_nickel_and_neodymium_and_no_longer_at_argon():
    assert e.closings("levels")[:5] == [2, 10, 28, 60, 110]
    assert [e.SYMBOLS[z - 1] for z in (28, 60)] == ["Ni", "Nd"]
    # As far as argon it is NIST's seating, in potassium no longer.
    alike = [e.shells(e.State(z, "levels")) == e.ground(z) for z in range(1, 20)]
    assert alike == [True] * 18 + [False]
    argon = periodic_figures(e.State(18, "levels"))
    assert (argon.row, argon.row_seats, argon.free) == (3, 18, 10)
    # At nickel and neodymium stands no peak of the curve, at helium and neon one does.
    peak = [e.ENERGIES_EV[z - 1] > max(e.ENERGIES_EV[z - 2], e.ENERGIES_EV[z]) for z in (2, 10)]
    assert peak == [True, True]
    assert all(e.ENERGIES_EV[z - 1] < max(e.ENERGIES_EV[z - 2], e.ENERGIES_EV[z]) for z in (28, 60))


def test_the_trick_swaps_only_3d_and_4s():
    by_rule = e.rooms("rule")[:8]
    levels = [room for room in e.rooms("levels") if room in by_rule]
    assert sorted(levels) == sorted(by_rule) and sum(e.seats(l) for _, l in by_rule) == 36  # noqa: E741
    differ = [(a, b) for a, b in zip(levels, by_rule, strict=True) if a != b]
    assert differ == [((3, 2), (4, 0)), ((4, 0), (3, 2))]


def test_sixteen_boxes_are_empty_in_the_first_row_and_ten_in_the_next_two():
    # In the usual table of 18 columns, the f rooms set below.
    def across(z: int) -> int:
        column = e.place(z)[1]
        return column if column <= 2 else column - 14

    columns = {s: across(NUMBER[s]) for s in ("H", "He", "Be", "B", "Mg", "Al")}
    assert columns == {"H": 1, "He": 18, "Be": 2, "B": 13, "Mg": 2, "Al": 13}
    assert columns["He"] - columns["H"] - 1 == 16
    assert columns["B"] - columns["Be"] - 1 == columns["Al"] - columns["Mg"] - 1 == 10
    assert len({e.place(z) for z in range(1, 119)}) == 118
    # The rule puts lutetium, not lanthanum, below yttrium.
    assert e.place(NUMBER["Lu"])[1] == e.place(NUMBER["Y"])[1] != e.place(NUMBER["La"])[1]
    # Silicon's lower neighbour is the box Mendeleev left empty.
    assert e.place(32) == (4, e.place(14)[1]) and e.SYMBOLS[31] == "Ge"


def test_twenty_of_nist_s_108_sit_otherwise_and_none_of_them_moves_the_beginning_of_a_row():
    odd = [e.SYMBOLS[z - 1] for z in e.exceptions()]
    assert odd == [
        "Cr",
        "Cu",
        "Nb",
        "Mo",
        "Ru",
        "Rh",
        "Pd",
        "Ag",
        "La",
        "Ce",
        "Gd",
        "Pt",
        "Au",
        "Ac",
        "Th",
        "Pa",
        "U",
        "Np",
        "Cm",
        "Lr",
    ]
    blocks = [list(e.shells(e.State(NUMBER[s])))[-1][1] for s in odd]
    assert (blocks.count(2), blocks.count(3)) == (11, 9)
    cr, pd = e.ground(24), e.ground(46)
    assert (cr[3, 2], cr[4, 0]) == (5, 1) and e.shells(e.State(24))[3, 2] == 4
    assert pd[4, 2] == 10 and (5, 0) not in pd and e.shells(e.State(46))[4, 2] == 8
    seen, first = 0, []
    for z in range(1, 109):
        top = max(n for n, _ in e.ground(z))
        if top > seen:
            seen, _ = top, first.append(z)
    assert first == OPENERS == [1, *(end + 1 for end in ROW_ENDS[:-1])]


def test_the_ground_states_seat_every_electron_once():
    for z, held in enumerate(e.GROUND, 1):
        assert sum(held.values()) == z
        assert all(0 < count <= e.seats(l) for (_, l), count in held.items())  # noqa: E741
    for order, most in (("rule", 118), ("levels", 108), ("measured", 108)):
        for z in range(1, most + 1):
            assert sum(count for _, _, count in periodic_figures(e.State(z, order)).shells) == z  # type: ignore[arg-type]


def test_the_energies_the_page_quotes_and_the_peak_at_the_end_of_each_of_the_first_six_rows():
    quoted = {"Ne": 21.56, "Na": 5.14, "Xe": 12.13}
    assert {s: round(ev(s), 2) for s in quoted} == quoted
    for start, end in zip(OPENERS[:6], ROW_ENDS[:6], strict=True):
        row = e.ENERGIES_EV[start - 1 : end]
        assert row[-1] == max(row) and row[0] == min(row)
        assert row.count(row[-1]) == row.count(row[0]) == 1
        assert e.ENERGIES_EV[end] < 0.4 * row[-1]
    # The seventh row's known values begin with their lowest as well.
    assert e.ENERGIES_EV[86] == min(e.ENERGIES_EV[86:])
    assert len(e.BRACKETED) == 10 and not {10, 11, 54} & set(e.BRACKETED)


def test_slater_s_charges_are_the_page_s_sums():
    assert e.felt_charge(10) == pytest.approx(10 - 7 * 0.35 - 2 * 0.85) == pytest.approx(5.85)
    assert e.felt_charge(11) == pytest.approx(11 - 8 * 0.85 - 2) == pytest.approx(2.2)
    assert [round(e.felt_charge(NUMBER[s]), 6) for s in ("K", "Rb", "Cs", "Fr")] == [2.2] * 4
    assert e.felt_charge(2) == pytest.approx(2 - 0.30)
    assert e.SLATER_N == (1.0, 2.0, 3.0, 3.7, 4.0, 4.2)


def test_slater_s_energies_are_a_rough_estimate():
    estimate = {s: e.estimate_ev(NUMBER[s]) or 0.0 for s in ("Ne", "Na", "Ga")}
    assert round(estimate["Ne"], 1) == 16.0 and round(estimate["Na"], 1) == 7.3
    assert round(ev("Ne"), 1) == 21.6 and round(ev("Na"), 1) == 5.1
    assert 2.9 < estimate["Ga"] / ev("Ga") < 3
    off = [abs((e.estimate_ev(z) or 0.0) / e.ENERGIES_EV[z - 1] - 1) for z in range(1, 11)]
    assert round(100 * sum(off) / 10) == 10
    # His own example's total, 2497.2 rydbergs in the paper, rounded on the way.
    assert e.total_ry(26, e.ground(26)) == pytest.approx(2497.2, abs=0.2)
    assert e.estimate_ev(87) is None
    with pytest.raises(ValueError):
        e.total_ry(87, e.ground(87))


def test_mendeleev_s_forecast_was_near():
    assert abs(EKA_SILICON[0] / GERMANIUM[0] - 1) < 0.01 and abs(EKA_SILICON[1] / GERMANIUM[1] - 1) < 0.04
    assert (round(GERMANIUM[0], 2), round(GERMANIUM[1], 2)) == (72.63, 5.32)


def test_the_page_starts_with_neon_and_says_what_is_not_listed():
    f = periodic_figures(e.State())
    assert (f.symbol, f.row, f.row_seats, f.free, f.agrees) == ("Ne", 2, 8, 0, True)
    last = periodic_figures(e.State(118))
    assert (last.symbol, last.energy_ev, last.agrees, last.free) == ("Og", None, None, 0)
    assert periodic_figures(e.State(24, "measured")).agrees is False


def test_it_refuses_what_is_no_atom():
    for bad in ((0, "rule"), (119, "rule"), (109, "measured"), (109, "levels"), (1.5, "rule"), (True, "rule")):
        with pytest.raises(ValueError, match="whole electrons"):
            e.State(*bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="order"):
        e.State(10, "sideways")  # type: ignore[arg-type]


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("periodic")}
    assert list(got) == ["level", "radon", "exceptions", "iron", "neon", "sodium"]
    assert [key for key, r in got.items() if r.derived] == ["sodium"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert [got[key].measured for key in ("level", "radon", "exceptions")] == [18, 86, 20]
    assert got["iron"].measured == pytest.approx(3.75)
    assert round(got["neon"].expected, 2) == 21.56 and round(100 * got["neon"].deviation) == 26
    assert round(got["sodium"].expected, 2) == 7.32 and round((2.2 / 3) ** 2, 3) == 0.538
