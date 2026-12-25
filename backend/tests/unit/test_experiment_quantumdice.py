"""The dice nobody can know: the engine against the figures the page states.

Asserted here: the generator's 10,000th number; the start's seed 1905, 273 seeds left after 8 bits, alone after 18, every
bet won from the 34th bit on; each of the 65,536 seeds alone after 33 bits at the latest; 17.3 bits on average, one more
for each bit of the seed; the photon's bits, which fit a wrong seed for three bits and then none, 80 of 167 bets won;
π's first hundred digits (NIST's P-values 0.110 and 0.501) and its first two hundred, 80 ones, which fail the first test;
the four times to try every seed; the uneven mirror at 70 %, 1390 ones of 2000, 410 bits kept with 202 ones, 42 % of
the pairs and a quarter of the bits at best; the refusals; the checks.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import quantum_random as q

pytestmark = pytest.mark.unit

PAGE = q.Setup()
PHOTON = replace(PAGE, source="photon")
PI = replace(PAGE, source="pi")
YEAR_S = 365.25 * 86_400


def _after(setup: q.Setup, bits: int) -> q.Figures:
    return q.figures(replace(setup, bits=bits), q.watch(setup))


def _pi_digits(count: int) -> str:
    """Machin's formula in whole numbers: π's first binary digits, written again here."""
    one = 1 << (count + 40)

    def arctan(x: int) -> int:
        power = total = one // x
        n, sign = 3, -1
        while power:
            power //= x * x
            total += sign * (power // n)
            n, sign = n + 2, -sign
        return total

    return bin(4 * (4 * arctan(5) - arctan(239)))[2 : 2 + count]


def test_the_generator_gives_the_ten_thousandth_number_the_standard_states() -> None:
    assert q.number_at(1, 10_000) == 1_043_618_065
    assert q.number_at(1, 1) == 16_807
    # One small seed after another begins low: why the first number is left out.
    assert all(2 * q.number_at(seed, 1) < q.MODULUS for seed in range(1, 2**15))
    assert q.MODULUS == 2**31 - 1


def test_the_machine_finds_the_seed_and_then_wins_every_bet() -> None:
    turns = q.watch(PAGE)
    assert _after(PAGE, 0).left == 65_536
    assert _after(PAGE, 8).left == 273
    assert next(i for i, turn in enumerate(turns, 1) if turn.left == 1) == 18
    assert {turn.only for turn in turns[17:]} == {1905}
    assert q.LEARNING == 33
    end = _after(PAGE, 200)
    assert (end.only, end.won, end.counted) == (1905, 167, 167)
    assert end.frequency_p is not None and end.runs_p is not None
    assert min(end.frequency_p, end.runs_p) > q.TEST_LEVEL


def test_every_seed_of_the_page_stands_alone_after_33_bits() -> None:
    states = [q.number_at(seed, 1) for seed in range(1, 2**16 + 1)]
    codes = [0] * len(states)
    alone = None
    for n in range(1, 34):
        states = [q.MULTIPLIER * state % q.MODULUS for state in states]
        codes = [2 * code + (2 * state >= q.MODULUS) for code, state in zip(codes, states, strict=True)]
        if alone is None and max(Counter(codes).values()) == 1:
            alone = n
    assert alone == 33


def test_a_seed_twice_as_many_costs_one_bit_more() -> None:
    usual = {k: _after(replace(PAGE, seed_bits=k, seed=1), 0).usual_bits for k in (8, 12, 15, 16)}
    assert usual[16] == pytest.approx(17.3, abs=0.05)
    assert usual[12] == pytest.approx(13.3, abs=0.05)
    assert usual[16] - usual[15] == pytest.approx(1, abs=1e-4)
    # Four thirds of a bit more than the seed's length.
    assert usual[16] - 16 == pytest.approx(4 / 3, abs=0.001)
    # Debian's keys of 2006: 15 bits.
    assert 2**15 == 32_768


def test_no_seed_fits_the_photon_and_half_the_bets_are_lost() -> None:
    turns = q.watch(PHOTON)
    assert [i for i, turn in enumerate(turns, 1) if turn.only] == [18, 19, 20]
    assert {turn.only for turn in turns[17:20]} == {17_137}
    assert all(turn.left == 0 for turn in turns[20:])
    end = _after(PHOTON, 200)
    assert (end.won, end.counted, end.left, end.only) == (80, 167, 0, None)
    assert end.frequency_p is not None and end.runs_p is not None
    assert min(end.frequency_p, end.runs_p) > q.TEST_LEVEL


def test_with_no_seed_left_the_machine_bets_on_the_last_bit() -> None:
    turns = q.watch(PHOTON)
    assert all(turns[i].bet == turns[i - 1].bit for i in range(21, 200))


def test_pi_passes_as_random_at_a_hundred_digits_and_fails_at_two_hundred() -> None:
    bits = "".join(str(turn.bit) for turn in q.watch(PI))
    assert bits == _pi_digits(200)
    hundred, all_of_them = _after(PI, 100), _after(PI, 200)
    assert hundred.frequency_p == pytest.approx(0.109599, abs=5e-7)
    assert hundred.runs_p == pytest.approx(0.500798, abs=5e-7)
    assert all_of_them.ones == 80
    assert all_of_them.frequency_p == pytest.approx(0.0047, abs=5e-5)
    assert all_of_them.left == 0


def test_the_tests_need_a_hundred_bits_and_even_ones() -> None:
    assert _after(PAGE, 99).frequency_p is None and _after(PAGE, 99).runs_p is None
    # NIST's own short examples, 2.1.4 and 2.3.4.
    assert q.frequency_p((1, 0, 1, 1, 0, 1, 0, 1, 0, 1)) == pytest.approx(0.527089, abs=5e-7)
    assert q.runs_p((1, 0, 0, 1, 1, 0, 1, 0, 1, 1)) == pytest.approx(0.147232, abs=5e-7)
    assert q.runs_p((1,) * 100) == 0
    # Heads and tails in turn: as even as can be, and thrown out by the second test.
    turn_about = (0, 1) * 50
    assert q.frequency_p(turn_about) == 1
    assert q.runs_p(turn_about) < q.TEST_LEVEL
    assert q.runs_p((0,) * 50 + (1,) * 50) < q.TEST_LEVEL


def test_even_rows_fail_a_test_now_and_then() -> None:
    values = [_after(replace(PHOTON, seed_bits=4, seed=1, photon_seed=s), 200).frequency_p for s in range(500)]
    failed = sum(p is not None and p < q.TEST_LEVEL for p in values)
    assert 1 <= failed <= 12  # about one in a hundred


def test_the_times_to_try_every_seed() -> None:
    assert q.SEEDS_A_SECOND == 1e9
    assert q.search_s(16) == pytest.approx(65.5e-6, rel=1e-3)
    assert q.search_s(15) == pytest.approx(32.8e-6, rel=2e-3)
    assert q.search_s(32) == pytest.approx(4.3, abs=0.01)
    assert q.search_s(64) / YEAR_S == pytest.approx(585, abs=0.5)
    assert q.search_s(128) / YEAR_S == pytest.approx(1.08e22, rel=2e-3)


def test_von_neumanns_pairs_make_the_uneven_mirror_even() -> None:
    bent = q.mirror(PAGE)
    assert (q.MIRROR_BITS, bent.raw_ones, bent.kept, bent.kept_ones) == (2000, 1390, 410, 202)
    assert bent.raw_p < 1e-60
    assert bent.kept_p > q.TEST_LEVEL
    assert len(bent.raw) == 2 * q.MIRROR_PAIRS == 32
    # 2·0.7·0.3 of the pairs, half of them at an even mirror, a quarter of the bits.
    share = 2 * 0.7 * 0.3
    assert share == pytest.approx(0.42)
    even = [q.mirror(replace(PAGE, through=0.5, photon_seed=s)).kept for s in range(50)]
    assert sum(even) / (50 * q.MIRROR_BITS) == pytest.approx(0.25, abs=0.005)
    for through in (0.1, 0.3, 0.9):
        many = [q.mirror(replace(PAGE, through=through, photon_seed=s)) for s in range(100)]
        assert sum(m.kept_ones for m in many) / sum(m.kept for m in many) == pytest.approx(0.5, abs=0.015)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"source": "dice"}, "one of computer, photon, pi"),
        ({"seed_bits": 17}, "from 4 to 16"),
        ({"seed": 0}, "from 1 to 65536"),
        ({"seed": 1.5}, "whole number"),
        ({"seed_bits": 8}, "no longer than its bits"),
        ({"photon_seed": -1}, "photons' draw"),
        ({"bits": 201}, "from 0 to 200"),
        ({"through": 0.95}, "0.1 to 0.9"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        q.watch(replace(PAGE, **change))


def test_it_refuses_a_seed_too_long_to_time() -> None:
    with pytest.raises(ValueError, match="1 to 256"):
        q.search_s(257)


def test_the_checks_hold() -> None:
    checked = {result.key: result for result in results("quantumdice")}
    assert set(checked) == {"minstd", "frequency", "runs", "alone", "kept", "half"}
    for result in checked.values():
        assert result.deviation <= result.tolerance, result.key
    assert checked["alone"].expected == pytest.approx(13.33, abs=0.005)
    assert checked["alone"].measured == pytest.approx(13.29, abs=0.005)
    assert checked["kept"].expected == pytest.approx(0.42)
