"""The tone nobody plays: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the note that stays
without its lowest partials; the even ones an octave up; the shift by 90 Hz that moves
the pitch by some 18; the jump past half a note; the weight that ends at 33 ms; where the
model goes astray; the refusals; and the six checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import missing_fundamental as m

pytestmark = pytest.mark.unit


def _pitch(**change: object) -> float:
    best = m.figures(m.Tone(**change)).best  # type: ignore[arg-type]
    assert best is not None
    return best.pitch_hz


def test_the_page_starts_with_the_whole_note_whose_lowest_partial_is_its_pitch():
    f = m.figures(m.Tone())
    assert f.sounding == tuple(range(1, 13)) and f.frequencies[:3] == (100, 200, 300)
    assert f.best and f.best.pitch_hz == pytest.approx(100) and f.best.match == pytest.approx(1)
    assert f.best.delay_s == pytest.approx(0.010)
    assert f.there and not f.wavers and not f.few


def test_a_small_loudspeaker_plays_nothing_below_300_hz_and_the_note_of_100_stays():
    f = m.figures(m.Tone(speaker_hz=300))
    assert f.sounding == tuple(range(3, 13)) and f.frequencies[0] == 300
    assert f.best and f.best.pitch_hz == pytest.approx(100) and f.best.match == pytest.approx(1)
    assert not f.there and not f.wavers


def test_the_pitch_stays_however_many_of_the_lowest_partials_go():
    # Down to three left, 10, 11 and 12; the last two alone lead the model astray.
    for lowest in range(1, 11):
        assert _pitch(partials=tuple(range(lowest, 13))) == pytest.approx(100), lowest
    assert _pitch(partials=(11, 12)) == pytest.approx(576, abs=1)


def test_almost_every_choice_of_partials_of_100_hz_gives_their_greatest_common_divisor():
    astray = 0
    choices = [c for k in range(1, 13) for c in itertools.combinations(range(1, 13), k)]
    assert len(choices) == 4095
    for choice in choices[::7]:
        astray += abs(_pitch(partials=choice) / (100 * math.gcd(*choice)) - 1) > 1e-6
    assert astray <= 0.02 * len(choices[::7])


def test_the_phases_do_not_matter_the_match_is_the_waves_own_autocorrelation():
    frequencies = m.figures(m.Tone(partials=(2, 3, 5), shift_pct=30)).frequencies
    for phases in ((0.0, 0.0, 0.0), (0.4, 2.1, 5.0)):

        def wave(t: float, phases: tuple[float, ...] = phases) -> float:
            return sum(math.sin(2 * math.pi * f * t + p) for f, p in zip(frequencies, phases, strict=True))

        # 230, 330 and 530 Hz repeat ten times a second: a tenth of a second is a whole number of periods.
        places = [i / 40_000 for i in range(4000)]
        for delay in (0.0021, 0.0094):
            shared = sum(wave(t) * wave(t + delay) for t in places) / sum(wave(t) ** 2 for t in places)
            assert m.match(frequencies, delay) == pytest.approx(shared, abs=1e-9)


def test_shifted_by_90_hz_the_pitch_moves_by_18_though_neighbours_stay_200_hz_apart():
    tone = m.Tone(note_hz=200, partials=(4, 5, 6), shift_pct=45)
    f = m.figures(tone)
    assert f.frequencies == pytest.approx((890, 1090, 1290))
    assert (
        f.best and f.best.pitch_hz == pytest.approx(217.6, abs=0.1) and f.best.match == pytest.approx(0.91, abs=0.005)
    )
    # By hand: the middle partial's fifth cycle, 1090/5.
    assert f.best.pitch_hz == pytest.approx(200 + 90 / 5, abs=0.5)
    assert f.wavers and f.rival and f.rival.pitch_hz == pytest.approx(182, abs=0.5)


def test_past_half_a_note_the_pitch_jumps_down_and_climbs_back():
    pitches = [_pitch(note_hz=200, partials=(4, 5, 6), shift_pct=s) for s in range(0, 101)]
    assert pitches[0] == pytest.approx(200) and pitches[100] == pytest.approx(200)
    assert max(pitches) == pytest.approx(220.7, abs=0.1) and min(pitches) == pytest.approx(185, abs=0.2)
    falls = [s for s in range(1, 101) if pitches[s] < pitches[s - 1]]
    assert falls == [54]
    # Every stretch climbs in a nearly straight line: 0.39 Hz a step of 2 Hz, a fifth.
    assert pitches[20] - pitches[0] == pytest.approx(40 / 5, abs=0.3)


def test_the_whole_note_shifted_by_a_tenth_moves_by_little_more_than_one_hertz():
    assert _pitch(shift_pct=10) == pytest.approx(101.2, abs=0.05)


def test_longer_repeats_count_less_and_none_from_33_ms_on():
    assert m.weight(0) == 1 and m.weight(0.033) == 0 and m.weight(0.05) == 0
    assert m.weight(0.0165) == pytest.approx(0.5)
    assert pytest.approx(30.3, abs=0.01) == 1 / m.LONGEST_S


def test_a_repeat_after_twice_the_time_is_no_rival():
    f = m.figures(m.Tone(note_hz=400))
    assert f.best and f.best.pitch_hz == pytest.approx(400) and not f.wavers


def test_with_two_or_three_high_partials_of_a_low_note_the_model_goes_astray():
    f = m.figures(m.Tone(note_hz=60, speaker_hz=600))
    assert f.sounding == (10, 11, 12) and f.few
    assert f.best and f.best.pitch_hz == pytest.approx(332, abs=1)
    assert _pitch(note_hz=60, speaker_hz=500) == pytest.approx(60)


def test_silence_has_no_pitch_and_one_partial_has_its_own():
    for tone in (m.Tone(partials=()), m.Tone(note_hz=60, speaker_hz=1000)):
        assert m.figures(tone) == m.ToneFigures((), (), None, None, False, False, False)
    one = m.figures(m.Tone(partials=(7,)))
    assert one.best and one.best.pitch_hz == pytest.approx(700) and one.there


def test_every_setting_that_sounds_has_a_pitch_and_no_higher_one_than_its_lowest_partial():
    for note in (60, 137, 400):
        for shift in (0, 33, 50, 77, 100):
            for partials in ((1,), (12,), (1, 2), (1, 12), (3, 4, 9), (2, 5, 8, 11), tuple(range(1, 13))):
                f = m.figures(m.Tone(note, partials, 0, shift))
                assert f.best and 30.3 < f.best.pitch_hz <= f.frequencies[0] * 1.00001


def test_refuses_what_lies_outside_its_bounds():
    for change in (
        {"note_hz": 59},
        {"note_hz": math.nan},
        {"partials": (0, 1)},
        {"partials": (13,)},
        {"partials": (2, 2)},
        {"speaker_hz": 1001},
        {"shift_pct": -1},
        {"shift_pct": 101},
    ):
        with pytest.raises(ValueError):
            m.Tone(**change)  # type: ignore[arg-type]


def test_every_check_holds():
    found = {r.key: r for r in results("missingtone")}
    assert set(found) == {"telephone", "fifth", "evens", "shifted", "slope", "line"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["shifted"].measured == pytest.approx(217.6, abs=0.1)
    assert found["line"].expected == pytest.approx(0.697, abs=1e-3)
