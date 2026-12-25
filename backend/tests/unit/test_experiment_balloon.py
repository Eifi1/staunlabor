"""The hot-air balloon's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Wikipedia's
average balloon part by part; five people lifted at 99 °C over 20 °C outside,
2686 kg of warm air and 724 kg of load, over three tonnes afloat; 67 °C enough
on a morning of 0 °C, 115 °C needed at 30 °C, never at 40 °C; the height grown
from 42 m at 99 °C to 1085 m at 101 °C; the lift 1.6 % less a thousand metres up
at 99 °C and 3.2 % at 120 °C; 44 Pa at the crown; 697 m³ of helium; the bag of
1000 m³ that carries nobody; the one height where the lift is the load; and the
refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import balloon_figures
from staunlabor.domain.experiments import hot_air_balloon as engine

pytestmark = pytest.mark.unit

PAGE = engine.Balloon()
HOT = replace(PAGE, inside_c=99.0)


def test_the_page_s_balloon_is_wikipedia_s_average_one_with_five_people_full_of_cold_air():
    assert engine.Balloon(2832.0, 20.0, 20.0, 5) == PAGE
    assert f"{engine.WEIGHED_M3:.1f}" == "2831.7"
    parts = (engine.ENVELOPE_KG, engine.BASKET_KG, engine.BURNER_KG, engine.TANKS_KG, 5 * engine.PERSON_KG)
    assert parts == pytest.approx((113.4, 63.5, 22.7, 183.7, 340.2), rel=1e-12)
    assert sum(parts) == pytest.approx(723.5, abs=1e-9)
    assert f"{engine.PERSON_KG:.0f}" == "68"
    f = balloon_figures(PAGE)
    assert f.lift_kg == 0.0 and f.crown_pa == 0.0 and f.ceiling_m is None
    assert f"{f.load_kg:.0f}" == "724"


def test_at_99_degrees_2686_kg_of_warm_air_and_724_kg_of_load_float_together():
    f = balloon_figures(HOT)
    assert f"{f.outside_kg:.0f}" == "3410" and f"{f.inside_kg:.0f}" == "2686"
    assert f"{f.lift_kg:.0f}" == "724" and f.lift_kg > f.load_kg
    assert f"{f.outside_kg_m3:.3f}" == "1.204" and f"{f.inside_kg_m3:.3f}" == "0.948"
    assert 3400 < f.inside_kg + f.load_kg < 3420
    assert f"{f.needed_c:.1f}" == "98.9"
    assert f"{f.lift_kg / PAGE.volume_m3 * 1000:.0f}" == "256"
    # What the warm air weighs is most of it: nearly four fifths.
    assert f"{f.inside_kg / (f.inside_kg + f.load_kg):.2f}" == "0.79"


def test_a_cold_morning_carries_more():
    needed = {t: engine.needed_c(engine.Balloon(outside_c=t, inside_c=t)) for t in (0.0, 20.0, 30.0, 40.0)}
    assert f"{needed[0.0]:.0f}" == "67" and f"{needed[20.0]:.0f}" == "99" and f"{needed[30.0]:.0f}" == "115"
    assert needed[40.0] is None
    assert engine.ceiling_m(engine.Balloon(inside_c=120.0, outside_c=40.0)) is None
    assert f"{engine.lift_kg(replace(HOT, outside_c=0.0), 0.0):.0f}" == "974"
    # The needed temperature carries the load to the last bits.
    for t, warm in needed.items():
        if warm is not None:
            b = engine.Balloon(outside_c=t, inside_c=warm)
            assert engine.lift_kg(b, 0.0) == pytest.approx(engine.load_kg(b), rel=1e-12)


def test_a_thousand_cubic_metres_carry_258_kg_at_100_degrees_and_with_this_gear_nobody():
    small = engine.Balloon(1000.0, 100.0, 20.0, 1)
    assert f"{engine.lift_kg(small, 0.0):.0f}" == "258"
    assert f"{engine.load_kg(small):.0f}" == "395"
    assert engine.needed_c(small) is None


def test_one_degree_more_lifts_it_by_hundreds_of_metres():
    heights = [engine.ceiling_m(replace(PAGE, inside_c=t)) for t in (99.0, 100.0, 101.0, 120.0)]
    assert [f"{h:.0f}" for h in heights if h is not None] == ["42", "655", "1085", "4326"]


def test_the_lift_changes_little_with_height_and_grows_at_first_in_a_lukewarm_bag():
    hot, hottest = balloon_figures(HOT), balloon_figures(replace(PAGE, inside_c=120.0))
    assert f"{100 * (1 - hot.higher_kg / hot.lift_kg):.1f}" == "1.6"
    assert f"{100 * (1 - hottest.higher_kg / hottest.lift_kg):.1f}" == "3.2"
    lukewarm = balloon_figures(replace(PAGE, inside_c=60.0))
    assert lukewarm.higher_kg > lukewarm.lift_kg


def test_the_ceiling_is_the_one_height_where_the_falling_lift_is_the_load():
    for b in (
        replace(PAGE, inside_c=100.0),
        replace(PAGE, inside_c=70.0, people=1),
        engine.Balloon(1500.0, 110.0, -20.0, 3),
        engine.Balloon(2832.0, 65.0, 20.0, 1),
    ):
        load, top = engine.load_kg(b), engine.ceiling_m(b)
        assert top is not None and 0 < top < engine.TOP_M
        assert engine.lift_kg(b, top) == pytest.approx(load, rel=1e-9)
        steps = [k * engine.TOP_M / 500 for k in range(501)]
        assert all((engine.lift_kg(b, h) >= load) == (h <= top) for h in steps)
        # One hump at most: once falling, it falls on.
        slopes = [engine.lift_kg(b, y) > engine.lift_kg(b, x) for x, y in itertools.pairwise(steps)]
        assert sorted(slopes, reverse=True) == slopes
    assert engine.ceiling_m(engine.Balloon(6000.0, 120.0, -20.0, 1)) == engine.TOP_M


def test_the_air_outside_is_the_standard_atmosphere_s_and_in_balance_with_its_own_weight():
    assert engine.outside_pa(15.0, 0.0) == engine.SEA_PA == 101_325.0
    # The standard's own 22,632 Pa at 11 km.
    assert f"{engine.outside_pa(15.0, 11_000.0):.0f}" == "22632"
    b = replace(PAGE, inside_c=50.0)
    for h in (0.5, 1000.0, 9000.0):
        slope = engine.outside_pa(20.0, h + 0.5) - engine.outside_pa(20.0, h - 0.5)
        assert slope == pytest.approx(-engine.G0 * engine.air_at(b, h).outside_kg_m3, rel=1e-7)
    assert engine.air_at(b, 1000.0).outside_c == pytest.approx(13.5, abs=1e-12)


def test_the_crown_is_pressed_outwards_by_44_pascals_where_a_square_metre_carries_4_5_kg():
    f = balloon_figures(HOT)
    across = (6 * HOT.volume_m3 / math.pi) ** (1 / 3)
    assert f"{across:.1f}" == "17.6"
    assert f"{f.crown_pa:.0f}" == "44" and f"{f.crown_pa / 2:.0f}" == "22"
    assert f"{f.crown_pa / engine.G0:.1f}" == "4.5"
    # Not half a thousandth of the air's pressure.
    assert f.crown_pa / engine.SEA_PA < 0.0005


def test_697_cubic_metres_of_helium_would_carry_the_same():
    f = balloon_figures(HOT)
    assert f"{f.helium_m3:.0f}" == "697"
    assert f"{HOT.volume_m3 / f.helium_m3:.1f}" == "4.1"


def test_the_engine_refuses_what_no_page_sets():
    with pytest.raises(ValueError, match="1000 to 6000 cubic metres"):
        engine.Balloon(volume_m3=999.0)
    with pytest.raises(ValueError, match="-20 to 40 degrees"):
        engine.Balloon(outside_c=math.nan)
    with pytest.raises(ValueError, match="as warm as outside or warmer"):
        engine.Balloon(inside_c=19.0)
    with pytest.raises(ValueError, match="to 120 degrees"):
        engine.Balloon(inside_c=121.0)
    with pytest.raises(ValueError, match="1 to 5 people"):
        engine.Balloon(people=6)
    with pytest.raises(ValueError, match="from the sea to 11000 m"):
        engine.lift_kg(PAGE, 11_001.0)


def test_the_six_checks_hold_with_the_figures_their_words_state():
    found = {r.key: r for r in results("balloon")}
    assert list(found) == ["ninety_nine", "hottest", "standard_air", "helium", "higher", "skin"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['ninety_nine'].measured:.1f}" == "723.8" and f"{found['hottest'].measured:.1f}" == "867.3"
    assert f"{found['standard_air'].measured:.4f}" == "1.2250" and f"{found['helium'].measured:.3f}" == "1.114"
    assert f"{found['higher'].measured:.1f}" == "3.2" and f"{found['skin'].expected:.1f}" == "723.8"
    # Wikipedia's own sums.
    assert f"{engine.WEIGHED_M3 * (1.2041 - 0.9486):.1f}" == "723.5"
    assert f"{engine.WEIGHED_M3 * (1.2041 - 0.8978):.1f}" == "867.3"
