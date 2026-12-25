"""The kettle whistle's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's whistle at 100, 200, 300, 400, 600 and 800 W; the switch
at a Reynolds number of 2000 and what the tone does there; that the plates' distance changes the chamber's tone alone; the
hole's cube; five holes a beat; the spout's own tones; the kettle recorded by a tinkerer, which the law does not explain;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kettlewhistle_figures as figures
from staunlabor.domain.experiments import whistling_kettle as kettle

pytestmark = pytest.mark.unit

PAGE = kettle.Whistle()
#: J. Hrisko's kettle (Maker Portal, 2017): the hole, a quarter of an inch, its neck of two inches, and what he recorded.
TINKERER_HOLE_M, TINKERER_NECK_M, TINKERER_HZ = 0.25 * 0.0254, 2 * 0.0254, (1500, 3000)


def at(**change: float) -> kettle.WhistleFigures:
    return figures(replace(PAGE, **change))


def test_the_page_starts_at_300_w_with_a_tone_of_2098_hz():
    f = figures(PAGE)
    assert (PAGE.power_w, PAGE.hole_mm, PAGE.width_mm, PAGE.gap_mm, PAGE.spout_mm) == (300, 3, 40, 12, 60)
    assert f"{f.hz:.0f} {f.speed_ms:.1f} {f.steam_g_s:.2f} {f.reynolds:.0f}" == "2098 31.5 0.13 4613"
    assert f.rings and f"{f.switch_w:.0f} {f.chamber_hz:.0f}" == "130 939"
    # 31.5 m/s in km/h.
    assert f"{f.speed_ms * 3.6:.0f}" == "113"


def test_twice_the_heat_is_an_octave_above_the_switch():
    assert [f"{at(power_w=w).hz:.0f}" for w in (200, 400, 600, 800)] == ["1399", "2797", "4196", "5595"]
    assert [f"{at(power_w=w).speed_ms:.0f}" for w in (200, 400, 800)] == ["21", "42", "84"]
    assert at(power_w=800).hz == pytest.approx(2 * at(power_w=400).hz)


def test_below_the_switch_the_tone_stays_whatever_the_heat():
    tones = {at(power_w=w).hz for w in (50, 80, 100, 130)}
    assert tones == {figures(PAGE).chamber_hz}
    assert not at(power_w=130).rings and at(power_w=131).rings
    assert at(power_w=130).reynolds < 2000 < at(power_w=131).reynolds


def test_at_the_switch_the_pages_two_tones_nearly_meet_and_other_sizes_jump():
    f = at(power_w=131)
    assert f"{f.hz:.0f} {f.chamber_hz:.0f}" == "916 939"
    wide = at(hole_mm=6, power_w=261)
    assert wide.rings and f"{wide.chamber_hz:.0f} {wide.hz:.0f} {wide.switch_w:.0f}" == "1328 228 260"


def test_the_plates_distance_and_the_width_change_the_chambers_tone_alone():
    assert {at(gap_mm=g, width_mm=d).hz for g in kettle.GAPS_MM for d in kettle.WIDTHS_MM} == {figures(PAGE).hz}
    # A quarter of the depth or half the width: an octave up.
    assert at(gap_mm=5).chamber_hz == pytest.approx(2 * at(gap_mm=20).chamber_hz)
    assert at(width_mm=20).chamber_hz == pytest.approx(2 * at(width_mm=40).chamber_hz)


def test_a_wider_hole_lowers_the_tone_by_its_cube():
    assert f"{at(hole_mm=4).hz:.0f} {at(hole_mm=4).speed_ms:.1f}" == "885 17.7"
    assert at(hole_mm=3, power_w=600).hz == pytest.approx(8 * at(hole_mm=6, power_w=600).hz)


def test_the_steam_goes_five_holes_a_beat():
    for power in (200, 400, 800):
        assert at(power_w=power).path_mm == pytest.approx(15)
    assert at(hole_mm=5).path_mm == pytest.approx(25)


def test_the_spout_has_odd_tones_of_its_own_and_a_longer_one_lower_ones():
    f = figures(PAGE)
    assert f"{f.spout_n} {f.spout_hz:.0f} {100 * f.off:.1f} {f.spout_w:.0f}" == "1 1967 6.6 281"
    assert at(power_w=600).spout_n == 3
    assert f"{at(power_w=600).spout_hz:.0f}" == "5902"
    assert at(spout_mm=120).spout_hz / at(spout_mm=120).spout_n == pytest.approx(f.spout_hz / 2)
    met = at(power_w=f.spout_w)
    assert met.hz == pytest.approx(f.spout_hz) and met.off == 0
    # Out of the slider's reach, or below the switch: no heat meets it.
    assert at(hole_mm=6).spout_w is None
    low = at(hole_mm=2.5, spout_mm=200, power_w=60)
    assert low.spout_w is None and not low.rings


def test_a_tinkerers_kettle_would_need_more_heat_than_a_hob_gives():
    area = math.pi * TINKERER_HOLE_M**2 / 4
    heats = [hz * TINKERER_HOLE_M / 0.2 * area * kettle.STEAM_KG_M3 * kettle.BOIL_J_KG for hz in TINKERER_HZ]
    assert [f"{w / 1000:.0f}" for w in heats] == ["2", "4"]
    # Its neck as a pipe closed at one end, though, has its lowest tone just there.
    assert f"{kettle.STEAM_M_S / (4 * TINKERER_NECK_M):.0f}" == "2324"


def test_the_jet_stays_well_under_the_speed_of_sound_and_within_hearing():
    fastest = at(power_w=900, hole_mm=2.5)
    assert fastest.speed_ms / kettle.STEAM_M_S < 0.3
    assert f"{fastest.hz:.0f}" == "10876"
    slowest = at(hole_mm=7, power_w=304)
    assert slowest.rings and slowest.hz > 100


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"power_w": 49}, "heat into the steam"),
        ({"power_w": math.nan}, "heat into the steam"),
        ({"hole_mm": 7.1}, "the hole"),
        ({"width_mm": 19}, "chamber's width"),
        ({"gap_mm": 21}, "plates' distance"),
        ({"spout_mm": 201}, "the spout"),
    ],
)
def test_it_refuses_what_no_whistle_is(change, said):
    with pytest.raises(ValueError, match=said):
        kettle.Whistle(**change)


def test_the_checks_say_what_their_words_say():
    rows = {row.key: row for row in results("kettlewhistle")}
    assert all(row.deviation <= row.tolerance for row in rows.values())
    said = {key: (f"{row.expected:.1f}", f"{row.measured:.1f}") for key, row in rows.items()}
    assert said == {
        "rings": ("1770.2", "1770.2"),
        "chamber": ("939.4", "939.4"),
        "spout": ("2998.7", "2951.1"),
        "speed": ("31.5", "31.5"),
        "switch": ("130.1", "130.1"),
        "meet": ("1967.4", "1967.4"),
    }
    assert f"{100 * (1 - rows['spout'].measured / rows['spout'].expected):.1f}" == "1.6"
