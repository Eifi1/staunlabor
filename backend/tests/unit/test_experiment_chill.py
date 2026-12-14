"""The felt temperature: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import wind_chill as w

pytestmark = pytest.mark.unit

AIRS = [float(t) for t in range(-50, 11, 5)]
WINDS = [4.8, 5.0, 10.0, 20.0, 30.0, 40.0, 50.0, 60.0, 80.0, 100.0]


def _nws_f(t_f: float, v_mph: float) -> float:
    x = v_mph**0.16
    return 35.74 + 0.6215 * t_f - 35.75 * x + 0.4275 * t_f * x


def test_the_index_is_the_published_formula_at_the_published_points():
    # −5 °C and 30 km/h: −13.0 (Bluestein and Osczevski's table, Environment Canada's −13).
    assert round(w.wind_chill_c(-5.0, 30.0), 1) == -13.0 and w.reported(w.wind_chill_c(-5.0, 30.0)) == -13
    # −20 °C: −24 at 5 km/h, −33 at 30 km/h (−32.6 unrounded); −15 °C and 20 km/h −24; −30 °C and 40 km/h −48.
    assert w.reported(w.wind_chill_c(-20.0, 5.0)) == -24 and round(w.wind_chill_c(-20.0, 5.0), 1) == -24.3
    assert round(w.wind_chill_c(-20.0, 30.0), 1) == -32.6 and w.reported(w.wind_chill_c(-20.0, 30.0)) == -33
    assert w.reported(w.wind_chill_c(-15.0, 20.0)) == -24 and w.reported(w.wind_chill_c(-30.0, 40.0)) == -48
    # The table's warm and calm corner, 10 °C and 10 km/h: 8.6; its coldest and windiest, −50 °C and 60 km/h: −78.0.
    assert round(w.wind_chill_c(10.0, 10.0), 1) == 8.6 and round(w.wind_chill_c(-50.0, 60.0), 1) == -78.0
    # Environment Canada's chart, row 30 km/h, 0 to −50 °C, rounded alike but
    # at −30 °C: the formula's −45.6 is −46 there, the chart says −45.
    row = [w.reported(w.wind_chill_c(t, 30.0)) for t in range(0, -55, -5)]
    canada = [-6, -13, -20, -26, -33, -39, -45, -52, -59, -65, -72]
    assert [i for i, (a, b) in enumerate(zip(row, canada, strict=True)) if a != b] == [6]
    assert round(w.wind_chill_c(-30.0, 30.0), 1) == -45.6 and row[6] == -46


def test_the_metric_and_the_american_formulas_are_one_fit_in_two_units():
    # The National Weather Service's 0 °F and 15 mph: −19 °F, the metric formula −19.45 °F.
    assert round(_nws_f(0.0, 15.0)) == -19 and round(_nws_f(0.0, 15.0), 2) == -19.40
    metric = w.wind_chill_c(-32 / 1.8, 15 * 1.609344) * 1.8 + 32
    assert round(metric, 2) == -19.45 and round(metric) == -19
    # Across the page's range the two never part by more than 0.11 °F.
    most = max(
        abs(w.wind_chill_c(t, v) * 1.8 + 32 - _nws_f(t * 1.8 + 32, v / 1.609344))
        for t, v in itertools.product(AIRS, WINDS)
    )
    assert 0.1 < most < 0.11


def test_the_index_is_a_straight_line_in_the_air_and_flattens_with_the_wind():
    # At 30 km/h each degree of air is 1.30 felt degrees.
    assert round(w.WCT_AIR + w.WCT_BOTH * 30.0**w.WCT_POWER, 2) == 1.30
    for v in WINDS:
        drops = [w.wind_chill_c(t, v) - w.wind_chill_c(t - 5, v) for t in AIRS[1:]]
        assert max(drops) - min(drops) < 1e-12
    # At −5 °C: from 5 to 10 km/h 2.0 °C colder, from 30 to 60 km/h only 2.7 °C.
    assert round(w.wind_chill_c(-5.0, 5.0) - w.wind_chill_c(-5.0, 10.0), 1) == 2.0
    assert round(w.wind_chill_c(-5.0, 30.0) - w.wind_chill_c(-5.0, 60.0), 1) == 2.7
    for t in AIRS:
        felt = [w.wind_chill_c(t, v) for v in WINDS]
        assert all(b < a for a, b in itertools.pairwise(felt)), t
    # Colder than the air wherever the index is defined, at 10 °C and 4.8 km/h
    # too (9.8 °C): felt above 0 °C, the air is above 0 °C.
    assert all(w.wind_chill_c(t, v) < t for t in AIRS for v in WINDS)
    assert round(w.wind_chill_c(10.0, 4.8), 1) == 9.8


def test_the_bands_of_risk_and_the_minutes_to_freezing():
    assert w.risk(-12.997) == "moderate" and w.risk(-32.6) == "high" and w.risk(-47.51) == "severe"
    assert [w.risk(f) for f in (0.49, -9.5, -9.51, -27.5, -27.51, -39.51, -47.51, -54.51)] == [
        "low",
        "low",
        "moderate",
        "moderate",
        "high",
        "very_high",
        "severe",
        "extreme",
    ]
    assert w.risk(0.5) == "none" and w.risk(9.8) == "none"
    assert w.freeze_minutes("high") == (10.0, 30.0) and w.freeze_minutes("very_high") == (5.0, 10.0)
    assert w.freeze_minutes("severe") == (2.0, 5.0) and w.freeze_minutes("extreme") == (0.0, 2.0)
    assert w.freeze_minutes("moderate") is None and w.freeze_minutes("none") is None
    # −20 °C and 30 km/h: high, 10 to 30 minutes.
    assert w.freeze_minutes(w.risk(w.wind_chill_c(-20.0, 30.0))) == (10.0, 30.0)


def test_the_beaufort_forces():
    assert [w.beaufort(v) for v in (0.0, 0.9, 1.0, 5.0, 6.0, 30.0, 49.0, 50.0, 100.0, 118.0)] == [
        0,
        0,
        1,
        1,
        2,
        5,
        6,
        7,
        10,
        12,
    ]
    # The page's slider from 5 to 100 km/h: force 1 to 10.
    assert w.beaufort(w.CALMEST_WIND_KMH) == 1 and w.beaufort(w.STRONGEST_WIND_KMH) == 10


def test_the_air_and_the_cylinder():
    # Engineering ToolBox's air at 0 °C: Pr = μ·c_p/k = 0.711, ν 13.49 mm²/s, k 24.35 mW/(m·K).
    assert round(w.AIR_PR, 3) == 0.711 and w.AIR_NU_M2_S * 1e6 == 13.49 and w.AIR_K_W_MK * 1e3 == 24.35
    # The face: 18 cm, 38 °C inside, 0.091 m²·K/W, 1.34 m/s, two thirds of the wind, ε 0.98; forty steps.
    assert (w.FACE_DIAMETER_M, w.CORE_C, w.TISSUE_M2K_W, w.WALK_M_S) == (0.18, 38.0, 0.091, 1.34)
    assert w.FACE_SHARE == 2 / 3 and w.SKIN_EMISSIVITY == 0.98 and w.STEPS == 40
    # The walker alone: 1.34 m/s, Re 17 880; at 30 km/h 6.90 m/s, Re 92 010.
    assert round(w.reynolds(w.WALK_M_S)) == 17880
    assert round(w.face_wind_m_s(30.0), 2) == 6.90 and round(w.reynolds(w.face_wind_m_s(30.0)), -1) == 92010
    # Churchill and Bernstein: h_c 10.1 W/(m²·K) walking, 27.6 at 30 km/h.
    assert round(w.convection_w_m2k(w.WALK_M_S), 1) == 10.1
    assert round(w.convection_w_m2k(w.face_wind_m_s(30.0)), 1) == 27.6
    # The correlation's laminar term alone grows with √Re; the whole with more.
    lo, hi = w.reynolds(w.WALK_M_S), w.reynolds(w.face_wind_m_s(30.0))
    growth = math.log(w.nusselt(hi) / w.nusselt(lo)) / math.log(hi / lo)
    assert 0.6 < growth < 0.65
    # Radiation, linearised exactly: εσ(T_s⁴ − T_a⁴) = h_r·(T_s − T_a).
    s, a = 6.0 + w.ZERO_C, -5.0 + w.ZERO_C
    exact = w.SKIN_EMISSIVITY * w.SIGMA * (s**4 - a**4)
    assert exact == pytest.approx(w.radiation_w_m2k(6.0, -5.0) * 11.0, rel=1e-12)


def test_the_face_in_the_page_s_weather():
    face = w.face(-5.0, 30.0)
    # The skin 6.0 °C, 352 W/m², h_r 4.6 W/(m²·K); the model's felt temperature −18.7 °C.
    assert round(face.skin_c, 1) == 6.0 and round(face.loss_w_m2) == 352
    assert round(face.radiation_w_m2k, 1) == 4.6
    assert round(face.felt_c, 1) == -18.7
    # The heat balances: through the tissue, out by convection and radiation,
    # and the same out into still air at the felt temperature.
    assert (w.CORE_C - face.skin_c) / w.TISSUE_M2K_W == pytest.approx(face.loss_w_m2, rel=1e-12)
    out = (face.convection_w_m2k + face.radiation_w_m2k) * (face.skin_c - (-5.0))
    assert out == pytest.approx(face.loss_w_m2, rel=1e-12)
    still = (w.convection_w_m2k(w.WALK_M_S) + w.radiation_w_m2k(face.skin_c, face.felt_c)) * (face.skin_c - face.felt_c)
    assert still == pytest.approx(face.loss_w_m2, rel=1e-12)


def test_the_model_agrees_with_the_index_in_shape_and_runs_colder_with_the_wind():
    # No wind at all: the walker's own breeze is the still air, the felt temperature the air's.
    for t in AIRS:
        assert w.face(t, 0.0).felt_c == pytest.approx(t, abs=1e-12)
    # At −5 °C: 1.8 °C colder than the index at 5 km/h, 5.7 °C at 30 km/h.
    assert round(w.wind_chill_c(-5.0, 5.0) - w.face(-5.0, 5.0).felt_c, 1) == 1.8
    assert round(w.wind_chill_c(-5.0, 30.0) - w.face(-5.0, 30.0).felt_c, 1) == 5.7
    for t in AIRS:
        gaps = [w.wind_chill_c(t, v) - w.face(t, v).felt_c for v in WINDS]
        assert all(g > 0 for g in gaps) and all(b > a for a, b in itertools.pairwise(gaps[1:])), t
        model = [w.face(t, v).felt_c for v in WINDS]
        assert all(b < a for a, b in itertools.pairwise(model)), t
    # Colder air, colder felt, as in the index.
    for v in WINDS:
        assert all(w.face(t, v).felt_c > w.face(t - 5, v).felt_c for t in AIRS[1:])
    # The skin is never colder than the air.
    assert all(w.face(t, v).skin_c > t for t, v in itertools.product(AIRS, WINDS))


def test_the_tissue_limits_the_loss_however_strong_the_wind():
    # At −5 °C at most (38 + 5)/0.091 = 473 W/m², felt −39.8 °C in an endless wind.
    assert round(w.most_loss_w_m2(-5.0)) == 473 and round(w.limit_felt_c(-5.0), 1) == -39.8
    for t in AIRS:
        assert all(w.face(t, v).loss_w_m2 < w.most_loss_w_m2(t) for v in WINDS)
        assert all(w.face(t, v).felt_c > w.limit_felt_c(t) for v in WINDS)


def test_the_sun_of_the_weather_service_in_kelvin():
    # Bright sunshine may raise the index by 10 to 18 °F: 5.6 to 10 K.
    assert round(10 * 5 / 9, 1) == 5.6 and round(18 * 5 / 9, 1) == 10.0


def test_the_figures_hold_together():
    f = w.figures(w.Chill())
    assert f.felt_c == w.wind_chill_c(-5.0, 30.0) and f.reported_c == -13 and f.risk == "moderate"
    assert f.beaufort == 5 and f.face == w.face(-5.0, 30.0)
    assert f.most_loss_w_m2 == w.most_loss_w_m2(-5.0) and f.limit_felt_c == w.limit_felt_c(-5.0)


def test_the_engine_refuses_what_the_index_does_not_define():
    assert w.in_range(10.0, 4.8) and not w.in_range(10.01, 30.0) and not w.in_range(-5.0, 4.79)
    with pytest.raises(ValueError, match="10 °C"):
        w.wind_chill_c(10.5, 30.0)
    with pytest.raises(ValueError, match=r"4\.8 km/h"):
        w.wind_chill_c(-5.0, 4.0)
    with pytest.raises(ValueError, match="finite"):
        w.wind_chill_c(math.nan, 30.0)
    with pytest.raises(ValueError, match="naught"):
        w.beaufort(-1.0)
    with pytest.raises(ValueError, match="naught"):
        w.face_wind_m_s(-1.0)
    with pytest.raises(ValueError, match=r"0\.2"):
        w.nusselt(0.1)
    with pytest.raises(ValueError, match="−50 to 10 °C"):
        w.face(-60.0, 30.0)
    with pytest.raises(ValueError, match="−50 to 10 °C"):
        w.limit_felt_c(20.0)
    with pytest.raises(ValueError, match="air"):
        w.Chill(air_c=11.0)
    with pytest.raises(ValueError, match="wind"):
        w.Chill(wind_kmh=4.0)
    with pytest.raises(ValueError, match="wind"):
        w.Chill(wind_kmh=101.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("chill")
    assert [r.key for r in results] == ["chart", "edge", "canada", "nws", "cylinder", "face"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # −13.0 printed, −12.997 computed; 8.6 printed, 8.632; −33 printed, −32.57.
    assert round(by_key["chart"].measured, 3) == -12.997
    assert round(by_key["edge"].measured, 3) == 8.632
    assert round(by_key["canada"].measured, 2) == -32.57
    # The two fits 0.05 °F apart at 0 °F and 15 mph.
    assert round(by_key["nws"].measured - by_key["nws"].expected, 2) == -0.05
    # Nu = 203.9 at 30 km/h, h_c = Nu·k/D.
    assert round(by_key["cylinder"].measured, 1) == 203.9
    assert by_key["cylinder"].measured * w.AIR_K_W_MK / w.FACE_DIAMETER_M == pytest.approx(
        w.convection_w_m2k(w.face_wind_m_s(30.0)), rel=1e-15
    )
    # The face's −18.67 °C, by halving.
    assert round(by_key["face"].expected, 2) == -18.67
    assert by_key["face"].derived and not any(by_key[k].derived for k in ("chart", "edge", "canada", "nws", "cylinder"))
