"""The sounding bars' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
rosewood bar, 40 cm long and 2 cm thick, at 595.3 Hz, its overtones at 1640.9
and 3216.8 Hz; the free bar's roots 4.7300, 7.8532, 10.9956 and the ratios
2.7565 and 5.4039 (1 : 2.76 : 5.40); 28.28 cm, 29.3 % shorter, for the octave,
and twice the thickness doing the same; the fundamental's nodes at 0.224 of
the bar, the second's at 0.132, 0.5 and 0.868, the third's at 0.094, 0.356,
0.644 and 0.906; struck in the middle the second mode silent and the third
swinging more than the first (0.85 : 0 : 1), struck at the end every mode
alike, struck on the node no fundamental; the decay times 0.210, 0.076 and
0.039 s and 60 dB down after 1.45 s; the cuts tuned 1 : 3 : 6 and 1 : 4 : 9
and the fundamentals they leave, 506.9 and 299.5 Hz; a parabola tuned 1 : 4
leaving its third at 9.40 at most; Murata's arched bar at 0.493 of the
rectangular; the run's 0.367 m/s², its strikes from 0.57 to 1.62 s, 0.24 s
apart at first and 0.10 s at the foot, the ball at 0.593 m/s after 2.51 cm of
drop; the scale's bars from 40.0 to 28.28 cm; and the checks' figures. The
modes' normalisation and orthogonality, the bar's equation by differences
and the uniform bar's frequency equation are summed or worked out here, not
taken from the engine.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import xylophone as xy
from staunlabor.domain.experiments import xylophone_figures

pytestmark = pytest.mark.unit

PAGE = xy.Bar()
RUN = xy.Run()
W = xy.START_WIDTH


def _weighted(depth: float, width: float, f, n: int = 20_000) -> float:
    """``∫₀¹ (h/t)·f`` by the midpoint rule: a mass-weighted mean over the bar."""
    return sum(xy.thickness_share(depth, width, (j + 0.5) / n) * f((j + 0.5) / n) for j in range(n)) / n


def test_the_page_s_bar_is_rosewood_40_cm_long_and_2_cm_thick_at_595_3_hz():
    assert (PAGE.length_m, PAGE.thickness_m, PAGE.depth, PAGE.youngs_pa, PAGE.density_kg_m3) == (
        0.4,
        0.02,
        0.0,
        22e9,
        1025.0,
    )
    tones = [xy.frequency_hz(PAGE, n) for n in (1, 2, 3)]
    assert [f"{f:.1f}" for f in tones] == ["595.3", "1640.9", "3216.8"]
    assert (xy.START_AT, xy.START_MELODY, xy.DECREMENT, xy.SLICES) == (0.5, "scale", 0.008, 100)
    assert (RUN.angle_deg, RUN.spacing_m, RUN.lead_m, xy.BARS) == (3.0, 0.06, 0.06, 8)


def test_the_free_bar_s_roots_are_cosh_cos_minus_one_s_and_the_overtones_stand_at_2_76_and_5_40():
    roots = xy.roots(0.0, W)
    assert [f"{r:.4f}" for r in roots] == ["4.7300", "7.8532", "10.9956", "14.1372"]
    for r in roots:
        assert abs(math.cosh(r) * math.cos(r) - 1) < 1e-9 * math.cosh(r)
    # The source's roots over π, to six figures.
    assert [round(r / math.pi, 5) for r in roots] == [1.50562, 2.49975, 3.50001, 4.5]
    assert [f"{xy.ratio(0.0, W, n):.4f}" for n in (2, 3)] == ["2.7565", "5.4039"]
    assert [f"{xy.ratio(0.0, W, n):.2f}" for n in (2, 3)] == ["2.76", "5.40"]
    # The scan's quarters and the nodes' hundredths, as the page says.
    assert (xy._SCAN, xy._NODE_SCAN) == (0.25, 0.01)
    # A bar not cut is one piece, whatever the width of a cut not made.
    assert xy.roots(0.0, 0.1) == roots


def test_the_pitch_goes_with_the_thickness_over_the_length_squared_an_octave_29_percent_shorter():
    f1 = xy.frequency_hz(PAGE, 1)
    octave = xy.octave_length_m(PAGE)
    assert f"{octave * 100:.2f}" == "28.28"
    assert f"{(1 - octave / PAGE.length_m) * 100:.1f}" == "29.3"
    assert xy.frequency_hz(xy.Bar(length_m=octave), 1) == pytest.approx(2 * f1, rel=1e-12)
    # Twice as thick: an octave too; half the length would be two octaves, as no string.
    assert xy.frequency_hz(xy.Bar(thickness_m=0.04), 1) == pytest.approx(2 * f1, rel=1e-12)
    assert f"{xy.frequency_hz(xy.Bar(thickness_m=0.04), 1):.1f}" == "1190.6"
    assert xy.frequency_hz(xy.Bar(length_m=0.2), 1) == pytest.approx(4 * f1, rel=1e-12)
    # √(E·I/μ) = t·√(E/12ρ), and a cut bar keeps the same scaling.
    assert xy.stiffness_m2_s(PAGE) == pytest.approx(0.02 * math.sqrt(22e9 / 12 / 1025), rel=1e-15)
    cut = xy.Bar(depth=0.5, width=0.7)
    assert xy.frequency_hz(xy.Bar(depth=0.5, width=0.7, length_m=octave), 1) == pytest.approx(
        2 * xy.frequency_hz(cut, 1), rel=1e-12
    )


def test_the_scale_s_bars_run_from_40_to_28_28_cm_each_note_in_equal_temperament():
    lengths = [xy.note_length_m(PAGE, k) * 100 for k in range(8)]
    assert [f"{x:.2f}" for x in lengths] == ["40.00", "37.75", "35.64", "34.62", "32.68", "30.84", "29.11", "28.28"]
    for k in range(8):
        bar = xy.Bar(length_m=xy.note_length_m(PAGE, k))
        assert xy.frequency_hz(bar, 1) == pytest.approx(xy.note_hz(PAGE, k), rel=1e-12)
    assert xy.note_hz(PAGE, 7) == pytest.approx(2 * xy.note_hz(PAGE, 0), rel=1e-12)
    assert xy.note_hz(PAGE, 4) / xy.note_hz(PAGE, 0) == pytest.approx(2 ** (7 / 12), rel=1e-12)
    assert xy.melody("jacques") == (0, 1, 2, 0, 0, 1, 2, 0)
    assert xy.melody("scale") == tuple(range(8))


def test_every_shape_s_square_weighted_by_the_mass_averages_one_the_ends_swing_two_and_the_modes_are_orthogonal():
    # Against the smooth parabola here, the engine's slices there: 10⁻⁴ for a cut bar.
    for depth, width, within in ((0.0, W, 2e-6), (0.5, 0.7, 1e-4), (0.3, 0.45, 1e-4)):
        for n in (1, 2, 3):
            mean = _weighted(depth, width, lambda xi, n=n, d=depth, w=width: xy.shape(d, w, n, xi) ** 2)
            assert mean == pytest.approx(1.0, abs=within)
        for m, n in ((1, 2), (1, 3), (2, 3)):
            cross = _weighted(
                depth, width, lambda xi, m=m, n=n, d=depth, w=width: xy.shape(d, w, m, xi) * xy.shape(d, w, n, xi)
            )
            assert abs(cross) < within
    for n in (1, 2, 3):
        assert xy.shape(0.0, W, n, 0.0) == pytest.approx(2.0, rel=1e-8)
        assert xy.shape(0.0, W, n, 1.0) == pytest.approx(2.0 * (-1) ** (n + 1), rel=1e-8)


def test_the_shape_is_the_free_free_beam_s_closed_form_and_solves_its_equation():
    # The uniform bar's closed form, from the free ends: cosh + cos − σ·(sinh + sin).
    for n in (1, 2, 3):
        b = xy.roots(0.0, W)[n - 1]
        sigma = (math.cosh(b) - math.cos(b)) / (math.sinh(b) - math.sin(b))
        for xi in (0.0, 0.1, 0.3, 0.5, 0.8):
            z = b * xi
            plain = math.cosh(z) + math.cos(z) - sigma * (math.sinh(z) + math.sin(z))
            assert xy.shape(0.0, W, n, xi) == pytest.approx(plain, rel=1e-6, abs=1e-7)
    # A cut bar: in each slice of constant section E·I·w⁗ = ω²·μ·w, so w⁗ = λ⁴·(μ/EI)·w with the
    # slice's means; by differences about the slice's middle, a step well inside it.
    depth, width, h = 0.5, 0.7, 5e-4
    lam = xy.roots(depth, width)[0]
    pieces = xy._pieces(depth, width)
    f = lambda xi: xy.shape(depth, width, 1, xi)  # noqa: E731
    for k in (1, 30, 50):
        start = sum(p[0] for p in pieces[:k])
        length, ei, mu = pieces[k]
        xi = start + length / 2
        fourth = (f(xi + 2 * h) - 4 * f(xi + h) + 6 * f(xi) - 4 * f(xi - h) + f(xi - 2 * h)) / h**4
        assert fourth == pytest.approx(lam**4 * mu / ei * f(xi), rel=2e-3)
    # The slices' means are the parabola's, exactly: four-point Gauss on a sixth power.
    assert pieces[1][2] == pytest.approx(1 - 0.5 * (1 - (-1 + 1 / 100) ** 2) + 0.5 * (1 / 100) ** 2 / 3, rel=1e-12)


def test_the_nodes_of_the_free_bar_lie_at_0_224_and_its_overtones_nodes_where_the_page_says():
    assert [f"{x:.3f}" for x in xy.nodes(0.0, W, 1)] == ["0.224", "0.776"]
    assert [f"{x:.3f}" for x in xy.nodes(0.0, W, 2)] == ["0.132", "0.500", "0.868"]
    assert [f"{x:.3f}" for x in xy.nodes(0.0, W, 3)] == ["0.094", "0.356", "0.644", "0.906"]
    assert f"{xy.nodes(0.0, W, 1)[0] * 40:.2f}" == "8.97"
    # A cut moves the fundamental's nodes towards the ends.
    assert xy.nodes(*xy.tuned("marimba"), 1)[0] < xy.nodes(*xy.tuned("xylophone"), 1)[0] < xy.nodes(0.0, W, 1)[0]


def test_struck_in_the_middle_the_second_mode_is_silent_and_the_third_swings_most():
    middle = xy.shares(PAGE, 0.5)
    assert [f"{s:.2f}" for s in middle] == ["0.85", "0.00", "1.00"]
    assert middle[1] == 0.0
    assert [f"{s:.6f}" for s in xy.shares(PAGE, 0.0)] == ["1.000000", "1.000000", "1.000000"]
    node = xy.shares(PAGE, xy.nodes(0.0, W, 1)[0])
    assert node[0] < 1e-9 and node[1] > 0.7
    # The blow's energy, φ², summed over a mode's whole bar, is its mass's: the shares are swings, √energy.
    assert xy.shares(PAGE, 0.3)[0] == pytest.approx(
        abs(xy.shape(0.0, W, 1, 0.3)) / abs(xy.shape(0.0, W, 2, 0.3)), rel=1e-12
    )


def test_every_mode_keeps_the_decrement_so_it_falls_to_1_over_e_in_0_210_0_076_and_0_039_s():
    taus = [xy.decay_s(PAGE, n) for n in (1, 2, 3)]
    assert [f"{t:.3f}" for t in taus] == ["0.210", "0.076", "0.039"]
    for n, tau in enumerate(taus, start=1):
        # δ = ln of one swing over the next: one period on, the swing is e^(−δ) as large.
        period = 1 / xy.frequency_hz(PAGE, n)
        assert math.exp(-period / tau) == pytest.approx(math.exp(-xy.DECREMENT), rel=1e-12)
    assert f"{taus[0] * math.log(1000):.2f}" == "1.45"
    later = xy.swings(PAGE, 0.5, 0.1)
    assert later[0] == pytest.approx(xy.shares(PAGE, 0.5)[0] * math.exp(-0.1 / taus[0]), rel=1e-12)
    assert later[2] < later[0]


def test_the_cuts_tune_the_bar_1_3_6_and_1_4_9():
    for kind, goal in xy.TARGETS.items():
        depth, width = xy.tuned(kind)
        assert xy.ratio(depth, width, 2) == pytest.approx(goal[0], abs=1e-9)
        assert xy.ratio(depth, width, 3) == pytest.approx(goal[1], abs=1e-9)
    assert [f"{v:.3f}" for v in xy.tuned("xylophone")] == ["0.161", "0.538"]
    assert [f"{v:.3f}" for v in xy.tuned("marimba")] == ["0.528", "0.475"]
    xylophone = xy.Bar(depth=xy.tuned("xylophone")[0], width=xy.tuned("xylophone")[1])
    marimba = xy.Bar(depth=xy.tuned("marimba")[0], width=xy.tuned("marimba")[1])
    assert f"{xy.frequency_hz(xylophone, 1):.1f}" == "506.9"
    assert f"{xy.frequency_hz(marimba, 1):.1f}" == "299.5"
    assert f"{xy.frequency_hz(marimba, 1) / xy.frequency_hz(PAGE, 1):.3f}" == "0.503"


def _depth_for_four(width: float) -> float | None:
    """The depth that puts the second mode at 4 for ``width``, by false position."""
    lo, hi = 0.0, xy.DEEPEST
    at_lo, at_hi = xy.ratio(lo, width, 2) - 4, xy.ratio(hi, width, 2) - 4
    if at_hi < 0:
        return None
    for _ in range(60):
        mid = hi - at_hi * (hi - lo) / (at_hi - at_lo)
        value = xy.ratio(mid, width, 2) - 4
        if abs(value) < 1e-9:
            return mid
        if (value > 0) == (at_hi > 0):
            hi, at_hi, at_lo = mid, value, at_lo / 2
        else:
            lo, at_lo, at_hi = mid, value, at_hi / 2
    return mid


def test_a_parabola_tuned_1_to_4_leaves_its_third_at_9_40_at_most_not_a_marimba_s_10():
    thirds = {}
    for k in range(6, 21):
        width = k * 0.05
        depth = _depth_for_four(width)
        if depth is not None:
            thirds[width] = xy.ratio(depth, width, 3)
    best = max(thirds, key=thirds.get)
    assert f"{thirds[best]:.2f}" == "9.40"
    assert f"{best:.2f}" == "0.70"
    assert max(thirds.values()) < 9.5


def test_a_deeper_cut_lowers_the_fundamental_more_than_the_overtones():
    # The trick's chart, a cut over 60 % of the length: the second tone from under 3 to past 4.
    assert xy.ratio(0.0, 0.6, 2) < 3 < 4 < xy.ratio(xy.DEEPEST, 0.6, 2)
    last = (math.inf, 0.0)
    for depth in (0.0, 0.2, 0.4, 0.6, 0.8):
        lam = xy.roots(depth, 0.6)
        assert lam[0] < last[0] and (lam[1] / lam[0]) ** 2 > last[1]
        last = (lam[0], (lam[1] / lam[0]) ** 2)
    assert [f"{xy.thickness_share(0.5, 0.6, xi):.3f}" for xi in (0.1, 0.2, 0.35, 0.5)] == [
        "1.000",
        "1.000",
        "0.625",
        "0.500",
    ]


def test_murata_s_arched_bar_sounds_at_0_493_of_the_rectangular_and_its_third_at_7_99():
    width = 2 * math.sqrt(2 * 0.5 * 0.01 - 0.01**2) / 0.3
    assert f"{width:.4f}" == "0.6633"
    assert f"{(xy.roots(0.5, width)[0] / xy.roots(0.0, W)[0]) ** 2:.3f}" == "0.493"
    assert f"{xy.ratio(0.5, width, 3):.2f}" == "7.99"


def test_the_ball_rolls_down_at_0_367_m_s2_and_strikes_from_0_57_to_1_62_s():
    a = xy.acceleration_m_s2(RUN)
    assert (f"{a:.5f}", f"{a:.4f}", f"{a:.3f}") == ("0.36660", "0.3666", "0.367")
    assert a == pytest.approx(5 / 7 * 9.80665 * math.sin(math.radians(3)), rel=1e-12)
    times = [xy.arrival_s(RUN, k) for k in range(8)]
    assert [f"{t:.2f}" for t in (times[0], times[-1])] == ["0.57", "1.62"]
    gaps = [b - a for a, b in itertools.pairwise(times)]
    assert [f"{g:.2f}" for g in (gaps[0], gaps[-1])] == ["0.24", "0.10"]
    assert all(later < earlier for earlier, later in itertools.pairwise(gaps))
    for k, t in enumerate(times):
        assert xy.rolled_m(RUN, t) == pytest.approx(xy.distance_m(RUN, k), rel=1e-12)
        assert xy.speed_m_s(RUN, k) == pytest.approx(a * t, rel=1e-12)
    drop = xy.distance_m(RUN, 7) * math.sin(math.radians(3))
    assert f"{drop * 100:.2f}" == "2.51"
    assert (f"{xy.speed_m_s(RUN, 7):.3f}", f"{xy.speed_m_s(RUN, 7):.2f}") == ("0.593", "0.59")
    assert xy.speed_m_s(RUN, 7) == pytest.approx(math.sqrt(10 / 7 * 9.80665 * drop), rel=1e-12)


def test_the_figures_gather_the_page_s_numbers():
    shown = xylophone_figures(PAGE, 0.5, RUN)
    assert shown.frequencies_hz == tuple(xy.frequency_hz(PAGE, n) for n in (1, 2, 3))
    assert shown.ratios[0] == 1.0 and shown.nodes == xy.nodes(0.0, W, 1)
    assert shown.shares == xy.shares(PAGE, 0.5)
    assert shown.octave_length_m == xy.octave_length_m(PAGE)
    assert len(shown.lengths_m) == len(shown.notes_hz) == len(shown.arrivals_s) == len(shown.speeds_m_s) == 8
    assert shown.arrivals_s[-1] == xy.arrival_s(RUN, 7)


def test_the_engine_refuses_a_bar_a_cut_a_blow_a_run_or_a_note_it_cannot_take():
    with pytest.raises(ValueError, match="5 cm to 2 m"):
        xy.Bar(length_m=3.0)
    with pytest.raises(ValueError, match="1 mm to 10 cm"):
        xy.Bar(thickness_m=0.2)
    with pytest.raises(ValueError, match="5 times as long"):
        xy.Bar(length_m=0.08)
    with pytest.raises(ValueError, match=r"0\.9 of the thickness"):
        xy.Bar(depth=0.95)
    with pytest.raises(ValueError, match=r"0\.1 of the length"):
        xy.Bar(width=0.05)
    with pytest.raises(ValueError, match=r"0\.1 to 1000 GPa"):
        xy.Bar(youngs_pa=1e7)
    with pytest.raises(ValueError, match="100 to 25,000"):
        xy.Bar(density_kg_m3=50.0)
    with pytest.raises(ValueError, match="one end to the other"):
        xy.shape(0.0, W, 1, 1.5)
    with pytest.raises(ValueError, match="counted from 1 to 4"):
        xy.ratio(0.0, W, 5)
    with pytest.raises(ValueError, match="counted from 1 to 4"):
        xy.frequency_hz(PAGE, True)
    with pytest.raises(ValueError, match="from the blow on"):
        xy.swings(PAGE, 0.5, -1.0)
    with pytest.raises(ValueError, match="1° to 30°"):
        xy.Run(angle_deg=45.0)
    with pytest.raises(ValueError, match="3 to 20 cm"):
        xy.Run(spacing_m=0.5)
    with pytest.raises(ValueError, match="1 to 50 cm"):
        xy.Run(lead_m=0.0)
    with pytest.raises(ValueError, match="counted 0 to 7"):
        xy.arrival_s(RUN, 8)
    with pytest.raises(ValueError, match="from the start on"):
        xy.rolled_m(RUN, -0.1)
    with pytest.raises(ValueError, match="step of the scale"):
        xy.note_hz(PAGE, 8)
    with pytest.raises(ValueError, match="the tunes are"):
        xy.melody("waltz")
    with pytest.raises(ValueError, match="the tunings are"):
        xy.tuned("glockenspiel")


def test_the_six_checks_hold():
    found = results("xylophone")
    assert [r.key for r in found] == ["fundamental", "second", "third", "node", "cut", "rolling"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("xylophone")}
    assert f"{found['fundamental'].expected:.3f}" == "595.277"
    assert f"{found['second'].expected:.5f}" == "2.75653"
    assert f"{found['third'].expected:.5f}" == "5.40391"
    assert (found["node"].expected, f"{found['node'].measured:.5f}") == (0.224, "0.22416")
    assert (f"{found['cut'].expected:.5f}", f"{found['cut'].measured:.5f}") == ("0.52054", "0.49314")
    assert f"{found['cut'].deviation:.3f}" == "0.053"
    assert f"{found['rolling'].expected:.5f}" == "0.59324"
    assert f"{found['fundamental'].deviation:.1e}" == "6.5e-07"
    assert f"{found['node'].deviation:.4f}" == "0.0007"
    assert found["cut"].setting["width"] == 0.6633 and found["cut"].setting["length_m"] == 0.3
