"""Yellow without yellow (``colour_metamers.py``): every figure the page ``metamer`` states, the match by all three kinds
of cones and by two, the colours outside the lamps' triangle, the refusals and the checks."""

from __future__ import annotations

from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, metamer_figures, metamer_settle
from staunlabor.domain.experiments import colour_metamers as m

pytestmark = pytest.mark.unit


def settled(target: str, nm: float = 580.0, eye: str = "all") -> tuple[m.Setup, m.MetamerFigures]:
    """The exhibit after the button that matches."""
    asked = m.Setup(target, nm, eye)  # type: ignore[arg-type]
    red, green, blue = metamer_settle(asked)
    done = replace(asked, red=red, green=green, blue=blue)
    return done, metamer_figures(done)


def percent(levels: tuple[float, ...]) -> list[float]:
    return [round(100 * v, 1) for v in levels]


def test_the_lemon_and_the_screen_start_apart_and_the_button_makes_them_one():
    start = metamer_figures(m.Setup())
    assert not start.alike and start.apart > 20
    setup, got = settled("yellow")
    assert percent((setup.red, setup.green, setup.blue)) == [58.0, 47.5, 6.0]
    assert got.alike and got.apart < 0.1 and got.beyond == -1
    assert [round(v) for v in got.wanted] == [51, 46, 7] == [round(v) for v in got.mixed]


def test_the_two_lights_are_one_colour_and_yet_made_of_different_wavelengths():
    lemon = m.wanted_light(m.Setup())
    assert len(lemon) == 81 and all(strength > 0 for _, strength in lemon)
    # The three lamps have nothing from 533 to 629 nm, where the lemon sends the yellow and a third of its light.
    assert not any(533 <= nm <= 629 for nm in m.LAMPS_NM)
    between = sum(s for nm, s in lemon if 533 <= nm <= 629) / sum(s for _, s in lemon)
    assert between > 1 / 3


def test_every_thing_is_matched_by_every_eye():
    for target in m.THINGS:
        for eye in m.EYES:
            setup, got = settled(target, eye=eye)
            assert got.alike, (target, eye)
            assert all(round(level * m.LEVEL_STEPS, 9).is_integer() for level in (setup.red, setup.green, setup.blue))


def test_an_eye_without_m_cones_takes_green_light_for_the_lemon():
    setup, got = settled("yellow", eye="no_m")
    assert percent((setup.red, setup.green, setup.blue)) == [0.0, 95.0, 4.5]
    # An eye with all three tells them apart: its M cones answer with 46 and 72.
    assert got.alike and [round(got.wanted[1]), round(got.mixed[1])] == [46, 72]
    assert round(got.apart_all) == 27
    # Without L cones green and blue do it as well, at other levels; without S cones red and green.
    without_l, _ = settled("yellow", eye="no_l")
    assert percent((without_l.red, without_l.green, without_l.blue)) == [0.0, 60.0, 5.5]
    without_s, _ = settled("yellow", eye="no_s")
    assert percent((without_s.red, without_s.green, without_s.blue)) == [57.5, 48.0, 0.0]


def test_two_lamps_are_too_dark_for_a_white_cloth_without_m_cones_so_three_do_it():
    setup, got = settled("white", eye="no_m")
    assert percent((setup.red, setup.green, setup.blue)) == [71.0, 71.0, 70.0]
    assert got.alike and got.apart_all <= m.NEAR


def test_pure_yellow_light_lies_a_hair_outside_and_pure_blue_green_far():
    _, yellow = settled("pure", 580.0)
    assert m.LAMPS_NM[yellow.beyond] == 467.0 and f"{100 * yellow.needed[2]:.1f}" == "-1.3"
    assert not yellow.alike and f"{yellow.apart:.1f}" == "1.2"
    _, green = settled("pure", 500.0)
    assert m.LAMPS_NM[green.beyond] == 630.0 and f"{100 * green.needed[0]:.0f}" == "-27"
    assert f"{green.apart:.0f}" == "12"
    # Sodium's yellow already counts as matched.
    assert settled("pure", 589.0)[1].alike


def test_only_the_lamps_own_wavelengths_need_no_lamp_below_naught():
    inside = [nm for nm in range(440, 661) if metamer_figures(m.Setup("pure", float(nm))).beyond == -1]
    assert inside == [467, 532, 630]
    for nm in inside:
        setup, got = settled("pure", float(nm))
        assert sorted((setup.red, setup.green, setup.blue)) == [0.0, 0.0, m.LIT] and got.apart < 1e-9


def test_the_lamps_stand_where_the_recommendation_puts_red_green_and_blue():
    asked = ((0.708, 0.292), (0.170, 0.797), (0.131, 0.046))
    for lamp, (x, y) in zip(m.lamps(), asked, strict=True):
        assert m.chromaticity(lamp) == pytest.approx((x, y), abs=0.002)
    white = metamer_figures(m.Setup("white", red=1.0, green=1.0, blue=1.0))
    assert white.mixed == pytest.approx((100, 100, 100), abs=0.05)
    assert white.mixed_xyz[1] == pytest.approx(1.0)


def test_all_the_things_lie_inside_an_ordinary_screen_s_triangle_and_pure_yellow_outside_both():
    for target in m.THINGS:
        assert min(colour.linear_rgb(metamer_figures(m.Setup(target)).wanted_xyz)) > 0
    for x, y in m.ORDINARY_XY:
        assert min(m.needed((x, y, 1 - x - y))) > 0
    assert min(colour.linear_rgb(colour.matching(580))) < 0


def test_lights_add_as_grassmann_says():
    one, other = (0.2, 0.5, 0.1), (0.3, 0.1, 0.6)
    both = m.mixture([a + b for a, b in zip(one, other, strict=True)])
    assert both == pytest.approx([a + b for a, b in zip(m.mixture(one), m.mixture(other), strict=True)])
    assert m.needed(m.mixture(one)) == pytest.approx(one)


def test_the_cones_are_most_sensitive_where_the_chart_draws_them():
    """In light's power, the CIE's 1931 observer: L at 575, M at 550, S at 445 nm; none falls below naught."""
    answers = [m.cones(colour.matching(nm)) for nm in colour.WAVELENGTHS_NM]
    peaks = [colour.WAVELENGTHS_NM[max(range(81), key=lambda i: answers[i][k])] for k in range(3)]
    assert peaks == [575, 550, 445]
    assert min(min(three) for three in answers) >= 0


def test_it_refuses_what_it_does_not_know():
    for wrong in (
        {"target": "lime"},
        {"eye": "cat"},
        {"nm": 439.0},
        {"nm": 661.0},
        {"nm": float("nan")},
        {"red": -0.1},
        {"green": 1.1},
        {"blue": float("nan")},
    ):
        with pytest.raises(ValueError):
            m.Setup(**wrong)  # type: ignore[arg-type]


def test_the_checks_hold_and_say_what_the_page_says():
    got = {r.key: r for r in results("metamer")}
    assert list(got) == ["red_lamp", "green_share", "lemon", "white", "pure_yellow", "missing_red"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert [key for key, r in got.items() if r.derived] == ["white", "pure_yellow", "missing_red"]
    assert f"{got['lemon'].measured:.3f}" == "0.596"
    assert f"{got['white'].expected:.1f}" == "100.0"
    assert (f"{got['pure_yellow'].expected:.3f}", f"{got['pure_yellow'].measured:.3f}") == ("0.630", "0.629")
    assert (f"{got['missing_red'].expected:.3f}", f"{got['missing_red'].measured:.3f}") == ("-0.335", "-0.338")


def test_the_checks_steps_are_as_the_page_writes_them():
    x, y, z = 0.9163, 0.87, 0.00165
    red, green = 1.717 * x - 0.356 * y - 0.253 * z, -0.667 * x + 1.616 * y + 0.016 * z
    assert red == pytest.approx(1.263, abs=1e-3) and green == pytest.approx(0.795, abs=1e-3)
    x, y, z = 0.0049, 0.323, 0.272
    red, green = 1.717 * x - 0.356 * y - 0.253 * z, -0.667 * x + 1.616 * y + 0.016 * z
    assert red == pytest.approx(-0.175, abs=1e-3) and green == pytest.approx(0.523, abs=1e-3)
    # The green lamp's distance from BT.2020's place, which the last check's tolerance allows for.
    x, y = m.chromaticity(m.lamps()[1])
    assert f"{((x - 0.170) ** 2 + (y - 0.797) ** 2) ** 0.5:.4f}" == "0.0016"
