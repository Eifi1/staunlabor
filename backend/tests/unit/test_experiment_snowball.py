"""The Earth as a snowball against the physics and the sources its page states.

Every figure in the page's sentences is asserted here: today's ice edge at 71.6° and a mean of 14.9 °C; the edge at 50° with 4 percent
less Sun, and none that holds with 5.0 percent less; the frozen Earth at −37.7 °C that today's Sun does not thaw, 28 percent more
does, or 40.6 W/m² held back; what 94 percent of the Sun does and what 50 W/m² then do; the times; the balance worked out latitude by
latitude; the edge's movement against small steps; the refusals; and the checks held to the sources' printed figures.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import ice_albedo as e
from staunlabor.domain.experiments import snowball_advance, snowball_balance_pct, snowball_figures

pytestmark = pytest.mark.unit

TODAY = e.World()
DIM = e.World(94.0)

#: P. Hoffman and others, Science Advances 2017 (PMC5677351): the Sun "6 to 7% dimmer"; the two glaciations in million years, the
#: older one's start 717.5 to 716.3 and its end about 659 (Wikipedia, "Ice-albedo feedback": 717 to about 660), the younger one
#: "ca. 645 to 635 Ma", its start known only as 649.9 to 639.0; CO2 at its end "10² PAL", times today's.
DIMMER_PCT = (6, 7)
OLDER_MA = (717, 660)
YOUNGER_MA = (645, 635)
YOUNGER_START_MA = (649.9, 639.0)
CO2_TIMES_TODAY = 10**2
#: Budyko's own calculation, by lecture 20 of PHY392 (University of Toronto, 2014): percent less Sun, and the ice's edge.
BUDYKO = {"less_pct": 1.6, "edge_deg": 50}


def words(key: str) -> str:
    """A paragraph of the page in German, its hard spaces made plain."""
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/snowball/de-CH.json"
    part = json.loads(path.read_text(encoding="utf8"))["experiments"]["snowball"]
    for step in key.split("."):
        part = part[step]
    return part.replace("\u00a0", " ")


def line_at(degrees: float) -> float:
    return math.sin(math.radians(degrees))


def degrees(line: float) -> float:
    return math.degrees(math.asin(line))


def cap_of(world: e.World) -> float:
    return e.rest(world, line_at(70.0))


def years_until(world: e.World, line: float, end: float) -> float:
    years = 0.0
    while line != end:
        line = snowball_advance(world, line, 100.0)
        years += 100.0
        assert years < 1e6
    return years


def test_today_s_ice_rests_at_71_6_degrees_and_the_mean_is_14_9():
    f = snowball_figures(TODAY, cap_of(TODAY))
    assert (TODAY.sun_pct, TODAY.gas_w_m2) == (100.0, 0.0)
    assert f"{f.latitude_deg:.1f} {f.mean_c:.1f}" == "71.6 14.9"
    assert f"{100 * f.ice:.0f} {100 * f.thrown_back:.0f}" == "5 33"
    assert f.rest_line == pytest.approx(cap_of(TODAY), abs=1e-12)
    # Widiasih has the two edges of today's Sun at about 0.2 and 0.95.
    assert f"{cap_of(TODAY):.2f}" == "0.95"


def test_each_latitude_balances_and_the_mean_is_the_mean():
    """The closed forms against the balance itself, summed over 20 000 strips of equal area."""
    n = 20_000
    for world, line in ((TODAY, 0.9), (DIM, 0.4), (e.World(110.0, 20.0), 0.7)):
        f = snowball_figures(world, line)
        q = 343 * world.sun_pct / 100
        total = 0.0
        for k in range(n):
            y = (k + 0.5) / n
            albedo = 0.32 if y < line else 0.62
            taken = q * (1.241 - 0.723 * y * y) * (1 - albedo)
            total += (taken - 202 + world.gas_w_m2 + 3.04 * f.mean_c) / (1.9 + 3.04)
        assert total / n == pytest.approx(f.mean_c, abs=1e-3)
        warm = (q * 1.241 * 0.68 - 202 + world.gas_w_m2 + 3.04 * f.mean_c) / 4.94
        cold = (q * 0.518 * 0.38 - 202 + world.gas_w_m2 + 3.04 * f.mean_c) / 4.94
        assert (f.equator_c, f.pole_c) == (pytest.approx(warm), pytest.approx(cold))


def test_the_ice_advances_with_a_dimmer_sun_and_past_five_percent_nothing_holds_it():
    edges = [round(degrees(cap_of(e.World(sun))), 1) for sun in (99.0, 98.0, 97.0, 96.0)]
    assert edges == [66.3, 61.3, 56.1, 50.1]
    f = snowball_figures(TODAY, 0.5)
    assert f"{f.freeze_pct:.1f} {100 - f.freeze_pct:.1f} {f.tip_deg:.1f}" == "95.0 5.0 37.5"
    assert cap_of(e.World(f.freeze_pct + 0.001)) > 0.6
    assert cap_of(e.World(f.freeze_pct - 0.001)) == 0.0


def test_the_tip_is_told_as_about_5_percent_less_sun():
    less = 100 - snowball_figures(TODAY, 0.5).freeze_pct
    assert less == pytest.approx(5, abs=0.01) and "Bei rund 5 % weniger Sonne" in words("sweet.tip")


def test_the_past_and_budyko_s_own_limit_are_told_as_their_sources_have_them():
    assert "Vor rund 700 Millionen Jahren schien sie {} bis {} % schwächer".format(*DIMMER_PCT) in words(
        "play.sun_hint"
    )
    assert OLDER_MA[0] > 700 > OLDER_MA[1]
    assert YOUNGER_START_MA[0] > YOUNGER_MA[0] > YOUNGER_START_MA[1]
    history = words("model.history")
    assert "vor rund {} bis {} und".format(*OLDER_MA) in history
    assert "vor rund {} bis {} Millionen Jahren".format(*YOUNGER_MA) in history
    assert CO2_TIMES_TODAY == 100 and "etwa hundertmal so viel CO₂ wie heute" in history
    told = "bei {less_pct} % weniger Sonne, mit dem Eis bei {edge_deg}°".format(**BUDYKO)
    assert told in words("sweet.others")
    # This page's model holds longer than Budyko's.
    assert 100 - snowball_figures(TODAY, 0.5).freeze_pct > BUDYKO["less_pct"]


def test_no_edge_is_warmer_than_the_one_at_37_5_degrees():
    for world in (TODAY, DIM):
        lines = [k / 2000 for k in range(2001)]
        warmest = max(lines, key=lambda line: e.edge_c(world, line))
        assert degrees(warmest) == pytest.approx(snowball_figures(world, 0.5).tip_deg, abs=0.05)
    tip = line_at(37.532)
    assert f"{e.edge_c(TODAY, tip):.1f} {e.edge_c(DIM, tip):.1f}" == "-4.9 -11.0"
    # The trick's words: from the pole down to there it gets warmer at the edge, beyond colder again.
    assert f"{e.edge_c(TODAY, 1.0):.1f} {e.edge_c(TODAY, 0.0):.1f}" == "-11.7 -18.4"


def test_under_today_s_sun_the_ice_comes_back_from_15_degrees_and_not_from_14():
    assert e.rest(TODAY, line_at(15.0)) == pytest.approx(cap_of(TODAY))
    assert e.rest(TODAY, line_at(14.0)) == 0.0


def test_the_frozen_earth_stays_frozen_under_today_s_sun():
    f = snowball_figures(TODAY, 0.0)
    assert f"{f.mean_c:.1f} {f.equator_c:.1f} {100 * f.thrown_back:.0f}" == "-37.7 -31.4 62"
    assert f.rest_line == 0.0
    assert f"{f.thaw_pct:.1f} {f.thaw_gas_w_m2:.1f}" == "128.5 40.6"
    assert e.rest(e.World(128.0), 0.0) == 0.0 and e.rest(e.World(129.0), 0.0) == 1.0
    assert e.rest(e.World(100.0, 40.0), 0.0) == 0.0 and e.rest(e.World(100.0, 41.0), 0.0) == 1.0


def test_94_percent_freeze_the_earth_and_the_greenhouse_thaws_it():
    frozen = snowball_figures(DIM, 0.0)
    assert f"{frozen.mean_c:.1f} {frozen.thaw_gas_w_m2:.1f}" == "-41.8 49.1"
    assert years_until(DIM, cap_of(TODAY), 0.0) == pytest.approx(39_000, abs=1500)
    thawing = e.World(94.0, 50.0)
    assert years_until(thawing, 0.0, 1.0) == pytest.approx(4800, abs=300)
    # Without ice, and the gas still there, it is hot.
    assert f"{snowball_figures(thawing, 1.0).mean_c:.1f}" == "35.4"


def test_an_ice_free_earth_too_holds_itself_under_today_s_sun():
    assert e.rest(TODAY, 1.0) == 1.0
    assert f"{snowball_figures(TODAY, 1.0).mean_c:.1f}" == "16.4"
    # McGehee's slides: above 330 W/m², which is 96.3 percent of today's Sun.
    assert (
        f"{3.43 * snowball_figures(TODAY, 1.0).bare_pct:.0f} {snowball_figures(TODAY, 1.0).bare_pct:.1f}" == "330 96.3"
    )
    assert e.rest(e.World(330.5 / 3.43), 1.0) == 1.0
    assert e.rest(e.World(330.2 / 3.43), 1.0) < 1.0


def test_an_edge_stands_still_under_the_sun_that_balances_it():
    for gas in (-15.0, 0.0, 20.0):
        for line in (0.05, 0.3, 0.61, 0.8, 0.99):
            sun = snowball_balance_pct(gas, line)
            if 85 <= sun <= 135:
                assert e.edge_c(e.World(sun, gas), line) == pytest.approx(-10.0, abs=1e-9)
                # A little more Sun and it is too warm there.
                assert e.edge_c(e.World(min(135.0, sun + 0.1), gas), line) > -10.0


def test_the_edge_moves_as_its_equation_says():
    for world, line, years in ((DIM, 0.9, 20_000.0), (TODAY, 0.4, 5000.0), (e.World(100.0, 41.0), 0.0, 2000.0)):
        fine = line
        for _ in range(int(years)):
            fine += 1e-5 * (e.edge_c(world, fine) + 10)
        assert snowball_advance(world, line, years) == pytest.approx(fine, abs=2e-4)
    assert snowball_advance(TODAY, 0.7, 0.0) == 0.7


def test_every_rest_is_a_rest():
    for sun in range(85, 136, 3):
        for gas in range(-15, 71, 5):
            world = e.World(float(sun), float(gas))
            for line in (0.0, 0.001, 0.1, 0.3, 0.6, 0.62, 0.9, 1.0):
                end = e.rest(world, line)
                assert e.rest(world, end) == pytest.approx(end, abs=1e-9)
                assert snowball_advance(world, end, 1000.0) == pytest.approx(end, abs=1e-9)


def test_the_height_of_a_line_on_the_globe_is_the_share_of_the_area_below_it():
    assert snowball_figures(TODAY, line_at(30.0)).ice == pytest.approx(0.5)


def test_what_the_page_cannot_set_is_refused():
    for sun in (84.9, 135.1, math.nan):
        with pytest.raises(ValueError, match="85 to 135 percent"):
            e.World(sun)
    for gas in (-15.1, 70.1, math.inf):
        with pytest.raises(ValueError, match="-15 to 70"):
            e.World(100.0, gas)
    for line in (-0.01, 1.01, math.nan):
        for ask in (snowball_figures, e.rest, e.edge_c):
            with pytest.raises(ValueError, match="between the equator"):
                ask(TODAY, line)
        with pytest.raises(ValueError, match="between the equator"):
            snowball_balance_pct(0.0, line)
    for years in (-1.0, 1.1e6, math.nan):
        with pytest.raises(ValueError, match="million years"):
            snowball_advance(TODAY, 0.5, years)


def test_the_checks_meet_the_figures_the_sources_print():
    found = {result.key: result for result in results("snowball")}
    assert list(found) == ["mean", "equator", "thaw", "tip", "latitude", "gas"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['mean'].measured:.1f}" == "-37.7"
    assert f"{found['equator'].measured:.2f}" == "-31.36"
    assert f"{found['thaw'].measured:.0f}" == "441"
    assert f"{202 - found['tip'].measured:.3f}" == "211.641"
    assert f"{found['latitude'].measured:.1f}" == "37.5"
    assert f"{found['gas'].measured:.1f}" == "40.6"
    assert [key for key, result in found.items() if result.derived] == ["latitude", "gas"]
