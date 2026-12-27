"""The picture in pieces (``packet_routing.py``, the page ``packets``): the net, the losses, the sender's window and every
figure the page's texts state."""

from __future__ import annotations

import json
from collections import Counter
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import packet_routing as engine
from staunlabor.domain.experiments.packet_routing import Setup, advance, begin, finished, odds, toggle

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/packets"
PAGE = Setup()
CLEAN = replace(PAGE, loss_percent=0.0)


def sent_through(setup: Setup, cut: tuple[int, ...] = (), until: int = 60_000) -> engine.Transfer:
    state = begin(setup, cut)
    advance(state, until)
    return state


def ways_from_a(setup: Setup) -> Counter[int]:
    """How many sendings each router after A got."""
    state, ways = begin(setup), {}
    while not finished(state):
        advance(state, 1)
        ways |= {f.order: f.end for f in state.flights if not f.answer and f.start == 1}
    return Counter(ways.values())


def test_the_start_sends_the_picture_in_093_s_with_150_sendings_on_both_ways():
    state = sent_through(PAGE)
    assert state.whole_ms == 932
    assert (state.sent, state.twice) == (150, 0)
    assert Counter(loss.cause for loss in state.losses) == {"chance": 4, "router": 2}
    assert ways_from_a(PAGE) == {2: 90, 3: 58}


def test_one_piece_at_a_time_takes_715_s_and_675_without_loss():
    assert sent_through(replace(PAGE, most=1)).whole_ms == 7150
    assert sent_through(replace(CLEAN, most=1)).whole_ms == 6750


def test_a_piece_and_its_answer_take_47_ms_over_the_upper_way():
    state = begin(replace(CLEAN, most=1))
    advance(state, 28)
    assert not any(state.arrived)
    advance(state, 1)
    assert state.arrived[0]
    advance(state, 17)
    assert not state.answered[0]
    advance(state, 1)
    assert state.answered[0]
    assert state.time == 47


def test_an_inner_line_takes_3_ms_for_1500_bytes_at_4_mbit_s():
    inner = engine.LINES[1:-1]
    assert {send for *_, send in inner} == {1500 * 8 / 4e6 * 1000}
    assert {way for _, _, way, _ in inner} == {3, 4, 5, 6}


def test_without_chance_the_window_outgrows_the_net_and_routers_lose_pieces():
    state = sent_through(CLEAN)
    assert (state.whole_ms, state.sent) == (501, 157)
    assert {loss.cause for loss in state.losses} == {"router"}
    # With 16 at once nothing gets lost at all, and no piece goes twice.
    calm = sent_through(replace(CLEAN, most=16))
    assert (calm.whole_ms, calm.sent, len(calm.losses)) == (593, 144, 0)


def test_the_window_doubles_from_round_to_round():
    state = begin(CLEAN)
    sizes = []
    for ms in (46, 47, 47, 47, 43):
        advance(state, ms)
        sizes.append(state.window)
    assert sizes == [1, 2, 4, 8, 16]


def test_above_the_threshold_the_window_grows_by_about_one_a_round():
    state = begin(PAGE)
    while state.mended == 0:
        advance(state, 1)
    first = state.window
    assert first == state.threshold == 15.5
    while state.window == first:
        advance(state, 1)
    assert state.window == first + 1 / first


def test_one_window_falls_once_however_many_of_its_pieces_are_lost():
    state = sent_through(CLEAN)
    sizes = [size for _, size in state.history]
    falls = [b for a, b in pairwise(sizes) if b < a]
    assert len(state.losses) == 13
    assert len(falls) == 2


@pytest.mark.parametrize("most", [1, 5, 20])
def test_the_window_never_passes_what_the_reader_allows(most: int):
    state = begin(replace(PAGE, most=most))
    while not finished(state):
        advance(state, 1)
        assert len(state.under_way) <= most
    assert max(size for _, size in state.history) <= most


def test_with_both_ways_cut_the_sender_waits_twice_as_long_every_time():
    state = sent_through(PAGE, (1, 2), 2_000)
    assert [ms for ms, _ in state.history] == [0, 100, 300, 700, 1500]
    assert state.sent == 5
    assert not any(state.arrived)
    assert {loss.cause for loss in state.losses} == {"router"}


@pytest.mark.parametrize("line", range(1, 9))
def test_any_one_line_may_be_cut_on_the_way_and_the_picture_still_becomes_whole(line: int):
    state = begin(PAGE)
    advance(state, 200)
    toggle(state, line)
    advance(state, 60_000)
    assert finished(state)
    assert all(state.arrived)


def test_a_cut_takes_what_is_on_the_line_and_what_waits_for_it():
    state = begin(CLEAN)
    advance(state, 260)
    on_it = [f for f in state.flights if {f.start, f.end} == {1, 2}]
    assert any(f.enters > state.time for f in on_it)
    toggle(state, 1)
    assert sum(loss.cause == "cut" for loss in state.losses) == sum(not f.answer for f in on_it) > 0
    assert not any({f.start, f.end} == {1, 2} for f in state.flights)
    toggle(state, 1)
    advance(state, 60_000)
    assert finished(state)


def test_a_piece_whose_answer_was_lost_comes_twice_and_is_kept_once():
    state = begin(CLEAN)
    advance(state, 30)
    assert state.arrived[0]
    # The first answer is on its way back between F and D.
    advance(state, 3)
    toggle(state, 7)
    advance(state, 60_000)
    assert state.twice == 1
    assert state.sent == 144 + 1 + sum(loss.cause == "router" for loss in state.losses)


def test_pieces_overtake_one_another():
    state = begin(CLEAN)
    came: list[int] = []
    while not finished(state):
        before = list(state.arrived)
        advance(state, 1)
        came += [i for i in range(144) if state.arrived[i] and not before[i]]
    assert sorted(came) == list(range(144)) != came


@pytest.mark.parametrize("loss", [2.0, 10.0, 20.0])
def test_as_many_pieces_get_lost_by_chance_as_set(loss: float):
    runs = [sent_through(Setup(loss_percent=loss, most=8, seed=seed)) for seed in range(60)]
    assert all(all(run.arrived) for run in runs)
    lost = sum(x.cause == "chance" for run in runs for x in run.losses)
    assert lost / sum(run.sent for run in runs) == pytest.approx(loss / 100, rel=0.15)


def test_the_numbers_save_most_of_the_work():
    page = odds(PAGE)
    assert page.in_pieces == pytest.approx(146.94, abs=0.005)
    assert page.as_whole == pytest.approx(2641, abs=0.5)
    assert 100 * page.whole_chance == pytest.approx(5.5, abs=0.05)
    assert 18.3 < page.as_whole / 144 < 18.4
    none = odds(CLEAN)
    assert (none.in_pieces, none.whole_chance, none.as_whole) == (144, 1, 144)


def test_the_texts_state_the_engines_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["packets"]
    plain = {key: text.replace("\u00a0", " ") for key, text in (words["model"] | words["sweet"]).items()}
    state = sent_through(PAGE)
    up, down = ways_from_a(PAGE)[2], ways_from_a(PAGE)[3]
    assert f"{state.whole_ms / 1000:.2f} s ganz, mit {state.sent} Sendungen" in plain["numbers"]
    assert f"{up} Stücke den oberen Weg und {down} den unteren" in plain["numbers"]
    assert f"{sent_through(replace(PAGE, most=1)).whole_ms / 1000:.2f} s" in plain["numbers"]
    assert f"{100 * odds(PAGE).whole_chance:.1f} von 100" in plain["caption"]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"loss_percent": 20.5}, "0 to 20 percent"),
        ({"loss_percent": float("nan")}, "0 to 20 percent"),
        ({"most": 0}, "1 to 64 whole"),
        ({"most": 1.5}, "1 to 64 whole"),
        ({"seed": -1}, "whole number"),
    ],
)
def test_a_setting_outside_the_bounds_is_refused(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_only_inner_lines_can_be_cut():
    with pytest.raises(ValueError, match="inner lines"):
        begin(PAGE, (0,))
    with pytest.raises(ValueError, match="inner lines"):
        toggle(begin(PAGE), 9)


def test_every_check_case_holds():
    checked = results("packets")
    assert len(checked) == 6
    for case in checked:
        assert case.deviation <= case.tolerance, case.key
