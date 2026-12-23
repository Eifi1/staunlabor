"""The soda engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: 7 g in a litre are 3.8
litres of gas and press with 4.0 bar at 20 °C, 2.6 at 5 and 6.8 at 45; what water holds
under one atmosphere of the gas; the smallest hollow, 0.5 µm; the scratches' 36 minutes and
the 2.2 g they leave, the candy's 4 minutes and 3.0 g; the quiet bottle's four hours;
the half-empty bottle shut again; the status lines' cases; the closed form against small
steps; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import henry_soda, soda_figures

pytestmark = pytest.mark.unit

NEW = henry_soda.Bottle()
OPEN = henry_soda.turned(NEW)
MINUTE = 60.0
HOUR = 3600.0
#: Pressures measured in soda bottles, bar (Kuntzleman and Sturgis, ChemEd X, 2020).
MEASURED_BAR = (2.7, 4.7)
#: Hollows on one mint: those that give bubbles, and at least so many that could ("at least hundreds of thousands to
#: millions of potential nucleation sites"; Kuntzleman and Kuntzleman, Molecules 26 (2021) 1691).
MINT_ACTIVE = (50_000, 300_000)
MINT_AT_LEAST = 100_000


def test_the_new_bottle_holds_3_8_litres_of_gas_under_4_bar():
    f = soda_figures(NEW)
    assert f"{f.gas_l:.1f}" == "3.8" and f"{f.gauge_bar:.1f}" == "4.0" and f.outcome == "shut"
    assert f"{f.dissolved_g_l:.1f}" == "6.7" and f"{100 * f.neck_share:.0f}" == "4"
    assert MEASURED_BAR[0] < f.gauge_bar < MEASURED_BAR[1]
    assert f.gauge_bar == f.needs_bar
    # Three and a half to four volumes of gas at 1.96 g/L are what the table gives for colas.
    assert 3.5 < 7 / 1.96 < 4
    assert [f"{v * 1.96:.0f}" for v in (3.5, 4)] == ["7", "8"]


def test_a_warm_bottle_presses_harder():
    said = {c: f"{soda_figures(replace(NEW, celsius=c)).gauge_bar:.1f}" for c in (5, 20, 45)}
    assert said == {5: "2.6", 20: "4.0", 45: "6.8"}
    gauges = [soda_figures(replace(NEW, celsius=c)).gauge_bar for c in range(46)]
    assert all(b > a for a, b in itertools.pairwise(gauges))
    # Twice as much at 0 as at 25 °C.
    assert f"{henry_soda.henry(0) / henry_soda.henry(25):.1f}" == "2.1"
    assert f"{henry_soda.henry(25):.4f}" == "0.0336"


def test_the_trick_s_lines_say_what_7_g_need_and_what_one_bar_keeps():
    need = {c: f"{7 / henry_soda.holds_g_l(c, 1):.1f}" for c in (5, 20, 40)}
    assert need == {5: "2.7", 20: "4.2", 40: "6.6"}
    keep = {c: f"{soda_figures(replace(NEW, celsius=c)).holds_g_l:.1f}" for c in (5, 20, 40)}
    assert keep == {5: "2.7", 20: "1.7", 40: "1.1"}


def test_opened_almost_all_of_the_gas_is_too_much():
    f = soda_figures(OPEN)
    # Against the air's 0.0004 bar water keeps under a milligram; against its own gas at one atmosphere a quarter.
    assert henry_soda.holds_g_l(20, henry_soda.AIR_CO2_BAR) < 0.001
    assert f"{100 * f.holds_g_l / f.dissolved_g_l:.0f}" == "25"
    assert f"{f.critical_um:.1f}" == "0.5" and f.outcome == "bubbles"


def test_the_scratches_stop_after_36_minutes_and_leave_2_2_g():
    f = soda_figures(OPEN)
    assert f"{f.stops_s / MINUTE:.0f}" == "36" and f"{f.stops_g_l:.1f}" == "2.2"
    at = soda_figures(replace(OPEN, time_s=f.stops_s))
    assert at.dissolved_g_l == pytest.approx(f.stops_g_l, rel=1e-12)
    assert at.critical_um == pytest.approx(5.0, rel=1e-9)
    before, after = (soda_figures(replace(OPEN, time_s=f.stops_s + d)) for d in (-5, 5))
    assert (before.outcome, after.outcome) == ("bubbles", "silent")
    # What is left is still tasted, and a third of what was there.
    assert after.dissolved_g_l > henry_soda.TASTE_G_L
    assert f"{100 * after.dissolved_g_l / f.dissolved_g_l:.0f}" == "33"


def test_the_pace_of_the_scratches_is_the_flute_s():
    flute = henry_soda.Bottle(grams_l=7.4, cap="open", time_s=15 * MINUTE)
    assert f"{soda_figures(flute).dissolved_g_l:.1f}" == "3.0"


def test_the_candy_stops_after_4_minutes_and_leaves_3_g():
    f = soda_figures(replace(OPEN, germs="mint"))
    assert f"{f.stops_s / MINUTE:.0f}" == "4" and f"{f.stops_g_l:.1f}" == "3.0"
    assert f"{soda_figures(replace(OPEN, germs='mint', time_s=MINUTE)).dissolved_g_l:.1f}" == "3.7"
    # "Hundreds of thousands of such hollows": the source's own words for those that could, and up to 300,000 that do.
    assert MINT_ACTIVE[0] < MINT_AT_LEAST < MINT_ACTIVE[1]
    # Smaller hollows stop sooner, with more gas left: the pace is another matter.
    assert f.stops_g_l > soda_figures(OPEN).stops_g_l


def test_the_quiet_bottle_loses_half_in_four_hours_and_is_flat_after_ten():
    quiet = replace(OPEN, germs="still")
    f = soda_figures(replace(quiet, time_s=4 * HOUR))
    assert f.dissolved_g_l == pytest.approx(OPEN.grams_l / 2, rel=1e-3) and f.outcome == "still"
    assert f.stops_s is None and f.stops_g_l is None
    assert soda_figures(replace(quiet, time_s=9.9 * HOUR)).outcome == "still"
    assert soda_figures(replace(quiet, time_s=10 * HOUR)).outcome == "flat"


def test_a_half_empty_bottle_shut_again_loses_half_of_the_rest_to_its_neck():
    again = henry_soda.turned(OPEN)
    full, half = (soda_figures(replace(again, litres=v)) for v in (1.0, 0.5))
    assert full.outcome == half.outcome == "again"
    assert f"{100 * half.neck_share:.0f}" == "54" and f"{half.dissolved_g_l:.1f}" == "3.1"
    assert f"{half.gauge_bar:.1f}" == "2.9" and f"{full.dissolved_g_l:.1f}" == "6.4"
    # The gas is conserved: what the drink lost is in the neck, as a gas.
    pressure = half.gauge_bar - henry_soda.AIR_BAR
    neck_g = pressure * (1.04 - 0.5) / (henry_soda.R_BAR * 293.15) * 44.01
    assert neck_g + 0.5 * half.dissolved_g_l == pytest.approx(0.5 * again.grams_l, rel=1e-12)


def test_warming_wakes_a_drink_that_had_stopped():
    f = soda_figures(OPEN)
    silent = replace(OPEN, grams_l=f.stops_g_l)
    assert soda_figures(silent).outcome == "silent"
    assert soda_figures(replace(silent, celsius=30)).outcome == "bubbles"


def test_the_closed_form_meets_small_steps():
    for germs, celsius in itertools.product(henry_soda.GERMS, (0.0, 20.0, 45.0)):
        bottle = replace(OPEN, germs=germs, celsius=celsius)
        germ = henry_soda.GERMS[germs]
        stop = soda_figures(bottle).stops_g_l
        air = henry_soda.holds_g_l(celsius, henry_soda.AIR_CO2_BAR)
        c, steps = bottle.grams_l, 20000
        h = germ.span_s / steps

        def slope(x: float, germ=germ, stop=stop, air=air) -> float:
            bubbles = germ.pace * max(0.0, x - stop) if stop is not None else 0.0
            return -bubbles - henry_soda.SURFACE_PACE * (x - air)

        for _ in range(steps):
            c += h * slope(c + h / 2 * slope(c))
        assert soda_figures(replace(bottle, time_s=germ.span_s)).dissolved_g_l == pytest.approx(c, rel=1e-5)


def test_the_status_lines_are_true_at_every_place_of_the_sliders():
    seen = set()
    for celsius, tenth, germs, minutes in itertools.product(
        range(0, 46, 5), range(0, 91, 10), henry_soda.GERMS, (0, 1, 5, 30, 60, 300, 720)
    ):
        bottle = henry_soda.Bottle(
            celsius=celsius, grams_l=tenth / 10, germs=germs, cap="open", time_s=minutes * MINUTE
        )
        f = soda_figures(bottle)
        seen.add(f.outcome)
        size = henry_soda.GERMS[germs].size_um
        if f.outcome == "bubbles":
            # "Every hollow larger than … gives bubbles", and those here are.
            assert f.critical_um is not None and f.critical_um < size and f.needs_bar > henry_soda.AIR_BAR
        if f.outcome == "silent":
            assert f.critical_um is None or f.critical_um >= size * (1 - 1e-9)
        if f.outcome == "flat":
            assert f.dissolved_g_l < 1.2
            assert f.stops_g_l is None or f.dissolved_g_l <= f.stops_g_l
    assert seen == {"bubbles", "silent", "still", "flat"}
    # Under the cap the pressure is never less than what the drink needs: no bubble grows.
    for celsius, tenth, litres in itertools.product(range(0, 46, 5), range(0, 91, 10), (0.1, 0.4, 0.7, 1.0)):
        f = soda_figures(henry_soda.Bottle(celsius=celsius, grams_l=tenth / 10, litres=litres, cap="again"))
        assert f.gauge_bar >= f.needs_bar and f.critical_um is None and f.outcome == "again"


def test_the_bottle_refuses_what_it_cannot_be():
    for wrong in (
        {"germs": "sand"},
        {"cap": "lost"},
        {"celsius": -1},
        {"celsius": 46},
        {"grams_l": -1},
        {"grams_l": 9.1},
        {"litres": 0.05, "cap": "open"},
        {"litres": 0.5},
        {"time_s": -1},
        {"time_s": 43201},
        {"celsius": math.nan},
    ):
        with pytest.raises(ValueError, match=r"germs are|cap is|bottle takes|new bottle"):
            henry_soda.Bottle(**wrong)


def test_the_checks_say_what_their_words_say():
    said = {r.key: r for r in results("soda")}
    assert set(said) == {"held", "cold", "table", "germ", "candy", "half"}
    assert all(r.deviation <= r.tolerance for r in said.values())
    assert f"{said['held'].expected:.1f}" == f"{said['held'].measured:.1f}" == "5.9"
    assert f"{said['cold'].expected:.2f}" == "2.67" and f"{100 * said['cold'].deviation:.1f}" == "1.5"
    assert f"{said['table'].measured:.2f}" == "3.77" and f"{100 * said['table'].deviation:.1f}" == "1.4"
    assert f"{said['germ'].measured:.2f}" == "0.47"
    assert f"{said['candy'].measured:.2f}" == "3.05" and abs(said["candy"].measured - 3.2) < 0.4
    assert f"{said['half'].expected:.2f}" == f"{said['half'].measured:.2f}" == "2.86" and said["half"].derived
    assert f"{4.37 * 1.96:.2f}" == "8.57"
    assert henry_soda.GERMS["mint"].size_um == 1.8 and henry_soda.GERMS["scratch"].size_um == 5.0
    # The bottles of the first and the third check hold in the drink what the sources say.
    four = soda_figures(henry_soda.Bottle(celsius=25, grams_l=6.1956))
    assert f"{four.gauge_bar:.2f}" == "4.00"
    table = soda_figures(henry_soda.Bottle(celsius=10, grams_l=8.851))
    assert f"{table.dissolved_g_l:.2f}" == "8.57"
