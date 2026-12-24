"""How often must one listen?: every figure the page's prose states, the tone that comes back against the samples
themselves and the sum of sincs, and the rounding against the rule of six decibels a bit."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sampling_figures
from staunlabor.domain.experiments import tone_sampling as ts

pytestmark = pytest.mark.unit

#: What the sources say of hearing and of the telephone's band, Hz ("44,100 Hz", "G.711").
HEARD_HZ = (20, 20_000)
PHONE_BAND_HZ = (300, 3_400)


def test_a_whistle_of_7000_hz_heard_8000_times_a_second_comes_back_as_1000_hz_nearly_three_octaves_lower():
    f = sampling_figures(ts.Setup())
    assert (ts.Setup().tone_hz, ts.Setup().rate_hz, ts.Setup().bits, ts.Setup().filtered) == (7000, 8000, 16, False)
    assert (f.kind, f.returned_hz, f.limit_hz) == ("alias", 1000, 4000.0)
    assert 2.7 < math.log2(7000 / 1000) < 3


def test_tones_of_1000_7000_and_9000_hz_give_the_same_numbers():
    rows = [[ts.code(ts.Setup(hz), n) for n in range(100)] for hz in (1000, 7000, 9000)]
    assert rows[0] == rows[1] == rows[2]
    assert rows[0][:5] == [32767, 23170, 0, -23171, -32768]
    # At twice the rate they no longer do.
    assert ts.code(ts.Setup(7000, 16_000), 1) != ts.code(ts.Setup(1000, 16_000), 1)


@pytest.mark.parametrize("tone, rate", [(7000, 8000), (6000, 10_000), (11_000, 4000), (11_990, 4100), (3500, 8000)])
def test_the_returned_tone_has_the_samples_of_the_played_one_and_no_lower_tone_has(tone: int, rate: int):
    back = ts.returned_hz(tone, rate)
    assert back <= rate / 2
    for n in range(200):
        assert math.cos(2 * math.pi * back * n / rate) == pytest.approx(
            math.cos(2 * math.pi * tone * n / rate), abs=1e-9
        )
    # The source's rule: the smallest of |f + N·f_s|.
    assert back == min(abs(tone + k * rate) for k in range(-10, 11))


def test_the_sum_of_sincs_makes_the_lower_tone_not_the_played_one():
    """``x(t) = Σ x[n]·sinc(t/T − n)`` over many samples, between two of them, for the page's start."""
    s = ts.Setup()
    for u in (0.3, 0.5, 2.7):
        summed = sum(
            math.cos(2 * math.pi * 7000 * n / 8000) * math.sin(math.pi * (u - n)) / (math.pi * (u - n))
            for n in range(-20_000, 20_001)
        )
        assert summed == pytest.approx(math.cos(2 * math.pi * 1000 * u / 8000), abs=1e-4)
        assert ts.rebuilt(s, u / 8000) == pytest.approx(summed, abs=2e-4)
        assert abs(summed - math.cos(2 * math.pi * 7000 * u / 8000)) > 0.05


def test_the_rebuilt_tone_goes_through_the_numbers_written():
    for bits in (1, 3, 8):
        s = ts.Setup(bits=bits)
        for n in range(12):
            written = (ts.code(s, n) + 0.5) / 2 ** (bits - 1)
            assert ts.rebuilt(s, n / s.rate_hz) == pytest.approx(written, abs=1e-9)
            assert abs(ts.rounding(s, n)) <= 0.5 / 2 ** (bits - 1) + 1e-9


def test_more_than_two_samples_a_cycle_bring_the_tone_back_and_exactly_two_only_at_the_crests():
    assert sampling_figures(ts.Setup(3990)).kind == "same"
    assert sampling_figures(ts.Setup(3990)).returned_hz == 3990
    assert sampling_figures(ts.Setup(4000)).kind == "edge"
    assert sampling_figures(ts.Setup(4000)).per_cycle == 2
    assert sampling_figures(ts.Setup(4010)).returned_hz == 3990
    # A quarter of a cycle later every sample at the edge is naught.
    assert all(abs(math.cos(math.pi * n + math.pi / 2)) < 1e-12 for n in range(50))
    # So at three times the edge, which folds onto it.
    third = sampling_figures(ts.Setup(12_000))
    assert (third.kind, third.returned_hz) == ("alias", 4000) and third.returned_hz == third.limit_hz
    assert all(abs(math.cos(2 * math.pi * 12_000 * n / 8000 + math.pi / 2)) < 1e-12 for n in range(50))
    # As often as the tone swings: always the same number, no tone.
    still = sampling_figures(ts.Setup(8000))
    assert (still.kind, still.returned_hz, still.error_db) == ("still", 0, None)
    assert {ts.code(ts.Setup(8000), n) for n in range(50)} == {32767}


def test_a_rising_tone_comes_back_rising_falling_and_rising_again():
    back = [ts.returned_hz(hz, 8000) for hz in (500, 4000, 6000, 8000, 12_000)]
    assert back == [500, 4000, 2000, 0, 4000]


def test_the_filter_takes_out_what_would_come_back_wrong_and_nothing_else():
    gone = ts.Setup(filtered=True)
    assert sampling_figures(gone).kind == "removed" and sampling_figures(gone).error_db is None
    assert ts.rebuilt(gone, 1e-4) == 0.0 and ts.wave(gone, 3) == 0.0
    assert sampling_figures(ts.Setup(4000, filtered=True)).kind == "removed"
    assert sampling_figures(ts.Setup(3990, filtered=True)) == sampling_figures(ts.Setup(3990))


def test_the_disc_holds_what_we_hear_and_has_2050_hz_left_for_its_filter():
    f = sampling_figures(ts.Setup(rate_hz=ts.CD_HZ))
    assert f.limit_hz == 22_050 and f.levels == 65_536
    assert f.limit_hz - HEARD_HZ[1] == 2050
    assert 2 * HEARD_HZ[1] == 40_000 < ts.CD_HZ
    assert f.bits_s == 705_600


def test_the_telephone_writes_8000_numbers_of_8_bits():
    f = sampling_figures(ts.Setup(PHONE_BAND_HZ[1], ts.PHONE_HZ, 8))
    assert (f.bits_s, f.levels, f.kind) == (64_000, 256, "same")
    assert PHONE_BAND_HZ[1] < f.limit_hz == 4000


def test_every_bit_more_halves_the_step_and_puts_the_error_some_6_db_lower():
    db = [sampling_figures(ts.Setup(997, 44_100, bits)).error_db or 0.0 for bits in range(1, 17)]
    assert f"{20 * math.log10(2):.2f}" == "6.02"
    # The rule for an evenly spread error, 1.76 + 6.02·Q: within a decibel from 4 bits on.
    assert all(abs(got - (1.761 + 6.0206 * bits)) < 1 for bits, got in enumerate(db, start=1) if bits >= 4)
    assert [round(db[k - 1]) for k in (8, 16)] == [50, 98]
    assert f"{db[7]:.1f}" == "49.8" and f"{1.761 + 6.02 * 8:.1f}" == "49.9" and f"{1.761 + 6.02 * 16:.2f}" == "98.08"
    assert f"{10 * math.log10(1.5):.2f}" == "1.76"


def test_a_tone_that_repeats_eight_numbers_has_its_own_error():
    assert f"{sampling_figures(ts.Setup()).error_db:.1f}" == "96.3"
    assert f"{sampling_figures(ts.Setup(bits=1)).error_db:.1f}" == "5.3"


@pytest.mark.parametrize(
    "bad",
    [
        {"tone_hz": 499},
        {"tone_hz": 12_001},
        {"tone_hz": 1000.5},
        {"rate_hz": 3999},
        {"rate_hz": 44_101},
        {"bits": 0},
        {"bits": 17},
        {"bits": True},
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(bad: dict[str, int]):
    with pytest.raises(ValueError, match="a whole number from"):
        ts.Setup(**bad)


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("sampling")}
    assert list(found) == ["fold", "whistle", "disc", "sixteen", "phone", "one_bit"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["one_bit"]
    assert found["fold"].expected == 4000 and found["whistle"].expected == 1000
    assert f"{found['sixteen'].measured:.2f}" == "98.15"
    assert f"{found['one_bit'].expected:.2f}" == "6.44"
    assert f"{1.761 + 6.02:.2f}" == "7.78"
    assert f"{0.75 - 2 / math.pi:.4f}" == "0.1134" and f"{0.5 / (0.75 - 2 / math.pi):.2f}" == "4.41"
    assert math.gcd(997, 44_100) == 1
