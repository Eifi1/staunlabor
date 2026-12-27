"""One voice against the orchestra (``singers_formant.py``, the page ``singersformant``): every figure of the page's sentences is
asserted here, the tube's higher resonances against the closed cosine, and the rule of 6 dB for resonances drawn together."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import singers_formant as engine
from staunlabor.domain.experiments import singersformant_figures

pytestmark = pytest.mark.unit

SPOKEN = engine.Setup()
SUNG = replace(SPOKEN, centre_hz=2800.0, span_hz=600.0)

#: What the page tells of Sundberg's measurements. 1972: how far speech and professional singing fall up to 3 kHz, dB, and the
#: levels he concludes from it. 1970: the upper resonances of a bass's [a]. 1988: where the hump lies, kHz, and the short tube's own.
FALLS = {"speech": 15, "singing": 6}
ENOUGH = {"speech": 80, "singing": 70}
BASS_HZ = (2480, 2730, 3100)
HUMPS_KHZ = {"basses": 2.2, "baritones": 2.7, "tenors": 3.2}
TUBE_KHZ = 2.8


def _page() -> dict:
    words = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/singersformant/en.json"
    return json.loads(words.read_text(encoding="utf8"))["experiments"]["singersformant"]


def test_the_page_starts_with_a_spoken_vowel_3_db_under_the_orchestra():
    assert engine.Setup(87.0, 90.0, 147.0, 3500.0, 2000.0) == SPOKEN
    assert engine.resonances_hz(3500, 2000) == (500, 1000, 2500, 3500, 4500)
    f = singersformant_figures(SPOKEN)
    assert (f.heard_low, f.heard_high) == (0, 0)
    assert f"{f.low_db:.1f}" == "-3.0" and f"{f.needed_db:.1f}" == "90.0"
    assert f.low_hz == 7 * 147 == 1029


def test_drawn_together_three_partials_stand_out_all_above_2_khz():
    assert engine.resonances_hz(2800, 600) == (500, 1000, 2500, 2800, 3100)
    f = singersformant_figures(SUNG)
    assert (f.heard_low, f.heard_high) == (0, 3)
    assert f"{f.high_db:.1f}" == "3.7" and f.high_hz == 17 * 147 == 2499
    assert f"{f.needed_db:.1f}" == "83.3"


def test_both_voices_are_equally_loud_and_little_of_the_power_makes_the_difference():
    for s in (SPOKEN, SUNG):
        assert 10 * math.log10(sum(10 ** (p.level_db / 10) for p in engine.partials(s))) == pytest.approx(87.0)
    spoken, sung = singersformant_figures(SPOKEN), singersformant_figures(SUNG)
    assert f"{100 * sung.high_share:.1f}" == "5.7" and f"{100 * spoken.high_share:.1f}" == "0.3"
    # Little more than a fifth of the power for the same result.
    assert 0.2 < 10 ** ((sung.needed_db - spoken.needed_db) / 10) < 0.22


def test_it_depends_on_the_note_and_saves_5_4_db_on_average():
    f = singersformant_figures(replace(SUNG, pitch_hz=262.0))
    assert (f.heard_low, f.heard_high) == (0, 0)
    saved = [
        singersformant_figures(replace(SPOKEN, pitch_hz=float(hz))).needed_db
        - singersformant_figures(replace(SUNG, pitch_hz=float(hz))).needed_db
        for hz in range(80, 401)
    ]
    assert f"{sum(saved) / len(saved):.1f}" == "5.4"


def test_the_third_resonance_gains_12_6_db_twice_sundberg_s_6():
    spoken, sung = singersformant_figures(SPOKEN), singersformant_figures(SUNG)
    assert (
        f"{spoken.third_db:.1f}" == "-31.7" and f"{sung.third_db:.1f}" == "-19.1" and f"{sung.excess_db:.1f}" == "12.6"
    )
    assert spoken.excess_db == 0 and not spoken.ringing and sung.ringing
    assert engine.CLEAR_DB == 6.0


def test_the_bass_s_own_resonances_do_as_well_as_the_rounded_ones():
    own = (500, 1000, *BASS_HZ)
    rounded = engine.resonances_hz(*engine.SINGING_HZ)
    assert [round(b - a) for a, b in zip(BASS_HZ, rounded[2:], strict=True)] == [20, 70, 0]
    gain = engine.envelope_db(own[2], own) - engine.envelope_db(rounded[2], rounded)
    assert abs(gain) < 1


def test_the_orchestra_falls_to_65_4_db_at_3_khz_and_is_level_below_450_hz():
    assert f"{engine.orchestra_line_db(90, 3000):.1f}" == "65.4"
    assert engine.orchestra_line_db(90, 900) == 81 and engine.orchestra_line_db(90, 100) == 90
    # Sundberg's own reckoning: about 80 dB of speech or 70 of singing reach that.
    for way, falls in FALLS.items():
        assert engine.orchestra_line_db(90, 3000) + falls == pytest.approx(ENOUGH[way], abs=1.5)


def test_speech_with_a_higher_second_resonance_loses_less_than_half_as_much():
    # Sundberg 1995 on the same curves: with F2 at 1.8 kHz the 30 dB are "more than halved".
    front = (500.0, 1800.0, 2500.0, 3500.0, 4500.0)
    assert -15 < engine.envelope_db(2500, front) - engine.envelope_db(500, front) < -14


def test_two_neighbours_twice_as_near_give_12_db_and_the_page_12_14():
    near, far = engine.resonances_hz(2800, 600), engine.resonances_hz(2800, 1200)
    assert f"{engine.envelope_db(2800, near) - engine.envelope_db(2800, far):.2f}" == "12.14"
    # The closer together, the better the rule: at a tenth of the distances it is off by under 0.02 dB.
    near, far = (2770.0, 2800.0, 2830.0), (2740.0, 2800.0, 2860.0)
    gain = math.prod(
        abs(1 - (2800 / f) ** 2) / abs(1 - (2800 / n) ** 2) for n, f in ((near[i], far[i]) for i in (0, 2))
    )
    assert 20 * math.log10(gain) == pytest.approx(40 * math.log10(2), abs=0.02)


def test_the_tube_s_higher_resonances_are_the_cosine_s():
    # All of a straight tube's resonances without width are 1/cos(π·f/1 kHz); without the lowest five they are the page's factor.
    for hz in (100.0, 730.0, 2499.0, 3140.0, 4900.0):
        rest = 1 / abs(math.cos(math.pi * hz / 1000))
        for odd in (1, 3, 5, 7, 9):
            rest *= abs(1 - (hz / (500 * odd)) ** 2)
        assert engine._above_fifth(hz) == pytest.approx(rest, rel=1e-4)
    # A tube closed at one end, 17.5 cm long, in air at 350 m/s.
    assert pytest.approx(350 / (4 * 0.175)) == engine.TUBE_HZ


def test_the_page_tells_sundberg_s_measurements_as_he_has_them():
    page = _page()
    assert (
        "by {speech} dB or more, professional singing by only about {singing}".format(**FALLS)
        in page["model"]["measured"]
    )
    assert "about {singing} instead of about {speech} dB".format(**ENOUGH) in page["model"]["measured"]
    assert "{}, {} and {} Hz".format(*BASS_HZ) in page["model"]["tract_note"]
    for who, khz in HUMPS_KHZ.items():
        assert f"in {who} round {khz}" in page["model"]["who"]
    assert f"about {TUBE_KHZ} kHz" in page["model"]["larynx"]
    assert "about 2000 Hz" in page["play"]["span_hz_hint"] and BASS_HZ[2] - BASS_HZ[0] == 620


@pytest.mark.parametrize(
    "change",
    [
        {"voice_db": 69.0},
        {"voice_db": math.nan},
        {"orchestra_db": 101.0},
        {"pitch_hz": 79.0},
        {"pitch_hz": 401.0},
        {"centre_hz": 2199.0},
        {"span_hz": 2001.0},
        {"span_hz": 499.0},
    ],
)
def test_it_refuses_what_lies_beyond_the_sliders(change: dict[str, float]):
    with pytest.raises(ValueError, match="to"):
        replace(SPOKEN, **change)


def test_every_corner_of_the_sliders_gives_finite_figures():
    for centre in engine.CENTRE_HZ:
        for span in engine.SPAN_HZ:
            for pitch in engine.PITCH_HZ:
                f = singersformant_figures(replace(SPOKEN, centre_hz=centre, span_hz=span, pitch_hz=pitch))
                assert all(math.isfinite(v) for v in (f.low_db, f.high_db, f.needed_db, f.excess_db))
                assert f.low_hz < engine.HIGH_HZ <= f.high_hz


def test_the_checks_hold():
    found = {r.key: r for r in results("singersformant")}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert {key: f"{r.expected:.2f}" for key, r in found.items()} == {
        "orchestra": "65.00",
        "speech": "-30.00",
        "nearer": "12.04",
        "spoken": "90.01",
        "sung": "83.27",
        "share": "5.73",
    }
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
