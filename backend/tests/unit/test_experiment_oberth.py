"""The push deep down (``oberth``): every figure its page states, the flight against Newton's law and against its own
energy, what holds at every setting, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import oberth as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import oberth_at, oberth_figures
from staunlabor.domain.experiments import oberth_effect as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
JUPITER = e.Setup("jupiter", 0.0, 5.0)
SETUPS = [
    e.Setup(planet, wait, push)
    for planet in ("earth", "jupiter")
    for wait in (0.0, 5.0, 60.0, 120.0, 240.0)
    for push in (0.5, 2.7, 6.0)
]


def _far(m: e.Moment) -> float:
    return math.hypot(m.x_km, m.y_km)


def _speed(m: e.Moment) -> float:
    return math.hypot(m.vx_km_s, m.vy_km_s)


def test_the_same_push_gives_three_times_the_speed_deep_down():
    f = oberth_figures(PAGE)
    assert (PAGE.planet, PAGE.wait_min, PAGE.push_km_s) == ("earth", 120.0, 2.7)
    assert (f"{f.deep.speed_km_s:.1f}", f"{f.deep.far_km_s:.1f}", f"{f.deep.times:.1f}") == ("10.9", "8.1", "3.0")
    assert (f"{f.late.speed_km_s:.1f}", f"{f.late.far_km_s:.1f}", f"{f.burn_radii:.1f}") == ("4.5", "5.6", "6.2")
    assert (f.free.speed_km_s, f.free.times) == (0.0, 1.0)
    assert f.free.far_km_s == pytest.approx(2.7, abs=1e-12)
    # 300 km above the Earth.
    assert e.PLANETS["earth"][2] - e.PLANETS["earth"][1] == pytest.approx(300)


def test_a_push_of_a_quarter_of_the_speed_is_tripled():
    assert e.far_km_s(4.0, 1.0) == pytest.approx(3.0)


def test_from_ten_to_eleven_takes_21_times_as_much_energy_as_from_nought_to_one():
    assert (11**2 - 10**2) / (1**2 - 0**2) == 21


def test_jupiter_gives_22_9_for_5():
    f = oberth_figures(JUPITER)
    assert (f"{f.deep.speed_km_s:.0f}", f"{f.deep.far_km_s:.1f}", f"{f.deep.times:.1f}") == ("50", "22.9", "4.6")


def test_the_gas_pays_for_what_the_fuel_did_not_have():
    f = oberth_figures(PAGE)
    assert (f"{f.fuel_kg:.2f}", f"{f.released_mj:.1f}", e.JET_KM_S) == ("0.84", "8.2", 4.44)
    rows = [(f"{a.probe_mj:.1f}", f"{a.gas_mj:.1f}") for a in (f.deep, f.late, f.free)]
    assert rows == [("33.1", "-24.9"), ("15.7", "-7.5"), ("3.6", "4.6")]
    # Four times what the fuel had: 33.1 of 8.2.
    assert f"{f.deep.probe_mj / f.released_mj:.0f}" == "4"
    # All the gas leaves slower than the probe came, so it no longer gets away from the Earth.
    assert f.deep.speed_km_s + PAGE.push_km_s - e.JET_KM_S < f.deep.speed_km_s


def test_probe_and_gas_share_the_same_energy_wherever_it_burns():
    for setup in SETUPS:
        f = oberth_figures(setup)
        for a in (f.deep, f.late, f.free):
            assert a.probe_mj + a.gas_mj == pytest.approx(f.released_mj, rel=1e-9)
            assert a.probe_mj == pytest.approx(a.far_km_s**2 / 2, rel=1e-12)


def test_waiting_always_costs_speed_and_is_still_better_than_no_planet():
    for planet in e.PLANETS:
        for push in (0.5, 2.7, 6.0):
            speeds = [oberth_figures(e.Setup(planet, w, push)).late.far_km_s for w in range(0, 241, 5)]
            assert all(a > b for a, b in itertools.pairwise(speeds))
            # Told apart in the two decimals the status line has.
            assert f"{speeds[0]:.2f}" != f"{speeds[1]:.2f}"
            assert speeds[-1] > push


def test_the_flight_keeps_its_energy_and_its_swing_and_joins_where_it_burns():
    for setup in SETUPS:
        gm = e.PLANETS[setup.planet][0]
        burn = 60 * setup.wait_min
        before, after = e.falling(setup.planet, burn), oberth_at(setup, burn)
        assert math.dist((before.x_km, before.y_km), (after.x_km, after.y_km)) < 1e-5
        assert _speed(after) - _speed(before) == pytest.approx(setup.push_km_s, abs=1e-9)
        left = oberth_figures(setup).late.probe_mj
        swing = after.x_km * after.vy_km_s - after.y_km * after.vx_km_s
        for t in (burn, burn + 600, burn + 3600, burn + 86_400):
            m = oberth_at(setup, t)
            assert _speed(m) ** 2 / 2 - gm / _far(m) == pytest.approx(left, rel=1e-9)
            assert m.x_km * m.vy_km_s - m.y_km * m.vx_km_s == pytest.approx(swing, rel=1e-9)


def test_the_places_change_at_the_speed_the_flight_has():
    for setup in SETUPS:
        for t in (-2700.0, 60 * setup.wait_min + 1800):
            one, two, m = oberth_at(setup, t - 1), oberth_at(setup, t + 1), oberth_at(setup, t)
            assert (two.x_km - one.x_km) / 2 == pytest.approx(m.vx_km_s, abs=1e-5)
            assert (two.y_km - one.y_km) / 2 == pytest.approx(m.vy_km_s, abs=1e-5)


def test_no_flight_meets_the_planet():
    for setup in SETUPS:
        radius = e.PLANETS[setup.planet][1]
        end = 60 * setup.wait_min + 3600
        assert min(_far(oberth_at(setup, -3600 + (end + 3600) * i / 300)) for i in range(301)) > radius


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"planet": "moon"}, "earth or jupiter"),
        ({"wait_min": -1.0}, "0 to 240 minutes"),
        ({"wait_min": 241.0}, "0 to 240 minutes"),
        ({"push_km_s": 0.4}, "0.5 to 6 km/s"),
        ({"push_km_s": math.nan}, "0.5 to 6 km/s"),
    ],
)
def test_a_setting_outside_the_page_s_is_refused(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("oberth")}
    assert set(found) == {case.key for case in checks.CASES} and len(found) == 6
    assert all(r.deviation <= r.tolerance for r in found.values()), found
    said = {key: f"{r.expected:.2f}" for key, r in found.items()}
    assert said == {
        "jupiter": "22.90",
        "escape": "10.93",
        "climbed": "6.23",
        "gain": "33.16",
        "gas": "-24.90",
        "ahead": "10.73",
    }


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "50 km/s" in said["jupiter"] and "22.9 km/s" in said["jupiter"] and "4.58 times" in said["jupiter"]
    assert "10.93 km/s" in said["escape"]
    assert "4.440 km/s" in said["gas"]
