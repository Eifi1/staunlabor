"""How the water gets up the tree (``sap_ascent.py``): every figure its page's
text states, the engine's laws against sums taken by another way, and its refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import tree as checks
from staunlabor.domain.experiments import sap_ascent as s

PAGE = s.Tree()
NIGHT = s.Tree(evaporation=0.0)

#: What the page tells as its sources' own, and computes nothing with.
TALLEST_2004_M = 112.7
KOCH_LIMIT_M = (122, 130)
LITRES_A_DAY = 100  # a tree as thick as a man's waist, on a clear day (Sperry 2011, after Enquist)
SEQUOIA_LITRES = (2227, 3752)  # a day, in giant sequoias (Tree Physiol. 41, 2021)
BRIGGS_BAR = 250  # pure water spun in a glass tube, 1950 (Sperry 2011)
WOODWARD_DAYS = 24  # "as long as", to the top of a redwood (Bentrup 2017)
#: Every weight here is ``ρ·g·h``.
RHO_G = 9810.0


def test_the_page_s_redwood_pulls_eighteen_bar_at_noon_and_fourteen_at_night():
    f = s.figures(PAGE)
    assert f.top_bar == pytest.approx(18.4, abs=0.05)
    assert f.night_bar == pytest.approx(13.8, abs=0.05)
    assert (f.weight_bar, f.friction_bar, PAGE.soil_bar) == pytest.approx((10.8, 4.6, 3.0), abs=0.01)
    assert f.top_bar == pytest.approx(f.weight_bar + f.friction_bar + PAGE.soil_bar)
    assert f.state == "holds"


def test_a_suction_pump_ends_at_ten_metres():
    assert s.suction_m() == pytest.approx(10.1, abs=0.05)
    assert s.weight_bar(s.suction_m()) == pytest.approx(0.99)
    # 110 m are eleven times as far.
    assert PAGE.height_m / s.suction_m() == pytest.approx(10.9, abs=0.05)


def test_a_tube_as_wide_as_the_foot_s_lifts_a_quarter_of_a_metre_and_the_pore_would_hold_1480_metres():
    f = s.figures(PAGE)
    assert f.base_um == pytest.approx(63, abs=0.5)
    assert f.base_rise_m == pytest.approx(0.235, abs=0.001)
    assert f.tip_rise_m == pytest.approx(2.6, abs=0.05)
    assert f.hold_bar == pytest.approx(145.5)
    assert f.pore_rise_m == pytest.approx(1483, abs=0.5)
    # The hold is the weight of what it carries.
    assert f.pore_rise_m * RHO_G / 1e5 == pytest.approx(f.hold_bar)
    # Eight times the pull it has to bear.
    assert f.hold_bar / f.top_bar == pytest.approx(7.9, abs=0.05)
    # A pore ten times as wide would let go, one of 76 nm bears just what tears the threads.
    assert s.state_of(replace(PAGE, pore_nm=100.0)) == "slips"
    assert s.hold_bar(100e-9) == pytest.approx(14.55)
    assert s.hold_bar(76.6e-9) == pytest.approx(s.TEARS_BAR, abs=0.01)


def test_the_way_resists_as_much_as_nine_centimetres_of_its_narrowest_tube():
    f = s.figures(PAGE)
    assert f.narrow_cm == pytest.approx(8.8, abs=0.05)
    assert s.figures(replace(PAGE, height_m=10.0)).narrow_cm == pytest.approx(7.0, abs=0.05)
    # Eleven times as tall, a quarter more friction.
    ratio = s.friction_bar(PAGE, 110.0) / s.friction_bar(replace(PAGE, height_m=10.0), 10.0)
    assert ratio == pytest.approx(1.25, abs=0.005)
    # Tubes as narrow all the way would cost 5770 bar.
    assert f.straight_bar == pytest.approx(5770, abs=1)


def test_most_of_the_friction_is_at_the_very_top():
    whole = s.friction_bar(PAGE, 110.0)
    assert 1 - s.friction_bar(PAGE, 100.0) / whole == pytest.approx(0.80, abs=0.005)
    assert 1 - s.friction_bar(PAGE, 109.0) / whole == pytest.approx(0.59, abs=0.005)


def test_the_friction_is_hagen_and_poiseuille_s_summed_piece_by_piece():
    """The closed form against twenty thousand short tubes, each two thirds more for its end wall."""
    n = 20_000
    flow = s.flow_m3_s(PAGE)
    steps = [0.01 * (110.0 / 0.01) ** (k / n) for k in range(n + 1)]
    pieces = [(steps[k + 1] - steps[k], math.sqrt(steps[k] * steps[k + 1])) for k in range(n)]
    pieces.append((0.01, 0.01))
    total = sum(
        1.67 * 128 * 1.002e-3 * length * flow / (math.pi * (5.62e-6 * (at / 0.01) ** 0.26) ** 4)
        for length, at in pieces
    )
    assert total / 1e5 == pytest.approx(s.friction_bar(PAGE, 110.0), rel=1e-6)


def test_half_as_wide_costs_sixteen_times_as_much():
    wide = replace(PAGE, tip_um=8.0)
    assert s.friction_bar(replace(PAGE, tip_um=4.0), 110.0) / s.friction_bar(wide, 110.0) == pytest.approx(16)
    # At 4 µm the redwood's noon is too much; at 8 µm it hardly costs anything.
    assert s.state_of(replace(PAGE, tip_um=4.0)) == "tears"
    assert s.friction_bar(replace(PAGE, tip_um=4.0), 110.0) == pytest.approx(17.9, abs=0.05)
    assert s.friction_bar(wide, 110.0) == pytest.approx(1.1, abs=0.05)


def test_the_readings_lie_on_the_model_s_two_lines():
    """Predawn and midday, at three heights; only the topmost pair was used to fit."""
    for height, predawn, midday in s.MEASURED:
        assert s.top_bar(replace(NIGHT, height_m=height)) == pytest.approx(predawn, abs=1.2)
        assert s.top_bar(replace(PAGE, height_m=height)) == pytest.approx(midday, abs=0.7)
    height, predawn, midday = s.MEASURED[-1]
    assert (s.top_bar(NIGHT), s.top_bar(PAGE)) == pytest.approx((predawn, midday), abs=0.02)
    # Noon adds about the same at every height: 4.7, 5.0 and 4.6 bar.
    assert [round(m - p, 1) for _, p, m in s.MEASURED] == [4.7, 5.0, 4.6]


def test_the_threads_tear_at_116_metres_and_a_bar_is_ten():
    limit = s.limit_m(PAGE)
    assert limit == pytest.approx(116.0, abs=0.05)
    assert s.state_of(replace(PAGE, height_m=116.0)) == "holds"
    assert s.state_of(replace(PAGE, height_m=117.0)) == "tears"
    a_bar_m = 1e5 / RHO_G
    assert a_bar_m == pytest.approx(10.2, abs=0.05)
    # Moist soil gives thirty metres, a noon twice as strong takes 44, a night without evaporation gives 47.
    assert s.limit_m(replace(PAGE, soil_bar=0.0)) == pytest.approx(146, abs=0.5)
    assert s.limit_m(replace(PAGE, evaporation=2.0)) == pytest.approx(72, abs=0.5)
    assert s.limit_m(NIGHT) == pytest.approx(163, abs=0.5)
    # With nothing but its weight the thread would tear at 194 m, the most there is here.
    assert s.limit_m(s.Tree(evaporation=0.0, soil_bar=0.0)) == pytest.approx(19e5 / RHO_G)
    assert KOCH_LIMIT_M[0] > limit > TALLEST_2004_M
    assert limit < checks._HYPERION_M


def test_the_limit_is_where_the_pull_is_what_the_thread_bears():
    for tree in (PAGE, NIGHT, replace(PAGE, pore_nm=100.0), replace(PAGE, tip_um=5.0, soil_bar=6.0)):
        limit = s.limit_m(tree)
        assert limit is not None
        assert s.top_bar(replace(tree, height_m=limit)) == pytest.approx(s.bears_bar(tree))
    # Where the soil is too dry not even a metre stands.
    assert s.limit_m(replace(PAGE, soil_bar=19.0)) is None


def test_a_drop_takes_thirty_four_days_of_noon_and_hurries_at_the_end():
    f = s.figures(PAGE)
    assert f.climb_days == pytest.approx(34, abs=0.5)
    assert f.base_cm_h == pytest.approx(8.8, abs=0.05)
    assert f.thread_ul_day == pytest.approx(6.6, abs=0.05)
    assert WOODWARD_DAYS < f.climb_days < 2 * WOODWARD_DAYS
    assert s.climbed(0.5) == pytest.approx(0.37, abs=0.005)
    assert (s.climbed(0.0), s.climbed(1.0)) == (0.0, 1.0)
    assert s.figures(NIGHT).climb_days is None
    # The time by another way: every piece of the tube at its own speed.
    flow = s.flow_m3_s(PAGE)
    n = 20_000
    volume = sum(math.pi / 4 * (5.62e-6 * ((k + 0.5) * 110 / n / 0.01) ** 0.26) ** 2 * 110 / n for k in range(n))
    assert volume / flow / 86_400 == pytest.approx(f.climb_days, rel=1e-4)


def test_what_is_told_is_what_the_sources_say():
    assert SEQUOIA_LITRES[0] > 20 * LITRES_A_DAY
    assert BRIGGS_BAR > s.hold_bar(10e-9) > s.TEARS_BAR


def test_the_pull_grows_all_the_way_up():
    pulls = [s.pull_bar(PAGE, h) for h in (0.0, 10.0, 50.0, 100.0, 109.0, 109.995, 110.0)]
    assert pulls == sorted(pulls)
    assert pulls[0] == PAGE.soil_bar
    assert pulls[-1] == s.top_bar(PAGE)


@pytest.mark.parametrize(
    ("values", "message"),
    [
        ({"height_m": 0.5}, "1 to 200 m"),
        ({"height_m": math.nan}, "1 to 200 m"),
        ({"evaporation": -0.1}, "naught to three"),
        ({"soil_bar": 21.0}, "0 to 20 bar"),
        ({"tip_um": 2.0}, "3 to 30"),
        ({"pore_nm": 0.0}, "1 to 500 nm"),
    ],
)
def test_refuses_a_tree_that_is_none(values: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        s.Tree(**values)


def test_refuses_places_off_the_thread():
    with pytest.raises(ValueError, match="root to the top"):
        s.pull_bar(PAGE, 111.0)
    with pytest.raises(ValueError, match="wider than naught"):
        s.hold_bar(0.0)
    with pytest.raises(ValueError, match="between naught and one"):
        s.climbed(1.5)


def test_every_check_holds():
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * abs(expected), (case.key, expected, measured)
