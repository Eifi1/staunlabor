"""Curls that hate water (`hair_bonds.py`): the sources' tables and every figure the page's prose states, in this model: an
hour on the rod leaves 80 % of the rod's curvature right after the cut; half is gone after 50 minutes at 82 % humidity, 3 hours
at 74 % and a week at 65 %, and later than three years at 45 %; in water nothing is left, of the perm 63 %."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import haircurl as checks
from staunlabor.domain.experiments import hair_bonds as hb

HOUR, DAY = 3600.0, 86_400.0


def fig(rh: float = 65.0, held: float = HOUR, time: float = 10.0, wet: bool = False) -> hb.CurlFigures:
    return hb.figures(hb.Curl(rh, held, time, wet))


def test_the_constants_are_the_sources():
    assert hb.AIR_PCT == (15, 33, 45, 65, 74, 82)
    assert hb.WATER_PCT == (4.0, 7.8, 9.5, 13.0, 15.1, 17.3)
    assert hb.STIFFNESS == (5.9, 6.2, 6.2, 4.7, 3.3, 2.4)
    assert hb.LOG_TAU == (0.53, 0.15, 0.22, 0.031, -0.13, -0.01)
    assert (hb.SHAPE, hb.SOAKED_PCT, hb.ROD_MM) == (0.28, 25, 10)
    assert pytest.approx(1 - 0.37) == hb.PERM_SHARE
    assert pytest.approx(144 + 273.15) == hb.DRY_HAIR_K and hb.WATER_K == 136


def test_the_initial_recovery_is_the_tables():
    # Table I's last column, two digits: 1/(1 + K).
    for rh, recovery in zip(hb.AIR_PCT, (0.14, 0.14, 0.14, 0.18, 0.23, 0.29), strict=True):
        assert 1 - hb.kept(hb.frozen(rh, 0.0), 0.0) == pytest.approx(recovery, abs=0.0055)


def test_a_curl_of_an_hour_opens_a_little_at_once_and_then_ever_more_slowly():
    assert fig().wave == pytest.approx(0.80, abs=0.005)
    assert fig().wave_mm == pytest.approx(12.6, abs=0.05)
    assert fig(time=DAY).wave == pytest.approx(0.55, abs=0.005)
    assert fig(time=7 * DAY).wave == pytest.approx(0.50, abs=0.001)
    lost = [fig(time=10.0**n).wave - fig(time=10.0 ** (n + 1)).wave for n in range(5, 8)]
    assert all(0 < later < sooner for sooner, later in itertools.pairwise(lost))


def test_damp_air_halves_the_curl_within_the_hour_and_dry_air_not_in_three_years():
    assert (fig(82).half_s or 0) / 60 == pytest.approx(50, abs=0.5)
    assert (fig(74).half_s or 0) / HOUR == pytest.approx(3.0, abs=0.05)
    assert (fig(65).half_s or 0) / DAY == pytest.approx(6.9, abs=0.05)
    assert fig(45).half_s is None and fig(15).half_s is None
    assert hb.TIME_S[1] / (365.25 * DAY) == pytest.approx(3.2, abs=0.05)
    # Half of the curvature: twice the rod's width.
    half = fig(82).half_s or math.nan
    assert fig(82, time=half).wave == pytest.approx(0.5, abs=1e-12)
    assert fig(82, time=half).wave_mm == pytest.approx(20, abs=1e-9)


def test_only_the_time_in_times_on_the_rod_counts():
    # Ten times as long on the rod: ten times as long until half is gone.
    assert (fig(held=10 * HOUR).half_s or 0) / (fig(held=HOUR).half_s or 1) == pytest.approx(10)
    assert fig(held=600, time=6000).wave == pytest.approx(fig(held=6000, time=60_000).wave)
    # A day on the rod against ten minutes, both a day later.
    assert fig(held=DAY, time=DAY).wave == pytest.approx(0.66, abs=0.005)
    assert fig(held=600, time=DAY).wave == pytest.approx(0.50, abs=0.005)


def test_water_takes_the_whole_curl_and_leaves_the_perm_its_share():
    wet = fig(wet=True)
    assert wet.wave == 0 and wet.wave_mm is None
    assert wet.perm == pytest.approx(0.63)
    assert wet.perm_mm == pytest.approx(15.9, abs=0.05)
    # Whatever the air was, and however long it hung.
    for rh in hb.RH_PCT:
        for time in hb.TIME_S:
            assert fig(rh, time=time, wet=True).perm == wet.perm
            assert wet.perm < fig(rh, time=time).perm < fig(rh, time=10).perm + 1e-12


def test_the_perm_never_gets_down_to_half():
    assert fig(time=DAY).perm == pytest.approx(0.83, abs=0.005)
    assert min(fig(rh, held, time).perm for rh in hb.RH_PCT for held in hb.HELD_S for time in hb.TIME_S) > 0.7


def test_the_page_says_the_curl_always_keeps_less_than_the_perm_and_never_nothing_in_air():
    for rh in (*hb.AIR_PCT, 50.0, 70.0):
        for held in hb.HELD_S:
            for time in hb.TIME_S:
                f = fig(rh, held, time)
                assert 0.2 < f.wave < f.perm < 1


def test_where_the_hair_turns_soft():
    assert hb.soft_c(0) == pytest.approx(144)
    assert fig(15).soft_c == pytest.approx(112, abs=0.5)
    assert fig(65).soft_c == pytest.approx(56, abs=0.5)
    assert fig(82).soft_c == pytest.approx(34, abs=0.5)
    assert fig(wet=True).soft_c == pytest.approx(2, abs=0.5)
    # Another paper has the soaked hair's below 0 °C; soft in a room it is by both.
    assert "When wet, the glass transition temperature is below 0°C" in checks.CASES[5].sources[2].quote
    # Soft at a room's 20 °C from about 20 % of water on.
    assert hb.soft_c(20) > 20 > hb.soft_c(21)
    # Air at 82 % leaves the hair glassy at 20 °C: the model's curl there opens slowly, not at once.
    assert fig(82).water_pct == 17.3


def test_the_line_of_the_source_holds_for_the_long_run():
    # Rf = 0.32 without water, 1 at 25 %, for some 3000 years; in drier air three years are not yet long enough.
    for rh, water in ((65, 13.0), (74, 15.1), (82, 17.3)):
        assert 1 - fig(rh, 600, 1e8).wave == pytest.approx(0.32 + 0.68 * water / 25, abs=0.08)


def test_between_two_measured_humidities_the_table_is_read_along_a_straight_line():
    assert fig(39).water_pct == pytest.approx((7.8 + 9.5) / 2)
    assert hb.frozen(39, 0) == pytest.approx(6.2)
    assert fig(69.5).water_pct == pytest.approx((13.0 + 15.1) / 2)


def test_a_hair_of_20_cm_grows_by_5_mm_in_a_hygrometer():
    # German Wikipedia, "Hygrometer": "Der Längenunterschied zwischen völlig trockener Luft … und gesättigter Luft … beträgt
    # dabei etwa 2,5 %."
    assert pytest.approx(5) == 0.025 * 200


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: checks.Case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    hb.Curl(**{k: float(v) for k, v in case.setting.items()})


def test_the_checks_values_are_the_ones_the_cards_print():
    found = {case.key: case.measured() for case in checks.CASES}
    assert found["start"] == pytest.approx(81.3, abs=0.05)
    assert found["years"] == pytest.approx(60.3, abs=0.05)
    assert found["damp"] == pytest.approx(75.8, abs=0.05)
    assert checks.CASES[2].expected() == pytest.approx(79.1, abs=0.05)
    assert found["half"] == pytest.approx(6.85, abs=0.005)
    assert found["perm"] == pytest.approx(83.2, abs=0.05)
    assert found["soft"] == pytest.approx(55.6, abs=0.05)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"rh_pct": 14.9}, "15 to 82 %"),
        ({"rh_pct": math.nan}, "15 to 82 %"),
        ({"held_s": 599}, "10 min to 1 day"),
        ({"time_s": 9}, "10 s to 100 million s"),
        ({"time_s": 1.1e8}, "10 s to 100 million s"),
    ],
)
def test_it_refuses_what_it_cannot_reckon(change: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        hb.Curl(**change)
