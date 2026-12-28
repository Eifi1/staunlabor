"""The egg without a shell: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: what becomes of a shell of 6 g, the least vinegar for it, the shell left after a day, the
time with one glass, with more of it and with fresh vinegar, the glass that never suffices; the school experiment the pace is fitted to and where
the model misses it; the stirred shells of a laboratory; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eggshell_figures as figures
from staunlabor.domain.experiments.eggshell_acid import (
    ACID_G_MOL,
    CHALK_G_MOL,
    CHANGES,
    HOURS,
    SALT_G_MOL,
    SHELL,
    STRENGTH,
    VINEGAR,
    Setup,
    moment,
    split,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
CORNERS = [Setup(*corner) for corner in itertools.product(VINEGAR, STRENGTH, SHELL, CHANGES, HOURS)]
#: Au-Yeung and others: the hours until the shell was gone, by the vinegar's share in 200 mL; at a quarter it never was in their time.
STUDENTS_H = {1.0: 70.5, 0.75: 83.75, 0.5: 132.75}
#: Strelec and others 2023: eggshell pieces, stirred, in 7.5 % acetic acid, 2.4 mol of it to 1 mol of carbonate; left after four hours, read
#: off their figure 3, about 4 %.
STIRRED_RATIO = 2.4
STIRRED_LEFT = 0.04


def test_a_shell_of_six_grams_becomes_gas_and_a_dissolved_salt():
    end = figures(replace(PAGE, hours=120.0)).now
    assert (end.left, end.chalk_g) == (0.0, 0.0)
    assert end.gas_l == pytest.approx(1.37, abs=0.005)
    assert end.salt_g == pytest.approx(9.0, abs=0.05)
    assert end.calcium_g == pytest.approx(2.28, abs=0.005)
    assert moment(PAGE, 0).chalk_g == pytest.approx(5.7)


def test_the_carbonate_splits_into_forty_forty_four_and_sixteen_hundredths():
    assert [round(100 * share) for share in split()] == [40, 44, 16]
    assert sum(split()) == pytest.approx(1)


def test_no_mass_is_lost_carbonate_and_acid_weigh_what_salt_gas_and_water_do():
    # CaCO3 + 2 CH3COOH against Ca(CH3COO)2 + CO2 + H2O.
    assert pytest.approx(SALT_G_MOL + split()[1] * CHALK_G_MOL + 18.015, abs=0.01) == CHALK_G_MOL + 2 * ACID_G_MOL


def test_the_least_vinegar_for_the_shell_is_137_millilitres():
    assert figures(PAGE).need_ml == pytest.approx(137, abs=0.5)
    assert figures(replace(PAGE, strength=10.0)).need_ml == pytest.approx(68, abs=0.5)
    assert figures(replace(PAGE, vinegar_ml=400.0)).need_ml == pytest.approx(figures(PAGE).need_ml)
    assert figures(PAGE).takes_g == pytest.approx(8.3, abs=0.05)


def test_after_a_day_about_half_the_shell_is_left_and_a_third_of_the_acid_gone():
    day = figures(replace(PAGE, hours=24.0)).now
    assert round(100 * day.left) == 53
    assert day.strength == pytest.approx(3.4, abs=0.05)


def test_one_glass_takes_seventy_hours_twice_as_much_fifty_one_and_so_does_fresh_vinegar():
    assert figures(PAGE).done_h == pytest.approx(70.5)
    assert figures(replace(PAGE, vinegar_ml=400.0)).done_h == pytest.approx(51.2, abs=0.05)
    assert figures(replace(PAGE, change="day")).done_h == pytest.approx(51.3, abs=0.05)
    assert figures(replace(PAGE, strength=10.0)).done_h == pytest.approx(26, abs=0.5)


def test_vinegar_that_barely_suffices_takes_eleven_days():
    done = figures(replace(PAGE, vinegar_ml=137.0)).done_h
    assert done is not None
    assert round(done / 24) == 11


def test_a_hundred_millilitres_leave_a_quarter_of_the_shell_unless_they_are_changed():
    small = replace(PAGE, vinegar_ml=100.0)
    assert figures(small).done_h is None
    assert round(100 * figures(small).stays) == 27
    assert moment(small, 1e4).left == pytest.approx(figures(small).stays)
    assert figures(replace(small, change="day")).done_h == pytest.approx(77, abs=0.5)


def test_the_school_experiment_is_met_where_it_was_fitted_and_missed_when_diluted():
    model = {share: figures(replace(PAGE, strength=5 * share)) for share in (1.0, 0.75, 0.5, 0.25)}
    assert model[1.0].done_h == pytest.approx(STUDENTS_H[1.0])
    assert model[0.75].done_h == pytest.approx(149, abs=0.5)
    assert model[0.75].done_h > 1.7 * STUDENTS_H[0.75]
    assert STUDENTS_H[0.5] > STUDENTS_H[0.75] > STUDENTS_H[1.0]
    assert model[0.5].done_h is None
    assert round(100 * model[0.25].stays) == 63
    # Half vinegar did dissolve the shell: with 6 g of shell it must have had at least 6.8 g of acid in 100 mL before it was thinned.
    assert 2 * 5 * model[1.0].need_ml / 200 == pytest.approx(6.8, abs=0.05)


def test_the_last_of_the_acid_hardly_works_in_the_laboratory():
    assert pytest.approx(1.2) == STIRRED_RATIO / 2
    # Of the acid some 80 % had worked when the shells stopped dissolving.
    assert pytest.approx(0.80, abs=0.01) == (1 - STIRRED_LEFT) / (STIRRED_RATIO / 2)


@pytest.mark.parametrize("setup", CORNERS)
def test_at_every_corner_of_the_sliders_the_shell_only_shrinks_and_nothing_goes_below_naught(setup: Setup):
    course = [moment(setup, hours) for hours in range(0, 121, 4)]
    assert all(b.left <= a.left + 1e-12 for a, b in itertools.pairwise(course))
    assert all(0 <= m.left <= 1 and 0 <= m.strength <= setup.strength for m in course)
    shown = figures(setup)
    assert (shown.done_h is None) == (shown.stays > 0)
    if shown.done_h is not None:
        assert moment(setup, shown.done_h).left == pytest.approx(0, abs=1e-9)
        assert moment(setup, 0.99 * shown.done_h).left > 0


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"vinegar_ml": 99.0}, "100 to 400"),
        ({"strength": 11.0}, "1 to 10"),
        ({"shell_g": float("nan")}, "4 to 9"),
        ({"hours": -1.0}, "0 to 120"),
        ({"change": "twice"}, "none, day"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_a_time_that_is_none_is_refused():
    for hours in (-1.0, float("inf")):
        with pytest.raises(ValueError, match="naught or more"):
            moment(PAGE, hours)


def test_every_check_case_holds():
    held = {r.key: r for r in results("vinegaregg")}
    assert set(held) == {"calcium", "litre", "need", "gas", "day", "changed"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['litre'].expected:.2f} {held['litre'].measured:.2f}" == "4.95 5.00"
    assert f"{held['need'].expected:.1f} {held['gas'].expected:.2f}" == "136.8 1.37"
    assert f"{held['day'].expected:.2f} {held['changed'].expected:.1f}" == "3.00 51.3"
