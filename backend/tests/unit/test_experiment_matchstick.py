"""The struck match's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: the hottest place of the page's stroke, how fast each of the
three pairs has to be struck, what speed, force and the number of spots change, the short time under a spot, the 1 K of
the whole head and the 58 J; the sources' temperatures and years; the closed form against heat worked out step by step; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import match_ignition as match
from staunlabor.domain.experiments import matchstick_figures as figures

pytestmark = pytest.mark.unit

PAGE = match.Stroke()
#: The idea of a strip apart (Pasch) and the Berne Convention (Wikipedia, "Match"); the patent's oven temperatures, °C, of a
#: safety and a strike-anywhere match, and the upper end of Wikipedia's (de).
PASCH, BERNE = 1844, 1906
PATENT_C, UPPER_C = (200, 170), 200


def at(**change: float | str) -> match.StrokeFigures:
    return figures(replace(PAGE, **change))


def test_the_page_starts_on_the_strip_with_1_n_1_m_s_ten_spots_and_an_assumed_100_degrees():
    assert (PAGE.pair, PAGE.force_n, PAGE.speed_m_s, PAGE.spots, PAGE.strip_c) == ("strip", 1, 1, 10, 100)
    assert (match.HEAD_C, match.ANYWHERE_C, match.STRIPS_C) == (180, 120, (34, 180))
    assert (PASCH, BERNE, PATENT_C, UPPER_C) == (1844, 1906, (200, 170), 200)


def test_one_stroke_reaches_144_degrees_wherever_it_rubs():
    assert {f"{at(pair=pair).hottest_c:.0f}" for pair in match.PAIRS} == {"144"}
    f = at()
    assert f"{f.rise_k:.0f} {f.radius_um:.0f} {f.contact_us:.0f} {f.heat_w_mm2:.1f}" == "124 36 71 12.5"


def test_that_is_enough_on_the_strip_and_for_a_strike_anywhere_match_and_not_for_the_head_alone():
    assert [at(pair=pair).lights for pair in match.PAIRS] == [True, False, True]
    assert [f"{at(pair=pair).needed_m_s:.2f}" for pair in match.PAIRS] == ["0.42", "1.64", "0.65"]
    # "Almost four times as fast", for twice the rise.
    assert f"{at(pair='sandpaper').needed_m_s / at().needed_m_s:.1f}" == "3.9"
    assert 2 * (PAGE.strip_c - match.ROOM_C) == match.HEAD_C - match.ROOM_C
    # With the patent's temperatures the same order: 1.45 and 2.07 m/s.
    assert not at(speed_m_s=1.4).hottest_c > PATENT_C[1] and not at(speed_m_s=2.0).hottest_c > PATENT_C[0]


def test_without_a_lower_temperature_the_strip_would_be_no_help():
    assert at(strip_c=180.0).needed_m_s == at(pair="sandpaper").needed_m_s
    assert not at(strip_c=180.0).lights
    # From white phosphorus' 34 °C on, any stroke of the slider would do.
    assert at(strip_c=34.0).needed_m_s < match.SPEEDS_M_S[0]


def test_speed_counts_for_more_than_force():
    rise = at().rise_k
    assert f"{at(speed_m_s=4.0).rise_k / rise:.1f} {at(force_n=4.0).rise_k / rise:.1f}" == "2.0 1.4"
    assert f"{at(speed_m_s=4.0).hottest_c:.0f} {at(force_n=4.0).hottest_c:.0f}" == "271 197"
    assert at(force_n=4.0, pair="sandpaper").lights
    # Fewer spots are larger and hotter ones.
    assert at(spots=1).hottest_c > at().hottest_c > at(spots=30).hottest_c


def test_the_whole_head_would_warm_by_1_k_and_gives_off_almost_4000_times_the_stroke():
    f = at()
    assert f"{f.work_mj:.0f} {f.warm_k:.0f} {f.more:.0f}" == "15 1 3867"
    assert (match.HEAD_J, match.HEAD_KG, match.STROKE_M) == (58, 15e-6, 0.03)
    # Neither speed nor spots change the work.
    assert at(speed_m_s=5.0, spots=1).work_mj == f.work_mj


def test_a_bar_of_chocolate_of_100_g_weighs_about_1_n():
    assert round(0.1 * 9.81, 1) == PAGE.force_n


def test_the_needed_speed_brings_just_the_needed_temperature():
    for pair in match.PAIRS:
        for force in (0.5, 1.0, 5.0):
            needed = at(pair=pair, force_n=force).needed_m_s
            if match.SPEEDS_M_S[0] <= needed <= match.SPEEDS_M_S[1]:
                there = at(pair=pair, force_n=force, speed_m_s=needed)
                assert there.hottest_c == pytest.approx(there.needed_c)


def test_heat_worked_out_in_layers_gives_the_fast_stroke_s_rise():
    """A place under the largest, fastest spot: heated for ``2r/v``, in layers a fiftieth of the heat's reach."""
    stroke = replace(PAGE, force_n=5.0, speed_m_s=5.0, spots=1)
    f = figures(stroke)
    seconds, spread = f.contact_us * 1e-6, match.CONDUCTIVITY / (match.DENSITY * match.HEAT_CAPACITY)
    layer = math.sqrt(spread * seconds) / 50
    step = 0.4 * layer**2 / spread
    warm = [0.0] * 400
    for _ in range(round(seconds / step)):
        flow = [
            f.heat_w_mm2 * 1e6,
            *(match.CONDUCTIVITY * (a - b) / layer for a, b in itertools.pairwise(warm)),
        ]
        gain = step / (match.DENSITY * match.HEAT_CAPACITY * layer)
        warm = [t + gain * (i - o) for t, i, o in zip(warm, flow, [*flow[1:], 0.0], strict=True)]
    assert warm[0] == pytest.approx(f.rise_k, rel=0.02)


def test_the_slow_limit_is_the_resting_spot_s():
    """``q·r/κ``: the middle of a round spot heated for ever; the slowest stroke's smallest spots stay a little under it."""
    f = figures(replace(PAGE, force_n=0.2, speed_m_s=0.05, spots=30))
    assert 0.75 < f.rise_k / (f.heat_w_mm2 * f.radius_um / match.CONDUCTIVITY) < 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"pair": "glass"}, "the pair is one of strip, sandpaper, anywhere"),
        ({"force_n": 0.1}, "the force, N, is 0.2 to 5"),
        ({"speed_m_s": math.nan}, "the speed, m/s, is 0.05 to 5"),
        ({"spots": 31}, "the number of spots is 1 to 30"),
        ({"spots": 2.5}, "the number of spots is whole"),
        ({"strip_c": 181}, "temperature, °C, is 34 to 180"),
    ],
)
def test_refuses_what_no_control_sets(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("matchstick")}
    assert set(found) == {"oven", "heat", "flash", "heating", "quick", "warm"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['oven'].measured:.0f} {found['heat'].expected:.1f} {found['heat'].measured:.0f}" == "180 58.6 58"
    assert (
        f"{found['flash'].expected:.1f} {found['quick'].expected:.3f} {found['warm'].expected:.0f}" == "124.4 0.425 1"
    )
    assert f"{found['heating'].expected:.1f} {found['heating'].measured:.1f}" == "746.8 746.6"
    # The steps written out: the slow rise and the root for the page's stroke; the time under the largest spot.
    r = math.sqrt(1 / (math.pi * 10 * 25e6))
    root = 1 + math.pi * r * 1.8e6 / (8 * 0.5)
    assert f"{0.5 * 25e6 * r / 0.5:.0f} {root:.2f}" == "892 51.44"
    assert f"{math.sqrt(root):.2f} {1e6 * r:.1f}" == "7.17 35.7"
    largest = math.sqrt(5 / (math.pi * 25e6))
    assert f"{largest * 1e6:.0f} {2 * largest / 5 * 1e6:.0f} {0.5 * 25e6 * 5 / 1e6:.1f}" == "252 101 62.5"
