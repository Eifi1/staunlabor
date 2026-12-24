"""The siphon's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 2.80 m/s without
friction for 40 cm and 1.30 with it, 8.8 l/min, four litres in 33 seconds, 94.3 kPa
at the crest; 9.8 kPa a metre and the 3.91 kPa that drive the water, at the sea as
9000 m up; the limits 10.04 m and 7.31 m, the slower flow over 8 m, the boiling at
9.84; Hughes and Gurung's chamber, theirs beside the model's; Boatwright's 9.94 m;
Blasius and Poiseuille; the waterfall's reckoning; the tank's ways to end; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import astuple

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import siphon_figures, siphon_flow

pytestmark = pytest.mark.unit

PAGE = siphon_flow.Hose()
RHO_G = siphon_flow.RHO_KG_M3 * siphon_flow.G0
#: Hughes and Gurung 2014: the crest and difference in height; the flow at the
#: ground, at 39 000 and at 40 000 feet, l/min.
CREST, FALL = 1.52, 0.4
MEASURED = {0: 5.6, 39_000: 5.24, 40_000: 4.11}
FOOT = 0.3048
#: Boatwright, Hughes and Barry 2015: their siphon's height and the air's limit that day.
THEIR_CREST_M, THEIR_LIMIT_M = 15.04, 9.94


def chamber(feet: float) -> siphon_flow.SiphonFigures:
    return siphon_figures(siphon_flow.Hose(CREST, FALL, feet * FOOT), 0.0)


def first(low: float, high: float, wanted: Callable[[float], bool]) -> float:
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (low, middle) if wanted(middle) else (middle, high)
    return high


def emptied_after(hose: siphon_flow.Hose) -> tuple[float, str]:
    """The seconds until nothing runs any more, and what then holds."""
    drop, steps = 0.0, 0
    while siphon_figures(hose, drop).speed_m_s > 0:
        drop = siphon_flow.later(hose, drop, 1)
        steps += 1
    return steps * siphon_flow.STEP_S, siphon_figures(hose, drop).regime


def test_forty_centimetres_would_drive_it_at_2_80_and_drive_it_at_1_30_m_s():
    assert (PAGE.crest_m, PAGE.fall_m, PAGE.altitude_m) == (0.5, 0.4, 0.0)
    f = siphon_figures(PAGE, 0.0)
    assert f.regime == siphon_flow.RUNS
    assert f"{f.ideal_m_s:.2f}" == "2.80" and f"{f.speed_m_s:.2f}" == "1.30"
    assert f"{f.flow_l_min:.1f}" == "8.8"
    assert f"{f.crest_pa / 1000:.1f}" == "94.3" and f"{f.air_pa / 1000:.1f}" == "101.3"
    assert siphon_flow.BORE_M == 0.012
    reynolds = siphon_flow.RHO_KG_M3 * f.speed_m_s * siphon_flow.BORE_M / siphon_flow.VISCOSITY_PA_S
    assert f"{reynolds:.0f}" == "17340"


def test_the_four_litres_over_the_mouth_are_out_after_33_seconds():
    assert pytest.approx(4) == siphon_flow.TANK_M2 * siphon_flow.INLET_M * 1000
    assert pytest.approx(200) == siphon_flow.TANK_M2 * 1e4 and siphon_flow.INLET_M == 0.2
    seconds, regime = emptied_after(PAGE)
    assert f"{seconds:.0f}" == "33" and regime == siphon_flow.DRY
    # An outlet above the hose's mouth: it stops level with the water, the hose still full.
    seconds, regime = emptied_after(siphon_flow.Hose(0.5, 0.15))
    assert seconds > 60 and regime == siphon_flow.LEVEL


def test_the_height_of_the_crest_counts_only_through_friction():
    heights = [siphon_figures(siphon_flow.Hose(crest, FALL), 0.0) for crest in (0.2, 0.5, 2.0, 8.0)]
    assert len({f.ideal_m_s for f in heights}) == 1
    assert [f.speed_m_s for f in heights] == sorted((f.speed_m_s for f in heights), reverse=True)
    assert f"{heights[-1].flow_l_min:.1f}" == "2.6"
    # What is spent on motion and friction is the head.
    for hose, f in zip((0.2, 0.5, 2.0, 8.0), heights, strict=True):
        length = siphon_flow.length_m(siphon_flow.Hose(hose, FALL))
        assert siphon_flow.head_for_m(f.speed_m_s, length) == pytest.approx(FALL, rel=1e-9)


def test_the_air_drops_out_of_what_drives_the_water():
    assert f"{RHO_G / 1000:.1f}" == "9.8"
    for up in (0.0, 9000.0):
        closed = siphon_figures(siphon_flow.Hose(altitude_m=up), 0.0)
        tank, outlet = closed.wall_tank_pa, closed.wall_outlet_pa
        assert f"{(tank - outlet) / 1000:.2f}" == "3.91"
        assert tank - outlet == pytest.approx(RHO_G * PAGE.fall_m, rel=1e-9)
    speeds = {siphon_figures(siphon_flow.Hose(CREST, FALL, up), 0.0).speed_m_s for up in (0.0, 2502.0, 9000.0)}
    assert len(speeds) == 1


def test_the_air_carries_10_04_m_at_the_sea_and_7_31_on_the_saentis():
    assert f"{siphon_flow.limit_m(0.0):.2f}" == "10.04" and f"{siphon_flow.limit_m(2502.0):.2f}" == "7.31"
    assert f"{siphon_flow.VAPOUR_PA / 1000:.1f}" == "3.2"
    boils = first(0.2, 12.0, lambda crest: siphon_figures(siphon_flow.Hose(crest, FALL), 0.0).regime != "runs")
    assert f"{boils:.2f}" == "9.84"
    # The second layer of the air goes on where the first ends.
    assert siphon_flow.air_pa(11_000.001) == pytest.approx(siphon_flow.air_pa(11_000.0), rel=1e-6)
    # Hughes and Gurung's own figures for 39 000, 40 000 and 41 000 feet.
    for feet, kpa in ((39_000, 19.67), (40_000, 18.75), (41_000, 17.87)):
        assert siphon_flow.air_pa(feet * FOOT) / 1000 == pytest.approx(kpa, abs=0.01)


def test_the_chamber_s_siphon_beside_the_model_s():
    assert f"{chamber(0).flow_l_min:.1f}" == "5.9" and MEASURED[0] == 5.6
    # The flow hardly changed on the way up; with the waterfall the model lets less through than they measured.
    assert MEASURED[39_000] / MEASURED[0] > 0.93
    assert chamber(39_000).flow_l_min == pytest.approx(MEASURED[39_000], rel=0.02)
    assert f"{MEASURED[40_000]:.1f}" == "4.1" and f"{chamber(40_000).flow_l_min:.1f}" == "3.3"
    assert chamber(38_000).regime == siphon_flow.RUNS
    assert chamber(39_000).regime == chamber(40_000).regime == siphon_flow.BOILS
    assert chamber(41_000).regime == siphon_flow.PARTS
    boils = first(0, 41_000, lambda feet: chamber(feet).regime != siphon_flow.RUNS)
    parts = first(0, 41_000, lambda feet: chamber(feet).regime == siphon_flow.PARTS)
    assert f"{boils / 100:.0f}" == "386" and f"{parts / 100:.0f}" == "408"
    assert f"{parts * FOOT / 1000:.1f}" == "12.4"


def test_over_a_boiling_crest_comes_what_the_air_lifts_there():
    hose = siphon_flow.Hose(CREST, FALL, 40_000 * FOOT)
    f = siphon_figures(hose, 0.0)
    assert f.crest_pa == siphon_flow.VAPOUR_PA
    spent = siphon_flow.head_for_m(f.speed_m_s, siphon_flow.riser_m(hose))
    assert spent == pytest.approx(f.limit_m - f.rise_m, rel=1e-9)
    assert f.speed_m_s < siphon_flow.speed_m_s(FALL, siphon_flow.length_m(hose))
    # The pool under the falling water: its weight less its friction is the air's pressure over the vapour's.
    friction = siphon_flow.friction(f.speed_m_s) * f.speed_m_s**2 / (2 * siphon_flow.BORE_M)
    held = siphon_flow.RHO_KG_M3 * f.pool_m * (siphon_flow.G0 - friction)
    assert held == pytest.approx(f.air_pa - siphon_flow.VAPOUR_PA, rel=1e-9)
    assert f.pool_m < CREST + FALL
    # At the border itself the two reckonings meet.
    edge = first(0, 41_000, lambda feet: chamber(feet).regime != siphon_flow.RUNS)
    assert chamber(edge).flow_l_min == pytest.approx(chamber(edge - 0.01).flow_l_min, rel=1e-4)


def test_smooth_flow_is_poiseuille_s_and_turbulent_flow_blasius():
    slow, fast = 0.05, 1.3
    per = siphon_flow.RHO_KG_M3 * siphon_flow.BORE_M / siphon_flow.VISCOSITY_PA_S
    assert siphon_flow.friction(slow) == pytest.approx(64 / (per * slow), rel=1e-12)
    assert siphon_flow.friction(fast) == pytest.approx(0.3164 / (per * fast) ** 0.25, rel=1e-12)
    meet = (64 / 0.3164) ** (4 / 3)
    assert f"{meet:.0f}" == "1187"


def test_the_pressure_along_the_hose_begins_and_ends_with_the_air():
    path = siphon_flow.profile(PAGE, 0.0)
    f = siphon_figures(PAGE, 0.0)
    assert [m for m, _ in path] == pytest.approx([0.0, 0.7, 1.6])
    inlet = f.air_pa + RHO_G * 0.2 - siphon_flow.RHO_KG_M3 * f.speed_m_s**2 / 2
    assert [pa for _, pa in path] == pytest.approx([inlet, f.crest_pa, f.air_pa])
    # The falling leg: height gained, friction lost, back at the air's pressure.
    braked = siphon_flow.friction(f.speed_m_s) * 0.9 / siphon_flow.BORE_M * siphon_flow.RHO_KG_M3 * f.speed_m_s**2 / 2
    assert f.crest_pa + RHO_G * 0.9 - braked == pytest.approx(f.air_pa, rel=1e-9)
    assert min(pa for _, pa in siphon_flow.profile(siphon_flow.Hose(12.0, 2.0), 0.0)) == siphon_flow.VAPOUR_PA
    assert siphon_flow.profile(siphon_flow.Hose(0.5, -0.1), 0.0) == []


def test_a_hose_too_high_parts_and_one_whose_outlet_is_too_high_runs_back():
    parted = siphon_figures(siphon_flow.Hose(12.0, 2.0), 0.0)
    assert parted.regime == siphon_flow.PARTS and parted.flow_l_min == 0
    assert parted.pool_m == parted.limit_m
    assert siphon_figures(siphon_flow.Hose(0.5, -0.1), 0.0).regime == siphon_flow.BACK
    assert siphon_figures(siphon_flow.Hose(0.5, 0.0), 0.0).regime == siphon_flow.LEVEL
    # Degassed water ran over 15 m where the air carries 9.94: the model, for ordinary water, says it parts.
    assert f"{THEIR_CREST_M:.0f}" == "15" and THEIR_CREST_M > THEIR_LIMIT_M


def test_the_engine_refuses_what_no_slider_sets():
    for values, words in (
        ((0.1, 0.4, 0.0), "the crest is"),
        ((math.nan, 0.4, 0.0), "the crest is"),
        ((0.5, 2.1, 0.0), "the outlet is"),
        ((0.5, 0.4, -1.0), "the tank stands"),
        ((0.5, 0.4, 12_600.0), "the tank stands"),
    ):
        with pytest.raises(ValueError, match=words):
            siphon_flow.Hose(*values)
    with pytest.raises(ValueError, match="the tank stands"):
        siphon_flow.air_pa(13_000.0)
    for drop in (-0.01, 0.21, math.nan):
        with pytest.raises(ValueError, match="falls no further"):
            siphon_figures(PAGE, drop)
    for steps in (-1, 1.5, True):
        with pytest.raises(ValueError, match="whole steps"):
            siphon_flow.later(PAGE, 0.0, steps)  # type: ignore[arg-type]


def test_the_six_checks_hold():
    found = results("siphon")
    assert [r.key for r in found] == ["free", "metered", "highest", "waterfall", "parts", "smooth"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False] * 5 + [True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("siphon")}
    off = {key: 100 * (r.measured / r.expected - 1) for key, r in found.items()}
    assert f"{found['free'].expected:.2f}" == "2.80"
    assert f"{found['metered'].measured:.1f}" == "5.9" and f"{off['metered']:.0f}" == "6"
    assert found["highest"].expected == THEIR_LIMIT_M
    assert f"{found['highest'].measured:.2f}" == "9.88" and f"{off['highest']:.1f}" == "-0.6"
    assert found["highest"].setting["crest_m"] == 9.8
    # At 9.8 m the page's hose already boils that day.
    set_up = siphon_flow.Hose(*(float(v) for v in found["highest"].setting.values()))
    assert siphon_figures(set_up, 0.0).regime == siphon_flow.BOILS
    assert f"{found['waterfall'].expected:.0f}" == "11887" and f"{found['waterfall'].measured:.0f}" == "11758"
    assert f"{found['waterfall'].measured / FOOT / 100:.0f}" == "386"
    assert f"{found['parts'].expected:.0f}" == "12344" and f"{found['parts'].measured:.0f}" == "12441"
    assert f"{float(found['parts'].setting['altitude_m']):.0f}" == "12497"
    assert f"{100 * found['smooth'].expected:.1f}" == "8.1" and f"{100 * found['smooth'].measured:.1f}" == "8.0"
    assert f"{off['smooth']:.0f}" == "-1"
    assert astuple(PAGE) == (0.5, 0.4, 0.0)
