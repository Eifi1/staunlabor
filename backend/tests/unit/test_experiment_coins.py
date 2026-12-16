"""The coin sorter: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import eddy_sorter as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

START = e.Sorter()


def _coin(name: str, sweep: float = e.SWEEP_M_S) -> e.CoinFigures:
    return next(c for c in e.figures(e.Sorter(sweep)).coins if c.name == name)


def _value(value: float | None) -> float:
    assert value is not None
    return value


def _numeric_run(coin: e.Metal, v: float, steps: int = 20000) -> tuple[float, float, float, float]:
    """The run stepped in time by classical Runge–Kutta: the coin's travel, its
    speed forwards and upwards and its height, the forces at the relative
    speed; the time it took. An independent sum of what the closed forms say."""
    m, a = e.mass_kg(coin), e.radius_m()

    def rate(state: tuple[float, ...]) -> tuple[float, ...]:
        _, u, vz, _ = state
        rel = v - u
        return (rel, e.drag_n(coin, rel) / m, e.lift_n(coin, rel) / m - G, vz)

    dt = 6 * a / v / steps
    state: tuple[float, ...] = (0.0, 0.0, 0.0, 0.0)
    t = 0.0
    while True:
        k1 = rate(state)
        k2 = rate(tuple(x + dt / 2 * k for x, k in zip(state, k1, strict=True)))
        k3 = rate(tuple(x + dt / 2 * k for x, k in zip(state, k2, strict=True)))
        k4 = rate(tuple(x + dt * k for x, k in zip(state, k3, strict=True)))
        new = tuple(x + dt / 6 * (p + 2 * q + 2 * r + s) for x, p, q, r, s in zip(state, k1, k2, k3, k4, strict=True))
        if new[0] >= 2 * a:
            share = (2 * a - state[0]) / (new[0] - state[0])
            end = tuple(x + share * (y - x) for x, y in zip(state, new, strict=True))
            return end[1], end[2], end[3], t + share * dt
        state, t = new, t + dt


def test_the_page_s_magnet_disc_and_tray():
    # A neodymium cylinder 10 mm by 10 mm at 1.3 T: 0.81 A·m², its middle 6.8 mm under the coin's.
    assert (e.REMANENCE_T, e.MAGNET_DIAMETER_M, e.MAGNET_HEIGHT_M, e.TRACK_M) == (1.3, 0.01, 0.01, 0.001)
    assert e.moment_a_m2() == pytest.approx(1.3 * math.pi * 0.005**2 * 0.01 / e.MU0, rel=1e-15)
    assert round(e.moment_a_m2(), 4) == 0.8125 and round(e.moment_a_m2(), 2) == 0.81
    assert round(e.depth_m() * 1000, 3) == 6.825 and round(e.depth_m() * 1000, 1) == 6.8
    # The mirror image's push, 11.4 N: two coaxial dipoles 2h apart.
    assert e.image_force_n() == pytest.approx(3 * e.MU0 * e.moment_a_m2() ** 2 / (2 * math.pi * (2 * e.depth_m()) ** 4))
    assert round(e.image_force_n(), 1) == 11.4
    # The 20-Rappen piece's size; the tray 20 cm below; the sweep from 5 to 40 m/s, 10 at the start.
    assert (e.COIN_DIAMETER_M, e.COIN_THICKNESS_M, e.DROP_M) == (0.02105, 0.00165, 0.2)
    assert (START.sweep_m_s, e.SWEEP_MIN_M_S, e.SWEEP_MAX_M_S) == (10.0, 5.0, 40.0)
    assert [m.name for m in e.METALS] == ["aluminium", "copper", "silver", "brass", "cupronickel", "steel"]
    assert [m.magnetic for m in e.METALS] == [False] * 5 + [True]


def test_the_coins_weigh_what_their_metals_make_them():
    grams = {c.name: round(c.mass_g, 2) for c in e.figures(START).coins}
    assert grams == {
        "aluminium": 1.55,
        "copper": 5.15,
        "silver": 6.02,
        "brass": 4.88,
        "cupronickel": 5.14,
        "steel": 4.52,
    }


def test_each_metal_s_own_speed_w_is_two_over_mu0_sigma_d():
    for m in e.METALS[:5]:
        assert e.own_speed_m_s(m) == pytest.approx(2 / (e.MU0 * (1 / m.resistivity_ohm_m) * e.COIN_THICKNESS_M))
    w = {m.name: round(e.own_speed_m_s(m), 1) for m in e.METALS[:5]}
    assert w == {"aluminium": 25.6, "copper": 16.2, "silver": 15.3, "brass": 57.8, "cupronickel": 328.0}


def test_lift_and_drag_are_reitz_s_and_their_ratio_is_w_over_v():
    for m in e.METALS[:5]:
        w = e.own_speed_m_s(m)
        for v in (0.5, 5.0, 10.0, w, 40.0, 400.0):
            printed = e.image_force_n() * (1 - w / math.sqrt(v * v + w * w))
            assert e.lift_n(m, v) == pytest.approx(printed, rel=1e-9)
            assert e.drag_n(m, v) == pytest.approx(e.lift_n(m, v) * w / v, rel=1e-14)
        # Slow, the drag is F_I·v/(2w); fast, the lift nears F_I and the drag falls as 1/v.
        assert e.drag_n(m, 1e-4) == pytest.approx(e.image_force_n() * 1e-4 / (2 * w), rel=1e-8)
        assert e.lift_n(m, 1e9) == pytest.approx(e.image_force_n(), rel=1e-6)
        assert e.drag_n(m, 1e9) * 1e9 == pytest.approx(e.image_force_n() * w, rel=1e-6)


def test_at_the_start_the_copper_coin_is_lifted_with_34_times_its_weight_the_aluminium_coin_52():
    for name, lift, weights, drag in (("copper", 1.70, 34, 2.76), ("aluminium", 0.78, 52, 2.00)):
        c = _coin(name)
        weight = _value(c.mass_g) / 1000 * G
        assert round(_value(c.lift_n), 2) == lift and round(_value(c.lift_n) / weight) == weights
        assert round(_value(c.drag_n), 2) == drag


def test_the_closed_forms_are_the_run_stepped_in_time():
    for name, v in (("aluminium", 5.0), ("aluminium", 10.0), ("copper", 10.0), ("copper", 40.0), ("brass", 10.0)):
        coin = e.metal(name)
        thrown = e.throw(coin, v)
        u, up, z, t = _numeric_run(coin, v)
        assert thrown.speed_m_s == pytest.approx(u, rel=1e-8)
        assert thrown.pass_s == pytest.approx(t, rel=1e-8)
        assert thrown.up_m_s == pytest.approx(up, rel=1e-8)
        assert thrown.rise_m == pytest.approx(z, rel=1e-7)


def test_a_coin_pressed_on_the_track_leaves_level():
    # The cupronickel coin's lift is a tenth of its weight: it stays on the track and leaves level.
    thrown = e.throw(e.metal("cupronickel"), 10.0)
    assert thrown.up_m_s == 0.0 and thrown.rise_m == 0.0
    assert e.lift_n(e.metal("cupronickel"), 10.0) < e.mass_kg(e.metal("cupronickel")) * G
    # Brass at 5 m/s is lifted at first, but its weight wins over the run: it comes back down.
    assert e.lift_n(e.metal("brass"), 5.0) < e.mass_kg(e.metal("brass")) * G
    assert e.throw(e.metal("brass"), 5.0).up_m_s == 0.0


def test_at_the_start_aluminium_flies_farthest_and_silver_less_far_than_copper():
    speeds = {c.name: c.speed_m_s for c in e.figures(START).coins}
    landings = {c.name: c.landing_m for c in e.figures(START).coins}
    assert round(_value(speeds["aluminium"]), 2) == 2.79 and round(_value(landings["aluminium"]), 2) == 0.88
    assert round(_value(speeds["copper"]), 2) == 1.16 and round(_value(landings["copper"]), 2) == 0.32
    assert round(_value(speeds["silver"]), 2) == 1.02 and round(_value(landings["silver"]), 2) == 0.28
    assert round(_value(speeds["brass"]), 2) == 0.42 and round(_value(landings["brass"]) * 100, 1) == 8.6
    assert round(_value(speeds["cupronickel"]), 3) == 0.071 and round(_value(landings["cupronickel"]) * 100, 1) == 1.4
    assert speeds["steel"] is None and landings["steel"] is None
    order = sorted(speeds, key=lambda k: -(speeds[k] or 0))
    assert order[:5] == ["aluminium", "copper", "silver", "brass", "cupronickel"]


def test_slow_the_speed_is_sigma_over_rho_times_a_number_of_the_magnet_and_the_disc():
    slope = e.MU0 * e.image_force_n() / (2 * math.pi * e.radius_m())
    for m in e.METALS[:5]:
        assert e.slow_m_s(m) == pytest.approx(slope * e.per_density(m), rel=1e-13)
    slow = {m.name: round(e.slow_m_s(m), 2) for m in e.METALS[:5]}
    assert slow == {"aluminium": 3.03, "copper": 1.44, "silver": 1.30, "brass": 0.43, "cupronickel": 0.07}
    # Aluminium 2.10 times copper, copper 1.11 times silver and 20.2 times cupronickel.
    assert round(e.slow_m_s(e.metal("aluminium")) / e.slow_m_s(e.metal("copper")), 2) == 2.10
    assert round(e.slow_m_s(e.metal("copper")) / e.slow_m_s(e.metal("silver")), 2) == 1.11
    assert round(e.slow_m_s(e.metal("copper")) / e.slow_m_s(e.metal("cupronickel")), 1) == 20.2
    # Aluminium conducts worse than copper, but is more than three times lighter; silver conducts best.
    al, cu, ag = e.metal("aluminium"), e.metal("copper"), e.metal("silver")
    assert al.resistivity_ohm_m > cu.resistivity_ohm_m > ag.resistivity_ohm_m
    assert cu.density_kg_m3 / al.density_kg_m3 > 3
    # The run's speed lies between the slow limit over 1 + (3/4)(v/w)² and the limit itself:
    # 1 ≤ 1/η(x) ≤ 1 + 3x²/4 along the run, so the slow limit is what it nears as the sweep slows.
    for m in e.METALS[:5]:
        for v in (5.0, 10.0, 40.0):
            u, x0 = e.throw(m, v).speed_m_s, v / e.own_speed_m_s(m)
            assert e.slow_m_s(m) / (1 + 0.75 * x0 * x0) <= u <= e.slow_m_s(m)


def test_every_coin_flies_fastest_at_the_slowest_sweep_and_brass_passes_copper_near_37_5_m_s():
    for m in e.METALS[:5]:
        speeds = [e.throw(m, v).speed_m_s for v in (5.0, 7.5, 10.0, 20.0, 30.0, 40.0)]
        assert speeds == sorted(speeds, reverse=True), m.name
    slowest = {c.name: c.speed_m_s for c in e.figures(e.Sorter(5.0)).coins}
    assert round(_value(slowest["aluminium"]), 2) == 2.99 and round(_value(slowest["copper"]), 2) == 1.37
    brass, copper, silver = e.metal("brass"), e.metal("copper"), e.metal("silver")
    assert e.throw(brass, 37.4).speed_m_s < e.throw(copper, 37.4).speed_m_s
    assert e.throw(brass, 37.6).speed_m_s > e.throw(copper, 37.6).speed_m_s
    assert e.throw(brass, 31.3).speed_m_s < e.throw(silver, 31.3).speed_m_s
    assert e.throw(brass, 31.5).speed_m_s > e.throw(silver, 31.5).speed_m_s
    # Cupronickel, its w 328 m/s, hardly notices: its speed at 40 m/s 1.1 % under that at 5.
    cuni = e.metal("cupronickel")
    assert round(1 - e.throw(cuni, 40.0).speed_m_s / e.throw(cuni, 5.0).speed_m_s, 3) == 0.011
    fastest = {c.name: c.speed_m_s for c in e.figures(e.Sorter(40.0)).coins}
    assert round(_value(fastest["brass"]), 2) == 0.32 and round(_value(fastest["copper"]), 2) == 0.30


def test_the_run_lasts_about_2_ms_and_the_coins_rise_in_it():
    runs = {c.name: c.pass_ms for c in e.figures(START).coins if not c.magnetic}
    assert all(2.1 <= _value(ms) <= 2.5 for ms in runs.values())
    assert round(2 * e.radius_m() / START.sweep_m_s * 1000, 2) == 2.1
    # Aluminium 1.2 mm, copper 0.75 mm: the model keeps them at the track's height.
    assert round(_value(_coin("aluminium").rise_mm), 1) == 1.2
    assert round(_value(_coin("copper").rise_mm), 2) == 0.75
    assert round(_value(_coin("aluminium").up_m_s), 2) == 0.92 and round(_value(_coin("copper").up_m_s), 2) == 0.65


def test_the_flight_lands_where_the_throw_says():
    thrown = e.throw(e.metal("copper"), 10.0)
    t_land = (thrown.up_m_s + math.sqrt(thrown.up_m_s**2 + 2 * G * e.DROP_M)) / G
    assert thrown.landing_m == pytest.approx(thrown.speed_m_s * t_land, rel=1e-14)
    x, z = e.place_m(thrown, t_land * (1 - 1e-9))
    assert x == pytest.approx(thrown.landing_m, rel=1e-8) and z == pytest.approx(-e.DROP_M, abs=1e-8)
    assert e.place_m(thrown, 0.0) == (0.0, 0.0)
    assert e.place_m(thrown, 5.0) == (thrown.landing_m, -e.DROP_M)
    assert e.landing_m(0.0, 0.0) == 0.0


def test_below_3_m_s_the_aluminium_coin_would_keep_up_with_the_magnet():
    al = e.metal("aluminium")
    with pytest.raises(ValueError, match="keeps up"):
        e.throw(al, 3.0)
    assert e.throw(al, 3.05).speed_m_s < 3.05
    with pytest.raises(ValueError, match="keeps up"):
        e.throw(e.metal("cupronickel"), 0.05)


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for v in (4.9, 40.1, math.nan):
        with pytest.raises(ValueError, match="5 to 40"):
            e.Sorter(v)
    steel = e.metal("steel")
    for call in (lambda: e.per_density(steel), lambda: e.own_speed_m_s(steel), lambda: e.throw(steel, 10.0)):
        with pytest.raises(ValueError, match="magnetic"):
            call()
    for v in (0.0, -1.0, math.inf):
        with pytest.raises(ValueError, match="above naught"):
            e.lift_n(e.metal("copper"), v)
    with pytest.raises(ValueError, match="no coin"):
        e.metal("gold")
    with pytest.raises(ValueError, match="starts as the coin leaves"):
        e.place_m(e.throw(e.metal("copper"), 10.0), -0.1)
    steel_figures = _coin("steel")
    assert steel_figures.magnetic and steel_figures.speed_m_s is None and steel_figures.lift_n is None


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("coins")
    assert [r.key for r in results] == ["lift", "speed", "slow", "aluminium", "cupronickel"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    assert [r.derived for r in results] == [False, True, True, False, False]
    # The numbers the cases' words give.
    assert round(by["lift"].measured, 4) == 1.7031
    assert round(by["speed"].measured, 4) == 1.1552
    assert round(by["slow"].measured, 5) == 0.07124 and round(by["slow"].expected, 5) == 0.07125
    assert round(by["slow"].deviation * 1e4, 1) == 1.7
    assert round(by["aluminium"].measured, 4) == 2.1013
    assert round(by["cupronickel"].measured, 2) == 20.24
    # The steps' figures: w of copper 16.19 m/s, x₀ = 0.618; cupronickel's w 328 m/s, (3/4)(5/328)² = 1.7·10⁻⁴.
    w = e.own_speed_m_s(e.metal("copper"))
    assert round(w, 2) == 16.19 and round(10 / w, 3) == 0.618
    assert round(0.75 * (5 / e.own_speed_m_s(e.metal("cupronickel"))) ** 2 * 1e4, 1) == 1.7
    assert by["lift"].setting == {"coin": "copper", "sweep_m_s": 10.0}
    assert by["slow"].setting == {"coin": "cupronickel", "sweep_m_s": 5.0}


def test_the_sources_say_what_the_page_says_of_them():
    said = " ".join(s.quote for c in checks.cases("coins") for s in c.sources)
    for words in (
        "w = 2/µ0σd",
        "F_L = (3µ0m²/32πh⁴)[1 − w/(v² + w²)^1/2]",
        "F_L/F_D = (v/w)",
        "up to about 1.3 T",
        "the drag force falls off as (velocity)−1",
        "Ferrous metals cling to the magnet",
        "Aluminium | 26.50 | … | 2.70",
        "Copper | 16.78 | … | 8.96",
        "8.95 | 1170–1240 | 377 | 29 | 16 | 34",
        "0.20 Cu 75 - Ni 25",
        "0.05 Cu 92 - Al 6 - Ni 2",
        "Durchmesser: 21,05 mm",
        "Dicke: 1,65 mm",
    ):
        assert words in said, words
