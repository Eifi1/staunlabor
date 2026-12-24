"""Ten violins, twice as loud (the page ``decibel``): how levels add, what the ear makes of
them by three people's rules, and every figure the page's texts state."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import cases
from staunlabor.domain.experiments import sound_level as p


def _at(players: int = 1, distance_m: float = 10.0, rule: p.Rule = "stevens") -> p.DecibelFigures:
    return p.figures(p.Players(players, distance_m, rule))


def test_one_violin_at_ten_metres_is_the_comparison():
    f = _at()
    assert f"{f.level_db:.1f}" == "58.0"
    assert (f.gain_db, f.more_db, f.loudness) == (0, 0, 1)
    # Meyer's 89 dB of sound power are the same 0.8 mW.
    assert f"{10 * math.log10(p.VIOLIN_W / p.QUIET_W_M2):.0f}" == "89"


def test_two_violins_are_three_decibels_and_a_quarter_louder_not_twice_as_loud():
    f = _at(2)
    assert f"{f.level_db:.1f}" == "61.0"
    assert f"{f.gain_db:.2f}" == "3.01"
    assert f"{f.loudness:.2f}" == "1.23"
    # By Warren's rule 1.4 times, by Poulton's 1.2: twice by none.
    assert f"{_at(2, rule='warren').loudness:.1f}" == "1.4"
    assert f"{_at(2, rule='poulton').loudness:.1f}" == "1.2"


def test_ten_are_twice_and_a_hundred_four_times_as_loud():
    assert _at(10).loudness == pytest.approx(2)
    assert _at(100).loudness == pytest.approx(4)
    assert f"{_at(10).level_db:.1f}" == "68.0"
    assert f"{_at(100).level_db:.1f}" == "78.0"


def test_the_rules_ask_for_four_ten_or_fourteen_violins():
    assert p.RULES == {"warren": 6.0, "stevens": 10.0, "poulton": 11.5}
    assert [f"{_at(rule=r).double_players:.1f}" for r in ("warren", "stevens", "poulton")] == ["4.0", "10.0", "14.1"]
    # And for half as loud, times the distance.
    assert [f"{_at(rule=r).half_distance:.1f}" for r in ("warren", "stevens", "poulton")] == ["2.0", "3.2", "3.8"]


def test_one_more_on_top_of_one_two_three_is_noticed_and_from_four_on_not():
    assert [f"{p.step_db(n):.1f}" for n in (1, 2, 3, 4, 10)] == ["3.0", "1.8", "1.2", "1.0", "0.4"]
    assert f"{p.step_db(4):.2f}" == "0.97"
    assert [_at(n).step_heard for n in (1, 2, 3, 4, 10, 100)] == [True, True, True, False, False, False]
    assert p.NOTICED_DB == 1
    # The eleventh brings ten per cent more power.
    assert pytest.approx(10 ** (p.step_db(10) / 10)) == 11 / 10


def test_twice_the_distance_takes_six_decibels_and_ten_players_make_up_for_three_times_as_far():
    assert f"{_at(distance_m=20).more_db:.2f}" == "-6.02"
    assert f"{_at(distance_m=20).loudness:.2f}" == "0.66"
    assert _at(10, 10 * math.sqrt(10)).more_db == pytest.approx(0)
    # By Warren's rule loudness goes as one over the distance, but for his rounding.
    assert _at(distance_m=20, rule="warren").loudness == pytest.approx(0.5, rel=0.003)


def test_two_sounds_exactly_in_step_would_give_six_decibels():
    assert f"{20 * math.log10(2):.0f}" == "6"


def test_a_room_keeps_a_trumpet_at_83_decibels_where_the_open_air_has_70():
    # Edinburgh's tutorial: 13 mW, 10 m, the echo P/A with A = 70 m².
    straight = 10 * math.log10(p.TRUMPET_W / (4 * math.pi * 10**2) / p.QUIET_W_M2)
    echo = 10 * math.log10(p.TRUMPET_W / p.ROOM_ABSORPTION_M2 / p.QUIET_W_M2)
    assert (f"{straight:.0f}", f"{echo:.0f}") == ("70", "83")
    walls = 2 * (20 * 10 + 20 * 5 + 10 * 5)
    assert walls * 0.1 == pytest.approx(p.ROOM_ABSORPTION_M2)


def test_the_violin_lies_between_wikipedias_softest_and_loudest():
    level = p.level_db(1, p.WIKIPEDIA_M)
    assert f"{level:.0f}" == "62"
    assert p.WIKIPEDIA_SOFT_DB == (43, 45)
    assert p.WIKIPEDIA_LOUD_DB == (73, 80)
    assert p.WIKIPEDIA_SOFT_DB[1] < level < p.WIKIPEDIA_LOUD_DB[0]


def test_suvas_words_are_quoted_with_their_numbers():
    assert (p.SUVA_AUDIENCE_DBA, p.SUVA_VIOLINIST_DBA, p.SUVA_PROTECTION_DBA) == (80, 90, 85)
    # Half the time for 3 dB more: the same energy, as two violins against one.
    assert round(p.gain_db(2)) == p.SUVA_HALF_TIME_DB


def test_the_page_stays_where_its_scale_and_the_sones_rule_hold():
    softest = p.level_db(p.PLAYERS[0], p.DISTANCE_M[1])
    loudest = p.level_db(p.PLAYERS[1], p.DISTANCE_M[0])
    assert (f"{softest:.0f}", f"{loudest:.0f}") == ("44", "98")
    # The drawing's scale runs from 40 to 100 dB, the sone's rule from 40.
    assert 40 < softest < loudest < 100


@pytest.mark.parametrize(
    "wrong",
    [
        {"players": 0},
        {"players": 101},
        {"players": 2.5},
        {"distance_m": 0.9},
        {"distance_m": 51.0},
        {"distance_m": math.nan},
        {"rule": "loud"},
    ],
)
def test_it_refuses_what_is_out_of_bounds(wrong):
    with pytest.raises(ValueError):
        p.Players(**wrong)


def test_the_checks_hold():
    found = {case.key: (case.expected(), case.measured(), case.tolerance) for case in cases("decibel")}
    assert len(found) == 6
    for key, (expected, measured, tolerance) in found.items():
        assert abs(measured - expected) <= tolerance * abs(expected), key
    assert f"{found['one'][0]:.2f}" == "58.04"
    assert f"{found['eleventh'][0]:.2f}" == "0.41"
