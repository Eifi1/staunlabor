"""White is not a pure light (the page ``newtonprism``): the figures its texts state, against Newton's measurements and against rays sent
through both prisms one by one.

Every figure in the page's sentences is asserted here: the glass's index at both ends, the two turns and the fan, the slit's light and how
wide it lands, the colours that are left when some are taken out; the refusals; the check cases.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import newtonprism_figures as figures
from staunlabor.domain.experiments.prism_dispersion import (
    APEX_DEG,
    BEAM_MM,
    INCIDENCE_DEG,
    LIGHT_NM,
    ROOM_MM,
    SUN_K,
    WIDTH_MM,
    Setup,
    board_mm,
    carried_mm,
    index,
    turn_deg,
)

pytestmark = pytest.mark.unit

#: Newton's letter of 1672: his spectrum, inches long and wide.
NEWTONS_IMAGE = (13.25, 2 + 5 / 8)


def turned(nm: float) -> float:
    return turn_deg(index(nm), APEX_DEG, INCIDENCE_DEG)


def through(n: float, ray: complex, apex_up: float) -> complex:
    """The direction of ``ray`` (a unit arrow) behind a prism of 60° whose tip points along ``apex_up``, radians: Snell's law with arrows."""
    for entering in (True, False):
        # The outer normals of the two faces that meet at the tip stand 60° to either side of it.
        normal = cmath.exp(1j * (apex_up + (math.pi / 3 if entering else -math.pi / 3)))
        along = 1j * normal
        sine = (ray * along.conjugate()).real * (1 / n if entering else n)
        ray = sine * along + math.sqrt(1 - sine * sine) * (-normal if entering else normal)
    return ray


def test_violet_is_turned_further_than_red_and_the_fan_is_57_millimetres_long():
    f = figures(Setup())
    assert (round(index(400), 3), round(index(700), 3)) == (1.531, 1.513)
    assert [round(turned(nm), 1) for nm in (700, 550, 400)] == [38.3, 38.8, 39.9]
    assert (round(f.spread_deg, 1), round(f.fan_mm), f.shown_mm) == (1.6, 57, f.fan_mm)
    assert (ROOM_MM, BEAM_MM, SUN_K) == (2000, 2, 5772)
    assert all(turned(nm) > turned(nm + 1) for nm in range(400, 700))
    assert round(turned(550)) == 39
    # The middle green runs through evenly, and is turned least so.
    assert all(turn_deg(index(550), APEX_DEG, INCIDENCE_DEG + d) > turned(550) for d in (-3, -1, 1, 3))


def test_newtons_spectrum_was_five_times_as_long_as_wide():
    assert round(NEWTONS_IMAGE[0] / NEWTONS_IMAGE[1]) == 5


def test_arrows_through_both_prisms_land_where_the_page_has_them():
    # The green comes in along the axis, turned downwards; the tips stand so that it runs evenly through.
    green = math.radians(turned(550))
    for nm in (400, 450, 500, 550, 600, 650, 700):
        first = through(index(nm), 1 + 0j, math.pi / 2 - green / 2)
        second = through(index(nm), first, math.pi / 2 - 3 * green / 2)
        assert board_mm(nm) == pytest.approx(ROOM_MM * math.tan(-cmath.phase(first) - green), abs=1e-9)
        assert carried_mm(nm) == pytest.approx(ROOM_MM * math.tan(-cmath.phase(second) - 2 * green), abs=1e-9)


@pytest.mark.parametrize("nm", [400, 430, 500, 550, 600, 700])
@pytest.mark.parametrize("width", [1, 2, 13, 40])
def test_the_light_on_the_wall_is_as_long_as_its_outermost_rays_are_apart(nm, width):
    f = figures(Setup("again", nm, width))
    middle, lands, waves = board_mm(nm), [], []
    for k in range(3001):
        wave = 400 + k / 10
        low, high = max(board_mm(wave) - 1, middle - width / 2), min(board_mm(wave) + 1, middle + width / 2)
        if low <= high:
            lands += [low + carried_mm(wave), high + carried_mm(wave)]
            waves.append(wave)
    assert f.band_nm == (pytest.approx(min(waves), abs=0.11), pytest.approx(max(waves), abs=0.11))
    assert f.shown_mm == pytest.approx(max(lands) - min(lands), abs=0.2)


def test_the_second_prism_adds_no_colour_and_spreads_a_narrow_band_little():
    f = figures(Setup("again"))
    assert [round(nm) for nm in f.band_nm] == [537, 563]
    assert (round(f.shown_mm), round(f.band_pct)) == (10, 13)
    # One wavelength alone stays as wide as its beam: all of it is carried on by the same way. Half the slit, less on the wall.
    assert figures(Setup("again", width_mm=1)).shown_mm < f.shown_mm
    assert round(figures(Setup("again", 650)).shown_mm) == 10
    # A slit so wide that nearly all the fan gets through: the second prism draws it out further.
    wide = figures(Setup("again", 500, 40))
    assert wide.shown_mm > 2 * wide.fan_mm
    # Every single wavelength that passes was in the light already.
    for nm in range(400, 701, 10):
        for width in WIDTH_MM:
            low, high = figures(Setup("again", nm, width)).band_nm
            assert low <= nm <= high
            assert LIGHT_NM[0] <= low < high <= LIGHT_NM[1]


def test_violet_blue_and_green_taken_out_leave_orange_as_newton_saw_it():
    f = figures(Setup("without", 450, 40))
    assert [round(nm) for nm in f.band_nm] == [400, 550]
    red, green, blue = f.rest_rgb
    assert f.tinted
    assert red == pytest.approx(1)
    assert 0.5 < green < 0.75
    assert blue == 0
    # The yellow and orange taken out leave blue.
    red, green, blue = figures(Setup("without", 590, 10)).rest_rgb
    assert red == 0
    assert blue == pytest.approx(1)


def test_all_together_are_white_and_a_thin_stick_is_hardly_seen():
    assert figures(Setup("joined")).shown_mm == BEAM_MM
    f = figures(Setup("without", 700, 1))
    assert not f.tinted
    assert min(f.rest_rgb) > 0.99


def test_the_slit_always_lets_some_light_through_and_the_stick_leaves_some():
    for tenths in range(4000, 7001, 7):
        for width in WIDTH_MM:
            f = figures(Setup("without", tenths / 10, width))
            assert 0 < f.band_pct < 100
            assert max(f.band_rgb) == pytest.approx(1)
            assert max(f.rest_rgb) == pytest.approx(1)


@pytest.mark.parametrize(
    "wrong",
    [
        {"arrangement": "mirror"},
        {"nm": 399.0},
        {"nm": 701.0},
        {"nm": math.nan},
        {"width_mm": 0.5},
        {"width_mm": 41.0},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


def test_the_check_cases_hold():
    found = results("newtonprism")
    assert [r.key for r in found] == ["glass", "abbe", "newton", "spread", "fan", "again"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["fan", "again"]


def test_the_steps_of_the_derived_cases_add_up():
    assert [round(turned(nm) - turned(550), 2) for nm in (400, 700)] == [1.10, -0.48]
    assert [round(board_mm(nm), 1) for nm in (400, 700)] == [38.3, -16.7]
    short, long = figures(Setup("again")).band_nm
    assert [round(board_mm(nm), 1) for nm in (short, long)] == [2.0, -2.0]
    assert [round(carried_mm(nm), 1) for nm in (short, long)] == [4.0, -4.0]
