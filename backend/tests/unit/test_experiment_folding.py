"""The thread that folds itself (``protein_folding.py``, the page ``folding``): what the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace
from statistics import median

import pytest

from staunlabor.domain.checks.folding import CASES
from staunlabor.domain.experiments import protein_folding as engine
from staunlabor.domain.experiments.protein_folding import Setup

#: Dill proposed the model; Levinthal pointed out the contradiction (Wikipedia).
MODEL_YEAR, PARADOX_YEAR = 1985, 1969
#: OEIS A001411: self-avoiding walks of 3, 7, 12 and 19 steps on the square lattice.
WALKS = {4: 36, 8: 2172, 13: 324_932, 20: 335_116_620}


@pytest.mark.parametrize("beads", engine.THREADS)
def test_all_shapes_are_the_published_walks_without_turns_and_mirror_images(beads: int):
    assert len(engine.THREADS[beads]) == beads
    assert engine.figures(Setup(beads=beads)).total == (WALKS[beads] - 4) / 8 + 1


def test_the_threads_have_as_many_shapes_and_best_ones_as_the_page_says():
    shown = {beads: engine.figures(Setup(beads=beads)) for beads in engine.THREADS}
    assert {b: (f.total, f.best, f.goal) for b, f in shown.items()} == {
        4: (5, 1, 1),
        8: (272, 1, 3),
        13: (40_617, 1, 6),
        20: (41_889_578, 2, 9),
    }
    twenty = shown[20]
    # "Eighteen million without a contact, 48 with eight, two with nine"; fourteen million looked at on average.
    assert (twenty.counts[0], twenty.counts[8], twenty.counts[9]) == (18_049_040, 48, 2)
    assert twenty.blind == pytest.approx(13.96e6, rel=1e-3)


@pytest.mark.parametrize("beads", engine.THREADS)
def test_the_best_fold_the_button_lays_has_the_most_contacts(beads: int):
    cells = engine.laid(beads, engine.BEST[beads])
    assert len(set(cells)) == beads
    assert engine.contacts(beads, cells) == engine.figures(Setup(beads=beads)).goal


def test_four_quarter_turns_to_the_left_fold_the_thread_of_eight():
    # The hint: beads 2, 3, 6 and 7, each to the left.
    cells = engine.laid(8)
    for bead in (2, 3, 6, 7):
        turned = engine.turned(cells, bead - 1, 1)
        assert turned is not None
        cells = turned
    assert engine.contacts(8, cells) == 3


def test_a_change_that_would_cross_the_thread_is_refused():
    folded = engine.laid(4, "RUL")
    assert engine.turned(folded, 2, 1) is None
    assert engine.flipped(folded, 0) is None
    assert engine.flipped(engine.laid(4), 1) is None
    assert engine.flipped(folded, 1) is None
    assert engine.flipped(engine.laid(4, "RUR"), 1) == ((0, 0), (0, 1), (1, 1), (2, 1))


def test_laid_by_hand_a_best_fold_counts_as_found_and_the_draw_stays():
    setup = Setup(beads=8)
    thread = engine.placed(setup, engine.begin(setup), engine.laid(8, engine.BEST[8]))
    assert (thread.contacts, thread.first, thread.steps, thread.draw) == (3, 0, 0, setup.seed)
    less = engine.placed(setup, engine.begin(setup), engine.laid(8, "RULUUUU"))
    assert (less.contacts, less.first) == (1, None)


def test_the_page_s_first_run_finds_a_best_fold_after_73_308_steps():
    thread = engine.walk(Setup(), engine.begin(Setup()), 200_000, stop=True)
    assert (thread.contacts, thread.first, thread.steps, thread.folded) == (9, 73_308, 73_308, 1)
    # In pieces it is the same run.
    half = engine.walk(Setup(), engine.begin(Setup()), 40_000, stop=True)
    assert engine.walk(Setup(), half, 200_000, stop=True) == thread


def test_eleven_runs_need_16_000_to_180_000_steps_half_of_them_under_81_000():
    firsts = []
    for seed in range(1, 12):
        setup = Setup(seed=seed)
        firsts.append(engine.walk(setup, engine.begin(setup), 300_000, stop=True).first)
    assert None not in firsts
    assert (min(firsts), median(firsts), max(firsts)) == (16_121, 80_933, 179_950)
    # Against looking at one shape after the other: more than 170 times fewer.
    assert 170 < engine.figures(Setup()).blind / median(firsts) < 175


def test_too_cold_it_stays_caught_and_too_hot_it_hardly_folds():
    cold = Setup(temperature=0.15)
    caught = engine.walk(cold, engine.begin(cold), 300_000)
    assert caught.first is None and caught.contacts == 6
    hot = Setup(temperature=2.0)
    loose = engine.walk(hot, engine.begin(hot), 300_000)
    assert loose.first is None and loose.contacts <= 2


@pytest.mark.parametrize(("temperature", "per_cent"), [(0.2, 85), (0.3, 42), (0.45, 6), (1.0, 0.01)])
def test_the_long_thread_s_share_of_the_time_in_a_best_shape(temperature: float, per_cent: float):
    assert 100 * engine.share(20, temperature) == pytest.approx(per_cent, rel=0.05)


def test_a_jolt_opens_a_single_contact_in_37_per_cent_of_cases_at_1_and_11_at_0_45():
    assert 100 * math.exp(-1 / 1.0) == pytest.approx(37, abs=0.5)
    assert 100 * math.exp(-1 / Setup().temperature) == pytest.approx(11, abs=0.5)


def test_the_run_keeps_to_boltzmann_s_shares():
    setup = Setup(beads=8, temperature=0.5)
    thread = engine.walk(setup, engine.begin(setup), 500_000)
    assert thread.folded / thread.steps == pytest.approx(engine.share(8, 0.5), rel=0.04)
    # The equation by hand: every bent shape twice, for its mirror image.
    weights = [(2 * 179 - 1), 2 * 81 * math.exp(2), 2 * 11 * math.exp(4), 2 * math.exp(6)]
    assert engine.share(8, 0.5) == pytest.approx(weights[3] / sum(weights))


def test_a_real_protein_tried_shape_by_shape_outlasts_the_universe_from_32_amino_acids_on():
    shown = engine.figures(Setup())
    assert shown.log_shapes == pytest.approx(math.log10(2.7e95), abs=0.01)
    assert shown.log_years == pytest.approx(math.log10(8.4e75), abs=0.01)
    assert len(str(3**200)) == 96
    assert shown.outlasts == 32
    assert 10 ** engine.levinthal(31)[1] == pytest.approx(1.2e10, rel=0.02)
    assert 10 ** engine.levinthal(32)[1] == pytest.approx(1.1e11, rel=0.02)
    assert 10 ** engine.levinthal(20)[1] == pytest.approx(0.39, rel=0.02)
    # The page's own rate, not Levinthal's: a thousandth of a second leaves room for a thousand million shapes.
    assert engine.TRIED_PER_S / 1000 == 1e9


def test_the_years_of_the_model_and_the_paradox_are_quoted_as_they_stand():
    assert (MODEL_YEAR, PARADOX_YEAR) == (1985, 1969)


def test_bad_input_is_refused():
    for bad in ({"beads": 9}, {"temperature": 0.05}, {"temperature": math.nan}, {"seed": -1}, {"residues": 151}):
        with pytest.raises(ValueError):
            Setup(**bad)
    with pytest.raises(ValueError):
        engine.walk(Setup(), engine.begin(Setup()), -1)
    assert replace(Setup(), beads=4).beads == 4


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
