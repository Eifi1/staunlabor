"""The touch tones' engine against what its page says.

Every figure of the page's sentences is asserted here: the seven pitches, their fixed step and how far every key's pair misses
the simple ratios of a voice; the page's first press and its hundred tries; strong noise, 25.6 ms and 100 ms; a phone off
pitch, too short and too long a listen; the filters against plain sums; the refusals; the checks' figures.
"""

from __future__ import annotations

import cmath
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dtmf_figures as figures
from staunlabor.domain.experiments import dtmf_tries as tries
from staunlabor.domain.experiments import touch_tones as engine

pytestmark = pytest.mark.unit

PAGE = engine.Press()
#: The same press on an all but silent line.
STILL = replace(PAGE, noise_db=-30.0)
#: The fourth column's pitch, which ordinary telephones lack.
FOURTH_HZ = 1633.0
#: Schenker's lowest column in 1960 (his figure 5), which today's standard lacks.
SCHENKER_LOWEST_HZ = 1094


def counts(p: engine.Press) -> tuple[int, int, int]:
    t = tries(p)
    return t.right, t.unsure, t.wrong


def test_twelve_keys_are_four_low_and_three_high_pitches():
    pairs = {key: engine.pitches(key) for key in engine.KEYS}
    assert len(set(pairs.values())) == 12 and len(engine.LOW_HZ + engine.HIGH_HZ) == 7
    assert pairs["1"] == (697, 1209) and pairs["5"] == (770, 1336) and pairs["0"] == (941, 1336)
    assert pairs["3"] == (697, 1477) and pairs["#"] == (941, 1477) and pairs["*"] == (941, 1209)


def test_each_pitch_is_21_nineteenths_of_the_one_before_it_to_a_whole_hertz_or_so():
    for group in (engine.LOW_HZ, (*engine.HIGH_HZ, FOURTH_HZ)):
        for lower, upper in itertools.pairwise(group):
            assert upper == pytest.approx(lower * 21 / 19, abs=1.2)
    assert f"{100 * (21 / 19 - 1):.1f}" == "10.5"
    assert round(engine.HIGH_HZ[0] * 19 / 21) == SCHENKER_LOWEST_HZ and SCHENKER_LOWEST_HZ not in engine.HIGH_HZ


def test_no_key_s_pair_comes_nearer_than_2_8_percent_to_a_simple_ratio_of_a_voice():
    ratios = [1 / 2, 2 / 3, 3 / 4, 3 / 5, 4 / 5, 5 / 6]
    misses = {
        key: min(abs(high / low * r - 1) for r in ratios) for key in engine.KEYS for low, high in [engine.pitches(key)]
    }
    assert min(misses, key=lambda key: misses[key]) == "*"
    assert f"{100 * misses['*']:.1f}" == "2.8"


def test_the_page_starts_with_a_5_in_noise_as_strong_as_its_tones_and_understands_all_hundred():
    assert engine.Press("5", 0.0, 25.6, 0.0, 2.0, 3) == PAGE
    f = figures(PAGE)
    assert f.samples == 205 and f.named == "5" and f.decided and not f.faint
    assert [f"{s:.2f}" for s in f.strengths] == ["0.10", "0.88", "0.18", "0.14", "0.11", "1.16", "0.12"]
    assert f"{f.noise_strength:.2f}" == "0.14" and f"{100 * f.neighbour:.0f}" == "7"
    assert f"{100 * f.low_rival:.0f}" == "21" and f"{100 * f.high_rival:.0f}" == "10"
    assert counts(PAGE) == (100, 0, 0)
    # The page test's other noise, seed 1.
    assert figures(replace(PAGE, seed=1)).decided and figures(replace(PAGE, seed=1)).named == "5"
    assert figures(replace(STILL, off_percent=1.5)).decided
    for key in engine.KEYS:
        assert figures(replace(PAGE, key=key)).named == key and figures(replace(PAGE, key=key)).decided
        assert counts(replace(PAGE, key=key)) == (100, 0, 0)


def test_the_two_tones_have_power_1_together_and_the_noise_the_power_it_is_set_to():
    f = figures(PAGE)
    assert f.low_height**2 / 2 + f.high_height**2 / 2 == pytest.approx(1, rel=1e-12)
    assert f"{f.low_height:.2f}" == "0.88" and f"{f.high_height:.2f}" == "1.11"
    many = engine.line(PAGE, 40_000)
    assert sum(x * x for x in many) / len(many) == pytest.approx(2, rel=0.03)


def test_ten_times_the_tones_power_in_noise_20_of_100_after_25_6_ms_and_88_after_100():
    loud = replace(PAGE, noise_db=10.0)
    assert counts(loud) == (20, 79, 1)
    assert counts(replace(loud, listen_ms=100.0)) == (88, 12, 0)
    assert not figures(loud).decided and figures(replace(loud, listen_ms=100.0)).decided
    assert f"{100 * figures(loud).low_rival:.1f}" == "53.7"
    assert f"{figures(loud).noise_strength:.2f}" == "0.44"
    assert f"{figures(replace(loud, listen_ms=100.0)).noise_strength:.2f}" == "0.22"


def test_too_short_a_listen_cannot_tell_the_rows_apart():
    short = figures(replace(STILL, listen_ms=6.0))
    assert engine.RATE_HZ == 8000 and f"{100 * short.low_rival:.1f}" == "82.1"
    assert not short.decided and f"{100 * short.neighbour:.0f}" == "71"
    assert counts(replace(STILL, listen_ms=6.0)) == (0, 100, 0)
    assert f"{short.apart_ms:.1f}" == "13.7"
    # 13.7 ms are 109.6 samples: the neighbour's filter is then all but silent.
    assert engine.leak(73.0, 110) < 0.005


def test_too_long_a_listen_is_deaf_to_a_phone_1_5_percent_off():
    off = replace(STILL, off_percent=1.5)
    assert counts(off) == (100, 0, 0) and f"{100 * figures(off).kept:.0f}" == "62"
    long = figures(replace(off, listen_ms=50.0))
    assert not long.decided and long.faint and long.kept < 0.003
    assert counts(replace(off, listen_ms=50.0)) == (0, 100, 0)
    # Every key, a little off either way, in the page's 25.6 ms.
    for key in engine.KEYS:
        for percent in (-1.5, 1.5):
            assert counts(replace(off, key=key, off_percent=percent)) == (100, 0, 0)


def test_goertzel_s_filters_are_plain_sums_of_samples_times_cosine_and_sine():
    samples = engine.line(replace(PAGE, noise_db=5.0), 333)
    for hz, strength in zip(engine.LOW_HZ + engine.HIGH_HZ, engine.strengths(samples), strict=True):
        turn = 2 * math.pi * hz / 8000
        summed = sum(x * cmath.exp(-1j * turn * n) for n, x in enumerate(samples))
        assert strength == pytest.approx(2 * abs(summed) / 333, rel=1e-10)


def test_a_neighbour_s_tone_goes_round_and_comes_back_to_naught():
    for off in (0.0, 22.0, 73.0, 512.0):
        for count in (1, 48, 205, 800):
            arrows = sum(cmath.exp(2j * math.pi * off * n / 8000) for n in range(count))
            assert engine.leak(off, count) == pytest.approx(abs(arrows) / count, abs=1e-12)


def test_the_noise_alone_makes_a_filter_say_2_sigma_over_the_root_of_n():
    # The tones taken out again: line minus the same line with hardly any noise, 400 seeds.
    total = 0.0
    for seed in range(1, 401):
        loud = engine.line(replace(PAGE, seed=seed), 205)
        still = engine.line(replace(STILL, seed=seed), 205)
        share = 1 - 10**-1.5
        total += engine.strengths([(a - b) / share for a, b in zip(loud, still, strict=True)])[2] ** 2
    assert math.sqrt(total / 400) == pytest.approx(figures(PAGE).noise_strength, rel=0.1)


def test_the_decision_needs_both_groups_and_the_shown_press_is_the_first_of_the_hundred():
    assert engine.HALF == 0.5 and engine.FAINT == 0.25 and engine.TRIES == 100
    for p in (PAGE, replace(PAGE, noise_db=15.0), replace(STILL, listen_ms=4.0)):
        f = figures(p)
        assert f.decided == (not f.faint and max(f.low_rival, f.high_rival) <= 0.5)
        assert sum(counts(p)) == 100
    # The last seed's next one is the first again.
    assert sum(counts(replace(PAGE, seed=engine.LAST_SEED))) == 100


def test_the_engine_refuses_what_no_telephone_has():
    for key in ("", "A", "12"):
        with pytest.raises(ValueError, match="a key is one of"):
            engine.Press(key=key)
    for name, value in (("noise_db", 16.0), ("listen_ms", 3.0), ("off_percent", math.nan), ("twist_db", -11.0)):
        with pytest.raises(ValueError, match=name):
            replace(PAGE, **{name: value})
    for seed in (0, engine.LAST_SEED + 1, 1.5, True):
        with pytest.raises(ValueError, match="a seed is"):
            engine.Press(seed=seed)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_have_the_figures_their_words_state():
    found = {r.key: r for r in results("dtmf")}
    assert list(found) == ["step", "sum", "twist", "apart", "off", "noise"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["off", "noise"]
    assert f"{found['step'].expected:.2f}" == "770.37" and found["step"].measured == 770
    assert f"{found['sum'].expected:.4f}" == "0.8842"
    assert f"{found['twist'].expected:.3f}" == "1.259"
    assert f"{found['apart'].expected:.2f}" == "13.70"
    assert f"{found['off'].expected:.3f}" == "0.548" and f"{0.015 * 1477:.1f}" == "22.2"
    assert f"{360 * 0.015 * 1477 / 8000:.2f}" == "1.00"
    assert f"{found['noise'].expected:.4f}" == "0.1397" and f"{math.sqrt(205):.1f}" == "14.3"
