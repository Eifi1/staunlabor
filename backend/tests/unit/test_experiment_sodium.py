"""One lamp takes all colours (``sodium_lamp.py``): every figure the page ``sodium`` states,
the colourless light of any single wavelength, the twin of the same yellow, the refusals and
the checks."""

from __future__ import annotations

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, sodium_figures
from staunlabor.domain.experiments import sodium_lamp as s

pytestmark = pytest.mark.unit

#: The colour rendering index of low-pressure sodium lamps, high-pressure ones and a
#: standard LED lamp, 100 being the most (Wikipedia, "Color rendering index", the table).
CRI = {"low": -44, "high": 24, "led": 83, "most": 100}


def look(lamp: str = "sodium", **more: float | str) -> s.SodiumFigures:
    return sodium_figures(s.Look(lamp=lamp, **more))  # type: ignore[arg-type]


def percent(share: float) -> int:
    return round(100 * share)


def test_under_the_sodium_lamp_red_and_green_differ_only_in_how_bright_they_are():
    assert s.Look() == s.Look("sodium", 589.0, 1.0, "red")
    got = look()
    assert (percent(got.red.bright), percent(got.green.bright)) == (11, 16)
    assert percent(got.colour_left) == 0 and got.colour_left < 1e-4
    light = s.lines(s.Look())
    for thing in s.REFLECTANCE:
        assert s.seen(light, thing).chroma < 0.01
        # Drawn for the eye used to the lamp, all are one grey each.
        r, g, b = (round(255 * c) for c in s.screen(light, thing, "used"))
        assert max(r, g, b) - min(r, g, b) <= 1


def test_every_thing_has_the_sodium_lamp_s_own_colour_as_a_camera_takes_it():
    light = s.lines(s.Look())
    got = look()
    for thing in s.REFLECTANCE:
        x, y, z = s.tristimulus_of(light, thing)
        assert x / (x + y + z) == pytest.approx(got.lamp_x, abs=1e-4)
        assert y / (x + y + z) == pytest.approx(got.lamp_y, abs=1e-4)


def test_by_day_the_red_shirt_is_red_and_the_darker_of_the_two_as_well():
    got = look("day")
    assert (percent(got.red.bright), percent(got.green.bright)) == (12, 24)
    # The chroma the page gives for the red shirt, and the one a check's text gives for the orange.
    assert round(got.red.chroma) == 59
    assert look("day", thing="orange").thing.chroma == pytest.approx(65, abs=1)
    r, g, b = s.screen(s.lines(s.Look("day")), "red", "used")
    assert r > 3 * g and r > 3 * b
    r, g, b = s.screen(s.lines(s.Look("day")), "green", "used")
    assert g > 1.9 * r and g > 1.9 * b
    # By day the camera and the eye used to daylight see the same.
    one, other = (s.screen(s.lines(s.Look("day")), "red", eye) for eye in ("camera", "used"))
    assert one == pytest.approx(other, abs=2e-3)


def test_a_candle_is_nearly_as_yellow_and_keeps_95_percent_of_the_colour():
    candle, sodium = look("candle"), look()
    assert percent(candle.colour_left) == 95 and percent(look("led").colour_left) == 101
    assert (f"{candle.lamp_x:.3f}", f"{sodium.lamp_x:.4f}") == ("0.543", "0.5702")
    assert abs(candle.lamp_x - sodium.lamp_x) < 0.03 and abs(candle.lamp_y - sodium.lamp_y) < 0.02
    assert s.CANDLE_K == 1850.0


def test_the_twin_has_the_same_yellow_and_brings_the_red_back():
    twin, sodium = look("twin"), look()
    assert twin.lamp_x == pytest.approx(sodium.lamp_x, abs=1e-12)
    assert f"{sodium.lamp_y - twin.lamp_y:.4f}" == "0.0015"
    assert (percent(twin.red.bright), percent(twin.green.bright)) == (30, 22)
    assert percent(twin.colour_left) == 68
    # The red shirt throws back 65 % of the red line and 5 % of the green one; the green shirt 8 and 32.
    at = {(t, nm): percent(s.reflectance(t, nm)) for t in ("red", "green") for nm in (s.TWIN_GREEN_NM, s.TWIN_RED_NM)}
    assert at == {("red", 550.0): 5, ("red", 640.0): 65, ("green", 550.0): 32, ("green", 640.0): 8}
    # Redder than by day; the blue jug, which throws back 4 % of either line, stays grey.
    assert twin.red.chroma > look("day").red.chroma
    assert (percent(s.reflectance("blue", 550)), percent(s.reflectance("blue", 640))) == (4, 4)
    assert look("twin", thing="blue").thing.chroma < 2
    # About four parts of red light go to one of green.
    assert f"{s.twin_lines()[1][1]:.1f}" == "4.2"


def test_any_single_wavelength_takes_the_colour_and_width_gives_it_back():
    for centre in (450.0, 520.0, 589.0, 640.0):
        narrow = look("own", centre_nm=centre, width_nm=1.0)
        assert narrow.colour_left < 0.001
        left = [
            look("own", centre_nm=centre, width_nm=w).colour_left for w in (1.0, 10.0, 20.0, 40.0, 60.0, 80.0, 100.0)
        ]
        assert left == sorted(left)
    # Red light: the red shirt is the bright one; green light: the green one.
    red, green = look("own", centre_nm=640.0), look("own", centre_nm=520.0)
    assert (percent(red.red.bright), percent(red.green.bright)) == (65, 8)
    assert (percent(green.red.bright), percent(green.green.bright)) == (4, 32)
    # Round sodium's yellow: 40 nm give 7 %, 100 nm 36 %.
    got = [percent(look("own", width_nm=w).colour_left) for w in (40.0, 100.0)]
    assert got == [7, 36]


def test_only_a_wide_bluish_band_comes_out_more_colourful_than_daylight():
    """The status "vivid": over both sliders' whole range, where the page would say more than 100 %."""
    over = {
        (centre, width): left
        for centre in range(450, 641)
        for width in range(1, 101)
        if percent(left := look("own", centre_nm=float(centre), width_nm=float(width)).colour_left) > 100
    }
    assert (min(c for c, _ in over), max(c for c, _ in over)) == (468, 489)
    assert min(w for _, w in over) == 79
    assert percent(max(over.values())) == 113 == percent(over[480, 100])


def test_the_lines_and_the_things_are_the_sources():
    assert [nm for nm, _ in s.SODIUM_LINES] == [588.995, 589.592]
    assert f"{s.SODIUM_LINES[1][0] - s.SODIUM_LINES[0][0]:.1f}" == "0.6"
    assert s.reflectance("red", 585) == 0.086 and s.reflectance("red", 590) == 0.109
    assert all(len(table) == 81 and all(0 < r < 1 for r in table) for table in s.REFLECTANCE.values())
    assert len(s.DAYLIGHT) == len(s.WHITE_LED) == len(colour.WAVELENGTHS_NM)
    assert s.DAYLIGHT[colour.WAVELENGTHS_NM.index(560)] == 1.0
    assert len(s.COLOURED) == 6 and "white" not in s.COLOURED


def test_the_rendering_index_puts_the_sodium_lamp_below_naught():
    assert CRI["low"] < 0 < CRI["high"] < CRI["led"] < CRI["most"]


def test_cielab_is_smooth_at_its_bend_and_white_is_white():
    bend = s.LAB_DELTA**3
    assert s._bent(bend * (1 + 1e-9)) == pytest.approx(s._bent(bend * (1 - 1e-9)), rel=1e-8)
    assert 116 * s._bent(1.0) - 16 == pytest.approx(100.0)
    assert 116 * s._bent(0.0) - 16 == pytest.approx(0.0, abs=1e-12)


def test_it_refuses_what_it_does_not_know():
    for wrong in (
        {"lamp": "moon"},
        {"thing": "shirt"},
        {"centre_nm": 449.0},
        {"centre_nm": float("nan")},
        {"width_nm": 0.5},
        {"width_nm": 101.0},
    ):
        with pytest.raises(ValueError):
            s.Look(**wrong)  # type: ignore[arg-type]
    for nm in (379.0, 781.0):
        with pytest.raises(ValueError, match="measured from 380 to 780"):
            s.reflectance("red", nm)


def test_the_checks_hold_and_say_what_the_page_says():
    got = {r.key: r for r in results("sodium")}
    assert list(got) == ["red_grey", "no_colour", "twin_yellow", "red_by_day", "daylight", "white_led"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert [key for key, r in got.items() if r.derived] == ["red_grey", "no_colour", "twin_yellow"]
    assert f"{got['red_grey'].expected:.4f}" == "0.1053"
    assert f"{got['twin_yellow'].expected:.4f}" == "0.5702"
    assert (f"{got['red_by_day'].expected:.1f}", f"{got['red_by_day'].measured:.1f}") == ("41.3", "40.9")
