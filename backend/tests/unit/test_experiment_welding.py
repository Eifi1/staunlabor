"""A seam of liquid steel (``welding``): every figure its page states, the two paces between which the seam works, the welds
Gurev measured beside the model's, and what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import arc_welding as e

#: Gurev's welds at 300 A in table III, from 10 inches a minute on: volts, inches a minute, penetration and width, inches.
GUREV = (
    (25, 10, 0.227, 0.734),
    (24, 15, 0.207, 0.534),
    (24, 20, 0.212, 0.468),
    (24, 21, 0.208, 0.490),
    (24, 25, 0.163, 0.399),
    (24, 30, 0.151, 0.385),
    (24, 33, 0.142, 0.362),
)
#: His slowest, J-7: inches a minute and penetration, inches; and his plate, one inch, mm.
GUREV_SLOWEST = (3, 0.210)
GUREV_PLATE_MM = 25.4
#: Clean iron's surface tension, N/m (Blecher and others, after Keene).
CLEAN_SKIN = 1.91
#: Blecher's plates welded right through by laser, mm: the skin's pull and the liquid's weight, mN. The first lost nothing.
BLECHER = {4.8: (4.0, 1.0), 9.5: (7.0, 7.5)}
#: How they were welded: the laser's power, kW, and the fastest pace, mm/s (table 1; the thin ones at 30 and 40).
BLECHER_LASER = {4.8: (5.0, 40.0), 9.5: (7.0, 15.0)}
#: The liquid iron's density in their balance of forces, kg/m³; the page takes their liquid steel's.
BLECHER_IRON = 7200.0


def _figures(plate_mm: float = 5.0, current_a: float = 200.0, speed_mm_s: float = 5.5) -> e.WeldingFigures:
    return e.figures(e.Setup(plate_mm, current_a, speed_mm_s))


def _near(value: float, stated: float, digits: int) -> None:
    """The page prints ``stated`` with so many digits after the point."""
    assert round(value, digits) == stated


def test_the_page_starts_with_a_seam_that_goes_through_and_holds() -> None:
    shown = _figures()
    assert shown.outcome == "good"
    assert shown.depth_mm == pytest.approx(5.0)
    _near(shown.power_w, 3840.0, 0)
    _near(shown.energy_kj_mm, 0.70, 2)
    _near(shown.least_mm_s, 4.8, 1)
    _near(shown.most_mm_s, 6.1, 1)
    _near(shown.altered_mm, 3.0, 1)
    assert 0 < shown.root_mm < shown.bears_mm


def test_ten_is_too_fast_and_three_too_slow() -> None:
    fast, slow = _figures(speed_mm_s=10.0), _figures(speed_mm_s=3.0)
    assert fast.outcome == "shallow" and fast.root_mm == 0 and fast.depth_mm < 5
    assert slow.outcome == "falls" and slow.root_mm > slow.bears_mm


def test_more_current_goes_through_with_less_heat_a_millimetre() -> None:
    weak, strong = _figures(current_a=100.0).most_mm_s, _figures().most_mm_s
    _near(weak, 2.4, 1)
    _near(strong, 6.1, 1)
    _near(0.8 * 24 * 100 / weak / 1000, 0.80, 2)
    _near(0.8 * 24 * 200 / strong / 1000, 0.63, 2)


def test_the_skin_holds_a_strip_that_halves_as_the_plate_doubles() -> None:
    _near(1000 * e.bears_m(0.005), 5.1, 1)
    _near(1000 * e.bears_m(0.002), 12.8, 1)
    assert e.bears_m(0.010) == pytest.approx(e.bears_m(0.005) / 2)
    assert 2 < CLEAN_SKIN / e.SKIN < 2.5
    _near(100 * (1 - e.LIQUID / BLECHER_IRON), 2.0, 0)


def test_the_band_of_good_paces_closes_with_the_thickness() -> None:
    thin, thick = e.paces(e.Setup(plate_mm=2.0)), e.paces(e.Setup(plate_mm=8.0))
    _near(thin[0], 6.8, 1)
    _near(thin[1], 42.0, 0)
    assert 6 < thin[1] / thin[0] < 6.5
    _near(100 * (thick[1] / thick[0] - 1), 4.0, 0)
    shares = [most / least for least, most in (e.paces(e.Setup(plate_mm=float(mm))) for mm in range(2, 13))]
    assert shares == sorted(shares, reverse=True) and shares[-1] > 1


def test_a_laser_alone_lost_steel_from_the_thicker_plate_which_had_more_power_and_less_pace() -> None:
    assert {mm: weight > skin for mm, (skin, weight) in BLECHER.items()} == {4.8: False, 9.5: True}
    (thin_kw, thin_pace), (thick_kw, thick_pace) = BLECHER_LASER.values()
    assert thick_kw > thin_kw and thick_pace < thin_pace
    assert BLECHER[9.5][1] > BLECHER[4.8][1]


def test_measured_welds_are_deeper_and_broader_than_the_model() -> None:
    deeper, broader = [], []
    for volts, inches, deep, wide in GUREV:
        # The model's voltage is fixed: another one is told as so much more current.
        shown = _figures(12.0, 300.0 * volts / e.VOLTS, inches * 25.4 / 60)
        deeper.append(100 * (deep * 25.4 / shown.depth_mm - 1))
        broader.append(wide * 25.4 / shown.top_mm)
    _near(min(deeper), 13.0, 0)
    _near(max(deeper), 47.0, 0)
    assert min(broader) > 1.5 and 1.8 < max(broader) < 1.9
    _near(GUREV[0][1] * 25.4 / 60, 4.2, 1)
    _near(GUREV[-1][1] * 25.4 / 60, 14.0, 0)
    _near(GUREV[1][2] * 25.4, 5.3, 1)
    _near(_figures(12.0, 300.0, 6.35).depth_mm, 4.2, 1)


def test_the_slowest_measured_weld_stayed_shallow_where_the_model_goes_through() -> None:
    inches, deep = GUREV_SLOWEST
    _near(inches * 25.4 / 60, 1.27, 2)
    _near(deep * 25.4, 5.3, 1)
    assert _figures(12.0, 300.0, 1.27).depth_mm == pytest.approx(12.0) and GUREV_PLATE_MM > 12


def test_the_hottest_moment_is_found_and_not_a_lesser_one() -> None:
    for setup in (e.Setup(), e.Setup(2.0, 350.0, 1.0), e.Setup(12.0, 100.0, 30.0), e.Setup(8.0, 200.0, 2.0)):
        run = e.arc(setup)
        for aside, below in ((0.0, run.plate), (0.002, 0.0), (0.004, run.plate / 2)):
            scanned = max(e.warming(run, -math.exp(-11.5 + 0.01 * i), aside, below) for i in range(1380))
            assert e.peak(run, aside, below) == pytest.approx(scanned, rel=1e-4)
            assert e.peak(run, aside, below) >= scanned * (1 - 1e-9)


def test_no_heat_leaves_through_either_face() -> None:
    run, step = e.arc(e.Setup()), 1e-6
    for face, inward in ((0.0, 1), (run.plate, -1)):
        at, near = (e.warming(run, -0.004, 0.002, face + inward * k * step) for k in (0, 1))
        assert abs(near - at) / step < 1e-3 * at / run.plate


def test_the_outlines_agree_with_the_figures() -> None:
    for setup in (e.Setup(), e.Setup(speed_mm_s=10.0), e.Setup(speed_mm_s=3.0)):
        shown, cut = e.figures(setup), e.section(setup, e.MELTS_C, 6)
        assert cut[0] == pytest.approx((0.0, shown.top_mm))
        assert cut[-1] == pytest.approx((shown.depth_mm, shown.root_mm))
        seen = e.pool(setup, 40)
        assert seen[0][1] == seen[-1][1] == 0 and seen[0][0] > 0 > seen[-1][0]
        assert max(breadth for _, breadth in seen) == pytest.approx(shown.top_mm, rel=0.01)


def test_the_outcome_turns_at_the_two_paces() -> None:
    least, most = e.paces(e.Setup())
    turns = [_figures(speed_mm_s=pace).outcome for pace in (least - 0.01, least + 0.01, most - 0.01, most + 0.01)]
    assert turns == ["falls", "good", "good", "shallow"]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"plate_mm": 1.9}, "2 to 12 mm"),
        ({"plate_mm": math.nan}, "2 to 12 mm"),
        ({"current_a": 351.0}, "100 to 350 A"),
        ({"current_a": math.inf}, "100 to 350 A"),
        ({"speed_mm_s": 0.9}, "1 to 30 mm/s"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_reach(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("welding")}
    assert list(found) == ["heat", "thick", "measured", "thin", "skin", "pace"]
    for r in found.values():
        assert abs(r.deviation) <= r.tolerance, r.key
    stated = {"heat": 0.70, "thick": 3.40, "measured": 5.26, "thin": 8.66, "skin": 5.11, "pace": 6.12}
    for key, value in stated.items():
        _near(found[key].expected, value, 2)
    # The derivation's own numbers: a strip 1 mm broad weighs 0.345 N a metre, and 1.76 N hold it.
    _near(e.LIQUID * 9.81 * 0.005 * 0.001, 0.345, 3)
    _near(2 * e.SKIN / 0.345, 5.1, 1)
