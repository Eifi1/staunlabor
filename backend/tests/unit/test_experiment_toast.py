"""The tumbling slice's engine against the physics and the experiments its page states.

Every figure in the page's sentences is asserted here: the start's 240 degrees and what makes them, the tables from which
the butter would be on top, the ten turning rates and the seventeen drops of Bacon, Heald and James, the pushes, the high
table, the small slice, toast's own friction; the energy where nothing rubs; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import toast_fall, toast_trials
from staunlabor.domain.experiments import tumbling_toast as engine

pytestmark = pytest.mark.unit

PAGE = engine.Toast()
#: Bacon, Heald and James's table I: the overhang, cm, the turning rate and its standard deviation, rad/s.
FILMED = (
    (0.10, 6.93, 0.26),
    (0.30, 8.80, 0.24),
    (0.55, 10.03, 0.34),
    (0.85, 10.90, 0.36),
    (1.10, 11.57, 0.37),
    (1.30, 12.2, 0.67),
    (1.60, 12.47, 0.62),
    (1.85, 12.57, 0.37),
    (2.10, 12.17, 0.31),
    (2.30, 12.43, 0.55),
)


def _turn(**change: float) -> float:
    return math.degrees(toast_fall(replace(PAGE, **change)).turn)


def _crossing(name: str, target: float, low: float, high: float, **change: float) -> float:
    """Where the turn passes ``target`` degrees as one setting goes from ``low`` to ``high``."""
    rising = _turn(**{name: high}, **change) > _turn(**{name: low}, **change)
    for _ in range(30):
        middle = (low + high) / 2
        if (_turn(**{name: middle}, **change) < target) == rising:
            low = middle
        else:
            high = middle
    return low


def test_nudged_off_a_76_cm_table_it_turns_240_degrees_and_lands_on_its_butter():
    assert (PAGE.overhang_cm, PAGE.height_cm, PAGE.length_cm, PAGE.thick_cm) == (0.5, 76.0, 10.2, 1.3)
    f = toast_fall(PAGE)
    last = f.moments[-1]
    assert f"{math.degrees(f.turn):.0f}" == "240"  # two thirds of a turn
    assert f.butter_down and not f.on_edge
    assert f"{math.degrees(f.slip_tilt or 0):.0f}" == "18"
    assert f"{math.degrees(last.tilt):.0f}" == "51"
    assert f"{last.spin:.1f}" == "9.5" and f"{last.spin / math.tau:.1f}" == "1.5"
    # In the air just over half a turn; with the 51 degrees on coming free, two thirds.
    in_air = math.degrees(f.turn - last.tilt)
    assert f"{in_air:.0f}" == "189" and 0.5 < in_air / 360 < 0.55 and f"{f.turn / math.tau:.2f}" == "0.67"
    assert f"{last.t:.2f}" == "0.18" and f"{f.fall_s:.2f}" == "0.35"


def test_from_1_to_2_9_m_the_same_slice_keeps_its_butter_on_top_and_from_3_m_no_longer():
    f = toast_fall(PAGE)
    assert f"{f.quarter_m:.2f} {f.three_m:.2f} {f.five_m:.2f}" == "0.11 0.98 2.93"
    for height, down in ((76, True), (97, True), (99, False), (100, False), (150, False), (290, False), (300, True)):
        assert toast_fall(replace(PAGE, height_cm=height)).butter_down is down, height
    assert f"{_turn(height_cm=150):.0f}" == "331"
    # A slice that hangs over by only a millimetre needs a table of 1.72 m.
    little = toast_fall(replace(PAGE, overhang_cm=0.1))
    assert f"{math.degrees(little.turn):.0f}" == "192" and f"{little.three_m:.2f}" == "1.72"


def test_a_slice_let_go_as_soon_as_it_slips_would_turn_more_slowly_as_matthews_has_it():
    f = toast_fall(PAGE)
    assert f.slip_spin is not None and f.slip_spin < f.moments[-1].spin / 1.5


def test_the_tables_it_names_are_those_from_which_it_lands_on_edge():
    for change in ({}, {"overhang_cm": 0.1}, {"push_m_s": 0.3}, {"thick_cm": 3.0}, {"length_cm": 6.0}):
        slab = replace(PAGE, **change)
        f = toast_fall(slab)
        for table, degrees in ((f.three_m, 270), (f.five_m, 450)):
            if 0.3 <= table <= 3.5:
                there = toast_fall(replace(slab, height_cm=100 * table))
                assert math.degrees(there.turn) == pytest.approx(degrees, abs=1e-6)
                assert there.on_edge


def test_the_model_turns_as_the_filmed_board_within_two_standard_deviations_and_5_percent():
    for out, rate, deviation in FILMED:
        ours = toast_fall(replace(PAGE, overhang_cm=out)).moments[-1].spin
        assert abs(ours - rate) < 2 * deviation, out
        assert abs(ours / rate - 1) <= 0.0505, out


def test_14_of_the_17_drops_come_out_as_seen_and_the_other_three_nearly_on_edge():
    trials = toast_trials()
    assert len(trials) == 17
    missed = [(out, math.degrees(turn)) for out, seen, turn in trials if (math.cos(turn) < 0) != seen]
    assert [out for out, _ in missed] == [0.81, 0.85, 2.80]
    assert all(264 < turn < 270 for _, turn in missed)
    assert all(abs(math.cos(math.radians(turn))) < math.sin(math.radians(engine.EDGE_DEG)) for _, turn in missed)


def test_between_0_9_and_2_7_cm_the_butter_stays_on_top_by_at_most_15_degrees():
    assert f"{_crossing('overhang_cm', 270, 0.1, 1.6):.1f}" == "0.9"
    assert f"{_crossing('overhang_cm', 270, 1.6, 4.9):.1f}" == "2.7"
    most = max(_turn(overhang_cm=out / 10) for out in range(1, 50))
    assert f"{most:.0f}" == "285"
    assert _turn(overhang_cm=0.1) > 90 and _turn(overhang_cm=4.9) > 90


def test_a_push_helps_only_from_0_93_m_s():
    assert f"{_crossing('push_m_s', 90, 0.3, 2):.2f}" == "0.93"
    for tenth in range(1, 19):
        assert toast_fall(replace(PAGE, push_m_s=tenth / 20)).butter_down, tenth
    flicked = toast_fall(replace(PAGE, push_m_s=1.6))
    assert not flicked.butter_down and not flicked.on_edge
    assert f"{math.degrees(flicked.turn):.0f}" == "51"
    # It slides all along, and is on the edge a sixth as long.
    assert flicked.slip_tilt is None and f"{flicked.moments[-1].t:.2f}" == "0.03"


def test_a_slice_of_6_cm_nearly_gets_round():
    assert f"{_turn(length_cm=6):.0f}" == "347"
    assert not toast_fall(replace(PAGE, length_cm=6)).butter_down


def test_toast_grips_harder_and_turns_faster():
    """Toast's own 0.62 at the edge, the sliding friction three quarters of it as the board's: on edge from 0.5 cm, on the
    butter from a millimetre."""
    toast = replace(PAGE, grip=0.62, slide=0.465)
    assert toast.slide / toast.grip == pytest.approx(PAGE.slide / PAGE.grip)
    assert f"{math.degrees(toast_fall(toast).turn):.0f}" == "267" and toast_fall(toast).on_edge
    little = toast_fall(replace(toast, overhang_cm=0.1))
    assert f"{math.degrees(little.turn):.0f}" == "212" and little.butter_down


def test_where_nothing_rubs_the_height_lost_is_all_in_the_motion():
    """``½(vx² + vy²) + ½k²ω² = g·drop`` for a push of naught, at every moment on the edge."""
    for thick in (0.0, 1.3):
        slab = engine.Toast(overhang_cm=1.0, thick_cm=thick, grip=0.0, slide=0.0)
        h, k2 = thick / 200, (0.051**2 + (thick / 200) ** 2) / 3
        for m in toast_fall(slab).moments:
            speed2 = (m.slide_m_s + h * m.spin) ** 2 + (m.out_m * m.spin) ** 2
            drop = h - engine.place(slab, m, 0.0).y
            assert speed2 / 2 + k2 * m.spin**2 / 2 == pytest.approx(engine.G0 * drop, abs=1e-9)


def test_while_the_edge_holds_a_thin_slab_turns_as_matthews_wrote():
    slab = engine.Toast(overhang_cm=1.0, thick_cm=0.0)
    f = toast_fall(slab)
    held = [m for m in f.moments if m.tilt <= (f.slip_tilt or 0)]
    assert len(held) > 50
    for m in held:
        assert m.out_m == 0.01 and m.slide_m_s == 0
        assert m.spin**2 == pytest.approx(6 * engine.G0 * 0.01 * math.sin(m.tilt) / (0.051**2 + 3e-4), abs=1e-7)


def test_a_place_moves_as_the_slab_does_where_it_comes_free():
    last = toast_fall(PAGE).moments[-2]
    here, soon = engine.place(PAGE, last, 0.0), engine.place(PAGE, last, 1e-6)
    h = PAGE.thick_cm / 200
    along, across = last.slide_m_s + h * last.spin, last.out_m * last.spin
    assert (soon.x - here.x) / 1e-6 == pytest.approx(
        along * math.cos(last.tilt) - across * math.sin(last.tilt), rel=1e-4
    )
    assert math.hypot(soon.x - here.x, soon.y - here.y) / 1e-6 == pytest.approx(math.hypot(along, across), rel=1e-4)


def test_every_corner_of_the_sliders_comes_free_and_lands():
    for out, push, height, length, thick, (grip, slide) in itertools.product(
        (0.1, 2.9), (0.0, 0.05, 2.0), (30, 350), (6, 20), (0, 3), ((0, 0), (0.32, 0.24), (1, 0), (1, 1))
    ):
        f = toast_fall(engine.Toast(out, push, height, length, thick, grip, slide))
        last = f.moments[-1]
        assert last.spin > 0 and last.tilt < math.pi / 2 and f.turn > last.tilt and f.fall_s > 0
        assert len(f.moments) < 1000


def test_the_engine_refuses_what_no_slice_can_do():
    for change, words in (
        ({"overhang_cm": 0.0}, "beyond the edge"),
        ({"push_m_s": 3.0}, "0 to 2 m/s"),
        ({"height_cm": math.nan}, "30 to 350"),
        ({"length_cm": 5.0}, "6 to 20"),
        ({"thick_cm": -1.0}, "0 to 3"),
        ({"grip": 1.5}, "0 to 1"),
        ({"slide": 0.5}, "0 to the static one"),
        ({"length_cm": 6.0, "overhang_cm": 3.0}, "half a slice"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("toast")}
    assert list(found) == ["slip", "rate", "smooth", "filmed_little", "filmed_more", "changes_sides"]
    for r in found.values():
        assert r.deviation <= r.tolerance and not r.derived, r.key
    assert f"{found['slip'].expected:.1f}" == "13.4"
    assert f"{found['rate'].expected:.2f}" == "6.85"
    assert f"{found['smooth'].measured:.4f}" == "0.7134"
    assert f"{found['filmed_little'].measured:.2f}" == "7.06"
    assert f"{found['filmed_more'].measured:.2f}" == "11.73"
    assert f"{found['changes_sides'].measured:.0f}" == "264"
