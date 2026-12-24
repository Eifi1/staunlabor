"""The engine of the moon too close to its planet against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the start's
ice heap that holds 186 300 km from Saturn; the three limits' numbers and what
follows from them at Saturn, the earth and Jupiter; the last shape and how the
heap grows towards it; the density Saturn's rings and inner moons would need;
what a firm moon must bear; the ring that closes after 33.5 rounds; and the
checks' figures held to their words. Beside them the engine against itself by
other ways: the integrals by quadrature, the level surface, the strength summed
over half a ball, the pieces' flight stepped by hand.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import roche_figures, roche_limit

pytestmark = pytest.mark.unit

Setup = roche_limit.Setup
PAGE = Setup()
SATURN_KM = roche_limit.RADIUS_KM["saturn"]


def test_the_page_starts_with_a_heap_of_ice_that_holds():
    assert (PAGE.planet, PAGE.body, PAGE.distance, PAGE.density, PAGE.radius_km) == ("saturn", "loose", 3.2, 917, 200)
    f = roche_figures(PAGE)
    assert f.state == "whole" and f.axes is not None
    assert f"{f.distance_km:.0f}" == "186342" and f"{f.loose_km:.0f}" == "129849"
    assert f"{f.axes[0] / f.axes[2]:.2f}" == "1.13"
    assert roche_figures(Setup(distance=2.22)).state == "torn" and roche_figures(Setup(distance=2.23)).state == "whole"


def test_the_three_limits_are_1_26_1_44_and_2_455():
    assert f"{roche_limit.STILL:.2f}" == "1.26" and f"{roche_limit.LOCKED:.2f}" == "1.44"
    assert f"{roche_limit.LOOSE:.3f}" == "2.455" and f"{roche_limit.LOOSE:.2f}" == "2.46"
    # Roche's own 2.44 is half a hundredth short; rubble with friction gives way at about 2.2.
    assert 0.005 < 1 - 2.44 / roche_limit.LOOSE < 0.007 and roche_limit.RUBBLE == 2.2
    # A moon as dense as the planet: the numbers are the distances in planet's radii.
    f = roche_figures(Setup(density=687.0))
    assert f.still_km / SATURN_KM == pytest.approx(2 ** (1 / 3)) and f.locked_km / SATURN_KM == pytest.approx(
        3 ** (1 / 3)
    )
    assert f.loose_km / SATURN_KM == pytest.approx(roche_limit.LOOSE)


def test_at_the_firm_limit_the_tide_equals_the_moon_s_own_pull_two_parts_planet_one_part_turning():
    at = roche_limit.LOCKED * (687 / 917) ** (1 / 3)
    s = Setup(body="firm", distance=at)
    x, d = 1000.0 * s.radius_km, 1000.0 * at * SATURN_KM
    gm = 4 / 3 * math.pi * roche_limit.G * 687.0 * (1000 * SATURN_KM) ** 3
    planet, turning = 2 * gm * x / d**3, roche_limit.rate(s) ** 2 * x
    assert planet == pytest.approx(2 * turning)
    assert planet + turning == pytest.approx(4 / 3 * math.pi * roche_limit.G * 917.0 * x)
    assert roche_figures(s).tide == pytest.approx(1)
    # The planet's pull, not made linear, differs by the moon's size over the distance only.
    exact = gm / (d - x) ** 2 - gm / d**2
    assert exact == pytest.approx(planet, rel=4 * x / d)


def test_the_ellipsoid_s_pull_is_the_integral_of_its_shape():
    b, c = 0.7, 0.55
    steps = 200_000

    def by_quadrature(axis: float) -> float:
        # u = v/(1 − v) runs from naught to infinity; the midpoint rule in v.
        total = 0.0
        for k in range(steps):
            v = (k + 0.5) / steps
            u = v / (1 - v)
            total += 1 / ((axis * axis + u) * math.sqrt((1 + u) * (b * b + u) * (c * c + u))) / (1 - v) ** 2
        return b * c * total / steps

    symbols = roche_limit.index_symbols(b, c)
    for axis, symbol in zip((1.0, b, c), symbols, strict=True):
        assert symbol == pytest.approx(by_quadrature(axis), rel=1e-5)
    assert sum(symbols) == pytest.approx(2)
    # A ball pulls alike along all three axes: two thirds.
    assert roche_limit.index_symbols(0.9999, 0.9998) == pytest.approx((2 / 3, 2 / 3, 2 / 3), abs=1e-3)


def test_a_loose_moon_s_surface_is_level_on_all_three_axes():
    for at in (2.46, 2.8, 4.0, 7.0):
        axes = roche_limit.shape(at)
        assert axes is not None
        long, wide, thin = axes
        assert long > wide > thin and long * wide * thin == pytest.approx(1)
        first, second, third = roche_limit.index_symbols(wide / long, thin / long)
        tide = 4 / (3 * at**3)
        level = 2 * wide**2 * second
        assert long**2 * (2 * first - 3 * tide) == pytest.approx(level, rel=1e-9)
        assert thin**2 * (2 * third + tide) == pytest.approx(level, rel=1e-9)
    assert roche_limit.shape(2.45) is None


def test_the_last_shape_is_1_to_0_51_to_0_48_and_no_other_bears_more_tide():
    thin = roche_limit.LAST_SHAPE
    assert f"{roche_limit.LAST_WIDTH:.2f}" == "0.51" and f"{thin:.2f}" == "0.48"
    assert f"{roche_limit.MOST_TIDE:.4f}" == "0.0901" and f"{roche_limit.LAST_LENGTH:.2f}" == "1.59"
    # Found again: by the golden section between a flat and a round one.
    low, high, share = 0.4, 0.6, (math.sqrt(5) - 1) / 2
    for _ in range(40):
        a, b = high - share * (high - low), low + share * (high - low)
        if roche_limit.balance(a)[1] > roche_limit.balance(b)[1]:
            high = b
        else:
            low = a
    assert (low + high) / 2 == pytest.approx(thin, abs=1e-6)


def test_the_heap_grows_4_percent_then_40_then_twice_as_long():
    def longer(at: float) -> float:
        axes = roche_limit.shape(at)
        assert axes is not None
        return axes[0] / axes[2]

    assert f"{100 * (longer(2 * roche_limit.LOOSE) - 1):.0f}" == "4"
    assert f"{100 * (longer(1.1 * roche_limit.LOOSE) - 1):.0f}" == "40"
    assert 2.05 < longer(roche_limit.LOOSE) < 2.1
    # At its limit the tide on a ball would be a fifth of its own pull.
    assert f"{(roche_limit.LOCKED / roche_limit.LOOSE) ** 3:.2f}" == "0.20"


def test_at_the_a_ring_s_edge_a_loose_heap_needs_785_kg_a_cubic_metre_and_with_friction_560():
    edge = roche_limit.RINGS_KM[2][1]
    assert edge == 136_780.0
    assert f"{roche_limit.density_at('saturn', edge / SATURN_KM, roche_limit.LOOSE):.0f}" == "785"
    with_friction = roche_limit.density_at("saturn", edge / SATURN_KM, roche_limit.RUBBLE)
    assert round(with_friction, -1) == 560
    # Solid ice with friction would hold to 116 400 km, within the B ring.
    assert round(roche_limit.limit_km(PAGE, roche_limit.RUBBLE), -2) == 116_400
    assert roche_figures(PAGE).loose_km < edge
    # The main rings reach from 1.28 to 2.35 radii, and the needed density grows inwards.
    assert f"{roche_limit.RINGS_KM[0][0] / SATURN_KM:.2f}" == "1.28" and f"{edge / SATURN_KM:.2f}" == "2.35"
    assert roche_limit.density_at("saturn", 2.0, roche_limit.LOOSE) > 917


def test_pan_atlas_prometheus_and_pandora_are_within_their_loose_limit_the_next_three_are_not():
    needed = [roche_limit.density_at("saturn", km / SATURN_KM, roche_limit.LOOSE) for km, _ in roche_limit.MOONS]
    within = [density < least for (_, density), least in zip(roche_limit.MOONS, needed, strict=True)]
    assert within == [True] * 4 + [False] * 3
    pan_km, pan_density = roche_limit.MOONS[0]
    assert pan_density == 420.0 and f"{needed[0]:.0f}" == "842"
    pan = Setup(body="firm", distance=pan_km / SATURN_KM, density=pan_density, radius_km=14.0)
    f = roche_figures(pan)
    # Firm, its own gravity is enough: no strength, and stones stay lying.
    assert f.state == "firm" and f.strength_pa == 0.0 and f.distance_km < f.loose_km
    # 34 by 32 by 20 km: a ball of the same volume is 28 km across.
    assert 27 < 2 * (17 * 16 * 10) ** (1 / 3) < 29


def test_what_a_firm_moon_bears_grows_with_the_square_of_its_radius():
    small, large = (roche_figures(Setup(body="firm", distance=1.1, radius_km=r)) for r in (1.0, 200.0))
    assert small.state == large.state == "lifting"
    assert f"{small.strength_pa:.0f}" == "40" and f"{large.strength_pa / 1e6:.1f}" == "1.6"
    assert large.strength_pa == pytest.approx(200**2 * small.strength_pa)


def test_the_strength_is_the_tide_less_gravity_summed_over_half_the_ball():
    s = Setup(body="firm", distance=1.1, radius_km=1.0)
    r, slices = 1000.0, 20_000
    net = 3 * roche_limit.rate(s) ** 2 - 4 / 3 * math.pi * roche_limit.G * s.density
    step = r / slices
    pull = sum(
        s.density * net * x * math.pi * (r * r - x * x) * step for x in ((k + 0.5) * step for k in range(slices))
    )
    assert roche_limit.strength_pa(s) == pytest.approx(pull / (math.pi * r * r), rel=1e-6)


def test_the_comet_of_1992_passed_jupiter_far_within_its_limit_and_17_pascals_would_have_held_it():
    # Just over 40 000 km above the clouds, 71 492 km from the middle at the equator.
    away = (71_492 + 40_000) / roche_limit.RADIUS_KM["jupiter"]
    loose = roche_figures(Setup(planet="jupiter", distance=away, density=500.0, radius_km=1.0))
    assert loose.state == "torn" and loose.distance_km < 0.5 * loose.loose_km
    assert f"{loose.strength_pa:.0f}" == "17"


def test_the_pieces_close_the_ring_after_33_and_a_half_rounds_or_18_days():
    f = roche_figures(Setup(distance=2.2))
    assert f"{f.close_rounds:.1f}" == "33.5" and f"{f.close_days:.0f}" == "18"
    # A piece x further out falls 12π·x behind in every round and is back where it was outwards.
    assert roche_limit.drift(1.0, 0.0, 1.0) == pytest.approx((1.0, -12 * math.pi))
    # The two tips together have then gone once round the planet.
    tip = roche_limit.LAST_LENGTH * 200.0
    ahead, behind = (roche_limit.drift(x, 0.0, f.close_rounds)[1] for x in (-tip, tip))
    assert ahead - behind == pytest.approx(2 * math.pi * f.distance_km, rel=0.01)


def test_the_flight_solves_the_clohessy_wiltshire_equations():
    """``ẍ = 3x + 2ẏ``, ``ÿ = −2ẋ`` with ``n = 1``, stepped by the midpoint rule from rest."""
    x, y, u, v = 0.8, 0.3, 0.0, 0.0
    steps = 20_000
    h = 2 * math.pi * 0.7 / steps
    for _ in range(steps):
        mx, mu, mv = x + h / 2 * u, u + h / 2 * (3 * x + 2 * v), v - h * u
        x, y = x + h * mu, y + h * mv
        u, v = u + h * (3 * mx + 2 * mv), v - 2 * h * mu
    assert roche_limit.drift(0.8, 0.3, 0.7) == pytest.approx((x, y), rel=1e-5)


def test_the_earth_s_limit_for_our_moon_is_a_twentieth_of_its_distance():
    f = roche_figures(Setup(planet="earth", density=3344.0, distance=3.0))
    assert f"{f.loose_km:.0f}" == "18478"
    assert 20 < 384_399 / f.loose_km < 21


def test_the_engine_refuses_what_is_no_moon():
    for wrong, words in (
        ({"planet": "mars"}, "saturn, jupiter or earth"),
        ({"body": "soft"}, "loose or firm"),
        ({"distance": 1.0}, "planet's radii away"),
        ({"distance": math.nan}, "planet's radii away"),
        ({"density": 200.0}, "density is 300 to 4000"),
        ({"radius_km": 600.0}, "radius is 1 to 500"),
    ):
        with pytest.raises(ValueError, match=words):
            Setup(**wrong)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="more than naught"):
        roche_limit.shape(math.nan)
    with pytest.raises(ValueError, match="more than naught"):
        roche_limit.density_at("saturn", 0.0, 1.0)
    with pytest.raises(ValueError, match="fall from 1"):
        roche_limit.index_symbols(0.5, 0.6)


def test_the_six_checks_hold():
    found = results("roche")
    assert [r.key for r in found] == ["still", "earth", "torn", "stones", "pan", "ring"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("roche")}
    assert f"{found['still'].expected:.0f}" == "9483"
    assert found["earth"].expected == 18_470.0 and f"{found['earth'].measured:.0f}" == "18478"
    assert found["torn"].expected == 0.090068 and f"{found['torn'].measured:.6f}" == "0.090093"
    assert f"{100 * (found['torn'].measured / 0.090068 - 1):.2f}" == "0.03"
    assert f"{found['stones'].expected:.0f}" == "76278"
    assert f"{found['pan'].expected:.1f}" == "13.8" and f"{found['pan'].measured:.2f}" == "13.84"
    assert f"{100 * (found['pan'].measured / found['pan'].expected - 1):.1f}" == "0.3"
    assert f"{found['ring'].expected:.1f}" == "33.5"
