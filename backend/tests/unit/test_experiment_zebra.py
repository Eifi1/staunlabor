"""How the zebra gets its stripes: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Schnakenberg's
reaction with A = 0.05 resting at u* = A + B, the zebra's 1.6 and 0.605, stable
without spreading across the page's B; the zebra's marginal rates 0.9375,
2.56, −1.9375 and −2.56; Turing's condition, the zebra's least ratio 16.66 and
the cheetah's 7.63, none above B 1.71 at the page's twenty; equal speeds
damping every wave, the slowest at −0.81; the zebra's chemical wave-length
4.83 cells growing at 0.073, the band from 3.57 to 6.51, the cheetah's 5.97 at
0.328 (four and a half times as fast) from 2.91 to 11.67; the skin's 1,610
cells, 1,404 in the body and 206 in a tail of 8, 6, 4 and 2 cells, its closed
edge; the steps against the formula; the cheetah spotted after 40 time units,
1,000 steps, with 45 spots and 3 rings where its tail is 2 cells wide; the
zebra striped after 150, 3,750 steps, with 6 rings from where its tail is 4
cells wide; Turing's ring of 20 cells with 4 peaks against 4.14, of 40 with 8
against 8.28, and a wave on it growing as his (6.8) says; the widest strip
only rings grow on, 1.79 and 1.45 cells, and a 2-cell tail's waves across
slower than the fastest along it; the cost of one call; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import turing_patterns, zebra_figures

pytestmark = pytest.mark.unit

T = turing_patterns
ZEBRA = T.Coat()
CHEETAH = T.Coat(supply_b=T.CHEETAH_B)


def _run(coat: T.Coat, t: float) -> list[float]:
    """The skin's activator ``t`` time units after the start, the nearest whole
    step, in calls of at most :data:`MOST_CELL_STEPS` as the page's are."""
    u, v = T.start(coat)
    left = round(t / T.step_of(coat))
    most = T.MOST_CELL_STEPS // len(u)
    while left > 0:
        u, v = T.advance(coat, u, v, min(left, most))
        left -= min(left, most)
    return u


@cache
def _settled(supply_b: float, t: float) -> tuple[T.PatternFigures, int]:
    """The page's coat run to ``t`` from the page's seed: what it shows, and its steps."""
    coat = T.Coat(supply_b=supply_b)
    return T.pattern(coat, _run(coat, t)), round(t / T.step_of(coat))


def test_the_reaction_rests_at_its_even_state_and_is_stable_without_spreading():
    assert (T.SUPPLY_A, T.ZEBRA_B, T.CHEETAH_B) == (0.05, 1.55, 1.0)
    u, v = T.steady(T.ZEBRA_B)
    assert u == pytest.approx(1.6) and f"{v:.3f}" == "0.605" and v == pytest.approx(1.55 / 1.6**2)
    assert T.steady(T.CHEETAH_B)[0] == pytest.approx(1.05)
    fu, fv, gu, gv = T.jacobian(T.ZEBRA_B)
    assert (f"{fu:.4f}", f"{fv:.2f}", f"{gu:.4f}", f"{gv:.2f}") == ("0.9375", "2.56", "-1.9375", "-2.56")
    # Khudhair et al.'s matrix in their a = B − A, b = B + A: (a/b, b²; −(1 + a/b), −b²).
    a, b = T.ZEBRA_B - T.SUPPLY_A, T.ZEBRA_B + T.SUPPLY_A
    assert (fu, fv, gu, gv) == pytest.approx((a / b, b * b, -1 - a / b, -b * b))
    # Stable without spreading across the page's B: trace below naught, determinant above.
    for k in range(111):
        fu, fv, gu, gv = T.jacobian(0.9 + k / 100)
        assert fu + gv < 0 < fu * gv - fv * gu


def test_turing_s_condition_sets_the_least_ratio_and_equal_speeds_damp_every_wave():
    z, c = T.figures(ZEBRA), T.figures(CHEETAH)
    assert f"{z.critical:.2f}" == "16.66" and f"{c.critical:.2f}" == "7.63"
    assert z.ratio == 20.0 == c.ratio
    # Just below the ratio no wave grows; just above, a narrow band.
    below = T.Coat(d_v=0.25 * z.critical * 0.999)
    above = T.Coat(d_v=0.25 * z.critical * 1.001)
    assert T.band(below) is None and T.band(above) is not None
    # At the page's twenty the zebra's B makes a pattern up to 1.71, none from 1.72.
    assert T.band(T.Coat(supply_b=1.71)) is not None and T.band(T.Coat(supply_b=1.72)) is None
    # Equal speeds: every wave dies, the even one slowest, at the trace's half.
    equal = T.Coat(d_v=0.25)
    assert T.band(equal) is None and T.figures(equal).wavelength is None
    rates = [T.growth(equal, q / 100) for q in range(801)]
    assert max(rates) == rates[0] and f"{rates[0]:.2f}" == "-0.81"


def test_the_chemical_wave_length_grows_fastest_inside_its_band():
    z, c = T.figures(ZEBRA), T.figures(CHEETAH)
    assert z.wavelength is not None and z.rate is not None and c.wavelength is not None and c.rate is not None
    assert (f"{z.wavelength:.2f}", f"{z.rate:.3f}") == ("4.83", "0.073")
    assert (f"{z.shortest:.2f}", f"{z.longest:.2f}") == ("3.57", "6.51")
    assert (f"{c.wavelength:.2f}", f"{c.rate:.3f}") == ("5.97", "0.328")
    assert (f"{c.shortest:.2f}", f"{c.longest:.2f}") == ("2.91", "11.67")
    assert f"{c.rate / z.rate:.1f}" == "4.5"
    # The golden section's top against a scan of a hundred thousand waves.
    for coat in (ZEBRA, CHEETAH):
        q, rate = T.fastest(coat) or (0.0, 0.0)
        lo, hi = T.band(coat) or (0.0, 0.0)
        scan = max(T.growth(coat, lo + (hi - lo) * k / 100_000) for k in range(100_001))
        assert rate == pytest.approx(scan, rel=1e-9) and T.growth(coat, lo) == pytest.approx(0, abs=1e-12)
        assert T.wavelength(q) == pytest.approx(math.pi / math.asin(math.sqrt(q) / 2))
    assert zebra_figures(ZEBRA) == z
    assert T.wavelength(4.0) == 2.0 == T.wavelength(5.0)


def test_the_skin_is_a_body_and_a_tail_with_a_closed_edge():
    sk = T.skin()
    assert (len(sk.xs), sum(sk.body), len(sk.xs) - sum(sk.body)) == (1610, 1404, 206)
    assert sorted({len(c) for c in sk.columns}) == [2, 4, 6, 8]
    assert len(sk.columns[-1]) == 2 and len(sk.columns[0]) == 8
    # Neighbours are mutual, and a closed edge is the cell itself.
    for k, around in enumerate(sk.neighbours):
        for j in around:
            assert j == k or k in sk.neighbours[j]
    assert sum(1 for k, around in enumerate(sk.neighbours) if k in around) > 0
    # 3220 first-order equations: two a cell.
    assert 2 * len(sk.xs) == 3220


def test_a_step_is_euler_s_rule_with_the_noise_of_mulberry32():
    u, v = T.start(ZEBRA)
    u0, v0 = T.steady(T.ZEBRA_B)
    assert all(abs(x / u0 - 1) <= T.NOISE for x in u) and all(abs(x / v0 - 1) <= T.NOISE for x in v)
    assert T.start(ZEBRA) == (u, v) and T.start(T.Coat(seed=1)) != (u, v)
    nu, nv = T.advance(ZEBRA, u, v, 1)
    dt = T.step_of(ZEBRA)
    assert dt == 0.04 and T.step_of(T.Coat(d_v=0.5)) == 0.05
    k = 700
    e, w, s, n = T.skin().neighbours[k]
    r = u[k] * u[k] * v[k]
    assert nu[k] == u[k] + dt * (0.05 - u[k] + r + 0.25 * (u[e] + u[w] + u[s] + u[n] - 4 * u[k]))
    assert nv[k] == v[k] + dt * (1.55 - r + 5.0 * (v[e] + v[w] + v[s] + v[n] - 4 * v[k]))
    # Spreading moves the substances, it makes none: the step's change is the reaction's alone.
    made = sum(nu) - sum(u)
    assert made == pytest.approx(dt * sum(0.05 - x + x * x * y for x, y in zip(u, v, strict=True)))
    assert T.advance(ZEBRA, u, v, 0) == (u, v)


def test_the_cheetah_is_spotted_with_rings_at_the_tip_of_its_tail():
    seen, steps = _settled(T.CHEETAH_B, 40.0)
    assert steps == 1000
    assert (seen.kind, seen.spots, seen.rings, seen.ringed_width) == ("spots", 45, 3, 2)
    assert seen.dark_share == 1.0


def test_the_zebra_is_striped_with_rings_where_its_tail_is_four_cells_wide():
    seen, steps = _settled(T.ZEBRA_B, 150.0)
    assert steps == 3750
    assert (seen.kind, seen.rings, seen.ringed_width) == ("stripes", 6, 4)
    assert seen.dark_share <= T.STRIPE_SHARE and seen.light_share <= T.STRIPE_SHARE


def test_equal_speeds_leave_the_skin_even():
    equal = T.Coat(d_v=0.25)
    seen = T.pattern(equal, _run(equal, 20.0))
    assert seen.kind == "flat" and seen.amplitude < 1e-7
    assert T.pattern(ZEBRA, T.start(ZEBRA)[0]).kind == "flat"


def test_turing_s_ring_has_the_peaks_his_rule_gives():
    for cells, expected in ((20, 4), (40, 8)):
        coat = T.Coat(ring_cells=cells)
        u, _ = T.ring_run(coat, 200.0)
        assert T.peaks(coat, u) == expected
    z = T.figures(ZEBRA)
    assert z.wavelength is not None
    assert (f"{20 / z.wavelength:.2f}", f"{40 / z.wavelength:.2f}") == ("4.14", "8.28")
    u, _ = T.ring_run(T.Coat(ring_cells=20, supply_b=T.CHEETAH_B), 100.0)
    assert T.peaks(CHEETAH, u) == 3
    assert T.peaks(ZEBRA, [1.6] * 20) == 0 and T.peaks(ZEBRA, [2.0] * 20) == 0
    # One wave of four crests grows as (6.8) says, a step's lag slow.
    rate = T.ring_growth(ZEBRA, 4, 60.0)
    assert rate == pytest.approx(T.growth(ZEBRA, 4 * math.sin(math.pi / 5) ** 2), rel=0.002)


def test_only_rings_grow_on_a_strip_narrower_than_the_band_allows():
    z, c = T.figures(ZEBRA), T.figures(CHEETAH)
    assert z.ring_width is not None and c.ring_width is not None
    assert (f"{z.ring_width:.2f}", f"{c.ring_width:.2f}") == ("1.79", "1.45")
    edges = T.band(ZEBRA)
    assert edges is not None and f"{edges[1]:.2f}" == "2.38"
    assert 4 * math.sin(math.pi / (2 * z.ring_width)) ** 2 == pytest.approx(edges[1])
    # Two cells across: the slowest wave across, q = 2, beyond both coats' fastest.
    across = 4 * math.sin(math.pi / 4) ** 2
    for coat in (ZEBRA, CHEETAH):
        q, rate = T.fastest(coat) or (0.0, 0.0)
        assert across > q and T.growth(coat, across) < rate


def test_one_call_steps_at_most_two_million_cell_updates():
    assert T.MOST_CELL_STEPS == 2_000_000
    u, v = T.start(ZEBRA)
    with pytest.raises(ValueError, match="2,000,000 cell updates"):
        T.advance(ZEBRA, u, v, 1243)
    assert T.MOST_CELL_STEPS // len(u) == 1242


def test_the_engine_refuses_what_it_does_not_model():
    with pytest.raises(ValueError, match=r"d_u is 0\.05 to 1"):
        T.Coat(d_u=1.5)
    with pytest.raises(ValueError, match=r"d_v is 0\.05 to 10"):
        T.Coat(d_v=math.nan)
    with pytest.raises(ValueError, match=r"B is 0\.9 to 2"):
        T.Coat(supply_b=0.5)
    with pytest.raises(ValueError, match="seed"):
        T.Coat(seed=-1)
    with pytest.raises(ValueError, match="8 to 120 cells"):
        T.Coat(ring_cells=7)
    with pytest.raises(ValueError, match="more than naught"):
        T.wavelength(0.0)
    with pytest.raises(ValueError, match="naught or more"):
        T.ring_run(ZEBRA, -1.0)
    with pytest.raises(ValueError, match="crests"):
        T.ring_growth(ZEBRA, 11, 60.0)


def test_the_six_checks_hold_and_their_words_figures():
    found = {r.key: r for r in results("zebra")}
    assert list(found) == ["still", "critical", "fastest", "growth", "ring", "tail"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["tail"]
    assert f"{found['still'].measured:.6f}" == "1.600000"
    assert f"{found['critical'].expected:.3f}" == "16.665"
    assert f"{found['fastest'].expected:.4f}" == "5.9671"
    assert f"{found['growth'].expected:.5f}" == "0.07220" and f"{found['growth'].measured:.5f}" == "0.07210"
    assert f"{100 * found['growth'].deviation:.2f}" == "0.14"
    assert f"{found['ring'].expected:.2f}" == "8.28" and found["ring"].measured == 8.0
    assert f"{100 * found['ring'].deviation:.1f}" == "3.3"
    assert f"{found['tail'].expected:.3f}" == "1.785"
