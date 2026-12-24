"""The peppered moth's engine against Haldane's reckoning and the counts its page states.

Every figure in the page's catalogue sentences is asserted here: 98 % dark within fifty
years; 93 and 12 % at Caldy Common in 1959 and 1998 and its 6 to 11 % pale moths; the 45
years, the 43 % and the smooth curve's 49 %; 30, 46 and seven in ten hidden copies; the pale ones' 9 %;
what comes of it without newcomers (0.1 %, 99.8 %, more than two centuries); the 2.4 points off
the 40 counts, 46 without newcomers, and that the setting is the best of a grid; the
race's 16 and 2020 years; more than a sixth a year; Majerus's 29, 21, 9 and 3 to 16 %, his nine
kinds of bird and the 48 of 135 moths on trunks; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    moth_figures,
    moth_genes_of,
    moth_hidden,
    moth_next_year,
    moth_pale_floor,
    moth_race,
    moth_run,
    moth_seen,
    peppered_moth,
)

pytestmark = pytest.mark.unit

Place = peppered_moth.Place
PAGE = Place()
#: Haldane's place: nobody moves in.
HALDANE = replace(PAGE, newcomers=0.0)
#: Cook, Grant, Saccheri and Mallet 2012 (PMC3391436): "Nine bird species were observed eating the moths".
BIRDS = (
    "English robin",
    "hedge sparrow",
    "great tit",
    "blue tit",
    "European blackbird",
    "starling",
    "Eurasian wren",
    "magpie",
    "lesser-spotted woodpecker",
)
#: The same: where Majerus found wild moths resting in trees.
RESTING = {"trunks": 48, "branches": 70, "twigs": 17}
CALDY = {peppered_moth.CALDY_FIRST_YEAR + i: counts for i, counts in enumerate(peppered_moth.CALDY)}


def dark(place: peppered_moth.Place, year: int) -> float:
    return moth_figures(place, year).dark


def years_to(place: peppered_moth.Place, share: float) -> int:
    """Years from 1848 until so many of the moths are dark."""
    return next(n for n, genes in enumerate(moth_run(place)) if moth_seen(genes) >= share)


def smooth_advantage(start: float, end: float, years: int) -> float:
    """What the smooth curve asks for: dq/dt = k q p², the rule for a small k = 1 - 1/w, the
    pale ones' disadvantage. With u = q/p its solution is k n = uₙ - u₀ + ln(uₙ/u₀)."""
    first, last = (moth_genes_of(share) / (1 - moth_genes_of(share)) for share in (start, end))
    return 1 / (1 - (last - first + math.log(last / first)) / years)


# --- Haldane ----------------------------------------------------------------


def test_fifty_per_cent_more_young_take_1_to_99_per_cent_in_45_years():
    assert (years_to(HALDANE, 0.5), years_to(HALDANE, 0.98), years_to(HALDANE, 0.99)) == (12, 35, 45)


def test_forty_three_per_cent_more_would_do_for_fifty_years():
    assert years_to(replace(HALDANE, sooty=1.43), 0.99) == 50
    assert years_to(replace(HALDANE, sooty=1.42), 0.99) > 50


def test_the_smooth_curve_asks_for_49_per_cent_and_agrees_only_where_the_difference_is_small():
    assert f"{100 * smooth_advantage(0.01, 0.99, 50) - 100:.0f}" == "49"
    slow = smooth_advantage(0.01, 0.99, 1000)
    genes, years = moth_genes_of(0.01), 0
    while moth_seen(genes) < 0.99:
        genes, years = moth_next_year(genes, slow, 0.0), years + 1
    assert slow < 1.02 and years == pytest.approx(1000, rel=0.01)


def test_from_1848_to_98_per_cent_in_1895_is_less_than_fifty_years():
    # The dark ones reach 98 % well before, in Haldane's place.
    assert 1895 - peppered_moth.FIRST_YEAR < 50
    assert dark(HALDANE, 1895) > 0.98


def test_equal_young_and_no_newcomers_change_nothing():
    for place in (Place(start=0.2, sooty=1.0, newcomers=0.0, clears=2048), Place(0.2, 1.5, 1.0, 0.0, 1848)):
        assert [moth_seen(g) for g in moth_run(place)] == pytest.approx([0.2] * 201, abs=1e-12)


def test_a_dark_moth_is_every_one_but_those_with_two_pale_copies():
    for pale in (0.0, 0.3, 1.0):
        assert moth_seen(1 - pale) == pytest.approx(1 - pale**2)
        assert moth_genes_of(1 - pale**2) == pytest.approx(1 - pale)


# --- hidden copies, and the newcomers ---------------------------------------


def test_where_9_per_cent_are_pale_46_per_cent_of_the_dark_ones_hide_a_pale_copy():
    genes = moth_genes_of(0.91)
    assert f"{1 - genes:.2f}" == "0.30"
    assert f"{100 * moth_hidden(genes):.0f}" == "46"
    # Of the pale copies, p, those in pale moths are p²: a share p. The rest sit in dark ones.
    pale = 1 - genes
    assert f"{10 * (pale - pale**2) / pale:.0f}" == "7"


def test_three_per_cent_newcomers_keep_9_per_cent_of_the_moths_pale():
    assert moth_pale_floor(1.5, 0.03) == pytest.approx(0.09)
    assert 1 - dark(PAGE, 1973) == pytest.approx(0.09, abs=1e-6)
    assert moth_pale_floor(1.05, 0.1) == 1.0
    with pytest.raises(ValueError, match="need an advantage"):
        moth_pale_floor(1.0, 0.03)


def test_without_newcomers_the_pale_ones_all_but_vanish_and_do_not_come_back_by_2048():
    assert 0 < 1 - dark(HALDANE, 1974) < 0.001
    assert f"{100 * dark(HALDANE, 2048):.1f}" == "99.8"
    genes, years = moth_run(HALDANE)[1974 - 1848], 0
    while moth_seen(genes) >= 0.5:
        genes, years = moth_next_year(genes, PAGE.clean, 0.0), years + 1
    assert 200 < years < 250


def test_a_rare_dark_version_loses_more_than_a_sixth_a_year_in_clean_air():
    shrinks = 1 - moth_seen(moth_next_year(1e-5, PAGE.clean, PAGE.newcomers)) / moth_seen(1e-5)
    assert 1 / 6 < shrinks < 1 / 5


# --- the counts -------------------------------------------------------------


def test_caldy_common_was_counted_forty_times_dark_and_all_others():
    assert (len(CALDY), min(CALDY), max(CALDY)) == (40, 1959, 1998)
    assert sum(sum(counts) for counts in CALDY.values()) == 18255
    share = {year: 100 * d / (d + other) for year, (d, other) in CALDY.items()}
    assert (f"{share[1959]:.0f}", f"{share[1998]:.0f}") == ("93", "12")
    assert f"{share[1960]:.1f}" == "94.2"
    pale = [100 - share[year] for year in range(1959, 1971)]
    assert (f"{min(pale):.0f}", f"{max(pale):.0f}") == ("6", "11")


def test_the_page_lies_2_4_points_off_the_counts_and_46_without_newcomers():
    f = moth_figures(PAGE, 1848)
    assert f"{100 * f.misfit:.1f}" == "2.4"
    assert f"{100 * moth_figures(HALDANE, 1848).misfit:.0f}" == "46"
    other = replace(PAGE, newcomers=0.025, clears=1973, clean=0.83)
    assert f"{100 * peppered_moth.misfit(other):.1f}" == "2.5"


def test_the_pages_setting_is_the_best_of_a_grid_round_it():
    grid = [
        (peppered_moth.misfit(Place(0.01, 1.5, clean / 100, m / 1000, year)), clean, m, year)
        for clean in range(78, 93)
        for m in (20, 25, 30, 35, 40)
        for year in range(1970, 1979)
    ]
    assert min(grid)[1:] == (85, 30, 1974)


def test_the_page_climbs_to_91_per_cent_in_14_years_to_half_and_is_back_12_after_the_soot():
    f = moth_figures(PAGE, 1848)
    assert f"{100 * f.peak:.0f}" == "91"
    assert (f.half_year, f.back_year) == (1862, 1986)
    never = moth_figures(Place(start=0.01, sooty=1.0, newcomers=0.0), 1900)
    assert (never.half_year, never.back_year) == (None, None)


# --- the trick --------------------------------------------------------------


def test_a_dominant_version_is_at_half_after_16_years_a_recessive_one_after_2020():
    half = [next(n for n, share in enumerate(moth_race(r)) if share >= 0.5) for r in (False, True)]
    assert half == [16, 2020]
    assert moth_race(False)[0] == pytest.approx(0.001999)
    assert moth_race(True)[0] == pytest.approx(1e-6)


# --- the birds: Cook, Grant, Saccheri and Mallet 2012 -----------------------


def test_majerus_lost_29_per_cent_of_the_dark_and_21_of_the_pale_moths():
    """Their Table 1: released and eaten, typicals and melanics; s = 0.091, 0.028 to 0.157."""
    assert 4522 + 342 == 4864
    assert (f"{100 * 963 / 4522:.0f}", f"{100 * 100 / 342:.0f}") == ("21", "29")
    assert [f"{100 * s:.0f}" for s in (0.091, 0.028, 0.157)] == ["9", "3", "16"]
    # The day's survival by the raw sums: about the same.
    assert 0.08 < 1 - (1 - 100 / 342) / (1 - 963 / 4522) < 0.12


def test_nine_kinds_of_bird_ate_them_and_48_of_135_moths_sat_on_trunks():
    assert len(set(BIRDS)) == 9
    assert (RESTING["trunks"], sum(RESTING.values())) == (48, 135)


def test_the_pages_disadvantage_lies_among_the_estimates():
    """Cook and Saccheri 2013: from 8 to 35 per cent, by place and time."""
    assert f"{100 * (1 - PAGE.clean):.0f}" == "15" and 0.08 < 1 - PAGE.clean < 0.35


# --- refusals and checks ----------------------------------------------------


def test_the_engine_refuses_what_no_place_can_be():
    for field, bad in (
        ("start", 0.0),
        ("start", 0.6),
        ("sooty", 0.9),
        ("sooty", 3.1),
        ("clean", 1.1),
        ("clean", 0.4),
        ("newcomers", -0.01),
        ("newcomers", math.nan),
        ("clears", 1847),
        ("clears", 1973.5),
    ):
        with pytest.raises(ValueError):
            replace(PAGE, **{field: bad})
    for year in (1847, 2049, 1900.5):
        with pytest.raises(ValueError, match="the years are"):
            moth_figures(PAGE, year)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a share is"):
        moth_genes_of(1.2)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("moth")}
    assert list(found) == ["year", "fifty", "hidden", "floor", "half", "quarter"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [key for key, r in found.items() if r.derived] == ["floor"]
    assert f"{found['year'].measured:.2f}" == "1.49"
    assert (found["fifty"].expected, found["fifty"].measured, found["fifty"].tolerance) == (50, 45, 0.15)
    assert f"{100 * math.sqrt(0.058):.1f} {found['hidden'].measured:.1f}" == "24.1 38.8"
    assert found["hidden"].tolerance == 0.125
    assert f"{found['floor'].measured:.4f}" == "9.0000"
    assert 1973 - 1848 == 125
    # The largest count of the 1980s, and what chance scatters such shares by.
    eighties = {year: sum(CALDY[year]) for year in range(1980, 1990)}
    assert max(eighties, key=eighties.__getitem__) == 1985 and CALDY[1985] == (460, 400)
    for key, share, moths, points in (("half", 460 / 860, 860, 1.7), ("quarter", 0.258, 933, 1.4)):
        scatter = 100 * math.sqrt(share * (1 - share) / moths)
        assert f"{scatter:.1f}" == str(points)
        assert 2 * scatter / share / 100 == pytest.approx(found[key].tolerance, rel=0.01), key
    assert [f"{100 * found[key].tolerance:.1f}" for key in ("half", "quarter")] == ["6.4", "11.0"]
    assert CALDY[1985] == (189 + 271, 144 + 256)
