"""The warm wind from the cold mountain: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: sinking air's 9.8 K a kilometre against the standing air's 6,
3.8 K gained; from 3000 m 26.3 °C, 11.3 K warmer, 17 % humidity, no rain; from the valley a cloud from 429 m, 5.6 K a
kilometre in it, −3.6 °C on the crest, 4.3 g/kg of rain, 25.7 °C, 10.7 K warmer, 21 %; never under 24.7 °C in between;
at 40 % humidity 19.1 °C against 26.3; Poisson's 0.7 K more; the sources' shares as their quotes have them; the two
shares adding up; a step against ten finer ones; the corners, the refusals and the checks' figures.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import foehn_figures, foehn_wind, lapse_rate

pytestmark = pytest.mark.unit

F = foehn_wind
VALLEY = F.Crossing()
ALOFT = F.Crossing(source_m=3000.0)


def one(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}"


def test_the_page_starts_with_steinackers_air_all_of_it_climbing():
    assert (VALLEY.source_m, VALLEY.crest_m, VALLEY.temp_c) == (0.0, 3000.0, 15.0)
    assert (VALLEY.lapse_k_km, VALLEY.humidity_pct) == (6.0, 80.0)
    # 15 °C at the ground, −3 °C at 3 km.
    assert F.source_c(ALOFT) == pytest.approx(-3.0, abs=1e-12)


def test_sinking_air_gains_3_8_k_a_kilometre_on_the_standing_air():
    assert one(1000 * lapse_rate.dry_lapse_k_m()) == "9.8" and one(1000 * lapse_rate.dry_lapse_k_m(), 2) == "9.77"
    assert one(1000 * lapse_rate.dry_lapse_k_m() - VALLEY.lapse_k_km) == "3.8"


def test_air_from_3000_m_arrives_at_26_3_c_without_any_rain():
    f = foehn_figures(ALOFT)
    assert one(f.lee_c) == "26.3" and one(f.warmer_k) == "11.3" and one(f.lee_humidity_pct, 0) == "17"
    assert f.cloud_base_m is None and f.rain_g_kg == 0 and f.rain_k == 0
    assert f.drawdown_k == pytest.approx(f.warmer_k, abs=1e-12)


def test_air_from_the_valley_rains_out_and_arrives_at_25_7_c():
    f = foehn_figures(VALLEY)
    assert f.cloud_base_m is not None and one(f.cloud_base_m, 0) == "429"
    base_c = F.lifted_c(VALLEY, f.cloud_base_m)
    assert one(1000 * (base_c - f.crest_c) / (3000 - f.cloud_base_m)) == "5.6"
    assert one(f.crest_c) == "-3.6" and one(f.rain_g_kg) == "4.3"
    assert one(f.lee_c) == "25.7" and one(f.warmer_k) == "10.7" and one(f.lee_humidity_pct, 0) == "21"
    assert f.drawdown_k == 0 and f.rain_k == f.warmer_k


def test_the_thermometer_hardly_tells_the_ways_apart():
    lee = [foehn_figures(F.Crossing(source_m=float(z))).lee_c for z in range(0, 3001, 10)]
    assert one(min(lee)) == "24.7" and one(max(lee)) == "26.3"


def test_dry_air_tells_them_apart():
    assert one(foehn_figures(F.Crossing(humidity_pct=40.0)).lee_c) == "19.1"
    assert one(foehn_figures(F.Crossing(source_m=3000.0, humidity_pct=40.0)).lee_c) == "26.3"


def test_the_two_shares_are_the_whole_warming():
    f = foehn_figures(F.Crossing(source_m=1800.0))
    assert f.drawdown_k > 0 and f.rain_k > 0
    assert f.drawdown_k + f.rain_k == pytest.approx(f.warmer_k, abs=1e-12)
    # The rain's share is the cloud's: summed over it, dry rate less saturated rate.
    c = F.Crossing(source_m=1800.0)
    assert f.cloud_base_m is not None
    n = 2000
    h = (3000 - f.cloud_base_m) / n
    heights = [f.cloud_base_m + (i + 0.5) * h for i in range(n)]
    kept = sum(
        lapse_rate.dry_lapse_k_m() - lapse_rate.moist_lapse_k_m(F.lifted_c(c, z), lapse_rate.pressure_pa(z))
        for z in heights
    )
    assert kept * h == pytest.approx(f.rain_k, rel=1e-6)


def test_air_that_never_saturates_comes_back_as_warm_as_it_went():
    f = foehn_figures(F.Crossing(crest_m=1000.0, humidity_pct=20.0))
    assert f.cloud_base_m is None and f.warmer_k == pytest.approx(0, abs=1e-12) and f.rain_k == 0


def test_poissons_formula_gives_0_7_k_more():
    lee = 270.15 * (lapse_rate.SEA_PA / lapse_rate.pressure_pa(3000.0)) ** 0.286 - 273.15
    assert one(lee) == "27.0" and one(lee - foehn_figures(ALOFT).lee_c) == "0.7"


def test_the_way_follows_the_figures():
    f = foehn_figures(VALLEY)
    assert F.air_at(VALLEY, 0.0).temp_c == 15.0 and not F.air_at(VALLEY, 0.1).cloudy
    crest, lee = F.air_at(VALLEY, 1.0), F.air_at(VALLEY, 2.0)
    assert crest.cloudy and crest.height_m == 3000.0 and crest.temp_c == f.crest_c
    assert lee.height_m == 0.0 and lee.temp_c == pytest.approx(f.lee_c, abs=1e-12) and not lee.cloudy
    # Drawn from the crest's height the air does not climb at all.
    assert F.air_at(ALOFT, 0.0) == F.air_at(ALOFT, 1.0)
    # Saturated from the start, the cloud begins where the air sets out.
    assert foehn_figures(F.Crossing(source_m=500.0, humidity_pct=100.0)).cloud_base_m == 500.0


def test_a_step_against_ten_finer(monkeypatch: pytest.MonkeyPatch):
    coarse = F.lifted_c(VALLEY, 3000.0)
    monkeypatch.setattr(F, "STEP_M", 2.5)
    assert abs(coarse - F.lifted_c(VALLEY, 3000.0)) < 1e-6


def test_every_corner_is_finite_and_never_colder_than_before():
    ends = (F.CREST_RANGE, F.TEMP_RANGE, F.LAPSE_RANGE, F.HUMIDITY_RANGE)
    for crest, temp, lapse, humidity in itertools.product(*ends):
        for share in (0.0, 0.5, 1.0):
            f = foehn_figures(F.Crossing(share * crest, crest, temp, lapse, humidity))
            assert math.isfinite(f.lee_c) and f.warmer_k > -1e-9 and f.rain_k >= 0 and f.rain_g_kg >= 0
            assert 0 < f.lee_humidity_pct <= 100


def test_the_refusals():
    with pytest.raises(ValueError, match="500 to 5000 m"):
        F.Crossing(crest_m=400.0)
    for source in (-1.0, 3001.0, math.nan):
        with pytest.raises(ValueError, match="between the valley and the crest"):
            F.Crossing(source_m=source)
    with pytest.raises(ValueError, match="−20 to 35 °C"):
        F.Crossing(temp_c=36.0)
    with pytest.raises(ValueError, match="0 to 9 K a kilometre"):
        F.Crossing(lapse_k_km=9.5)
    with pytest.raises(ValueError, match="5 to 100 %"):
        F.Crossing(humidity_pct=0.0)
    with pytest.raises(ValueError, match="naught at the source to two"):
        F.air_at(VALLEY, -0.1)


#: What the page reports of others' föhns, as they wrote it.
_JANSING = (
    "adiabatic descent constitutes the most important process for the majority (57%) of air parcels arriving within the "
    "six Foehn valleys. Nonetheless, upstream latent heating in clouds is more important for a considerable number (35%) "
    "of air parcels."  # L. Jansing, M. Sprenger, EGU22-1483, doi:10.5194/egusphere-egu22-1483
)
_ELVIDGE = (
    "Mechanical mixing is also important, providing over 20% of the total warming in 7 out of 15 cases and being the "
    "dominant mechanism in 3 cases."  # A. D. Elvidge, I. A. Renfrew, BAMS 97, 455 (2016)
)
_MILTENBERGER = "The majority of air parcels stem from upstream altitudes above 1.8 km"  # doi:10.1002/qj.2816, the föhn without rain


def test_the_sources_shares_are_quoted_as_they_stand():
    assert "57%" in _JANSING and "35%" in _JANSING and "six Foehn valleys" in _JANSING
    assert "15 cases" in _ELVIDGE and "in 3 cases" in _ELVIDGE
    assert "above 1.8 km" in _MILTENBERGER


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("foehn")}
    assert list(found) == ["aloft", "poisson", "kilometre", "cloud", "rain", "humidity"]
    assert [r.derived for r in found.values()] == [False, True, False, False, True, False]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert set(r.setting) == {"source_m", "crest_m", "temp_c", "lapse_k_km", "humidity_pct"}
    assert found["aloft"].expected == 12.0 and one(found["aloft"].measured) == "11.3"
    assert one(found["poisson"].expected) == "12.0" and one(found["poisson"].expected + 288.15, 2) == "300.16"
    assert one(lapse_rate.pressure_pa(3000.0) / 100) == "701.1"
    assert one(found["kilometre"].expected) == "3.8" and one(found["kilometre"].measured, 2) == "3.77"
    assert found["cloud"].expected == 6.0 and one(found["cloud"].measured) == "5.6"
    assert one(found["rain"].expected, 2) == "10.70" and one(found["rain"].measured, 2) == "10.68"
    assert one(found["rain"].expected * 1003.5 / 2501, 2) == "4.29"
    assert one(found["humidity"].measured) == "16.6"
