"""The sea's salt: the engine against the numbers its page states and against what its sources print.

Every figure in the page's sentences is asserted here: the salt of a litre of the sea and of the rivers, the yearly load and what it is made of, how
long each ion and the water stay, the fresh sea after ten to five hundred million years, today's sea with more, with less and with no salt from the
rivers, the sea that loses nothing, Joly's rule on each; the refusals; the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import seasalt_figures as figures
from staunlabor.domain.experiments.ocean_salt import (
    IONS,
    SEA_L,
    SOLUBLE_G_L,
    Setup,
    residence_years,
    river_g_a,
    river_g_l,
    stock_g_l,
    water_years,
)

pytestmark = pytest.mark.unit

TODAY = Setup(start="today")
#: The table's own rounded times, years.
PRINTED = {
    "chloride": 1e8,
    "sodium": 7e7,
    "magnesium": 1e7,
    "sulfate": 1e7,
    "potassium": 7e6,
    "calcium": 1e6,
    "bicarbonate": 1e5,
}
#: What other sources give sodium, years: the open textbook "Introduction to Oceanography" (Webb), table 5.2.1, and encyclopedia.com's
#: "Ocean Chemical Processes".
ELSEWHERE = (68e6, 80e6)
#: The U.S. Geological Survey's estimate of the rivers' load, "tons" a year.
SURVEY = 4e9
#: A US (short) ton in tonnes; the survey does not say which ton it means.
US_TON = 0.90718474
#: The Earth's age, years (Wikipedia, "Age of Earth": 4.54 ± 0.05 billion).
EARTH = 4.54e9
#: Holmes 1913: the sea's sodium and the rivers' yearly, tons; his age with all corrections, and Joly's own range.
HOLMES = (12_600e12, 156e6)


def test_a_litre_of_the_sea_holds_thirty_five_grams_and_one_of_the_rivers_a_tenth_of_a_gram():
    now = figures(TODAY)
    assert now.salt_g_l == pytest.approx(35.0, abs=0.05)
    assert river_g_l() == pytest.approx(0.105, abs=0.0005)
    assert now.salt_g_l / now.river_g_l == pytest.approx(333, abs=1)
    chloride, sodium = now.ions_g_l[0], now.ions_g_l[1]
    assert (round(chloride, 1), round(sodium, 1)) == (19.5, 10.6)
    assert (chloride + sodium) / now.salt_g_l == pytest.approx(0.86, abs=0.005)


def test_the_rivers_bring_three_and_a_half_billion_tonnes_a_year_mostly_dissolved_lime():
    assert river_g_a() / 1e15 == pytest.approx(3.48, abs=0.005)
    lime = sum(IONS[name].river_mol_a * IONS[name].g_mol for name in ("calcium", "bicarbonate"))
    salt = sum(IONS[name].river_mol_a * IONS[name].g_mol for name in ("sodium", "chloride"))
    assert lime / river_g_a() == pytest.approx(0.70, abs=0.005)
    assert salt / river_g_a() == pytest.approx(0.13, abs=0.005)
    assert 1 - river_g_a() / 1e6 / SURVEY == pytest.approx(0.13, abs=0.005)
    # In US tons of 907.18 kg the estimate would be smaller, and the table nearer to it.
    assert pytest.approx(3.6, abs=0.05) == SURVEY * US_TON / 1e9
    assert 1 - river_g_a() / 1e6 / (SURVEY * US_TON) == pytest.approx(0.04, abs=0.005)
    # All of the sea's salt, at this rate.
    assert figures(TODAY).salt_g_l * SEA_L / river_g_a() / 1e6 == pytest.approx(14, abs=0.2)


def test_each_ion_stays_as_long_as_the_table_says_to_its_one_digit():
    assert list(PRINTED) == list(IONS)
    for name, printed in PRINTED.items():
        digit = 10 ** math.floor(math.log10(printed))
        assert round(residence_years(name) / digit) * digit == pytest.approx(printed), name


def test_the_times_the_page_states():
    millions = {name: residence_years(name) / 1e6 for name in IONS}
    assert ELSEWHERE[0] < residence_years("sodium") < ELSEWHERE[1]
    assert millions["chloride"] == pytest.approx(107, abs=0.5)
    assert millions["sodium"] == pytest.approx(72, abs=0.5)
    assert millions["magnesium"] == pytest.approx(14, abs=0.5)
    assert millions["calcium"] == pytest.approx(1.1, abs=0.05)
    assert residence_years("bicarbonate") == pytest.approx(100_000, rel=0.01)
    assert residence_years("sodium") / water_years() == pytest.approx(1700, abs=20)
    # Of the way to its end, what is left after one stay.
    assert math.exp(-1) == pytest.approx(0.37, abs=0.005)
    assert water_years() == pytest.approx(42_000, abs=500)


def test_an_ion_is_as_much_denser_in_the_sea_as_it_outstays_the_water():
    for name, about, spread in (("sodium", 1700, 10), ("calcium", 26, 0.5)):
        ion = IONS[name]
        assert ion.sea_mol_l / ion.river_mol_l == pytest.approx(about, abs=spread)
    for name, ion in IONS.items():
        # The table's loads and concentrations are rounded, each by itself.
        assert residence_years(name) / water_years() == pytest.approx(ion.sea_mol_l / ion.river_mol_l, rel=0.05), name


@pytest.mark.parametrize(
    ("age", "salt", "clock"),
    [(10, 6.3, 9.3), (72, 21.2, 45.4), (100, 24.7, 53.9), (300, 33.7, 70.5), (500, 34.8, 71.5)],
)
def test_a_fresh_sea_fills_ever_more_slowly_and_jolys_rule_stops_with_it(age: float, salt: float, clock: float):
    then = figures(Setup(age_myr=float(age)))
    assert then.salt_g_l == pytest.approx(salt, abs=0.05)
    assert (then.clock_years or 0) / 1e6 == pytest.approx(clock, abs=0.05)
    assert (then.clock_years or 0) < residence_years("sodium")


def test_todays_sea_stays_as_it_is_and_follows_the_rivers_when_they_change():
    for age in (0.0, 72.0, 500.0):
        now = figures(Setup(start="today", age_myr=age))
        assert now.salt_g_l == pytest.approx(figures(TODAY).salt_g_l)
        assert now.in_gt == pytest.approx(now.out_gt)
    assert figures(Setup("today", "share", 500.0, 2.0)).salt_g_l == pytest.approx(69.8, abs=0.05)
    assert figures(Setup("today", "share", 100.0, 0.0)).salt_g_l == pytest.approx(10.3, abs=0.05)
    assert figures(Setup("today", "share", 100.0, 0.0)).clock_years is None


def test_where_nothing_leaves_jolys_rule_is_right_and_the_sea_would_be_brine():
    for age in (10.0, 72.0, 500.0):
        assert figures(Setup(loss="none", age_myr=age)).clock_years == pytest.approx(age * 1e6)
        assert figures(Setup(loss="none", age_myr=age)).out_gt == 0
    assert figures(Setup(loss="none", age_myr=100.0)).salt_g_l == pytest.approx(248, abs=0.5)
    assert (
        figures(Setup(loss="none", age_myr=144.0)).salt_g_l
        < SOLUBLE_G_L
        < figures(Setup(loss="none", age_myr=146.0)).salt_g_l
    )
    assert figures(Setup("today", "none", 72.0)).sodium_g_l == pytest.approx(21.2, abs=0.05)


def test_holmes_numbers_give_eighty_one_million_years_and_the_earth_is_fifty_times_older_than_a_ninety_million_year_sea():
    sea, rivers = HOLMES
    assert sea / rivers / 1e6 == pytest.approx(80.8, abs=0.05)
    assert pytest.approx(50, abs=0.5) == EARTH / 90e6


def test_the_stock_solves_its_balance():
    page = Setup(start="today", rivers=1.7)
    for name in IONS:
        tau = residence_years(name) / 1e6
        step = tau * 1e-4
        slope = (stock_g_l(page, name, 5 + step) - stock_g_l(page, name, 5 - step)) / (2 * step)
        today = IONS[name].sea_mol_l * IONS[name].g_mol
        assert slope == pytest.approx((1.7 * today - stock_g_l(page, name, 5)) / tau, rel=1e-6, abs=1e-9), name


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"start": "salty"}, "fresh, today"),
        ({"loss": "all"}, "share, none"),
        ({"age_myr": -1.0}, "0 to 500"),
        ({"age_myr": math.nan}, "0 to 500"),
        ({"rivers": 2.1}, "0 to 2"),
    ],
)
def test_it_refuses_what_is_no_sea(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_it_refuses_an_unknown_ion_and_a_time_before_the_start():
    with pytest.raises(ValueError, match="the ion is one of chloride"):
        residence_years("gold")
    with pytest.raises(ValueError, match="naught or more"):
        stock_g_l(TODAY, "sodium", -1.0)


def test_the_check_cases_hold():
    from staunlabor.domain.checks.seasalt import CASES

    assert [case.key for case in CASES] == ["salty", "load", "stays", "joly", "clock", "kept"]
    for case in CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert [case.key for case in CASES if case.derived] == ["clock", "kept"]
    assert [round(case.expected(), 1) for case in CASES if case.derived] == [70.5, 21.2]
