"""The line in the sky: every figure the page states, the two jets' exhaust against the criterion worked out anew, and what the engine refuses.

The page's port is held to the same engine by ``simulate.test.ts``.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.contrail_formation import (
    CP_J_KG_K,
    HEAT_J_KG,
    MIXED_KG_KG,
    MIXED_POWER,
    MIXED_UNTIL_S,
    SEA_K,
    SPEED_M_S,
    WATER_KG_KG,
    ContrailFigures,
    Setup,
    air_k,
    air_pa,
    figures,
    ice_pa,
    slope_pa_k,
    threshold_k,
    water_pa,
)

PAGE = Setup()
#: Schumann, Busen and Plohr (2000), abstract: the band they saw, m, in air that cooled so much a kilometre, K, and theirs for the standard air.
SEEN_M, SEEN_LAPSE_K_KM, STANDARD_M, FUTURE_M = 80.0, 12.0, 200.0, 700.0
#: Schumann (2005): η at cruise in the 1950s and in 1992; the share of airliners' time in air saturated over ice, %.
FIFTIES_PCT, NINETIES_PCT, ICE_AIR_PCT = 20.0, 30.0, 15.0
#: Vömel's comparison: how far the formulas over supercooled water lie from one of them, Goff and Gratch's, at −60 °C, %.
FORMULAS_PCT = (-6.0, 3.0)


def at(**values: float) -> ContrailFigures:
    return figures(replace(PAGE, **values))


def lowest_m(efficiency_pct: float, humidity_pct: float, lapse_k_km: float) -> float:
    """The lowest height of a line in air of another lapse, −50 °C at 10 km, by steps of a metre."""
    height = 9000.0
    while threshold_k(slope_pa_k(air_pa(height / 1000), efficiency_pct), humidity_pct) < 223.15 - lapse_k_km * (
        height / 1000 - 10
    ):
        height += 1
    return height


def test_at_the_start_only_the_more_frugal_jet_draws_a_line() -> None:
    now = at()
    assert round(now.air_c, 1) == -49.7
    assert round(now.pressure_hpa) == 266
    assert (now.a.draws, now.b.draws) == (False, True)
    assert (round(now.a.peak_pct, 1), round(now.b.peak_pct, 1)) == (95.8, 105.0)
    assert (round(now.a.threshold_c, 1), round(now.b.threshold_c, 1)) == (-50.2, -49.1)
    assert (round(now.a.slope_pa_k, 2), round(now.b.slope_pa_k, 2)) == (1.58, 1.76)
    assert now.b.begins_m is not None
    assert now.b.gone_s is not None
    assert (round(now.b.begins_m), round(now.b.gone_s, 1)) == (69, 5.0)
    assert (now.a.begins_s, now.a.begins_m, now.a.gone_s) == (None, None, None)


def test_the_same_water_comes_with_less_heat() -> None:
    assert (WATER_KG_KG, HEAT_J_KG) == (1.223, 43.2e6)
    assert (100 - PAGE.a_pct, 100 - PAGE.b_pct) == (77.0, 69.0)
    now = at()
    assert now.b.slope_pa_k / now.a.slope_pa_k == pytest.approx(77 / 69)
    assert (FIFTIES_PCT, NINETIES_PCT, ICE_AIR_PCT) == (20.0, 30.0, 15.0)


def test_there_is_a_band_in_which_only_one_draws_a_line() -> None:
    now = at()
    assert now.a.from_km is not None
    assert now.b.from_km is not None
    assert (round(now.a.from_km, 2), round(now.b.from_km, 2)) == (10.05, 9.84)
    assert round(1000 * (now.a.from_km - now.b.from_km)) == 212
    for height, draws in ((9.8, (False, False)), (9.85, (False, True)), (10.0, (False, True)), (10.05, (True, True))):
        there = at(height_km=height)
        assert (there.a.draws, there.b.draws) == draws


def test_in_the_measured_airs_steeper_cooling_the_band_is_half_as_high() -> None:
    assert (SEEN_M, STANDARD_M, FUTURE_M) == (80.0, 200.0, 700.0)
    for humidity in (0.0, 40.0, 60.0):
        band = lowest_m(23.0, humidity, SEEN_LAPSE_K_KM) - lowest_m(31.0, humidity, SEEN_LAPSE_K_KM)
        assert band == pytest.approx(100, abs=4)


def test_a_more_frugal_engine_draws_its_line_670_metres_lower() -> None:
    now = at(a_pct=30.0, b_pct=50.0)
    assert now.a.from_km is not None
    assert now.b.from_km is not None
    assert round(1000 * (now.a.from_km - now.b.from_km), -1) == 670


def test_in_dry_air_there_is_a_highest_height_too() -> None:
    low = at(humidity_pct=0.0, a_pct=30.0).a.from_km
    assert low is not None
    assert round(low, 1) == 10.2
    drawing = [h / 10 for h in range(103, 141) if at(height_km=h / 10, humidity_pct=0.0, a_pct=30.0).a.draws]
    assert drawing[0] == 10.3
    assert drawing[-1] == 13.8
    assert at(height_km=14.0).air_c == pytest.approx(at(height_km=11.0).air_c)


def test_above_the_band_the_air_is_too_thin_though_lower_down_there_would_be_a_line() -> None:
    now = at(height_km=14.0, humidity_pct=0.0, a_pct=30.0)
    for plume in (now.a, now.b):
        assert not plume.draws
        assert plume.from_km is not None
        assert round(plume.from_km, 1) == 10.2
    # What the page's note rests on: up to the tropopause, a jet above its lowest height always draws.
    for height, warmer, humidity in itertools.product((8.0, 9.5, 11.0), (-12.0, 0.0, 6.0), (0.0, 40.0, 100.0)):
        there = at(height_km=height, warmer_k=warmer, humidity_pct=humidity)
        for plume in (there.a, there.b):
            assert plume.draws == (plume.from_km is not None and plume.from_km < height)


def test_just_below_saturation_over_ice_the_end_lies_beyond_what_was_measured() -> None:
    """The engine stops there, and the page says "more than 166 minutes" instead of an end."""
    now = at(height_km=11.0, warmer_k=-14.0, humidity_pct=50.0)
    assert not now.stays
    assert round(now.over_ice_pct, 1) == 99.6
    assert now.a.gone_s == now.b.gone_s == MIXED_UNTIL_S == 10_000
    assert MIXED_UNTIL_S // 60 == 166


def test_over_ice_the_air_is_saturated_sooner() -> None:
    air = air_k(PAGE.height_km, 0.0)
    assert round(100 * ice_pa(air) / water_pa(air)) == 61
    assert not at(humidity_pct=61.0).stays
    moist = at(humidity_pct=62.0)
    assert moist.stays
    assert moist.b.draws
    assert moist.b.gone_s is None
    assert water_pa(273.15) == pytest.approx(ice_pa(273.15), rel=1e-3)


def test_the_more_humid_the_air_the_longer_the_line_lasts() -> None:
    lasts = [at(humidity_pct=float(h)).b.gone_s for h in range(30, 62, 5)]
    assert None not in lasts
    assert lasts == sorted(s for s in lasts if s is not None)
    hardly = Setup(height_km=10.9, humidity_pct=57.0)
    for warmer in (0.0, 0.5, 1.0):
        gone = figures(replace(hardly, warmer_k=warmer)).b.gone_s
        assert gone is None or gone <= MIXED_UNTIL_S


def test_the_exhaust_thins_out_as_measured() -> None:
    assert (MIXED_KG_KG, MIXED_POWER) == (7000.0, 0.8)
    assert round(MIXED_KG_KG * 10**MIXED_POWER, -3) == 44_000
    # A second behind, jet A's exhaust is still so much warmer than the air.
    warmer = HEAT_J_KG * 0.77 / (CP_J_KG_K * MIXED_KG_KG)
    assert round(warmer, 1) == 4.7
    assert SPEED_M_S == 240.0
    assert FORMULAS_PCT == (-6.0, 3.0)


def test_the_air_is_the_standard_atmospheres() -> None:
    assert pytest.approx(15.0) == SEA_K - 273.15
    assert air_pa(0.0) == pytest.approx(101_325)
    assert air_pa(11.0) == pytest.approx(22_632, abs=1)
    assert air_pa(20.0) == pytest.approx(5475, abs=1)
    assert air_k(11.0, 0.0) - 273.15 == pytest.approx(-56.5)


@pytest.mark.parametrize("humidity", [0.0, 25.0, 55.0, 80.0, 100.0])
@pytest.mark.parametrize("height", [7.0, 9.0, 10.0, 12.5, 14.0])
@pytest.mark.parametrize("warmer", [-15.0, 0.0, 15.0])
def test_a_line_is_drawn_exactly_where_the_exhaust_passes_saturation(
    humidity: float, height: float, warmer: float
) -> None:
    """Walked along the mixing line in hundredths of a kelvin, without the threshold's touching point."""
    s = Setup(height_km=height, warmer_k=warmer, humidity_pct=humidity)
    now = figures(s)
    air = air_k(height, warmer)
    for plume in (now.a, now.b):
        walked = [
            100 * (humidity / 100 * water_pa(air) + plume.slope_pa_k * x / 100) / water_pa(air + x / 100)
            for x in range(6000)
        ]
        assert plume.peak_pct == pytest.approx(max(walked), rel=1e-5)
        assert plume.draws == (plume.peak_pct > 100 + 1e-9)
        if plume.draws:
            assert plume.begins_s is not None
            assert (plume.gone_s is None) == now.stays
            assert plume.gone_s is None or plume.gone_s > plume.begins_s


def test_the_trail_begins_and_ends_where_the_curves_cross() -> None:
    now = at(height_km=10.5, humidity_pct=50.0).b
    assert now.begins_s is not None
    assert now.gone_s is not None
    past = [b.seconds for b in now.course if b.humidity_pct >= 100]
    kept = [b.seconds for b in now.course if b.seconds > now.begins_s and b.humidity_pct >= b.ice_at_pct]
    step = (100 / 0.03) ** (1 / 70)
    assert now.begins_s <= past[0] <= now.begins_s * step
    assert now.gone_s / step <= kept[-1] <= now.gone_s


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"height_km": 6.9}, "7 to 14"),
        ({"warmer_k": 15.5}, "-15 to 15"),
        ({"humidity_pct": 101.0}, "0 to 100"),
        ({"a_pct": 14.0}, "15 to 50"),
        ({"b_pct": math.nan}, "15 to 50"),
        ({"seconds": 61.0}, "0 to 60"),
    ],
)
def test_the_engine_refuses_what_the_sliders_do_not_offer(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_every_check_holds() -> None:
    held = {r.key: r for r in results("contrail")}
    assert set(held) == {"low_wet", "low_dry", "apart", "future", "slope", "gone"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert round(held["low_wet"].measured, 2) == 8.24
    assert round(held["low_dry"].measured, 2) == 10.19
    assert (round(held["apart"].measured), round(held["future"].measured)) == (212, 670)
    assert round(held["slope"].expected, 3) == 1.477
    assert round(held["gone"].expected, 2) == 4.07
