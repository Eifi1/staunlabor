"""Maxwell's demon (the page ``maxwelldemon``): the figures its texts state, over twenty drawn starts where they say so; what no
sorting may break (energy, the number of molecules, the price above the worth); the door's three keepers; the refusals and the
check cases."""

import math

import pytest

from staunlabor.domain.checks.maxwelldemon import _MEASURED, _MEASURED_ERROR, CASES, _part, _worth_zj
from staunlabor.domain.experiments import maxwell_demon as engine
from staunlabor.domain.experiments.maxwell_demon import Setup, advance, figures, fresh, to_end

PAGE = Setup()
START = fresh(PAGE)
DONE = to_end(START, PAGE)
END = figures(DONE, PAGE)
COURSES = [engine.course(Setup(seed=seed)) for seed in range(1, 21)]


def test_both_sides_start_equally_warm_with_nothing_noted() -> None:
    now = figures(START, PAGE)
    assert (now.left, now.right) == (30, 30)
    assert now.left_k == pytest.approx(300)
    assert now.right_k == pytest.approx(300)
    assert (now.worth_zj, now.price_zj, START.looks) == (0, 0, 0)
    assert sum(m.energy for m in START.molecules) == pytest.approx(60)


def test_the_sorted_boxes_as_the_page_states_them() -> None:
    assert END.astray == 0
    assert (END.left, END.right) == (38, 22)
    assert (round(END.left_k or 0), round(END.right_k or 0)) == (127, 599)
    assert DONE.looks == 412
    assert round(END.worth_zj) == 81
    assert round(END.price_zj) == 1183
    assert round(END.price_zj / END.worth_zj) == 15
    assert round(DONE.time) == 82


def test_notes_written_shorter_would_still_cost_five_times_the_worth() -> None:
    # The demon lets each molecule through once, from the wrong side to its own: so many notes say so, all others "no".
    let_through = figures(START, PAGE).astray
    assert let_through == 30
    part = let_through / DONE.looks
    bits = -(part * math.log2(part) + (1 - part) * math.log2(1 - part))
    assert round(bits, 2) == 0.38
    assert round(END.price_zj * bits) == 445
    assert 5 < END.price_zj * bits / END.worth_zj < 6


def test_the_sorted_temperatures_do_not_hang_on_the_drawn_start() -> None:
    for seed in (3, 4):
        setup = Setup(seed=seed)
        other = figures(to_end(fresh(setup), setup), setup)
        assert other.left_k == pytest.approx(END.left_k)
        assert other.right_k == pytest.approx(END.right_k)


def test_over_twenty_starts_the_looks_differ_widely_and_the_price_stays_above_the_worth() -> None:
    looks = [course[-1][0] for course in COURSES]
    assert (min(looks), max(looks)) == (264, 2057)
    rows = [row for course in COURSES for row in course[1:]]
    assert all(price > worth for _, worth, price in rows)
    least = min(price / worth for _, worth, price in rows if worth > 1e-6)
    assert least > 2
    # The first half of the worth takes far fewer looks than the rest.
    for course in COURSES:
        half = next(n for n, worth, _ in course if worth >= course[-1][1] / 2)
        assert half < 0.6 * course[-1][0]


def test_the_price_stays_above_the_worth_wherever_fast_begins() -> None:
    for threshold in engine.THRESHOLD:
        for _, worth, price in engine.course(Setup(threshold=threshold, seed=4))[1:]:
            assert price > worth


def test_sorting_changes_neither_the_energy_nor_a_molecule_s_speed() -> None:
    assert (END.left * (END.left_k or 0) + END.right * (END.right_k or 0)) / 60 == pytest.approx(300)
    for before, after in zip(START.molecules, DONE.molecules, strict=True):
        assert after.energy == before.energy
        assert (after.vx**2 + after.vy**2) / 2 == pytest.approx(before.energy)
        assert -1e-12 <= after.y <= 1 + 1e-12
        assert 0 <= after.x * after.side <= engine.HALF_WIDTH


def test_a_sorted_demon_rests() -> None:
    later = advance(DONE, PAGE, "demon", False, 500)
    assert later.looks == DONE.looks
    assert figures(later, PAGE) == END


def test_left_open_the_door_mixes_the_gas_again_and_the_temperatures_only_waver() -> None:
    worths = []
    gas = DONE
    for _ in range(20):
        gas = advance(gas, PAGE, "open", False, 500)
        worths.append(figures(gas, PAGE).worth_zj)
    assert gas.looks == DONE.looks
    assert sum(worths) / 20 < 0.15 * END.worth_zj
    assert max(worths) > 0


def test_a_shut_door_lets_nobody_through_but_every_arrival_is_noted() -> None:
    gas = advance(START, PAGE, "you", False, 1000)
    now = figures(gas, PAGE)
    assert (now.left, now.right, now.worth_zj) == (30, 30, 0)
    assert gas.looks > 10
    assert set(gas.notes) == {0}
    held = advance(START, PAGE, "you", True, 1000)
    assert set(held.notes) == {1}
    assert [m.x for m in held.molecules] == [m.x for m in advance(START, PAGE, "open", False, 1000).molecules]


def test_a_side_with_nobody_in_it_has_no_temperature() -> None:
    crowded = engine.Gas(tuple(m for m in START.molecules if m.side > 0), 0.0, 1, 0, ())
    now = figures(crowded, PAGE)
    assert now.left_k is None
    assert now.right_k == pytest.approx(300)


def test_the_worth_and_the_price_grow_alike_with_the_temperature() -> None:
    cold = figures(DONE, Setup(temperature_k=100))
    assert cold.price_zj / cold.worth_zj == pytest.approx(END.price_zj / END.worth_zj)
    assert cold.worth_zj == pytest.approx(END.worth_zj / 3)
    assert cold.left_k == pytest.approx((END.left_k or 0) / 3)


def test_where_fast_begins_sets_how_hot_and_how_many() -> None:
    late = Setup(threshold=2.0, seed=4)
    now = figures(to_end(fresh(late), late), late)
    assert (now.left, now.right) == (52, 8)
    assert (round(now.left_k or 0), round(now.right_k or 0)) == (209, 889)


def test_the_energies_are_those_of_a_flat_gas() -> None:
    energies = engine.energies()
    assert len(energies) == 30
    assert sum(energies) / 30 == pytest.approx(1)
    # 37 % of very many carry more than the mean, 22 of the sixty here.
    assert round(100 * _part(1.0, 40.0)[0]) == 37
    assert _part(1.0, 40.0)[1] == pytest.approx(2, abs=1e-6)
    assert _part(0.0, 1.0)[1] == pytest.approx(1 - 1 / (math.e - 1), abs=1e-6)


def test_the_numbers_in_the_legends_of_the_checks() -> None:
    slow, fast = _part(0.0, 1.0), _part(1.0, 40.0)
    assert (round(slow[0], 3), round(fast[0], 3)) == (0.632, 0.368)
    assert (round(slow[1], 3), round(fast[1], 3)) == (0.418, 2.0)
    assert round(300 * slow[1]) == 125
    assert round(_worth_zj()) == 82
    assert (_MEASURED, _MEASURED_ERROR) == (0.72, 0.15)
    assert round(engine.BOLTZMANN * 1e23, 2) == 1.38


def test_the_page_s_price_of_a_bit() -> None:
    assert round(END.bit_zj, 2) == 2.87
    assert round(math.log(2), 3) == 0.693


def test_one_start_is_one_course_whatever_the_pieces_it_is_run_in() -> None:
    whole = advance(START, PAGE, "demon", False, 300)
    pieces = START
    for steps in (1, 99, 200):
        pieces = advance(pieces, PAGE, "demon", False, steps)
    assert pieces.molecules == whole.molecules
    assert pieces.notes == whole.notes
    assert START.molecules == fresh(PAGE).molecules


@pytest.mark.parametrize(
    "change",
    [{"threshold": 0.4}, {"threshold": math.nan}, {"temperature_k": 601}, {"seed": -1}, {"seed": 1.5}, {"seed": True}],
)
def test_refuses_what_the_page_cannot_set(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        Setup(**change)  # type: ignore[arg-type]


def test_refuses_an_unknown_keeper() -> None:
    with pytest.raises(ValueError):
        advance(START, PAGE, "angel", False, 1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert abs(case.measured() - case.expected()) <= case.tolerance * abs(case.expected())
