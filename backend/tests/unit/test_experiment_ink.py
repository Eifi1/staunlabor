"""The branching ink's engine against a second computation, and every figure its
page states.

Written again here: the jump's endpoints against the walk of single steps,
counted exactly over every pair of draws; the distance map against the
distances to every particle; the launch ring against every lattice point on
it; the radius of gyration directly; the dimension of a line and of a filled
disc; the generator against the forest's.
"""

from __future__ import annotations

import math
from collections import Counter
from math import comb

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import forest_fire
from staunlabor.domain.experiments import ink_fractal as ink

pytestmark = pytest.mark.unit

EXHIBIT = (ink.EXHIBIT_PARTICLES, ink.EXHIBIT_STICKING, ink.EXHIBIT_SEED)


def _walk_counts(k: int) -> Counter[tuple[int, int]]:
    """Where k single steps lead, counted over all 4^k of them."""
    counts: Counter[tuple[int, int]] = Counter({(0, 0): 1})
    for _ in range(k):
        nxt: Counter[tuple[int, int]] = Counter()
        for (x, y), n in counts.items():
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nxt[(x + dx, y + dy)] += n
        counts = nxt
    return counts


def _grown_run(particles: int, sticking: float, seed: int) -> ink._Growth:
    run = ink._Growth(sticking, seed)
    while len(run.xs) < particles:
        run.walk()
    return run


def test_the_exhibit_grows_two_thousand_particles_sticking_at_once_from_the_seed_1981():
    assert EXHIBIT == (2000, 1.0, 1981)
    assert (ink.MOST_PARTICLES, ink.LEAST_STICKING) == (5000, 0.05)
    # Launched five lattice steps beyond the farthest particle, removed at three times that.
    assert (ink.LAUNCH_GAP, ink.KILL_FACTOR) == (5, 3)
    assert ink.FIT_BASE == (50, 59, 71, 84)
    assert ink.DLA_DIMENSION == 1.71
    # The page's answer: twice as wide, 2^1.71 ≈ 3.3 times the particles, a filled disc 4.
    assert round(2**ink.DLA_DIMENSION, 1) == 3.3 and 2**2 == 4


def test_the_generator_is_mulberry32_as_the_forest_draws_it():
    assert ink.words(1, 1)[0] / 2**32 == 0.6270739405881613
    assert tuple(w / 2**32 for w in ink.words(1957, 300)) == forest_fire.uniforms(1957, 300)
    assert tuple(w / 2**32 for w in ink.words(2**32 - 1, 8)) == forest_fire.uniforms(2**32 - 1, 8)


@pytest.mark.parametrize("k", [1, 2, 3, 5, 8])
def test_a_jump_of_k_steps_lands_exactly_where_k_single_steps_lead(k):
    # Every pair of k-bit draws, fed to the jump: the endpoints counted over
    # them are the single steps' counts over all 4^k walks, place for place.
    run = ink._Growth(1.0, 0)
    landed: Counter[tuple[int, int]] = Counter()
    for a in range(1 << k):
        for b in range(1 << k):
            draws = iter((a << (32 - k), b << (32 - k)))
            run.word = lambda draws=draws: next(draws)  # type: ignore[method-assign]
            landed[run.jump(0, 0, k)] += 1
    assert landed == _walk_counts(k)


def test_a_long_jump_moves_each_diagonal_by_twice_a_binomial_count_minus_k():
    # k = 40: one whole draw and the top 8 bits of the next, for each diagonal.
    run = ink._Growth(1.0, 0)
    draws = iter((0xFFFFFFFF, 0xFF000000, 0, 0))
    run.word = lambda: next(draws)  # type: ignore[method-assign]
    assert run.jump(0, 0, 40) == (0, 40)  # x + y moved by +40, x − y by −40


def test_the_binomial_counts_are_the_ones_among_the_bits():
    run = ink._Growth(1.0, 1981)
    seen = Counter(run.binomial(6) for _ in range(64 * 200))
    for ones, n in seen.items():
        assert abs(n / (64 * 200) - comb(6, ones) / 64) < 0.02


def test_every_walker_starts_on_the_ring_and_every_point_of_it_is_drawn():
    run = ink._Growth(1.0, 7)
    radius = 6
    ring = {(x, y) for x in range(-8, 9) for y in range(-8, 9) if radius**2 <= x * x + y * y < (radius + 1) ** 2}
    drawn = Counter(run.launch(radius) for _ in range(4000))
    assert set(drawn) == ring
    mean = 4000 / len(ring)
    assert all(abs(n - mean) < 0.4 * mean for n in drawn.values())


def test_the_distance_map_is_each_place_s_distance_to_the_nearest_particle():
    run = _grown_run(300, 1.0, 7)
    reach = math.isqrt(run.reach2) + 4
    for x in range(-reach, reach + 1):
        for y in range(-reach, reach + 1):
            near = min(abs(x - px) + abs(y - py) for px, py in zip(run.xs, run.ys, strict=True))
            assert run.near[(x + ink._HALF) * ink._SIDE + y + ink._HALF] == min(near, ink._NEAR)


@pytest.mark.parametrize(("particles", "sticking", "seed"), [(400, 1.0, 1981), (300, 0.5, 7), (120, 0.05, 2**32 - 1)])
def test_every_particle_sticks_next_to_an_earlier_one_on_a_place_of_its_own(particles, sticking, seed):
    c = ink.grow(particles, sticking, seed)
    assert (c.xs[0], c.ys[0]) == (0, 0) and len(c.xs) == particles
    places = set()
    for x, y in zip(c.xs, c.ys, strict=True):
        if places:
            assert {(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)} & places
        assert (x, y) not in places
        places.add((x, y))
    # Each stuck particle took one sticking try that held; the rest failed.
    assert c.contacts >= particles - 1
    assert c.walkers - c.killed == particles - 1


def test_a_lone_seed_sends_no_walker():
    c = ink.grow(1, 1.0, 0)
    assert (c.xs, c.ys, c.walkers, c.steps) == ((0,), (0,), 0, 0)


def test_the_radius_of_gyration_from_running_sums_is_the_direct_one():
    c = ink.grow(400, 1.0, 1981)
    radii = ink.gyration_radii(c)
    for n in (1, 2, 17, 400):
        mx = sum(c.xs[:n]) / n
        my = sum(c.ys[:n]) / n
        direct = math.sqrt(sum((x - mx) ** 2 + (y - my) ** 2 for x, y in zip(c.xs[:n], c.ys[:n], strict=True)) / n)
        assert radii[n - 1] == pytest.approx(direct, rel=1e-12, abs=1e-12)


def test_the_fit_s_counts_are_a_quarter_doubling_apart_from_50():
    assert ink.ladder(1000) == (50, 59, 71, 84, 100, 118, 142, 168, 200, 236, 284, 336, 400, 472, 568, 672, 800, 944)
    assert ink.ladder(70) == (50, 59)


def test_a_line_measures_one_and_a_filled_disc_two():
    line = ink.Cluster(xs=tuple(range(2000)), ys=(0,) * 2000, walkers=0, killed=0, contacts=0, steps=0)
    assert ink.dimension(line) == pytest.approx(1.0, abs=0.01)
    disc = sorted(((x, y) for x in range(-30, 31) for y in range(-30, 31)), key=lambda p: (p[0] ** 2 + p[1] ** 2, p))
    filled = ink.Cluster(
        xs=tuple(p[0] for p in disc), ys=tuple(p[1] for p in disc), walkers=0, killed=0, contacts=0, steps=0
    )
    assert ink.dimension(filled) == pytest.approx(2.0, abs=0.02)


def test_the_exhibit_s_cluster_measures_1_729_and_reaches_86_lattice_steps():
    c = ink.grow(*EXHIBIT)
    assert round(ink.dimension(c), 3) == 1.729
    assert round(ink.radius(c), 1) == 86.4
    assert round(ink.gyration_radii(c)[-1], 1) == 41.5
    assert (c.walkers, c.killed) == (2885, 886)


def test_the_newest_tenth_sticks_far_out_while_most_of_the_cluster_lies_inside():
    # The exhibit's cluster: 62 % of it within half its reach, only 8 % of its
    # newest 200 stuck there, 28 % in its outer fifth.
    inside, outside, everyone = ink.newest_places(ink.grow(*EXHIBIT))
    assert (round(100 * inside), round(100 * outside, 1), round(100 * everyone, 1)) == (8, 27.5, 61.8)
    # Written again: the newest against the reach as each arrived.
    c = ink.grow(400, 1.0, 1981)
    reach2, near = 0, 0
    for i, (x, y) in enumerate(zip(c.xs, c.ys, strict=True)):
        if i >= 360 and x * x + y * y < reach2 / 4:
            near += 1
        reach2 = max(reach2, x * x + y * y)
    assert ink.newest_places(c)[0] == near / 40


def test_at_the_sticking_probability_one_half_about_half_of_the_tries_stick():
    c = ink.grow(1000, 0.5, 1981)
    assert c.contacts == 2027
    share = (len(c.xs) - 1) / c.contacts
    assert abs(share - 0.5) < 3 * math.sqrt(0.25 / c.contacts)
    assert round(100 * abs(share - 0.5) / 0.5, 1) == 1.4


def test_the_fastest_ripple_is_the_growth_rate_s_maximum_at_pi_b_root_sigma_over_mu_v():
    for gap, speed in ((0.000508, 0.0025), (0.00005, 0.1), (0.002, 0.0001)):
        fastest = ink.fastest_wavelength_m(gap, speed)
        assert ink.fastest_by_search(gap, speed) == pytest.approx(fastest, rel=1e-7)
        k = 2 * math.pi / fastest
        rate = ink.growth_rate_per_s(k, gap, speed)
        assert rate > ink.growth_rate_per_s(1.01 * k, gap, speed) and rate > ink.growth_rate_per_s(0.99 * k, gap, speed)
        # The shortest ripple that still grows: √3 times the fastest one's wavenumber.
        assert ink.growth_rate_per_s(math.sqrt(3) * k, gap, speed) == pytest.approx(0, abs=1e-9 * rate)


def test_the_measured_cell_grows_fingers_of_20_3_mm_whose_half_lies_5_9_percent_under_the_fjords():
    fastest = ink.fastest_wavelength_m(ink.CELL_GAP_M, ink.CELL_SPEED_M_S)
    assert round(1000 * fastest, 1) == 20.3
    assert round(100 * abs(1000 * fastest / 2 - 10.8) / 10.8, 1) == 5.9
    # A narrower gap or a faster boundary: finer fingers.
    assert ink.fastest_wavelength_m(0.00025, 0.0025) < fastest
    assert ink.fastest_wavelength_m(ink.CELL_GAP_M, 0.01) < fastest


def test_saffman_and_taylor_s_finger_fills_half_the_channel_far_behind_its_tip():
    assert ink.FINGER_SHARE == 0.5
    assert ink.finger_half_width(0.0) == 0.0
    widths = [ink.finger_half_width(-x / 10) for x in range(31)]
    assert widths == sorted(widths)
    assert ink.finger_half_width(-3.0) == pytest.approx(0.5, abs=1e-4)
    assert 0.5 - ink.finger_half_width(-3.0) == pytest.approx(2 * 0.5 / math.pi * math.exp(-3 * math.pi), rel=1e-3)


@pytest.mark.parametrize(
    "call",
    [
        lambda: ink.grow(0),
        lambda: ink.grow(5001),
        lambda: ink.grow(10, 0.04),
        lambda: ink.grow(10, 1.01),
        lambda: ink.grow(10, 1.0, -1),
        lambda: ink.grow(10, 1.0, 2**32),
        lambda: ink.words(-1, 1),
        lambda: ink.dimension(ink.grow(60, 1.0, 1)),
        lambda: ink.fastest_wavelength_m(0.00004, 0.0025),
        lambda: ink.fastest_wavelength_m(0.000508, 0.2),
        lambda: ink.growth_rate_per_s(1.0, 0.000508, 0.0025, 0.0, 0.02),
        lambda: ink.finger_half_width(0.1),
        lambda: ink.finger_half_width(-1.0, 1.0),
    ],
)
def test_the_engine_refuses_what_lies_outside_its_bounds(call):
    with pytest.raises(ValueError):
        call()


def test_the_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in checks.results("ink")}
    assert set(found) == {"dimension", "sticking", "fastest", "fjord", "finger"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    d = found["dimension"]
    assert (round(d.measured, 3), round(100 * d.deviation, 1), round(100 * d.tolerance)) == (1.729, 1.1, 14)
    s = found["sticking"]
    assert (round(s.measured, 4), round(100 * s.deviation, 1), round(100 * s.tolerance, 1)) == (0.4928, 1.4, 6.7)
    f = found["fastest"]
    assert round(f.expected, 2) == 20.32 and f.deviation < 1e-6
    j = found["fjord"]
    assert (round(j.measured, 2), round(100 * j.deviation, 1), round(100 * j.tolerance, 1)) == (10.16, 5.9, 10.8)
    g = found["finger"]
    assert round(g.measured, 5) == 0.49997 and g.deviation < 1e-4
