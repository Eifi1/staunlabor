"""The growing dominoes' engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: thirteen stones from 8 mm to 1.04 m
and 49 kg, down in 4.3 s; a knock of 0.01 µJ that ends in 218 J, twenty billion times as much; a stone
that gives 112 times what it takes to tip it, the next that needs 5.06 times as much; the hit that
leaves 12 per cent of the motion, less than half of what the struck stone would need alone, and the
row leaning on it, which lowers its hump to 3 per cent; the largest factor, 1.67 at the page's gap,
1.89 at best for its stones, 2.4 for thin ones; a harder knock that does not help; the Dom tower at
the 25th stone; the hinges of the leaning row; energy kept between the hits; the time by another
rule; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import domino_growth as dg
from staunlabor.domain.experiments import domino_growth_figures

pytestmark = pytest.mark.unit

PAGE = dg.Row()


def test_thirteen_stones_from_8_mm_to_a_metre_and_49_kg_fall_in_4_3_s():
    assert (PAGE.factor, PAGE.gap, PAGE.thickness, PAGE.first_m, PAGE.stones, PAGE.knock) == (
        1.5,
        0.35,
        0.125,
        0.008,
        13,
        1.5,
    )
    f = domino_growth_figures(PAGE)
    assert f.outcome == "all" and f.fell == 13
    assert f"{f.last_m:.2f}" == "1.04" and f"{f.last_kg:.0f}" == "49" and f"{f.seconds:.1f}" == "4.3"
    # 1.5¹² = 130 times as high.
    assert round(f.last_m / PAGE.first_m) == 130
    assert dg.mass_kg(PAGE, 12) == pytest.approx(700 * 0.5 * 0.125 * f.last_m**3, rel=1e-12)
    assert (dg.DENSITY_KG_M3, dg.WIDTH) == (700.0, 0.5)


def test_a_knock_of_a_hundredth_of_a_microjoule_ends_in_218_joules():
    f = domino_growth_figures(PAGE)
    assert f"{f.knock_j * 1e6:.2f}" == "0.01" and f"{f.last_j:.0f}" == "218"
    assert 20e9 < f.gain < 22e9 and f"{f.gain / 1e9:.0f}" == "21"
    assert f.gain == pytest.approx(1.5**48 * f.pays / PAGE.knock, rel=1e-12)


def test_a_stone_gives_112_times_what_it_takes_and_the_next_needs_5_times_as_much():
    f = domino_growth_figures(PAGE)
    assert f"{f.pays:.0f}" == "112"
    assert dg.store_j(PAGE, 4) / dg.tip_j(PAGE, 4) == pytest.approx(f.pays, rel=1e-12)
    assert dg.tip_j(PAGE, 5) / dg.tip_j(PAGE, 4) == pytest.approx(1.5**4, rel=1e-12)
    assert f"{1.5**4:.2f}" == "5.06" and f"{f.pays / 1.5**4:.0f}" == "22"
    # Tipped at 7 degrees; the hump is the energy there.
    edge = math.atan(PAGE.thickness)
    assert f"{math.degrees(edge):.0f}" == "7"
    assert math.cos(edge) + PAGE.thickness * math.sin(edge) - 1 == pytest.approx(dg.tip_share(0.125), rel=1e-12)
    # Twice as thick, a stone gives only 24 times what it takes.
    assert f"{(1 - 0.25) / dg.tip_share(0.25):.0f}" == "24"


def test_the_hit_leaves_12_per_cent_which_alone_would_not_tip_the_next_stone():
    run = dg.stages(PAGE)
    last, before = run[-1], run[-2]
    kept = domino_growth_figures(PAGE).kept
    assert kept is not None and f"{100 * kept:.0f}" == "12"
    struck = dg.train(1.5, 0.35, 0.125, last.head, 0.0)
    after = last.energy - struck.height
    alone = dg.tip_share(0.125)
    assert f"{100 * after / alone:.0f}" == "45"
    # It hits at 32 degrees.
    assert f"{math.degrees(before.end_rad):.0f}" == "32"
    # With the row leaning on it, the hump is 3 per cent of a lone stone's.
    top = max(dg.train(1.5, 0.35, 0.125, last.head, before.end_rad * k / 2000).height for k in range(2001))
    assert f"{100 * (top - struck.height) / alone:.0f}" == "3"
    assert top - struck.height < after < alone
    # The stones behind bring 5.06 times less each: the fuel is what they and the head still give.
    moving = (before.energy - dg.train(1.5, 0.35, 0.125, before.head, before.end_rad).height) / 1.5**4
    assert after == pytest.approx(moving * kept, rel=1e-12)


def test_the_factor_ends_at_1_67_for_the_page_s_gap_and_at_1_89_for_the_best():
    f = domino_growth_figures(PAGE)
    assert f"{f.limit:.2f}" == "1.67"
    gaps = [k / 100 for k in range(5, 95)]
    best = max((dg.most_factor(g, 0.125), g) for g in gaps)
    assert f"{best[0]:.2f}" == "1.89" and 0.5 < best[1] < 0.53
    assert f"{max(dg.most_factor(g, 0.05) for g in gaps):.1f}" == "2.4"
    assert f"{max(dg.most_factor(g, 0.25) for g in gaps):.1f}" == "1.5"
    # Beyond, the gap decides: 1/s, where the falling stone just reaches the next.
    assert dg.most_factor(0.8, 0.125) == pytest.approx(1.25, rel=1e-8)
    # Equal stones always go on within the page's bounds: the worst gap for the thickest.
    assert dg.most_factor(0.05, 0.25) > 1.01
    assert dg.GAP[0] > 2 * 0.25**3 / (1 - 0.25**2)


def test_too_big_a_step_stops_the_row_at_the_second_stone_and_a_harder_knock_does_not_help():
    big = replace(PAGE, factor=1.8)
    for knock in (1.0, 1.5, 5.0, 20.0):
        f = domino_growth_figures(replace(big, knock=knock))
        assert f.outcome == "stops" and f.fell == 1 and f.speed_m_s is None
    # Between the gentle knock's bound and the long row's limit the knock decides.
    assert domino_growth_figures(replace(PAGE, factor=1.65)).outcome == "stops"
    assert domino_growth_figures(replace(PAGE, factor=1.65, knock=20.0)).outcome == "all"
    # With the best gap the same step goes through.
    assert domino_growth_figures(replace(big, gap=0.5)).outcome == "all"


def test_below_the_limit_too_weak_a_knock_stops_the_row_and_a_harder_one_brings_it_down():
    for gap, factor, limit in ((0.2, 1.2, "1.43"), (0.1, 1.0, "1.22")):
        row = replace(PAGE, gap=gap, factor=factor)
        weak = domino_growth_figures(row)
        assert weak.outcome == "stops" and weak.fell == 1
        assert factor < weak.limit and f"{weak.limit:.2f}" == limit
        assert domino_growth_figures(replace(row, knock=5.0)).outcome == "all"


def test_half_a_knock_tips_nothing_and_just_enough_tips_all():
    weak = domino_growth_figures(replace(PAGE, knock=0.9))
    assert weak.outcome == "stops" and weak.fell == 0 and weak.kept is None
    enough = domino_growth_figures(replace(PAGE, knock=1.0))
    assert enough.outcome == "all"


def test_a_gap_wider_than_the_falling_stone_is_high_ends_the_row():
    f = domino_growth_figures(replace(PAGE, gap=0.7))
    assert f.outcome == "short" and f.fell == 1 and f.kept is None
    assert dg.stages(replace(PAGE, gap=0.7))[0].end_rad == math.pi / 2


def test_the_25th_stone_is_higher_than_the_dom_tower_the_24th_is_not():
    row = replace(PAGE, stones=25)
    assert dg.height_m(row, 23) < 112 < dg.height_m(row, 24)
    f = domino_growth_figures(row)
    assert f.outcome == "all" and f"{f.last_m:.0f}" == "135"


def test_stones_that_do_not_grow_run_faster_than_in_the_kitchen():
    # Larham's 51.6 mm dominoes: 1.37 of √(g·h) measured, 1.63 without friction, a fifth more.
    row = dg.Row(factor=1.0, gap=0.62, thickness=0.0079 / 0.0516, first_m=0.05, stones=25)
    share = domino_growth_figures(row).speed_share
    assert share is not None and f"{share:.2f}" == "1.63" and f"{share / 1.37:.1f}" == "1.2"


def test_equal_stones_run_as_fast_as_van_leeuwen_s_table_says():
    table = {0.3: 1.82515, 0.4: 1.74231, 0.5: 1.67865, 0.6: 1.62447, 0.7: 1.57824, 0.8: 1.53779}
    for gap, speed in table.items():
        share = domino_growth_figures(dg.Row(factor=1.0, gap=gap, thickness=0.179, stones=25)).speed_share
        assert share == pytest.approx(speed, rel=1e-3), gap


def test_van_leeuwen_s_own_fuel_draws_his_figure():
    """His equation (25) takes one stone's whole fall for the fuel; with it the best factor comes
    within 0.02 of the 1.85 read off his figure 3, with the sum over the row it is 1.81."""

    def carries(r: float, s: float, d: float) -> bool:
        pitch, lean = s + d, 1 / r
        if lean * lean < pitch * pitch - d * d:
            x = (lean * lean + pitch * pitch - d * d) / (2 * lean * pitch)
        else:
            x = math.sqrt(1 - (d / pitch) ** 2)
        fuel = 1 - math.sqrt(1 - x * x) - d * x
        start = dg.train(r, s, d, 24, 0.0)
        j = start.inertia
        end = math.asin(r * s)
        hump = max(dg.train(r, s, d, 24, end * k / 200).height for k in range(201)) - start.height
        return fuel * (j - 1) / (r**4 * j - j + 1) >= hump

    def most(s: float) -> float:
        r = 1.0
        while (r + 0.002) * s < 1 and carries(r + 0.002, s, 0.14583):
            r += 0.002
        return r

    gaps = [0.5 + k / 100 for k in range(7)]
    assert max(most(s) for s in gaps) == pytest.approx(1.85, abs=0.02)
    assert max(dg.most_factor(s, 0.14583) for s in gaps) == pytest.approx(1.81, abs=0.005)


def test_every_stone_leans_with_its_corner_on_the_next():
    """From the tilts alone: the top corner of a leaning stone lies on the back of the one before it."""
    leaning = dg.train(1.5, 0.35, 0.125, 6, 0.3).tilts
    h = 1.0
    for a, b in itertools.pairwise(leaning):
        small = h / 1.5
        # The larger stone's foot is at 0, the smaller one's (gap + thickness)·h to the left.
        corner = (-(0.35 + 0.125) * h + small * math.sin(b), small * math.cos(b))
        from_face = corner[0] * math.cos(a) - corner[1] * math.sin(a)
        if b < leaning[-1]:
            assert from_face == pytest.approx(-0.125 * h, abs=1e-12)
        h = small
    assert all(b >= a for a, b in itertools.pairwise(leaning))


def test_energy_is_kept_between_the_hits_and_the_time_holds_by_another_rule():
    run = dg.stages(PAGE)
    stage = run[5]
    beat = dg.beat_s(PAGE, 5)

    def rate(tilt: float) -> float:
        now = dg.train(1.5, 0.35, 0.125, 5, tilt)
        return math.sqrt((stage.energy - now.height) / now.inertia)

    n = 4000
    even = [1 / rate(stage.end_rad * k / n) for k in range(n + 1)]
    simpson = (even[0] + even[-1] + 4 * sum(even[1:-1:2]) + 2 * sum(even[2:-1:2])) * stage.end_rad / (3 * n)
    assert stage.seconds == pytest.approx(beat * simpson, rel=1e-3)
    # The moment functions run through the same stages.
    total = sum(s.seconds for s in run)
    assert dg.tilts(PAGE, run, 0.0) == (0.0,) * 13
    assert dg.tilts(PAGE, run, total)[-1] == pytest.approx(math.pi / 2, rel=1e-9)
    assert dg.tilts(PAGE, run, total + 5) == dg.tilts(PAGE, run, total)
    moments = [dg.tilts(PAGE, run, total * k / 60) for k in range(61)]
    assert all(b[n] >= a[n] - 1e-9 for a, b in itertools.pairwise(moments) for n in range(13))


def test_a_row_that_stops_falls_back_to_the_stone_that_stands():
    row = replace(PAGE, factor=1.8)
    run = dg.stages(row)
    total = sum(s.seconds for s in run)
    middle = dg.tilts(row, run, total - run[1].seconds / 2)
    end = dg.tilts(row, run, total)
    assert run[1].stops and 0 < middle[1] < math.radians(7.2) and end[1] == 0.0
    # The first stone leans on the second, 39 degrees over.
    assert f"{math.degrees(end[0]):.0f}" == "39"
    assert dg.leading(run, 0.0) == (0, 0.0) and dg.leading(run, 1e9) == (1, run[1].seconds)


def test_the_engine_refuses_what_no_row_can_be():
    for change, words in (
        ({"factor": 0.9}, "times the last"),
        ({"gap": 0.01}, "next stone's height"),
        ({"thickness": math.nan}, "height thick"),
        ({"first_m": 1.0}, "4 to 50 mm"),
        ({"stones": 1}, "whole stones"),
        ({"stones": 2.5}, "whole stones"),
        ({"knock": 0.0}, "first stone needs"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="no such stone"):
        dg.height_m(PAGE, 13)
    with pytest.raises(ValueError, match="after the knock"):
        dg.tilts(PAGE, dg.stages(PAGE), -1.0)
    with pytest.raises(ValueError, match="next stone's height"):
        dg.most_factor(1.0, 0.125)
    with pytest.raises(ValueError, match="height thick"):
        dg.most_factor(0.35, 0.5)


def test_the_six_checks_hold():
    found = results("dominoes")
    assert [r.key for r in found] == ["equal", "measured", "whitehead", "toronto", "reach", "best"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert not any(r.derived for r in found)


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("dominoes")}
    assert f"{found['whitehead'].expected / 1e9:.1f}" == "2.1" and f"{found['whitehead'].measured / 1e9:.1f}" == "1.9"
    assert f"{found['whitehead'].setting['factor']:.2f}" == "1.41"
    assert f"{found['toronto'].expected:.4f}" == "1.0668" and f"{found['toronto'].measured:.3f}" == "1.055"
    assert f"{found['reach'].expected:.3f}" == "1.429"
    assert found["best"].expected == 1.85 and f"{found['best'].measured:.2f}" == "1.81"
    assert f"{found['measured'].measured:.2f}" == "1.63" and f"{found['equal'].measured:.4f}" == "1.6783"
    # Set up, the reach's row and the best's row fall to the end.
    for key in ("whitehead", "toronto", "reach", "best", "equal", "measured"):
        s = found[key].setting
        row = dg.Row(**{**s, "stones": int(s["stones"])})
        assert domino_growth_figures(row).outcome == "all", key
