"""The engine of the glass sung at against the physics its page states.

Every figure in the page's sentences is asserted here: the ordinary glass, 647 Hz, a resonance 0.22 Hz wide, ringing 1.5 s; the
voice's 105 dB that swings its rim 0.2 mm, a tenth of what it bears; the loudspeaker's 125 dB that breaks it after 5.4 s at 1.9 mm;
one per cent beside the note, where it takes 30 dB more; the thin glass with a deep scratch that 105 dB break after 8.4 s. Also the
swing against the oscillator followed in small steps, the first swell beside the note, the refusals, and the checks with what
their sources say.
"""

from __future__ import annotations

import cmath
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import glassbreak as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glassbreak_figures, glassbreak_moment
from staunlabor.domain.experiments import shattering_glass as engine

pytestmark = pytest.mark.unit

VOICE = engine.Song()
SPEAKER = replace(VOICE, level_db=125.0)
BESIDE = replace(SPEAKER, off_hz=6.5)
THIN = replace(VOICE, wall_mm=0.5, scratch_um=100.0)

#: Measured by Skeldon, Nadeau and Adams (1998), as the page tells it: how far the note of various glasses fell as they "tended toward
#: fracture ranged from 1 to 2 Hz", and the swing noted at "around 120 dB", its amplitude "about 0.25 mm".
FALLS_HZ = (1.0, 2.0)
NOTED_AT_120_DB_MM = 2 * 0.25
#: And the qualities they measured: "from 1800 to 2500 for the brandy glasses, and 3500 to 4200 for the wineglasses".
QUALITIES = (1800.0, 4200.0)
#: The same paper: some glasses "could be made to resonate with a maximum peak to peak rim displacement of almost 1 cm while others
#: would shatter when the rim deformed by not much more than 2 mm".
SWUNG_CM, BROKE_MM = 1, 2
#: K. Schrock, Scientific American (2007): "in 2005" MythBusters recruited Jamie Vendera, who "tried 12 wine glasses"; his "wail
#: registered at 105 decibels". Where it was measured the article does not say.
VENDERA_YEAR, VENDERA_GLASSES, VENDERA_DB = 2005, "zwölf", 105
#: The NIDCD's page on noise: sirens 110 to 129 dBA; long or repeated exposure at or above 85 dBA can cause hearing loss.
SIREN_DBA, HARM_DBA = (110, 129), 85


def _text() -> dict:
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/glassbreak/de-CH.json"
    return json.loads(root.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["glassbreak"]


def test_the_page_starts_with_a_voice_on_the_note_of_an_ordinary_glass():
    assert (VOICE.level_db, VOICE.off_hz, VOICE.quality, VOICE.wall_mm, VOICE.scratch_um) == (
        105.0,
        0.0,
        3000.0,
        1.0,
        15.0,
    )
    assert engine.QUALITY[0] < QUALITIES[0] < VOICE.quality < QUALITIES[1] < engine.QUALITY[1]
    assert (engine.HOLD_S, engine.RADIUS_M, engine.HEIGHT_M) == (10.0, 0.03, 0.067)


def test_the_ordinary_glass_s_note_width_and_ringing():
    f = glassbreak_figures(VOICE)
    assert (f"{f.own_hz:.0f}", f"{f.width_hz:.2f}", f"{f.ring_s:.1f}") == ("647", "0.22", "1.5")
    # Twice the wall, an octave up; after tau 63 % of the settled swing.
    assert engine.own_hz(2.0) == pytest.approx(2 * f.own_hz)
    assert f"{100 * glassbreak_moment(VOICE, f.ring_s).swing_mm / engine.settled_mm(VOICE):.0f}" == "63"
    # The page: the note falls by 1 to 2 Hz before it breaks, several times the resonance's width.
    assert FALLS_HZ[0] > 4 * f.width_hz


def test_the_voice_reaches_a_tenth_of_what_the_glass_bears():
    f = glassbreak_figures(VOICE)
    assert f.break_s is None and f.end_s == engine.HOLD_S
    assert (f"{f.swing_mm:.1f}", f"{f.stress_mpa:.0f}", f"{f.bears_mpa:.0f}") == ("0.2", "10", "97")
    assert f"{f.needed_db:.0f}" == "125"


def test_the_loudspeaker_breaks_it_after_five_seconds():
    f = glassbreak_figures(SPEAKER)
    assert f.break_s is not None
    assert (f"{f.break_s:.1f}", f"{f.swing_mm:.1f}") == ("5.4", "1.9")
    assert f.end_s == f.break_s and f.stress_mpa == pytest.approx(f.bears_mpa)
    # 20 dB: ten times the pressure, a hundred times the power.
    assert engine.settled_mm(SPEAKER) / engine.settled_mm(VOICE) == pytest.approx(10)


def test_one_per_cent_beside_the_note_takes_thirty_decibels_more():
    f = glassbreak_figures(BESIDE)
    assert round(100 * BESIDE.off_hz / f.own_hz, 1) == 1.0
    assert f.break_s is None
    assert f"{f.needed_db - glassbreak_figures(SPEAKER).needed_db:.0f}" == "30"
    assert f"{f.needed_db:.0f}" == "155"
    # The settled swing is a sixtieth; the first swell nearly twice that.
    assert round(engine.settled_mm(SPEAKER) / engine.settled_mm(BESIDE)) == 60
    assert 1.9 < f.swing_mm / engine.settled_mm(BESIDE) < 2


def test_a_voice_breaks_a_thin_glass_with_a_deep_scratch():
    f = glassbreak_figures(THIN)
    assert f.break_s is not None
    assert (f"{f.break_s:.1f}", f"{f.own_hz:.0f}", f"{f.bears_mpa:.0f}") == ("8.4", "324", "38")
    # Neither alone is enough.
    assert glassbreak_figures(replace(THIN, scratch_um=15.0)).break_s is None
    assert glassbreak_figures(replace(THIN, wall_mm=1.0)).break_s is None
    # Half the wall: eight times the swing, four times the stress.
    half = replace(VOICE, wall_mm=0.5)
    assert engine.settled_mm(half) == pytest.approx(8 * engine.settled_mm(VOICE))
    assert engine.stress_mpa(8.0, 0.5) == pytest.approx(4 * engine.stress_mpa(1.0, 1.0))


def test_four_times_the_scratch_halves_what_it_bears():
    assert engine.bears_mpa(60.0) == pytest.approx(engine.bears_mpa(15.0) / 2)


def test_the_paper_s_other_measurement_is_less_than_half_of_the_model_s_swing():
    model = engine.settled_mm(replace(VOICE, level_db=120.0))
    assert f"{model:.1f}" == "1.1"
    assert f"{20 * math.log10(model / NOTED_AT_120_DB_MM):.0f}" == "7"


@pytest.mark.parametrize("off", [0.0, 0.4, -3.0])
def test_the_swing_is_that_of_a_driven_oscillator_followed_in_small_steps(off):
    """``x″ + (ω/Q)x′ + ω²x = cos ω_d t`` in the frame that turns with the tone, exact but for terms of the order of 1/Q."""
    song = replace(SPEAKER, off_hz=off)
    omega, drive = (2 * math.pi * f for f in (engine.own_hz(1.0), engine.own_hz(1.0) + off))
    damp = omega / song.quality
    # x = Re(z·e^(iω_d t)): z″ + (damp + 2iω_d)·z′ + (ω² − ω_d² + i·damp·ω_d)·z = 1; its slow root alone is followed.
    p, q = damp + 2j * drive, omega**2 - drive**2 + 1j * damp * drive
    root = (-p + cmath.sqrt(p * p - 4 * q)) / 2
    if abs(root) > omega:
        root = -p - root
    scale = engine.settled_mm(SPEAKER) * damp * omega
    z, step = 0j, 1e-3
    for k in range(4000):
        if k % 500 == 0:
            assert abs(z) * scale == pytest.approx(glassbreak_moment(song, k * step).swing_mm, rel=0.01, abs=2e-3)
        z = 1 / q + (z - 1 / q) * cmath.exp(root * step)


@pytest.mark.parametrize(
    "song", [VOICE, SPEAKER, BESIDE, THIN, replace(SPEAKER, off_hz=0.03), replace(THIN, off_hz=-10.0)]
)
def test_nothing_while_the_tone_is_held_is_larger_than_the_swing_told(song):
    f = glassbreak_figures(song)
    seen = [glassbreak_moment(song, f.end_s * k / 5000).swing_mm for k in range(5001)]
    assert max(seen) <= f.swing_mm * (1 + 1e-9)
    assert max(seen) == pytest.approx(f.swing_mm, rel=1e-3)
    # The level told to be enough is just enough, a hair less is not.
    if f.needed_db < engine.LEVEL_DB[1] - 0.01:
        assert glassbreak_figures(replace(song, level_db=f.needed_db + 0.001)).break_s is not None
        assert glassbreak_figures(replace(song, level_db=f.needed_db - 0.001)).break_s is None


def test_no_glass_of_the_sliders_swings_farther_than_measured_ones_before_it_breaks():
    """ "Some could be made to resonate with a maximum peak to peak rim displacement of almost 1 cm"."""
    toughest = engine.Song(140.0, 0.0, 5000.0, engine.WALL_MM[0], engine.SCRATCH_UM[0])
    assert glassbreak_figures(toughest).swing_mm < 10


def test_before_the_tone_nothing_moves():
    assert glassbreak_moment(SPEAKER, -1.0) == glassbreak_moment(SPEAKER, 0.0) == engine.Moment(0.0, 0.0)
    with pytest.raises(ValueError, match="a number"):
        glassbreak_moment(SPEAKER, math.nan)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"level_db": 141.0}, "80 to 140 dB"),
        ({"off_hz": math.nan}, "at most 10 Hz"),
        ({"quality": 400.0}, "500 to 5000"),
        ({"wall_mm": 0.4}, "0.5 to 2 mm"),
        ({"scratch_um": 101.0}, "3 to 100 micrometres"),
    ],
)
def test_what_is_no_such_song_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(VOICE, **change)


def test_the_page_says_what_the_sources_say():
    words = _text()
    assert f"fast {SWUNG_CM} cm" in words["model"]["real"] and f"gut {BROKE_MM} mm" in words["model"]["real"]
    record, care = words["sweet"]["record"], words["sweet"]["care"]
    for said in (f"{VENDERA_YEAR} zerbrach", f"{VENDERA_GLASSES} Gläsern", f"{VENDERA_DB} dB"):
        assert said in record
    assert f"{SIREN_DBA[0]} bis {SIREN_DBA[1]} dBA" in care and f"ab {HARM_DBA} dBA" in care


def test_the_page_says_that_the_scratch_and_the_place_of_the_105_db_are_assumed():
    words, scratch = _text(), f"Kratzer von {VOICE.scratch_um:.0f} µm"
    for text in (words["sweet"]["answer"], words["model"]["scratch_numbers"], words["computed"]["left_out"]):
        assert "Angenommen" in text and scratch in text
    for text in (words["sweet"]["record"], words["play"]["level_hint"]):
        assert "die Seite nimmt an: am Glas" in text


def test_every_check_holds():
    found = results("glassbreak")
    assert [r.key for r in found] == ["note", "width", "ring", "voice", "bend", "scratch"]
    assert all(r.deviation <= r.tolerance for r in found)
    shown = [f"{case.measured():.4g}" for case in checks.CASES]
    assert shown == ["647.2", "0.2157", "1.476", "0.2", "100", "97.38"]
