"""The engine of two switches and one lamp: every figure the page's prose states, and the followed wire
held to the rule of even and odd, which it does not use."""

from __future__ import annotations

from itertools import product

import pytest

from staunlabor.domain.checks.staircaseswitch import CASES
from staunlabor.domain.experiments import two_way_switching as e

COUNTS = range(e.FEWEST, e.MOST + 1)


def _every(wiring: e.Wiring, count: int) -> list[e.Setup]:
    return [e.Setup(wiring, count, down) for down in range(2**count)]


def test_the_page_opens_dark_with_one_of_two_switches_down():
    f = e.figures(e.Setup())
    assert (e.Setup(), f.lit, f.down) == (e.Setup("stairs", 2, 0b01), False, 1)
    assert all(e.lit(e.flipped(e.Setup(), k)) for k in range(2)), "either switch lights it"


def test_two_switches_light_the_lamp_when_both_chose_the_same_wire():
    assert [e.lit(setup) for setup in _every("stairs", 2)] == [True, False, False, True]


@pytest.mark.parametrize("count", COUNTS)
def test_the_lamp_lights_exactly_when_an_even_number_is_down(count: int):
    for setup in _every("stairs", count):
        assert e.lit(setup) == (setup.down.bit_count() % 2 == 0), setup


@pytest.mark.parametrize("count", COUNTS)
def test_every_switch_changes_the_lamp_whatever_the_others_say(count: int):
    for setup in _every("stairs", count):
        assert e.figures(setup).working == count
    f = e.figures(e.Setup("stairs", count, 0))
    assert (f.works_share, f.lit_positions) == (1.0, 2 ** (count - 1))
    assert f.contacts == 4 * (count - 1)


@pytest.mark.parametrize("wiring", ["series", "parallel"])
@pytest.mark.parametrize("count", COUNTS)
def test_plain_switches_mostly_do_nothing(wiring: e.Wiring, count: int):
    f = e.figures(e.Setup(wiring, count, 0))
    assert f.works_share == 1 / 2 ** (count - 1)
    assert f.contacts == count
    assert f.lit_positions == (1 if wiring == "series" else 2**count - 1)


def test_the_plain_switches_figures_in_the_prose():
    shares = [100 * e.figures(e.Setup("series", count, 0)).works_share for count in COUNTS]
    assert shares == [50, 25, 12.5, 6.25, 3.125]
    # In a row: all closed, each counts; one open, only that one; two open, none.
    assert [e.figures(e.Setup("series", 4, down)).working for down in (0b1111, 0b0111, 0b0011)] == [4, 1, 0]
    # Side by side the other way round.
    assert [e.figures(e.Setup("parallel", 4, down)).working for down in (0b0000, 0b0001, 0b0011)] == [4, 1, 0]


def test_only_how_often_counts_not_who_or_in_which_order():
    for count in (2, 3):
        for start in _every("stairs", count):
            for flips in product(range(count), repeat=5):
                now = start
                for made, k in enumerate(flips, 1):
                    now = e.flipped(now, k)
                    assert e.lit(now) == (e.lit(start) != (made % 2 == 1))


def test_one_switch_alone_does_not_tell_whether_the_lamp_is_on():
    for count in COUNTS:
        for k in range(count):
            for side in (0, 1):
                seen = [e.lit(s) for s in _every("stairs", count) if s.down >> k & 1 == side]
                assert 2 * sum(seen) == len(seen)


@pytest.mark.parametrize(("count", "rules"), [(2, 16), (3, 256)])
def test_only_two_rules_let_every_switch_work(count: int, rules: int):
    """All ways to say for each position whether the lamp is lit, tried without the engine."""
    positions = 2**count
    good = [
        rule
        for rule in range(2**positions)
        if all((rule >> at & 1) != (rule >> (at ^ 1 << k) & 1) for at in range(positions) for k in range(count))
    ]
    assert (2**positions, len(good)) == (rules, 2)
    stairs = sum(e.lit(setup) << setup.down for setup in _every("stairs", count))
    assert sorted(good) == sorted([stairs, 2**positions - 1 - stairs])


def test_the_first_switch_puts_the_battery_on_a_wire_and_the_middle_ones_cross_it():
    assert e.wires(e.Setup("stairs", 2, 0b01)) == [1]
    assert e.wires(e.Setup("stairs", 4, 0b0000)) == [0, 0, 0]
    assert e.wires(e.Setup("stairs", 4, 0b0110)) == [0, 1, 0]
    assert e.wires(e.Setup("stairs", 5, 0b01101)) == [1, 1, 0, 1]


def test_the_map_is_a_chequerboard_for_the_stairs_and_one_field_for_the_others():
    for count in COUNTS:
        rows = e.board("stairs", count)
        assert (len(rows), len(rows[0])) == (2 ** (count // 2), 2 ** (count - count // 2))
        assert all(field == ((r + c) % 2 == 0) for r, row in enumerate(rows) for c, field in enumerate(row))
    assert sum(map(sum, e.board("series", 4))) == 1
    assert sum(map(sum, e.board("parallel", 4))) == 15
    assert sum(map(sum, e.board("stairs", 4))) == 8


def test_the_engine_refuses_what_is_no_circuit():
    wrong = (
        e.Setup("star", 2, 0),  # type: ignore[arg-type]
        e.Setup("stairs", 1, 0),
        e.Setup("stairs", 7, 0),
        e.Setup("stairs", 2.5, 0),  # type: ignore[arg-type]
        e.Setup("stairs", 2, 4),
        e.Setup("stairs", 2, -1),
        e.Setup("stairs", 3, 1.5),  # type: ignore[arg-type]
    )
    for setup in wrong:
        for ask in (e.lit, e.wires, e.figures):
            with pytest.raises(ValueError):
                ask(setup)
    with pytest.raises(ValueError):
        e.board("stairs", 7)
    for k in (-1, 2):
        with pytest.raises(ValueError):
            e.flipped(e.Setup(), k)


def test_the_six_checks_hold_and_their_words_are_right():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert values == {
        "two": (2, 2),
        "three": (4, 4),
        "parity": (32, 32),
        "any": (100, 100),
        "contacts": (20, 20),
        "series": (12.5, 12.5),
    }
    assert 64 * 6 == 384, "the flips tried in `any`"
    # What the settings show: light with both down, with two of three, dark with three of five, light with two of six.
    lamps = [(3, 2, True), (3, 3, True), (13, 5, False), (18, 6, True)]
    assert all(e.lit(e.Setup("stairs", count, down)) == on for down, count, on in lamps)
    assert not e.lit(e.Setup("series", 4, 7))
