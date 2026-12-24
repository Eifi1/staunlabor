"""Three letters, one building block (``genetic_code.py``, the page ``codon``): every figure its prose
states; the table against its own groups; the strand with letters changed, lost and doubled; the wrong
letters counted; what they cost in the real code and in codes dealt out at random; the refusals; the checks."""

from __future__ import annotations

import random
import statistics
from collections import Counter

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import genetic_code as e

OLD = e.read(e.STRAND).chain


def test_three_is_the_least_length_that_gives_words_enough() -> None:
    assert [e.words_of(n) for n in (1, 2, 3)] == [4, 16, 64]
    assert len(set(e.MEANINGS)) == e.NEEDED == 21
    assert e.words_of(2) < e.NEEDED <= e.words_of(3)
    # 61 words for twenty blocks, three for the end.
    assert len(e.CODE) == 64
    assert sorted(w for w, m in e.CODE.items() if m == e.STOP) == ["UAA", "UAG", "UGA"]
    with pytest.raises(ValueError, match="no fewer"):
        e.words_of(-1)


def test_the_blocks_have_one_two_three_four_or_six_words() -> None:
    sizes = Counter(Counter(e.MEANINGS.replace("*", "")).values())
    assert sizes == {1: 2, 2: 9, 3: 1, 4: 5, 6: 3}
    assert {b for b, n in Counter(e.MEANINGS).items() if n == 1} == {"M", "W"}
    assert {b for b, n in Counter(e.MEANINGS).items() if n == 6} == {"L", "S", "R"}
    assert (e.CODE["AUG"], e.CODE["UUU"], e.CODE["CUG"], e.CODE["GAG"]) == ("M", "F", "L", "E")
    assert set(e.BLOCKS) == set(e.POLAR) == set(e.MEANINGS) - {"*"}


def test_the_strand_is_twenty_words_of_beta_globin() -> None:
    reading = e.read(e.STRAND)
    assert len(e.STRAND) == 60 and len(reading.words) == 20
    assert reading.chain == "MVHLTPEEKSAVTALWGKVN" and not reading.stopped
    same = e.compare(e.STRAND)
    assert (same.front, same.back, same.gone, same.fresh, same.shifted) == (20, 0, "", "", False)


def test_the_pages_first_letter_can_be_anything() -> None:
    assert e.Setup().place == 12 and e.STRAND[9:12] == "CUG"
    for letter in e.LETTERS:
        assert e.read(e.changed(e.STRAND, 12, letter)).chain == OLD
    # The same word's second letter never can.
    for letter in "CAG":
        assert e.compare(e.changed(e.STRAND, 11, letter)).gone == "L"


def test_one_letter_makes_sickle_cell_haemoglobins_valine() -> None:
    assert e.STRAND[18:21] == "GAG"
    outcome = e.compare(e.changed(e.STRAND, e.SICKLE_PLACE, "U"))
    assert (outcome.front, outcome.gone, outcome.fresh, outcome.back) == (6, "E", "V", 13)
    assert (e.POLAR["E"], e.POLAR["V"]) == (12.5, 5.6)
    # Its neighbour on the right is silent as an A, the one on the left ends the chain as a U.
    assert e.compare(e.changed(e.STRAND, 21, "A")).chain == OLD
    ended = e.compare(e.changed(e.STRAND, 19, "U"))
    assert ended.stopped and ended.chain == "MVHLTP"


def test_a_quarter_of_the_strands_wrong_letters_changes_nothing() -> None:
    found: Counter[str] = Counter()
    for place in range(e.FIRST_PLACE, len(e.STRAND) + 1):
        for letter in e.LETTERS.replace(e.STRAND[place - 1], ""):
            o = e.compare(e.changed(e.STRAND, place, letter))
            found["stop" if o.stopped else "same" if o.chain == OLD else "other"] += 1
    assert found == {"same": 44, "other": 121, "stop": 6}
    # "About one in four", as the summary and the first text say.
    assert round(100 * 44 / 171) == 26


def test_a_lost_letter_shifts_the_rest_and_a_stop_word_turns_up() -> None:
    for place in range(e.FIRST_PLACE, len(e.STRAND) + 1):
        o = e.compare(e.lost(e.STRAND, place))
        assert o.shifted and o.back == 0
        # Before the last two words, the shifted strand always runs into a stop.
        assert o.stopped == (place <= 55)
        assert not o.stopped or len(e.read(e.lost(e.STRAND, place)).words) <= 19
    assert e.compare(e.lost(e.STRAND, 4)).chain == "MCI"
    assert e.compare(e.lost(e.STRAND, 12)).chain == "MVHLLLRRSLPLLPCGAR"


def test_three_lost_letters_put_the_rest_right_again() -> None:
    one = e.lost(e.STRAND, 20)
    two = e.lost(one, 20)
    three = e.lost(two, 20)
    assert [e.compare(s).shifted for s in (one, two, three)] == [True, True, False]
    o = e.compare(three)
    assert (o.front, o.gone, o.fresh, o.back) == (7, "E", "", 12)
    # One lost and another doubled further on: only what stands between is read wrongly.
    mended = e.compare(e.doubled(e.lost(e.STRAND, 12), 20))
    assert not mended.shifted and not mended.stopped
    assert (mended.front, mended.back, len(mended.gone), len(mended.fresh)) == (4, 13, 3, 3)


def test_front_and_back_never_overlap_and_always_make_up_the_chain() -> None:
    draw = random.Random(1961)
    for _ in range(2000):
        strand = e.STRAND
        for _ in range(draw.randrange(1, 7)):
            place = draw.randrange(e.FIRST_PLACE, len(strand) + 1)
            strand = draw.choice((e.lost, e.doubled, lambda s, p: e.changed(s, p, draw.choice(e.LETTERS))))(
                strand, place
            )
        o = e.compare(strand)
        assert o.chain == e.read(strand).chain
        assert OLD[: o.front] + o.gone + OLD[len(OLD) - o.back :] == OLD
        assert o.chain[: o.front] + o.fresh + o.chain[len(o.chain) - o.back :] == o.chain


def test_a_strand_is_read_to_its_first_stop_and_no_further() -> None:
    reading = e.read("AUGUAAGUG")
    assert (reading.words, reading.chain, reading.stopped) == (("AUG", "UAA"), "M", True)
    assert e.read("AUGGU").words == ("AUG",)


def test_wrong_letters_by_their_place_in_the_word() -> None:
    first, second, third = e.census()
    assert (first.same, first.other, first.stop) == (8, 166, 9)
    assert (second.same, second.other, second.stop) == (0, 176, 7)
    assert (third.same, third.other, third.stop) == (126, 50, 7)
    assert sum(t.same + t.other + t.stop for t in (first, second, third)) == 549 == 61 * 9
    sums = [sum(getattr(t, k) for t in (first, second, third)) for k in ("same", "other", "stop")]
    assert sums == [134, 392, 23]
    assert round(100 * 134 / 549) == 24 and round(100 * 126 / 183) == 69
    # Of all silent ones, 94 per cent are third letters.
    assert round(100 * 126 / 134) == 94


def test_nine_neighbours_to_a_word() -> None:
    for word in e.CODE:
        near = e.neighbours(word)
        assert len(set(near)) == 9
        assert all(sum(a != b for a, b in zip(word, n, strict=True)) == 1 for n in near)
    assert e.tally("CUG") == e.Tally(4, 5, 0)
    assert e.tally("GAG") == e.Tally(1, 7, 1)
    assert e.tally("UGG") == e.Tally(0, 7, 2)
    # A stop word's own changes: another stop word is "the same".
    assert e.kind_of("UAA", "UGA") == "same" and e.kind_of("UAA", "CAA") == "other"


def test_the_real_code_costs_5_19() -> None:
    assert e.CHANGES == 526 == 549 - 23
    assert sum(n for _, _, n in e.BORDERS) == 392
    assert round(e.NATURAL, 2) == 5.19
    # Straight over the words, without the groups' borders.
    gaps = [
        (e.POLAR[e.CODE[w]] - e.POLAR[e.CODE[n]]) ** 2
        for w in e.CODE
        for n in e.neighbours(w)
        if "*" not in (e.CODE[w], e.CODE[n])
    ]
    assert statistics.fmean(gaps) == pytest.approx(e.NATURAL, rel=1e-12)


def test_words_with_a_u_in_the_middle_mean_blocks_that_shun_water() -> None:
    middle = {e.POLAR[m] for w, m in e.CODE.items() if w[1] == "U"}
    assert max(middle) == 5.6 and min(middle) == 4.9
    assert min(e.POLAR[m] for w, m in e.CODE.items() if w[1] == "A" and m not in "*Y") == 8.4


def _mean_of_all_codes() -> float:
    """Over all ``20!`` codes, as the page's formula has it: every pair of blocks is as likely at every border."""
    values = [e.POLAR[block] for block in e.BLOCKS]
    gaps = [(a - b) ** 2 for a in values for b in values]
    return sum(n for _, _, n in e.BORDERS) / e.CHANGES * sum(gaps) / (len(values) * (len(values) - 1))


def test_one_random_code_in_about_nine_thousand_is_better() -> None:
    first = e.heap(1)
    assert (first.drawn, first.better) == (10_000, 1)
    assert first.total / first.drawn == pytest.approx(9.41, abs=0.005)
    whole = e.heap(e.MOST_ROUNDS)
    assert (whole.drawn, whole.better) == (300_000, 34)
    assert whole.total / whole.drawn == pytest.approx(_mean_of_all_codes(), rel=0.001)
    assert _mean_of_all_codes() == pytest.approx(9.41, abs=0.005)
    assert sum(whole.bins) == whole.drawn
    assert whole.bins.index(max(whole.bins)) == 10


def test_another_generator_finds_as_many_better_codes() -> None:
    draw = random.Random(7)
    values = [e.POLAR[b] for b in e.BLOCKS]
    prices = []
    for _ in range(20_000):
        draw.shuffle(values)
        prices.append(e.cost(values))
    assert statistics.fmean(prices) == pytest.approx(_mean_of_all_codes(), rel=0.005)
    assert statistics.stdev(prices) == pytest.approx(1.51, abs=0.03)
    assert sum(p < e.NATURAL for p in prices) <= 10


def test_what_cannot_be_is_refused() -> None:
    assert e.Setup().rounds == 1
    for strand in ("AUG", e.STRAND.replace("U", "T"), "C" + e.STRAND[1:], e.STRAND + "GUGGAUG"):
        with pytest.raises(ValueError, match=r"strand has|start word"):
            e.Setup(strand=strand)
    for place in (3, 61, 4.5, True):
        with pytest.raises(ValueError, match="after the start word"):
            e.Setup(place=place)  # type: ignore[arg-type]
    for rounds in (0, 31, 1.5):
        with pytest.raises(ValueError, match="rounds are drawn"):
            e.Setup(rounds=rounds)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a letter is one of"):
        e.changed(e.STRAND, 5, "T")
    for call in (e.lost, e.doubled):
        with pytest.raises(ValueError, match="after the start word"):
            call(e.STRAND, 0)
    for seed in (-1, 2**32, 1.5):
        with pytest.raises(ValueError, match="32 bits"):
            e.batch(seed)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="codes to a round"):
        e.batch(1, 0)


def test_the_checks_agree() -> None:
    found = {r.key: r for r in results("codon")}
    assert list(found) == ["chain", "sickle", "third", "silent", "cost", "dealt"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [found[k].expected for k in ("chain", "sickle", "third", "silent", "cost")] == [20, 6, 69, 134, 5.19]
    assert found["dealt"].expected == pytest.approx(9.41, abs=0.005)
    assert [k for k, r in found.items() if r.derived] == ["silent", "dealt"]
