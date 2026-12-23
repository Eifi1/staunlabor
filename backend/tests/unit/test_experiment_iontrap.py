"""The ion trap's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the trap's dimensions and
start, ``q = 0.554``, the 36 ns of a still field against its closed solution, the edge at
``q = 0.908`` and 2624 V, magnesium's and barium's edges, 4.94 MHz and the simple formula's
4.60, the bowl's 111 eV against a warm atom's 0.04, two ions 5.0 µm apart, the shiver's 1.28
and 0.72, how much slower the screen runs; that nothing between the edge and the page's
largest ``q`` holds; what the status lines say at the sliders' ends; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import iontrap_figures, paul_trap

pytestmark = pytest.mark.unit

Trap = paul_trap.Trap
PAGE = Trap()


def test_the_page_starts_with_calcium_at_1600_v_and_23_5_mhz_q_0_554():
    assert (PAGE.ion, PAGE.volts, PAGE.mhz, PAGE.field) == ("calcium", 1600.0, 23.5, "flip")
    assert paul_trap.ROD_M == 0.8e-3
    f = iontrap_figures(PAGE)
    assert f"{f.q:.3f}" == "0.554" and f"{f.q:.4f}" == "0.5537" and f.holds and f.hit_ns is None
    # From peak to peak twice V₀: "a few kilovolts".
    assert 2 * PAGE.volts == 3200
    # A flip a second on the screen: 23.5 million times slower.
    assert PAGE.mhz * 1e6 == 23.5e6
    # Let go some 0.2 mm off the middle.
    assert f"{math.hypot(paul_trap.START_X, paul_trap.START_Y) * paul_trap.ROD_M * 1000:.1f}" == "0.2"


def test_the_saddle_curves_up_as_much_as_down():
    """At any moment the two pushes per distance are opposite: ``x'' / x = −y'' / y``."""
    rhs = paul_trap._across(0.55, still=False)
    for t in (0.0, 0.1, 0.33, 0.7):
        _, ax, _, ay = rhs(t, [0.2, 0.0, 0.2, 0.0])
        assert ax == -ay
    # Half an oscillation later the pushes have changed places.
    assert rhs(0.6, [0.2, 0.0, 0.2, 0.0])[1] == pytest.approx(-rhs(0.1, [0.2, 0.0, 0.2, 0.0])[1], rel=1e-12)


def test_a_still_field_loses_every_ion_calcium_after_36_ns():
    f = iontrap_figures(Trap(field="still"))
    assert f"{f.hit_ns:.0f}" == "36" and f"{f.hit_ns:.2f}" == "36.17"
    assert not f.holds and f.swing_mhz is None and f.depth_ev is None
    path = paul_trap.track(Trap(field="still"))
    grow = 2 * math.pi * math.sqrt(f.q / 2)
    for i in (50, 150, 250):
        assert path.y[i] == pytest.approx(paul_trap.START_Y * math.cosh(grow * i * path.step), rel=1e-8)
        assert path.x[i] == pytest.approx(paul_trap.START_X * math.cos(grow * i * path.step), rel=1e-6, abs=1e-8)
    for ion, volts, mhz in itertools.product(paul_trap.IONS, (100, 1000, 3000), (12, 40)):
        assert iontrap_figures(Trap(ion, volts, mhz, "still")).hit_ns is not None


def test_the_flipping_field_holds_up_to_q_0_908():
    assert paul_trap.edge_q() == pytest.approx(paul_trap.EDGE_Q, rel=1e-9)
    assert f"{paul_trap.EDGE_Q:.3f}" == "0.908" and f"{paul_trap.EDGE_Q:.5f}" == "0.90805"
    assert all(abs(paul_trap.trace(k / 100)) < 2 for k in range(1, 91))
    # The page's largest q is magnesium's at 3000 V and 12 MHz; nothing up to there holds again.
    most = paul_trap.q_of(Trap("magnesium", paul_trap.MOST_VOLTS, paul_trap.LEAST_MHZ))
    assert most < 6.7
    assert all(abs(paul_trap.trace(k / 100)) > 2 for k in range(91, 675))
    # Far beyond, a narrow stretch does.
    assert abs(paul_trap.trace(7.52)) < 2


def test_one_flip_keeps_areas_and_multiplies_any_start():
    """The determinant is 1 (Liouville), and a path's flips are powers of one matrix."""
    path = paul_trap.track(Trap(volts=1000.0))
    n = paul_trap.STEPS_PER_FLIP
    trace = paul_trap.trace(paul_trap.q_of(Trap(volts=1000.0)))
    # Cayley-Hamilton with a determinant of 1: x(k+2) = trace·x(k+1) − x(k).
    for k in (0, 5, 20):
        for v in (path.x, path.y):
            assert v[(k + 2) * n] == pytest.approx(trace * v[(k + 1) * n] - v[k * n], abs=1e-6)


def test_calcium_is_lost_from_2624_v_magnesium_from_1575_barium_from_9055():
    edges = {ion: iontrap_figures(Trap(ion)).edge_volts for ion in paul_trap.IONS}
    assert {ion: f"{v:.0f}" for ion, v in edges.items()} == {"magnesium": "1575", "calcium": "2624", "barium": "9055"}
    assert iontrap_figures(Trap(volts=2620)).holds and not iontrap_figures(Trap(volts=2630)).holds
    # The lighter, the larger q: in proportion to one over the mass.
    q = {ion: iontrap_figures(Trap(ion)).q for ion in paul_trap.IONS}
    assert q["magnesium"] > q["calcium"] > q["barium"]
    assert q["calcium"] / q["barium"] == pytest.approx(137.90524706 / 39.96259085, rel=1e-12)
    assert not iontrap_figures(Trap("magnesium")).holds and iontrap_figures(Trap("barium")).holds


def test_the_slow_swing_is_4_94_mhz_near_innsbruck_s_5_0_and_the_bowl_says_4_60():
    # Near by choice: the 1600 V were taken for it, so this confirms nothing.
    f = iontrap_figures(PAGE)
    assert paul_trap.INNSBRUCK_MHZ == 5.0
    assert f"{f.swing_mhz:.2f}" == "4.94" and f"{f.simple_mhz:.2f}" == "4.60"
    assert abs(f.swing_mhz / paul_trap.INNSBRUCK_MHZ - 1) < 0.02
    # The path itself: read once a flip, it goes round in f/swing flips.
    path = paul_trap.track(PAGE)
    once = path.y[:: paul_trap.STEPS_PER_FLIP]
    beta = 2 * f.swing_mhz / PAGE.mhz
    assert once[7] == pytest.approx(once[0] * math.cos(math.pi * beta * 7), abs=1e-6)
    # At small q the two agree: next term 3q²/16.
    soft = iontrap_figures(Trap("barium"))
    assert f"{soft.simple_mhz:.2f}" == "1.33" and f"{soft.swing_mhz:.4f}" == "1.3399" and f"{soft.q:.2f}" == "0.16"
    assert soft.swing_mhz / soft.simple_mhz - 1 == pytest.approx(3 * soft.q**2 / 16, rel=0.1)


def test_the_bowl_is_111_ev_deep_and_a_warm_atom_brings_0_04():
    assert f"{iontrap_figures(PAGE).depth_ev:.0f}" == "111"
    # 3/2·k·T at 293 K, in eV.
    assert f"{1.5 * 1.380649e-23 * 293.15 / paul_trap.ELEMENTARY_C:.2f}" == "0.04"
    # The bowl's own swing gives its height at the rod: ½·m·ω²·r₀².
    f = iontrap_figures(PAGE)
    omega = 2 * math.pi * f.simple_mhz * 1e6
    height = 0.5 * paul_trap.mass_kg("calcium") * (omega * paul_trap.ROD_M) ** 2 / paul_trap.ELEMENTARY_C
    assert f.depth_ev == pytest.approx(height, rel=1e-12)


def test_two_calcium_ions_rest_5_0_um_apart_where_push_and_pull_are_equal():
    assert paul_trap.ALONG_MHZ == 1.2
    d = paul_trap.pair_um("calcium")
    assert f"{d:.1f}" == "5.0" and f"{d:.2f}" == "4.96"
    push = paul_trap.ELEMENTARY_C**2 / (4 * math.pi * paul_trap.EPSILON_0 * (d * 1e-6) ** 2)
    pull = paul_trap.mass_kg("calcium") * (2 * math.pi * 1.2e6) ** 2 * d * 1e-6 / 2
    assert push == pytest.approx(pull, rel=1e-12)


def test_the_push_inwards_is_1_28_the_push_outwards_0_72_of_a_still_ion_s():
    half = paul_trap.q_of(PAGE) / 2
    assert f"{1 + half:.2f}" == "1.28" and f"{1 - half:.2f}" == "0.72"
    # The path shivers so at a small q: farther out by q/2 when the field pushes in (a whole
    # flip after the start for x, half a flip for y), about its place averaged over a flip.
    trap = Trap(volts=100.0)
    small, n = paul_trap.q_of(trap) / 2, paul_trap.STEPS_PER_FLIP
    path = paul_trap.track(trap)
    for v, inwards in ((path.x, n), (path.y, n + n // 2)):
        place = sum(v[inwards - n // 2 : inwards + n // 2]) / n
        assert v[inwards] / place - 1 == pytest.approx(small, rel=0.05)


def test_every_status_line_is_true_at_the_sliders_ends_and_near_the_edge():
    ions, volts, rates = paul_trap.IONS, range(100, 3001, 100), (12.0, 16.0, 23.5, 30.0, 40.0)
    seen = set()
    for ion, v, mhz in itertools.product(ions, volts, rates):
        f = iontrap_figures(Trap(ion, float(v), mhz))
        # "Lost … hits a rod after … ns": always within the flips watched.
        assert f.holds or f.hit_ns is not None
        seen.add((f.holds, f.hit_ns is None))
    assert seen == {(True, True), (False, False)} or seen == {(True, True), (True, False), (False, False)}
    # Just inside the edge a wide start still hits; let go nearer, the same path would not.
    wide = Trap(volts=2600.0)
    f = iontrap_figures(wide)
    assert f.holds and f.hit_ns is not None
    q, s, far = f.q, [0.001, 0.0, 0.001, 0.0], 0.0
    rhs = paul_trap._across(q, still=False)
    for i in range(400 * 100):
        s = list(paul_trap.rk4(rhs, i / 100, s, 0.01))
        far = max(far, abs(s[0]), abs(s[2]))
    assert far < 0.05


def test_what_is_no_trap_is_refused():
    for bad in (
        {"ion": "gold"},
        {"field": "off"},
        {"volts": 99.0},
        {"volts": 3001.0},
        {"volts": math.nan},
        {"mhz": 11.9},
        {"mhz": 41.0},
    ):
        with pytest.raises(ValueError):
            Trap(**bad)


def test_the_checks_agree_with_the_sources_and_their_words():
    found = {r.key: r for r in results("iontrap")}
    assert list(found) == ["edge", "swing", "simple", "depth", "pair", "still"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['edge'].expected:.1f}" == "2623.9"
    assert f"{found['swing'].expected:.4f}" == "4.9366" and f"{found['swing'].expected * 2 / 23.5:.5f}" == "0.42013"
    assert f"{found['simple'].expected:.4f}" == "1.3331" and f"{found['simple'].measured:.4f}" == "1.3399"
    assert f"{found['simple'].deviation:.3f}" == "0.005"
    assert f"{found['depth'].expected:.2f}" == "110.74"
    assert f"{found['pair'].measured:.2f}" == "4.96"
    assert f"{found['still'].expected:.2f}" == "36.17"
    assert {k for k, r in found.items() if r.derived} == {"edge", "depth", "still"}
