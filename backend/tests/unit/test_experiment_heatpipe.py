"""The heat pipe's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the start's 63 W, 1.6 K against the copper rod's 334 K, 17 mg of water a
second; the tilts and the 28 degrees at which the wick gives up; the thin pipe; cold and hot water; the pores of 36 µm that lift
water 38 cm; the measured limits, two of them fitted and four met within 13 %; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heat_pipe as h
from staunlabor.domain.experiments import heatpipe_figures

pytestmark = pytest.mark.unit


def at(**changes: float | str) -> h.PipeFigures:
    return heatpipe_figures(h.Setup(**changes))


def test_the_page_starts_with_40_w_a_pipe_lying_level_and_two_degrees_along_it():
    f = at()
    assert h.Setup() == h.Setup("wide", 40.0, 0.0, 60.0)
    assert f.wet and f"{f.limit_w:.0f}" == "63" and f"{f.pipe_k:.1f}" == "1.6"
    assert f"{f.rod_k:.0f}" == "334" and f"{f.rod_w:.1f}" == "0.2"
    # 17 mg of water a second, and each drop is back after two and a half minutes.
    assert f"{f.flow_kg_s * 1e6:.0f}" == "17" and f"{f.round_s:.0f}" == "157"
    assert f"{h.PIPES['wide'].water_kg * 1000:.1f}" == "2.7" and f"{h.PIPES['thin'].water_kg * 1000:.1f}" == "1.2"
    assert f"{h.PIPES['wide'].outer_m * 1000:.1f}" == "9.5" and f"{h.PIPES['thin'].outer_m * 1000:.2f}" == "6.35"
    assert f"{h.PIPES['wide'].way_m * 100:.1f}" == "23.2" and f"{h.PIPES['wide'].section_m2 * 1e6:.1f}" == "71.3"
    assert f"{h.water(60.0).latent_j_kg / 1e6:.2f}" == "2.36"
    assert f"{h.PIPES['wide'].length_m * 100:.0f}" == "30" and f"{h.PIPES['wide'].way_m * 100:.0f}" == "23"


def test_the_pipe_conducts_two_hundred_times_as_well_as_copper_and_56_times_at_the_worst():
    f = at()
    assert f.rod_k / f.pipe_k == pytest.approx(h.PIPE_W_MK / h.COPPER_W_MK, rel=1e-12)
    assert f"{h.PIPE_W_MK / h.COPPER_W_MK:.0f}" == "205"
    # The thesis's three positions of the wide pipe, W/(m·K): 79 923, 55 400, 21 977, 205 to 56 times its 390.
    assert [f"{k / h.COPPER_W_MK:.0f}" for k in (79_923, 55_400, 21_977)] == ["205", "142", "56"]
    # As the thesis reckons them: 74.7 W, 1.5 °C over 4.5 inches of the pipe.
    measured = 74.7 * 4.5 * 0.0254 / (1.5 * h.PIPES["wide"].section_m2)
    assert measured == pytest.approx(79_923, rel=0.002)
    # Two sensors, each good to 0.5 °C, make the 1.5 °C uncertain by 0.7: about half.
    assert f"{math.hypot(0.5, 0.5) / 1.5:.2f}" == "0.47"


def test_raising_the_hot_end_dries_the_pipe_at_28_degrees():
    assert f"{at().dry_deg:.0f}" == "28"
    assert at(tilt_deg=27.8).wet and not at(tilt_deg=28.0).wet
    up, down = at(tilt_deg=90.0), at(tilt_deg=-90.0)
    assert not up.wet and up.pipe_k is None and f"{up.limit_w:.0f}" == "14"
    assert down.wet and f"{down.limit_w:.0f}" == "113"
    # Where the heat is just the limit the drag, the weight and the pull balance.
    edge = at(tilt_deg=at().dry_deg)
    assert edge.drag_pa + edge.weight_pa == pytest.approx(edge.pull_pa, rel=1e-9)
    # A little heat never dries it, much heat always does.
    assert at(heat_w=5.0).dry_deg is None and at(heat_w=5.0, tilt_deg=90.0).wet
    assert at(heat_w=160.0).dry_deg is None and not at(heat_w=160.0, tilt_deg=-90.0).wet


def test_the_thin_pipe_carries_less_and_hot_water_more():
    assert f"{at(pipe='thin').limit_w:.0f}" == "29"
    assert f"{at(temp_c=20.0).limit_w:.0f}" == "34" and f"{at(temp_c=100.0).limit_w:.0f}" == "88"
    # Mostly since hot water is 3.6 times as thin.
    assert f"{h.water(20.0).viscosity_pa_s / h.water(100.0).viscosity_pa_s:.1f}" == "3.6"


def test_the_pores_are_36_micrometres_and_lift_water_38_centimetres():
    assert f"{h.PORE_M * 1e6:.0f}" == "36" and f"{h.EASE_M2 * 1e12:.0f}" == "91"
    f = at()
    assert f"{f.reach_m * 100:.0f}" == "38"
    assert f"{f.pull_pa:.0f}" == "3668" and f"{at(tilt_deg=90.0).weight_pa:.0f}" == "2877"
    # Lying level, 40 W: the way through the wick takes 2322 Pa.
    assert f"{f.drag_pa:.0f}" == "2322"
    # Longer than that a pipe with its hot end on top would not work: at 60 °C the page's is 30 cm.
    assert f.reach_m > h.PIPES["wide"].length_m


def test_a_gram_of_vapour_carries_what_warms_some_560_grams_by_a_degree():
    # A calorie, 4.184 J, warms a gram of water by a degree.
    assert round(h.water(60.0).latent_j_kg / 4184, -1) == 560


def test_two_limits_are_fitted_and_four_are_met():
    off = [
        heatpipe_figures(h.Setup(pipe=pipe, tilt_deg=tilt, temp_c=temp)).limit_w / heat - 1
        for pipe, tilt, temp, heat in h.MEASURED
    ]
    assert off[:2] == pytest.approx([0, 0], abs=1e-12)
    assert [f"{100 * x:.0f}" for x in off[2:]] == ["4", "13", "-3", "-1"]


def test_the_vapour_s_own_friction_would_take_four_hundredths_at_most():
    """The thesis's eq. 3-17 with its thin pipe's hollow, 1.84 mm in radius, and its Table 3-1's vapour."""
    for temp, density, viscosity in ((20.0, 0.02, 0.96e-5), (60.0, 0.13, 1.12e-5), (100.0, 0.60, 1.27e-5)):
        f = at(pipe="thin", heat_w=5.0, temp_c=temp)
        flow = f.limit_w / h.water(temp).latent_j_kg
        drop = 8 * viscosity * flow * h.PIPES["thin"].way_m / (math.pi * 1.84e-3**4 * density)
        assert drop < 0.04 * f.pull_pa


def test_the_water_is_the_table_s_and_steady_between_its_rows():
    for row in h.WATER:
        w = h.water(row[0])
        got = (w.latent_j_kg, w.density_kg_m3, w.viscosity_pa_s, w.tension_n_m)
        assert got == pytest.approx(row[1:], rel=1e-12)
    assert h.water(40.0 - 1e-9).viscosity_pa_s == pytest.approx(h.water(40.0).viscosity_pa_s, rel=1e-9)


def test_the_engine_refuses_what_the_page_cannot_set():
    with pytest.raises(ValueError, match="wide or thin"):
        at(pipe="flat")
    for bad in (0.9, 160.1, math.nan):
        with pytest.raises(ValueError, match="heat is 1 to 160"):
            at(heat_w=bad)
    for bad in (-90.1, 90.1, math.nan):
        with pytest.raises(ValueError, match="tilt is -90 to 90"):
            at(tilt_deg=bad)
    for bad in (19.9, 100.1, math.nan):
        with pytest.raises(ValueError, match="pipe is 20 to 100"):
            at(temp_c=bad)


def test_the_six_checks_hold_and_state_their_figures():
    found = {r.key: r for r in results("heatpipe")}
    assert list(found) == ["wide_below", "thin_level", "thin_below", "thin_above", "rod", "flow"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    shown = {
        "wide_below": ("141.6", "147.7"),
        "thin_level": ("16.4", "18.5"),
        "thin_below": ("38.4", "38.2"),
        "thin_above": ("5.6", "5.4"),
        "rod": ("333.6", "333.6"),
        "flow": ("17.0", "17.0"),
    }
    for key, words in shown.items():
        r = found[key]
        assert (f"{r.expected:.1f}", f"{r.measured:.1f}") == words, key
        # What "Set it up" shows is a pipe that still works.
        assert heatpipe_figures(h.Setup(**r.setting)).wet, key
