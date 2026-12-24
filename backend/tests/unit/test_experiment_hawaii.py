"""The island drifts away (``hotspot_track``): every figure the page ``hawaii`` states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.hawaii import CASES
from staunlabor.domain.experiments import hawaii_best, hawaii_figures, hawaii_line, hawaii_satellite
from staunlabor.domain.experiments import hotspot_track as h

BY_NAME = {v.name: v for v in h.VOLCANOES}
#: What the page quotes and does not compute: the authors' weighted line for the Hawaiian chain, mm a
#: year (Clague & Dalrymple, 1987); the beginning of the bend by newer ages, Ma (O'Connor et al., 2013,
#: "≥47.5 Ma"; Sharp & Clague, 2006, "about 50 million years ago").
WEIGHTED = (92.0, 3.0)
NEWER_BEND_MA = (47.5, 50.0)
#: How long the station on Mauna Kea has been measured, years (MIDAS, read on 2026-12-23); the speed
#: O'Connor et al. (2013) find between about 57 and 25 million years ago, mm a year; and how wide the
#: band is in which the volcanoes stand, km (Clague & Dalrymple, 1987).
MEASURED_YR = 27.94
EARLIER_MM_YR = 57.0
BAND_KM = (200.0, 300.0)


def test_the_line_through_the_ages_gives_the_papers_table_again() -> None:
    """Table 1.5, simple regression: speed, error, correlation and the line through Kilauea."""
    chain, whole, emperor = hawaii_line("hawaiian"), hawaii_line("whole"), hawaii_line("emperor")
    assert (round(chain.speed_mm_yr / 10, 1), round(chain.error_mm_yr / 10, 1)) == (8.6, 0.3)
    assert round(chain.r, 3) == 0.985
    assert round(chain.through_mm_yr / 10, 1) == 9.1
    assert (round(whole.error_mm_yr / 10, 1), round(whole.r, 3)) == (0.2, 0.992)
    assert whole.speed_mm_yr == pytest.approx(78, abs=2)
    assert round(whole.through_mm_yr / 10, 1) == 8.2
    assert (round(emperor.speed_mm_yr / 10, 1), round(emperor.error_mm_yr / 10, 1)) == (6.5, 0.8)
    assert (chain.volcanoes, whole.volcanoes, emperor.volcanoes) == (28, 37, 9)


def test_the_page_says_86_give_or_take_3_and_77_give_or_take_2() -> None:
    chain, whole = hawaii_line("hawaiian"), hawaii_line("whole")
    assert (round(chain.speed_mm_yr), round(chain.error_mm_yr)) == (86, 3)
    assert (round(whole.speed_mm_yr), round(whole.error_mm_yr)) == (77, 2)
    # The authors' weighted line lies within both errors of the simple one.
    assert WEIGHTED[0] - chain.speed_mm_yr < WEIGHTED[1] + chain.error_mm_yr


def test_the_main_islands_alone_say_little() -> None:
    islands = hawaii_line("islands")
    assert (round(islands.speed_mm_yr), round(islands.error_mm_yr)) == (113, 10)


def test_the_chain_was_slower_once_and_its_volcanoes_miss_by_as_much_as_their_band_is_wide() -> None:
    assert hawaii_line("hawaiian").speed_mm_yr > EARLIER_MM_YR
    assert BAND_KM[0] <= h.miss_km(hawaii_best("hawaiian")) <= BAND_KM[1]
    assert BAND_KM[0] <= h.miss_km(hawaii_best("whole")) <= BAND_KM[1]


def test_the_line_is_the_least_squares_one() -> None:
    """Moved a little either way, slope or height, the squares of the ages' misses grow."""
    rows = [(v.along_km, v.age_ma) for v in h.inside("hawaiian")]
    one = hawaii_line("hawaiian")

    def squares(speed: float, start: float) -> float:
        return sum((a - (d - start) / speed) ** 2 for d, a in rows)

    least = squares(one.speed_mm_yr, one.start_km)
    for ds, dk in ((0.5, 0.0), (-0.5, 0.0), (0.0, 5.0), (0.0, -5.0), (0.5, 5.0)):
        assert squares(one.speed_mm_yr + ds, one.start_km + dk) > least


def test_midway_alone_gives_88_millimetres_a_year() -> None:
    midway = BY_NAME["Midway"]
    assert (midway.along_km, midway.age_ma) == (2432, 27.7)
    assert round(midway.along_km / midway.age_ma) == 88


def test_the_satellites_say_72_on_mauna_kea_and_26_near_bern() -> None:
    speed, error, azimuth = hawaii_satellite("MKEA")
    assert (round(speed), round(error, 1), round(azimuth)) == (72, 0.2, 299)
    speed, error, azimuth = hawaii_satellite("ZIMM")
    assert (round(speed), round(error, 1), round(azimuth)) == (26, 0.1, 50)


def test_mauna_kea_goes_63_millimetres_west_and_35_north_measured_for_28_years() -> None:
    east, north = h.STATIONS["MKEA"][:2]
    assert (round(-east), round(north), round(MEASURED_YR)) == (63, 35, 28)


def test_zimmerwald_goes_two_metres_in_eighty_years() -> None:
    assert round(hawaii_satellite("ZIMM")[0] * h.LIFE_YR / 1000) == 2


def test_the_ages_the_page_names() -> None:
    """Kauai a good 5 million years, Midway almost 28, the chain 39, Suiko 65 and 951 m deep; the bend 43."""
    assert (BY_NAME["Kauai"].age_ma, BY_NAME["Midway"].age_ma) == (5.1, 27.7)
    assert round(h.oldest_ma("hawaiian")) == 39
    assert round(BY_NAME["Suiko"].age_ma) == 65
    assert h.SUMMITS[-1] == (BY_NAME["Suiko"].age_ma, -951)
    assert round(h.TURN_MA) == 43
    assert len(h.SUMMITS) - 1 == 7  # the first is the volcano still under the sea


def test_row_and_satellite_point_the_same_way_and_differ_in_speed_by_more_than_their_errors() -> None:
    chain, (speed, error, azimuth) = hawaii_line("hawaiian"), hawaii_satellite("MKEA")
    assert abs(hawaii_best("hawaiian").azimuth_deg - azimuth) < 1
    gap = chain.speed_mm_yr - speed
    assert round(gap) == 14
    assert gap > 4 * math.hypot(chain.error_mm_yr, error)


def test_a_fingernail_grows_42_millimetres_a_year_and_mauna_kea_goes_1_7_times_as_fast() -> None:
    assert round(h.NAIL_MM_YR) == 42
    assert round(hawaii_satellite("MKEA")[0] / h.NAIL_MM_YR, 1) == 1.7
    assert round(hawaii_satellite("ZIMM")[0] / h.NAIL_MM_YR, 1) == 0.6


def test_in_a_life_of_eighty_years_it_is_nearly_six_metres() -> None:
    assert round(hawaii_satellite("MKEA")[0] * h.LIFE_YR / 1000, 1) == 5.8
    assert hawaii_figures(h.Slide(72.0, 299.0)).life_m == pytest.approx(5.76)


def test_the_best_slides_are_the_best_of_all_whole_numbers() -> None:
    assert hawaii_best("islands") == h.Slide(122, 304, 0, "islands")
    assert hawaii_best("hawaiian") == h.Slide(88, 299, 0, "hawaiian")
    assert hawaii_best("whole") == h.Slide(85, 298, 78, "whole")
    for reach in ("islands", "hawaiian"):
        aim = hawaii_best(reach)
        around = [
            h.miss_km(h.Slide(float(v), float(a), 0.0, reach)) for v in range(60, 141, 4) for a in range(284, 321, 3)
        ]
        assert min(around) >= h.miss_km(aim)
    aim = hawaii_best("whole")
    around = [
        h.miss_km(h.Slide(float(v), float(a), float(t), "whole"))
        for v in range(76, 95, 3)
        for a in range(290, 311, 4)
        for t in range(50, 91, 4)
    ]
    assert min(around) >= h.miss_km(aim)


def test_even_the_best_slide_misses_by_74_202_and_217_km() -> None:
    assert [round(h.miss_km(hawaii_best(reach))) for reach in h.VIEWS] == [74, 202, 217]


def test_the_turn_is_known_loosely_but_without_one_the_row_misses_by_twice_as_much() -> None:
    least = h.miss_km(hawaii_best("whole"))
    sixty = min(h.miss_km(h.Slide(float(v), float(a), 60.0, "whole")) for v in range(76, 92) for a in range(290, 308))
    none = min(h.miss_km(h.Slide(float(v), float(a), 0.0, "whole")) for v in range(66, 92) for a in range(290, 320))
    assert round(sixty) == 234
    assert sixty / least < 1.09
    assert none / least > 1.8
    assert h.verdict(replace(hawaii_best("whole"), speed_mm_yr=82, azimuth_deg=299, turn_deg=60)) == "fits"


def test_the_slide_is_a_great_circle_and_a_stiff_plate() -> None:
    """Before the bend matters a volcano stands exactly speed × age away in the direction set, seen from
    today and from any time before; two volcanoes keep their distance on the way, the turn included."""
    slide = h.Slide(88.0, 299.0, 78.0, "whole")
    for age, now in ((5.1, 0.0), (27.7, 0.0), (43.1, 0.0), (43.1, 13.1), (64.7, 50.0)):
        x, y = h.place(slide, age, now)
        assert math.hypot(x, y) == pytest.approx(88 * (age - now))
        towards = 299 if now < h.TURN_MA else 377
        assert math.degrees(math.atan2(x, y)) % 360 == pytest.approx(towards % 360)
    a, b = (h._spot(slide, 64.7, now) for now in (0.0, 40.0))
    c, d = (h._spot(slide, 50.0, now) for now in (0.0, 40.0))
    assert h._apart_km(a, c) == pytest.approx(h._apart_km(b, d))
    assert h.place(slide, 3.0, 3.0) == (0.0, 0.0)


def test_the_map_agrees_with_the_tables_distances_up_to_the_bend() -> None:
    for v in h.inside("hawaiian"):
        if v.lat is not None and v.lon is not None and v.along_km > 0:
            assert math.hypot(*h.on_map(v.lat, v.lon)) == pytest.approx(v.along_km, rel=0.14)
    assert sum(v.lat is None for v in h.VOLCANOES) == 4
    assert [sum(v.lat is not None for v in h.inside(reach)) for reach in h.VIEWS] == [14, 25, 33]


def test_the_clocks_go_back_5_39_and_65_million_years() -> None:
    assert [h.oldest_ma(reach) for reach in h.VIEWS] == [5.1, 38.7, 64.7]
    assert all(newer > h.TURN_MA for newer in NEWER_BEND_MA)


def test_the_verdict_names_what_is_wrong_first() -> None:
    aim = hawaii_best("hawaiian")
    assert h.verdict(h.Slide()) == "slow"
    assert h.verdict(replace(aim, speed_mm_yr=120)) == "fast"
    assert h.verdict(replace(aim, azimuth_deg=320)) == "north"
    assert h.verdict(replace(aim, azimuth_deg=280)) == "south"
    assert h.verdict(replace(hawaii_best("whole"), turn_deg=0)) == "turn"
    assert all(h.verdict(hawaii_best(reach)) == "fits" for reach in h.VIEWS)
    # The satellites' speed alone is too slow for the row of islands.
    assert h.verdict(replace(aim, speed_mm_yr=72)) == "slow"


def test_the_drawing_wears_the_volcanoes_down_and_sinks_them() -> None:
    assert [h.summit_m(age) for age, _ in h.SUMMITS] == [high for _, high in h.SUMMITS]
    assert h.summit_m(2.925) == pytest.approx((3055 + 1598) / 2)
    assert h.summit_m(20.0) > 0 > h.summit_m(40.0)
    assert h.summit_m(80.0) == -951


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"reach": "emperor"}, "a view is one of"),
        ({"speed_mm_yr": 19.0}, "20 to 160"),
        ({"azimuth_deg": 361.0}, "270 to 360"),
        ({"turn_deg": math.nan}, "0 to 90"),
    ],
)
def test_it_refuses_what_the_page_does_not_offer(change: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(h.Slide(), **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("case", CASES, ids=[c.key for c in CASES])
def test_every_case_stands(case: object) -> None:
    expected, measured = case.expected(), case.measured()  # type: ignore[attr-defined]
    assert measured == pytest.approx(expected, rel=case.tolerance)  # type: ignore[attr-defined]
