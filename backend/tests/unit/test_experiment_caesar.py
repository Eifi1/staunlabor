"""Caesar's shift: the fold, the wheel and Wikipedia's example; the letter
shares as the sources give them; Pearson's χ² and its shortcut; the worked
example's key; the samples; the runs of random texts and every figure the
page's words state; the generator; the keys; the refusals; the checks."""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import birthday
from staunlabor.domain.experiments import caesar_cipher as c

PLAIN = "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG"
CIPHER = "QEB NRFZH YOLTK CLU GRJMP LSBO QEB IXWV ALD"
WORKED = (
    "aoljhlzhyjpwolypzvulvmaollhysplzaruvduhukzptwslzajpwolyzpapzhafwlvmzbizapabapvujpwolypudopjolhjoslaalypuaolwsh"
    "pualeapzzopmalkhjlyahpuubtilyvmwshjlzkvduaolhswohila"
)


@cache
def first_run(language: str = "de", length: int = c.MOST_LETTERS) -> c.Chances:
    """The page's first press: 1000 texts from the exhibit's seed."""
    return c.chances(language, c.EXHIBIT_SEED, c.TEXTS_A_PRESS, length)


@cache
def full_run() -> c.Chances:
    """Ten presses, 10,000 German texts, as far as the answer needs."""
    return c.chances("de", c.EXHIBIT_SEED, c.MOST_TEXTS, 20)


def test_a_text_folds_to_the_26_letters_umlauts_as_german_writes_them_without() -> None:
    assert c.fold("Ärger über Größe, ẞ!") == "aerger ueber groesse, ss!"
    assert c.fold("Œuvre née à Cañón") == "oeuvre nee a canon"
    assert c.fold("Ő ű 42 €") == "o u 42 €"
    assert c.letters("Ab, z!") == (0, 1, 25)


def test_the_wheel_shifts_wikipedias_example_and_back() -> None:
    assert c.encrypt(PLAIN, 23) == CIPHER
    assert c.decrypt(CIPHER, 23) == PLAIN.lower()
    # Caesar's own shift, after Suetonius: A becomes D.
    assert c.encrypt("a", 3) == "D"
    # Two shifts are one: 3 and 23 make 26, the text itself.
    assert c.encrypt(c.decrypt(c.encrypt("veni vidi vici", 3), 0).lower(), 23) == "VENI VIDI VICI"


def test_the_letter_shares_are_the_sources_folded() -> None:
    w = c.weights("de")
    # Beutelspacher's 27 shares add up to 100.31 %; ß written ss adds its 0.31 % once more.
    assert sum(w) == 100_620
    assert w[18] == 7270 + 2 * 310
    assert w[4] / sum(w) == pytest.approx(0.17293, abs=5e-6)
    assert {lang: sum(c.weights(lang)) for lang in c.LANGUAGES} == {
        "de": 100_620,
        "en": 99_999,
        "fr": 101_058,
        "es": 104_553,
        "it": 99_314,
    }
    assert [c.ALPHABET[c.commonest(lang)] for lang in c.LANGUAGES] == ["e", "e", "e", "e", "a"]
    # French é goes to e, its œ to o and e both.
    assert c.weights("fr")[4] == 14715 + 271 + 1504 + 218 + 8 + 18


def test_the_chi_square_orders_the_shifts_as_its_shortcut_does() -> None:
    found = c.letters(c.SAMPLES["de"])[:40]
    counts = c.counts(found)
    w = c.weights("de")
    total, n = sum(w), len(found)
    chi = c.chi_squares(counts, "de")
    for k in range(26):
        s = sum(counts[(j + k) % 26] ** 2 / w[j] for j in range(26))
        assert chi[k] == pytest.approx(total / n * s - n, rel=1e-12)


def test_the_crack_finds_every_shift_alike() -> None:
    found = c.letters(c.SAMPLES["en"])
    for k in range(26):
        assert c.crack(c.counts([(i + k) % 26 for i in found]), "en").shift == k


def test_practical_cryptographys_cipher_cracks_at_its_key_7() -> None:
    crack = c.crack(c.counts(c.letters(WORKED)), "en")
    assert crack.shift == 7 and crack.tied == (7,)
    assert c.decrypt(WORKED.upper(), 7).startswith("thecaesarcipherisoneoftheearliest")
    # The source prints 33.67 and 1634.09: its table differs from Lewand's in the last places.
    assert crack.chi[7] == pytest.approx(30.71, abs=0.005)
    assert crack.chi[0] == pytest.approx(1631.12, abs=0.005)
    assert abs(crack.chi[0] / 1634.09 - 1) < 0.002


def test_a_whole_alphabet_ties_every_shift_and_two_letters_can_tie_two() -> None:
    crack = c.crack(c.counts(list(range(26))), "de")
    assert crack.tied == tuple(range(26)) and crack.shift == 0
    assert c.crack(c.counts(c.letters("an")), "de").tied == (9, 22)


def test_the_commonest_letter_rule_names_its_shifts() -> None:
    assert c.commonest_shifts(c.counts(c.letters("HHHAB")), "de") == (3,)
    assert c.commonest_shifts(c.counts(c.letters("ab")), "it") == (0, 1)


def test_kafkas_sentence_is_cracked_from_its_eighth_letter_on() -> None:
    found = c.letters(c.SAMPLES["de"])
    assert len(found) == 334
    wrong = [n for n in range(1, len(found) + 1) if c.crack(c.counts(found[:n]), "de").tied[0] != 0]
    assert wrong == [1, 2, 3, 4, 5, 7]
    assert {lang: len(c.letters(c.SAMPLES[lang])) for lang in c.LANGUAGES} == {
        "de": 334,
        "en": 302,
        "fr": 271,
        "es": 304,
        "it": 263,
    }


def test_one_letter_is_read_as_the_commonest_so_it_cracks_with_es_share() -> None:
    w = c.weights("de")
    p = w[4] / sum(w)
    assert full_run().chi[0] == pytest.approx(p, abs=3 * math.sqrt(p * (1 - p) / c.MOST_TEXTS))
    assert full_run().chi[0] == pytest.approx(0.1766, abs=5e-5)
    assert first_run().top[0] == first_run().chi[0]


def test_nine_german_texts_in_ten_are_cracked_from_14_letters_on() -> None:
    curve = full_run().chi
    assert curve[12] == pytest.approx(0.8984, abs=5e-5) and curve[13] == pytest.approx(0.9198, abs=5e-5)
    assert c.fewest(curve, c.NINE_IN_TEN) == 14
    assert c.fewest(curve, c.EVEN) == 5
    # The page's first thousand texts: 90.6 % at 13 letters already.
    first = first_run().chi
    assert c.fewest(first, c.NINE_IN_TEN) == 13 and first[12] == pytest.approx(0.906, abs=5e-4)
    assert c.fewest(first, c.EVEN) == 5 and c.fewest(first, 0.99) == 34
    assert first[9] == pytest.approx(0.824, abs=5e-4)


def test_the_other_languages_need_eleven_to_seventeen_letters() -> None:
    nine = {lang: c.fewest(first_run(lang).chi, c.NINE_IN_TEN) for lang in c.LANGUAGES}
    assert nine == {"de": 13, "en": 17, "fr": 14, "es": 14, "it": 11}


def test_the_commonest_letter_alone_needs_far_more_text() -> None:
    run = first_run("de", c.TRICK_LETTERS)
    assert run.chi[: c.MOST_LETTERS] == first_run().chi
    assert run.top[9] == pytest.approx(0.337, abs=5e-4)
    assert c.fewest(run.top, c.EVEN) == 21
    assert run.top[99] == pytest.approx(0.8765, abs=5e-5) and c.fewest(run.top, c.NINE_IN_TEN) is None
    assert c.fewest(run.chi, 1.0) == 87


def test_a_runs_shortcut_decides_as_the_crack_does_letter_by_letter() -> None:
    for seed in (0, 7, c.EXHIBIT_SEED, 2**32 - 1):
        found = c.random_letters("fr", seed, 40)
        run = c.chances("fr", seed, 1, 40)
        for n in range(1, 41):
            crack = c.crack(c.counts(found[:n]), "fr")
            assert run.chi[n - 1] == (1 / len(crack.tied) if crack.tied[0] == 0 else 0.0)
            tops = c.commonest_shifts(c.counts(found[:n]), "fr")
            assert run.top[n - 1] == (1 / len(tops) if tops[0] == 0 else 0.0)


def test_random_letters_come_as_the_shares_say() -> None:
    firsts = [c.random_letters("de", seed, 1)[0] for seed in range(4000)]
    p = c.weights("de")[4] / sum(c.weights("de"))
    assert firsts.count(4) / 4000 == pytest.approx(p, abs=3 * math.sqrt(p * (1 - p) / 4000))
    assert c.random_letters("de", 5, 30)[:10] == c.random_letters("de", 5, 10)


def test_the_generator_is_birthdays_mulberry32() -> None:
    for seed in (0, 1883, 2**32 - 1):
        for i in (0, 1, 99):
            assert c._draw(seed, i) == birthday._draw(seed, i)


def test_the_fewest_letters_count_from_where_a_curve_stays_up() -> None:
    assert c.fewest([0.2, 0.95, 0.85, 0.92, 0.97], 0.9) == 4
    assert c.fewest([0.2, 0.5], 0.9) is None
    assert c.fewest([0.95, 0.96], 0.9) == 1


def test_a_shift_has_26_keys_a_substitution_26_factorial() -> None:
    assert math.factorial(26) == c.SUBSTITUTION_KEYS
    assert float(c.SUBSTITUTION_KEYS) == pytest.approx(4.0329e26, rel=1e-4)
    assert math.log2(c.SUBSTITUTION_KEYS) == pytest.approx(88.4, abs=0.05)
    assert c.unicity_letters(c.CAESAR_KEYS) == pytest.approx(1.469, abs=5e-4)
    assert c.unicity_letters(c.SUBSTITUTION_KEYS) == pytest.approx(27.62, abs=5e-3)


def test_the_engine_refuses_what_it_cannot_do() -> None:
    with pytest.raises(ValueError, match="a language is one of"):
        c.weights("hu")
    with pytest.raises(ValueError, match="a shift is a whole number from 0 to 25"):
        c.encrypt("a", 26)
    with pytest.raises(ValueError, match="a shift"):
        c.decrypt("A", True)
    with pytest.raises(ValueError, match="no letters"):
        c.chi_squares([0] * 26, "de")
    with pytest.raises(ValueError, match="26 whole numbers"):
        c.crack([1] * 25, "de")
    with pytest.raises(ValueError, match="a letter is a whole number"):
        c.counts([26])
    with pytest.raises(ValueError, match="a seed"):
        c.chances("de", -1, 1, 1)
    with pytest.raises(ValueError, match="texts"):
        c.chances("de", 0, c.MOST_TEXTS + 1, 1)
    with pytest.raises(ValueError, match="letters"):
        c.random_letters("de", 0, c.TRICK_LETTERS + 1)
    with pytest.raises(ValueError, match="a share"):
        c.fewest([0.5], 0.0)
    with pytest.raises(ValueError, match="keys from one"):
        c.unicity_letters(0.5)


def test_the_checks_hold_and_their_words_figures_are_the_engines() -> None:
    results = {r.key: r for r in checks.results("caesar")}
    assert list(results) == ["wheel", "worked_key", "one_letter", "three_letters", "unicity"]
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["wheel"].measured == 35
    assert results["worked_key"].measured == 7
    assert results["one_letter"].expected == pytest.approx(0.17293, abs=5e-6)
    assert results["one_letter"].tolerance == pytest.approx(0.066, abs=5e-4)
    assert results["one_letter"].measured == pytest.approx(0.1766, abs=5e-5)
    assert results["one_letter"].deviation == pytest.approx(0.021, abs=5e-4)
    assert results["three_letters"].expected == pytest.approx(0.3575, abs=5e-5)
    assert results["three_letters"].measured == pytest.approx(0.3614, abs=5e-5)
    assert results["three_letters"].deviation == pytest.approx(0.011, abs=5e-4)
    assert results["three_letters"].tolerance == pytest.approx(0.040, abs=5e-4)
    # The case's step: three letters fall in C(28, 3) ways as counts.
    assert math.comb(26 + 3 - 1, 3) == 3276
    assert results["unicity"].expected == pytest.approx(27.625)
    assert results["unicity"].measured == pytest.approx(27.619, abs=5e-4)
    assert abs(results["unicity"].measured - results["unicity"].expected) / 27.625 < 6e-4
