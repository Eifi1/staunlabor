"""Silence from two sounds' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's start, 20 µs
late, 7 mm of way for the sound; 38 decibels quieter at 100 Hz and 8.5 at 3000; a five
hundredth of a swing and a sixteenth; played as it is, 6 decibels louder; ten decibels up
to a twentieth of a swing, 2500 Hz, and nothing gained from a sixth, 8300 Hz; the strength
off by a tenth, 20 decibels at the most; a whole swing late, a tone silent and a knock a
decibel louder; the quiet patches at 100, 300, 1000 and 3000 Hz beside a head of 21.5 cm;
the knock's closed form against a sum over its pressure; the waves added point by point;
the noise from every direction added up; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import noise_cancelling as n
from staunlabor.domain.experiments import silence_figures

pytestmark = pytest.mark.unit

#: The page's measured comparison, Willard Meeker's earmuff of 1957: "an active attenuation
#: bandwidth of approximately 50–500 Hz, with a maximum attenuation of approximately 20 dB"
#: (Wikipedia, "Active noise control").
MEEKER_HZ = (50.0, 500.0)
MEEKER_DB = 20.0


def _of(**changed: Any) -> n.SilenceFigures:
    return silence_figures(n.Phones(**changed))


def test_the_page_starts_with_a_deep_drone_upside_down_20_microseconds_late():
    assert n.Phones() == n.Phones("tone", 100.0, "inverted", 20.0, 1.0)
    f = _of()
    assert f"{1000 * f.way_m:.1f}" == "6.9"
    assert f"{f.swing_ms:.0f}" == "10" and f.late_swings == pytest.approx(1 / 500)
    assert f.level_db is not None and f"{f.level_db:.1f}" == "-38.0"
    # A bit more than a hundredth of the pressure.
    assert f"{100 * f.residue:.1f}" == "1.3"


def test_the_same_20_microseconds_leave_over_a_third_of_a_high_whistle():
    f = _of(pitch_hz=3000.0)
    assert f"{f.level_db:.1f}" == "-8.5" and f"{100 * f.residue:.0f}" == "37"
    assert f"{f.swing_ms:.2f}" == "0.33"
    assert 16 < 1 / f.late_swings < 17
    # Thirty times the pitch is thirty times the share of a swing.
    assert f.late_swings / _of().late_swings == pytest.approx(30)


def test_played_as_it_is_the_second_sound_makes_it_6_decibels_louder():
    for kind in n.KINDS:
        assert f"{_of(kind=kind, counter='same').level_db:.1f}" == "6.0"
    assert _of(counter="off").residue == 1.0 and _of(counter="off").level_db == 0.0


def test_a_twentieth_of_a_swing_is_ten_decibels_and_a_sixth_is_no_gain():
    f = _of()
    assert f.quiet_hz is not None and f.gain_hz is not None
    assert f"{f.quiet_hz:.0f}" == "2527" and f"{f.gain_hz:.0f}" == "8333"
    assert f"{f.quiet_hz * 20e-6:.4f}" == "0.0505"
    assert f.gain_hz * 20e-6 == pytest.approx(1 / 6)
    assert _of(pitch_hz=f.quiet_hz).level_db == pytest.approx(-10)
    assert _of(pitch_hz=f.gain_hz).residue == pytest.approx(1)
    # Half the delay, twice the pitch.
    assert _of(delay_us=10.0).quiet_hz == pytest.approx(2 * f.quiet_hz)


def test_the_limits_hold_for_every_strength():
    for g in (0.75, 0.9, 1.1, 1.3):
        for share in (n.QUIET, 1.0):
            hz = n.quiet_to_hz(100.0, g, share)
            assert hz is not None
            assert _of(pitch_hz=hz, delay_us=100.0, strength=g).residue == pytest.approx(share)
    # Too weak or too strong by more than 32 %: never ten decibels.
    assert f"{100 * n.QUIET:.0f}" == "32"
    assert n.quiet_to_hz(20.0, 0.5, n.QUIET) == n.quiet_to_hz(20.0, 1.5, n.QUIET) == 0.0
    assert n.quiet_to_hz(0.0, 0.0, n.QUIET) == 0.0
    # Without a delay every pitch; and so with a counter sound too weak to do harm or good.
    assert n.quiet_to_hz(0.0, 1.0, n.QUIET) is None and n.quiet_to_hz(5.0, 0.0, 1.0) is None


def test_a_tenth_too_weak_or_too_strong_leaves_20_decibels_at_the_most():
    for g in (0.9, 1.1):
        assert f"{_of(delay_us=0.0, strength=g).level_db:.1f}" == "-20.0"
        assert all(_of(pitch_hz=hz, strength=g).level_db > -20 for hz in (50.0, 100.0, 1000.0))


def test_the_earmuff_of_1957_did_less_than_the_model_in_its_whole_band():
    for hz in MEEKER_HZ:
        level = _of(pitch_hz=hz).level_db
        assert level is not None and level < -MEEKER_DB


def test_with_no_delay_and_the_right_strength_nothing_at_all_is_left():
    for kind in n.KINDS:
        assert _of(kind=kind, delay_us=0.0).residue == 0.0
        assert _of(kind=kind, delay_us=0.0).level_db is None
    assert n.level_db(n.HUSHED) is None and n.level_db(0.0) is None and n.level_db(1.0) == 0.0


def test_a_whole_swing_late_a_tone_is_silent_again_and_a_knock_is_louder():
    assert _of(pitch_hz=2000.0, delay_us=500.0).level_db is None
    knock = _of(kind="knock", pitch_hz=2000.0, delay_us=500.0)
    assert f"{knock.level_db:.1f}" == "1.0"
    # Half a swing late the tone is twice as strong.
    assert _of(pitch_hz=2000.0, delay_us=250.0).residue == pytest.approx(2)
    # Three swings late the knock and its answer stand apart: twice the energy, 3 dB.
    assert f"{_of(kind='knock', pitch_hz=3000.0, delay_us=1000.0).level_db:.1f}" == "3.0"
    # Early, the knock is cancelled as well as the tone: 38 decibels.
    assert f"{_of(kind='knock').level_db:.0f}" == "-38"


def test_the_share_left_is_that_of_the_waves_added_point_by_point():
    for kind in n.KINDS:
        for counter, sign in n.COUNTERS.items():
            for late, g in ((0.002, 1.0), (0.06, 1.0), (0.3, 0.7), (1.0, 1.2), (2.4, 0.4)):
                # Sixteen swings, whole ones for the tone, the knock in the middle.
                times = [k / 200 - 8 for k in range(3200)]
                alone = math.fsum(n.pressure(kind, u) ** 2 for u in times)
                both = math.fsum((n.pressure(kind, u) + sign * g * n.pressure(kind, u - late)) ** 2 for u in times)
                p = n.Phones(kind, 1000.0, counter, 1000 * late, g)
                assert n.residue(p) == pytest.approx(math.sqrt(both / alone), rel=1e-9, abs=1e-9)


def test_the_knock_is_over_after_about_three_swings():
    assert n.pressure("knock", 0.0) == 1.0 and n.pressure("tone", 0.0) == 1.0
    assert all(abs(n.pressure("knock", u)) < 0.012 for u in (-1.5, 1.5, 2.0, 3.0))
    assert abs(n.pressure("knock", 1.0)) > 0.1


def test_the_quiet_patch_shrinks_from_30_centimetres_to_one():
    along = {hz: 200 * n.patch_half_m(hz, 1.0) for hz in (100.0, 300.0, 1000.0, 3000.0)}
    across = {hz: 200 * n.patch_half_m(hz, 0.0) for hz in (300.0, 1000.0, 3000.0)}
    assert [f"{v:.0f}" for v in along.values()] == ["30", "10", "3", "1"]
    assert [f"{v:.0f}" for v in across.values()] == ["20", "6", "2"]
    for hz, wide in along.items():
        assert f"{wide / 100 * hz / n.SOUND_M_S:.3f}" == "0.088"
    assert across[1000.0] / along[1000.0] == pytest.approx(2, rel=0.01)
    assert 100 * n.HEAD_M == 21.5 and along[1000.0] < 21.5 / 7


def test_the_patch_s_rim_is_ten_decibels_down_in_noise_from_every_direction():
    """The waves come from everywhere on a sphere, each with the energy of its patch; how
    alike the noise is at two places is the mean of their phase differences' cosines. The
    loudspeaker's wave turns by ``k·Δ·cos φ`` on the way."""
    k, steps = 2 * math.pi * 1000.0 / n.SOUND_M_S, 20_000

    def around_db(away: float, cos_phi: float) -> float:
        alike = math.fsum(math.cos(k * away * (2 * (i + 0.5) / steps - 1)) for i in range(steps)) / steps
        return 10 * math.log10(2 - 2 * alike * math.cos(k * away * cos_phi))

    for cos_phi in (0.0, 0.3, -0.7, 1.0):
        rim = n.patch_half_m(1000.0, cos_phi)
        assert around_db(rim, cos_phi) == pytest.approx(-10, abs=1e-6)
        assert around_db(rim / 2, cos_phi) < -15
    # Metres off, the two know nothing of each other: twice the energy, 3 dB louder.
    assert around_db(5.0, 1.0) == pytest.approx(3, abs=0.1)


def test_the_engine_refuses_what_no_headphone_can_be():
    for changed, words in (
        ({"kind": "song"}, "the noise is"),
        ({"counter": "loud"}, "the counter sound is"),
        ({"pitch_hz": 10.0}, "the pitch is"),
        ({"pitch_hz": math.nan}, "the pitch is"),
        ({"delay_us": -1.0}, "the delay is"),
        ({"strength": 2.5}, "the strength is"),
    ):
        with pytest.raises(ValueError, match=words):
            n.Phones(**changed)  # type: ignore[arg-type]
    for call in (n.pressure, n.unlike):
        with pytest.raises(ValueError, match="the noise is"):
            call("song", 0.0)
        with pytest.raises(ValueError, match="a time is"):
            call("tone", math.inf)
    with pytest.raises(ValueError, match="a share is"):
        n.level_db(-0.1)
    with pytest.raises(ValueError, match="the share asked for"):
        n.quiet_to_hz(20.0, 1.0, 0.0)
    with pytest.raises(ValueError, match="a delay and a strength"):
        n.quiet_to_hz(-1.0, 1.0, 0.5)
    with pytest.raises(ValueError, match="the pitch is"):
        n.patch_half_m(1e6, 1.0)
    with pytest.raises(ValueError, match="a direction"):
        n.patch_half_m(100.0, 1.5)


def test_the_six_checks_hold_and_say_what_their_words_state():
    found = {r.key: r for r in results("silence")}
    assert list(found) == ["late", "doubled", "weak", "ears", "knock", "patch"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, True, True, True, False]
    assert f"{found['late'].expected:.3f}" == "0.375"
    assert f"{found['doubled'].expected:.2f}" == "6.02"
    assert f"{found['weak'].expected:.0f}" == "-20"
    assert f"{found['ears'].expected:.2f}" == "2.00"
    assert f"{found['ears'].setting['delay_us']:.0f}" == "627"
    assert f"{found['knock'].expected:.3f}" == "1.124"
    assert f"{100 * found['patch'].expected:.1f}" == "10.1" and f"{100 * found['patch'].measured:.1f}" == "10.0"
