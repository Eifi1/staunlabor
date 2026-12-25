"""The geese's wedge against the aerodynamics its page states.

Every figure in the page's words is asserted here: the page's seven geese with 20 cm between their wing tips, 2 m behind one
another, spared 32 % of their induced drag on average, the first 6 %, those of the third row 37 %; the second goose's best
place with 9 % of the span overlapped, two thirds spared; three times the induced drag exactly behind; the sum that does not
hang on the distance behind; the sources' own figures; the far wake against its own integral and the nearness against the
horseshoes it is made of; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import formation_flight as geese
from staunlabor.domain.experiments import vformation_figures

pytestmark = pytest.mark.unit

PAGE = geese.Flock()
PAIR = replace(PAGE, geese=2)
#: Hainsworth's median gap between the wing tips of 55 filmed Canada geese, the chart's dashed line.
MEDIAN_GAP_CM = 19.8


def percent(share: float) -> str:
    return f"{100 * share:.0f}"


def test_seven_geese_in_the_page_s_wedge_are_spared_a_third_and_the_first_little():
    f = vformation_figures(PAGE)
    assert (PAGE.geese, PAGE.gap_m, PAGE.behind_m, PAGE.span_m) == (7, 0.2, 2.0, 1.5)
    assert [percent(s) for s in f.savings] == ["6", "34", "34", "37", "37", "36", "36"]
    assert (percent(f.mean), percent(f.most), percent(f.least), f.hardest_row) == ("32", "37", "6", 0)
    assert (percent(f.front), percent(f.rear)) == ("2", "28")
    # The gap is 13 % of the span, near the median measured on Canada geese.
    assert percent(PAGE.gap_m / PAGE.span_m) == "13"


def test_the_best_place_has_the_wing_tips_overlapping_by_a_tenth_and_spares_two_thirds():
    f = vformation_figures(PAGE)
    assert f"{100 * f.best_gap_m:.0f}" == "-14" and percent(-f.best_gap_m / PAGE.span_m) == "9"
    assert percent(f.best) == "66"
    for gap in (f.best_gap_m - 0.02, f.best_gap_m + 0.02):
        assert geese.saving(PAGE.behind_m, PAGE.span_m + gap, PAGE.span_m) < f.best
    # All seven at that gap: the button's.
    there = vformation_figures(replace(PAGE, gap_m=-0.14))
    assert (percent(there.mean), percent(there.least), percent(there.most)) == ("68", "7", "81")
    # A best place at every distance and span the page allows, inside the stretch that is searched.
    for behind in (0.5, 6.0):
        for span in (1.25, 1.85):
            best = geese.best_gap_m(behind, span) / span
            assert -0.1 < best < -0.05
            assert best >= -geese.WEDGE_OVERLAP


def test_exactly_behind_a_goose_the_next_pays_three_times_the_induced_drag():
    f = vformation_figures(replace(PAIR, gap_m=-PAGE.span_m))
    assert percent(f.rear) == "-203" and f.rear == f.straight_behind
    assert f.air_second == pytest.approx(-2, abs=0.05)
    # Far behind, exactly three times: what it pays alone and twice as much again.
    assert geese.saving(500.0, 0.0, 1.5) == pytest.approx(-2, abs=1e-5)


def test_what_two_geese_spare_together_does_not_hang_on_the_distance_behind():
    pairs = [vformation_figures(replace(PAIR, behind_m=behind)) for behind in (0.5, 1.0, 2.0, 6.0)]
    together = [f.front + f.rear for f in pairs]
    assert max(together) - min(together) < 1e-12
    assert [percent(s) for s in together] == ["30"] * 4
    assert (percent(pairs[0].front), percent(pairs[0].rear)) == ("9", "21")
    assert (percent(pairs[-1].front), percent(pairs[-1].rear)) == ("0", "30")
    # So for the wedge: closer up, the first gets more and the last less, the mean stays.
    close = vformation_figures(replace(PAGE, behind_m=0.5))
    assert (percent(close.savings[0]), percent(close.savings[-1]), percent(close.mean)) == ("23", "28", "32")
    assert close.mean == pytest.approx(vformation_figures(PAGE).mean, abs=1e-12)


def test_further_apart_there_is_little_left_and_more_geese_spare_more():
    assert percent(vformation_figures(replace(PAGE, gap_m=1.5)).mean) == "8"
    means = [vformation_figures(replace(PAGE, geese=n)).mean for n in range(2, 10)]
    assert means == sorted(means)
    assert (percent(means[0]), percent(means[-1])) == ("15", "34")


def test_every_goose_of_a_wedge_is_spared_something():
    """The page's line says who is spared least, never that one pays: true at every setting of a wedge."""
    rows = set()
    for n in (3, 4, 7, 9):
        for span in (1.25, 1.5, 1.85):
            for behind in (0.5, 2.0, 6.0):
                for gap in (-geese.WEDGE_OVERLAP * span, -0.1, 0.0, 0.2, 1.5):
                    f = vformation_figures(geese.Flock(n, gap, behind, span))
                    assert f.least > 0
                    rows.add(f.hardest_row == 0)
    # Mostly the first goose; close up behind one another it can be another.
    assert rows == {True, False}


def test_the_far_wake_is_the_flat_sheet_s():
    """``(2/π)·∫√(1 − t²)·w dt`` by the midpoint rule in the angle, ``w`` the page's air far behind, clear of the tip."""
    for side in (2.2, 3.0, 5.0):
        pieces, total = 4000, 0.0
        for k in range(pieces):
            angle = math.pi * (k + 0.5) / pieces
            u = side + math.cos(angle)
            total += 2 * math.sin(angle) ** 2 * 2 * (u / math.sqrt(u * u - 1) - 1) / pieces
        assert geese.saving(1e6, side / 2, 1.0) == pytest.approx(total, rel=1e-6)
    # Tip to tip the sum is at its worst: still good to a hundredth of a per cent.
    assert geese.saving(1e6, 1.0, 1.0) == pytest.approx(0.546479, abs=1e-4)


def test_the_air_near_the_wing_is_that_of_the_horseshoes_the_sheet_is_made_of():
    """The appendix's upwash of one horseshoe, summed over an elliptic lift cut into slices, beside the wing."""
    span, slices = 2.0, 4000
    for behind, side in ((0.5, 1.6), (2.0, 1.4), (-1.0, 1.5), (3.0, 4.0)):
        total = 0.0
        for k in range(slices):
            top, low = math.sin(math.pi * k / (2 * slices)), math.sin(math.pi * (k + 1) / (2 * slices))
            strength = math.sqrt(1 - top * top) - math.sqrt(max(0.0, 1 - low * low))
            half = (top + low) / 2
            for y, sign in ((side - half, 1), (side + half, -1)):
                way = math.hypot(behind, y)
                total += sign * strength * (1 / y * (1 + behind / way) + y / (behind * way))
        # In shares of the own downwash Γ₀/(2b) = Γ₀/4, with 1/(4π) before the sum.
        assert geese.air(behind, side, span) == pytest.approx(total / math.pi, rel=1e-4)


def test_the_air_sinks_behind_the_wing_and_rises_beside_it():
    assert geese.air(6.0, 0.0, 1.5) == pytest.approx(-2, abs=0.02)
    assert f"{vformation_figures(PAGE).air_second:.2f}" == "0.21"
    assert geese.air(2.0, 0.76, 1.5) > geese.air(2.0, 1.0, 1.5) > geese.air(2.0, 2.0, 1.5) > 0
    # At the very tip, and level with the wing, it is held at the nearest place that is reckoned.
    assert math.isfinite(geese.air(2.0, 0.75, 1.5))
    assert geese.air(0.0, 1.5, 1.5) == pytest.approx(geese.air(600.0, 1.5, 1.5) / 2, rel=1e-5)
    assert geese.air(0.1, 1.5, 1.5) == geese.air(0.2, 1.5, 1.5)


def test_the_sources_figures_the_page_quotes():
    """Hainsworth's 36 % at the median gap of 19.8 cm, Cutts and Speakman's 14 % and 2.4 %: theirs, worked out with another
    model. The page's own mean lies near the first, which it does not call a proof."""
    assert abs(100 * PAGE.gap_m - MEDIAN_GAP_CM) < 0.5
    assert abs(0.36 - vformation_figures(PAGE).mean) < 0.05
    # 2.4 % of the total for 14 % of the induced part: there it is about a sixth of the whole.
    assert round(0.14 / 0.024) == 6
    # The wake's other limit, two lines π/4 of a span apart: a good fifth of overlap (Blake and Multhopp round it to 22 %).
    assert 0.2 < 1 - math.pi / 4 < 0.22


def test_the_engine_refuses_what_no_wedge_is():
    for change, words in (
        ({"geese": 1}, "2 to 9 geese"),
        ({"geese": 10}, "2 to 9 geese"),
        ({"span_m": 1.2}, "1.25 to 1.85 m"),
        ({"span_m": math.nan}, "1.25 to 1.85 m"),
        ({"behind_m": 0.4}, "0.5 to 6 m behind"),
        ({"gap_m": 1.6}, "wing tips"),
        ({"gap_m": -0.5}, "wing tips"),
        ({"geese": 2, "gap_m": -1.51}, "wing tips"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("vformation")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    read = {key: (f"{r.expected:.4g}", f"{r.measured:.4g}") for key, r in found.items()}
    assert read == {
        "wide": ("5.368", "5.5"),
        "five": ("6.745", "6.861"),
        "share": ("98.5", "97.6"),
        "sweet": ("10", "9.108"),
        "most": ("72", "68.23"),
        "behind": ("-200", "-200.4"),
    }
    assert {key for key, r in found.items() if r.derived} == {"most", "behind"}
