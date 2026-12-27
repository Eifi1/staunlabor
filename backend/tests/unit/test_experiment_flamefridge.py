"""The fridge without a motor (``flamefridge``): every figure the page, its checks and its section in the docs state, from the
engine: 120 W of a flame draw 24 W from the cold and 144 W go to the room, the limit of 2.5, the pressures of ammonia and
hydrogen, and a maker's silent minibar beside the humming one."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import flamefridge as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import absorption_fridge as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/flamefridge"
PAGE = e.Fridge()
CORNERS = [e.Fridge(*row) for row in product(e.HOT_C, e.ROOM_C, e.COLD_C, e.HEAT_W, e.SHARES)]
SMALL = 0.2
"""German Wikipedia, "Absorptionskältemaschine": small absorption fridges."""
SMALL_W = 120.0
"""The same: the heat a common one needs."""
UNIT = (0.11, 0.26)
"""Najjaran and others (2017): what one unit reached, with its boiler at ``UNIT_HOT_C``."""
UNIT_HOT_C = (150.0, 200.0)
UNIT_COLD_C = (-26.7, 0.1)
UNIT_ROOM_C = 24.0
WIKI_ATM = (14.0, 16.0)
"""English Wikipedia, "Absorption refrigerator": the ring's pressure, "putting the dew point of ammonia at about 35 °C"."""
ATM_BAR = 1.01325
CHARGE_BAR = 23.8
"""Najjaran and others (2017): "charged to default factory settings (23.8 bar …)", the real pressure of their unit."""


def test_the_page_s_fridge():
    f = e.figures(PAGE)
    assert (PAGE.hot_c, PAGE.room_c, PAGE.cold_c, PAGE.heat_w, PAGE.share) == (175.0, 25.0, -10.0, SMALL_W, 0.08)
    assert f"{f.drawn_w:.0f}" == "24" and f"{f.out_w:.0f}" == "144"
    assert f"{f.engine:.3f}" == "0.335" and f"{100 * f.engine:.0f}" == "33"
    assert f"{f.lift:.2f}" == "7.52" and f"{f.lift:.1f}" == "7.5"
    assert f"{f.limit:.2f}" == "2.52" and f"{f.limit:.1f}" == "2.5"
    assert f"{f.ratio:.2f}" == "0.20" and f"{f.ratio:.1f}" == str(SMALL)
    assert f"{f.entropy_w_k:.2f}" == "0.12"


def test_the_pressures_and_the_ammonia():
    f = e.figures(PAGE)
    assert (f.condenses_c, f.total_bar) == (35.0, 13.5)
    assert f"{f.ammonia_bar:.1f}" == "2.9" and f"{f.hydrogen_bar:.1f}" == "10.6"
    assert f"{f.takes_kj_kg:.0f}" == "1084" and f"{f.ammonia_g_h:.0f}" == "80"
    # Wikipedia's 35 °C go with 13.3 atmospheres, its 14 to 16 with 37 to 42 °C.
    assert f"{f.total_bar / ATM_BAR:.1f}" == "13.3"
    warm = [e.figures(replace(PAGE, room_c=room)).total_bar / ATM_BAR for room in (26.0, 28.0, 31.0, 32.0)]
    assert warm[0] < WIKI_ATM[0] < warm[1] < warm[2] < WIKI_ATM[1] < warm[3]


def test_the_ring_s_pressure_is_a_least_value_and_the_measured_unit_had_far_more():
    least = e.figures(replace(PAGE, room_c=UNIT_ROOM_C)).total_bar
    assert f"{least:.1f}" == "13.1" and least < CHARGE_BAR
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf8"))["experiments"]["flamefridge"]
    text = words["computed"]["pressure"].replace("\u00a0", " ")
    for figure in ("mindestens 13.5 bar", f"{CHARGE_BAR} bar", "höchstens 2.9 bar", "mindestens 10.6 bar"):
        assert figure in text, figure


def test_the_heat_adds_up_and_no_fridge_unmakes_entropy():
    for f in (PAGE, *CORNERS):
        shown = e.figures(f)
        assert shown.out_w == pytest.approx(f.heat_w + shown.drawn_w, rel=1e-12)
        assert shown.entropy_w_k == pytest.approx(0, abs=1e-12) if f.share == 1 else shown.entropy_w_k > 0
        assert 0 < shown.hydrogen_bar < shown.total_bar
        assert shown.limit == pytest.approx(shown.engine * shown.lift, rel=1e-12)


def test_an_engine_that_drives_a_fridge_does_exactly_as_much():
    # The flame's heat makes work on its way to the room; the work lifts heat out of the cold.
    ideal = e.figures(replace(PAGE, share=1.0))
    hot, room, cold = 448.15, 298.15, 263.15
    work = 120 * (hot - room) / hot
    assert f"{work:.0f}" == "40"
    assert work * cold / (room - cold) == pytest.approx(ideal.drawn_w, rel=1e-12)
    assert f"{ideal.drawn_w:.0f}" == "302" and f"{ideal.out_w:.0f}" == "422"


def test_a_hotter_boiler_a_cooler_room_and_a_milder_cold_raise_the_limit():
    limits = [e.figures(replace(PAGE, hot_c=hot)).limit for hot in (60.0, 100.0, 175.0, 220.0)]
    assert limits == sorted(limits)
    assert [f"{x:.1f}" for x in limits] == ["0.8", "1.5", "2.5", "3.0"]
    rooms = [e.figures(replace(PAGE, room_c=room)) for room in (25.0, 35.0, 40.0)]
    assert [f"{r.drawn_w:.0f}" for r in rooms] == ["24", "18", "15"]
    colds = [e.figures(replace(PAGE, cold_c=cold)).limit for cold in (-30.0, -10.0, 5.0)]
    assert [f"{x:.1f}" for x in colds] == ["1.5", "2.5", "4.7"]


def test_a_boiler_as_warm_as_the_room_would_draw_nothing():
    # The formula's end, below the slider: without a fall there is no lift.
    room = e.ROOM_C[1]
    nearest = e.figures(e.Fridge(hot_c=e.HOT_C[0], room_c=room)).engine
    assert nearest == pytest.approx((e.HOT_C[0] - room) / (e.HOT_C[0] + e.ZERO_K), rel=1e-12)


def test_the_measured_unit_reached_5_to_11_percent_of_the_limit_at_its_middle():
    lowest = UNIT[0] / e.limit(e.Fridge(200.0, UNIT_ROOM_C, UNIT_COLD_C[1]))
    middle = e.limit(e.Fridge(175.0, UNIT_ROOM_C, -13.0))
    assert round(sum(UNIT_COLD_C) / 2) == -13 and sum(UNIT_HOT_C) / 2 == 175.0
    assert lowest < e.SHARE
    assert f"{100 * UNIT[0] / middle:.0f}" == "5" and f"{100 * UNIT[1] / middle:.0f}" == "11"
    assert UNIT[0] < e.SHARE * middle < UNIT[1]


def test_the_silent_minibar_takes_three_times_the_electricity():
    silent, humming = e.MINIBARS["absorption"], e.MINIBARS["compressor"]
    assert silent == (0.67, 0.0, 33.0) and humming == (0.21, 36.0, 49.0)
    assert f"{silent[0] / humming[0]:.1f}" == "3.2"


def test_the_table_is_met_at_its_points_and_never_jumps():
    for k, (bar, liquid, vapour) in enumerate(e.AMMONIA):
        celsius = e.TABLE_FROM_C + k * e.TABLE_STEP_C
        if e.COLD_C[0] <= celsius <= e.COLD_C[1]:
            assert e.figures(replace(PAGE, cold_c=celsius)).ammonia_bar == pytest.approx(bar, rel=1e-12)
        if e.ROOM_C[0] <= celsius - e.STEP_K <= e.ROOM_C[1]:
            shown = e.figures(replace(PAGE, room_c=celsius - e.STEP_K))
            assert shown.total_bar == pytest.approx(bar, rel=1e-12)
            assert shown.takes_kj_kg == pytest.approx(1595.9 - liquid, rel=1e-12)
        assert vapour > liquid
    # NIST's own values between the points, -13 and 37 °C.
    assert e.figures(replace(PAGE, cold_c=-13.0)).ammonia_bar == pytest.approx(2.5685, rel=1e-3)
    assert e.figures(replace(PAGE, room_c=27.0)).total_bar == pytest.approx(14.292, rel=1e-3)
    assert e.TABLE_FROM_C + (len(e.AMMONIA) - 1) * e.TABLE_STEP_C == e.ROOM_C[1] + e.STEP_K


def test_the_engine_refuses_what_makes_no_sense():
    bad = ({"hot_c": 59.0}, {"hot_c": math.nan}, {"room_c": 41.0}, {"cold_c": 9.0}, {"heat_w": 0.0}, {"share": 1.1})
    for change in bad:
        with pytest.raises(ValueError):
            replace(PAGE, **change)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * (abs(expected) or 1)
    assert [k for k, row in found.items() if row[3]] == ["limit", "reversible", "ammonia"]
    assert f"{found['limit'][1]:.4f}" == "2.5165"
    assert f"{found['small'][1]:.4f}" == "0.2013"
    assert f"{found['unit'][1]:.3f}" == "0.190"
    assert f"{found['pressure'][1]:.3f}" == "14.291"
    assert f"{found['ammonia'][1]:.1f}" == "80.2"


def test_the_checks_are_in_the_catalogue():
    keys = ["limit", "reversible", "small", "unit", "pressure", "ammonia"]
    assert [r.key for r in results("flamefridge")] == keys
