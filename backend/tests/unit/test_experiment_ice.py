"""When does the ice hold? The engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import lake_ice as e
from tests.unit.ode import rk4

pytestmark = pytest.mark.unit

DAY = e.DAY_S
WEEK = 7 * DAY
LAKE = e.Lake()
SNOWY = e.Lake(snow_m=e.SNOW_M)


def _cm(m: float) -> float:
    return round(100 * m, 1)


def test_the_ice_is_engineering_toolbox_s_and_its_heat_of_fusion_wikipedia_s():
    assert (e.ICE_DENSITY_KG_M3, e.ICE_CONDUCTIVITY_W_M_K, e.ICE_HEAT_J_KG_K) == (916.2, 2.22, 2050.0)
    assert e.FUSION_J_KG == 333550.0
    # Stefan's coefficient for the page's ice: 3.54 cm/√(°C·day), 35.43 mm.
    per_day = math.sqrt(DAY)
    assert round(100 * per_day * e.stefan_coefficient(), 2) == 3.54
    assert round(1000 * per_day * e.stefan_coefficient(), 2) == 35.43
    # The review's pure ice (Yen's 2.07 W/(m·K) at 0 °C, 917 kg/m³, 3.88 W·d/kg) gives its 34.12.
    yen = 9.828 * math.exp(-0.0057 * 273.15)
    assert round(yen, 2) == 2.07
    review = e.Ice(conductivity_w_m_k=yen, density_kg_m3=917.0, fusion_j_kg=3.88 * DAY)
    assert round(1000 * per_day * e.stefan_coefficient(review), 2) == 34.12
    # 3.88 W·d/kg is 335 kJ/kg, the review's latent heat; its unit is printed "W d−1 kg−1".
    assert round(3.88 * DAY / 1000) == 335


def test_stefan_s_ice_grows_with_the_square_root_of_the_degree_days():
    # A week at −10 °C is 70 degree-days and 29.6 cm of ice.
    assert e.degrees_s(-10.0, WEEK) / DAY == 70.0
    assert _cm(e.stefan_m(-10.0, WEEK)) == 29.6
    # Twice as long, √2 as thick: 41.9 cm after two weeks.
    assert e.stefan_m(-10.0, 2 * WEEK) / e.stefan_m(-10.0, WEEK) == pytest.approx(math.sqrt(2), rel=1e-14)
    assert _cm(e.stefan_m(-10.0, 2 * WEEK)) == 41.9
    # Its own equation, ρL·dh/dt = kΔT/h: h·dh/dt is constant.
    a2 = e.stefan_coefficient() ** 2
    h = e.stefan_m(-10.0, WEEK)
    rate = (e.stefan_m(-10.0, WEEK + 1.0) - e.stefan_m(-10.0, WEEK - 1.0)) / 2
    assert h * rate == pytest.approx(a2 * 10.0 / 2, rel=1e-8)
    assert e.stefan_m(-10.0, 0.0) == 0.0


def test_neumann_s_lambda_solves_the_transcendental_equation_and_lies_just_below_stefan():
    for lam in (0.0, 0.01, 0.1, 0.17, 0.3, 0.5, 1.0, 2.0):
        exact = math.sqrt(math.pi) * lam * math.exp(lam**2) * math.erf(lam)
        assert e.neumann_series(lam) == pytest.approx(exact, rel=1e-14, abs=1e-300)
    for air in (-1.0, -5.0, -10.0, -20.0, -30.0):
        stefan = e.stefan_number(air)
        lam = e.neumann_lambda(stefan)
        beta = 1 / stefan
        assert beta * lam == pytest.approx(math.exp(-(lam**2)) / (math.sqrt(math.pi) * math.erf(lam)), rel=1e-13)
        # Small St: λ² ≈ St/2·(1 − St/3 + 7St²/45), so the edge is the root of
        # that bracket of Stefan's, short by St³'s order.
        ratio = e.neumann_m(air, WEEK) / e.stefan_m(air, WEEK)
        assert ratio == pytest.approx(math.sqrt(1 - stefan / 3 + 7 * stefan**2 / 45), abs=0.05 * stefan**3)
        assert ratio < 1
    # At −10 °C: St = 0.061, 29.3 cm, 1.0 % below Stefan's 29.6.
    assert round(e.stefan_number(-10.0), 3) == 0.061
    assert _cm(e.neumann_m(-10.0, WEEK)) == 29.3
    assert round(100 * (1 - e.neumann_m(-10.0, WEEK) / e.stefan_m(-10.0, WEEK)), 1) == 1.0
    # A bracket wider than 1 for a Stefan number past the series at 1.
    assert e.neumann_series(e.neumann_lambda(10.0)) == pytest.approx(10.0, rel=1e-14)


def test_the_closed_form_is_the_differential_equation_stepped_by_runge_kutta():
    ice = e.ICE
    for lake in (LAKE, SNOWY, e.Lake(air_c=-25.0, wind_w_m2_k=25.0), e.Lake(air_c=-2.0, wind_w_m2_k=10.0)):
        drive = 0.0 - lake.air_c
        resist = e.resistance(lake)

        def grow(_t: float, y: list[float], drive: float = drive, resist: float = resist) -> list[float]:
            return [drive / (y[0] / ice.conductivity_w_m_k + resist) / (ice.density_kg_m3 * ice.fusion_j_kg)]

        trace = rk4(grow, [0.0], 600.0, 2 * WEEK, sample_every=144)
        for t, h in zip(trace.t, trace.states[0], strict=True):
            assert e.thickness_m(lake, t) == pytest.approx(h, rel=1e-9, abs=1e-15)


def test_the_air_and_the_snow_slow_the_ice_as_the_page_says():
    # The air is worth 22.2 cm of ice at 10 W/(m²·K), 12.7 cm at the page's 17.5, 8.9 cm at 25.
    assert [_cm(e.cover_m(e.Lake(wind_w_m2_k=w))) for w in (10.0, 17.5, 25.0)] == [22.2, 12.7, 8.9]
    # After a week at −10 °C: 14.8, 19.6 and 22.1 cm; the ice's top at −6.1 °C at the page's wind.
    assert [_cm(e.thickness_m(e.Lake(wind_w_m2_k=w), WEEK)) for w in (10.0, 17.5, 25.0)] == [14.8, 19.6, 22.1]
    assert round(e.top_c(LAKE, e.thickness_m(LAKE, WEEK)), 1) == -6.1
    # The top starts at the water's 0 °C and goes towards the air's.
    assert e.top_c(LAKE, 0.0) == 0.0 and e.top_c(LAKE, 100.0) > LAKE.air_c
    # Settled snow, 0.23 W/(m·K): 5 cm of it are worth 48 cm of ice.
    assert round(e.snow_conductivity(e.SNOW_DENSITY_KG_M3), 2) == 0.23
    assert _cm(e.ICE_CONDUCTIVITY_W_M_K * e.SNOW_M / e.snow_conductivity(e.SNOW_DENSITY_KG_M3)) == 48.3
    # Under it the week makes 6.8 cm; the ice's top under the snow at −1.0 °C.
    assert _cm(e.thickness_m(SNOWY, WEEK)) == 6.8
    assert round(e.top_c(SNOWY, e.thickness_m(SNOWY, WEEK)), 1) == -1.0
    # Every lake below Stefan's, and closer to it the thicker the ice.
    for lake in (LAKE, SNOWY):
        shares = [e.thickness_m(lake, t) / e.stefan_m(lake.air_c, t) for t in (DAY, WEEK, 8 * WEEK)]
        assert all(s < 1 for s in shares) and shares == sorted(shares)


def test_only_the_degree_days_count_and_twice_as_long_is_not_twice_as_thick():
    # 70 degree-days, 19.6 cm, however they come.
    week = e.thickness_m(LAKE, WEEK)
    assert _cm(week) == 19.6
    assert e.thickness_m(e.Lake(air_c=-20.0), 3.5 * DAY) == pytest.approx(week, rel=1e-14)
    assert e.thickness_m(e.Lake(air_c=-5.0), 14 * DAY) == pytest.approx(week, rel=1e-14)
    # Two weeks at −10 °C: 31.1 cm, not twice 19.6 (39), and short of Stefan's 41.9.
    assert _cm(e.thickness_m(LAKE, 2 * WEEK)) == 31.1
    assert round(2 * 100 * week) == 39
    assert e.thickness_m(LAKE, 2 * WEEK) < 2 * week
    assert e.thickness_m(LAKE, 2 * WEEK) / week > math.sqrt(2)
    # Under 5 cm of snow the week makes about a third of the bare lake's ice.
    assert round(e.thickness_m(SNOWY, WEEK) / week, 1) == 0.3
    # The air's lowest heat transfer holds the week's ice to half of Stefan's: 14.83 cm against 29.64.
    low = e.thickness_m(e.Lake(wind_w_m2_k=e.WIND_MIN_W_M2_K), WEEK)
    assert round(100 * e.stefan_m(-10.0, WEEK), 2) == 29.64 and round(low / e.stefan_m(-10.0, WEEK), 2) == 0.50
    assert round(100 * week, 2) == 19.56


def test_the_rule_of_thumb_in_the_page_s_units():
    # 0.8 in/√(°F·day) is 2.73 cm/√(°C·day), 0.6 is 2.04: an inch 2.54 cm, a kelvin 1.8 °F.
    per_day = 100 * math.sqrt(DAY)
    assert round(per_day * e.rule_coefficient(0.0), 2) == 2.73
    assert round(per_day * e.rule_coefficient(e.SNOW_M), 2) == 2.04
    # Stefan's 3.54 is 30 % more than the windy lake's.
    assert round(e.stefan_coefficient() / e.rule_coefficient(0.0), 1) == 1.3
    # A week at −10 °C: 22.8 cm on a windy lake, 17.1 cm on a snowy one.
    assert _cm(e.rule_m(LAKE, WEEK)) == 22.8
    assert _cm(e.rule_m(SNOWY, WEEK)) == 17.1
    # The note's own example: 0.6 and 300 °F·days, 10.4 inches ("a 10-inch-thick sheet").
    snowy = e.rule_coefficient(e.SNOW_M) * math.sqrt(300 / 1.8 * DAY) / e.INCH_M
    assert round(snowy, 1) == 10.4


def test_the_slrg_s_thickness_before_opening_a_lake_is_the_page_s_line():
    # "eine Eisdicke von 10 bis 12 Zentimetern" (SRF, 7 January 2026, the SLRG's
    # recommendation): a line across the chart, nothing computed from it.
    assert (e.OPEN_LOW_M, e.OPEN_HIGH_M) == (0.10, 0.12)
    # The page states no load: Gold's formula is not in the engine.
    assert not any(hasattr(e, name) for name in ("load_kg", "needed_m", "GOLD_KG_CM2", "PERSON_KG"))


def test_the_figures_are_the_functions_at_the_frost_s_end():
    f = e.figures(LAKE)
    assert f.degree_days == 70.0
    assert f.thickness_m == e.thickness_m(LAKE, WEEK) and f.stefan_m == e.stefan_m(-10.0, WEEK)
    assert f.neumann_m == e.neumann_m(-10.0, WEEK) and f.rule_m == e.rule_m(LAKE, WEEK)
    assert round(f.stefan_cm_day, 2) == 3.54 and round(f.rule_cm_day, 2) == 2.73
    assert f.cover_m == e.cover_m(LAKE) and f.stefan_number == e.stefan_number(-10.0)
    # The deepest frost the page offers: −30 °C for sixty days in a strong wind, 1.42 m.
    deepest = e.Lake(air_c=-30.0, days=60.0, wind_w_m2_k=25.0)
    assert round(e.figures(deepest).thickness_m, 2) == 1.42


def test_the_engine_refuses_what_the_lake_cannot_be():
    for bad in (
        {"air_c": 0.0},
        {"air_c": -31.0},
        {"days": 0.5},
        {"days": 61.0},
        {"snow_m": -0.01},
        {"snow_m": 0.3},
        {"wind_w_m2_k": 5.0},
        {"wind_w_m2_k": 30.0},
    ):
        with pytest.raises(ValueError):
            e.Lake(**bad)
    with pytest.raises(ValueError):
        e.Ice(conductivity_w_m_k=0.0)
    with pytest.raises(ValueError, match="colder"):
        e.degrees_s(0.0, DAY)
    with pytest.raises(ValueError, match="naught"):
        e.degrees_s(-10.0, -1.0)
    with pytest.raises(ValueError):
        e.neumann_series(-0.1)
    with pytest.raises(ValueError):
        e.neumann_lambda(0.0)
    with pytest.raises(ValueError):
        e.neumann_m(-10.0, -1.0)
    with pytest.raises(ValueError):
        e.snow_conductivity(0.0)
    with pytest.raises(ValueError):
        e.top_c(LAKE, -0.01)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("ice")
    assert [r.key for r in results] == ["stefan", "neumann", "windy", "air", "snow"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The review's 34.12 mm/√(°C·d); the engine with its ice 34.124.
    assert by_key["stefan"].expected == 34.12 and round(by_key["stefan"].measured, 3) == 34.124
    # Neumann after the week: 29.35 cm.
    assert round(by_key["neumann"].measured, 2) == 29.35
    # −10 °C is 14 °F, 18 °F·days a day, 126 in the week: 0.8·√126 = 8.98 in, 22.81 cm.
    assert -10 * 1.8 + 32 == 14 and (32 - 14) * 7 == 126
    assert round(0.8 * math.sqrt(126), 2) == 8.98 and round(by_key["windy"].measured, 2) == 22.81
    # The air at 10 W/(m²·K): 14.83 cm; under the snow: 6.82 cm instead of 19.56.
    assert round(by_key["air"].measured, 2) == 14.83 and round(by_key["snow"].measured, 2) == 6.82
