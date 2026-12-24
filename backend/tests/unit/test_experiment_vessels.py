"""The forking vessel's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: blood of 3.5 mPa·s and 643 W a cubic metre, which
make the cheapest drag 1.5 Pa; 1.00 mm for 2.5 mL a minute and 0.79 mm for each half; two thirds of the least cost for
keeping; 24 % more a fifth too narrow and 12 % more a fifth too wide; half as wide sixteen times the pressure and 5.5
times the cost; the rules 3, 2.39 and 2 with 0.79, 0.75 and 0.71, a drag of 1.5, 1.8 and 2.1 Pa and 0, 0.8 and 3.2 %
more; and what the sources measured. The refusals and the checks are held too.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import vessel_branching as v
from staunlabor.domain.experiments import vessels_figures

pytestmark = pytest.mark.unit

CHEAPEST = v.by_rule(v.Setup(), v.CUBES)
#: What the page quotes from Reneman and Hoeks (2008), Pa: carotid, thigh and upper arm, arterioles; and from
#: Taylor et al. (2024): the pooled exponent's 95 % interval and how many studies went into it.
CAROTID_PA = (1.1, 1.3)
LIMBS_PA = (0.3, 0.5)
ARTERIOLES_PA = (1.0, 5.0)
CORONARY_95 = (2.24, 2.54)
STUDIES = 18


def test_the_page_starts_with_a_trunk_too_wide_and_branches_too_narrow():
    f = vessels_figures(v.Setup())
    assert v.Setup() == v.Setup(2.5, 0.5, 1.4, 0.6, 0.6)
    assert (f.trunk.way, f.upper.way, f.lower.way) == ("wide", "narrow", "narrow")
    assert f"{1 + f.extra:.2f}" == "1.40"
    assert f"{f.trunk.cost_uw / f.trunk.least_uw:.2f}" == "1.40" and f"{f.trunk.drag_pa:.2f}" == "0.54"


def test_at_the_cheapest_widths_the_cubes_add_up_and_every_wall_feels_the_same_drag():
    assert v.VISCOSITY == 0.0035 and v.BEST_DRAG_PA == 1.5 and f"{v.UPKEEP_W_M3:.0f}" == "643"
    f = vessels_figures(CHEAPEST)
    assert f"{f.trunk.width_mm:.2f}" == "1.00" and f"{f.upper.width_mm:.2f}" == "0.79"
    assert f"{f.upper.width_mm**3:.2f}" == "0.50" and f"{f.upper.width_mm / f.trunk.width_mm:.2f}" == "0.79"
    assert f.exponent == pytest.approx(3.0, rel=1e-12) and f.extra == 0.0
    for flow in (1.0, 2.5, 5.0):
        for share in (0.2, 0.5, 0.8):
            f = vessels_figures(v.by_rule(v.Setup(flow, share), v.CUBES))
            assert f.trunk.width_mm**3 == pytest.approx(f.upper.width_mm**3 + f.lower.width_mm**3, rel=1e-12)
            for one in (f.trunk, f.upper, f.lower):
                assert one.way == "best" and one.drag_pa == pytest.approx(1.5, rel=1e-12)
                assert one.keep_uw == pytest.approx(2 * one.push_uw, rel=1e-12)
    # Eight times the flow, twice the width.
    assert v.best_mm(8.0) == pytest.approx(2 * v.best_mm(1.0), rel=1e-12)


def test_no_other_width_costs_less_and_too_narrow_costs_more_than_too_wide():
    best = v.best_mm(2.5)
    least = v.vessel(2.5, best).cost_uw
    assert all(v.vessel(2.5, best * k / 100).cost_uw > least for k in range(25, 250) if k != 100)
    times = {k: v.vessel(2.5, k * best).cost_uw / least for k in (0.5, 0.8, 1.2, 1 - v.NEAR, 1 + v.NEAR)}
    assert f"{times[0.8]:.2f}" == "1.24" and f"{times[1.2]:.2f}" == "1.12"
    assert f"{times[0.5]:.1f}" == "5.5"
    assert times[1 - v.NEAR] < 1.001 and times[1 + v.NEAR] < 1.001


def test_half_as_wide_takes_sixteen_times_the_pressure_and_feels_eight_times_the_drag():
    whole, half = v.vessel(2.5, 1.0), v.vessel(2.5, 0.5)
    assert half.drop_pa / whole.drop_pa == pytest.approx(16.0, rel=1e-12)
    assert half.drag_pa / whole.drag_pa == pytest.approx(8.0, rel=1e-12)
    assert half.speed_mm_s / whole.speed_mm_s == pytest.approx(4.0, rel=1e-12)
    assert v.vessel(2.5, v.best_mm(2.5) / 2).drop_times == pytest.approx(16.0, rel=1e-12)


def test_the_push_is_the_pressure_times_the_flow_and_the_drag_carries_the_pressure():
    for flow, width in ((1.0, 0.2), (2.5, 1.0), (5.0, 2.5)):
        one = v.vessel(flow, width)
        # Pa a centimetre times m³/s is W a centimetre.
        assert one.push_uw == pytest.approx(1e6 * one.drop_pa * flow * v.ML_MIN, rel=1e-12)
        # What the pressure pushes on the cross-section the wall holds back over a centimetre.
        r = width / 2000
        assert one.drop_pa * math.pi * r**2 == pytest.approx(one.drag_pa * 2 * math.pi * r * 0.01, rel=1e-12)
        # The flow stays smooth at every setting: Reynolds numbers far under 2000, at 1060 kg/m³.
        assert 1060 * one.speed_mm_s / 1000 * 2 * r / v.VISCOSITY < 200


def test_the_measured_exponent_costs_hardly_more_than_the_cheapest():
    said = {v.CUBES: ("0.79", "1.5", "0.0"), v.CORONARY: ("0.75", "1.8", "0.8"), v.SQUARES: ("0.71", "2.1", "3.2")}
    for x, (ratio, drag, extra) in said.items():
        f = vessels_figures(v.by_rule(v.Setup(), x))
        assert f"{f.upper.width_mm / f.trunk.width_mm:.2f}" == ratio
        assert f"{f.upper.drag_pa:.1f}" == drag and f"{100 * f.extra:.1f}" == extra
        assert f.exponent == pytest.approx(x, rel=1e-9)
    # By squares the cross-section, and so the speed, stays.
    f = vessels_figures(v.by_rule(v.Setup(5.0, 0.2), v.SQUARES))
    assert f.trunk.speed_mm_s == pytest.approx(f.upper.speed_mm_s, rel=1e-12)
    # Every rule at every setting stays within the widths the page can set.
    for flow in v.FLOW_ML_MIN:
        for share in v.SHARE:
            for x in said:
                v.by_rule(v.Setup(flow, share), x)


def test_what_was_measured_in_bodies_is_not_one_drag_nor_one_exponent():
    assert LIMBS_PA[1] < CAROTID_PA[0] < CAROTID_PA[1] < v.BEST_DRAG_PA < ARTERIOLES_PA[1]
    assert CORONARY_95[0] < v.CORONARY < CORONARY_95[1] < v.CUBES
    assert STUDIES == 18 and ARTERIOLES_PA[0] > LIMBS_PA[1]


def test_the_exponent_needs_a_trunk_wider_than_both_branches():
    assert v.exponent(1.0, 1.0, 0.5) is None and v.exponent(0.9, 0.5, 1.0) is None
    assert v.exponent(5.0, 4.0, 3.0) == pytest.approx(2.0, rel=1e-12)
    assert v.exponent(1.0, 0.999, 0.999) == pytest.approx(math.log(2) / -math.log(0.999), rel=1e-9)
    assert f"{v.exponent(1.4, 0.6, 0.6):.2f}" == "0.82"


def test_the_engine_refuses_what_the_page_cannot_set():
    for flow in (0.9, 5.1, math.nan):
        with pytest.raises(ValueError, match="1 to 5 mL"):
            v.Setup(flow_ml_min=flow)
    for share in (0.1, 0.9, math.nan):
        with pytest.raises(ValueError, match="20 to 80 %"):
            v.Setup(share=share)
    for width in (0.19, 2.6, math.nan):
        for name in ("trunk_mm", "upper_mm", "lower_mm"):
            with pytest.raises(ValueError, match=r"0\.2 to 2\.5 mm"):
                v.Setup(**{name: width})


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("vessels")}
    assert list(found) == ["cost", "drag", "young", "half", "least", "coronary"]
    assert all(r.deviation <= r.tolerance == 1e-9 for r in found.values())
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    said = {"cost": "10.54", "drag": "1.50", "young": "1.26", "half": "16.00", "least": "7.52", "coronary": "0.81"}
    assert {key: f"{r.expected:.2f}" for key, r in found.items()} == said
    trunk = v.vessel(2.5, 1.4)
    assert (f"{trunk.push_uw:.2f}", f"{trunk.keep_uw:.2f}") == ("0.64", "9.90")
    assert f"{found['coronary'].setting['upper_mm']:.3f}" == "0.746"
    assert f"{found['least'].setting['trunk_mm']:.3f}" == "0.997"
    assert f"{found['half'].setting['trunk_mm']:.3f}" == "0.498"
