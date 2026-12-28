"""The arm that stays while its stars go (the page ``galaxyspiral``): the arms measured on the drawn ovals themselves, a free star's swing
worked out from the pull that a flat rotation curve needs, and every figure the page's texts state, in seven languages."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.experiments import spiral_density_wave as engine
from staunlabor.domain.experiments.spiral_density_wave import Disc

PAGE = Disc()
WAVE = replace(PAGE, mode="wave")
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
_COMMA = {"es", "fr", "it", "hu"}
_CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
_LIGHT_YEARS = 3.0856775814913673e16 / (299792.458 * 365.25 * 86400)
#: The Sun's distance from the middle and the pattern speed with its error (Dias and others 2019).
_SUN_KPC, _PATTERN, _ERROR = 8.3, 28.2, 2.1
#: Pitch angles on photographs, degrees, Sa to Sc galaxies (University of Maryland, ASTRO 421, chapter 15, after Kennicutt 1981).
_KENNICUTT_DEG = (5, 20)
#: The steep end of 95 galaxies' angles, by its cotangent (Pringle and Dobbs, arXiv:1909.10291, with Yu and Ho's data).
_STEEPEST_COT = 1.00


def _texts(code: str) -> str:
    raw = (_LOCALES / f"exhibits/galaxyspiral/{code}.json").read_text(encoding="utf-8")
    card = json.loads((_LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"][
        "galaxyspiral"
    ]
    return (raw + json.dumps(card, ensure_ascii=False)).replace("\u00a0", " ")


def _says(*numbers: str) -> None:
    """The numbers stand in every language's texts, with that language's decimal sign."""
    for code in _CODES:
        for number in numbers:
            text = number.replace(".", ",") if code in _COMMA else number
            assert re.search(rf"(?<![\d.,]){re.escape(text)}(?!\d)", _texts(code)), (code, text)


def _slope_deg(disc: Disc, guide: float) -> float:
    """The arm's pitch angle, from two places on its middle line close to each other: how far outwards over how far round."""
    theta, step = engine.crowded(disc), 1e-6
    near, far = (
        (g * (1 - disc.oval_percent / 100 * math.cos(theta)), engine.axis(disc, g) + theta / 2)
        for g in (guide - step, guide + step)
    )
    return math.degrees(math.atan2(far[0] - near[0], (near[0] + far[0]) / 2 * abs(far[1] - near[1])))


@pytest.mark.parametrize("mode", engine.MODES)
@pytest.mark.parametrize("myr", [0.0, 300.0, 4000.0])
def test_the_pitch_angle_is_the_drawn_arms(mode: str, myr: float) -> None:
    disc = replace(PAGE, mode=mode, myr=myr)
    assert engine.figures(disc).pitch_deg == pytest.approx(_slope_deg(disc, disc.radius_kpc), rel=1e-5)


def test_the_arms_trail_as_the_stars_run_ahead_inside() -> None:
    for disc in (PAGE, WAVE, replace(PAGE, mode="ovals", myr=500)):
        assert engine.axis(disc, 6) < engine.axis(disc, 5)
    ahead = [engine.star(replace(PAGE, myr=50), ring, 0.0).angle for ring in (3, 6, 12)]
    assert ahead == sorted(ahead, reverse=True)


def test_an_arm_of_always_the_same_stars_keeps_them_and_loses_its_shape() -> None:
    for myr in (0, 100, 3000, 10000):
        shown = engine.figures(replace(PAGE, myr=myr))
        assert (shown.still_percent, shown.passed, shown.passing_myr) == (100, 0, None)
    before, after = engine.stars(PAGE), engine.stars(replace(PAGE, myr=777))
    assert [s.r_kpc for s in before] == pytest.approx([s.r_kpc for s in after])
    shown = [engine.figures(replace(PAGE, myr=myr)) for myr in (0, 500, 10000)]
    assert [round(s.pitch_deg, 2) for s in shown] == [15.0, 2.03, 0.12]
    assert round(shown[1].pitch_deg, 1) == 2.0
    assert round(shown[2].gap_kpc, 2) == 0.03
    assert shown[2].gap_kpc * _LIGHT_YEARS == pytest.approx(100, rel=0.05)
    assert round(_LIGHT_YEARS, -1) == 3260
    _says("15", "500", "2.0", "0.12", "0.03", "100", "3260")


def test_the_measured_arms_are_named_by_their_source_and_far_steeper_than_a_wound_up_one() -> None:
    steepest = round(math.degrees(math.atan(1 / _STEEPEST_COT)))
    assert steepest == 45
    assert engine.figures(replace(PAGE, myr=10000)).pitch_deg < _KENNICUTT_DEG[0] / 40
    for code in _CODES:
        raw = (_LOCALES / f"exhibits/galaxyspiral/{code}.json").read_text(encoding="utf-8")
        words = json.loads(raw)["experiments"]["galaxyspiral"]
        for text in (words["chart"]["seen"], words["model"]["numbers"]):
            assert "Kennicutt" in text and "1981" in text, code
            assert all(f"{deg}°" in text for deg in _KENNICUTT_DEG), code
        caption = words["play"]["chart_caption"]
        assert "Kennicutt" in caption and "1981" in caption and f"{steepest}°" in caption, code


def test_the_oval_is_farther_out_at_both_ends_and_nearer_at_both_flanks() -> None:
    disc = replace(PAGE, radius_kpc=5)
    narrow = engine.axis(disc, 5)
    ways = [5 * (1 - disc.oval_percent / 100 * math.cos(2 * quarter * math.pi / 2)) for quarter in range(4)]
    found = [engine.star(disc, 5, narrow + quarter * math.pi / 2).r_kpc for quarter in range(4)]
    assert found == pytest.approx(ways)
    assert found[0] == pytest.approx(found[2]) and found[1] == pytest.approx(found[3])
    assert found[0] < 5 < found[1]


def test_a_wave_keeps_its_shape_and_loses_its_stars() -> None:
    start = engine.figures(WAVE)
    assert start.still_percent == 100
    for myr in (100, 1000, 10000):
        shown = engine.figures(replace(WAVE, myr=myr))
        assert shown.pitch_deg == start.pitch_deg == pytest.approx(PAGE.pitch_deg)
        assert shown.closest_percent == start.closest_percent
        assert abs(shown.still_percent - 100 / 3) < 5


def test_the_laps_and_the_way_from_arm_to_arm() -> None:
    laps = [engine.figures(replace(PAGE, radius_kpc=ring)).lap_myr for ring in (5, 10)]
    assert [round(lap) for lap in laps] == [128, 256]
    passing = engine.figures(WAVE).passing_myr
    assert passing is not None and round(passing) == 155
    # The reader's star is in the middle of an arm at the start, and again after that time.
    half = engine.axis(WAVE, 5) + engine.crowded(WAVE) / 2
    for share, there in ((0, True), (0.5, False), (1, True), (1.5, False), (2, True)):
        moment = replace(WAVE, myr=share * passing + 1e-6)
        assert engine.star(moment, 5, half).now is there
        assert engine.figures(moment).passed == math.floor(share)
    _says("128", "256", "155")


def test_a_free_star_swings_so_that_its_oval_turns_more_slowly() -> None:
    """The swing's frequency from the pull itself: at a constant speed ``v`` the pull inwards is ``v²/R``; a star a little off its ring
    keeps its spin ``L = R·v``, and is driven back by ``L²/r³ − v²/r``."""
    ring, speed, off = 5.0, 240.0, 1e-4
    back = [(ring * speed) ** 2 / r**3 - speed**2 / r for r in (ring - off, ring + off)]
    swing = math.sqrt((back[0] - back[1]) / (2 * off))
    around = speed / ring
    assert engine.turning(replace(PAGE, mode="ovals"), ring) == pytest.approx(around - swing / 2, rel=1e-6)
    assert round(around / engine.turning(replace(PAGE, mode="ovals"), ring), 1) == 3.4
    _says("3.4")


def test_ovals_left_to_themselves_wind_up_and_cross() -> None:
    shown = [engine.figures(replace(PAGE, mode="ovals", myr=myr)) for myr in (0, 200, 1000)]
    assert [s.pitch_deg for s in shown] == sorted((s.pitch_deg for s in shown), reverse=True)
    assert shown[-1].closest_percent == 0 < shown[0].closest_percent
    assert shown[-1].pitch_deg > engine.figures(replace(PAGE, myr=1000)).pitch_deg


def test_the_sun_is_near_the_ring_where_stars_and_wave_turn_alike() -> None:
    def level(pattern: float) -> float:
        return engine.figures(replace(WAVE, pattern_km_s_kpc=pattern)).corotation_kpc

    assert PAGE.pattern_km_s_kpc == _PATTERN
    assert round(level(_PATTERN), 2) == 8.51
    assert (round(level(_PATTERN + _ERROR), 1), round(level(_PATTERN - _ERROR), 1)) == (7.9, 9.2)
    assert level(_PATTERN + _ERROR) < _SUN_KPC < level(_PATTERN - _ERROR)
    _says("240", "28.2", "2.1", "8.51", "8.3", "7.9", "9.2")


def test_where_stars_and_wave_turn_alike_no_arm_comes() -> None:
    level = replace(WAVE, pattern_km_s_kpc=30, radius_kpc=8, myr=10000)
    shown = engine.figures(level)
    assert (shown.passing_myr, shown.passed) == (None, 0)
    near = engine.figures(replace(WAVE, radius_kpc=8.3))
    assert near.passing_myr is not None and near.passing_myr < 10000


def test_the_crowding_of_the_ovals() -> None:
    assert round(engine.figures(WAVE).closest_percent) == 47
    # At the sliders' tightest arm the ovals still do not cross.
    assert engine.figures(replace(WAVE, pitch_deg=10, oval_percent=8)).closest_percent > 5
    _says("47", "7")


def test_a_third_of_the_stars_stand_in_an_arm_and_all_inside_the_drawing() -> None:
    for disc in (
        PAGE,
        replace(WAVE, pitch_deg=10, oval_percent=8, myr=5000),
        replace(PAGE, mode="ovals", pitch_deg=40, myr=900),
    ):
        drawn = engine.stars(disc)
        assert len(drawn) == 1400
        assert sum(s.first for s in drawn) / len(drawn) == pytest.approx(1 / 3, abs=0.03)
        # The drawing's middle is 173 of its units from the edge above, 10 to a kiloparsec.
        assert max(s.r_kpc for s in drawn) < 17.0
    _says("1400", "0.6")


def test_it_refuses_what_it_was_not_made_for() -> None:
    for wrong, says in (
        ({"mode": "bar"}, "mode"),
        ({"speed_km_s": 100}, "speed_km_s"),
        ({"pitch_deg": 5}, "pitch_deg"),
        ({"oval_percent": 9}, "oval_percent"),
        ({"pattern_km_s_kpc": 0}, "pattern_km_s_kpc"),
        ({"radius_kpc": 16}, "radius_kpc"),
        ({"myr": math.nan}, "myr"),
    ):
        with pytest.raises(ValueError, match=says):
            engine.figures(replace(PAGE, **wrong))
