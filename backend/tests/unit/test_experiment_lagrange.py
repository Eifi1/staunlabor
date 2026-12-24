"""The five Lagrange points' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: L1 and L2 of sun and earth 1.49 and 1.50 million
km from the earth, nearly four times as far as the moon; let go 15,000 km beside L2 gone after 122 days, a deviation
growing 2.7 times in some 23; 57 years at L3; loops of 222 years round the earth's L4 and 147 round Jupiter's, the
rock 2010 TK7's 395 longer than those; the limit of 24.96, an earth over 13,000 times heavier; the moon's L4 left
after 23 days without the Coriolis force, and kept for half a year with it; the hill's 73 m/s. The points against the
forces summed by hand in the frame at rest, the way against the conserved energy and against the roots, the ground
against ``W``; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lagrange_figures, lagrange_points

pytestmark = pytest.mark.unit

e = lagrange_points
YEAR_D = 365.25
#: How long 2010 TK7's loop round the earth's L4 takes, years, and its size, metres (Wikipedia, "706765 Ushas").
TK7_LOOP_Y = 395
TK7_M = 300
#: The page's other figures from outside the model. Wikipedia, "Jupiter trojan": 588 Achilles found by Max Wolf in
#: February 1906; "The total number of Jupiter trojans larger than 1 km in diameter is believed to be about 1 million".
ACHILLES_YEAR = 1906
TROJANS_OVER_1_KM = 1_000_000
#: NASA, "Webb's Orbit": "This orbit (which takes Webb about 6 months to complete once)".
WEBB_LOOP_MONTHS = 6


def setup(pair: str = "earth", point: str = "L2", offset: float = 1.0, ratio: float | None = None) -> e.Setup:
    return e.Setup(pair, e.PAIRS[pair].ratio if ratio is None else ratio, point, offset)


def energy(mu: float, x: float, y: float) -> float:
    """``W``: pulls and centrifugal push as one landscape, by hand."""
    return (x * x + y * y) / 2 + (1 - mu) / math.hypot(x + mu, y) + mu / math.hypot(x - 1 + mu, y)


def test_the_page_starts_one_per_cent_beside_the_webb_telescope_s_point():
    assert setup() == e.Setup()
    f = lagrange_figures(e.Setup())
    assert f"{f.smaller_km / 1e6:.2f}" == "1.50"
    assert f"{f.start_km:.0f}" == "15015"
    assert f.left and f"{f.time_d:.0f}" == "122"
    assert f"{f.growth_d:.1f}" == "23.4" and f.loop_d is None and f.hill_d is None


@pytest.mark.parametrize("pair", ["earth", "jupiter", "moon"])
@pytest.mark.parametrize("point", e.POINTS)
def test_at_each_point_both_pulls_together_are_what_the_circle_demands(pair: str, point: str):
    """In the frame at rest: the pulls' sum is the centripetal acceleration ``Ω²·r`` towards the centre of mass."""
    mu = e.share(e.PAIRS[pair].ratio)
    x, y = e.place(mu, point)
    pull = [0.0, 0.0]
    for mass, at in ((1 - mu, -mu), (mu, 1 - mu)):
        away = math.hypot(x - at, y)
        pull[0] -= mass * (x - at) / away**3
        pull[1] -= mass * y / away**3
    assert pull == pytest.approx([-x, -y], abs=1e-11)


def test_l1_and_l2_lie_nearly_four_times_as_far_as_the_moon_and_the_cube_root_says_so():
    near, far = lagrange_figures(setup(point="L1")), lagrange_figures(setup())
    assert (f"{near.smaller_km / 1e6:.2f}", f"{far.smaller_km / 1e6:.2f}") == ("1.49", "1.50")
    moon_km = e.PAIRS["moon"].distance_km
    assert 3.85 < near.smaller_km / moon_km < far.smaller_km / moon_km < 4
    short = 149.598e6 * (e.share(332_946.0487) / 3) ** (1 / 3)
    assert near.smaller_km < short < far.smaller_km


def test_l4_and_l5_are_as_far_from_both_as_the_two_from_each_other():
    for pair, point in (("earth", "L4"), ("moon", "L5")):
        f = lagrange_figures(setup(pair, point))
        assert f.smaller_km == pytest.approx(e.PAIRS[pair].distance_km, rel=1e-12)
        assert f.larger_km == pytest.approx(e.PAIRS[pair].distance_km, rel=1e-12)


def test_a_deviation_grows_in_23_days_at_l1_and_l2_and_in_57_years_at_l3():
    for point in ("L1", "L2"):
        assert f"{lagrange_figures(setup(point=point)).growth_d:.0f}" == "23"
    assert f"{lagrange_figures(setup(point='L3')).growth_d / YEAR_D:.0f}" == "57"


@pytest.mark.parametrize("point", ["L2", "L3"])
def test_the_way_itself_grows_as_the_roots_say(point: str):
    """Between two moments well after the start and well before the end, where only the growing part is left."""
    s = setup(point=point, offset=0.01)
    mu, way = e.share(s.ratio), e.run(s)
    x, y = e.place(mu, point)
    gone = min(1.0, math.hypot(x - 1 + mu, y))
    away = [(t, math.hypot(a - x, b - y) / gone) for t, a, b in way.path]
    middle = [(t, d) for t, d in away if 0.001 < d < 0.02]
    (t0, d0), (t1, d1) = middle[0], middle[-1]
    assert math.log(d1 / d0) / (2 * math.pi * (t1 - t0)) == pytest.approx(e.rates(mu, point).growth, rel=0.02)


def test_every_probe_beside_l1_l2_or_l3_leaves():
    for ratio in (10.0, 81.3, 1e6):
        for point in ("L1", "L2", "L3"):
            for offset in (0.1, 20.0):
                assert e.run(setup("moon", point, offset, ratio)).left


def test_beside_l4_and_l5_it_stays_and_a_small_loop_takes_222_and_147_years():
    for point in ("L4", "L5"):
        f = lagrange_figures(setup(point=point))
        assert not f.left and f.growth_d is None and f"{f.loop_d / YEAR_D:.0f}" == "222"
        assert f.farthest_km < 1.01 * f.start_km
    f = lagrange_figures(setup("jupiter", "L4", 10.0))
    assert not f.left and f"{f.loop_d / YEAR_D:.0f}" == "147"
    assert f.loop_d / YEAR_D < TK7_LOOP_Y and TK7_LOOP_Y > 222 and TK7_M == 300


def test_the_figures_told_of_real_companions_and_of_webb_are_the_sources():
    assert (ACHILLES_YEAR, TROJANS_OVER_1_KM) == (1906, 1_000_000)
    # Webb's wide loop takes longer than a deviation needs to carry it off: hence the steering.
    assert WEBB_LOOP_MONTHS == 6 and lagrange_figures(setup()).time_d < WEBB_LOOP_MONTHS * YEAR_D / 12


def test_a_small_loop_ends_where_it_began():
    s = setup("jupiter", "L4", 1.0)
    way = e.run(s)
    x, y = e.place(e.share(s.ratio), "L4")
    start = math.hypot(way.path[0][1] - x, way.path[0][2] - y)
    # Two loops: back within a few hundredths of the start's distance, less than the fast swing on top.
    assert math.dist(way.path[0][1:], way.path[-1][1:]) < 0.15 * start


def test_l4_and_l5_hold_from_24_96_on():
    assert f"{e.limit_ratio():.2f}" == "24.96"
    assert e.rates(e.share(24.95), "L4").growth > 0 and e.rates(e.share(24.97), "L5").growth == 0
    assert e.PAIRS["earth"].ratio / e.limit_ratio() > 13_000
    assert f"{e.PAIRS['moon'].ratio:.0f}" == "81" and f"{e.PAIRS['earth'].ratio / 1000:.0f}" == "333"
    # As a share of the whole mass: the 0.0385 often quoted.
    assert f"{e.share(e.limit_ratio()):.4f}" == "0.0385"
    heavy = lagrange_figures(setup("moon", "L4", 5.0, 10.0))
    assert heavy.left and heavy.loop_d is None and heavy.growth_d is not None


def test_just_above_the_limit_only_a_small_deviation_holds():
    assert not e.run(setup("moon", "L4", 1.0, 25.0)).left
    assert e.run(setup("moon", "L4", 20.0, 25.0)).left
    # Just below it the loops grow, too slowly for the time shown.
    slow = lagrange_figures(setup("moon", "L4", 1.0, 24.9))
    assert not slow.left and slow.loop_d is None and slow.farthest_km > 5 * slow.start_km


def test_without_the_coriolis_force_the_probe_leaves_the_moon_s_l4_after_23_days():
    f = lagrange_figures(setup("moon", "L4", 5.0))
    assert f"{f.hill_d:.0f}" == "23"
    # With it: half a year, and never farther than a third more than at the start.
    assert not f.left and f"{f.time_d / YEAR_D:.1f}" == "0.5" and f.farthest_km < 1.34 * f.start_km


def test_the_ground_is_highest_at_l4_and_l5_and_the_hill_is_worth_73_m_s():
    heights = {deg: e.ground(math.radians(deg)) for deg in range(1, 360)}
    assert max(range(1, 180), key=heights.__getitem__) == 60 and max(range(181, 360), key=heights.__getitem__) == 300
    assert min(range(60, 301), key=heights.__getitem__) == 180
    assert f"{lagrange_figures(setup(point='L4')).hill_m_s:.0f}" == "73"
    # The negative of W along the circle round the larger body, for the smaller one's share.
    mu = 0.01
    drop = energy(mu, -1 - mu, 0.0) - energy(mu, 0.5 - mu, math.sqrt(0.75))
    assert drop / mu == pytest.approx(heights[60] - heights[180], rel=1e-10)


def test_the_way_keeps_its_energy():
    """The Coriolis force does no work: ``½v² − W`` stays, the speed taken from the kept places."""
    s = setup("moon", "L4", 10.0)
    mu, way = e.share(s.ratio), e.run(s)
    first = energy(mu, *way.path[0][1:])
    for (t0, x0, y0), (_, x, y), (t1, x1, y1) in zip(way.path[1:-3], way.path[2:-2], way.path[3:-1], strict=True):
        square = ((x1 - x0) ** 2 + (y1 - y0) ** 2) / (2 * math.pi * (t1 - t0)) ** 2
        assert square / 2 - energy(mu, x, y) == pytest.approx(-first, abs=2e-6)


def test_on_the_point_itself_the_probe_stands_still():
    for point in e.POINTS:
        way = e.run(setup(point=point, offset=0.0))
        assert not way.left and way.farthest == 0 and way.path[0][1:] == way.path[-1][1:]
    assert lagrange_figures(setup(point="L4", offset=0.0)).hill_d is None


def test_what_cannot_be_is_refused():
    for bad, words in (
        ({"pair": "mars"}, "sun and earth"),
        ({"ratio": 9.0}, "10 to 1,000,000 times"),
        ({"ratio": math.nan}, "10 to 1,000,000 times"),
        ({"point": "L6"}, "L1 to L5"),
        ({"offset_pct": -0.1}, "naught to 20"),
        ({"offset_pct": 20.1}, "naught to 20"),
    ):
        with pytest.raises(ValueError, match=words):
            e.Setup(**bad)
    for angle in (0.0, 2 * math.pi, math.nan):
        with pytest.raises(ValueError, match="once round"):
            e.ground(angle)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("lagrange")}
    assert list(by_key) == ["webb", "moon", "growth", "far_side", "trojans", "limit"]
    words = {k: f"{r.expected:.0f}" for k, r in by_key.items()}
    assert words["webb"] == "1501533" and words["moon"] == "58019"
    assert words["far_side"] == "20703" and words["trojans"] == "53845"
    assert f"{by_key['growth'].expected:.1f}" == "23.2" and f"{by_key['growth'].measured:.1f}" == "23.4"
    assert f"{by_key['limit'].expected:.5f}" == "24.95994"
    assert f"{by_key['webb'].expected / 149.598e6:.6f}" == "0.010037"
    assert f"{by_key['moon'].expected / 384_400:.5f}" == "0.15093"
    for r in by_key.values():
        assert r.deviation <= r.tolerance
