"""The black pen's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the paper's 130 mm
in 30 minutes, 65 mm in 7.5, the stroke 15 mm up and reached after 24 seconds; the
dyes at 70, 50 and 30 mm when the water is 100 mm past it; 200 lots, widths of 13.1
and 14.3 mm there and of 6.8 and 7.3 after a quarter of the way; 95 % of a spot
within its width; 0.13 % astray at a resolution of 1.5; the black pen apart after 26
minutes and 105 mm, the green after 3; blue and red 5 mm apart and 7.1 mm wide after
25 mm, 20 and 13.7 after 100; not apart after 40 minutes at four times and at a
quarter of the hold; 150 molecules a dye; Tsvet's 1906 in the seed; the lots against
the binomial spread; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
import statistics

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chromatography_figures
from staunlabor.domain.experiments import paper_chromatography as pc

pytestmark = pytest.mark.unit

PAGE = pc.Strip()


def at(way_mm: float, **change: object) -> pc.Strip:
    """The page's strip when the water is ``way_mm`` past the stroke."""
    return pc.Strip(time_min=pc.minutes_to(pc.START_MM + way_mm), **change)  # type: ignore[arg-type]


def test_the_water_climbs_130_mm_in_30_minutes_and_half_of_it_in_a_quarter():
    assert pc.front_mm(30.0) == 130.0 and pc.front_mm(7.5) == 65.0
    assert pc.START_MM == 15.0
    assert f"{60 * pc.minutes_to(pc.START_MM):.0f}" == "24"
    assert pc.minutes_to(2 * 60.0) == pytest.approx(4 * pc.minutes_to(60.0))
    # The strip is longer than the water climbs in its time.
    assert pc.front_mm(pc.TIME[1]) < pc.PAPER_MM


def test_before_the_water_is_at_the_stroke_nothing_moves():
    f = chromatography_figures(pc.Strip(time_min=0.3))
    assert 0 < f.front_mm < pc.START_MM and f.way_mm == 0.0
    assert all(spot.way_mm == 0.0 and spot.width_mm == PAGE.stroke_mm for spot in f.spots)
    assert f.resolution == 0.0 and f.astray == 0.5
    # A stroke without width too: no nought over nought.
    assert chromatography_figures(pc.Strip(stroke_mm=0.0)).resolution == 0.0


def test_the_dyes_get_as_far_as_their_share_of_the_water_s_way():
    f = chromatography_figures(at(100.0))
    assert [spot.dye for spot in f.spots] == ["blue", "red", "yellow"]
    assert [f"{spot.rf:.2f}" for spot in f.spots] == ["0.70", "0.50", "0.30"]
    assert [round(spot.way_mm, 9) for spot in f.spots] == [70.0, 50.0, 30.0]
    assert f.pieces == pytest.approx(200)


def test_the_spots_widen_as_the_root_of_the_way():
    blue, red, _ = chromatography_figures(at(100.0)).spots
    assert f"{blue.width_mm:.1f} {red.width_mm:.1f}" == "13.1 14.3"
    blue, red, _ = chromatography_figures(at(25.0)).spots
    assert f"{blue.width_mm:.1f} {red.width_mm:.1f}" == "6.8 7.3"
    # Without the stroke's own width: four times the way, exactly twice as wide.
    near, far = (chromatography_figures(at(way, stroke_mm=0.0)).spots[0].width_mm for way in (25.0, 100.0))
    assert far == pytest.approx(2 * near)
    # A width is four standard deviations: 95 % of the molecules.
    assert f"{100 * (1 - 2 * pc.astray(1.0)):.0f}" == "95"


def test_the_distance_outgrows_the_width():
    near, far = chromatography_figures(at(25.0)), chromatography_figures(at(100.0))
    assert f"{near.gap_mm:.0f} {near.width_mm:.1f}" == "5 7.1"
    assert f"{far.gap_mm:.0f} {far.width_mm:.1f}" == "20 13.7"
    assert near.resolution < 1 < far.resolution


def test_the_black_pen_is_apart_after_26_minutes_the_green_one_after_3():
    black, green = chromatography_figures(PAGE), chromatography_figures(pc.Strip(pen="green"))
    assert f"{black.apart_min:.0f} {black.apart_mm:.0f}" == "26 105"
    assert f"{green.apart_min:.0f}" == "3"
    for pen in ("black", "other", "green"):
        apart = chromatography_figures(pc.Strip(pen=pen)).apart_min
        assert chromatography_figures(pc.Strip(pen=pen, time_min=apart)).resolution == pytest.approx(pc.APART)
    assert f"{100 * pc.astray(pc.APART):.2f}" == "0.13"


def test_too_firm_a_hold_is_as_bad_as_too_loose_a_one():
    firm, loose = (chromatography_figures(pc.Strip(time_min=40.0, hold=hold)) for hold in (4.0, 0.25))
    assert firm.resolution == pytest.approx(loose.resolution)
    assert firm.resolution < pc.APART < chromatography_figures(pc.Strip(time_min=40.0)).resolution


def test_a_pen_of_one_dye_stays_one_spot():
    f = chromatography_figures(pc.Strip(pen="red", time_min=40.0))
    assert len(f.spots) == 1 and f.resolution is None and f.apart_min is None and f.astray is None
    assert f.spots[0].width_mm > PAGE.stroke_mm


def test_the_two_black_pens_share_no_dye():
    assert not set(pc.PENS["black"]) & set(pc.PENS["other"])
    for dyes in pc.PENS.values():
        assert list(dyes) == sorted(dyes, key=lambda dye: -pc.DYES[dye])


def test_the_share_astray_is_the_bell_curve_s_tail():
    for rs in (0.0, 0.3, 1.0, 1.5, 3.0):
        assert pc.astray(rs) == pytest.approx(math.erfc(2 * rs / math.sqrt(2)) / 2, abs=1e-9)
    assert pc.astray(50.0) < 1e-9


def test_the_molecules_drawn_by_lot_follow_the_formula():
    strip = at(100.0)
    spots = chromatography_figures(strip).spots
    for lane, spot in enumerate(spots):
        ups = [up for lot in range(20) for up, _ in pc.drawn(strip, lane, pc.EXHIBIT_SEED + 5000 * lot)]
        assert len(ups) == 20 * pc.MOLECULES == 3000
        error = spot.width_mm / 4 / math.sqrt(len(ups))
        assert abs(statistics.mean(ups) - spot.way_mm) < 4 * error
        assert 4 * statistics.pstdev(ups) == pytest.approx(spot.width_mm, rel=0.05)
    assert pc.MOLECULES == 150 and pc.EXHIBIT_SEED == 1906


def test_a_longer_way_continues_the_shorter_one():
    near, far = (pc.drawn(at(way), 0, 7) for way in (40.0, 41.0))
    for (up, across), (later, same) in zip(near, far, strict=True):
        assert same == across and 0 <= across < 1
        # Two pieces of half a millimetre more: up by nought, one or two of them.
        assert round((later - up) / PAGE.step_mm, 9) in (0.0, 1.0, 2.0)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"pen": "gold"}, "the pen is one"),
        ({"time_min": -1.0}, "minutes in the water"),
        ({"time_min": 41.0}, "minutes in the water"),
        ({"hold": 0.0}, "the paper's hold"),
        ({"step_mm": 0.1}, "a piece of way"),
        ({"stroke_mm": 11.0}, "the stroke is"),
        ({"time_min": math.nan}, "minutes in the water"),
    ],
)
def test_a_strip_out_of_bounds_is_refused(change: dict, words: str):
    with pytest.raises(ValueError, match=words):
        chromatography_figures(pc.Strip(**change))


@pytest.mark.parametrize("seed", [-1, 2**32, True, 1.5])
def test_a_seed_that_is_no_whole_number_of_32_bits_is_refused(seed):
    with pytest.raises(ValueError, match="a seed is"):
        pc.drawn(PAGE, 0, seed)


def test_the_checks_land_where_their_words_say():
    found = {r.key: r for r in results("chromatography")}
    assert list(found) == ["water", "held", "tosses", "neighbours", "four_times", "overlap"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["water"].expected == 65.0 and found["held"].expected == 25.0 and found["tosses"].expected == 10.0
    assert f"{found['neighbours'].expected:.2f}" == "1.48"
    assert f"{found['four_times'].expected / 2:.2f}" == "1.69"
    assert f"{100 * found['overlap'].measured:.3f}" == "0.135"
    widths = [s.width_mm for s in chromatography_figures(at(100.0, stroke_mm=0.0)).spots]
    assert [f"{w:.2f}" for w in widths[:2]] == ["12.96", "14.14"]
    # The scatter of a width drawn from 3000: one in √6000.
    assert f"{100 / math.sqrt(2 * 3000):.1f}" == "1.3"
    assert [r.key for r in found.values() if r.derived] == ["tosses"]
