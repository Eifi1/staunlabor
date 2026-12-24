"""The wind and the day's length: the engine against the figures its page states.

Asserted here: the mean wind's 2.36 ms, 6.4 m/s and one part in 37 million; the longest day on 24 November and the
shortest on 7 August, 0.98 ms apart, and their winds; 0.37 ms for a metre a second; a place on the equator behind or
ahead; the El Niño's 0.81 ms; the clock's 49 ms over an ordinary year, latest on 5 June, and 0.86 s without wind; the
half-yearly tide's 0.17 ms and the real noons' half a minute; the ground's loss against the air's gain; the other
causes' figures as their sources have them; the refusals; the checks.
"""

from __future__ import annotations

import math
from datetime import date

import pytest

from staunlabor.domain.checks import daylength, results
from staunlabor.domain.experiments import daylength_figures as figures
from staunlabor.domain.experiments import earth_spin as e

pytestmark = pytest.mark.unit

YEAR = [figures(e.Setup(day=float(day))) for day in range(1, 366)]
DAYS = [shown.day_ms for shown in YEAR]
LONGEST, SHORTEST = DAYS.index(max(DAYS)) + 1, DAYS.index(min(DAYS)) + 1

#: What the page quotes. Leap seconds since 1972: TAI less UTC, 37 s (IERS Bulletin C 72, 2026), of which 10 stood in
#: 1972 (Wikipedia, "Leap second"). The earth's mass, kg (Wikipedia, "Earth mass").
TAI_UTC_S, AT_1972_S = 37, 10
EARTH_KG = 5.9722e24
#: The El Niño's day longer by, ms (Lambert, Marcus and de Viron 2017).
NINO_MS = 0.81
#: The half-yearly tide of the solid earth and the sea in the day's length, Ssa, ms (Höpfner, GFZ Scientific Technical
#: Report 96/03).
HALF_YEARLY_TIDE_MS = 0.168
#: How much shorter and longer than 24 hours the time from noon to noon can be, s (Wikipedia, "Solar time").
NOONS_S = (21, 29)


def _date(day: int) -> date:
    return date.fromordinal(date(2026, 1, 1).toordinal() + day - 1)


def test_the_whole_mean_wind_makes_the_day_2_36_ms_longer():
    mean = figures(e.Setup()).mean_ms
    assert round(mean, 2) == 2.36
    assert sum(DAYS) / 365 == pytest.approx(mean, rel=1e-12)
    assert round(e.DAY_S * 1000 / mean / 1e6) == 37
    # Without rounding the linear relation, T' = 2π/(ω − M/I), it is the same to a ten-millionth.
    slower = e.MEAN_KG_M2_S / e.SHELL_KG_M2
    assert 1000 * e.DAY_S * (e.OMEGA / (e.OMEGA - slower) - 1) == pytest.approx(mean, rel=1e-7)
    assert round(1e6 * e.AIR_KG / EARTH_KG, 1) == 0.9


def test_what_the_air_gains_the_ground_loses():
    for shown in YEAR:
        momentum = shown.momentum_e26 * 1e26
        ground = -e.SHELL_KG_M2 * e.OMEGA * shown.day_ms / (1000 * e.DAY_S)
        assert momentum + ground == pytest.approx(0, abs=1e-9 * momentum)
        assert momentum == pytest.approx(2 / 3 * e.AIR_KG * e.RADIUS_M * shown.wind_m_s)


def test_the_longest_day_is_in_november_and_the_shortest_in_august():
    assert _date(LONGEST) == date(2026, 11, 24) and _date(SHORTEST) == date(2026, 8, 7)
    assert round(max(DAYS) - min(DAYS), 2) == 0.98
    assert round(1000 * (max(DAYS) - min(DAYS))) == 985
    assert round(YEAR[SHORTEST - 1].longer_ms, 2) == -0.63 and round(YEAR[LONGEST - 1].longer_ms, 2) == 0.36
    assert round(100 * YEAR[SHORTEST - 1].behind_m) == -29 and round(100 * YEAR[LONGEST - 1].behind_m) == 17
    # The waves' crests: 3 February and 8 May; the El Niño's day: 6 January.
    assert _date(e.ANNUAL_DAY) == date(2026, 2, 3) and _date(e.HALF_DAY) == date(2026, 5, 8)
    assert _date(e.NINO_DAY) == date(2026, 1, 6)


def test_what_else_is_in_the_waves_and_that_real_noons_are_another_matter():
    assert round(HALF_YEARLY_TIDE_MS, 2) == 0.17
    assert HALF_YEARLY_TIDE_MS < e.HALF_MS
    # Up to about half a minute, thousands of times what the day itself does.
    assert max(NOONS_S) == pytest.approx(30, abs=1)
    assert 1000 * max(NOONS_S) > 10_000 * (max(DAYS) - min(DAYS))


def test_the_winds_of_the_year():
    assert round(sum(shown.wind_m_s for shown in YEAR) / 365, 1) == 6.4
    assert round(YEAR[SHORTEST - 1].wind_m_s, 1) == 4.7 and round(YEAR[LONGEST - 1].wind_m_s, 1) == 7.4
    assert round(YEAR[0].day_ms / YEAR[0].wind_m_s, 2) == 0.37


def test_the_el_nino_of_2016():
    nino, usual = figures(e.Setup(e.NINO_DAY, e.NINO_STRENGTH)), YEAR[e.NINO_DAY - 1]
    assert nino.day_ms - usual.day_ms == pytest.approx(NINO_MS, abs=0.01)
    assert round(nino.longer_ms, 2) == 0.96 and round(100 * nino.behind_m) == 45
    assert dict(e.CAUSES)["nino"] == 1000 * NINO_MS


def test_the_clock_over_the_year():
    late = [shown.clock_ms for shown in YEAR]
    assert late[0] == 0
    assert round(max(late) - min(late)) == 49
    assert _date(late.index(max(late)) + 1) == date(2026, 6, 5)
    assert round(late[-1], 1) == -0.2
    calm = figures(e.Setup(365.0, 0.0))
    assert round(-calm.clock_ms / 1000, 2) == 0.86
    assert calm.wind_m_s == calm.day_ms == 0 and round(calm.longer_ms, 2) == -2.36
    # The closed sum against the days added up in small steps, by the midpoint rule.
    for strength in (0.5, 1.0, 1.7):
        steps = [1 + (k + 0.5) / 10 for k in range(3000)]
        added = sum(figures(e.Setup(at, strength)).longer_ms for at in steps) / 10
        assert figures(e.Setup(301.0, strength)).clock_ms == pytest.approx(added, abs=1e-4)


def test_the_other_causes_are_their_sources():
    causes = dict(e.CAUSES)
    assert list(causes) == ["nino", "tides", "melt", "quake", "dam"]
    # 2.3 ms a century by the tides, 1.33 by the melting ice since 2000; 2.68 and 0.06 µs, NASA's, for quake and dam.
    assert causes["tides"] * 100 / 1000 == pytest.approx(2.3)
    assert causes["melt"] * 100 / 1000 == pytest.approx(1.33)
    assert causes["quake"] == -2.68 and causes["dam"] == 0.06
    assert 1000 * (max(DAYS) - min(DAYS)) / causes["dam"] > 10_000


def test_what_the_page_says_of_leap_seconds():
    assert TAI_UTC_S - AT_1972_S == 27
    assert 1000 * 1e-3 == 1


@pytest.mark.parametrize("bad", [(0.9, 1.0), (366.0, 1.0), (math.nan, 1.0), (1.0, -0.1), (1.0, 2.1), (1.0, math.nan)])
def test_refuses_what_it_cannot_reckon(bad):
    with pytest.raises(ValueError, match=r"the day is one of|the winds are"):
        e.Setup(*bad)


def test_the_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("daylength")}
    assert list(found) == [c.key for c in daylength.CASES] == ["mean", "wind", "august", "calm", "ground", "clock"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, True, True, True, False]
    assert round(found["mean"].expected, 3) == 2.352 and round(found["mean"].measured, 3) == 2.356
    assert round(found["wind"].measured, 2) == 2.72
    assert round(found["august"].expected, 2) == -0.63
    assert _date(SHORTEST) - _date(e.ANNUAL_DAY) == _date(186) - _date(1) and SHORTEST - e.HALF_DAY == 91
    assert round(found["calm"].expected) == -856 and round(found["calm"].measured) == -858
    assert round(found["ground"].expected, 3) == -1.094 and round(found["ground"].measured, 3) == -1.096
    assert round(found["clock"].expected, 1) == 59.5 and round(found["clock"].measured, 1) == 48.8
    assert round(100 * found["clock"].deviation) == 18
