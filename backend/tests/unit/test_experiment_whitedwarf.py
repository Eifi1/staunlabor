"""The engine of the heavier, the smaller, against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the radii and middles of the stars it names,
the limit for carbon and for iron, how far the four measured stars lie off, Even and Tohline's table in their
own unit, the two laws of slow and fast electrons, and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import astuple, replace

import pytest

from staunlabor.domain.checks import whitedwarf as checks
from staunlabor.domain.experiments import white_dwarf as e

pytestmark = pytest.mark.unit

PROTON_KG = 1.67262192595e-27


def shown(mass: float, matter: str = "carbon") -> e.DwarfFigures:
    return e.figures(e.Dwarf(mass, matter))


def test_the_page_starts_with_a_common_white_dwarf_larger_than_the_earth():
    page = e.Dwarf()
    assert astuple(page) == (0.6, "carbon")
    f = e.figures(page)
    assert f.stands
    assert f"{f.radius_km:.0f}" == "8841" and f"{f.earths:.2f}" == "1.39"
    assert f"{f.middle_t_cm3:.1f}" == "3.2"
    assert f"{100 * f.speed_share:.0f}" == "76"


def test_twice_the_mass_makes_it_less_than_half_as_wide():
    light, heavy = shown(0.6), shown(1.2)
    assert f"{heavy.radius_km:.0f}" == "4165"
    assert f"{100 * (1 - heavy.radius_km / light.radius_km):.0f}" == "53"
    # Slow electrons alone: a fifth narrower.
    assert heavy.slow_km / light.slow_km == pytest.approx(2 ** (-1 / 3), rel=1e-12)
    assert f"{100 * (1 - 2 ** (-1 / 3)):.0f}" == "21"


def test_at_one_solar_mass_it_is_a_little_smaller_than_the_earth():
    f = shown(1.0)
    assert f"{f.radius_km:.0f}" == "5716" and f"{f.earths:.2f}" == "0.90"
    assert f"{f.middle_t_cm3:.0f}" == "28"
    # The Sun itself is over a hundred times as wide as this star.
    assert e.SUN_KM / f.radius_km > 100


def test_the_heavier_the_smaller_always():
    for matter in e.NUCLEONS:
        family = e.family(matter)
        assert len(family) == e.FAMILY + 1
        for one, next_one in itertools.pairwise(family):
            assert next_one.mass_suns > one.mass_suns and next_one.radius_km < one.radius_km
            assert next_one.middle_t_cm3 > one.middle_t_cm3
        assert family[-1].mass_suns < e.limit_suns(matter)


def test_the_limit_is_1_46_suns_for_carbon_and_1_26_for_iron():
    assert f"{e.limit_suns('carbon'):.3f}" == "1.456" and f"{e.limit_suns('carbon'):.2f}" == "1.46"
    assert f"{e.limit_suns('iron'):.2f}" == "1.26"
    assert e.limit_suns("carbon") / e.limit_suns("iron") == pytest.approx((56 / 26 / 2) ** 2, rel=1e-12)
    # Wikipedia's formula, with the atomic mass unit: 2.018236·√(3π)/2·(ħc/G)^(3/2)/(μ_e·m_u)².
    planck2 = e.PLANCK / (2 * math.pi) * e.C / e.G
    formula = 2.018236 * math.sqrt(3 * math.pi) / 2 * planck2**1.5 / (2 * e.UNIT_KG) ** 2
    assert formula * e.G / e.SUN_GM == pytest.approx(e.limit_suns("carbon"), rel=1e-9)
    # The balance itself runs to it: a middle of x = 1000 carries it but for some millionths.
    assert e.star(1000.0)[1] == pytest.approx(e.FAST_MASS, rel=1e-5)


def test_real_limits_lie_a_little_lower():
    # Staicova 2026 (arXiv 2608.13236): 1.425 suns with general relativity (abstract), 1.432 without, at rest (its part
    # on rapid rotation); Caiazzo et al. 2021
    # (arXiv 2107.08458), figure 4: 1.354 suns for the ashes of burnt carbon with electron captures.
    newton, einstein, ashes = 1.432, 1.425, 1.354
    assert ashes < einstein < newton < e.limit_suns("carbon")
    # Einstein's gravity is worth half a per cent; the rest of the way to 1.456 is the two calculations' numbers.
    assert (
        f"{100 * (1 - einstein / newton):.1f}" == "0.5"
        and f"{100 * (1 - newton / e.limit_suns('carbon')):.1f}" == "1.7"
    )


def test_past_the_limit_no_star_stands():
    for mass, matter in ((1.46, "carbon"), (1.6, "carbon"), (1.26, "iron")):
        f = shown(mass, matter)
        assert not f.stands
        assert f.radius_km is f.earths is f.middle_t_cm3 is f.speed_share is f.gravity_earths is None
        assert f.slow_km > 7000
    assert shown(1.45).stands and shown(1.25, "iron").stands


def test_near_the_limit_the_electrons_fly_at_nearly_the_speed_of_light():
    f = shown(1.4)
    assert f"{100 * f.speed_share:.1f}" == "99.6"
    assert f"{f.radius_km:.0f}" == "1986"
    assert 2200 < f.middle_t_cm3 < 2300


def test_the_measured_stars_lie_within_four_per_cent():
    off = {}
    for name, (mass, _, radius, _) in e.MEASURED.items():
        off[name] = 100 * (shown(mass).radius_km / (radius * e.SUN_KM) - 1)
    assert {name: f"{value:.1f}" for name, value in off.items()} == {
        "eridani": "-0.1",
        "procyon": "4.0",
        "stein": "3.3",
        "sirius": "-0.9",
    }
    # The radii themselves are uncertain by 0.6 to 3.5 per cent.
    errors = [100 * error / radius for _, _, radius, error in e.MEASURED.values()]
    assert f"{min(errors):.1f}" == "0.6" and f"{max(errors):.1f}" == "3.5"
    # Sirius B: 5634 ± 32 km measured, 5583 here; the mass's own error is worth some 80 km.
    mass, mass_error, radius, radius_error = e.MEASURED["sirius"]
    assert f"{radius * e.SUN_KM:.0f}" == "5634" and f"{radius_error * e.SUN_KM:.0f}" == "32"
    assert f"{shown(mass).radius_km:.0f}" == "5583"
    assert 75 < shown(mass - mass_error).radius_km - shown(mass).radius_km < 90
    for off_by in (-mass_error, mass_error):
        assert f"{100 * abs(shown(mass + off_by).radius_km / shown(mass).radius_km - 1):.1f}" == "1.5"
    # 40 Eridani B: the radius is known to 1.5 per cent, the mass's error is worth nearly 2.
    light, light_error, wide, wide_error = e.MEASURED["eridani"]
    assert f"{100 * wide_error / wide:.1f}" == "1.5"
    for off_by in (-light_error, light_error):
        assert 1.8 < 100 * abs(shown(light + off_by).radius_km / shown(light).radius_km - 1) < 1.95
    # Of iron it would have to be a good quarter smaller than it is.
    assert f"{shown(mass, 'iron').radius_km:.0f}" == "4017"
    assert 0.28 < 1 - shown(mass, "iron").radius_km / (radius * e.SUN_KM) < 0.30


@pytest.mark.parametrize(
    ("mass", "radius_km", "x"),
    [(0.0844, 19767.3, 0.2526), (0.5019, 9638.3, 0.9979), (1.0022, 5548.7, 2.5260), (1.3469, 2456.0, 7.9879)],
)
def test_even_and_tohline_s_stars_come_out_in_their_unit(monkeypatch, mass, radius_km, x):
    monkeypatch.setattr(e, "UNIT_KG", PROTON_KG)
    assert e.density_kg_m3("carbon") == pytest.approx(1.96202e9, rel=1e-4)
    assert e.length_m("carbon") * 2 == pytest.approx(7.71395e6, rel=2e-4)
    assert e.limit_suns("carbon") == pytest.approx(1.435, rel=1e-3)
    radius, inside = e.star(x)
    assert inside * e.unit_suns("carbon") == pytest.approx(mass, rel=2e-3)
    assert radius * e.length_m("carbon") / 1000 == pytest.approx(radius_km, rel=2e-3)


def test_slow_electrons_make_the_lane_emden_sphere_of_index_three_halves():
    """Its surface and mass by a plain integration, not the engine's; and the engine's own thinnest star."""
    step, xi, theta, inside = 1e-4, 1e-4, 1.0, 1e-12 / 3
    while theta > 0:
        half = theta - step / 2 * inside / xi**2
        middle = inside + step / 2 * xi**2 * theta**1.5
        theta -= step * middle / (xi + step / 2) ** 2
        inside += step * (xi + step / 2) ** 2 * max(half, 0.0) ** 1.5
        xi += step
    assert xi == pytest.approx(e.SLOW_EDGE, abs=3e-4)
    assert inside == pytest.approx(e.SLOW_MASS, rel=1e-4)
    radius, mass = e.star(e.LEAST_X)
    suns = mass * e.unit_suns("carbon")
    assert radius * e.length_m("carbon") / 1000 == pytest.approx(e.slow_radius_km(suns, "carbon"), rel=1e-4)
    assert e.slow_mass_suns(e.LEAST_X, "carbon") == pytest.approx(suns, rel=1e-4)


def test_at_x_of_one_the_electrons_fly_at_71_per_cent_of_light():
    assert f"{100 / math.sqrt(1 + 1):.0f}" == "71"


def test_the_pressures_are_carried_step_by_step():
    """The full pressure of the electron gas, ``x(2x² − 3)√(1 + x²) + 3·arsinh x``: 5/3 and 4/3 at its ends."""

    def pressure(x: float) -> float:
        return x * (2 * x * x - 3) * math.sqrt(1 + x * x) + 3 * math.asinh(x)

    def power(x: float) -> float:
        # Density goes as x³.
        return math.log(pressure(x * 1.001) / pressure(x)) / math.log(1.001**3)

    assert power(0.05) == pytest.approx(5 / 3, abs=2e-3)
    assert power(200.0) == pytest.approx(4 / 3, abs=1e-3)
    # Half the radius: eight times the density; 32 times the push of slow electrons, 16 of fast ones; and the
    # weight to carry, as M²/R⁴, 16 times.
    assert [round(8**power, 9) for power in (5 / 3, 4 / 3)] == [32, 16] and 2**4 == 16


def test_a_star_takes_some_hundred_steps(monkeypatch):
    calls = []
    filling = e._filling
    monkeypatch.setattr(e, "_filling", lambda y: calls.append(y) or filling(y))
    for x in (0.4, 2.0, 30.0):
        calls.clear()
        e.star(x)
        # Four looks at the density a step.
        assert 60 <= len(calls) / 4 <= 120
    assert e.HALVINGS == 48


def test_a_finer_step_moves_no_star(monkeypatch):
    before = [e.star(x) for x in (0.2, 3.0, 50.0)]
    monkeypatch.setattr(e, "FINENESS", 160)
    for old, x in zip(before, (0.2, 3.0, 50.0), strict=True):
        assert e.star(x) == pytest.approx(old, rel=2e-5)


def test_what_the_page_does_not_take_is_refused():
    page = e.Dwarf()
    for mass in (0.19, 1.61, math.nan):
        with pytest.raises(ValueError, match=r"0\.2 to 1\.6 suns"):
            replace(page, mass_suns=mass)
    with pytest.raises(ValueError, match="carbon or of iron"):
        replace(page, matter="gold")
    for x in (0.0, 2e4, math.inf):
        with pytest.raises(ValueError, match="the middle's x"):
            e.star(x)


def test_the_checks_hold_and_say_how_near():
    off = {}
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        off[case.key] = measured / expected - 1
        assert abs(off[case.key]) <= case.tolerance, case.key
    assert f"{100 * off['limit']:.1f}" == "-0.3" and f"{100 * off['iron']:.1f}" == "-0.3"
    assert f"{100 * off['sirius']:.1f}" == "-0.9" and f"{100 * off['eridani']:.1f}" == "-0.1"
    assert abs(off["one_sun"]) < 0.001 and abs(off["heavy"]) < 0.007
    by_key = {case.key: case for case in checks.CASES}
    assert f"{by_key['one_sun'].setting['mass_suns']:.4f}" == "1.0168"
    assert f"{by_key['one_sun'].expected():.0f}" == "5589"
    assert f"{by_key['heavy'].setting['mass_suns']:.4f}" == "1.3666"
    assert f"{by_key['heavy'].expected():.0f}" == "993"
    assert f"{by_key['iron'].expected():.2f}" == "1.26"
