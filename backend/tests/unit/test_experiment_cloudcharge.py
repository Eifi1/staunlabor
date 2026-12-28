"""How a cloud charges itself: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the fall, the touches, the charge they part, the first flash and those after it, what other
sizes, numbers and temperatures do, the charges by height, and the pull of the field on the soft hail; that no charge is made or lost; where the
field is greatest; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cloudcharge_figures as figures
from staunlabor.domain.experiments import thundercloud_charging as engine
from staunlabor.domain.experiments.thundercloud_charging import EPS0, FLASH_V_M, RADIUS_M, ZONE_M, Setup, moment

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cloudcharge"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: J. and N. Mason 2003, abstract: a cell of 2 km gives "a succession of lightning flashes at about 30 s intervals".
MASON_INTERVAL_S = 30
PAGE = Setup()
AREA_M2 = math.pi * RADIUS_M**2
CORNERS = [
    Setup(*corner)
    for corner in itertools.product(
        engine.TEMP_C, engine.CHARGE_FC, engine.SIZE_MM, engine.GRAUPEL_M3, engine.CRYSTALS_L
    )
]


def first_min(**change: float) -> float | None:
    flashes = figures(Setup(**change)).flashes
    return flashes[0].t_s / 60 if flashes else None


def test_soft_hail_falls_past_the_crystals_and_is_touched_every_other_second():
    shown = figures(PAGE)
    assert shown.fall_m_s == pytest.approx(6.3, abs=0.05)
    assert 1 / shown.touches_s == pytest.approx(2.2, abs=0.05)
    assert shown.parted_c_km3_min == pytest.approx(0.27, abs=0.005)
    assert shown.graupel_g_m3 == pytest.approx(2.8, abs=0.05)
    # 20 fC in electrons.
    assert round(20e-15 / 1.602e-19, -3) == 125_000


def test_the_first_flash_comes_after_a_quarter_of_an_hour_and_then_one_every_six_minutes():
    shown = figures(PAGE)
    assert shown.flashes[0].t_s / 60 == pytest.approx(15.0, abs=0.05)
    assert len(shown.flashes) == 8
    assert shown.interval_s is not None and shown.interval_s / 60 == pytest.approx(6.1, abs=0.05)
    assert shown.flashes[0].charge_c == pytest.approx(6.6, abs=0.05)
    assert shown.parted_c == pytest.approx(16.5, abs=0.05)


def test_most_of_what_the_touches_parted_stands_apart_and_some_is_still_mixed():
    shown = figures(PAGE)
    made = shown.parted_c_km3_min * AREA_M2 * ZONE_M / 1e9 * shown.flashes[0].t_s / 60
    assert made == pytest.approx(18.9, abs=0.05)
    assert shown.parted_c is not None
    assert made - shown.parted_c == pytest.approx(2.4, abs=0.1)


def test_more_ice_and_bigger_hail_bring_the_flash_sooner():
    assert first_min(crystals_l=50.0) == pytest.approx(31.4, abs=0.05)
    assert first_min(graupel_m3=1000.0) == pytest.approx(7.1, abs=0.06)
    assert first_min(size_mm=2.0) == pytest.approx(43.5, abs=0.05)
    assert first_min(size_mm=4.0) == pytest.approx(7.0, abs=0.05)
    assert first_min(size_mm=1.5) is None
    assert first_min(charge_fc=33.0) == pytest.approx(8.7, abs=0.05)


def test_the_temperature_sets_the_sign_and_at_minus_fifteen_nothing_happens():
    cold, turning, warm = (figures(Setup(temp_c=t)) for t in (-20.0, -15.0, -10.0))
    assert (cold.graupel_fc, turning.graupel_fc, warm.graupel_fc) == (-20, 0, 20)
    assert not turning.flashes and all(p.kv_m == 0 for p in turning.course)
    assert [f.t_s for f in warm.flashes] == [f.t_s for f in cold.flashes]
    assert [p.kv_m for p in warm.course] == [-p.kv_m for p in cold.course]
    assert figures(Setup(temp_c=-17.0)).graupel_fc == pytest.approx(-8)
    assert first_min(temp_c=-17.0) == pytest.approx(39.6, abs=0.05)


def test_the_layer_spans_the_ten_degrees_where_storms_charge():
    # NWS: -15 to -25 °C; 6.5 °C a kilometre in the standard atmosphere.
    assert round(10 / 6.5 * 1000, -2) == ZONE_M


def test_the_air_is_that_of_the_standard_atmosphere_at_six_kilometres():
    cold = 288.15 - 0.0065 * 6000
    assert 1.225 * (cold / 288.15) ** 4.2559 == pytest.approx(engine.AIR_KG_M3, abs=0.005)


def test_at_first_the_parted_charge_grows_with_the_square_of_the_time():
    shown = figures(PAGE)
    crossing = ZONE_M / shown.fall_m_s
    assert crossing / 60 == pytest.approx(4.0, abs=0.05)
    per_m3_s = shown.parted_c_km3_min / 1e9 / 60
    step = engine.SLICE_M / shown.fall_m_s
    for steps in (20, 40, 59):
        t = steps * step
        by_hand = per_m3_s * shown.fall_m_s * t**2 / 2 * AREA_M2
        assert moment(PAGE, shown, t * (1 + 1e-12)).parted_c == pytest.approx(by_hand, rel=1e-6)


@pytest.mark.parametrize("setup", [PAGE, Setup(temp_c=-8.0, size_mm=5.0), Setup(crystals_l=200.0, graupel_m3=1000.0)])
@pytest.mark.parametrize("t_s", [100.0, 900.0, 2000.0, 3600.0])
def test_the_cloud_as_a_whole_stays_neutral(setup: Setup, t_s: float):
    bands = moment(setup, figures(setup), t_s).bands
    whole = sum(b.graupel + b.crystals for b in bands)
    assert abs(whole) < 1e-9 * sum(abs(b.graupel) for b in bands)


def test_at_the_first_flash_the_layer_is_negative_and_all_above_it_positive():
    shown = figures(PAGE)
    now = moment(PAGE, shown, shown.flashes[0].t_s)
    assert now.kv_m == pytest.approx(186)
    nets = [b.graupel + b.crystals for b in now.bands]
    assert all(net < 0 for net in nets[:6]) and all(net > 0 for net in nets[6:])
    assert now.bands[0].graupel == pytest.approx(-4.0, abs=0.05)
    assert now.bands[6].crystals == pytest.approx(1.1, abs=0.05)


def test_the_field_is_greatest_at_the_edge_of_the_layer():
    shown = figures(PAGE)
    bands = moment(PAGE, shown, shown.flashes[0].t_s).bands

    def field(level_m: float) -> float:
        total = 0.0
        for band in bands:
            charge = 1e-9 * (band.graupel + band.crystals) * 250
            away = band.height_m - level_m
            total += math.copysign(charge / (2 * EPS0) * (1 - abs(away) / math.hypot(away, RADIUS_M)), away * charge)
        return abs(total)

    levels = [250.0 * i for i in range(1, 20)]
    assert max(levels, key=field) == ZONE_M
    assert field(ZONE_M) == pytest.approx(FLASH_V_M, rel=0.03)


def test_the_field_pulls_on_the_hail_far_less_than_its_weight():
    shown = figures(PAGE)
    charge = 20e-15 * shown.touches_s * shown.flashes[0].t_s
    assert charge * 1e12 == pytest.approx(8.0, abs=0.05)
    weight = 400 * math.pi / 6 * 0.003**3 * 9.81
    assert charge * FLASH_V_M / weight == pytest.approx(0.027, abs=0.001)


@pytest.mark.parametrize("setup", CORNERS)
def test_every_corner_of_the_sliders_gives_an_hour(setup: Setup):
    shown = figures(setup)
    assert all(abs(p.kv_m) <= FLASH_V_M / 1000 + 1e-9 for p in shown.course)
    assert shown.course[-1].t_s >= engine.WATCH_S
    assert all(a.t_s <= b.t_s for a, b in itertools.pairwise(shown.course))
    # Never more flashes than one in a step: the field cannot climb back within one.
    assert shown.interval_s is None or shown.interval_s > 20
    end = moment(setup, shown, engine.WATCH_S)
    assert end.flashes == len(shown.flashes) and end.parted_c > 0


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"temp_c": -31.0}, "-30 to -5"),
        ({"charge_fc": 0.0}, "5 to 50"),
        ({"size_mm": math.nan}, "1 to 5"),
        ({"graupel_m3": 1001.0}, "50 to 1000"),
        ({"crystals_l": 9.0}, "10 to 200"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


@pytest.mark.parametrize("t_s", [-1.0, 3601.0, math.nan])
def test_a_time_outside_the_hour_is_refused(t_s: float):
    with pytest.raises(ValueError, match="0 to 3600"):
        moment(PAGE, figures(PAGE), t_s)


@pytest.mark.parametrize("code", CODES)
def test_every_language_sets_the_flashes_interval_beside_the_masons(code: str):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    compare = json.loads(text)["experiments"]["cloudcharge"]["computed"]["compare"]
    interval = figures(PAGE).interval_s
    assert interval is not None and interval > 10 * MASON_INTERVAL_S
    assert 2 * RADIUS_M == 2000
    here = f"{interval / 60:.1f}"
    for figure in ("6.6", "15", "20", "50", str(MASON_INTERVAL_S), here):
        assert (figure if code in ("de-CH", "en", "zh") else figure.replace(".", ",")) in compare, (code, figure)


def test_more_charge_a_touch_helps_where_no_flash_comes_and_more_cold_does_not():
    small = Setup(size_mm=1.5)

    def most(setup: Setup) -> float:
        return max(abs(p.kv_m) for p in figures(setup).course)

    assert not figures(small).flashes
    assert most(Setup(size_mm=1.5, temp_c=-30.0)) == most(small)
    assert most(Setup(size_mm=1.5, charge_fc=25.0)) > most(small)


def test_every_check_case_holds():
    held = {r.key: r for r in results("cloudcharge")}
    assert set(held) == {"fall", "rate", "neutral", "first", "bolt"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['fall'].expected:.2f} {held['rate'].expected:.3f}" == "6.30 0.267"
    assert f"{held['first'].expected:.1f} {held['first'].measured:.1f}" == "15.0 15.0"
    assert f"{held['bolt'].expected:.0f} {held['bolt'].measured:.1f}" == "15 6.6"
