"""The bus to Mars' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the sparing flight of 259 days at
2.95 km/s, started 96 days before the earth passes Mars and 44° behind it; the day of the passing,
which misses by 85 days and 172 million km; the next chance 780 days on; the faster flights, which
halve the way and hardly move the launch day; the way back and its wait; what the push costs from an
orbit; and, besides the model, Mars's oval and InSight's 205 days.
"""

from __future__ import annotations

import math
from datetime import date

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mars_transfer as mars

pytestmark = pytest.mark.unit

SPARING = mars.LEAST_KM_S


def _bus(push: float = SPARING, after: float = mars.DAYS[0]) -> float:
    lead = mars.figures(mars.Launch(push_km_s=push)).lead_deg
    assert lead is not None
    return mars.next_launch(after, lead)


def _flight(push: float = SPARING) -> mars.Flight:
    flight = mars.crossing(push)
    assert flight is not None
    return flight


def test_the_planets_run_by_kepler_s_law_close_to_what_nasa_measured():
    assert f"{mars.MARS_LAP_D:.0f}" == "687" and pytest.approx(686.980, rel=2e-4) == mars.MARS_LAP_D
    assert pytest.approx(29.78, abs=0.01) == mars.EARTH_KM_S and f"{mars.EARTH_KM_S:.1f}" == "29.8"
    assert f"{mars.MARS_KM_S:.1f}" == "24.1"
    assert f"{mars.EARTH_MKM:.0f}" == "150" and f"{mars.MARS_MKM:.0f}" == "228"
    # From one passing to the next: 780 days, 25.6 months, two years and some seven weeks.
    assert f"{mars.WINDOW_D:.0f}" == "780" and f"{mars.WINDOW_D / 365.25 * 12:.1f}" == "25.6"
    # Mars moves on by some two million km a day.
    assert f"{mars.MARS_KM_S * 86_400 / 1e6:.1f}" == "2.1"


def test_the_sparing_flight_takes_259_days_and_half_a_lap():
    flight = _flight()
    assert f"{SPARING:.2f}" == "2.95" and f"{flight.days:.0f}" == "259"
    assert flight.round_deg == 180 and f"{flight.differs_km_s:.1f}" == "2.6"
    assert flight.days == pytest.approx(mars.lap_d((mars.EARTH_MKM + mars.MARS_MKM) / 2) / 2, rel=1e-12)
    shown = mars.figures(mars.Launch())
    assert shown.far_mkm == pytest.approx(mars.MARS_MKM, rel=1e-12)
    assert shown.lead_deg is not None and f"{shown.lead_deg:.0f}" == "44"
    # On the way Mars does 136° of its circle and the earth 255°.
    assert f"{360 * flight.days / mars.MARS_LAP_D:.0f}" == "136"
    assert f"{360 * flight.days / mars.EARTH_LAP_D:.0f}" == "255"
    # A tenth more than the earth's own speed.
    assert f"{100 * SPARING / mars.EARTH_KM_S:.0f}" == "10"
    # From 300 km up: 3.6 km/s, only 0.4 more than it takes to get away at all.
    assert f"{shown.from_orbit_km_s:.1f}" == "3.6"
    assert f"{shown.from_orbit_km_s - (mars.ESCAPE_KM_S - mars.LOW_ORBIT_KM_S):.1f}" == "0.4"


def test_who_starts_when_mars_is_nearest_misses_it_by_85_days():
    shown = mars.figures(mars.Launch())
    assert shown.ahead_deg == 0 and not shown.met
    assert shown.gap_d is not None and f"{shown.gap_d:.1f}" == "-84.6"
    assert shown.gap_mkm is not None and f"{shown.gap_mkm:.0f}" == "172"
    # That day Mars is 78 million km away.
    assert f"{mars.MARS_MKM - mars.EARTH_MKM:.0f}" == "78"
    assert shown.next_day is not None and f"{shown.next_day:.0f}" == "684"


def test_the_bus_leaves_96_days_before_and_again_780_days_later():
    first = _bus()
    assert f"{first:.0f}" == "-96"
    second = _bus(after=first)
    assert f"{second:.0f}" == "684" and second - first == pytest.approx(mars.WINDOW_D, rel=1e-12)
    for day in (first, second, -96.0, 684.0):
        assert mars.figures(mars.Launch(day)).met
    # Two days off the best one is a miss in this model.
    for day in (-94.0, -98.0):
        assert not mars.figures(mars.Launch(day)).met
    # A launch that meets Mars is not its own successor, a day either side of the best included.
    for day in (-97.0, -96.0, -95.0):
        assert mars.next_launch(day, 44.35) == pytest.approx(second, abs=0.01)


def test_for_every_push_some_whole_day_meets_mars():
    pushes = [2.95 + k * 0.05 for k in range(62)]
    for push in (min(p, 6.0) for p in pushes):
        assert mars.figures(mars.Launch(round(_bus(push)), push)).met


def test_more_push_halves_the_way_but_hardly_moves_the_launch():
    fast = _flight(5.0)
    assert f"{fast.days:.0f}" == "129" and f"{fast.differs_km_s:.1f}" == "9.0"
    assert f"{_bus(5.0):.0f}" == "-85" and f"{_bus(5.0) - _bus():.0f}" == "11"
    assert f"{_flight(4.0).days:.0f}" == "155" and f"{_bus(4.0):.0f}" == "-90"
    days = [_bus(SPARING + (6.0 - SPARING) * k / 200) for k in range(201)]
    assert f"{min(days):.0f}" == "-98" and f"{max(days):.0f}" == "-82"
    assert [f"{_bus(p, 0.0):.0f}" for p in (4.0, 5.0)] == ["690", "695"]


def test_the_whole_trip_takes_972_days_454_of_them_waiting():
    shown = mars.figures(mars.Launch())
    assert shown.wait_d is not None and shown.trip_d is not None
    assert f"{shown.wait_d:.0f}" == "454" and f"{shown.trip_d:.0f}" == "972"
    assert f"{shown.trip_d / 365.25:.1f}" == "2.7"
    fast = mars.figures(mars.Launch(push_km_s=5.0))
    assert fast.wait_d is not None and fast.trip_d is not None
    assert f"{fast.wait_d:.0f}" == "693" and f"{fast.trip_d:.0f}" == "950"
    # At home again both ways: the earth is where the probe comes down.
    for one in (shown, fast):
        assert one.flight is not None and one.wait_d is not None and one.trip_d is not None
        home = 360 * one.trip_d / mars.EARTH_LAP_D
        landed = 2 * one.flight.round_deg + 360 * one.wait_d / mars.MARS_LAP_D
        assert abs(mars.wrapped(home - landed)) < 1e-9


def test_too_small_a_push_turns_round_before_mars():
    shown = mars.figures(mars.Launch(push_km_s=2.5))
    assert shown.flight is None and shown.lead_deg is None and shown.next_day is None and not shown.met
    assert f"{shown.far_mkm:.0f}" == "213"
    assert mars.crossing(2.94) is None and mars.crossing(2.95) is not None


def test_the_path_is_the_one_the_sun_s_pull_gives_step_by_step():
    """Runge–Kutta over the faster flight, in million km and days: it crosses Mars's circle where
    and when the closed form says."""
    pull = 4 * math.pi**2 * mars.EARTH_MKM**3 / mars.EARTH_LAP_D**2
    push = 4.0
    flight = _flight(push)
    steps = 4000
    h = flight.days / steps
    s = [mars.EARTH_MKM, 0.0, 0.0, (mars.EARTH_KM_S + push) * 86_400 / 1e6]

    def rate(v: list[float]) -> list[float]:
        cube = math.hypot(v[0], v[1]) ** 3
        return [v[2], v[3], -pull * v[0] / cube, -pull * v[1] / cube]

    def moved(v: list[float], k: list[float], by: float) -> list[float]:
        return [a + by * b for a, b in zip(v, k, strict=True)]

    for _ in range(steps):
        k1 = rate(s)
        k2 = rate(moved(s, k1, h / 2))
        k3 = rate(moved(s, k2, h / 2))
        k4 = rate(moved(s, k3, h))
        s = [v + h / 6 * (a + 2 * b + 2 * c + d) for v, a, b, c, d in zip(s, k1, k2, k3, k4, strict=True)]
    assert math.hypot(s[0], s[1]) == pytest.approx(mars.MARS_MKM, rel=1e-9)
    assert math.degrees(math.atan2(s[1], s[0])) == pytest.approx(flight.round_deg, rel=1e-9)
    turned = math.atan2(s[1], s[0])
    planet = [-mars.MARS_KM_S * math.sin(turned), mars.MARS_KM_S * math.cos(turned)]
    apart = math.hypot(s[2] * 1e6 / 86_400 - planet[0], s[3] * 1e6 / 86_400 - planet[1])
    assert apart == pytest.approx(flight.differs_km_s, rel=1e-8)
    there = mars.places(mars.Launch(push_km_s=push), flight.days)
    assert there.probe_mkm == pytest.approx(mars.MARS_MKM, rel=1e-12)


def test_everyone_starts_where_the_page_draws_them():
    start = mars.places(mars.Launch(-96.0), 0.0)
    assert start.earth_deg == start.probe_deg == 0 and start.probe_mkm == pytest.approx(mars.EARTH_MKM, rel=1e-12)
    assert f"{start.mars_deg:.1f}" == "44.3"


def test_the_real_mars_runs_on_an_oval():
    """NASA's fact sheet: nearest 206.650, farthest 249.261 million km from the sun; Wikipedia's
    "Mars": 764 to 812 days between oppositions. The page states both beside the model."""
    a, e = 227.956, 0.0935
    assert f"{a * (1 - e):.0f}" == "207" and f"{a * (1 + e):.0f}" == "249"
    assert 764 < mars.WINDOW_D < 812


def test_insight_took_205_days_as_a_push_of_3_15_would():
    """Wikipedia's "InSight": launched on 5 May 2018, landed on 26 November 2018."""
    assert (date(2018, 11, 26) - date(2018, 5, 5)).days == 205
    assert f"{_flight(3.15).days:.0f}" == "205"


def test_what_the_exhibit_cannot_do_is_refused():
    for day in (-201.0, 801.0, math.nan):
        with pytest.raises(ValueError, match="the launch is on day"):
            mars.Launch(day=day)
    for push in (1.9, 6.1, math.inf):
        with pytest.raises(ValueError, match="the push is"):
            mars.Launch(push_km_s=push)


def test_the_checks_hold():
    found = {r.key: r for r in results("mars")}
    assert list(found) == ["flight", "lead", "push", "window", "wait", "fast"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["fast"]
    assert f"{found['flight'].expected:.2f}" == "258.86" and f"{found['lead'].expected:.2f}" == "44.35"
    assert f"{found['wait'].expected:.2f}" == "453.97" and f"{found['fast'].expected:.2f}" == "154.97"
    assert f"{found['window'].measured:.2f}" == "779.85" and f"{found['flight'].measured:.2f}" == "258.88"
    assert f"{found['wait'].measured:.2f}" == "454.23"
