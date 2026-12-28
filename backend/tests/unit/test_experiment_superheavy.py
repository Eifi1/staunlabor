"""Elements for the blink of an eye: the ions for one atom against the laboratories' own counts and against a sum worked out here,
the draws against the laws they come from, the ways down, and every figure the page's texts state."""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.superheavy import CASES
from staunlabor.domain.experiments import superheavy_elements as heavy

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/superheavy"
#: Four months in each language: Khuyagbaatar 2020 has "about four months of irradiation".
FOUR_MONTHS = {
    "de-CH": "vier Monate",
    "en": "four months",
    "es": "cuatro meses",
    "fr": "quatre mois",
    "it": "quattro mesi",
    "hu": "négy hónap",
    "zh": "四个月",
}
#: Wikipedia, "Ununennium": Darmstadt's search ran "From April to September 2012", Japan's since 2018, Dubna's since 2026.
DARMSTADT, JAPAN, DUBNA = 2012, 2018, 2026
PAGE = heavy.Setup()
HALF_LIFE = {(z, n): t for z, n, t in heavy.ISOTOPES}


def _wait(element: str, beam: float = 4.0) -> float:
    return heavy.figures(heavy.Setup(element=element, beam=beam), 0).wait_days


def test_the_ions_for_one_atom_are_one_over_target_times_chance() -> None:
    nuclei = 0.34e-3 / 249 * 6.02214076e23
    assert heavy.nuclei_per_cm2("oganesson") == pytest.approx(nuclei, rel=1e-12)
    # 820 thousand million million nuclei a square centimetre.
    assert round(nuclei / 1e16) == 82
    ions = heavy.figures(PAGE, 0).ions_per_atom
    assert ions == pytest.approx(1 / (nuclei * 0.5e-36 * 0.35), rel=1e-12)
    # Seven million million million.
    assert round(ions / 1e18, 1) == 6.9 and round(ions / 1e18) == 7


def test_oganessons_cross_section_and_its_errors() -> None:
    # 0.5 pb is 5·10^-37 cm²; with the paper's errors it is 0.2 to 2.1 pb.
    assert heavy.SIGMA_PB["oganesson"] / heavy.CM2_PB == pytest.approx(5e-37)
    quote = next(source.quote for source in CASES[3].sources if "cross section" in source.quote)
    assert "0.5 +1.6 −0.3 pb" in quote
    assert [round(0.5 + error, 1) for error in (-0.3, 1.6)] == [0.2, 2.1]
    # The page's "about a millisecond" is oganesson's half-life, 0.7 ms.
    assert heavy.CHAINS["oganesson"][0][2] == 0.0007


def test_what_the_texts_say_of_the_waits() -> None:
    # At four million million ions a second: 20 days, 7 hours, 130 days, and at least 90.
    assert round(_wait("oganesson")) == 20
    assert round(_wait("moscovium") * 24) == 7
    assert round(_wait("nihonium")) == 130
    assert round(_wait("unknown")) == 90
    assert _wait("oganesson", 8.0) == pytest.approx(_wait("oganesson") / 2)
    # Moscovium's nucleus is some 780 times easier to make than nihonium's.
    assert round(heavy.SIGMA_PB["moscovium"] / heavy.SIGMA_PB["nihonium"]) == 777


def test_the_laboratories_beams() -> None:
    # A particle microampere is 6.24·10^12 ions a second: Dubna's 1.2 in 2005 and the new machine's 10.
    micro = 1e-6 / 1.602176634e-19 / 1e12
    assert round(1.2 * micro, 1) == 7.5 and round(10 * micro) == 62
    # Nihonium: 1.35·10^20 ions in 553 days, three atoms; its share is set to give them.
    beam = 1.35e20 / (553 * heavy.DAY_S) / 1e12
    assert round(beam, 1) == 2.8
    setup = heavy.Setup(element="nihonium", beam=beam, days=553)
    assert heavy.figures(setup, 553).expected == pytest.approx(3, rel=0.01)
    # Element 119's 3.6·10^19 ions at 4·10^12 a second: 104 days at the average beam, within the paper's four months.
    assert round(3.6e19 / 4e12 / heavy.DAY_S) == 104
    assert 3 < 104 / 30.4 < 4
    # Berkelium's average between 0.43 and 0.48 − 0.17 mg/cm².
    assert heavy.TARGETS["unknown"][1] == pytest.approx((0.43 + 0.48 - 0.17) / 2)
    # The checks' settings hold the papers' doses.
    for ions, beam, days in ((1.6e19, 4.0, 46), (2.2e18, 2.5, 10), (3.6e19, 4.0, 104)):
        assert beam * 1e12 * days * heavy.DAY_S == pytest.approx(ions, rel=0.02)


@pytest.mark.parametrize("code", FOUR_MONTHS)
def test_the_searches_for_119_stand_in_every_language(code: str) -> None:
    assert "about four months" in " ".join(source.quote for case in CASES for source in case.sources)
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["superheavy"]
    for said in (FOUR_MONTHS[code], str(DARMSTADT), str(JAPAN), str(DUBNA)):
        assert said in words["sweet"]["rare"], f"{code}: {said}"


def test_the_start_is_a_search_with_a_long_gap() -> None:
    days = heavy.arrivals(PAGE)
    assert [round(d) for d in days] == [1, 23, 24, 25, 84]
    # Three within three days, then none for 58 days.
    assert days[3] - days[1] < 3 and round(days[4] - days[3]) == 58
    f = heavy.figures(PAGE, 100)
    assert round(f.expected, 1) == 5.0
    assert round(100 * f.none_share, 1) == 0.7
    # The last atom: its nucleus lived 1.5 ms, and its way down took under a tenth of a second.
    way = heavy.chain(PAGE, len(days) - 1)
    assert [d.symbol for d in way] == ["Og", "Lv", "Fl", "Cn"]
    assert round(1000 * way[0].life_s, 1) == 1.5
    assert sum(d.life_s for d in way) < 0.1


def test_the_atoms_come_as_chance_has_it() -> None:
    counts = [len(heavy.arrivals(replace(PAGE, seed=k))) for k in range(3000)]
    expected = heavy.figures(PAGE, 100).expected
    mean = sum(counts) / len(counts)
    assert mean == pytest.approx(expected, rel=0.03)
    assert sum((c - mean) ** 2 for c in counts) / len(counts) == pytest.approx(expected, rel=0.1)
    # As long as the average wait goes by without any in 37 of 100 searches: e^(-1).
    short = heavy.Setup(days=20)
    empty = sum(not heavy.arrivals(replace(short, seed=k)) for k in range(3000)) / 3000
    assert empty == pytest.approx(heavy.figures(short, 20).none_share, abs=0.03)
    assert round(100 * math.exp(-1)) == 37


def test_the_nuclei_live_by_their_half_lives() -> None:
    lives = [heavy.chain(PAGE, k)[0].life_s for k in range(4000)]
    assert sum(life > 0.0007 for life in lives) / 4000 == pytest.approx(0.5, abs=0.03)
    assert sum(lives) / 4000 == pytest.approx(0.0007 / math.log(2), rel=0.05)
    # Flerovium splits in 45 of 100, and copernicium always does.
    ways = [heavy.chain(PAGE, k) for k in range(4000)]
    assert sum(len(way) == 3 for way in ways) / 4000 == pytest.approx(0.45, abs=0.03)
    assert all(way[-1].split for way in ways)


def test_the_ways_down_lose_two_protons_and_two_neutrons_at_each_step() -> None:
    protons = {"Lr": 103, "Db": 105, "Bh": 107, "Mt": 109, "Rg": 111, "Cn": 112, "Nh": 113, "Fl": 114, "Mc": 115}
    protons |= {"Lv": 116, "Og": 118}
    for chain in heavy.CHAINS.values():
        for (above, a, *_), (below, b, *_) in itertools.pairwise(chain):
            assert a - b == 4 and protons[above] - protons[below] == 2
        for symbol, mass, half_life, _ in chain:
            if protons[symbol] >= 110 and (symbol, mass) != ("Rg", 274):
                assert HALF_LIFE[(protons[symbol], mass - protons[symbol])] == half_life
    assert HALF_LIFE[(111, 163)] == 0.012
    # Every draw of a life stands clear of the next atom's.
    assert max(len(chain) for chain in heavy.CHAINS.values()) * 2 <= heavy._LIVES_EACH


def test_more_neutrons_make_copernicium_last() -> None:
    # Eight neutrons more, some 46 000 times the life: 28 s against 0.61 ms.
    ratio = HALF_LIFE[(112, 173)] / HALF_LIFE[(112, 165)]
    assert round(ratio / 1000) == 46
    # The most neutrons are 177, seven short of 184, in livermorium and tennessine; oganesson's has 176.
    most = max(n for _, n, _ in heavy.ISOTOPES)
    assert most == 177 and heavy.SHELL - most == 7
    assert {z for z, n, _ in heavy.ISOTOPES if n == most} == {116, 117}
    assert [n for z, n, _ in heavy.ISOTOPES if z == 118] == [176]
    # Among the isotopes drawn the longest lasts 100 s, the shortest under 3 millionths.
    lives = [t for _, _, t in heavy.ISOTOPES]
    assert max(lives) == 100 and min(lives) == 2.8e-6
    assert len(heavy.ISOTOPES) == len(HALF_LIFE) == 51


def test_no_atom_of_the_unknown_element_is_ever_shown() -> None:
    setup = heavy.Setup(element="unknown", beam=60.0, days=600)
    assert heavy.arrivals(setup) == () and heavy.chain(setup, 0) == ()
    assert heavy.figures(setup, 600).expected > 90


def test_the_strongest_beam_on_the_easiest_target_can_still_be_drawn() -> None:
    days = heavy.arrivals(heavy.Setup(element="moscovium", beam=60.0, days=600))
    assert 29_000 < len(days) < 31_000 and list(days) == sorted(days)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_what_the_checks_texts_say() -> None:
    values = {case.key: case.measured() for case in CASES}
    assert round(values["oganesson"], 1) == 2.3
    assert round(values["moscovium"]) == 21
    assert round(values["limit"], 2) == 1.15
    assert round(values["wait"], 1) == 20.1
    assert round(100 * values["none"]) == 10


@pytest.mark.parametrize(
    "change",
    [
        {"element": "gold"},
        {"beam": 0.5},
        {"beam": 61.0},
        {"beam": math.nan},
        {"days": 9},
        {"days": 601},
        {"days": 50.5},
        {"seed": -1},
        {"seed": 1.5},
    ],
)
def test_it_refuses_what_is_no_search(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_it_refuses_days_outside_the_search_and_atoms_before_the_first() -> None:
    for passed in (-1, 100.5, math.nan):
        with pytest.raises(ValueError):
            heavy.figures(PAGE, passed)
    for atom in (-1, 0.5):
        with pytest.raises(ValueError):
            heavy.chain(PAGE, atom)
