"""The stadium wave's engine against what its page states.

Every figure of the page's sentences is asserted here: 400 seats by 20 rows, 8000 people; 20 seats a second, 12 m/s,
a lap in 20 s, a band 20 seats wide, 400 people up; 15 people start it and 14 do not, 29 where both sides count the
same, 26 with the 2002 paper's threshold and weights; two waves at 15 seats a second that put each other out after
some 15 s; nobody ready again before 3.2 s; without a rest most of the stadium stands at once; a rest of 30 s stops
the wave; a straight band without a rest, which stays one band at the page's attention and not at an even one; the
measured waves as the two papers have them; the shares of the weights; the front's law against runs; the refusals; and the checks' figures.
"""

from __future__ import annotations

import json
import math
from functools import lru_cache
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import excitable_wave as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
EVEN = engine.Setup(side_pct=0)

#: Farkas, Helbing and Vicsek 2002 (arXiv cond-mat/0210073): the waves on videos, the stadiums' people, "above 50.000", the speed
#: in m/s and in seats a second, the width in metres, and how many set one off, "not more than a few dozens".
WAVES_2002 = {
    "waves": 14,
    "people": 50_000,
    "m_s": 12,
    "seats_s": 20,
    "width_m": (6, 12),
    "starters": "ein paar Dutzend",
}
#: Farkas and Vicsek 2006 (arXiv physics/0601181): the videos, and the waves clockwise and the other way.
VIDEOS_2006 = {"videos": 15, "clockwise": 7, "other": 8}


def words(key: str) -> str:
    """A paragraph of the page in German, its hard spaces made plain."""
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/stadiumwave/de-CH.json"
    part = json.loads(path.read_text(encoding="utf8"))["experiments"]["stadiumwave"]
    for step in key.split("."):
        part = part[step]
    return part.replace("\u00a0", " ")


@lru_cache(maxsize=16)
def after(setup: engine.Setup, seconds: float) -> engine.Run:
    c = engine.crowd(setup)
    run = engine.begin(c)
    for _ in range(round(10 * seconds)):
        run = engine.advance(c, run)
    return run


def ends(setup: engine.Setup, longest_s: float = 60) -> engine.Run:
    """The run up to the moment nobody is up any more."""
    c = engine.crowd(setup)
    run = engine.begin(c)
    while not engine.over(c, run):
        assert run.step < 10 * longest_s, "still running"
        run = engine.advance(c, run)
    return run


def standing(run: engine.Run, wait: int = 1) -> list[int]:
    """The middle row's seats that are up."""
    row = run.state[engine.MIDDLE * engine.SEATS : (engine.MIDDLE + 1) * engine.SEATS]
    return [seat for seat, own in enumerate(row) if wait < own <= wait + engine.UP_STEPS]


def test_the_page_starts_with_30_people_in_a_ring_of_8000():
    assert (engine.SEATS, engine.ROWS) == (400, 20) and engine.SEATS * engine.ROWS == 8000
    assert pytest.approx(240) == engine.SEATS * engine.SEAT_M
    assert (PAGE.group, PAGE.threshold_pct, PAGE.side_pct, PAGE.reaction_s, PAGE.rest_s) == (30, 23, 90, 0.2, 2)
    assert engine.UP_STEPS * engine.STEP_S == 1
    run = after(PAGE, 0)
    assert run.up == 30 and run.step == 0 and run.spread <= 3


def test_the_wave_runs_at_20_seats_a_second_12_m_s_and_is_round_in_20_s():
    f = engine.figures(PAGE)
    assert (f.reach_cw, f.reach_ccw) == (4, 0)
    assert f.seats_s == pytest.approx(20) and f.speed_m_s == pytest.approx(12) and f.lap_s == pytest.approx(20)
    assert f.width_seats == pytest.approx(20) and f.width_seats * engine.SEAT_M == pytest.approx(12)
    assert f.round_s == pytest.approx(3.2)
    # The run keeps it: the band is 20 seats wide, 400 people stand, and it moves on by 20 seats a second.
    early, late = after(PAGE, 8), after(PAGE, 9)
    assert early.up == late.up == 400 and len(standing(early)) == 20
    assert [seat + 20 for seat in standing(early)] == standing(late)
    # Twice round after 40 s, and as strong as ever.
    assert after(PAGE, 45).up == 400


def test_nobody_leaves_the_seat_each_stands_up_once_a_lap():
    times = [step for step, seat in after(PAGE, 45).rises if seat == 300]
    assert len(times) == 2 and times[1] - times[0] == 200


def test_15_people_start_it_and_14_do_not():
    assert engine.figures(PAGE).smallest == 15
    assert engine.smallest_group(engine.Setup(side_pct=-90)) == 15
    few = ends(engine.Setup(group=14))
    # Nobody joins the fourteen.
    assert few.step == 10 and few.spread == 2
    assert after(engine.Setup(group=15), 10).up == 400
    # Both sides alike: 29. More easily carried along, 15 percent: fewer; 30 percent: more.
    assert engine.smallest_group(EVEN) == 29
    assert engine.smallest_group(engine.Setup(threshold_pct=16)) == 9
    assert engine.smallest_group(engine.Setup(threshold_pct=30)) == 24
    assert engine.smallest_group(engine.Setup(threshold_pct=45, side_pct=0)) is None
    # The 2002 paper's threshold 0.25 and the other side counting half: a couple of dozen.
    assert engine.smallest_group(engine.Setup(threshold_pct=25, side_pct=50)) == 26


@pytest.mark.parametrize(("threshold", "side"), [(23, 90), (23, 0), (30, 60)])
def test_a_larger_group_never_does_worse(threshold: float, side: float):
    least = engine.smallest_group(engine.Setup(threshold_pct=threshold, side_pct=side))
    assert least is not None
    for group in (least - 1, least, least + 1, 80):
        run = after(engine.Setup(group, threshold, side), 9)
        assert (run.spread >= engine.CAUGHT_SEATS) == (group >= least), group


def test_with_even_attention_two_waves_run_apart_and_put_each_other_out():
    f = engine.figures(EVEN)
    assert f.reach_cw == f.reach_ccw == 3 and f.seats_s == pytest.approx(15) and f.speed_m_s == pytest.approx(9)
    assert f"{f.lap_s:.1f}" == "26.7"
    seats = standing(after(EVEN, 8))
    # Mirror images on either side of seat 200, 15 seats wide each.
    assert len(seats) == 30 and sorted(400 - seat for seat in seats) == seats
    end = ends(EVEN)
    assert f"{end.step / 10:.0f}" == "15" and end.spread == 200


def test_a_half_sided_attention_can_still_give_two_and_a_strong_one_gives_one():
    seats = standing(after(engine.Setup(side_pct=50), 8))
    assert min(seats) < 170 and max(seats) > 230
    seats = standing(after(engine.Setup(side_pct=60), 8))
    assert min(seats) > 230


def test_the_left_hand_neighbour_favoured_sends_it_the_other_way():
    f = engine.figures(engine.Setup(side_pct=-90))
    assert (f.reach_cw, f.reach_ccw) == (0, 4)
    there, back = standing(after(PAGE, 5)), standing(after(engine.Setup(side_pct=-90), 5))
    assert sorted((400 - seat) % 400 for seat in back) == there


def test_without_a_rest_most_of_the_stadium_stands_at_once_and_it_never_ends():
    run = after(engine.Setup(rest_s=0), 20)
    assert f"{run.up / 8000:.1f}" == "0.8"
    # Half a second of rest is enough with the page's one-sided attention, not with an even one; a second is.
    assert after(engine.Setup(rest_s=0.5), 20).up == 400
    assert after(engine.Setup(rest_s=0.5, side_pct=0), 12).up > 0.5 * 8000
    assert ends(engine.Setup(rest_s=1, side_pct=0)).step < 160


def straight_band(setup: engine.Setup) -> engine.Run:
    """A finished clockwise wave, its front at seat 200 in every row, with nobody resting behind it."""
    c = engine.crowd(setup)
    seats_a_step = engine.reach(c, 1) / (c.wait + 1)
    state = [0] * (engine.ROWS * engine.SEATS)
    for row in range(engine.ROWS):
        for back in range(round(seats_a_step * engine.UP_STEPS)):
            state[row * engine.SEATS + 200 - back] = c.wait + 1 + math.floor(back / seats_a_step)
    busy = [place for place, own in enumerate(state) if own]
    pull = [0] * len(state)
    for place in busy:
        row, seat = divmod(place, engine.SEATS)
        for dx, dy, weight in c.weights:
            if 0 <= row + dy < engine.ROWS:
                pull[(row + dy) * engine.SEATS + (seat + dx) % engine.SEATS] += weight
    return engine.Run(0, state, pull, busy, len(busy), [], 0)


def test_a_running_wave_needs_the_rest_behind_it_only_where_both_sides_count_alike():
    up = {}
    for side in (90, 0):
        setup = engine.Setup(rest_s=0, side_pct=side)
        c, run = engine.crowd(setup), straight_band(setup)
        up[side] = []
        for step in range(1, 141):
            run = engine.advance(c, run)
            if step % 20 == 0:
                up[side].append(run.up)
    # At the page's 90 percent the pull behind stays under the threshold: one band, as with a rest.
    assert up[90] == [400] * 7
    # Both sides alike, it pulls up those behind it again and again.
    assert up[0][0] > 1000 and up[0][-1] > 6000
    assert "Bei 90 % Einseitigkeit reicht er hinter der Welle ohnehin nicht" in words("sweet.why")


def test_without_a_rest_the_waves_set_off_from_the_start_one_after_another():
    times = [step for step, seat in after(engine.Setup(rest_s=0), 10).rises if seat == 205]
    assert len(times) >= 8 and {b - a for a, b in pairwise(times)} == {12}


def test_the_measured_waves_are_told_as_the_two_papers_have_them():
    told, m, v = words("model.nature"), WAVES_2002, VIDEOS_2006
    assert v["clockwise"] + v["other"] == v["videos"]
    assert f"{m['waves']} Wellen" in told and f"über {m['people']:,} Leuten".replace(",", " ") in told
    assert f"rund {m['m_s']} m/s oder {m['seats_s']} Plätze pro Sekunde" in told
    assert "{} bis {} m breit".format(*m["width_m"]) in told and f"höchstens {m['starters']} Leuten" in told
    assert f"in {v['videos']} Aufnahmen {v['clockwise']} so herum und {v['other']} andersherum" in told


def test_a_rest_longer_than_the_lap_stops_the_wave_at_its_start():
    end = ends(engine.Setup(rest_s=30))
    assert f"{end.step / 10:.0f}" == "21" and end.spread == 200
    assert engine.figures(engine.Setup(rest_s=30)).round_s == pytest.approx(31.2)
    # Ready a moment late, the start only holds it up: 19 s of rest and it goes on, a little slower a lap.
    assert after(engine.Setup(rest_s=19), 30).up == 400


def test_the_shares_of_the_weights_are_the_sums_of_the_paper_s_formula():
    """Summed here in plain floats; the engine's weights are whole millionths."""
    for side, way in ((0, 1), (90, 1), (90, -1), (-50, 1)):
        delta, sign = abs(side) / 200, -1 if side < 0 else 1
        near = [(x, y) for x in range(-9, 10) for y in range(-9, 10) if 0 < x * x + y * y <= 81]
        weight = {
            (x, y): math.exp(-math.hypot(x, y) / 3) * (1 - delta + delta * sign * x / math.hypot(x, y)) for x, y in near
        }
        c = engine.crowd(engine.Setup(side_pct=side))
        for k in range(1, 6):
            want = sum(w for (x, _), w in weight.items() if way * x >= k) / sum(weight.values())
            assert engine.share(c, k, way) == pytest.approx(want, abs=1e-5)
    c = engine.crowd(EVEN)
    assert [f"{100 * engine.share(c, k, 1):.0f}" for k in (1, 2, 3, 4)] == ["45", "33", "24", "16"]
    c = engine.crowd(PAGE)
    assert [f"{100 * engine.share(c, k, 1):.0f}" for k in (4, 5)] == ["28", "18"]
    assert f"{100 * engine.share(c, 1, -1):.0f}" == "19"


@pytest.mark.parametrize(
    ("setup", "seats_s"),
    [
        (engine.Setup(threshold_pct=30, group=80), 15),
        (engine.Setup(threshold_pct=10, group=80), 30),
        (engine.Setup(side_pct=100, threshold_pct=45, group=80), 10),
        (engine.Setup(reaction_s=0.1), 40),
        (engine.Setup(reaction_s=0.4), 10),
    ],
)
def test_the_front_runs_as_many_seats_a_reaction_as_feel_enough(setup: engine.Setup, seats_s: float):
    assert engine.figures(setup).seats_s == pytest.approx(seats_s)
    run = after(setup, 14)
    first: dict[int, int] = {}
    for step, seat in run.rises:
        first.setdefault(seat, step)
    assert 60 / ((first[300] - first[240]) / 10) == pytest.approx(seats_s)


def test_the_sums_of_the_weights_stay_exact():
    run = ends(EVEN)
    assert run.up == 0 and not any(run.pull)
    # What has died stays dead.
    c = engine.crowd(EVEN)
    for _ in range(5):
        run = engine.advance(c, run)
    assert run.up == 0 and engine.over(c, run)


def test_the_engine_refuses_what_no_crowd_can_be():
    for change in ({"group": 0}, {"threshold_pct": 5}, {"side_pct": 120}, {"reaction_s": math.nan}, {"rest_s": -1}):
        with pytest.raises(ValueError, match="is between"):
            engine.Setup(**change)
    with pytest.raises(ValueError, match="whole number"):
        engine.Setup(group=2.5)  # type: ignore[arg-type]


def test_the_six_checks_hold_and_say_what_their_words_state():
    found = {r.key: r for r in results("stadiumwave")}
    assert list(found) == ["pace", "width", "even", "again", "stopped", "meeting"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, True, True, False, True]
    assert [r.expected for r in found.values()] == pytest.approx([20, 15, 15, 20, 0, 1])
    assert found["width"].measured == 20
