"""The bubble raft's engine against what its page states.

Every figure in the page's sentences is asserted here: the gap that runs at 5.4 % of what a perfect row withstands and
spreads over 2.9 bubbles, the foreign bubble that makes it 23.3 %, softer and stiffer rafts; copper's 8.69 GPa, its 4.1
and 41 MPa, the bend of 4 mm. The push at which the gap runs is found a second way, by letting the row creep.
"""

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.bubbleraft import CASES
from staunlabor.domain.experiments import bubble_raft as engine
from staunlabor.domain.experiments.bubble_raft import Raft

#: Wikipedia, "Dislocation": "measured shear stresses in the range of 0.5 to 10 MPa".
MEASURED_PA = (0.5e6, 10e6)
#: Bragg and Nye 1947, p. 478: bubbles' width in mm, and over how many of them a dislocation reached.
BRAGG_NYE = ((1.9, 6), (0.76, 12), (0.30, 50))

PAGE = Raft()
FOREIGN = Raft(row="foreign")


def creeps_out(raft: Raft, steps: int) -> bool:
    """Whether the gap leaves the row within ``steps`` time steps under a steady push."""
    row = engine.at_rest(raft)
    for _ in range(steps // 50):
        row = engine.advance(raft, row, 50)
        if engine.slipped(row):
            return True
    return False


def test_the_gap_runs_at_a_twentieth_of_what_a_perfect_row_withstands():
    shown = engine.figures(PAGE)
    assert shown.needed_percent == pytest.approx(5.4, abs=0.05)
    assert 100 / shown.needed_percent == pytest.approx(18.4, abs=0.05)
    assert shown.starts_percent == shown.needed_percent
    assert engine.figures(replace(PAGE, row="perfect")).needed_percent == 100


def test_a_row_left_to_creep_runs_just_above_that_push_and_stays_just_below():
    needed = engine.figures(PAGE).needed_percent
    assert creeps_out(replace(PAGE, push_percent=needed * 1.02), 40_000)
    assert not creeps_out(replace(PAGE, push_percent=needed * 0.98), 40_000)


def test_a_foreign_bubble_stops_the_gap_until_the_push_is_four_times_as_strong():
    shown = engine.figures(FOREIGN)
    assert shown.starts_percent == pytest.approx(5.4, abs=0.05)
    assert shown.needed_percent == pytest.approx(23.3, abs=0.06)
    assert shown.needed_percent / shown.starts_percent == pytest.approx(4.3, abs=0.05)
    assert creeps_out(replace(FOREIGN, push_percent=24.0), 20_000)
    held = replace(FOREIGN, push_percent=22.5)
    row = engine.advance(held, engine.at_rest(held), 20_000)
    # Stuck right before the foreign bubble: every bubble right of it has slipped, it and those left of it have not.
    assert [u > 0.5 for u in row] == [i > engine.FOREIGN for i in range(engine.BUBBLES)]


def test_the_more_firmly_the_foreign_bubble_holds_the_stronger_the_push():
    pushes = [engine.figures(replace(FOREIGN, foreign_percent=h)).needed_percent for h in (5, 50, 100)]
    assert pushes == [pytest.approx(7.0, abs=0.05), pytest.approx(23.3, abs=0.06), pytest.approx(43.8, abs=0.05)]


def test_stiffer_rafts_spread_the_gap_and_let_it_run_more_easily():
    rows = [(k, engine.figures(replace(PAGE, stiffness=k))) for k in (1.0, 2.0, 4.0, 8.0)]
    assert [round(f.needed_percent, 1) for _, f in rows] == [46.4, 22.4, 5.4, 0.5]
    assert [round(f.spread, 1) for _, f in rows] == [1.3, 2.2, 2.9, 4.3]


def test_bragg_and_nyes_gaps_were_wider_than_any_of_the_models():
    reach = [bubbles for _, bubbles in BRAGG_NYE]
    assert reach == sorted(reach)
    assert engine.figures(replace(PAGE, stiffness=engine.STIFFEST)).spread < reach[0]


def test_no_stiffness_and_no_foreign_bubble_needs_more_than_the_perfect_row():
    for k in range(1, 9):
        for h in (5, 100):
            shown = engine.figures(Raft("foreign", float(k), 6.0, float(h)))
            assert shown.starts_percent - 0.01 <= shown.needed_percent <= 100.1, (k, h)


def test_a_perfect_row_leans_and_springs_back_or_gives_way_all_at_once():
    assert engine.leaning(50) == pytest.approx(1 / 12)
    assert engine.leaning(100) == pytest.approx(0.25)
    held = Raft(row="perfect", push_percent=99.0)
    row = engine.advance(held, engine.at_rest(held), 5000)
    assert max(row) == min(row) == pytest.approx(engine.leaning(99.0), abs=1e-6)
    assert max(abs(u) for u in engine.advance(replace(held, push_percent=0.0), row, 500)) < 1e-9
    over = replace(held, push_percent=105.0)
    assert creeps_out(over, 1000)
    pushed = engine.advance(over, engine.at_rest(over), 60)
    assert max(pushed) == min(pushed)


def test_the_page_starts_with_a_gap_that_runs_out():
    # 6 % is just over the 5.4: 132 of the model's seconds, 11 in the picture at twelve a second.
    row, steps = engine.at_rest(PAGE), 0
    while not engine.slipped(row):
        row, steps = engine.advance(PAGE, row, 10), steps + 10
    assert steps * engine.DT / 12 == pytest.approx(11, abs=0.3)


def test_the_slip_pays_each_bubble_the_same_way_but_not_at_the_same_time():
    # Halfway, those right of the gap are through and those left of it have not begun.
    row = engine.advance(PAGE, engine.at_rest(PAGE), 2200)
    assert row[0] < 0.05
    assert row[-1] > 0.99
    assert sum(0.1 < u < 0.9 for u in row) <= 4


def test_copper_perfect_and_with_dislocations():
    few, many = engine.copper(1e12), engine.copper(1e14)
    assert few.ideal_pa / 1e9 == pytest.approx(8.69, abs=0.005)
    assert few.strength_pa / 1e6 == pytest.approx(4.1, abs=0.05)
    assert many.strength_pa / 1e6 == pytest.approx(41, abs=0.1)
    assert many.strength_pa / few.strength_pa == pytest.approx(10)
    assert few.ideal_pa / few.strength_pa == pytest.approx(2100, rel=0.02)
    assert few.bend_m == pytest.approx(0.004)
    least, most = MEASURED_PA
    assert few.ideal_pa / most == pytest.approx(870, abs=5)
    assert few.ideal_pa / least == pytest.approx(17_000, rel=0.03)
    # The slider's ends: 0.4 and 410 MPa, still a twentieth of the perfect crystal's.
    assert engine.copper(1e10).strength_pa / 1e6 == pytest.approx(0.4, abs=0.05)
    assert engine.copper(1e16).strength_pa / 1e6 == pytest.approx(410, abs=1)
    assert few.ideal_pa / engine.copper(1e16).strength_pa == pytest.approx(21, abs=0.3)


def test_the_course_notes_estimate_is_some_thirty_times():
    # DoITPoMS: Gb/(2πh) with b/h = 2/√3 against 3G·exp(−2π), a gap one spacing wide.
    whole, gap = 1 / (math.pi * math.sqrt(3)), 3 * math.exp(-2 * math.pi)
    assert (1 / whole, 1 / gap) == (pytest.approx(5.4, abs=0.05), pytest.approx(178.5, abs=0.1))
    assert whole / gap == pytest.approx(33, abs=0.3)


def test_the_time_step_is_short_enough_for_the_stiffest_raft():
    # Twice the inverse of the steepest slope: 4k from the neighbours, 2π·2 from the firmest valley.
    assert 2 / (4 * engine.STIFFEST + 2 * math.pi * 2) > engine.DT


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"row": "two"}, "one of perfect"),
        ({"stiffness": 0.9}, "1 to 8"),
        ({"stiffness": math.nan}, "1 to 8"),
        ({"push_percent": 111.0}, "0 to 110"),
        ({"foreign_percent": 4.0}, "5 to 100"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        engine.figures(replace(PAGE, **change))


def test_copper_refuses_other_densities():
    for per_m2 in (9e9, 2e16, math.nan):
        with pytest.raises(ValueError, match="1e10 to 1e16"):
            engine.copper(per_m2)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)
