"""The warm front: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import front as front_checks
from staunlabor.domain.experiments import front_parcel_c
from staunlabor.domain.experiments import warm_front as w

pytestmark = pytest.mark.unit

WEATHER = w.Front()
TANK = w.Front(depth_m=w.TANK_M)


def _density(celsius: float) -> float:
    """Dry air at one pressure, ``p/(R·T)``: a second way to the buoyancy."""
    return 101325.0 / (287.05 * (celsius + 273.15))


def test_the_page_s_air_and_its_two_depths():
    assert (WEATHER.depth_m, WEATHER.warm_c, WEATHER.contrast_k, WEATHER.dew_c) == (2000.0, 20.0, 8.0, 15.0)
    assert dict(w.SCALES) == {"tank": 0.5, "weather": 2000.0}
    # Standard gravity, 9.80665 m/s², and the Magnus coefficients the Lawrence case states.
    assert w.G == 9.80665
    assert (front_checks._MAGNUS_B, front_checks._MAGNUS_C) == (17.625, 243.04)
    # 8 K colder: 12 °C, the mean 289.15 K.
    assert w.cold_c(WEATHER) == 12.0 and w.mean_k(WEATHER) == pytest.approx(289.15, abs=1e-12)
    # The tank is four depths long: 8 km in the weather, 2 m at the museum's scale.
    assert w.LENGTH_DEPTHS == 4.0
    assert 2 * w.half_length_m(WEATHER) == 8000.0 and 2 * w.half_length_m(TANK) == 2.0
    # A real warm front climbs 1 in 200 (left out, said).
    assert round(1 / w.WARM_FRONT_SLOPE, 9) == 200.0


def test_the_buoyancy_is_the_densities_difference_over_their_mean():
    for front in (WEATHER, w.Front(warm_c=0.0, contrast_k=20.0, dew_c=-5.0), w.Front(warm_c=35.0, contrast_k=0.5)):
        cold, warm = _density(w.cold_c(front)), _density(front.warm_c)
        by_density = 9.80665 * (cold - warm) / ((cold + warm) / 2)
        assert w.reduced_gravity_m_s2(front) == pytest.approx(by_density, rel=1e-12)
    # 8 K on 289.15 K: g′ = 0.271 m/s².
    assert round(w.reduced_gravity_m_s2(WEATHER), 3) == 0.271


def test_the_speed_the_page_states():
    # Benjamin's ½: 11.65 m/s, 41.9 km/h; to the wall 343 s, 5.7 min.
    assert w.FROUDE == 0.5
    u = w.front_speed_m_s(WEATHER)
    assert u == pytest.approx(0.5 * math.sqrt(w.reduced_gravity_m_s2(WEATHER) * 2000.0), rel=1e-15)
    assert round(u, 2) == 11.65 and round(u * 3.6, 1) == 41.9
    assert round(w.wall_s(WEATHER)) == 343 and round(w.wall_s(WEATHER) / 60, 1) == 5.7
    # The tank of 50 cm: 18 cm/s, the wall after 5.4 s.
    assert round(w.front_speed_m_s(TANK) * 100) == 18 and round(w.wall_s(TANK), 1) == 5.4
    # Four times as deep, twice as fast; the speed as the square root of ΔT.
    deep = w.Front(depth_m=8000.0 / 2)
    assert w.front_speed_m_s(deep) / w.front_speed_m_s(w.Front(depth_m=1000.0)) == pytest.approx(2.0, rel=1e-12)
    assert w.front_speed_m_s(TANK) / w.front_speed_m_s(w.Front(depth_m=0.125)) == pytest.approx(2.0, rel=1e-12)
    # A minute after the gate went up: 698.8 m.
    assert round(w.front_m(WEATHER, 60.0), 1) == 698.8


def test_the_front_runs_steadily_to_the_wall_and_stops_there():
    for front in (WEATHER, TANK):
        end = w.wall_s(front)
        assert w.front_m(front, 0.0) == 0.0
        assert w.front_m(front, end / 2) == pytest.approx(w.half_length_m(front) / 2, rel=1e-12)
        assert w.front_m(front, end) == pytest.approx(w.half_length_m(front), rel=1e-12)
        assert w.front_m(front, 3 * end) == w.half_length_m(front)
        places = [w.front_m(front, end * k / 10) for k in range(11)]
        assert all(a < b for a, b in itertools.pairwise(places))


def test_the_lifted_air_cools_and_its_dew_point_falls():
    # Γ_d = g/c_p = 9.77 K/km; the dew point 1.8 K/km.
    assert w.C_P_DRY_J_KG_K == 1003.5 and w.DEW_LAPSE_K_M == 0.0018
    assert round(w.dry_lapse_k_m() * 1000, 2) == 9.77
    # 125.4 m for each kelvin between temperature and dew point.
    per_k = w.cloud_base_m(20.0, 19.0)
    assert round(per_k, 1) == 125.4 and per_k == pytest.approx(1 / (w.dry_lapse_k_m() - 0.0018), rel=1e-12)
    # The base is where the lifted air's temperature meets its dew point.
    base = w.cloud_base_m(WEATHER.warm_c, WEATHER.dew_c)
    temperature, dew = front_parcel_c(WEATHER, base)
    assert temperature == pytest.approx(dew, abs=1e-12)
    below, above = front_parcel_c(WEATHER, base - 1), front_parcel_c(WEATHER, base + 1)
    assert below[0] > below[1] and above[0] < above[1]
    assert front_parcel_c(WEATHER, 0.0) == (20.0, 15.0)


def test_the_cloud_the_page_states():
    # 20 °C and a dew point of 15 °C: the base at 627 m, under the cold air's top at 1000 m: a cloud.
    f = w.figures(WEATHER)
    assert round(f.cloud_base_m) == 627 and f.lift_m == 1000.0 and f.clouds
    # A dew point of 12 °C: 1003 m, just above: no cloud.
    dry = w.Front(dew_c=12.0)
    assert round(w.cloud_base_m(20.0, 12.0)) == 1003 and not w.clouds(dry)
    # A cloud while the spread is below 7.97 K at 2 km.
    threshold = 1000.0 * (w.dry_lapse_k_m() - w.DEW_LAPSE_K_M)
    assert round(threshold, 2) == 7.97
    assert w.clouds(w.Front(dew_c=20.0 - threshold + 1e-9)) and not w.clouds(w.Front(dew_c=20.0 - threshold - 1e-9))
    # The tank lifts by 25 cm, cooling the air by 0.0024 K: never a cloud.
    assert w.lift_m(TANK) == 0.25 and round(w.dry_lapse_k_m() * 0.25, 4) == 0.0024
    assert not w.clouds(TANK) and not w.clouds(w.Front(depth_m=w.TANK_M, dew_c=19.99))


def test_the_figures_hold_together():
    front = w.Front(depth_m=750.0, warm_c=28.0, contrast_k=3.5, dew_c=21.0)
    f = w.figures(front)
    assert f.cold_c == 24.5 and f.lift_m == 375.0 and f.half_length_m == 1500.0
    assert f.speed_m_s == w.front_speed_m_s(front) and f.wall_s == pytest.approx(1500.0 / f.speed_m_s, rel=1e-15)
    assert f.cloud_base_m == w.cloud_base_m(28.0, 21.0) and f.clouds == (f.cloud_base_m < 375.0)


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in (
        {"depth_m": 0.05},
        {"depth_m": 6000.0},
        {"warm_c": -1.0},
        {"warm_c": 36.0},
        {"contrast_k": 0.4},
        {"contrast_k": 21.0},
        {"dew_c": 20.5},
        {"dew_c": -0.5},
    ):
        with pytest.raises(ValueError):
            w.Front(**bad)
    with pytest.raises(ValueError, match="from the gate"):
        w.front_m(WEATHER, -1.0)
    with pytest.raises(ValueError, match="dew point"):
        w.cloud_base_m(10.0, 11.0)
    with pytest.raises(ValueError, match="height"):
        w.parcel_c(WEATHER, -1.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("front")
    assert [r.key for r in results] == ["froude", "minute", "lapse", "espy", "lawrence"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: ½ exactly; 698.8 m a minute in.
    assert by_key["froude"].deviation < 1e-12
    assert round(by_key["minute"].measured, 1) == 698.8
    # 9.772 K/km against 9.8, 0.28 % below.
    assert round(by_key["lapse"].measured, 3) == 9.772 and round(100 * by_key["lapse"].deviation, 2) == 0.28
    # 125.43 m/K against Espy's 125, 0.35 %; 501.7 m for a spread of 4 K.
    assert round(by_key["espy"].measured, 2) == 125.43 and round(100 * by_key["espy"].deviation, 2) == 0.35
    assert round(w.cloud_base_m(20.0, 16.0), 1) == 501.7
    # Lawrence's parcel: 15 °C at 80 %, its dew point 11.58 °C; 429.30 m against his 429.3 m,
    # Espy's 125 m/K saying 427.8 m.
    dew = float(by_key["lawrence"].setting["dew_c"])
    assert round(dew, 2) == 11.58
    assert round(by_key["lawrence"].measured, 2) == 429.30
    assert round(125 * (15.0 - dew), 1) == 427.8
