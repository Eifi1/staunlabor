"""The singing wire's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the 2 mm wire's tone at 2.5, 5 and 10 m/s and that of half
and twice its thickness; that length and tension do not change it; how far the wind goes in a beat; the harp string's
silence and its gaps between notes; the power line's beats and its closely set own notes; how far other measurements lie
from the page's law; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import aeolian_figures as figures
from staunlabor.domain.experiments import aeolian_tone as tone

pytestmark = pytest.mark.unit

PAGE = tone.Wire()
#: The commonly stated range of hearing (Wikipedia, "Hearing range"), which the page's status goes by.
HEARD_HZ = (20, 20_000)
#: Winds that shake power lines, m/s, and the beats seen there, Hz (Yin and others, Mech. Sci. 12, 863, 2021).
LINE_WINDS, LINE_HZ = (1, 7), (3, 150)
#: A quarter tone: a 24th of an octave of equal steps.
QUARTER = 2 ** (1 / 24)


def at(diameter: float = 2, wind: float = 5, length: float = 10, wave: float = 200) -> tone.WireFigures:
    return figures(tone.Wire(diameter, wind, length, wave))


def harp(wind: float) -> tone.WireFigures:
    return at(0.5, wind, 1, 240)


def line(wind: float) -> tone.WireFigures:
    return at(29, wind, 350, 170)


def test_the_page_starts_with_2_mm_of_wire_in_5_m_s_at_473_hz():
    f = figures(PAGE)
    assert (PAGE.diameter_mm, PAGE.wind_ms, PAGE.length_m, PAGE.wave_ms) == (2, 5, 10, 200)
    assert f"{f.hz:.0f} {f.strouhal:.3f} {f.reynolds:.0f} {f.own_hz:.0f} {f.note}" == "473 0.189 660 10 47"
    assert f"{f.path_mm:.1f} {f.path_mm / 2:.1f}" == "10.6 5.3"


def test_twice_the_wind_or_half_the_wire_is_about_an_octave_higher():
    hz = at().hz
    assert [f"{at(wind=v).hz:.0f}" for v in (2.5, 10)] == ["229", "960"]
    assert [f"{at(diameter=d).hz:.0f}" for d in (1, 4)] == ["916", "240"]
    assert f"{at(wind=10).hz / hz:.2f} {at(diameter=1).hz / hz:.2f}" == "2.03 1.94"


def test_neither_length_nor_tension_changes_the_tone():
    tones = {at(length=length, wave=wave).hz for length in tone.LENGTHS_M for wave in tone.WAVES_MS}
    assert tones == {at().hz}
    # They change the wire's own notes: half the length, twice the note; four times the pull, twice the wave's speed.
    assert at(length=5).own_hz == 2 * at().own_hz and at(wave=400).own_hz == 2 * at().own_hz


def test_the_tone_is_a_straight_line_in_the_wind_that_starts_with_the_vortices():
    steps = [at(wind=v + 1).hz - at(wind=v).hz for v in range(1, 14)]
    assert steps == pytest.approx([97.5] * 13)
    assert at(wind=0).hz is None and at(wind=0.35).hz is None and at(wind=0.36).hz is not None
    assert f"{at().onset_ms:.2f}" == "0.36"


def test_the_harp_string_is_silent_in_a_light_breeze_and_has_gaps():
    assert f"{harp(5).hz:.0f} {harp(5).own_hz:.0f} {harp(5).note} {harp(5).onset_ms:.1f}" == "1712 120 14 1.4"
    assert harp(1.4).hz is None and harp(1.5).hz is not None
    winds = [k / 100 for k in range(200, 501)]
    met = [harp(v).meets for v in winds]
    assert 0.3 < sum(met) / len(met) < 0.8
    assert not harp(3).meets and harp(5).meets


def test_the_power_line_finds_an_own_note_in_every_wind():
    assert [f"{line(v).hz:.1f}" for v in LINE_WINDS] == ["6.7", "47.0"]
    assert LINE_HZ[0] < line(1).hz < line(7).hz < LINE_HZ[1]
    assert f"{line(5).own_hz:.2f} {line(5).hz:.0f} {line(5).note}" == "0.24 34 138"
    assert all(line(k / 100).meets for k in range(100, 701))
    # Under the ear's range up to 3 m/s, within it from there.
    assert line(2.9).hz < HEARD_HZ[0] < line(3.1).hz
    assert at(0.1, 15).hz > HEARD_HZ[1]


def test_a_meeting_is_within_a_quarter_tone_and_the_named_wind_sounds_the_note():
    assert pytest.approx(QUARTER, rel=1e-15) == 1 + tone.NEAR and f"{100 * tone.NEAR:.1f}" == "2.9"
    for wire in ((2, 5, 1, 200), (0.5, 3, 1, 240), (2, 5, 0.3, 400)):
        f = at(*wire)
        assert f.note_hz == pytest.approx(f.note * f.own_hz)
        assert at(wire[0], f.note_wind_ms, *wire[2:]).hz == pytest.approx(f.note_hz, rel=1e-12)
    # Notes beyond the slider's wind, and one so low that no vortices would leave in its wind.
    assert at(0.1, 15).note_wind_ms is None and at(40, 15, 0.3, 400).note_wind_ms is None
    assert at(1, 0.72, 2, 300).note_hz == 75 and at(1, 0.72, 2, 300).note_wind_ms is None


def test_other_measurements_lie_up_to_12_per_cent_higher_and_5_lower():
    for re in range(48, 10_001, 7):
        law = tone.RAYLEIGH_ST * (1 - tone.RAYLEIGH_A / re)
        low = 0.212 * (1 - 21.2 / re) if re <= 150 else None
        high = 0.212 * (1 - 12.7 / re) if re >= 300 else None
        for other in (low, high):
            assert other is None or 1 < other / law < 1.12
    assert f"{0.212 * (1 - 12.7 / 300) / (0.195 * (1 - 20.1 / 300)):.2f}" == "1.12"
    assert f"{100 * (1 - tone.PLAIN_ST / tone.RAYLEIGH_ST):.0f}" == "5"
    assert f"{at().plain_hz:.1f}" == "462.5"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"diameter_mm": 0.09}, "diameter, mm, is 0.1 to 40"),
        ({"diameter_mm": 41}, "diameter, mm, is 0.1 to 40"),
        ({"wind_ms": -1}, "wind, m/s, is 0 to 15"),
        ({"wind_ms": math.nan}, "wind, m/s, is 0 to 15"),
        ({"length_m": 0.2}, "length, m, is 0.3 to 400"),
        ({"wave_ms": 401}, "speed, m/s, is 50 to 400"),
    ],
)
def test_what_is_no_wire_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        tone.Wire(**change)


def test_the_checks_give_what_their_words_say():
    rows = {r.key: r for r in results("aeolian")}
    assert all(r.deviation <= r.tolerance for r in rows.values())
    said = {key: f"{r.expected:.4g} {r.measured:.4g}" for key, r in rows.items()}
    assert said == {
        "line": "46.7 47.03",
        "own": "0.2424 0.2424",
        "plain": "462.5 472.6",
        "roshko": "1013 944.8",
        "slope": "487.5 487.5",
        "note": "480 480",
    }


def test_the_words_of_the_checks_and_the_trick_hold():
    # The harp's own notes lie 7 % of its tone apart, the power line's 0.7 %.
    assert f"{100 * harp(5).own_hz / harp(5).hz:.0f} {100 * line(5).own_hz / line(5).hz:.1f}" == "7 0.7"
    off = {r.key: f"{100 * (r.measured / r.expected - 1):.1f}" for r in results("aeolian")}
    assert (off["line"], off["plain"], off["roshko"]) == ("0.7", "2.2", "-6.7")
    assert f"{100 * (2 ** (1 / 12) - 1):.1f} {100 * (2 ** (2 / 12) - 1):.0f}" == "5.9 12"
    assert f"{(29_390 / 1.021) ** 0.5:.1f} {100 * tone.AIR_M2_S / 0.0005:.2f}" == "169.7 3.03"
    assert f"{at(wind=10).hz:.1f} {at().hz:.1f}" == "960.1 472.6"
    # The step of the 48th own note.
    law, air = 480 * 0.002 / 0.195, 20.1 * 0.00001516 / 0.002
    assert f"{law:.3f} {air:.3f} {law + air:.3f}" == "4.923 0.152 5.075"
