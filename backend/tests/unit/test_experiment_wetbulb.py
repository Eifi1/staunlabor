"""The sweat's engine (``wet_bulb.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: the heat balance of the page's person at
35 °C and 40, 90 and 100 %, and at 45 °C and 10 %; the 74 % at which sweating no longer suffices,
85 at rest and 58 walking; the wet thermometer; the litre's heat; the measured limits of
Vecellio et al. and Fisher et al. beside the model's; the five kinds; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import WETBULB_MEASURED, wet_bulb, wetbulb_edge, wetbulb_figures

pytestmark = pytest.mark.unit

PAGE = wet_bulb.Setup()


def at(air_c: float, humidity_pct: float, **other: float) -> wet_bulb.WetbulbFigures:
    return wetbulb_figures(replace(PAGE, air_c=air_c, humidity_pct=humidity_pct, **other))


def test_the_page_starts_at_35_degrees_and_40_percent_and_sweating_suffices():
    assert (PAGE.air_c, PAGE.humidity_pct, PAGE.heat_w, PAGE.skin_c, PAGE.sweat_l_h) == (35.0, 40.0, 159.0, 35.0, 0.5)
    f = wetbulb_figures(PAGE)
    assert f.kind == "enough" and f.gained_w == 0 and f.needed_w == f.evaporated_w == 159
    assert f"{f.most_w:.0f}" == "372" and f"{f.sweat_l_h:.2f}" == f"{f.evaporated_l_h:.2f}" == "0.24"
    assert f.runs_l_h == 0 and f.warming_k_h == 0
    assert f"{f.vapour_kpa:.1f}" == "2.3" and f"{f.skin_kpa:.1f}" == "5.6"


def test_at_90_percent_most_of_the_sweat_only_runs():
    f = at(35, 90)
    assert f.kind == "damp" and f"{f.vapour_kpa:.1f}" == "5.1" and f"{f.evaporated_w:.0f}" == "62"
    assert f"{f.sweat_l_h:.2f} {f.evaporated_l_h:.2f} {f.runs_l_h:.2f}" == "0.50 0.09 0.41"
    assert f"{f.warming_k_h:.1f}" == "1.6"


def test_saturated_air_of_35_degrees_takes_nothing_and_warmer_air_wets_the_skin():
    f = at(35, 100)
    assert f.kind == "shut" and f.most_w == 0 and f.runs_l_h == 0.5 and f"{f.warming_k_h:.1f}" == "2.6"
    assert f.wet_c == pytest.approx(35, abs=1e-9)
    warmer = at(40, 100)
    assert warmer.kind == "shut" and warmer.evaporated_w < 0 and warmer.evaporated_l_h == 0
    assert warmer.warming_k_h > f.warming_k_h


def test_dry_air_of_45_degrees_heats_with_117_watts_and_is_still_kept_up_with():
    f = at(45, 10)
    assert f.kind == "enough" and f"{f.gained_w:.0f}" == "117" and f"{f.needed_w:.0f}" == "276"
    assert f"{f.wet_c:.1f}" == "21.0" and f"{f.sweat_l_h:.2f}" == "0.41"


def test_in_air_that_is_dry_and_hot_enough_the_sweat_runs_short():
    f = at(52, 10)
    assert f.kind == "dry" and f.runs_l_h == 0 and f.evaporated_l_h == pytest.approx(0.5) and f.warming_k_h > 0
    assert f.limit_pct is None


def test_in_cool_air_no_sweat_is_needed():
    f = at(20, 50)
    assert f.kind == "none" and f.needed_w < 0 and f.sweat_l_h == f.evaporated_l_h == f.runs_l_h == f.warming_k_h == 0
    assert f.limit_pct == 100 and f.deadly_pct is None


def test_at_35_degrees_sweating_suffices_to_74_percent_85_at_rest_and_58_walking():
    limits = [at(35, 40, heat_w=heat).limit_pct for heat in (159, 90, 260)]
    assert [f"{limit:.0f}" for limit in limits] == ["74", "85", "58"]
    assert at(35, limits[0] - 0.01).kind == "enough" and at(35, limits[0] + 0.01).kind == "damp"
    # In air without any vapour 619 W could go.
    assert f"{wet_bulb.SKIN_M2 * wet_bulb.saturation_kpa(35) / wet_bulb.VAPOUR_RESISTANCE:.0f}" == "619"


def test_the_wet_thermometer_shows_24_33_and_35_degrees():
    assert [f"{at(35, h).wet_c:.1f}" for h in (40, 90, 100)] == ["23.8", "33.4", "35.0"]
    # Stull's worked example: 20 °C and 50 % give 13.7 °C.
    assert f"{at(20, 50).wet_c:.1f}" == "13.7"


def test_the_deadly_humidity_is_the_one_with_a_wet_bulb_of_35():
    for air in (35.0, 40.0, 45.0, 55.0):
        humidity = at(air, 40).deadly_pct
        assert at(air, min(100.0, humidity)).wet_c == pytest.approx(35, abs=1e-6)


def test_a_litre_takes_2418_kilojoules_over_four_hours_of_the_body_s_heat():
    joules = wet_bulb.latent_j_kg(35)
    assert f"{joules / 1000:.0f}" == "2418" and f"{joules / 159 / 3600:.1f}" == "4.2"


def test_the_measured_limits_lie_by_the_model_s_in_humid_air_and_under_it_in_dry():
    model = [at(air, 40).limit_pct for air, _ in WETBULB_MEASURED]
    wets = [at(air, limit).wet_c for (air, _), limit in zip(WETBULB_MEASURED, model, strict=True)]
    # 36.0, 38.1 and 40.1 °C: Vecellio et al.'s 30.55 ± 0.98 °C.
    assert [f"{w:.1f}" for w in wets[1:4]] == ["30.6", "30.3", "30.0"]
    # The three in dry heat: a quarter to two thirds more humid than measured.
    ratios = [limit / measured for limit, (_, measured) in zip(model[4:], WETBULB_MEASURED[4:], strict=True)]
    assert [f"{r:.2f}" for r in ratios] == ["1.25", "1.37", "1.65"]
    # Fisher et al.'s own relative humidities at 34 and 36 °C, 79.7 and 66.5 %.
    assert WETBULB_MEASURED[0][1] == pytest.approx(79.7, abs=0.5)
    assert WETBULB_MEASURED[1][1] == pytest.approx(66.5, abs=0.5)
    # Their skin at 34 °C, and 71 % of what could evaporate: just what they needed.
    f = at(33.9, 79.7, skin_c=36.2)
    assert 0.71 * f.most_w == pytest.approx(f.needed_w, rel=0.07)


def test_the_heat_that_stays_and_the_sweat_add_up():
    for air in (20.0, 31.0, 35.0, 42.0, 55.0):
        for humidity in (5.0, 45.0, 100.0):
            f = at(air, humidity)
            assert f.sweat_l_h == pytest.approx(f.evaporated_l_h + f.runs_l_h)
            assert f.wet_c <= air + 1e-9
            if f.kind != "none":
                stored = f.warming_k_h / 3600 * wet_bulb.MASS_KG * wet_bulb.BODY_J_KG_K
                assert f.evaporated_w + stored == pytest.approx(f.needed_w, abs=1e-9)


def test_the_chart_s_lines_fall_with_the_air_s_temperature():
    lines = wetbulb_edge(PAGE)
    assert (lines[0][0], lines[-1][0], len(lines)) == (20.0, 55.0, 36)
    limits = [limit for _, limit, _ in lines if limit is not None]
    assert limits == sorted(limits, reverse=True) and limits[0] == 100
    # Above 50 °C half a litre an hour is too little in any air.
    assert [air for air, limit, _ in lines if limit is None] == [51.0, 52.0, 53.0, 54.0, 55.0]
    for _, limit, deadly in lines:
        assert limit is None or deadly is None or limit < deadly


def test_it_refuses_what_is_out_of_bounds():
    for change, words in (
        ({"air_c": 19.0}, "the air"),
        ({"humidity_pct": 101.0}, "relative humidity"),
        ({"heat_w": 401.0}, "heat made"),
        ({"skin_c": 40.0}, "the skin"),
        ({"sweat_l_h": float("nan")}, "most sweat"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_state_their_figures():
    found = {r.key: r for r in results("wetbulb")}
    assert list(found) == ["wet", "most", "limit", "share", "sweat", "shut"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["share", "sweat", "shut"]
    assert f"{found['wet'].measured:.1f}" == "30.2" and found["wet"].expected == 30.4
    assert f"{found['most'].expected:.0f} {found['most'].measured:.0f}" == "192 197"
    assert f"{found['limit'].measured:.1f}" == "30.3"
    assert f"{found['share'].expected:.1f}" == "74.3"
    assert f"{found['sweat'].expected:.2f}" == "0.41"
    assert f"{found['shut'].expected:.2f}" == "2.56"


def test_the_measured_sweat_is_0_23_to_0_37_litres_an_hour():
    """Fisher et al., table 2, young adults at minimal activity: the mean sweat rates, g/(m²·h), on the page's skin."""
    litres = [rate * wet_bulb.SKIN_M2 / 1000 for rate in (122, 140, 196, 178, 167, 142, 121)]
    assert f"{min(litres):.2f} {max(litres):.2f}" == "0.23 0.37"
    assert max(litres) < PAGE.sweat_l_h


def test_the_skin_and_the_share_that_evaporated_are_the_source_s_table():
    """Fisher et al., table 2, minimal activity: the mean skin temperatures at the limit, 36 to 39 °C as the page says,
    and at 34 and 36 °C the share of the possible evaporation, ``E_req/E_max`` of their means against their 71 and 65 %."""
    skins = (36.2, 36.3, 36.5, 37.7, 38.5, 38.0, 37.5)
    assert min(skins) > 36 and max(skins) < 39
    assert min(skins) > PAGE.skin_c
    assert pytest.approx(0.71, abs=0.02) == 70 / 101 and pytest.approx(0.65, abs=0.02) == 74 / 115
