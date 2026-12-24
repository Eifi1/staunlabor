"""The candle's engine against the chemistry its page states.

Every figure in the page's catalogue sentences is asserted here: a gram of paraffin
with 3.45 g of oxygen to 3.12 g of carbon dioxide and 1.33 g of water, 4.45 g before
and after, more than three quarters of it from the air and 1500 times the wax's space;
stearin's 2.92 and beeswax's 3.21 g; the atoms on both sides; a 50 g candle's 156, 66,
222 and 172 g and its 620 L of air; 77 W; 48 s and 0.084 g in 3 L of air at 14 % of
oxygen, two thirds of it left and the gas 2.5 % smaller; the tealight under three
beakers at 14 and at 10 %; the status lines' cases; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import candle_figures, candle_flame, candle_per_gram

pytestmark = pytest.mark.unit

PAGE = candle_flame.Candle()
CAUGHT = replace(PAGE, way="caught")
CLOSED = replace(PAGE, way="closed")
LONG = 200000.0
#: Hamins, Bundy and Dillon 2005, table 1: paraffin wax at room temperature, kg/m³.
DENSITY = (865.0, 913.0)
#: The same source's soot and carbon monoxide, g for each gram of wax.
SOOT, MONOXIDE = (0.035, 0.045), (0.006, 0.014)
#: Universität Bayreuth: beakers over a tealight, mL, and seconds until it was out.
BEAKERS = ((150, 6), (250, 9), (400, 13))


def test_the_page_starts_unlit_with_the_measured_taper_s_rate():
    f = candle_figures(PAGE)
    assert PAGE.rate_g_h == pytest.approx(60 * 0.105) and PAGE.candle_g == 50.0
    assert (f.burnt_g, f.shown_g, f.out) == (0.0, 0.0, False)
    assert f"{f.oxygen_pct:.1f}" == "20.9" and f"{candle_flame.AIR_OXYGEN:.3f}" == "0.209"


def test_no_atom_is_lost():
    x, y, z = candle_flame.WAXES["paraffin"]
    assert (x, y, z) == (25, 52, 0)
    assert 25 * 2 + 26 == 2 * 38 == 76 and y == 26 * 2
    for wax in candle_flame.WAXES:
        one = candle_per_gram(wax)
        assert one.carbon + one.hydrogen + one.own_oxygen == pytest.approx(1.0)
        assert 1 + one.oxygen == pytest.approx(one.co2 + one.water, rel=1e-12)
    assert 1 - candle_per_gram("paraffin").co2_for_oxygen == pytest.approx(13 / 38)


def test_a_gram_of_wax_and_what_it_becomes():
    one = candle_per_gram("paraffin")
    assert [f"{v:.2f}" for v in (one.oxygen, one.co2, one.water, 1 + one.oxygen)] == ["3.45", "3.12", "1.33", "4.45"]
    assert 0.75 < one.oxygen / (1 + one.oxygen) < 0.78
    assert [f"{candle_per_gram(w).oxygen:.2f}" for w in ("stearin", "beeswax")] == ["2.92", "3.21"]


def test_the_carbon_dioxide_takes_fifteen_hundred_times_the_wax_s_space():
    litres = candle_figures(replace(PAGE, time_s=3600.0)).co2_l / 6.3
    assert f"{litres:.1f}" == "1.7"
    # A gram of wax: a little over a millilitre.
    millilitres = [1000 / kg for kg in DENSITY]
    assert all(1.0 < ml < 1.2 for ml in millilitres)
    assert all(1450 < 1000 * litres / ml < 1600 for ml in millilitres)


def test_a_whole_candle_leaves_222_g_and_takes_620_litres_of_air():
    f = candle_figures(replace(PAGE, time_s=LONG))
    assert f.out and f.left_g == pytest.approx(0.0, abs=1e-12)
    assert [f"{v:.0f}" for v in (f.co2_g, f.water_g, f.co2_g + f.water_g, f.oxygen_g)] == ["156", "66", "222", "172"]
    assert f"{f.air_l / 10:.0f}" == "62"


def test_the_balance_falls_rises_or_stands_still():
    alight = {way: candle_figures(replace(PAGE, way=way, time_s=30.0)) for way in candle_flame.WAYS}
    burnt = alight["open"].burnt_g
    assert alight["open"].shown_g == -burnt
    assert alight["caught"].shown_g == pytest.approx(alight["caught"].co2_g + alight["caught"].water_g - burnt)
    assert alight["caught"].shown_g == alight["caught"].oxygen_g
    assert alight["closed"].shown_g == 0.0 and alight["closed"].oxygen_pct < 20.9


def test_the_flame_gives_77_watts_until_it_is_out():
    lit = candle_figures(replace(PAGE, time_s=3600.0))
    assert f"{lit.power_w:.0f}" == "77"
    assert f"{candle_per_gram('paraffin').oxygen * candle_flame.OXYGEN_KJ:.1f}" == "43.8"
    assert candle_figures(replace(PAGE, time_s=LONG)).power_w == 0.0


def test_under_the_glass_it_is_out_with_two_thirds_of_the_oxygen_left():
    f = candle_figures(replace(CLOSED, time_s=LONG))
    assert f"{f.end_s:.0f}" == "48" and f"{f.burnt_g:.3f}" == "0.084"
    assert f.oxygen_pct == pytest.approx(14.0)
    air = 3.0 / candle_flame.MOLE_L
    taken = f.burnt_g * candle_per_gram("paraffin").oxygen_mol
    assert 1 - taken / (air * candle_flame.AIR_OXYGEN) == pytest.approx(2 / 3, abs=0.02)
    # The gas shrinks by what no carbon dioxide replaces.
    assert f"{100 * taken / air * 13 / 38:.1f}" == "2.5"
    # Twice as much air lasts twice as long.
    assert candle_figures(replace(CLOSED, glass_l=6.0)).end_s == pytest.approx(2 * f.end_s)


def test_no_glass_of_the_page_outlasts_a_candle():
    """So the status line under the glass names the air, never the wax."""
    for wax in candle_flame.WAXES:
        largest = replace(CLOSED, wax=wax, glass_l=20.0, limit_pct=10.0, candle_g=10.0, time_s=LONG)
        f = candle_figures(largest)
        assert f.left_g > 8.0 and f.oxygen_pct == pytest.approx(10.0)


def test_a_tealight_under_three_beakers():
    tealight = replace(CLOSED, rate_g_h=2.88)
    assert f"{candle_figures(tealight).power_w:.0f}" == "35"

    def seconds(limit: float) -> list[str]:
        cups = [replace(tealight, glass_l=ml / 1000, limit_pct=limit) for ml, _ in BEAKERS]
        return [f"{candle_figures(cup).end_s:.1f}" for cup in cups]

    assert seconds(14.0) == ["5.3", "8.8", "14.1"]
    assert seconds(10.0) == ["8.2", "13.7", "21.9"]


def test_soot_and_carbon_monoxide_are_a_few_hundredths_of_a_gram():
    assert SOOT[0] + MONOXIDE[0] > 0.04 and SOOT[1] + MONOXIDE[1] < 0.06


def test_the_preview_s_picture_is_a_fifth_of_the_candle_on():
    f = candle_figures(replace(CAUGHT, time_s=6000.0))
    assert f"{100 * f.burnt_g / 50:.0f}" == "21" and f"{f.shown_g:.0f}" == "36"


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"wax": "tallow"}, "the wax is"),
        ({"way": "under water"}, "the candle burns"),
        ({"rate_g_h": 0.0}, "wax an hour"),
        ({"rate_g_h": math.nan}, "wax an hour"),
        ({"candle_g": 101.0}, "the candle weighs"),
        ({"glass_l": 0.0}, "the glass holds"),
        ({"limit_pct": 9.0}, "the flame goes out"),
        ({"time_s": -1.0}, "the time is"),
    ],
)
def test_what_no_candle_is_gets_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_a_wax_that_is_none_gets_refused():
    with pytest.raises(ValueError, match="the wax is"):
        candle_per_gram("tallow")


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("candle")}
    assert list(by_key) == ["co2", "faraday", "gain", "heat", "stearin", "beaker"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['co2'].measured:.2f}" == "19.65" and round(by_key["co2"].measured / 6.3) == 3
    assert f"{by_key['faraday'].expected:.3f}" == "3.667"
    assert f"{100 * by_key['faraday'].deviation:.2f}" == "0.07"
    assert f"{by_key['gain'].measured:.2f}" == "21.72"
    assert f"{by_key['heat'].measured:.0f}" == "77"
    assert f"{by_key['beaker'].measured:.1f}" == "14.1"
    # Stearin's step: 12.8 % of hydrogen, 2.8 of 39.9 kJ a gram.
    hydrogen = candle_per_gram("stearin").hydrogen
    mole = 18 * 12.011 + 36 * 1.008 + 2 * 15.999
    assert f"{hydrogen:.4f}" == "0.1276" and f"{mole:.1f}" == "284.5"
    assert f"{11342.4 / mole:.1f}" == "39.9" and f"{hydrogen * (46.5 - 43.3) / 0.1477:.1f}" == "2.8"
    assert f"{25 * 12.011 + 52 * 1.008:.1f}" == "352.7"
