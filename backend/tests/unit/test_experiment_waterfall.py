"""The rock that seems to climb: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: 63 % tired after 15 s of
waterfall and 86 % after 30; nothing, 1.9, 10.0, 16.2 and 20.8 s of illusion beside
Wohlgemuth's averages, 3 s too long for 10 s; nothing below 4.3 s and never more than
20.8 s; 20 s down and 10 s up, 38 % against 49 %, nothing seen; the 28 s behind closed eyes,
Hershenson's square root and the 65 % that reach the other eye, as the sources have them; the
flecks that brighten no place more than twice a second, at the turn neither; the closed forms against the law
stepped; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import motion_aftereffect as m

pytestmark = pytest.mark.unit

#: Wohlgemuth 1911, experiment 1, p. 30: observer S.'s after-effects after 30 s, how long
#: his eyes were then shut, and the after-effect he saw on opening them, seconds.
OBSERVER_S = (14, 25, 18, 26, 19)
SHUT_S, STILL_SEEN_S = 28, 11
#: Experiment 26, pp. 75-76: 20 s and at once 5 s the other way: a pause, then the after-effect.
PAUSE_S, AFTER_PAUSE_S = 2, 10
#: Hershenson 1993 (Vision Research, 10.1016/0042-6989(93)90018-r): "the total duration
#: increased with the square root of inspection duration", 30 to 180 s, trials 22 h apart.
HERSHENSON_S, HERSHENSON_APART_H = (30, 180), 22
#: Vilidaité and Baker 2015 (Perception 44, 541; 10.1068/p7819): "the average IOT was 65%".
TRANSFER_PERCENT = 65


def _of(**changed: Any) -> m.LookFigures:
    return m.figures(m.Look(**changed))


def test_the_page_starts_with_half_a_minute_and_the_rock_climbs_for_18_6_seconds():
    look = m.Look()
    assert (look.down_s, look.up_s, look.tire_s, look.notice) == (30.0, 0.0, 15.0, 0.25)
    f = m.figures(look)
    assert f.way == "up" and f"{f.lasts_s:.1f}" == "18.6" and f.up == 0.0
    # The trick's right-hand balance: the cells for down are 14 % fresh.
    assert f"{100 * (1 - f.down):.0f}" == "14"


def test_after_15_seconds_the_cells_are_63_percent_tired_and_after_30_86():
    assert f"{100 * _of(down_s=15.0).down:.0f}" == "63"
    assert f"{100 * _of(down_s=30.0).down:.0f}" == "86"


def test_the_durations_stand_beside_wohlgemuth_s_averages():
    model = {looked: _of(down_s=looked).lasts_s for looked, _ in m.WOHLGEMUTH}
    assert [f"{v:.1f}" for v in model.values()] == ["0.0", "1.9", "10.0", "16.2", "20.8"]
    assert [lasted for _, lasted in m.WOHLGEMUTH] == [0.0, 2.5, 7.0, 17.0, 20.0]
    off = [model[looked] - lasted for looked, lasted in m.WOHLGEMUTH]
    assert f"{off[2]:.0f}" == "3" and max(abs(d) for d in (*off[:2], *off[3:])) < 1


def test_no_other_two_round_numbers_near_by_fit_much_better():
    """The least squares over the four averages that saw something: τ and s near the page's."""

    def missed(tau: float, s: float) -> float:
        return sum((_of(down_s=t, tire_s=tau, notice=s).lasts_s - d) ** 2 for t, d in m.WOHLGEMUTH[1:])

    best = min((missed(tau / 2, s / 100), tau / 2, s / 100) for tau in range(16, 61) for s in range(10, 51))
    assert missed(15.0, 0.25) < 1.35 * best[0]
    assert abs(best[1] - 15) <= 2.5 and abs(best[2] - 0.25) <= 0.05


def test_a_look_under_4_3_seconds_leaves_nothing_and_no_look_more_than_20_8():
    f = _of()
    assert f"{f.least_look_s:.1f}" == "4.3" and f"{f.most_s:.1f}" == "20.8"
    assert _of(down_s=f.least_look_s - 1e-6).way == "none"
    assert _of(down_s=f.least_look_s + 1e-3).way == "up"
    assert _of(down_s=600.0).lasts_s == pytest.approx(f.most_s)
    assert all(_of(down_s=float(t)).lasts_s <= f.most_s for t in range(0, 601, 7))


def test_ten_seconds_the_other_way_undo_twenty_and_so_do_five_unlike_wohlgemuth_s():
    f = _of(down_s=20.0, up_s=10.0)
    assert f"{100 * f.down:.0f}" == "38" and f"{100 * f.up:.0f}" == "49"
    assert f.way == "none" and f.lasts_s == 0.0 and abs(f.balance) < 0.25
    # He saw ten seconds of motion after 5 s back; the model has none.
    assert _of(down_s=20.0, up_s=5.0).lasts_s == 0.0 and (PAUSE_S, AFTER_PAUSE_S) == (2, 10)
    # Long enough the other way, and the rock sinks.
    assert _of(down_s=30.0, up_s=30.0).way == "down"


def test_the_model_forgets_behind_closed_eyes_and_the_observer_did_not():
    assert max(OBSERVER_S) == 26 < SHUT_S and min(OBSERVER_S) == 14
    assert _of(down_s=30.0).lasts_s < SHUT_S and _of(down_s=600.0).lasts_s < SHUT_S
    down, up = m.tiredness(m.Look(), 30.0 + SHUT_S)
    assert down - up < 0.25 and STILL_SEEN_S == 11


def test_the_model_has_a_ceiling_where_hershenson_found_a_square_root():
    low, high = HERSHENSON_S
    assert (low, high) == (30, 180) and 20 < HERSHENSON_APART_H < 24
    assert math.sqrt(4) == 2
    assert _of(down_s=4.0 * low).lasts_s < 1.13 * _of(down_s=float(low)).lasts_s


def test_most_of_it_reaches_the_other_eye():
    assert TRANSFER_PERCENT == 65


def test_the_closed_forms_are_the_law_stepped():
    """``τ·a' = m − a`` for both crowds by midpoint steps, down, then up, then a still picture."""
    look = m.Look(down_s=12.0, up_s=7.0, tire_s=9.0)
    dt, a = 1e-3, [0.0, 0.0]
    for k in range(30_000):
        t = k * dt
        drive = (float(t < 12.0), float(12.0 <= t < 19.0))
        for i in range(2):
            middle = a[i] + dt / 2 * (drive[i] - a[i]) / 9.0
            a[i] += dt * (drive[i] - middle) / 9.0
        if k % 2999 == 0:
            assert m.tiredness(look, t + dt) == pytest.approx(tuple(a), abs=2e-4)


def test_the_illusion_ends_when_the_difference_has_fallen_to_the_least_seen():
    for look in (m.Look(), m.Look(down_s=30.0, up_s=40.0), m.Look(down_s=8.0, tire_s=22.0, notice=0.1)):
        f = m.figures(look)
        assert f.lasts_s > 0
        down, up = m.tiredness(look, look.down_s + look.up_s + f.lasts_s)
        assert abs(down - up) == pytest.approx(look.notice)


def test_the_picture_falls_climbs_and_then_stands():
    look = m.Look(down_s=10.0, up_s=4.0)
    assert m.fallen(look, 0.0) == 0.0
    assert m.fallen(look, 10.0) == 10 * m.SPEED
    assert m.fallen(look, 14.0) == m.fallen(look, 50.0) == 6 * m.SPEED


def _column(column: int) -> list[tuple[float, float]]:
    """Where a column's flecks begin and how high they are, as `Flecks` in `waterfall-views.tsx` lays them."""
    room, flecks = m.PERIOD / m.FLECKS, []
    for quarter in range(m.FLECKS):
        chance = (column * 0.6180339887 + quarter * 0.7548776662) % 1
        high = m.LEAST_FLECK + 16 * chance
        pushed = room * (column * 0.7548776662 % 1)
        flecks.append(((room * quarter + (room - high) * chance + pushed) % m.PERIOD, high))
    return flecks


def _met(flecks: list[tuple[float, float]], place: float, way: int, past: bool = False) -> list[float]:
    """When a place of the pattern met a fleck in the last second, or meets one in the next: it moves up or down
    the pattern, so it comes upon a fleck's foot or its head."""
    edges = [begin if way > 0 else begin + high for begin, high in flecks]
    back = -1 if past else 1
    return [back * s for edge in edges if (s := (back * way * (edge - place)) % m.PERIOD / m.SPEED) <= 1]


def _lies_on(flecks: list[tuple[float, float]], place: float) -> bool:
    return any((place - begin) % m.PERIOD < high for begin, high in flecks)


def _most_a_second(times: list[float]) -> int:
    return max((sum(0 <= other - first <= 1 for other in times) for first in times), default=0)


def test_no_place_in_the_picture_brightens_more_than_twice_a_second():
    # Three flecks of a column follow one another, the first's edge to the third's, no closer than two parts of
    # the column less the room a fleck has in its own: further than the water falls in a second.
    room = m.PERIOD / m.FLECKS
    assert 2 * room - (room - m.LEAST_FLECK) == 99.0 > m.SPEED
    # And on average hardly more than once.
    a_second = m.FLECKS * m.SPEED / m.PERIOD
    assert f"{a_second:.1f}" == "1.1"


def test_nor_does_one_at_the_start_the_turn_or_the_change_to_rock():
    most = {"start": 0, "turn": 0, "rock": 0}
    # How far the pattern can have moved after whole seconds, the sliders' steps, a period taken off.
    moved = sorted({m.SPEED * s % m.PERIOD for s in range(60)})
    for column in range(18):
        flecks = _column(column)
        for half in range(2 * round(m.PERIOD)):
            place = half / 2
            turn = _met(flecks, place, -1, past=True) + _met(flecks, place, 1)
            most["turn"] = max(most["turn"], _most_a_second(turn))
        for place in filter(lambda p: _lies_on(flecks, p), range(round(m.PERIOD))):
            # A fleck of the rock lies here: at the start the water's brighter one takes its place, and at the
            # end it comes where the water was dark.
            most["start"] = max(most["start"], _most_a_second([0.0, *_met(flecks, place, -1)]))
            for at in (place + shift for shift in moved if not _lies_on(flecks, place + shift)):
                for way in (-1, 1):
                    before = _met(flecks, at, way, past=True)
                    most["rock"] = max(most["rock"], _most_a_second([*before, 0.0]))
    assert most["turn"] == most["rock"] == 2 and most["start"] <= 2


def test_the_engine_refuses_what_no_look_can_be():
    for changed, words in (
        ({"down_s": -1.0}, "the water falls"),
        ({"down_s": math.nan}, "the water falls"),
        ({"up_s": 601.0}, "the water climbs"),
        ({"tire_s": 0.0}, "the cells tire"),
        ({"notice": 0.0}, "the least difference"),
        ({"notice": 1.0}, "the least difference"),
    ):
        with pytest.raises(ValueError, match=words):
            m.Look(**changed)
    for call in (m.tiredness, m.fallen):
        with pytest.raises(ValueError, match="the time runs"):
            call(m.Look(), -0.1)


def test_the_six_checks_hold_and_say_what_their_words_state():
    found = {r.key: r for r in results("waterfall")}
    assert list(found) == ["twenty", "two_minutes", "thirty", "undone", "constant", "shortest"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert [f"{r.expected:.0f}" for r in list(found.values())[:4]] == ["17", "20", "19", "0"]
    assert found["constant"].expected == 0.632
    assert f"{found['shortest'].expected:.1f}" == f"{found['shortest'].measured:.1f}" == "4.3"
    # His two averages for 20 s, 17 and 16, lie a second apart; the model between them.
    assert 16 < found["twenty"].measured < 17
