"""Two metres in a cell: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: the length, the room and the writing of a human nucleus, the football's
scale, the thicker thread, the spools, all threads to beyond Neptune, the copying errors, the fern; the sliders' ends, the
refusals and the checks' figures.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dna_length, dnathread_figures

pytestmark = pytest.mark.unit

E = dna_length
HUMAN = E.Thread()
FERN = E.Thread(letters_bn=320.9)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/dnathread/de-CH.json"


@pytest.fixture(scope="module")
def page():
    return json.loads(WORDS.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["dnathread"]


def test_the_dna_of_a_human_nucleus_is_a_good_two_metres_long():
    assert f"{E.TURN_NM / E.PAIRS_A_TURN:.3f} {dnathread_figures(HUMAN).length_m:.2f}" == "0.327 2.07"


def test_it_fills_a_seventeenth_of_the_nucleus_and_a_thread_ten_times_as_thick_would_not_go_in():
    share = dnathread_figures(HUMAN).share
    nucleus = math.pi / 6 * 6**3
    assert f"{100 * share:.1f} {nucleus:.0f} {share * nucleus:.1f}" == "5.7 113 6.5"
    # As a ball, and ten times as thick: a hundred times the room.
    assert f"{6 * share ** (1 / 3):.1f}" == "2.3"
    assert 100 * share > 1


def test_twice_as_wide_a_nucleus_is_filled_to_an_eighth():
    wide = dnathread_figures(replace(HUMAN, nucleus_um=12.0))
    assert wide.share == pytest.approx(dnathread_figures(HUMAN).share / 8)


def test_blown_up_to_a_football_the_thread_is_76_km_long_and_as_thick_as_a_hair():
    f = dnathread_figures(HUMAN)
    assert f"{f.football_km:.0f} {f.football_mm:.3f}" == "76 0.073"
    # Wikipedia, "Hair": a head's hairs are 60 to 120 µm thick, by the people's origin.
    assert 0.060 < f.football_mm < 0.120


def test_one_set_of_letters_needs_a_little_more_than_a_disc():
    f = dnathread_figures(replace(HUMAN, pulled=1.0))
    assert f"{f.set_discs:.2f} {f.out_discs:.1f}" == "1.16 2.3"
    assert f"{f.out_discs * E.DISC_BYTES / 1e9:.2f}" == "1.58"
    assert round(f.set_discs * E.DISC_BYTES / 1e6) == 790


def test_what_is_pulled_out_is_that_share_of_the_length_and_of_the_letters():
    half, whole = (dnathread_figures(replace(HUMAN, pulled=p)) for p in (0.5, 1.0))
    assert dnathread_figures(HUMAN).out_m == 0
    assert whole.out_m == whole.length_m == pytest.approx(2 * half.out_m)
    assert whole.out_discs == pytest.approx(2 * half.out_discs)


def test_there_are_some_32_million_spools():
    assert round(dnathread_figures(HUMAN).spools_mn) == 32


def test_all_threads_together_reach_41_times_to_the_sun_and_beyond_neptune():
    f = dnathread_figures(HUMAN)
    assert f"{f.all_au:.0f} {f.all_au * E.AU_M / 1e12:.1f}" == "41 6.2"
    # Neptune is 30.07 astronomical units from the Sun (Wikipedia, "Neptune").
    assert f.all_au > 30.07


def test_the_narrowest_nucleus_is_full_to_the_densest_packing():
    f = dnathread_figures(HUMAN)
    assert f"{f.narrowest_um:.1f} {E.PACKED:.3f} {100 * E.PACKED:.0f}" == "2.4 0.907 91"
    assert dnathread_figures(replace(HUMAN, nucleus_um=f.narrowest_um)).share == pytest.approx(E.PACKED)


def test_the_ferns_thread_is_105_metres_long_and_needs_a_wider_nucleus():
    f = dnathread_figures(FERN)
    assert round(f.length_m) == 105 and f.share > 1
    assert math.ceil(10 * f.narrowest_um) / 10 == 8.9
    assert round(FERN.letters_bn / 2) == 160


def test_the_ferns_nucleus_is_estimated_from_a_fritillarys(page):
    # Fujimoto and others, Genes Genet. Syst. 80, 345 (2005), table 1: 2C = 99 600 Mbp in 2022 µm³.
    volume = 2022 * FERN.letters_bn / 99.6
    assert round((6 * volume / math.pi) ** (1 / 3)) == 23
    assert "23 µm" in page["sweet"]["fern"] and "23 µm" in page["play"]["nucleus_hint"]
    assert f"{100 * dnathread_figures(replace(FERN, nucleus_um=23.0)).share:.1f}" == "5.2"


def test_the_longest_chromosome_is_8_centimetres_long():
    assert f"{100 * dnathread_figures(replace(HUMAN, letters_bn=0.248956422)).length_m:.1f}" == "8.1"


def test_the_words_give_the_sources_figures(page):
    # Werner and others, Nat. Commun. 11, 1035 (2020): 1.14 mutations a genome and division, 3.9e-10 a base pair by them.
    assert "1.14 neue Mutationen pro Teilung" in page["sweet"]["errors"]
    assert round(3.9e-10 * 1e10) == 4 and "rund 4 auf 10 Milliarden" in page["sweet"]["errors"]
    # Wikipedia, "Human genome": 1-2 % of it is coding; a human cell has 46 chromosomes.
    assert "1 bis 2 %" in page["sweet"]["written"] and "46 Stück" in page["sweet"]["honest"]
    # Piovesan and others, 2019; Sender, Fuchs and Milo, 2016.
    assert "206.62 ± 1.99 cm" in page["model"]["length_numbers"]
    assert E.CELLS == 3e12 and "3 Billionen" in page["computed"]["all"]


@pytest.mark.parametrize("letters", E.LETTERS_BN)
@pytest.mark.parametrize("nucleus", E.NUCLEUS_UM)
def test_the_sliders_ends_have_figures(letters, nucleus):
    f = dnathread_figures(E.Thread(letters, nucleus, 1.0))
    assert all(math.isfinite(value) and value > 0 for value in vars(f).values())
    # A nucleus as wide as the narrowest or wider holds the thread, a narrower one does not.
    assert (f.share <= E.PACKED) == (nucleus >= f.narrowest_um)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"letters_bn": 0.0}, "0.01 to 400 thousand million"),
        ({"letters_bn": math.nan}, "0.01 to 400 thousand million"),
        ({"nucleus_um": 41.0}, "1 to 40 µm"),
        ({"pulled": 1.1}, "between none and all"),
    ],
)
def test_a_thread_outside_the_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(HUMAN, **change)


def test_the_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("dnathread")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {key: (float(f"{r.expected:.4g}"), float(f"{r.measured:.4g}")) for key, r in found.items()}
    assert shown == {
        "length": (206.6, 206.6),
        "chromosome": (8.14, 8.139),
        "all": (41.44, 41.43),
        "discs": (1.159, 1.159),
        "share": (5.739, 5.739),
        "fern": (8.854, 8.854),
    }
    assert {key for key, r in found.items() if r.derived} == {"discs", "share", "fern"}
    # The steps' figures: the volumes in µm³ and the disc in million bytes.
    thread, fern = (math.pi * 1e6 * dnathread_figures(t).length_m * 1e-6 for t in (HUMAN, FERN))
    assert f"{thread:.2f} {fern:.1f} {fern / E.PACKED:.1f} {math.pi / 6 * 216:.1f}" == "6.49 329.6 363.4 113.1"
    assert f"{E.DISC_BYTES / 1e6:.1f} {100 * E.PACKED:.2f}" == "681.6 90.69"
