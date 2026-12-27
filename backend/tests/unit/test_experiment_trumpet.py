"""The engine of the trumpet without valves against the physics its page states.

Every figure in the page's sentences is asserted here: the row of 77.5 Hz, how close the tones come to it and which do not; the measured peaks of the real
instrument; what the bell and the mouthpiece do to the bare pipe's row; the lips' range; the fanfare and the melody, low and high; the pipe a valve
would put in; the wave stepped along the tube by hand; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import trumpet as checks
from staunlabor.domain.experiments import natural_trumpet as nt
from staunlabor.domain.experiments import trumpet_figures, trumpet_play

pytestmark = pytest.mark.unit

WHOLE = trumpet_figures(nt.Horn())
PIPE = trumpet_figures(nt.Horn(build="pipe"))
BELL = trumpet_figures(nt.Horn(build="bell"))
#: The peaks of the measured impedance, Hz: "MEAS_E0925_impedance_mean_20degC", rounded.
MEASURED = (49.1, 143.8, 231.3, 310.1, 387.3, 466.8, 549.6, 626.0, 705.5, 781.9, 858.3, 935.5, 1013.5)


def off(tones: tuple[float, ...], tune: nt.Tune) -> list[int]:
    """Which notes of a tune, counted from 1, sound more than a quarter tone off."""
    return [i + 1 for i, n in enumerate(trumpet_play(tones, tune)) if abs(n.off_cents) > 50]


def lowered(number: int, semitones: float) -> float:
    """The piece of pipe, m, that lowers one of the trumpet's tones by so much."""
    aim = WHOLE.resonances_hz[number - 1] * 2 ** (-semitones / 12)
    low, high = 0.0, nt.LONGEST_EXTRA_M
    for _ in range(30):
        middle = (low + high) / 2
        if nt.resonances_hz(nt.Horn(extra_m=middle))[number - 1] > aim:
            low = middle
        else:
            high = middle
    return low


def test_the_trumpet_s_tones_make_a_row_of_whole_steps_from_the_third_on():
    assert f"{WHOLE.step_hz:.1f}" == "77.5"
    steps = [hz / WHOLE.step_hz for hz in WHOLE.resonances_hz]
    assert [round(s, 2) for s in steps[:4]] == [0.64, 1.85, 2.98, 4.0]
    assert max(abs(s / (i + 1) - 1) for i, s in enumerate(steps) if i >= 2) < 0.02
    assert f"{1 - steps[0]:.0%}" == "36%" and f"{1 - steps[1] / 2:.0%}" == "7%"
    assert len(steps) == 15


def test_the_tones_are_where_the_real_trumpet_s_were_measured():
    shares = [hz / there - 1 for hz, there in zip(WHOLE.resonances_hz, MEASURED, strict=False)]
    assert len(shares) == 13 and max(map(abs, shares)) < 0.007


def test_the_bare_pipe_has_the_odd_tones_only():
    assert [round(hz) for hz in PIPE.resonances_hz[:4]] == [39, 120, 202, 283]
    assert PIPE.step_hz == PIPE.resonances_hz[0]
    assert [round(hz / PIPE.step_hz, 1) for hz in PIPE.resonances_hz[:4]] == [1.0, 3.1, 5.1, 7.2]
    # Each about half a step off the trumpet's row at its low end.
    assert [round(hz / WHOLE.step_hz, 1) for hz in PIPE.resonances_hz[:4]] == [0.5, 1.6, 2.6, 3.7]


def test_the_bell_lifts_the_low_tones_most_and_the_mouthpiece_lowers_the_high_ones():
    lifted = [1200 * math.log2(b / p) for b, p in zip(BELL.resonances_hz, PIPE.resonances_hz, strict=True)]
    assert all(a > b for a, b in itertools.pairwise(lifted)) and min(lifted) > 0
    assert [round(hz) for hz in BELL.resonances_hz[:4]] == [46, 139, 225, 304]
    moved = [w - b for w, b in zip(WHOLE.resonances_hz, BELL.resonances_hz, strict=True)]
    assert all(m > 0 for m in moved[:7]) and all(m < 0 for m in moved[7:])
    assert f"{moved[11]:.0f}" == "-17"


def test_the_lips_may_be_far_off_and_the_same_tone_sounds():
    assert (WHOLE.number, f"{WHOLE.tone_hz:.0f}") == (4, "310")
    # The figures under the controls; the text has the whole hertz inside them, 268 to 346.
    assert (f"{WHOLE.from_hz:.1f}", f"{WHOLE.to_hz:.1f}") == ("267.6", "346.6")
    assert (WHOLE.key, WHOLE.octave, round(WHOLE.cents)) == (3, 4, -6)
    for lips, number in ((268.0, 4), (346.0, 4), (347.0, 5), (267.0, 3)):
        assert trumpet_figures(nt.Horn(lips_hz=lips)).number == number
    lowest = trumpet_figures(nt.Horn(lips_hz=nt.LOWEST_HZ))
    assert lowest.number == 1 and lowest.from_hz is None
    # At the slider's upper end, whatever the tube, there is still a tone above.
    for build in ("pipe", "bell", "whole"):
        for extra in (0.0, nt.LONGEST_EXTRA_M):
            top = trumpet_figures(nt.Horn(build=build, extra_m=extra, lips_hz=nt.HIGHEST_HZ))
            assert top.number < len(top.resonances_hz)


def test_the_fanfare_works_low_and_the_melody_only_high_up():
    tones = WHOLE.resonances_hz
    assert f"{tones[3]:.0f}" == f"{nt.HOME_HZ:.0f}" == "310"
    call = trumpet_play(tones, "call")
    assert [n.number for n in call] == [3, 4, 5, 6, 5, 6] and off(tones, "call") == []
    assert round(max(abs(n.off_cents) for n in call)) == 21
    low = trumpet_play(tones, "low")
    assert [n.number for n in low] == [4, 4, 6, 6, 7, 7, 6, 5, 5, 5, 5, 5, 5, 4]
    # Three of the six notes the melody needs are missing: 5, 6, 8, 9, 12 and 13 are they.
    assert off(tones, "low") == [5, 6, 8, 9, 12, 13]
    high = trumpet_play(tones, "high")
    assert [n.number for n in high] == [8, 8, 12, 12, 13, 13, 12, 11, 11, 10, 10, 9, 9, 8]
    assert off(tones, "high") == [8, 9] and round(high[7].off_cents) == 73
    assert len(set(nt.MELODY)) == 6


def test_the_same_lips_on_the_bare_pipe_spoil_the_fanfare():
    assert len(off(PIPE.resonances_hz, "call")) == 6 and len(off(PIPE.resonances_hz, "low")) == 12


def test_a_valve_s_pipe_gives_the_missing_note_and_two_do_not_add_up():
    # The low melody's D: 310·2^(2/12) = 348 Hz, the fifth tone with 24.5 cm more.
    missing = nt.HOME_HZ * 2 ** (2 / 12)
    assert f"{missing:.0f}" == "348"
    longer = trumpet_figures(nt.Horn(extra_m=0.245))
    assert abs(longer.resonances_hz[4] - missing) < 0.2
    # A whole tone down for the fourth tone, and the next one.
    first, both = 100 * lowered(4, 2), 100 * lowered(4, 4)
    assert (f"{first:.0f}", f"{both - first:.0f}") == ("27", "29")


def test_the_low_steps_are_wide_and_the_high_ones_narrow():
    tones = WHOLE.resonances_hz
    cents = [1200 * math.log2(b / a) for a, b in itertools.pairwise(tones)]
    # From the third to the fourth five semitones, from the eighth to the ninth two.
    assert round(cents[2] / 100) == 5 and round(cents[7] / 100) == 2
    assert all(a > b for a, b in itertools.pairwise(cents))


@pytest.mark.parametrize("build", ["pipe", "bell", "whole"])
def test_the_wave_is_webster_s_stepped_along_by_hand(build):
    """The same tube by Runge-Kutta over the radius itself, no pieces: the pressure meets the bell's mouth as it should."""
    horn = nt.Horn(build=build, lips_hz=470.0)
    f = trumpet_figures(horn)
    plain = 2 * math.pi * f.tone_hz / nt.SOUND_M_S

    def slope(x: float, p: float, u: float) -> tuple[float, float]:
        r = nt.radius_m(horn, min(x, nt.LONG_M))
        k = plain * (1 + 1.044 / r * math.sqrt(4e-8 / plain))
        return -k * u / r**2, k * p * r**2

    count = 100
    p, u, seen = 1.0, 0.0, [1.0]
    for i in range(nt.POINTS):
        h = nt.LONG_M / nt.POINTS / count
        for j in range(count):
            x = (i * count + j) * h
            a = slope(x, p, u)
            b = slope(x + h / 2, p + h / 2 * a[0], u + h / 2 * a[1])
            c = slope(x + h / 2, p + h / 2 * b[0], u + h / 2 * b[1])
            d = slope(x + h, p + h * c[0], u + h * c[1])
            p += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
            u += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
        seen.append(p)
    greatest = max(map(abs, seen))
    assert len(f.wave) == nt.POINTS + 1 and max(map(abs, f.wave)) == 1.0
    assert f.wave == pytest.approx([v / greatest for v in seen], abs=0.012)


def test_each_tone_has_one_still_place_more_than_the_one_below():
    for lips, number in ((49.0, 1), (144.0, 2), (310.0, 4), (628.0, 8), (1015.0, 13)):
        wave = trumpet_figures(nt.Horn(lips_hz=lips)).wave
        crossings = sum(a * b < 0 for a, b in itertools.pairwise(wave))
        assert crossings == number - 1


def test_the_drag_of_the_wall_lowers_the_lowest_tone_by_some_per_cent():
    quarter = nt.SOUND_M_S / (4 * (nt.LONG_M + nt.END * nt.PIPE_M))
    assert f"{1 - PIPE.resonances_hz[0] / quarter:.0%}" == "4%"
    assert f"{nt.SOUND_M_S:.0f}" == "343"
    # Three quarters and five quarters of a wave in the plain formula of the page, no drag and no air in front.
    assert [round(n * nt.SOUND_M_S / (4 * nt.LONG_M)) for n in (1, 3, 5)] == [41, 123, 206]


def test_the_pipe_put_in_stands_before_the_bell():
    longer = nt.Horn(extra_m=0.3)
    assert nt.radius_m(longer, 1.55) == nt.PIPE_M
    assert nt.radius_m(longer, 1.988 + 0.3) == pytest.approx(0.0143)
    assert nt.radius_m(longer, nt.LONG_M + 0.3) == pytest.approx(0.06)
    assert nt.radius_m(nt.Horn(), 0.0) == 0.0095
    with pytest.raises(ValueError, match="between the lips and the bell"):
        nt.radius_m(nt.Horn(), math.nan)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"build": "tuba"}, "a pipe with a bell or the whole trumpet"),
        ({"extra_m": -0.1}, "0 to 0.6 m"),
        ({"extra_m": math.nan}, "0 to 0.6 m"),
        ({"lips_hz": 39.0}, "40 to 1050 times a second"),
        ({"lips_hz": math.inf}, "40 to 1050 times a second"),
    ],
)
def test_a_trumpet_that_cannot_be_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        nt.Horn(**change)


def test_a_tune_that_is_not_there_is_refused():
    with pytest.raises(ValueError, match="the tune is"):
        trumpet_play(WHOLE.resonances_hz, "waltz")  # type: ignore[arg-type]


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("trumpet")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {key: (f"{r.expected:.4g}", f"{r.measured:.4g}") for key, r in found.items()}
    assert said == {
        "fourth": ("310.1", "310"),
        "eighth": ("626", "627.8"),
        "first": ("49.1", "49.43"),
        "row": ("1.5", "1.516"),
        "eleventh": ("550", "551.2"),
        "pipe": ("201.6", "201.6"),
    }
    assert [key for key, r in found.items() if r.derived] == ["pipe"]
    # The sources' rows are the measurement's, and the expected values their first number, rounded.
    for case in checks.CASES[:3]:
        assert float(case.sources[0].quote.split()[0]) == pytest.approx(case.expected(), abs=0.05)
