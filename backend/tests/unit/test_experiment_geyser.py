"""Why a geyser takes breaks, the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the boiling
points 92, 106, 116 and 123 °C at the surface and 5, 10 and 15 m down, under 772
hPa of air; the water's 116, 104 and 92 °C at the end of the wait and the
middle's 101 °C once two metres are out; 75 minutes to fill and 14 more to boil,
92 from eruption to eruption, 66 after a short one; the 157 kW it takes; the 4.3
and 2.1 % of steam and the 47 litres a kilogram gives; the jet's 126 m at best,
40 with the share it gets, 101 km/h. Then the heat's account, a finer step, the
film's states, the refusals, and the checks' figures held to their words.

The figures measured at Old Faithful that the page quotes stand here with their
source, beside what the model says of them.
"""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import geyser_boiling as g
from staunlabor.domain.experiments import geyser_figures

pytestmark = pytest.mark.unit

PAGE = g.Shaft()
SHORT = replace(PAGE, eruption="short")
KMH = 3.6
#: The National Park Service's leaflet of 2004 (Yell 254): minutes after a long and a short eruption, the average height.
RANGERS_MIN = {"long": 92, "short": 65}
AVERAGE_M = 40
#: The park's page "Old Faithful Area" (nps.gov, read 2026-12-23): the median interval as of January 2025.
MEDIAN_2025_MIN = 102
#: Hurwitz et al. 2026, 45 eruptions: m³ thrown out, the least and the most; the hottest at 21.7 m, °C.
MEASURED_M3 = (12.2, 44.3)
HOTTEST_C = 118


def test_water_boils_at_92_degrees_up_there_and_at_123_fifteen_metres_down():
    assert (g.ALTITUDE_M, PAGE.depth_m) == (2240.0, 15.0)
    assert f"{g.air_pa() / 100:.0f}" == "772"
    assert [f"{g.boiling_c(z):.0f}" for z in (0, 5, 10, 15)] == ["92", "106", "116", "123"]
    # Nearly three times the pressure at the bottom; and at sea level under no water, 100 °C.
    assert 2.8 < 1 + g.WATER_KG_M3 * g.G * 15 / g.air_pa() < 2.9
    assert g.air_pa(0.0) == g.ATMOSPHERE_PA
    # The steam tables: 120.2 °C at 2 bar, 133.5 °C at 3 bar.
    for bar, table in ((2, 120.2), (3, 133.5)):
        depth = (bar * 1e5 - g.air_pa()) / (g.WATER_KG_M3 * g.G)
        assert g.boiling_c(depth) == pytest.approx(table, abs=0.5)


def test_the_wait_is_75_minutes_of_filling_and_14_of_heating_92_in_all():
    way, f = g.cycle(PAGE), geyser_figures(PAGE)
    assert way.full_s == 75 * 60
    assert way.boils_s is not None and f"{(way.boils_s - way.full_s) / 60:.0f}" == "14"
    # Here the splash sets the rest off at once.
    assert way.erupts_s == way.boils_s
    assert f.interval_s is not None and f"{f.interval_s / 60:.0f}" == str(RANGERS_MIN["long"])
    assert 3 < f.lasts_s / 60 < 5 and f"{f.lasts_s / 60:.1f}" == "3.4"


def test_after_a_short_eruption_it_is_66_minutes_25_of_them_saved_on_filling():
    long, short = geyser_figures(PAGE), geyser_figures(SHORT)
    assert long.interval_s is not None and short.interval_s is not None
    assert f"{short.interval_s / 60:.0f}" == "66" and short.interval_s / 60 - RANGERS_MIN["short"] < 1
    assert (g.cycle(PAGE).full_s - g.cycle(SHORT).full_s) / 60 == pytest.approx(25)
    assert short.lasts_s / 60 < 2.5
    # The model's 92 is the leaflet's of 2004; the breaks have grown since.
    assert long.interval_s / 60 < MEDIAN_2025_MIN


def test_the_bottom_is_at_116_degrees_and_does_not_boil_until_the_splash_is_out():
    bottom, middle, top = g.cycle(PAGE).states[-1].temps_c
    assert (f"{bottom:.0f}", f"{middle:.0f}", f"{top:.0f}") == ("116", "104", "92")
    assert bottom < HOTTEST_C + 1
    # Full, the middle stays under its boiling point; two metres less, and it is above it.
    assert middle < g.boiling_c(5.0) and middle > g.boiling_c(3.0)
    assert f"{g.boiling_c(3.0):.0f}" == "101"
    # 0.2 bar is two metres of water.
    assert abs(g.WATER_KG_M3 * g.G * g.SPLASH_M / 1e5 - 0.2) < 0.02


def test_no_parcel_is_ever_hotter_than_its_boiling_point_and_the_lower_is_the_hotter():
    for shaft in (PAGE, SHORT, g.Shaft(6.0, 900_000.0, 0.015), g.Shaft(20.0, 100_000.0, 0.002)):
        parcel = shaft.depth_m / g.PARCELS
        for state in g.cycle(shaft).states:
            there = [j for j in range(g.PARCELS) if state.level_m > j * parcel + 1e-6]
            for j in there:
                assert state.temps_c[j] <= g.boiling_c(max(0.0, state.level_m - (j + 1) * parcel)) + 1e-9
            full = [state.temps_c[j] for j in there if state.level_m > (j + 1) * parcel]
            assert all(a >= b - 1e-9 for a, b in pairwise(full))


def test_under_157_kw_the_top_boils_for_good_and_nothing_else_comes_of_it():
    assert f"{g.threshold_w(PAGE.depth_m) / 1000:.0f}" == "157"
    weak = replace(PAGE, power_w=150_000.0)
    way, f = g.cycle(weak), geyser_figures(weak)
    assert way.boils_s is not None and way.erupts_s is None
    assert f.interval_s is None and f.height_m is None and f.speed_ms is None
    # The middle ends P/K above the top, under what the splash would need.
    assert way.states[-1].temps_c[1] - g.boiling_c(0.0) == pytest.approx(150_000 / 18_000, rel=1e-6)
    assert way.states[-1].temps_c[1] < g.boiling_c(3.0)
    assert g.EXCHANGE_W_M2_K * g.AREA_M2 == 18_000
    # Just above the limit it erupts, though it takes hours; and the more heat, the sooner.
    waits = [geyser_figures(replace(PAGE, power_w=1000.0 * kw)).interval_s for kw in (160, 250, 470, 900)]
    assert all(w is not None for w in waits) and sorted(waits, reverse=True) == waits  # type: ignore[type-var]
    # At six metres the splash is the whole top parcel, and any heat will do.
    assert g.threshold_w(6.0) == 0.0


def test_the_limit_holds_at_every_depth():
    for depth in (12.0, 15.0, 20.0):
        limit = g.threshold_w(depth)
        assert limit > g.LEAST_W
        assert g.cycle(g.Shaft(depth, 0.98 * limit)).erupts_s is None
        assert g.cycle(g.Shaft(depth, 1.05 * limit)).erupts_s is not None


def test_two_percent_steam_and_47_litres_from_a_kilogram():
    f = geyser_figures(PAGE)
    assert f.steam_share is not None and f"{100 * f.steam_share:.1f}" == "2.1"
    assert f"{f.steam_l:.0f}" == "47"
    assert f"{100 * g.steam_share(f.bottom_c):.1f}" == "4.3"
    assert g.steam_share(80.0) == 0.0
    # Steam at 92 °C and 772 hPa by the tables: 0.46 kg/m³.
    assert g.steam_kg_m3() == pytest.approx(0.46, abs=0.005)


def test_the_steam_could_throw_the_water_126_metres_and_throws_it_40():
    f = geyser_figures(PAGE)
    work = [g.work_j_kg(t) for t in g.cycle(PAGE).states[-1].temps_c]
    assert f"{sum(work) / 3:.0f}" == "1235" and f"{sum(work) / 3 / g.G:.0f}" == "126"
    assert g.USED == 0.32 and f.height_m is not None and f"{f.height_m:.0f}" == str(AVERAGE_M)
    assert f.speed_ms is not None and f"{f.speed_ms * KMH:.0f}" == "101"
    # The work is what is left of the heat once the steam has taken its entropy along: about c·ΔT²/2T₀.
    hot, cold = 100.0, g.boiling_c(0.0)
    assert g.work_j_kg(hot) == pytest.approx(g.HEAT_J_KG_K * (hot - cold) ** 2 / (2 * (cold + g.ZERO_C)), rel=0.02)
    assert g.work_j_kg(cold) == 0.0


def test_the_model_throws_about_as_much_water_as_was_measured():
    assert geyser_figures(PAGE).thrown_m3 == 22.5
    assert MEASURED_M3[0] < geyser_figures(SHORT).thrown_m3 < geyser_figures(PAGE).thrown_m3 < MEASURED_M3[1]


def test_the_heat_that_comes_in_is_the_heat_in_the_water_until_steam_escapes():
    """While nothing boils, the floor's heat is all in the water, whatever the parcels pass on."""
    shaft = g.Shaft(20.0, 100_000.0, 0.015)
    state = g.state_at(g.cycle(shaft), 1300.0)
    assert state.level_m == pytest.approx(13.0)
    parcel = 20.0 / 3
    metres = [min(parcel, max(0.0, state.level_m - j * parcel)) for j in range(3)]
    held = sum(
        g.WATER_KG_M3 * g.AREA_M2 * m * g.HEAT_J_KG_K * (t - g.INFLOW_C)
        for m, t in zip(metres, state.temps_c, strict=True)
    )
    # The first minutes' thin layer boils: a hundredth is lost.
    assert held == pytest.approx(shaft.power_w * 1300, rel=0.02)


def test_a_finer_step_changes_the_wait_by_less_than_a_quarter_of_a_minute(monkeypatch: pytest.MonkeyPatch):
    shafts = (PAGE, SHORT, replace(PAGE, power_w=250_000.0))
    waits = [g.cycle(shaft).erupts_s for shaft in shafts]
    monkeypatch.setattr(g, "STEP_S", 0.5)
    for shaft, wait in zip(shafts, waits, strict=True):
        fine = g.cycle(shaft).erupts_s
        assert fine is not None and wait is not None and abs(fine - wait) < 15


def test_the_film_s_states_run_on_from_the_kept_ones():
    way = g.cycle(PAGE)
    assert way.erupts_s is not None
    assert g.state_at(way, 0.0) == way.states[0] and way.states[0].level_m == 0.0
    assert g.state_at(way, way.erupts_s) == way.states[-1] == g.state_at(way, 1e9)
    assert g.state_at(way, 1505.0).level_m == pytest.approx(1505 * 0.005 / 1.5)
    # The eruption empties the shaft, or leaves a third; what is left cools as the weight goes.
    assert g.erupting(PAGE, way, 0.0).level_m == 15.0 and g.erupting(PAGE, way, 1.0).level_m == 0.0
    assert g.erupting(SHORT, g.cycle(SHORT), 1.0).level_m == pytest.approx(5.0)
    bottoms = [g.erupting(PAGE, way, k / 10).temps_c[0] for k in range(11)]
    assert bottoms == sorted(bottoms, reverse=True) and bottoms[-1] == pytest.approx(g.boiling_c(0.0))
    # A short eruption ends as the next wait begins: the bottom third, as hot as it can be.
    assert g.cycle(SHORT).states[0].temps_c[0] == pytest.approx(g.boiling_c(0.0))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"depth_m": 5.9}, "6 to 20 m deep"),
        ({"depth_m": math.nan}, "6 to 20 m deep"),
        ({"power_w": 0.0}, "100000 to 900000 W"),
        ({"inflow_m3_s": 0.02}, "0.002 to 0.015"),
        ({"eruption": "steady"}, "long or short"),
    ],
)
def test_what_the_page_cannot_ask_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_depths_clocks_and_shares_out_of_range_are_refused():
    way = g.cycle(PAGE)
    with pytest.raises(ValueError, match="down"):
        g.boiling_c(-1.0)
    with pytest.raises(ValueError, match="naught"):
        g.state_at(way, -1.0)
    with pytest.raises(ValueError, match="all of its water"):
        g.erupting(PAGE, way, 1.1)


def test_the_checks_say_what_their_words_say():
    by_key = {r.key: r for r in results("geyser")}
    assert list(by_key) == ["thin_air", "weight", "long_wait", "short_wait", "steam", "jet"]
    shown = {key: f"{r.measured:.1f}" for key, r in by_key.items()}
    assert shown == {
        "thin_air": "92.4",
        "weight": "103.6",
        "long_wait": "92.1",
        "short_wait": "66.0",
        "steam": "4.8",
        "jet": "28.1",
    }
    assert f"{by_key['jet'].expected:.1f}" == "28.0"
    assert all(r.deviation <= r.tolerance and not r.derived for r in by_key.values())
    # Half a metre of water at four metres is a good degree.
    assert 1.0 < g.boiling_c(4.5) - g.boiling_c(4.0) < 1.3
