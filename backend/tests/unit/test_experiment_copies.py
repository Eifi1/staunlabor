"""The DNA copies' engine against the arithmetic and the measurements its page states.

Every figure in the page's catalogue sentences is asserted here: 1024, 1,048,576 and
1,073,741,824; 54 human genomes' worth of letters and 177 times as many words of
twenty as places; 22 of 32 and 1004 of 1024 pieces of the wanted length, counted
strand by strand; the light in rounds 34, 36 and 14, and 3.32, 3.59 and 3.92 rounds a
tenfold; the drop's 860 million million letters; the 5 in 100 samples with nothing;
the 3.6 million million pairs of starters and the 3.31 that were measured, 92 %; the 24
readings 0.18 rounds off their line; the rule of thumb's 35 against 32.3; the
refusals; what is usual in the laboratory; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    copies_dilution_round,
    copies_figures,
    copies_light_round,
    copies_run,
    copies_tenfold_rounds,
    dna_copies,
)

pytestmark = pytest.mark.unit

Tube = dna_copies.Tube
PAGE = Tube()

#: The human reference genome, letters (English Wikipedia, "Human genome").
GENOME = 3.1e9
#: Jansson and Hedman's RB1 piece: its letters and its weight, Da (their Table 1).
RB1_LETTERS, RB1_DA = 156, 96407
DALTON_G = 1.660539e-24
#: DNA from a millilitre of saliva, µg, mean and scatter (Saliva DNA quality and genotyping
#: efficiency in a predominantly elderly population, BMC Med. Genomics 9 (2016) 17, PMC4823890).
SALIVA_UG_ML, SALIVA_SD = 17.6, 17.8
#: Wikipedia, "Polymerase chain reaction" (read 2026-12-23): "a series of 20–40 repeated temperature
#: changes"; its "Primer (molecular biology)": "typically between 18 and 24 bases in length".
USUAL_ROUNDS, STARTER_LETTERS = (20, 40), (18, 24)
#: Svec and others 2015, Introduction: a good assay copies "with at least 90% efficiency".
GOOD_EFFICIENCY = 0.9
#: The page's drop, ml.
DROP_ML = 0.05


def counted(rounds: int) -> list[tuple[str, str]]:
    """One piece copied ``rounds`` times, strand by strand: O an original, H one that
    starts at a starter and runs to the original's end, S the wanted stretch alone."""
    copy = {"O": "H", "H": "S", "S": "S"}
    pieces = [("O", "O")]
    for _ in range(rounds):
        pieces = [(strand, copy[strand]) for piece in pieces for strand in piece]
    return pieces


def shown(t: dna_copies.Tube) -> int:
    """The round in which the light goes on, as the page says it."""
    return math.ceil(copies_light_round(t))


def test_the_page_starts_with_one_piece_and_every_copy_made():
    assert (PAGE.start, PAGE.efficiency) == (1.0, 1.0)
    f = copies_figures(PAGE, 0)
    assert (f.copies, f.short_share, f.used, f.growth, f.minutes) == (1.0, 0.0, 0.0, 2.0, 0.0)


def test_ten_doublings_are_a_thousand_twenty_a_million_thirty_a_billion():
    assert [2**n for n in (10, 20, 30)] == [1024, 1_048_576, 1_073_741_824]
    r = copies_run(PAGE, 30)
    for n in (10, 20, 30):
        # The starters used so far take off at most 0.015 %.
        assert r[n].copies == pytest.approx(2**n, rel=1.5e-4)
    assert f"{1 - r[30].copies / 2**30:.5f}" == "0.00015"
    # Half an hour at the three temperatures.
    assert copies_figures(PAGE, 30).minutes == 30.0


def test_after_thirty_rounds_the_copies_hold_54_genomes_of_letters():
    assert f"{2**30 * RB1_LETTERS / GENOME:.0f}" == "54"


def test_a_starter_of_twenty_letters_would_hardly_fit_twice_by_chance():
    assert f"{4**20 / (2 * GENOME):.0f}" == "177"


def test_the_drop_holds_some_860_million_million_letters():
    letters = SALIVA_UG_ML * 1e-6 * DROP_ML / (RB1_DA / RB1_LETTERS * DALTON_G)
    assert f"{letters:.2g}" == "8.6e+14"
    # From person to person very different: the scatter is as large as the mean.
    assert pytest.approx(1, abs=0.02) == SALIVA_SD / SALIVA_UG_ML


def test_the_wanted_length_takes_over_as_the_strands_counted_one_by_one_say():
    r = copies_run(PAGE, 12)
    for n in range(13):
        pieces = counted(n)
        kinds = dict.fromkeys(("OO", "OH", "HS", "SS"), 0)
        for piece in pieces:
            kinds["".join(sorted(piece, key="OHS".index))] += 1
        assert (r[n].whole, r[n].first, r[n].mixed, r[n].short) == pytest.approx(tuple(kinds.values()), abs=1e-5)
        if n:
            assert kinds["SS"] == 2**n - 2 * n and len(pieces) - kinds["SS"] == 2 * n
    # None before the third round, 22 of 32 after the fifth, 1004 of 1024 after the tenth.
    assert [2**n - 2 * n for n in (1, 2, 3, 5, 10)] == [0, 0, 2, 22, 1004]
    assert f"{100 * copies_figures(PAGE, 5).short_share:.0f}" == "69"


def test_the_kinds_add_up_whatever_the_efficiency():
    for t in (Tube(3, 0.7), Tube(1e6, 1.0), Tube(1, 0.5)):
        for n, r in enumerate(copies_run(t, 60)):
            assert r.whole + r.first + r.mixed + r.short == pytest.approx(r.copies, rel=1e-12)
            assert min(r.whole, r.first, r.mixed, r.short) >= 0
            # As long as starters are plenty: N₀·(1 + e)ⁿ.
            if r.free > 0.9999:
                assert r.copies == pytest.approx(t.start * (1 + t.efficiency) ** n, rel=1e-3)


def test_the_light_goes_on_in_round_34_with_one_piece_and_in_14_with_a_million():
    assert f"{copies_light_round(PAGE):.1f}" == "33.2" and shown(PAGE) == 34
    assert f"{copies_light_round(Tube(1, 0.9)):.1f}" == "35.9" and shown(Tube(1, 0.9)) == 36
    assert shown(Tube(1e6, 1.0)) == 14
    for t in (PAGE, Tube(1, 0.5), Tube(1e6, 1.0), Tube(250, 0.77)):
        by_hand = math.log(dna_copies.LIGHT_COPIES / t.start) / math.log(1 + t.efficiency)
        assert copies_light_round(t) == pytest.approx(by_hand, abs=0.01)
    # The least the sliders allow still shines before the machine is switched off.
    assert shown(Tube(1, 0.5)) == 57 < dna_copies.MOST_ROUNDS


def test_a_tenth_of_the_start_costs_3_32_rounds_and_more_with_worse_copying():
    assert [f"{copies_tenfold_rounds(e):.2f}" for e in (1.0, 0.9, 0.8)] == ["3.32", "3.59", "3.92"]
    for e in (1.0, 0.9, 0.8):
        later = copies_light_round(Tube(10, e)) - copies_light_round(Tube(100, e))
        assert later == pytest.approx(copies_tenfold_rounds(e), abs=1e-3)
        # Svec's formula turns the rounds back into the efficiency.
        assert 10 ** (1 / copies_tenfold_rounds(e)) - 1 == pytest.approx(e, rel=1e-12)


def test_in_the_end_every_tube_holds_the_same():
    pairs = dna_copies.PRIMER_PAIRS
    assert f"{pairs:.2e}" == "3.61e+12"
    for start in (1.0, 1e3, 1e6):
        assert copies_run(Tube(start), 60)[-1].copies == pytest.approx(pairs, rel=1e-6)
    # The start, and as many new ones as there are pairs, never more.
    for t in (PAGE, Tube(1e6, 1.0), Tube(1e6, 0.6)):
        steps = copies_run(t, 60)
        assert all(a.copies <= b.copies <= (pairs + t.start) * (1 + 1e-12) for a, b in itertools.pairwise(steps))
    assert copies_figures(Tube(1000), 45).growth == pytest.approx(1, abs=1e-6)


def test_the_copies_measured_at_the_end_are_92_per_cent_of_what_the_starters_allow():
    measured = 299e-9 / (54407 * DALTON_G)
    assert f"{measured:.2e}" == "3.31e+12"
    assert f"{100 * measured / dna_copies.PRIMER_PAIRS:.0f}" == "92"


def test_the_24_readings_lie_0_18_rounds_off_the_line_of_95_1_per_cent():
    e = dna_copies.MEASURED_EFFICIENCY
    off = [r - copies_dilution_round(e, k) for k, four in enumerate(dna_copies.DILUTIONS) for r in four]
    assert len(off) == 24 and f"{math.sqrt(sum(d * d for d in off) / 24):.2f}" == "0.18"
    assert f"{copies_tenfold_rounds(e):.2f}" == "3.45"
    # Svec's 0.951 is this machine's least-squares slope.
    xs = [k for k in range(6) for _ in range(4)]
    ys = [r for four in dna_copies.DILUTIONS for r in four]
    slope = sum((x - 2.5) * y for x, y in zip(xs, ys, strict=True)) / sum((x - 2.5) ** 2 for x in xs)
    assert f"{10 ** (-1 / slope) - 1:.3f}" == "0.951"


def test_the_rule_of_thumb_has_35_rounds_where_the_page_has_32_3():
    """Ruiz-Villalba et al., Life 11 (2021) 496: "with an input of 10 template copies in the
    reaction and a PCR efficiency between 1.8 and 2, a Cq value of approximately 35"."""
    assert f"{copies_light_round(Tube(10, 0.9)):.1f}" == "32.3"
    # A brighter threshold brings it there: 5.7 times as many copies.
    assert f"{10 * 1.9**35 / dna_copies.LIGHT_COPIES:.1f}" == "5.7"


def test_what_is_usual_in_the_laboratory():
    assert USUAL_ROUNDS == (20, 40) and USUAL_ROUNDS[1] < dna_copies.MOST_ROUNDS == 60
    # One piece copied well shines within them, and the page's word of 20 letters is a usual one.
    assert USUAL_ROUNDS[0] < shown(Tube(1, GOOD_EFFICIENCY)) < USUAL_ROUNDS[1]
    assert STARTER_LETTERS == (18, 24) and STARTER_LETTERS[0] < 20 < STARTER_LETTERS[1]
    # The machine that was measured does better than it should.
    assert f"{100 * GOOD_EFFICIENCY:.0f}" == "90" and dna_copies.MEASURED_EFFICIENCY > GOOD_EFFICIENCY


def test_five_in_a_hundred_samples_hold_nothing_where_three_are_expected():
    assert f"{100 * math.exp(-3):.0f}" == "5"


def test_the_engine_refuses_what_no_tube_can_be():
    for bad in (0.0, 2e6, math.nan):
        with pytest.raises(ValueError, match="a tube starts with"):
            Tube(start=bad)
    for bad in (0.4, 1.1, math.inf):
        with pytest.raises(ValueError, match="the efficiency is"):
            Tube(efficiency=bad)
        with pytest.raises(ValueError, match="the efficiency is"):
            copies_tenfold_rounds(bad)
    for bad in (-1, 61, 2.5, True):
        with pytest.raises(ValueError, match="the rounds are"):
            copies_run(PAGE, bad)  # type: ignore[arg-type]
    for bad in (-1, 6, 1.5):
        with pytest.raises(ValueError, match="the solutions are"):
            copies_dilution_round(0.9, bad)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("copies")}
    assert list(found) == ["billion", "wanted", "eighty", "tenfold", "diluted", "spent"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [key for key, r in found.items() if r.derived] == ["wanted"]
    assert f"{100 * found['billion'].deviation:.3f}" == "0.015"
    assert f"{found['diluted'].expected:.2f} {found['diluted'].measured:.2f}" == "17.20 17.23"
    assert f"{100 * found['diluted'].tolerance:.1f}" == "1.2"
    assert f"{found['spent'].expected:.2e} {found['spent'].measured:.2e}" == "3.31e+12 3.61e+12"
    assert f"{100 * found['spent'].deviation:.0f}" == "9" and found["spent"].tolerance == 0.2
    assert f"{found['tenfold'].measured:.2f}" == "3.32" and found["tenfold"].tolerance == 0.003
