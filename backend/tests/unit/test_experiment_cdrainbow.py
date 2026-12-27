"""The rainbow on the disc: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the tracks and their lengths, the colours at the places the page
names, where green leaves a CD and a DVD, what a Blu-ray disc can show and what not; the fan of colours against the light's ways
measured in space, turn by turn; the source's figures the prose repeats; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cd_grating as e
from staunlabor.domain.experiments import cdrainbow_figures, cdrainbow_glow

pytestmark = pytest.mark.unit

PAGE = e.Setup()
DISCS = ("cd", "dvd", "bluray")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cdrainbow"
#: The drives' lasers, nm: Wikipedia, "Blu-ray" ("CDs use 780 nm near-infrared lasers"; 405 nm for the Blu-ray disc) and "DVD" (650 nm).
LASERS_NM = {"cd": 780, "dvd": 650, "bluray": 405}


def _ways_mm(setup: e.Setup, x: float, y: float, along_tube_mm: float) -> float:
    """From a point of the tube's middle line to the place and on to the eye."""
    lamp, eye = math.radians(setup.lamp_deg), math.radians(setup.eye_deg)
    a = (1000 * math.sin(lamp), along_tube_mm, 1000 * math.cos(lamp))
    b = (400 * math.sin(eye), 0.0, 400 * math.cos(eye))
    return math.dist(a, (x, y, 0.0)) + math.dist((x, y, 0.0), b)


def test_the_page_opens_with_a_cd_and_orange_at_40_mm():
    f = cdrainbow_figures(PAGE)
    assert (PAGE.disc, PAGE.lamp_deg, PAGE.eye_deg, PAGE.tube_cm, PAGE.place_mm) == ("cd", 30.0, 0.0, 60.0, 40.0)
    assert f.track and not f.mirrored
    assert [(m, f"{nm:.0f}") for m, nm in f.colours] == [(1, "591")]
    left = cdrainbow_figures(replace(PAGE, place_mm=-40.0))
    assert f"{left.path_nm:.0f}" == "1006"
    assert [(m, f"{nm:.0f}") for m, nm in left.colours] == [(2, "503")]
    # The whole right half runs through the first order: from red inside to green outside.
    ends = [cdrainbow_figures(replace(PAGE, place_mm=mm)).colours[0] for mm in (25.0, 58.0)]
    assert [(m, f"{nm:.0f}") for m, nm in ends] == [(1, "670"), (1, "498")]


def test_the_three_tracks_and_how_long_they_are():
    found = [cdrainbow_figures(replace(PAGE, disc=disc)) for disc in DISCS]
    assert [f.pitch_nm / 1000 for f in found] == [1.6, 0.74, 0.32]
    assert [round(f.per_mm) for f in found] == [625, 1351, 3125]
    assert [round(f.turns) for f in found] == [20_625, 44_595, 103_125]
    assert [f"{f.length_km:.2f}" for f in found] == ["5.38", "11.63", "26.89"]
    # The length turn by turn, each a circle.
    turns = sum(2 * math.pi * (25 + (k + 0.5) * 1.6e-3) for k in range(20_625))
    assert found[0].length_km == pytest.approx(turns / 1e6, rel=1e-9)


def test_a_millimetre_of_the_cd_s_track_holds_some_1000_bits():
    bits = 650 * 2**20 * 8 / (1e6 * cdrainbow_figures(PAGE).length_km)
    assert f"{bits:.0f}" == "1014"


def test_green_from_straight_above_leaves_a_cd_at_19_4_and_a_dvd_at_46_0_degrees():
    assert e.GREEN_NM == 532
    assert f"{e.leaves_deg('cd', 0.0, 532.0, 1):.1f} {e.leaves_deg('dvd', 0.0, 532.0, 1):.1f}" == "19.4 46.0"
    # The orders of the chart: three on the CD, one on the DVD, none on the Blu-ray disc.
    for disc, orders in (("cd", (1, 2, 3)), ("dvd", (1,)), ("bluray", ())):
        assert tuple(m for m in (1, 2, 3) if e.leaves_deg(disc, 0.0, 400.0, m) is not None) == orders
    # Read backwards: the pitch from the wavelength and the angle.
    assert 532 / math.sin(math.radians(19.42)) == pytest.approx(1600, rel=1e-3)


def test_a_blu_ray_disc_lit_from_above_sends_no_colour_to_any_eye():
    for eye in range(-80, 81, 5):
        for place in (-58.0, -25.0, 25.0, 58.0):
            f = cdrainbow_figures(e.Setup("bluray", 0.0, float(eye), 60.0, place))
            assert f.path_nm < 400 and f.colours == []


def test_with_lamp_and_eye_low_on_one_side_it_does_but_never_past_640_nm():
    low = e.Setup("bluray", 60.0, 50.0)
    assert [(m, f"{nm:.0f}") for m, nm in cdrainbow_figures(low).colours] == [(1, "504")]
    for place in (-58.0, -25.0, 25.0, 58.0):
        assert 490 < cdrainbow_figures(replace(low, place_mm=place)).colours[0][1] < 565
    assert cdrainbow_figures(low).longest_nm == 640
    lowest = [cdrainbow_figures(e.Setup("bluray", 80.0, 80.0, 60.0, mm)).path_nm for mm in (-58.0, 0.0, 58.0)]
    assert max(lowest) < 640
    # On the other side of the upright from each other they give nothing.
    assert cdrainbow_figures(replace(low, eye_deg=-50.0)).colours == []


def test_both_at_45_degrees_or_30_and_60_already_give_a_blu_ray_disc_colour():
    for lamp, eye in ((45.0, 45.0), (30.0, 60.0)):
        for place in (-58.0, -25.0, 25.0, 40.0, 58.0):
            assert cdrainbow_figures(e.Setup("bluray", lamp, eye, 60.0, place)).colours, (lamp, eye, place)
    # Neither alone is enough, however low: with the other upright the path stays under every visible wave.
    assert cdrainbow_figures(e.Setup("bluray", 80.0, 0.0)).colours == []
    assert cdrainbow_figures(e.Setup("bluray", 0.0, 80.0)).colours == []


def test_every_language_names_the_drives_lasers_and_the_angles():
    paths = sorted(LOCALES.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        words = json.loads(path.read_text(encoding="utf-8"))["experiments"]["cdrainbow"]
        data = words["model"]["data"].replace("\u00a0", " ")
        assert all(f"{nm} nm" in data for nm in LASERS_NM.values()), path.stem
        assert all(angle in words["sweet"]["finer"] for angle in ("45°", "60°", "30°")), path.stem


def test_the_paths_measured_in_space_give_the_colours_beside_the_middle_line_too():
    """For a place off the plane of lamp and eye: the tube's point whose way stays the same along the track, found by halving, and by how
    much the way then changes from one turn to the next."""
    setup = replace(PAGE, eye_deg=12.0, tube_cm=120.0)
    step = 1e-3
    for r, turn_deg in ((30.0, 20.0), (50.0, -25.0), (45.0, 160.0)):
        turn = math.radians(turn_deg)
        c, s = math.cos(turn), math.sin(turn)

        def along_track(point_mm: float, r: float = r, c: float = c, s: float = s) -> float:
            ahead = _ways_mm(setup, r * c - step * s, r * s + step * c, point_mm)
            return ahead - _ways_mm(setup, r * c + step * s, r * s - step * c, point_mm)

        low, high = -600.0, 600.0
        assert along_track(low) * along_track(high) < 0
        for _ in range(60):
            middle = (low + high) / 2
            low, high = (middle, high) if along_track(low) * along_track(middle) > 0 else (low, middle)
        outer = _ways_mm(setup, (r + step) * c, (r + step) * s, low)
        change = (outer - _ways_mm(setup, (r - step) * c, (r - step) * s, low)) / (2 * step)
        path = 1600 * abs(change)
        # The tube's two edges, 1 cm to either side, bound the wavelengths: the middle's lies between.
        met = [e._meets(setup, edge, r * c, r * s, branch) for edge in e._edges(setup) for branch in (1, -1)]
        found = [m for m in met if m is not None]
        assert len(found) == 2
        assert sum(m[0] for m in found) / 2 == pytest.approx(low, abs=0.1)
        assert 1600 * abs(found[0][1] + found[1][1]) / 2 == pytest.approx(path, rel=1e-3)
        light = cdrainbow_glow(setup, [(r * c, r * s)])[0]
        assert (max(light) > 0.05) == any(420 < path / m < 680 for m in (1, 2, 3))


def test_a_long_tube_gives_a_wide_fan_and_a_short_one_a_narrow_streak():
    def lit_deg(tube_cm: float) -> int:
        ring = [(40 * math.cos(math.radians(a)), 40 * math.sin(math.radians(a))) for a in range(-90, 91)]
        return sum(max(rgb) > 0.05 for rgb in cdrainbow_glow(replace(PAGE, tube_cm=tube_cm), ring))

    widths = [lit_deg(cm) for cm in (2.0, 20.0, 60.0)]
    assert widths == sorted(widths) and widths[0] <= 5 and widths[2] >= 50


def test_the_disc_is_its_own_mirror_image_and_dark_where_it_has_no_track():
    spots = [(x, y) for x in (-50.0, -30.0, 28.0, 41.0) for y in (4.0, 17.0, 36.0)]
    setup = replace(PAGE, eye_deg=-14.0)
    below = cdrainbow_glow(setup, [(x, -y) for x, y in spots])
    for one, other in zip(cdrainbow_glow(setup, spots), below, strict=True):
        assert one == pytest.approx(other, abs=1e-12)
    assert cdrainbow_glow(PAGE, [(24.9, 0.0), (0.0, 0.0), (58.1, 0.0)]) == [(0.0, 0.0, 0.0)] * 3


def test_the_lamp_s_mirror_image_is_white():
    # Lamp at 5°, eye upright: the place 25 mm to the right lies in the mirror's direction.
    setup = replace(PAGE, lamp_deg=5.0, place_mm=25.0)
    f = cdrainbow_figures(setup)
    assert f.mirrored and f.path_nm < 5
    assert min(cdrainbow_glow(setup, [(25.0, 0.0)])[0]) >= 1
    assert not cdrainbow_figures(replace(setup, place_mm=40.0)).mirrored


def test_the_clear_middle_has_no_track_and_no_colour():
    f = cdrainbow_figures(replace(PAGE, place_mm=10.0))
    assert not f.track and not f.mirrored and f.colours == []
    assert cdrainbow_figures(replace(PAGE, place_mm=0.0)).path_nm == pytest.approx(800)


def test_a_path_of_one_long_wave_or_two_short_ones_stays_dark():
    gaps = [cdrainbow_figures(replace(PAGE, lamp_deg=d / 10)) for d in range(250, 500)]
    dark = [g for g in gaps if not g.colours]
    assert dark and all(700 < g.path_nm < 800 for g in dark)


def test_several_orders_can_meet_at_one_place():
    f = cdrainbow_figures(e.Setup("cd", 55.0, 30.0, 60.0, 40.0))
    assert len(f.colours) >= 2
    assert all(m * nm == pytest.approx(f.path_nm) for m, nm in f.colours)


def test_the_plastic_shortens_532_nm_to_343():
    assert f"{532 / 1.55:.0f}" == "343"


def test_stony_brook_s_second_laser_was_measured_within_a_quarter_of_a_per_cent():
    """Jakob and Noé's abstract of 2009: "Our result, 489 nm, was very close to one of the possible laser lines at 488 nm", with a CD
    measured by a HeNe laser, "wavelength 632.8 nm"."""
    source = {"measured": 489, "line": 488, "helium_neon": 632.8}
    assert source["measured"] / source["line"] - 1 < 0.0025
    assert e.SEEN_NM[0] < source["line"] < source["helium_neon"] < e.SEEN_NM[1]


def test_the_engine_refuses_what_no_exhibit_can_be():
    for change, words in (
        ({"disc": "vinyl"}, "a cd, a dvd or a bluray"),
        ({"lamp_deg": 81.0}, "the lamp stands at"),
        ({"lamp_deg": math.nan}, "the lamp stands at"),
        ({"eye_deg": -81.0}, "the eye stands at"),
        ({"tube_cm": 1.0}, "2 to 120 cm long"),
        ({"place_mm": 59.0}, "at most 58 mm"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cdrainbow")}
    assert list(found) == ["length", "playing", "colour", "plastic", "dvd", "bluray"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    assert (
        f"{found['length'].expected:.2f} {found['playing'].expected:.2f} {found['length'].measured:.2f}"
        == "5.38 5.33 5.38"
    )
    assert found["playing"].tolerance == 0.015
    assert [f"{found[key].expected:.0f}" for key in ("colour", "dvd", "bluray")] == ["591", "559", "504"]
    assert f"{found['plastic'].expected:.1f}" == "-7.9"
