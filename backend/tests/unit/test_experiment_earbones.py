"""Three tiny bones in the ear: the page's figures, the energy kept on its way, the best eardrum, the ends, the checks."""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import middle_ear as engine

PAGE = engine.Ear()
#: Measured in twelve human temporal bones (Aibara and others, 2001): the mean pressure gain at 1.2 kHz, dB, its fall to either side,
#: dB an octave, and the footplate's greatest mean speed for each pascal in the ear canal, mm/s, at 1 kHz.
AIBARA_DB, AIBARA_DB_OCTAVE, AIBARA_MM_S = 23.5, 6.0, 0.33


def _at(**part) -> engine.EarbonesFigures:
    return engine.figures(replace(PAGE, **part))


def test_the_page_starts_with_a_pressure_24_times_as_high():
    shown = _at()
    assert f"{shown.ratio:.1f}" == "18.6" and f"{shown.gain:.1f}" == "24.1" and f"{shown.gain_db:.1f}" == "27.7"
    assert round(100 * shown.share) == 53 and f"{100 * shown.bare_share:.1f}" == "2.3"
    assert round(100 * (1 - shown.share)) == 47
    assert round(shown.better) == 20 and round(20 * math.log10(shown.better)) == 26
    assert round(shown.match_mm2) == 320 and f"{shown.match_mm2 / PAGE.drum_mm2:.1f}" == "5.4"
    # Of the wave on the whole eardrum against the wave on the footplate alone: the energy that goes in.
    assert round(shown.share * PAGE.drum_mm2 / (shown.bare_share * PAGE.plate_mm2), -1) == 420
    # The inner ear against air, open water against air, and what the eardrum feels.
    assert round(shown.behind) == 67_520 and round(shown.behind / engine.AIR) == 169
    assert round(engine.WATER / engine.AIR) == 3750 and round(engine.WATER / shown.behind) == 22
    assert round(shown.met) == 2152 and f"{shown.met / engine.AIR:.1f}" == "5.4"
    assert round(shown.behind / shown.met) == 31
    # What the wave's own pressure builds up to: at the window alone, and at the eardrum.
    assert [f"{2 * z / (engine.AIR + z):.2f}" for z in (shown.behind, shown.met)] == ["1.99", "1.69"]
    # The areas that make up for the footplate's 169 once the lever has done its part.
    assert f"{shown.behind / engine.AIR / 1.3**2:.1f}" == "99.9"
    # The ear whose bones are away: the footplate moves too little to be seen.
    assert round(shown.plate_mm_s / _at(bones="without").plate_mm_s) == 20


def test_the_sound_from_air_into_water_nearly_all_comes_back():
    bare = _at(behind="water", bones="without")
    assert f"{100 * bare.share:.2f}" == "0.11" and bare.share == bare.bare_share
    assert f"{100 * _at(behind='water').share:.1f}" == "3.3"


def test_the_areas_do_most_and_the_lever_the_rest():
    alone = _at(lever=1.0)
    assert round(100 * alone.share) == 36
    assert alone.gain == pytest.approx(18.5625) and _at().gain / alone.gain == pytest.approx(1.3)


def test_the_measured_gain_is_smaller_and_hangs_on_the_pitch():
    assert round(10 ** (AIBARA_DB / 20)) == 15
    # An octave to either side: half the pressure.
    assert f"{10 ** (-AIBARA_DB_OCTAVE / 20):.2f}" == "0.50"
    # The model's footplate for each pascal at the eardrum, beside the measured greatest mean.
    shown = _at()
    assert f"{shown.plate_mm_s / (2 * shown.met / (engine.AIR + shown.met)):.2f}" == "0.36"
    assert AIBARA_MM_S == 0.33


@pytest.mark.parametrize(
    "ear",
    [
        engine.Ear(*end)
        for end in itertools.product(engine.DRUM_MM2, engine.PLATE_MM2, engine.LEVER, engine.BEHIND, engine.BONES)
    ],
)
def test_the_energy_that_goes_in_moves_the_footplate(ear: engine.Ear):
    """What the wave of 1 Pa brings, times the share, is the footplate's pressure times its speed: nothing is lost on the way."""
    shown = engine.figures(ear)
    area = ear.drum_mm2 if ear.bones == "with" else ear.plate_mm2
    arriving = 1.0 / engine.AIR * area
    speed = shown.plate_mm_s / 1000
    assert shown.behind * speed**2 * ear.plate_mm2 == pytest.approx(shown.share * arriving)
    assert 0 < shown.share <= 1 and shown.better > 1.9
    bare = engine.figures(replace(ear, bones="without"))
    if ear.bones == "with":
        assert shown.better == pytest.approx(shown.plate_mm_s / bare.plate_mm_s)


def test_everything_goes_in_at_the_matching_eardrum_and_less_beyond():
    best = _at().match_mm2
    assert _at(drum_mm2=best).share == pytest.approx(1)
    assert _at(drum_mm2=best).met == pytest.approx(engine.AIR)
    assert _at(drum_mm2=best - 60).share < 1 and _at(drum_mm2=best + 60).share < 1
    # Past it the drum gives way too easily: the strongest setting lets in less than no bones at all.
    most = _at(drum_mm2=400.0, plate_mm2=1.0, lever=5.0)
    assert f"{100 * most.share:.1f}" == "2.1" and f"{100 * most.bare_share:.1f}" == "7.3"


@pytest.mark.parametrize(
    ("part", "message"),
    [
        ({"drum_mm2": 19.0}, "20 to 400 mm²"),
        ({"drum_mm2": math.nan}, "20 to 400 mm²"),
        ({"plate_mm2": 10.1}, "1 to 10 mm²"),
        ({"lever": 0.9}, "1 to 5"),
        ({"behind": "air"}, "inner ear or water"),
        ({"bones": "two"}, "with or without"),
    ],
)
def test_what_no_ear_is_gets_refused(part: dict, message: str):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **part)


def test_the_checks_hold():
    rows = {row.key: row for row in results("earbones")}
    assert list(rows) == ["water", "areas", "lever", "decibels", "share", "match"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['decibels'].measured:.1f}" == "28.3" and f"{rows['share'].measured:.1f}" == "52.9"
    assert f"{rows['match'].measured:.1f}" == "319.6" and f"{rows['water'].measured:.4f}" == "0.1066"
