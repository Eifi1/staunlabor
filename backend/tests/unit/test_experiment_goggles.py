"""Throwing through prism goggles: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: 30 prism
dioptres turn the light by 16.70° and shift the ring 60 cm at 2 m, a thin glass
prism of n = 1.5 for them a wedge of 33.4°, twice the deviation; a throw's
scatter 2.2°, 7.7 cm at 2 m; the 40 cm ring and the 7 cm ball, 16.5 cm of room;
A = 0.99 and B = 0.11 against Spang et al.'s throwers (the first 30 throws
through 16° 5.32° off against their 5.30°, 1.33° left against their 1.33°); a
share of 0.88 left each throw, halving every 5.4 throws, a twelfth left, 1.39°
and 4.9 cm through 30 dioptres at 2 m, through the ring from the 13th throw;
after 30 throws 14.98° learned and 53.5 cm the other way, almost the first
throw's 60 cm; after 120 throws through 16° the model's 14.67° against the
measured 10.7°; 11 % taken away by a throw; the sources' own numbers the page
repeats; the seeded throws; the refusals; and the checks' figures held to
their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import goggles as goggles_checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import goggles_figures, prism_goggles

pytestmark = pytest.mark.unit

PAGE = prism_goggles.Goggles()
SPANG = prism_goggles.Goggles(dioptres=100 * math.tan(math.radians(16.0)))
WORN_30 = [True] * 30


def _misses(g: prism_goggles.Goggles, worn: list[bool]) -> list[float]:
    return [t.miss_deg for t in prism_goggles.throws(g, worn, None).throws]


def test_30_prism_dioptres_turn_the_light_16_70_degrees_and_shift_the_ring_60_cm_at_2_m():
    f = goggles_figures(PAGE)
    assert PAGE.dioptres == 30.0 and PAGE.distance_m == 2.0
    assert f"{f.deviation_deg:.2f}" == "16.70"
    assert f"{100 * f.shift_m:.1f}" == "60.0"
    # A prism dioptre: a centimetre at a metre, whatever the distance.
    assert prism_goggles.aside_m(prism_goggles.deviation_deg(1.0), 1.0) == pytest.approx(0.01, rel=1e-12)
    assert goggles_figures(prism_goggles.Goggles(distance_m=5.0)).deviation_deg == f.deviation_deg


def test_a_thin_glass_prism_for_30_dioptres_needs_a_wedge_of_33_4_degrees_twice_the_deviation():
    f = goggles_figures(PAGE)
    assert prism_goggles.INDEX == 1.5
    assert f"{f.apex_deg:.1f}" == "33.4"
    assert f.apex_deg == pytest.approx(2 * f.deviation_deg, rel=1e-12)


def test_a_throw_scatters_2_2_degrees_7_7_cm_at_2_m_and_the_ring_leaves_16_5_cm_of_room():
    f = goggles_figures(PAGE)
    assert prism_goggles.SCATTER_DEG == 2.2
    assert f"{100 * prism_goggles.aside_m(prism_goggles.SCATTER_DEG, 2.0):.1f}" == "7.7"
    assert (prism_goggles.RING_M, prism_goggles.BALL_M) == (0.40, 0.07)
    assert f"{100 * f.clear_m:.1f}" == "16.5"


def test_the_learning_meets_spang_s_38_throwers_5_32_against_5_30_degrees_and_1_33_left():
    assert (prism_goggles.KEEP, prism_goggles.LEARN) == (0.99, 0.11)
    first30 = _misses(SPANG, [True] * 30)
    assert f"{sum(first30) / 30:.2f}" == "5.32"
    assert f"{prism_goggles.settled_deg(16.0):.2f}" == "1.33"
    quoted = goggles_checks._SPANG_BLOCKS.quote
    assert "T all Prism_B1 38 5.30" in quoted and "Prism_B4 38 1.05" in quoted
    # Their fitted offset, Table A3's c: 1.33°.
    assert "T all 9.74 −0.07 1.33" in goggles_checks._SPANG_FIT.quote


def test_each_throw_leaves_0_88_of_the_excess_so_the_miss_halves_every_5_4_throws():
    assert f"{prism_goggles.ratio():.2f}" == "0.88"
    assert f"{prism_goggles.halving():.1f}" == "5.4"
    s = prism_goggles.deviation_deg(30.0)
    settled = prism_goggles.settled_deg(s)
    misses = _misses(PAGE, [True] * 60)
    for n in range(59):
        assert misses[n + 1] - settled == pytest.approx(0.88 * (misses[n] - settled), rel=1e-9)


def test_a_twelfth_is_left_1_39_degrees_4_9_cm_through_30_dioptres_at_2_m():
    f = goggles_figures(PAGE)
    assert f.settled_deg == pytest.approx(f.deviation_deg / 12, rel=1e-12)
    assert f"{f.settled_deg:.2f}" == "1.39"
    assert f"{100 * prism_goggles.aside_m(f.settled_deg, 2.0):.1f}" == "4.9"
    # Without forgetting nothing would be left: the recursion with A = 1 runs to naught.
    c = 0.0
    for _ in range(2000):
        c = 1.0 * c + 0.11 * (f.deviation_deg - c)
    assert f.deviation_deg - c == pytest.approx(0.0, abs=1e-9)


def test_after_a_dozen_throws_the_13th_goes_through_the_ring():
    f = goggles_figures(PAGE)
    assert f.ring_throw == 13
    misses = _misses(PAGE, [True] * 13)
    room = math.degrees(math.atan(f.clear_m / PAGE.distance_m))
    assert misses[11] >= room > misses[12]
    # The page's seed: the first throw through the ring is the 15th, near the expected 13th.
    run = prism_goggles.throws(PAGE, [True] * 30, prism_goggles.START_SEED)
    assert next(i + 1 for i, t in enumerate(run.throws) if t.through) == 15


def test_the_ring_throw_is_the_first_from_which_the_expected_throws_go_through():
    for p in (0.0, 1.0, 10.0, 20.0, 30.0, 40.0, 100.0):
        for d in (0.5, 1.0, 2.0, 3.3, 5.0, 10.0):
            g = prism_goggles.Goggles(dioptres=p, distance_m=d)
            first = prism_goggles.ring_throw(g)
            misses = [prism_goggles.aside_m(m, d) for m in _misses(g, [True] * 300)]
            inside = [abs(x) < prism_goggles.clear_m() for x in misses]
            if first is None:
                assert not inside[-1]
            else:
                assert inside[first - 1 :] == [True] * (300 - first + 1)
                assert first == 1 or not inside[first - 2]
    assert prism_goggles.ring_throw(prism_goggles.Goggles(dioptres=0.0)) == 1
    assert prism_goggles.ring_throw(prism_goggles.Goggles(dioptres=100.0, distance_m=10.0)) is None


def test_after_30_throws_the_hand_has_learned_14_98_degrees_and_misses_53_5_cm_the_other_way():
    run = prism_goggles.throws(PAGE, WORN_30 + [False] * 10, None)
    learned = run.throws[30].correction_deg
    assert f"{learned:.2f}" == "14.98"
    first_off = run.throws[30]
    assert first_off.miss_deg == pytest.approx(-learned, rel=1e-12)
    assert f"{100 * first_off.aside_m:.1f}" == "-53.5"
    assert 53.5 < 100 * run.throws[0].aside_m == pytest.approx(60.0)
    # Without the goggles it shrinks the same way: by 0.88 a throw.
    for k in range(30, 39):
        assert run.throws[k + 1].miss_deg == pytest.approx(0.88 * run.throws[k].miss_deg, rel=1e-9)


def test_after_120_throws_through_16_degrees_the_model_misses_14_67_where_10_7_were_measured():
    misses = _misses(SPANG, [True] * 120 + [False] * 30)
    assert f"{misses[0]:.1f}" == "16.0"
    assert f"{-misses[120]:.2f}" == "14.67"
    assert "the first in POST −10.7°" in goggles_checks._SPANG_FIRST.cite
    quoted = goggles_checks._SPANG_FIRST.quote
    for figure in ("14.0°", "87.5%", "−12.7°", "80%", "69%", "63%", "∼16°"):
        assert figure in quoted
    assert goggles_checks._SPANG_POST_B1_DEG == -3.48
    assert goggles_checks._SPANG_FIRST_DEG == 13.5


def test_a_throw_takes_11_percent_of_the_first_miss_away():
    first, second = _misses(PAGE, [True, True])
    assert f"{100 * (first - second) / first:.0f}" == "11"
    assert "∼9%" in goggles_checks._FR_RATE.quote


def test_the_sources_numbers_the_page_repeats_are_theirs():
    setup = goggles_checks._FR_SETUP.quote
    assert "10-, 20-, or 30-diopter Fresnel" in setup and "2 m in front of them" in setup
    spang = goggles_checks._SPANG_SETUP.quote
    assert "2.0 m" in spang and "∼16°" in spang
    assert "1 cm visible displacement at 100 cm" in goggles_checks._DIOPTRE.quote
    assert "always had a larger magnitude than the aftereffect" in goggles_checks._FR_AFTER.quote


def test_seeded_throws_are_the_expected_ones_plus_the_scatter_and_learn_from_what_they_see():
    run = prism_goggles.throws(PAGE, WORN_30 + [False] * 20, 1965)
    again = prism_goggles.throws(PAGE, WORN_30 + [False] * 20, 1965)
    assert run == again
    s = prism_goggles.deviation_deg(30.0)
    c = 0.0
    for t in run.throws:
        assert t.correction_deg == pytest.approx(c, rel=1e-12, abs=1e-12)
        assert t.expected_deg == pytest.approx((s if t.worn else 0.0) - c, rel=1e-12, abs=1e-12)
        assert t.aside_m == pytest.approx(prism_goggles.aside_m(t.miss_deg, 2.0), rel=1e-12)
        assert t.through == (abs(t.aside_m) < 0.165)
        c = 0.99 * c + 0.11 * t.miss_deg
    assert run.correction_deg == pytest.approx(c, rel=1e-12)
    scatter = [t.miss_deg - t.expected_deg for t in run.throws]
    assert 1.0 < math.sqrt(sum(z * z for z in scatter) / len(scatter)) < 4.0
    assert prism_goggles.throws(PAGE, [], 7) == prism_goggles.Run((), 0.0)
    assert prism_goggles.throws(PAGE, WORN_30, 2) != prism_goggles.throws(PAGE, WORN_30, 3)


def test_the_expected_miss_some_throws_on_is_the_recursion_without_the_scatter():
    s = prism_goggles.deviation_deg(30.0)
    misses = _misses(PAGE, [True] * 40)
    for n in (0, 1, 5, 13, 39):
        assert prism_goggles.expected_deg(s, 0.0, n) == pytest.approx(misses[n], rel=1e-9)
    off = _misses(PAGE, WORN_30 + [False] * 10)
    learned = prism_goggles.throws(PAGE, WORN_30, None).correction_deg
    for k in (0, 3, 9):
        assert prism_goggles.expected_deg(0.0, learned, k) == pytest.approx(off[30 + k], rel=1e-9)


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="naught to 100 prism dioptres"):
        prism_goggles.Goggles(dioptres=-1.0)
    with pytest.raises(ValueError, match="naught to 100 prism dioptres"):
        prism_goggles.deviation_deg(math.nan)
    with pytest.raises(ValueError, match=r"0\.5 to 10 m away"):
        prism_goggles.Goggles(distance_m=0.1)
    with pytest.raises(ValueError, match=r"0\.5 to 10 m away"):
        prism_goggles.aside_m(1.0, 11.0)
    with pytest.raises(ValueError, match="less than a right angle"):
        prism_goggles.aside_m(90.0, 2.0)
    with pytest.raises(ValueError, match="less than a right angle"):
        prism_goggles.settled_deg(math.inf)
    with pytest.raises(ValueError, match="whole throws"):
        prism_goggles.expected_deg(10.0, 0.0, 1.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="whole throws"):
        prism_goggles.expected_deg(10.0, 0.0, True)
    with pytest.raises(ValueError, match="at most 1000 throws"):
        prism_goggles.throws(PAGE, [True] * 1001, 1)
    with pytest.raises(ValueError, match="at most 1000 throws"):
        prism_goggles.throws(PAGE, [1], 1)  # type: ignore[list-item]
    with pytest.raises(ValueError, match="a seed is a whole number"):
        prism_goggles.throws(PAGE, [True], -1)
    with pytest.raises(ValueError, match="a seed is a whole number"):
        prism_goggles.throws(PAGE, [True], 2**32)


def test_the_six_checks_hold():
    found = results("goggles")
    assert [r.key for r in found] == ["dioptre", "apex", "settle", "first", "after", "share"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("goggles")}
    assert f"{found['dioptre'].expected:.0f}" == "60"
    assert f"{found['apex'].expected:.2f}" == "11.42"
    assert f"{math.degrees(math.atan(0.1)):.3f}" == "5.711"
    assert f"{found['settle'].expected:.3f}" == "1.392"
    assert f"{prism_goggles.deviation_deg(30.0):.2f}" == "16.70"
    assert found["settle"].expected == pytest.approx(prism_goggles.deviation_deg(30.0) / 12, rel=1e-12)
    assert f"{found['first'].measured:.0f}" == "16" and found["first"].expected == 13.5
    assert f"{100 * (1 - 0.875):.1f}" == "12.5" and f"{100 * (1 - 0.80):.0f}" == "20"  # an eighth to a fifth
    assert f"{found['after'].measured:.2f}" == "-3.99" and found["after"].expected == -3.48
    assert f"{100 * found['after'].deviation:.0f}" == "15"
    assert f"{found['share'].measured:.0f}" == "11" and found["share"].expected == 9.0
    assert found["after"].setting["on"] == 120.0 and found["after"].setting["off"] == 30.0
    assert found["settle"].setting["dioptres"] == 30.0 and found["apex"].setting["dioptres"] == 10.0
    for r in found.values():
        assert r.setting["distance_m"] == 2.0
