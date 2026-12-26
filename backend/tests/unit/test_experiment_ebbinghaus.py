"""Among giants: the fit against the authors' table of every person's matches, where the small circles change sides, and every
figure the page says."""

from __future__ import annotations

import math
import statistics
from itertools import pairwise

import pytest

from staunlabor.domain.checks import ebbinghaus as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ebbinghaus_circles as e

NAN = math.nan
#: Urale and Schwarzkopf 2023, osf.io/guhsf, rstruct.mat, field "dist": every person's g less that without circles, a row for each
#: distance; two people's matches are missing at one of them.
PEOPLE = {
    "large": (
        (0.0021, -0.1286, -0.1087, -0.2385, -0.0754, -0.3268, -0.1653, -0.127, -0.3342, -0.0062, -0.377, -0.1932),
        (NAN, -0.1486, -0.1958, -0.2145, -0.1293, -0.2786, -0.0691, -0.0804, -0.3225, -0.0792, NAN, -0.2559),
        (-0.2643, -0.1062, -0.1657, -0.3274, -0.1369, -0.2603, 0.0059, -0.1209, -0.3444, -0.1405, -0.4347, -0.3119),
        (-0.3708, -0.1016, -0.2627, -0.1936, -0.1659, -0.3993, -0.1579, -0.0937, -0.3715, -0.1915, -0.4989, -0.2548),
        (-0.321, -0.0872, -0.1691, -0.4574, -0.1801, -0.4073, -0.2628, -0.0831, -0.4378, -0.2105, -0.4079, -0.2975),
        (-0.3437, -0.1264, -0.2096, -0.347, -0.2015, -0.3312, -0.2443, -0.069, -0.4072, -0.2117, -0.49, -0.3779),
        (-0.3151, -0.1055, -0.1308, -0.2749, -0.176, -0.2766, -0.248, -0.045, -0.3912, -0.2017, -0.3726, -0.2828),
    ),
    "small": (
        (0.2252, 0.0242, 0.2823, 0.2126, 0.1136, 0.0528, 0.3877, -0.1954, 0.0082, 0.1696, 0.1909, 0.1771),
        (0.196, -0.0005, 0.2093, -0.0324, 0.0761, -0.0413, 0.4138, -0.1137, -0.0397, 0.1691, 0.0248, 0.0612),
        (0.1014, 0.0065, 0.1215, -0.1386, 0.0375, 0.074, 0.3156, -0.0995, -0.041, 0.0972, -0.0354, 0.0457),
        (0.0795, 0.0042, 0.0594, -0.0536, 0.0063, -0.0416, 0.1379, -0.1487, -0.103, 0.0387, -0.124, -0.0892),
        (-0.0096, 0.021, 0.0554, 0.1369, -0.0299, -0.0297, 0.0532, -0.1627, -0.1545, 0.0136, -0.1514, -0.0176),
        (-0.0454, -0.0238, 0.0365, 0.0091, -0.0155, -0.0272, 0.0679, -0.1453, -0.1542, -0.0598, -0.1723, -0.0535),
        (-0.0717, -0.0471, 0.0095, -0.2966, -0.06, 0.0213, -0.0079, -0.0989, -0.2139, -0.1153, -0.1788, -0.1249),
    ),
}


def _pct(ring: str, gap: float) -> float:
    return round(100 * e.error(ring, gap), 1)


@pytest.mark.parametrize("ring", ["small", "large"])
def test_the_measured_points_are_the_peoples_own(ring):
    for row, (people, larger, mean, low, high) in zip(PEOPLE[ring], e.MEASURED[ring], strict=True):
        seen = [g for g in row if not math.isnan(g)]
        assert len(row) == 12
        assert (len(seen), sum(g > 0 for g in seen)) == (people, larger)
        assert statistics.mean(seen) == pytest.approx(mean, abs=6e-5)
        assert (min(seen), max(seen)) == (low, high)
    shown = e.measured(ring)
    assert [p.gap for p in shown] == pytest.approx([g / 0.56 for g in e.GAPS_DEG])
    assert shown[0].mean == pytest.approx(2 ** e.MEASURED[ring][0][2] - 1)


def test_the_fit_passes_close_to_the_means():
    worst = {}
    for ring, (a, b, c) in e.FITS.items():
        points = zip(e.measured(ring), e.GAPS_DEG, strict=True)
        worst[ring] = max(abs(p.mean - (2 ** (a * x**b + c) - 1)) for p, x in points)
    assert {ring: round(100 * off, 1) for ring, off in worst.items()} == {"small": 1.2, "large": 2.1}


def test_the_page_starts_with_small_circles_close_by():
    start = e.Setup()
    assert (start.ring, start.gap) == ("small", 0.25)
    assert e.figures(start).gap_deg == pytest.approx(0.14)
    assert (e.DISC_DEG, e.RING_DEG, e.CIRCLES) == (0.56, {"small": 0.2, "large": 0.84}, 8)
    assert (round(e.RING_DEG["small"] / e.DISC_DEG, 2), e.RING_DEG["large"] / e.DISC_DEG) == (0.36, pytest.approx(1.5))


def test_small_circles_change_sides_with_the_distance_and_large_ones_do_not():
    assert [_pct("small", g) for g in (0.25, 1.0, 4.0)] == [10.3, 3.3, -3.4]
    assert [_pct("large", g) for g in (0.25, 1.25, 4.0)] == [-10.6, -14.6, -16.3]
    assert round(e.turning_gap(), 2) == 1.97
    assert round(e.turning_gap() * e.DISC_DEG, 2) == 1.10
    # For large circles the formula crosses naught far below the smallest distance measured.
    a, b, c = e.FITS["large"]
    assert (-c / a) ** (1 / b) < 0.2 * e.GAPS_DEG[0]
    assert e.error("small", e.turning_gap()) == pytest.approx(0, abs=1e-12)
    for ring in ("small", "large"):
        path = e.by_gap(ring)
        assert (path[0][0], path[-1][0], len(path)) == (0.25, 4.0, 76)
        assert all(a > b for (_, a), (_, b) in pairwise(path))
    assert all(off < 0 for _, off in e.by_gap("large"))


def test_the_same_disc_twice():
    """The usual picture: small circles close by, large ones further off."""
    usual = (1 + e.error("small", 0.25)) / (1 + e.error("large", 1.25)) - 1
    assert round(100 * usual) == 29
    assert round(100 * e.figures(e.Setup("small", 0.25)).between) == 23
    assert round(100 * e.figures(e.Setup("small", 4.0)).between) == 15


def test_what_the_page_says_of_the_people():
    small, large = e.measured("small"), e.measured("large")
    # Two people's matches are missing at one distance of the large circles, none elsewhere.
    assert [p.people for p in large] == [12, 10, 12, 12, 12, 12, 12]
    # Close by, 11 of 12 see the disc larger; at 2 widths half of them; at 4 widths 3.
    assert [(p.larger, p.people) for p in small if p.gap < 4.5] == [
        (11, 12),
        (7, 12),
        (8, 12),
        (6, 12),
        (5, 12),
        (3, 12),
    ]
    assert [p.gap for p in small] == pytest.approx([0.25, 0.75, 1.25, 2.02, 2.77, 4.02, 8.04], abs=0.005)
    # From 13 per cent smaller to 31 per cent larger with the same figure.
    assert (round(100 * small[0].lowest), round(100 * small[0].highest)) == (-13, 31)
    # Among large circles nobody sees it larger by even half a per cent.
    assert max(p.highest for p in large) < 0.005
    assert sum(p.larger for p in large) == 2
    # The chart's axis holds every whisker.
    assert min(p.lowest for p in small + large) > -0.3
    assert max(p.highest for p in small + large) < 0.35


def test_what_the_page_tells_the_visitor_of_the_people_beside_his_own_setting():
    """The distances measured nearest to the page's near and far figures, 0.25 and 4 widths."""
    told = {ring: [round(100 * e.measured(ring)[k].mean, 1) for k in (0, 5)] for ring in e.FITS}
    assert told == {"small": [10.0, -3.3], "large": [-11.3, -17.6]}


def test_what_others_found():
    assert e.KNOL_FIGURES == (27, 2, 9)
    assert e.KNOL_FIGURES[2] / e.KNOL_FIGURES[0] == pytest.approx(0.33, abs=0.005)
    assert e.KNOL_MOST_PCT == 10
    assert e.HAND_PEOPLE == (14, 144)


def test_the_disc_measured_is_as_wide_as_six_millimetres_at_sixty_centimetres():
    assert round(600 * 2 * math.tan(math.radians(e.DISC_DEG / 2))) == 6


def test_a_doubling_of_the_distance_takes_three_per_cent_off():
    """Nearly the same share each time: 3.2 per cent from the nearest distance, 3.4 to the farthest."""
    taken = []
    for gap in (0.25, 0.5, 1.0, 2.0):
        ratio = (1 + e.error("small", 2 * gap)) / (1 + e.error("small", gap))
        taken.append(round(100 * (1 - ratio), 1))
    assert taken == [3.2, 3.2, 3.3, 3.4]


def test_the_rounds_start_too_large_and_too_small_in_turn_and_inside_the_slider():
    assert len(e.ROUNDS) == 10
    for k, (given, start) in enumerate(e.ROUNDS):
        assert (start > given) == (k % 2 == 0)
        assert 0.2 < abs(start / given - 1) < 0.35
        assert 60 <= start <= 150
        # Room for what most people set.
        assert 60 / given < 0.7
        assert 150 / given > 1.35
    assert len({given for given, _ in e.ROUNDS}) == 10


@pytest.mark.parametrize(
    ("ring", "gap", "says"),
    [
        ("medium", 1.0, "small or large"),
        ("small", 0.24, "0.25 to 4"),
        ("large", 4.1, "0.25 to 4"),
        ("large", NAN, "0.25 to 4"),
    ],
)
def test_it_refuses_what_is_no_setup(ring, gap, says):
    with pytest.raises(ValueError, match=says):
        e.Setup(ring, gap)


def test_the_checks_hold():
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    found = {r.key: r for r in results("ebbinghaus")}
    shown = {key: (round(r.expected, 1), round(r.measured, 1)) for key, r in found.items()}
    assert shown["far"] == (-16.3, -16.3)
    assert shown["turn"] == (1.2, 1.1)
    assert shown["people"] == (102.8, 102.2)
    assert shown["between"] == (23.4, 23.4)
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
