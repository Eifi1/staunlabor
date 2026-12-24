"""How much light a leaf needs: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the two leaves' break-even light and
breathing; the rates at 2000; 50 µmol/(m²·s) for twelve hours, which starve the sun's leaf and feed the
shade's; the light a day needs and the light at which the two change places; how little the last half of
full sun brings; the office; the colours; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.leaf import CASES
from staunlabor.domain.experiments import photosynthesis_light as e

pytestmark = pytest.mark.unit

# What the sources state, as the page quotes it.
GROWN_IN, SHADE_PER_CENT = 2013, 28  # Huang, Zhang and Hu 2014: the tobacco's year and its shade's share of the sun
# Liu and van Iersel 2021: CO₂ for a thousand photons more, at 30 and at 1300 µmol/(m²·s).
PAPER_WEAK = {"red": 70.5, "green": 59.4, "blue": 55.8}
PAPER_STRONG = {"green": 1.09, "blue": 0.64, "red": 0.46}


def at(kind: e.Kind, light: float, hours: float = 12.0) -> e.LeafFigures:
    return e.figures(e.Setup(kind, light, hours))


def test_the_curves_pass_through_what_was_measured_on_tobacco():
    for kind, even, strong, burnt in (("sun", 32.0, "21.8", "2.12"), ("shade", 20.0, "13.1", "0.91")):
        leaf = e.LEAVES[kind]  # type: ignore[index]
        assert at(kind, even).net == pytest.approx(0, abs=1e-12)  # type: ignore[arg-type]
        assert f"{at(kind, 2000).net:.1f}" == strong  # type: ignore[arg-type]
        assert f"{e.breath(leaf):.2f}" == burnt
        # In weak light the slope is the measured yield, and no light passes the measured plateau.
        assert e.gross(leaf, 1e-3) / 1e-3 == pytest.approx(leaf.slope, rel=1e-4)
        rates = [e.gross(leaf, 5.0 * k) for k in range(401)]
        assert rates == sorted(rates) and rates[-1] < leaf.plateau + e.breath(leaf)
    # The sun's leaf breathes more than twice as much.
    assert f"{e.breath(e.LEAVES['sun']) / e.breath(e.LEAVES['shade']):.1f}" == "2.3"


def test_the_same_dim_light_starves_the_suns_leaf_and_feeds_the_shades():
    sun, shade = at("sun", 50), at("shade", 50)
    assert sun == e.figures(e.Setup())
    assert f"{sun.net:.1f}" == "1.1" and f"{shade.net:.1f}" == "1.3"
    assert f"{sun.made_g:.1f}" == "4.2" and f"{sun.burnt_g:.1f}" == "5.5" and f"{sun.left_g:.1f}" == "-1.3"
    assert f"{shade.made_g:.1f}" == "2.9" and f"{shade.burnt_g:.1f}" == "2.4" and f"{shade.left_g:.1f}" == "0.5"
    assert sun.other_g == shade.left_g and shade.other_g == sun.left_g
    for f in (sun, shade):
        assert f.left_g == pytest.approx(f.made_g - f.burnt_g, rel=1e-12)
    assert round(sun.lux, -2) == 2900
    # Round the clock in the dark: all breathing.
    dark = at("sun", 0)
    assert dark.made_g == 0 and dark.left_g == pytest.approx(-dark.burnt_g, rel=1e-12) and dark.worth is None


def test_a_day_needs_twice_the_break_even_light_and_a_short_day_none_can_feed():
    sun, shade = at("sun", 50), at("shade", 50)
    assert f"{sun.need_umol:.0f}" == "67" and f"{shade.need_umol:.0f}" == "41"
    for kind in ("sun", "shade"):
        need = at(kind, 50).need_umol  # type: ignore[arg-type]
        assert need is not None
        assert at(kind, need).left_g == pytest.approx(0, abs=1e-12)  # type: ignore[arg-type]
        # Twelve hours pay for twenty-four: a little over twice the light that merely holds the balance.
        assert 2 < need / e.LEAVES[kind].even < 2.1  # type: ignore[index]
        # Lit round the clock, the break-even light is enough.
        assert at(kind, 50, 24).need_umol == pytest.approx(e.LEAVES[kind].even, rel=1e-12)  # type: ignore[arg-type, index]
    # Winter's eight hours: 105 for the sun's leaf.
    assert f"{at('sun', 50, 8).need_umol:.0f}" == "105"
    assert at("sun", 50, 2).need_umol is None and at("sun", 50, 0).need_umol is None
    assert at("sun", 2000, 2).left_g < 0


def test_under_141_the_shades_leaf_does_better_over_it_the_suns():
    level = at("sun", 50).level_umol
    assert level is not None and f"{level:.0f}" == "141"
    assert at("sun", 140).left_g < at("shade", 140).left_g and at("sun", 142).left_g > at("shade", 142).left_g
    assert at("sun", level).left_g == pytest.approx(at("shade", level).left_g, rel=1e-9)
    # On a very short day the shade's leaf is ahead in any light.
    assert at("sun", 50, 2).level_umol is None
    assert all(at("sun", light, 2).left_g < at("shade", light, 2).left_g for light in (0, 100, 500, 2000))


def test_twice_the_light_of_a_thousand_brings_a_tenth_more():
    half, full = at("sun", 1000), at("sun", 2000)
    assert f"{half.net:.1f}" == "19.7" and f"{full.net:.1f}" == "21.8"
    assert f"{100 * (full.net / half.net - 1):.0f}" == "10"
    # In full sun a photon counts a sixth of what it counts in weak light.
    assert f"{100 * full.worth:.0f}" == "17" and f"{100 * at('shade', 2000).worth:.0f}" == "15"
    assert f"{full.left_g:.1f}" == "25.5" and f"{at('shade', 2000).left_g:.1f}" == "15.8"
    assert at("sun", 1).worth == pytest.approx(1, abs=2e-3)


def test_the_lights_of_the_places_and_the_office_that_house_plants_live_on():
    # Lux, from Wikipedia's table: lamps 50, an office 500, an overcast day 1000, daylight 10 000, direct sun 100 000.
    places = [lux * e.UMOL_PER_LUX for lux in (50, 500, 1000, 10_000, 100_000)]
    assert [f"{light:.1f}" for light in places] == ["0.9", "8.6", "17.2", "172.1", "1720.8"]
    # An overcast day's 1000 lux leaves both leaves short even at noon.
    assert at("shade", places[2]).net < 0 and at("sun", places[2]).net < 0
    assert at("shade", places[3]).left_g > 0 and at("sun", places[3]).left_g > 0
    # The office of the study: 6.8 for nine hours; tobacco's shade leaf would burn 2.1 g a day more than it makes.
    office = at("shade", 6.8, 9)
    assert f"{office.photons_mol:.2f}" == "0.22" and f"{office.left_g:.1f}" == "-2.1"
    assert 6.8 * 2.9 < e.LEAVES["shade"].even < 6.8 * 3
    assert "191-day" in CASES[3].sources[0].quote


def test_green_light_is_absorbed_and_its_last_photons_count_most():
    assert [round(100 * e.COLOURS[c][2]) for c in ("red", "green", "blue")] == [92, 81, 93]
    weak = {c: e.extra(c, 30) for c in e.COLOURS}
    strong = {c: e.extra(c, 1300) for c in e.COLOURS}
    assert [round(weak[c]) for c in ("red", "green", "blue")] == [66, 56, 53]
    assert [f"{strong[c]:.1f}" for c in ("red", "green", "blue")] == ["0.4", "1.2", "0.7"]
    assert max(weak, key=lambda c: weak[c]) == "red" and max(strong, key=lambda c: strong[c]) == "green"
    # The paper's own yields, averaged over its nine leaves, in the same order and within 8 %.
    for found, read in ((weak, PAPER_WEAK), (strong, PAPER_STRONG)):
        assert sorted(found, key=lambda c: found[c]) == sorted(read, key=lambda c: read[c])
        for colour, value in read.items():
            assert found[colour] == pytest.approx(value, rel=0.08)  # type: ignore[index]
    # The page prints the paper's own figures beside the computed ones.
    assert list(PAPER_WEAK.values()) == [70.5, 59.4, 55.8] and list(PAPER_STRONG.values()) == [1.09, 0.64, 0.46]


def test_the_tobaccos_year_and_shade_are_quoted_as_they_stand():
    assert (GROWN_IN, SHADE_PER_CENT) == (2013, 28)


def test_thirty_grams_of_sugar_a_mole():
    assert f"{e.SUGAR_G_MOL:.0f}" == "30"
    one = at("sun", 2000, 24)
    assert one.made_g == pytest.approx(one.gross * 86400 / 1e6 * 180.156 / 6, rel=1e-12)


def test_the_engine_refuses_what_no_window_has():
    with pytest.raises(ValueError, match="sun or in the shade"):
        e.Setup(kind="cellar")  # type: ignore[arg-type]
    for light in (-1.0, 2001.0, math.nan):
        with pytest.raises(ValueError, match="0 to 2000"):
            e.Setup(light_umol=light)
    for hours in (-0.1, 24.1, math.inf):
        with pytest.raises(ValueError, match="24 hours"):
            e.Setup(hours=hours)


def test_the_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("leaf")}
    assert list(found) == ["sun_bends", "shade_bends", "even_day", "office", "daylight", "last_green"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key == "even_day")
    assert f"{found['sun_bends'].expected:.1f}" == "20.7" and f"{found['sun_bends'].measured:.1f}" == "20.3"
    assert f"{found['shade_bends'].expected:.1f}" == "12.4" and f"{found['shade_bends'].measured:.1f}" == "12.2"
    assert f"{found['even_day'].measured:.1f}" == "40.6"
    assert f"{found['office'].measured:.4f}" == "0.2203"
    assert f"{found['daylight'].measured:.0f}" == "1005"
    assert f"{found['last_green'].measured:.2f}" == "1.17"
