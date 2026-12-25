"""The chain from uranium to lead (the page ``decaychain``): every figure its prose states, the doubling against Bateman's
formula in exact fractions of high precision, the refusals and the checks."""

from __future__ import annotations

import math
from dataclasses import replace
from decimal import Decimal, localcontext
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import uranium_chain as engine

YEAR = engine.YEAR_S
DAY = engine.DAY_S
FRESH = engine.Sample()
RADIUM = engine.Sample(first=5)
RADON = engine.Sample(first=6)


def _at(sample: engine.Sample, seconds: float) -> engine.SampleFigures:
    return engine.figures(replace(sample, seconds=seconds))


def _bateman(first: int, last: int, seconds: float) -> float:
    """The atoms at ``last`` by Bateman's formula, with a hundred and fifty digits against the cancelling."""
    with localcontext() as context:
        context.prec = 150
        rates = [Decimal(2).ln() / Decimal(s.half_life_s) for s in engine.CHAIN[first : last + 1]]
        total = Decimal(0)
        for i, rate in enumerate(rates):
            below = Decimal(1)
            for j, other in enumerate(rates):
                if j != i:
                    below *= other - rate
            total += (-rate * Decimal(seconds)).exp() / below
        for rate in rates[:-1]:
            total *= rate
        return float(total)


@pytest.mark.parametrize("first", [0, 5, 6, 11])
@pytest.mark.parametrize("seconds", [10.0, 16_200.0, YEAR, 1e5 * YEAR, 1e10 * YEAR])
def test_doubling_agrees_with_batemans_formula_at_every_station(first: int, seconds: float) -> None:
    atoms = engine.figures(engine.Sample(first, seconds)).atoms
    for last in range(first, len(engine.CHAIN)):
        exact = _bateman(first, last, seconds)
        if exact > 1e-290:
            assert atoms[last] == pytest.approx(exact, rel=1e-11)


@pytest.mark.parametrize("first", range(13))
def test_no_atom_is_lost_or_made(first: int) -> None:
    for seconds in (10.0, 1e6, 1e12, 3e17):
        atoms = engine.figures(engine.Sample(first, seconds)).atoms
        assert sum(atoms) == pytest.approx(1, abs=1e-13)
        assert all(atom == 0 for atom in atoms[:first])


def test_fourteen_decays_lead_from_uranium_to_lead() -> None:
    alphas = sum(station.alpha for station in engine.CHAIN)
    betas = len(engine.CHAIN) - alphas
    assert (alphas, betas) == (8, 6)
    assert 238 - 4 * alphas == 206
    assert 92 - 2 * alphas + betas == 82
    # The mass numbers in the names follow the kinds of decay.
    masses = [int("".join(c for c in s.name.split("-")[1] if c.isdigit())) for s in engine.CHAIN] + [206]
    for station, before, after in zip(engine.CHAIN, masses, masses[1:], strict=False):
        assert before - after == (4 if station.alpha else 0)


def test_after_a_year_two_daughters_are_in_step_and_the_sample_decays_three_times_as_often() -> None:
    year = engine.figures(FRESH)
    assert year.in_step == 2
    assert year.total == pytest.approx(3, abs=1e-3)
    # "After a good four months": 136 days.
    assert _at(FRESH, 135 * DAY).in_step < 2
    assert _at(FRESH, 137 * DAY).in_step == 2
    assert 4 < 137 / 30.4 < 5


def test_all_thirteen_are_in_step_after_one_and_a_half_million_years() -> None:
    assert _at(FRESH, 1.45e6 * YEAR).in_step < 13
    assert _at(FRESH, 1.55e6 * YEAR).in_step == 13
    assert _at(FRESH, 1e10 * YEAR).in_step == 13


def test_half_the_uranium_is_lead_after_its_half_life() -> None:
    half = _at(FRESH, 4.463e9 * YEAR)
    assert half.atoms[0] == pytest.approx(0.5)
    assert half.atoms[14] == pytest.approx(0.5, abs=1e-3)


def test_radium_has_five_in_step_after_22_days_and_all_eight_after_110_years() -> None:
    assert _at(RADIUM, 21 * DAY).in_step < 5
    assert _at(RADIUM, 22 * DAY).in_step == 5
    assert _at(RADIUM, 109 * YEAR).in_step == 5
    assert _at(RADIUM, 111 * YEAR).in_step == 8


def test_radon_decays_almost_five_times_as_often_after_five_hours() -> None:
    assert _at(RADON, 5 * 3600).total == pytest.approx(4.83, abs=0.01)


def test_radon_gone_leaves_lead_210() -> None:
    later = _at(RADON, YEAR)
    assert later.atoms[6] < 1e-3
    assert engine.CHAIN[later.most].name == "Pb-210"
    late = _at(RADON, 1e10 * YEAR)
    assert (late.most, late.in_step, late.atoms[14]) == (14, 0, pytest.approx(1))


def test_a_gram_of_old_uranium_keeps_three_atoms_of_polonium_214() -> None:
    gram = engine.old_gram()
    assert gram[10] == pytest.approx(2.94, abs=0.01)
    for atoms, station in zip(gram, engine.CHAIN, strict=True):
        assert atoms * math.log(2) / station.half_life_s == pytest.approx(12_400, rel=0.01)
    # As the aged sample has them, to the little that decays meanwhile.
    aged = _at(FRESH, 1e7 * YEAR).atoms
    for atoms, share in zip(gram, aged, strict=False):
        assert atoms / gram[0] == pytest.approx(share / aged[0], rel=1e-3)


def test_a_tonne_of_uranium_holds_a_third_of_a_gram_of_radium() -> None:
    gram = engine.old_gram()
    assert 1e6 * gram[5] / gram[0] * 226 / 238 == pytest.approx(0.34, abs=0.005)


def test_with_uranium_234_there_the_wait_is_thorium_230s() -> None:
    """The EPA report's 500,000 years: thorium-230 alone is then within one or two per cent."""
    assert 1 - 2 ** (-500_000 * YEAR / engine.CHAIN[4].half_life_s) == pytest.approx(0.99, abs=0.001)


def test_the_course_doubles_from_ten_seconds_to_ten_billion_years() -> None:
    course = engine.course(0)
    assert 10 <= course[0].seconds < 20
    assert course[-1].seconds == engine.SECONDS[1]
    for one, other in pairwise(course):
        assert other.seconds == pytest.approx(2 * one.seconds)
    assert course[30].ticks == pytest.approx(_at(FRESH, course[30].seconds).ticks, rel=1e-12)
    # "Some seventy doublings" from about a tenth of a millisecond.
    steps = math.ceil(math.log2(math.log(2) / engine.CHAIN[10].half_life_s * engine.SECONDS[1]))
    assert 68 <= steps <= 72
    assert 1e-4 < engine.SECONDS[1] / 2**steps < 3e-4


@pytest.mark.parametrize("first", [-1, 13, 14])
def test_it_refuses_a_station_it_cannot_begin_with(first: int) -> None:
    with pytest.raises(ValueError, match="whole number, 0 to 12"):
        engine.Sample(first=first)


@pytest.mark.parametrize("seconds", [0.0, 9.0, 4e17, math.nan, math.inf])
def test_it_refuses_a_time_out_of_range(seconds: float) -> None:
    with pytest.raises(ValueError, match="ten seconds to ten billion years"):
        engine.Sample(seconds=seconds)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    rows = {r.key: r for r in results("decaychain")}
    assert set(rows) == {"fourteen", "three", "radium", "natural", "progeny", "month"}
    assert all(row.deviation <= row.tolerance for row in rows.values())
    assert [key for key, row in rows.items() if row.derived] == ["month"]
    assert 100 * (1 - rows["fourteen"].measured / 14) == pytest.approx(0.15, abs=0.005)
    assert rows["natural"].measured == pytest.approx(0.00546, abs=5e-6)
    assert rows["month"].measured == pytest.approx(99.57, abs=0.005)
    missing = 100 * 2 ** (-30 / 3.8215)
    assert missing == pytest.approx(0.43, abs=0.005)
