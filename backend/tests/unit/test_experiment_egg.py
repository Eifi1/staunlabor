"""The breakfast egg: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import boiled_egg as e

pytestmark = pytest.mark.unit

ZURICH, ST_MORITZ, JUNGFRAUJOCH = (h for _, h in e.PLACES)
WILLIAMS = e.Cooking(mass_g=57.0, start_c=4.0, water_c=100.0)


def _minutes(egg: e.Egg, wish: str) -> float:
    return e.wish_s(egg, wish) / 60


def _stepped(cook: e.Cooking, t_s: float, cells: int = 60) -> list[float]:
    """The heat equation in the ball stepped by finite volumes, explicit Euler:
    shells of equal thickness, each exchanging heat with its neighbours across
    their common face, the outermost with the water half a shell away. A
    second way to the temperatures that shares nothing with the series but
    the egg's size and diffusivity."""
    radius = e.radius_m(cook.mass_g)
    dr = radius / cells
    alpha = e.DIFFUSIVITY_M2_S
    volumes = [4 / 3 * math.pi * (((i + 1) * dr) ** 3 - (i * dr) ** 3) for i in range(cells)]
    areas = [4 * math.pi * ((i + 1) * dr) ** 2 for i in range(cells)]
    steps = math.ceil(t_s / (0.2 * dr**2 / alpha))
    dt = t_s / steps
    temps = [cook.start_c] * cells
    for _ in range(steps):
        flows = [alpha * areas[i] * (temps[i + 1] - temps[i]) / dr for i in range(cells - 1)]
        flows.append(alpha * areas[-1] * (cook.water_c - temps[-1]) / (dr / 2))
        temps = [temps[i] + dt * (flows[i] - (flows[i - 1] if i else 0.0)) / volumes[i] for i in range(cells)]
    return temps


def test_the_egg_white_is_williams_s_and_the_ball_has_the_egg_s_mass():
    # Williams's table for egg white: α = κ/(ρc) = 1.41·10⁻⁷ m²/s.
    assert e.HEAT_J_G_K == 3.7 and e.CONDUCTIVITY_W_CM_K == 5.4e-3 and e.DENSITY_G_CM3 == 1.038
    assert round(e.DIFFUSIVITY_M2_S * 1e7, 2) == 1.41
    # The yolk's own, from the same table, carries heat more slowly.
    assert e.DIFFUSIVITY_M2_S > 3.4e-3 / (1.032 * 2.7) / 1e4
    # The ball as heavy as the egg: (4/3)πR³ρ = M.
    for mass in (30.0, 58.0, 100.0):
        assert 4 / 3 * math.pi * (e.radius_m(mass) * 100) ** 3 * e.DENSITY_G_CM3 == pytest.approx(mass, rel=1e-14)
    # The page's diameters: M 58 g 4.74 cm, S 48 g 4.45 cm, XL 78 g 5.24 cm.
    sizes = dict(e.SIZES)
    assert sizes == {"S": 48.0, "M": 58.0, "L": 68.0, "XL": 78.0}
    assert [round(200 * e.radius_m(sizes[s]), 2) for s in ("M", "S", "XL")] == [4.74, 4.45, 5.24]
    # Each mass inside its EU class: S under 53 g, M 53–63, L 63–73, XL 73 and over.
    assert sizes["S"] < 53 <= sizes["M"] < 63 <= sizes["L"] < 73 <= sizes["XL"]


def test_the_yolk_s_edge_and_williams_s_factor():
    # A yolk of 33 % has its edge at 0.691 of the radius, where the first
    # term's factor 2·sin(πx)/(πx) is 0.760, Williams's 0.76.
    assert round(e.YOLK_EDGE, 3) == 0.691
    factor = 2 * math.sin(math.pi * e.YOLK_EDGE) / (math.pi * e.YOLK_EDGE)
    assert round(factor, 3) == 0.760 and round(factor, 2) == 0.76
    # His β for the white, c·ρ^(1/3)/(κπ²(4π/3)^(2/3)) = 27.05 s/g^(2/3), is R²/(π²α)/M^(2/3).
    assert e.time_constant_s(57.0) / 57.0 ** (2 / 3) == pytest.approx(27.0509, abs=1e-4)


def test_the_air_and_the_water_at_the_page_s_places():
    assert (ZURICH, ST_MORITZ, JUNGFRAUJOCH) == (408.0, 1822.0, 3454.0)
    # The standard atmosphere: 101 325 Pa at sea level, 6.5 K colder per km.
    assert e.pressure_pa(0.0) == 101325.0 and e.LAPSE_K_M * 1000 == -6.5
    assert round(e.pressure_pa(JUNGFRAUJOCH) / 100, 1) == 661.5
    # Antoine's equation puts sea level at 99.997 °C, shown as 100.0.
    assert round(e.boiling_c(0.0), 3) == 99.997 and round(e.boiling_c(0.0), 1) == 100.0
    assert [round(e.boiling_c(h), 1) for h in (ZURICH, ST_MORITZ, JUNGFRAUJOCH)] == [98.6, 94.0, 88.5]
    assert round(e.boiling_c(JUNGFRAUJOCH), 2) == 88.51
    # The higher, the cooler, all the way up the slider (5000 m: 83.3 °C).
    heights = [100.0 * k for k in range(51)]
    boils = [e.boiling_c(h) for h in heights]
    assert all(a > b for a, b in itertools.pairwise(boils))
    assert round(boils[-1], 1) == 83.3


def test_the_series_starts_whole_and_ends_at_the_water():
    assert e.excess_share(0.3, 0.0) == 1.0 and e.excess_share(1.0, 0.0) == 0.0
    assert e.excess_share(1.0, 0.1) == 0.0
    # At the centre the series is 2·Σ(−1)ⁿ⁺¹·e^(−n²π²Fo), Williams's off-centre
    # form's limit.
    for fo in (1e-4, 0.0769, 0.19, 1.0):
        off = e.excess_share(1e-7, fo)
        assert e.excess_share(0.0, fo) == pytest.approx(off, rel=1e-12)
    # Falling with time everywhere inside (before Fo = 0.01 the centre has not
    # yet moved off 1 by more than the last bits).
    for x in (0.0, 0.5, e.YOLK_EDGE, 0.95):
        shares = [e.excess_share(x, fo) for fo in (0.01, 0.02, 0.05, 0.1, 0.3, 1.0)]
        assert all(a > b for a, b in itertools.pairwise(shares))
    # The terms: summed while e^(−n²π²Fo) ≥ 10⁻¹⁸.
    assert e.TERM_FLOOR == 1e-18 and e.HALVINGS == 64


def test_the_series_solves_the_heat_equation_stepped_by_finite_volumes():
    cook = e.cooking(e.Egg())
    radius = e.radius_m(cook.mass_g)
    cells = 60
    for t_s in (120.0, 300.0, 600.0):
        stepped = _stepped(cook, t_s, cells)
        for i in (0, 20, 41, 59):
            x = (i + 0.5) / cells
            assert stepped[i] == pytest.approx(e.temperature_c(cook, x, t_s), abs=0.05), (t_s, i)
    assert radius > 0


def test_the_times_the_page_states():
    egg = e.Egg()
    assert (egg.mass_g, egg.start_c, egg.altitude_m) == (58.0, e.FRIDGE_C, ZURICH)
    assert (e.FRIDGE_C, e.ROOM_C) == (4.0, 20.0)
    # An M egg from the fridge in Zürich: soft 5.1, medium 6.4, hard 12.7 min;
    # "gut 5 Minuten" for the question.
    assert [round(_minutes(egg, w), 1) for w in ("soft", "medium", "hard")] == [5.1, 6.4, 12.7]
    assert 5.0 < _minutes(egg, "soft") < 5.5
    # On the Jungfraujoch soft after 6.5 min, a good quarter later.
    high = e.Egg(altitude_m=JUNGFRAUJOCH)
    assert round(_minutes(high, "soft"), 1) == 6.5
    assert 1.25 < _minutes(high, "soft") / _minutes(egg, "soft") < 1.3
    # The water over the 63 °C: 35.6 °C in Zürich, 25.5 °C on the Jungfraujoch.
    assert round(e.boiling_c(ZURICH) - e.SOFT_C, 1) == 35.6
    assert round(e.boiling_c(JUNGFRAUJOCH) - e.SOFT_C, 1) == 25.5
    # From the kitchen table: 4.1 min. XL 6.2 min, S 4.5 min.
    assert round(_minutes(e.Egg(start_c=e.ROOM_C), "soft"), 1) == 4.1
    assert round(_minutes(e.Egg(mass_g=78.0), "soft"), 1) == 6.2
    assert round(_minutes(e.Egg(mass_g=48.0), "soft"), 1) == 4.5


def test_the_time_grows_with_the_square_of_the_diameter():
    big, small = e.Egg(mass_g=78.0), e.Egg(mass_g=48.0)
    square = (e.radius_m(78.0) / e.radius_m(48.0)) ** 2
    for wish in ("soft", "medium", "hard"):
        assert e.wish_s(big, wish) / e.wish_s(small, wish) == pytest.approx(square, rel=1e-12)


def test_the_wishes_are_where_and_how_warm():
    assert e.WISHES == (("soft", e.YOLK_EDGE, 63.0), ("medium", e.YOLK_EDGE, 70.0), ("hard", 0.0, 70.0))
    # Williams's T_yolk ~63 °C; yolk thickens at 65 °C and solidifies at 70 °C;
    # the white begins by 60 °C and is solid at 85 °C.
    assert (e.SOFT_C, e.YOLK_THICK_C, e.YOLK_SET_C) == (63.0, 65.0, 70.0)
    assert (e.WHITE_BEGINS_C, e.WHITE_FIRM_C) == (60.0, 85.0)
    egg = e.Egg()
    cook = e.cooking(egg)
    for wish, x, target in e.WISHES:
        assert e.temperature_c(cook, x, e.wish_s(egg, wish)) == pytest.approx(target, abs=1e-9)
    # Soft and medium: the centre still below where yolk thickens.
    assert e.temperature_c(cook, 0.0, e.wish_s(egg, "medium")) < e.YOLK_THICK_C
    assert e.wish_of("hard") == (0.0, 70.0)


def test_williams_s_formula_against_the_whole_series():
    # His medium egg: the formula 4.5 min, the series 4.9 min.
    formula = e.formula_s(WILLIAMS, e.YOLK_EDGE, e.SOFT_C)
    series = e.reach_s(WILLIAMS, e.YOLK_EDGE, e.SOFT_C)
    assert round(formula / 60, 1) == 4.5 and round(series / 60, 1) == 4.9
    # Done at 0.075·R²/α, short of his 0.1·R²/α where the first term is enough.
    assert round(e.fourier(57.0, series), 3) == 0.075
    # The figures' formula is the same for the page's egg.
    egg = e.Egg()
    assert e.figures(egg).formula_s == e.formula_s(e.cooking(egg), e.YOLK_EDGE, e.SOFT_C)


def test_the_figures_hold_together():
    egg = e.Egg(mass_g=68.0, start_c=12.0, altitude_m=2500.0)
    f = e.figures(egg)
    assert f.diameter_m == 2 * e.radius_m(68.0)
    assert f.water_c == e.boiling_c(2500.0) and f.pressure_pa == e.pressure_pa(2500.0)
    assert f.soft_s < f.medium_s < f.hard_s
    assert f.time_constant_s == e.time_constant_s(68.0)


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    for bad in ({"mass_g": 20.0}, {"mass_g": 120.0}, {"start_c": -5.0}, {"start_c": 40.0}, {"altitude_m": 6000.0}):
        with pytest.raises(ValueError):
            e.Egg(**bad)
    with pytest.raises(ValueError):
        e.Cooking(mass_g=0.0, start_c=4.0, water_c=100.0)
    with pytest.raises(ValueError):
        e.Cooking(mass_g=58.0, start_c=100.0, water_c=90.0)
    with pytest.raises(ValueError):
        e.pressure_pa(-10.0)
    with pytest.raises(ValueError):
        e.pressure_pa(12000.0)
    with pytest.raises(ValueError):
        e.radius_m(0.0)
    with pytest.raises(ValueError):
        e.fourier(58.0, -1.0)
    with pytest.raises(ValueError):
        e.excess_share(1.5, 0.1)
    with pytest.raises(ValueError):
        e.excess_share(0.5, -0.1)
    with pytest.raises(ValueError, match="long enough"):
        e.excess_share(0.5, 1e-8)
    with pytest.raises(ValueError):
        e.reach_s(WILLIAMS, 0.0, 100.0)
    with pytest.raises(ValueError):
        e.formula_s(WILLIAMS, 0.0, 3.0)
    with pytest.raises(ValueError, match="soft, medium or hard"):
        e.wish_s(e.Egg(), "runny")


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("egg")
    assert [r.key for r in results] == ["formula", "centre", "scale", "jungfraujoch", "noaa", "hard"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: 272.0 s, a little over four and a half minutes.
    assert round(by_key["formula"].expected, 1) == 272.0
    assert 4.5 < by_key["formula"].expected / 60 < 4.6
    # 57.53 °C at the centre after ten minutes; the first term alone 57.05 °C.
    assert round(by_key["centre"].measured, 2) == 57.53
    radius_cm = e.radius_m(57.0) * 100
    fo = 5.4e-3 / (1.038 * 3.7) * 600.0 / radius_cm**2
    assert round(100 + (4 - 100) * 2 * math.exp(-(math.pi**2) * fo), 2) == 57.05
    # 27.05 s/g^(2/3); the radius in metres over α in cm²/s is ten thousand times short.
    assert round(by_key["scale"].measured, 2) == 27.05
    radius_m = e.radius_m(57.0)
    alpha_cm2 = e.DIFFUSIVITY_M2_S * 1e4
    assert (radius_m**2 / alpha_cm2) / (radius_m**2 / e.DIFFUSIVITY_M2_S) == pytest.approx(1e-4, rel=1e-12)
    # 88.51 °C at 661.5 hPa on the Jungfraujoch.
    assert round(by_key["jungfraujoch"].measured, 2) == 88.51
    # NOAA's 89.8 °C at 10 000 ft; the page 89.87 °C, 0.07 °C above.
    assert round(by_key["noaa"].measured, 2) == 89.87
    assert round(by_key["noaa"].measured - by_key["noaa"].expected, 2) == 0.07
    assert round(10000 * 0.3048) == 3048
    # The hard egg: 742.2 s, 12.4 min by the series, 743.7 s by the first term, at 0.19 τ₀.
    assert round(by_key["hard"].measured, 1) == 742.2 and round(by_key["hard"].measured / 60, 1) == 12.4
    assert round(by_key["hard"].expected, 1) == 743.7
    assert round(e.fourier(57.0, by_key["hard"].measured), 2) == 0.19
