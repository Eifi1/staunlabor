"""The clock-keeping satellite's engine against the physics its page states.

Every figure in the page's sentences is asserted here. Beside them the model itself: the turning of the plane against the
Earth's pull integrated step by step, bulge included; the passes over a latitude against the place on the circle; the
limit; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    sun_synchronous_orbit,
    sunsync_figures,
    sunsync_hour_after,
    sunsync_limit_km,
    sunsync_pass_hours,
    sunsync_place,
    sunsync_tilt_deg,
)

pytestmark = pytest.mark.unit

Orbit = sun_synchronous_orbit.Orbit
POLAR = Orbit()
SENTINEL = Orbit(tilt_deg=98.62)
STATION = Orbit(height_km=400.0, tilt_deg=51.6)


def clock(hours: float) -> str:
    minutes = round(hours * 60) % 1440
    return f"{minutes // 60}:{minutes % 60:02d}"


def test_the_page_s_orbits_are_these():
    for name, orbit in (("polar", POLAR), ("sentinel", SENTINEL), ("station", STATION)):
        assert sun_synchronous_orbit.ORBITS[name] == {"height_km": orbit.height_km, "tilt_deg": orbit.tilt_deg}


def test_straight_over_the_poles_the_pass_comes_four_minutes_earlier_every_day():
    f = sunsync_figures(POLAR)
    assert f.node_deg_day == pytest.approx(0, abs=1e-12)
    assert f"{f.slip_min_day:.1f}" == "-3.9" and f.slip_h_year == pytest.approx(-24)
    # Two hours in a month, a quarter of the clock in a quarter of the year.
    assert f"{f.slip_h_year / 12:.0f}" == "-2"
    assert clock(sunsync_hour_after(POLAR, 365.256363004 / 4)) == "4:30"


def test_the_sun_moves_on_by_a_degree_a_day():
    assert f"{360 / sun_synchronous_orbit.YEAR_DAYS:.4f}" == "0.9856"
    assert f"{sun_synchronous_orbit.J2:.5f}" == "0.00108"


def test_eight_and_a_half_degrees_past_the_poles_keep_the_time():
    tilt = sunsync_tilt_deg(786.0)
    assert f"{tilt:.2f}" == "98.54" and f"{tilt - 90:.1f}" == "8.5"
    kept = Orbit(tilt_deg=tilt)
    assert sunsync_figures(kept).slip_h_year == pytest.approx(0, abs=1e-9)
    assert all(clock(sunsync_hour_after(kept, day)) == "10:30" for day in (0, 91, 200, 365))


def test_sentinel_2_s_real_tilt_slips_by_a_quarter_of_an_hour_a_year_in_the_model():
    f = sunsync_figures(SENTINEL)
    assert f"{f.lap_min:.1f}" == "100.6" and f"{f.laps_day:.1f}" == "14.3"
    assert f"{60 * f.slip_h_year:.0f}" == "13"
    assert f"{SENTINEL.tilt_deg - f.sync_tilt_deg:.2f}" == "0.08"


def test_landsat_8_s_tilt_is_the_model_s_for_its_height():
    assert f"{sunsync_tilt_deg(705.0):.1f}" == "98.2"


def test_a_degree_too_much_or_too_little_costs_nearly_three_hours_a_year():
    tilt = sunsync_tilt_deg(786.0)
    for off, hours in ((1.0, "2.8"), (-1.0, "-2.8")):
        assert f"{sunsync_figures(Orbit(tilt_deg=tilt + off)).slip_h_year:.1f}" == hours


def test_a_space_station_wanders_round_the_clock_in_two_months():
    f = sunsync_figures(STATION)
    assert f"{f.node_deg_day:.1f}" == "-5.0" and f"{f.slip_min_day:.0f}" == "-24"
    assert f"{1440 / -f.slip_min_day:.0f}" == "60"


def test_the_higher_the_more_tilt_up_to_a_limit():
    tilts = [sunsync_tilt_deg(h) for h in (200, 600, 800, 2000, 4000, 5900)]
    assert tilts == sorted(tilts)
    assert [f"{t:.1f}" for t in tilts[1:3]] == ["97.8", "98.6"]
    assert f"{sunsync_limit_km():.0f}" == "5974"
    assert sunsync_tilt_deg(5974.0) > 179 and sunsync_tilt_deg(5975.0) is None
    assert sunsync_figures(Orbit(height_km=6500.0, tilt_deg=180.0)).slip_min_day < 0


def test_every_latitude_has_its_own_time():
    tilt = sunsync_tilt_deg(786.0)
    south, north = sunsync_pass_hours(tilt, 47.0)
    assert clock(10.5 + south) == "11:07" and clock(10.5 + north) == "21:53"
    assert [clock(10.5 + h) for h in sunsync_pass_hours(tilt, 0.0)] == ["10:30", "22:30"]
    # In the south it is earlier by as much.
    assert sunsync_pass_hours(tilt, -47.0)[0] == pytest.approx(-south)
    # The poles themselves are never crossed; 81.5° is as far as it goes.
    assert sunsync_pass_hours(tilt, 82.0) is None and sunsync_pass_hours(tilt, 81.0) is not None
    # A station never crosses 60°, an orbit in the equator crosses nothing.
    assert sunsync_pass_hours(51.6, 60.0) is None
    assert sunsync_pass_hours(0.0, 0.0) is None and sunsync_pass_hours(180.0, 0.0) is None
    # Straight over the poles every latitude has the equator's times.
    assert sunsync_pass_hours(90.0, 60.0) == pytest.approx((0.0, 12.0))


def test_the_passes_lie_on_the_circle():
    for tilt in (30.0, 98.54, 150.0):
        for latitude in (-25.0, 10.0, 25.0):
            south, north = sunsync_pass_hours(tilt, latitude)
            assert math.sin(math.radians(15 * south)) == pytest.approx(
                math.tan(math.radians(latitude)) / math.tan(math.radians(tilt)) * -1
            )
            along = math.degrees(math.asin(math.sin(math.radians(latitude)) / math.sin(math.radians(tilt))))
            at, ahead = sunsync_place(tilt, 180 + along)
            assert at == pytest.approx(latitude) and math.cos(math.radians(15 * (ahead - north))) == pytest.approx(1)


def _pull(x: float, y: float, z: float) -> tuple[float, float, float]:
    """The Earth's pull with its bulge (J₂) at a point, km/s²."""
    e = sun_synchronous_orbit
    r2 = x * x + y * y + z * z
    main = -e.MU_KM3_S2 / r2**1.5
    bulge = 1.5 * e.J2 * e.EARTH_KM**2 / r2
    side = main * (1 + bulge * (1 - 5 * z * z / r2))
    return side * x, side * y, main * (1 + bulge * (3 - 5 * z * z / r2)) * z


def _turned_deg_day(height_km: float, tilt_deg: float, laps: int, steps: int) -> float:
    """How far the plane turns in a day, by Runge–Kutta over whole laps: the direction of the angular momentum."""
    e = sun_synchronous_orbit
    a, tilt = e.EARTH_KM + height_km, math.radians(tilt_deg)
    v = math.sqrt(e.MU_KM3_S2 / a)
    state = (a, 0.0, 0.0, 0.0, v * math.cos(tilt), v * math.sin(tilt))
    lap = 2 * math.pi * a / v
    dt = lap / steps

    def slope(s: tuple[float, ...]) -> tuple[float, ...]:
        return (*s[3:], *_pull(*s[:3]))

    def on(s: tuple[float, ...], k: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(p + h * q for p, q in zip(s, k, strict=True))

    for _ in range(laps * steps):
        k1 = slope(state)
        k2 = slope(on(state, k1, dt / 2))
        k3 = slope(on(state, k2, dt / 2))
        k4 = slope(on(state, k3, dt))
        state = tuple(
            p + dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4) for p, a1, a2, a3, a4 in zip(state, k1, k2, k3, k4, strict=True)
        )
    x, y, z, vx, vy, vz = state
    across, ahead = y * vz - z * vy, z * vx - x * vz
    return math.degrees(math.atan2(across, -ahead)) / (laps * lap / e.DAY_S)


@pytest.mark.parametrize(("height", "tilt"), [(786.0, 98.54), (400.0, 51.6), (3000.0, 120.0)])
def test_the_plane_turns_as_the_pull_itself_turns_it(height: float, tilt: float):
    turned = _turned_deg_day(height, tilt, laps=15, steps=200)
    assert sunsync_figures(Orbit(height_km=height, tilt_deg=tilt)).node_deg_day == pytest.approx(turned, rel=0.005)


def test_it_refuses_what_is_no_low_orbit():
    for change in ({"height_km": 100.0}, {"height_km": 7000.0}, {"tilt_deg": -1.0}, {"tilt_deg": 181.0}):
        with pytest.raises(ValueError, match=r"the (height|tilt) is"):
            Orbit(**change)
    with pytest.raises(ValueError, match="the local time is 0 to 24"):
        Orbit(hour=math.nan)
    with pytest.raises(ValueError, match="the latitude is"):
        sunsync_pass_hours(98.0, 91.0)


def test_the_checks_hold_and_print_the_figures_their_words_state():
    checks = {r.key: r for r in results("sunsync")}
    assert list(checks) == ["sentinel", "wikipedia", "lap", "westward", "limit", "latitude"]
    for r in checks.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{checks['sentinel'].measured:.2f}" == "98.54"
    assert f"{checks['latitude'].expected:.2f}" == "11.12"
    # The step of the last one: 0.1626, 9.36° and 0.62 h.
    share = math.tan(math.radians(47)) / math.tan(math.radians(81.38))
    arc = math.degrees(math.asin(share))
    assert f"{share:.4f}" == "0.1626" and f"{arc:.2f}" == "9.36" and f"{arc / 15:.2f}" == "0.62"
