"""The note the bell does not have: every figure the page's prose states, and the
rule for the strike note against what W. A. Hibbert's listeners heard (his thesis of
2008, ``domain/checks/churchbell.py`` quotes it)."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bell_partials as bell

#: The higher and the lower note sung, their means, Hz (Hibbert, table 4-1; folded into one octave).
SUNG_BERLIN = (456.0, 338.6)
SUNG_FREIBURG = 307.3
#: How many people sang the Ipswich bell back (§4.3.2: "A total of 17 subjects carried out the tests, one of whom was
#: the author"), and the nominals at which it was played to them (table 4-7).
SINGERS = 17
PLAYED_HZ = (315.0, 396.9, 500.0, 630.0, 793.7, 1000.0, 1259.9, 1587.4, 2000.0, 2519.8, 3174.8, 4000.0)
#: Those of them the page's slider reaches, in the order of the three bands he names (the small ones' primes: table 4-8).
DEEP_HZ = (396.9,)
MIDDLE_HZ = (500.0, 630.0, 793.7, 1000.0, 1259.9, 1587.4)
SMALL_HZ = {2000.0: 895.0, 2520.0: 1127.5}


def _at(nominal_hz: float) -> bell.Setup:
    return bell.Setup(shift=12 * math.log2(nominal_hz / 723.4))


def test_the_ipswich_bell_strikes_a_note_none_of_its_partials_has() -> None:
    f = bell.figures(bell.Setup())
    assert f.kind == "one"
    assert round(f.heard_hz) == 362
    assert [bell.PARTIALS[i] for i in f.makers] == ["nominal", "superquint", "octave"]
    assert bell.PARTIALS[f.nearest] == "prime"
    # Almost two semitones off.
    assert round(f.nearest_cents / 100, 1) == -1.9
    assert len([hz for hz in f.partials_hz if hz is not None]) == 12


def test_the_three_divided_by_two_three_and_four_give_almost_one_note() -> None:
    f = bell.figures(bell.Setup())
    thirds = [round((f.partials_hz[i] or 0) / k, 1) for i, k in zip(f.makers, (2, 3, 4), strict=True)]
    assert thirds == [361.7, 363.8, 376.8]


def test_the_freiburg_bell_breaks_the_octave_rule_and_keeps_this_one() -> None:
    f = bell.figures(bell.Setup(bell="freiburg"))
    assert round(f.half_nominal_hz) == 183
    assert round(f.heard_hz, 1) == 307.9
    assert abs(f.heard_hz / SUNG_FREIBURG - 1) < 0.003
    # Its row starts one partial above the nominal, at 615.8 Hz.
    assert f.makers[0] == bell.NOMINAL + 1
    assert f.partials_hz[f.makers[0]] == 615.8
    assert bell.series("freiburg") == [(5, 6, 7)]


def test_the_berlin_bell_has_two_strike_notes_as_people_sang_them() -> None:
    f = bell.figures(bell.Setup(bell="berlin"))
    assert f.kind == "two"
    assert f.other_hz is not None
    assert (round(f.heard_hz, 1), round(f.other_hz)) == (457.2, 168)
    assert abs(f.heard_hz / SUNG_BERLIN[0] - 1) < 0.005
    # The lower one was noted an octave up: the source folds what was sung into one octave.
    assert abs(2 * f.other_hz / SUNG_BERLIN[1] - 1) < 0.01


def test_a_second_strike_note_lies_an_octave_and_about_a_fourth_above_the_first() -> None:
    f = bell.figures(bell.Setup(shift=-12))
    assert f.other_hz is not None
    # Twelve semitones and five.
    assert round(bell.cents(f.other_hz, f.heard_hz) / 100) == 12 + 5


def test_the_same_bell_changes_the_way_its_note_comes_about_as_in_the_listening_tests() -> None:
    for hz in DEEP_HZ:
        assert bell.figures(_at(hz)).kind == "two"
    for hz in MIDDLE_HZ:
        f = bell.figures(_at(hz + 1e-6))
        assert (f.kind, round(f.heard_hz)) == ("one", round(hz / 2))
    for hz, prime in SMALL_HZ.items():
        f = bell.figures(_at(hz))
        assert f.kind == "partial"
        assert f.makers == []
        assert f.heard_hz == pytest.approx(prime, abs=0.6)


def test_seventeen_people_heard_the_bell_at_twelve_heights_a_third_of_an_octave_apart() -> None:
    assert (SINGERS, len(PLAYED_HZ)) == (17, 12)
    for low, high in itertools.pairwise(PLAYED_HZ):
        assert bell.cents(low, high) == pytest.approx(400, abs=1)
    for hz in (*DEEP_HZ, *MIDDLE_HZ, *SMALL_HZ):
        assert min(abs(hz - played) for played in PLAYED_HZ) < 0.3


def test_only_the_three_leave_the_note_where_it_was() -> None:
    whole, three = bell.figures(bell.Setup()), bell.figures(bell.Setup(only_three=True))
    assert three.heard_hz == whole.heard_hz
    assert [i for i, db in enumerate(three.levels_db) if db is not None] == whole.makers
    # A deep bell's second note has lost its makers; a small bell has no three to leave alone.
    assert bell.figures(bell.Setup(bell="berlin", only_three=True)).other_hz is None
    small = bell.figures(bell.Setup(shift=24, only_three=True))
    assert None not in small.levels_db


def test_the_tierce_stands_about_a_minor_third_above_the_strike_note() -> None:
    berlin, ipswich = bell.BELLS["berlin"], bell.BELLS["ipswich"]
    third = [bell.cents((b[bell.NOMINAL] or 0) / 2, b[2] or 0) / 100 for b in (berlin, ipswich)]
    assert [round(t, 1) for t in third] == [2.9, 2.8]


def test_the_hum_is_the_strongest_from_two_thirds_of_a_second_on() -> None:
    at = bell.hum_loudest_s()
    assert round(at, 2) == 0.65
    assert bell.figures(bell.Setup(time_s=at - 0.01)).loudest == bell.NOMINAL
    assert bell.figures(bell.Setup(time_s=at + 0.01)).loudest == 0


def test_every_partial_fades_at_its_own_rate() -> None:
    fall = [bell.level_db(i, 0) - bell.level_db(i, 1) for i in (0, 1)]
    # To 60 % is 4.4 dB: in 1 s for the hum, in 0.2 s for the rest; 60 dB after 13.5 and 2.7 s.
    assert round(fall[0], 1) == 4.4
    assert fall[1] == pytest.approx(5 * fall[0])
    assert [round(60 / db, 1) for db in fall] == [13.5, 2.7]


def test_the_limit_of_a_row_is_three_quarters_of_a_semitone() -> None:
    assert bell.ALLOWED_CENTS == 0.75 * 100
    # The rows the source names, and no others.
    assert bell.series("ipswich") == bell.series("berlin") == [(4, 5, 6), (7, 9, 11)]


def test_three_bells_laid_over_one_another_have_partials_at_two_three_and_four_and_none_at_one() -> None:
    for key in bell.BELLS:
        # The page lays them over one another an octave up, where each has one strike note.
        f = bell.figures(bell.Setup(bell=key, shift=12))
        assert f.kind == "one"
        times = [(f.partials_hz[i] or 0) / f.heard_hz for i in f.makers]
        assert [abs(t / k - 1) < 0.05 for t, k in zip(times, (2, 3, 4), strict=True)] == [True] * 3
        assert min(abs(bell.cents(f.heard_hz, hz)) for hz in f.partials_hz if hz is not None) > 40


@pytest.mark.parametrize(
    "bad",
    [{"bell": "london"}, {"shift": -12.1}, {"shift": 24.1}, {"shift": math.nan}, {"time_s": -0.1}, {"time_s": 10.1}],
)
def test_a_setting_outside_the_page_is_refused(bad: dict[str, float | str]) -> None:
    with pytest.raises(ValueError, match=r"the bell is one of|semitones|0 to 10 s"):
        bell.Setup(**bad)  # type: ignore[arg-type]


def test_every_check_case_holds() -> None:
    found = {r.key: r for r in results("churchbell")}
    assert set(found) == {"strike", "freiburg", "second", "small", "gap", "hum"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert round(found["second"].measured, 1) in (457.2, 457.3)
    assert round(100 * found["second"].deviation, 1) == 0.3
    assert round(found["hum"].expected, 3) == 0.653
    assert [k for k, r in found.items() if r.derived] == ["hum"]
