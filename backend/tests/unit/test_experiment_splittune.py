"""Two songs in one line (the page ``splittune``): the figures its texts state, the rule of the least leaps against every way of
sharing the tones out, the status line's cases, the refusals and the check cases."""

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import splittune as checks
from staunlabor.domain.experiments import interleaved_songs as engine
from staunlabor.domain.experiments.interleaved_songs import FIRST, SONGS, Setup, figures, hz, near_lines, played

PAGE = Setup()
SHIFTS = [float(k) for k in range(19)]


def _swapped(setup: Setup) -> int:
    shown = figures(setup)
    return 16 - shown.right - shown.level


def test_the_page_starts_as_dowling_did_with_the_songs_on_top_of_each_other_at_eight_tones_a_second() -> None:
    shown = figures(PAGE)
    assert (PAGE.song, PAGE.shift_st, PAGE.gap_ms) == ("twinkle", 0, 125)
    assert shown.per_s == 8
    assert (shown.right, shown.level, _swapped(PAGE)) == (7, 2, 7)
    assert (shown.apart_st, shown.named) == (-7, "few")
    assert shown.torn == 14


def test_every_song_has_sixteen_beats_and_starts_from_c() -> None:
    assert engine.BEATS == 16
    assert {len(song) for song in SONGS.values()} == {16}
    assert {min(song) for song in (FIRST, *SONGS.values())} == {0}
    # C to G is seven semitones, C to A nine.
    assert max(FIRST) == max(SONGS["lamb"]) == max(SONGS["joy"]) == 7
    assert max(SONGS["twinkle"]) == 9


def test_the_songs_come_free_eight_or_six_semitones_up() -> None:
    assert {song: figures(Setup(song)).clear_st for song in SONGS} == {"twinkle": 8, "lamb": 6, "joy": 6}
    for song, shift in itertools.product(SONGS, SHIFTS):
        shown = figures(Setup(song, shift))
        assert (shown.right == 16) == (shift >= shown.clear_st)


def test_the_ranges_part_at_eight_semitones_and_two_songs_come_free_while_they_still_overlap() -> None:
    for song in SONGS:
        assert figures(Setup(song, 8)).apart_st == 1
        assert figures(Setup(song, 7)).apart_st == 0
    assert figures(Setup("lamb", 6)).apart_st == figures(Setup("joy", 6)).apart_st == -1


def test_one_semitone_below_only_level_pairs_are_left() -> None:
    assert (_swapped(Setup("twinkle", 7)), figures(Setup("twinkle", 7)).level) == (0, 2)
    for song in ("lamb", "joy"):
        assert _swapped(Setup(song, 5)) == 0
        assert figures(Setup(song, 5)).level > 0


def test_no_two_lines_leap_less_than_the_higher_and_the_lower_tones() -> None:
    # Four pairs at a time, every way of sharing them out; a shift may lie between two semitones too.
    for song, shift in itertools.product(SONGS, (0.0, 2.5, 4.0, 7.0, 12.0)):
        tones = played(Setup(song, shift))
        for start in range(0, 32 - 8, 2):
            some = tones[start : start + 8]
            pairs = list(zip(some[::2], some[1::2], strict=True))
            tried = []
            for turned in itertools.product((False, True), repeat=4):
                shared = [pair[::-1] if turn else pair for pair, turn in zip(pairs, turned, strict=True)]
                tried.append(sum(abs(b[v] - a[v]) for a, b in itertools.pairwise(shared) for v in (0, 1)))
            upper, lower = near_lines(some)
            ours = sum(abs(b - a) for line in (upper, lower) for a, b in itertools.pairwise(line))
            assert ours == min(tried)


def test_each_song_is_one_line_exactly_when_no_pair_is_swapped() -> None:
    for song, shift in itertools.product(SONGS, SHIFTS):
        setup = Setup(song, shift)
        upper, lower = near_lines(played(setup))
        pure = lower == list(FIRST) and upper == [tone + shift for tone in SONGS[song]]
        assert pure == (_swapped(setup) == 0)


def test_eight_semitones_up_the_lines_leap_a_fifth_as_far_as_the_zigzag() -> None:
    shown = figures(Setup("twinkle", 8))
    assert (f"{shown.leap_played_st:.1f}", f"{shown.leap_near_st:.1f}") == ("8.6", "1.6")
    # Along the lines hardly anything changes with the shift; the zigzag grows with it.
    near = [figures(Setup(song, shift)).leap_near_st for song in SONGS for shift in SHIFTS]
    assert min(near) > 1 and max(near) < 2
    assert f"{figures(Setup('twinkle', 18)).leap_played_st:.1f}" == "18.6"


def test_an_octave_up_every_step_tears_at_eight_a_second_and_nine_at_five_a_second() -> None:
    quick, slow = figures(Setup("twinkle", 12)), figures(Setup("twinkle", 12, 200))
    assert (quick.torn, slow.torn) == (31, 9)
    assert (quick.holds_st, slow.holds_st) == (3.75, pytest.approx(15))
    assert (quick.per_s, slow.per_s) == (8, 5)
    # The lines nearness makes do not hang on the tempo.
    assert (quick.right, quick.leap_near_st) == (slow.right, slow.leap_near_st)


def test_on_top_of_each_other_and_slow_the_whole_can_be_held_as_one_line() -> None:
    assert figures(replace(PAGE, gap_ms=200)).torn == 0
    assert figures(replace(PAGE, gap_ms=160)).torn == 0


def test_every_status_line_has_a_setting() -> None:
    kinds = set()
    for song, shift, gap in itertools.product(SONGS, SHIFTS, (80.0, 125.0, 200.0)):
        shown = figures(Setup(song, shift, gap))
        lines = "swapped" if _swapped(Setup(song, shift)) else "level" if shown.level else ""
        kinds.add(lines or ("apart" if shown.apart_st > 0 else "clear"))
        kinds.add("none" if shown.torn == 0 else "every" if shown.torn == 31 else "some")
    assert kinds == {"swapped", "level", "clear", "apart", "none", "some", "every"}


def test_dowlings_middle_half_lies_between_a_small_overlap_and_a_small_gap() -> None:
    assert engine.NAMED_ST == (-0.8, 1.2, 4.2)
    assert [figures(Setup("twinkle", shift)).named for shift in (6, 7, 11, 12)] == ["few", "middle", "middle", "most"]


def test_the_tones_lie_between_262_and_1245_hertz() -> None:
    assert round(hz(0)) == 262
    assert round(hz(max(SONGS["twinkle"]) + 18)) == 1245
    assert hz(12) == pytest.approx(2 * hz(0))
    assert hz(9) == pytest.approx(440)


@pytest.mark.parametrize(
    "change", [{"shift_st": -1.0}, {"shift_st": 18.5}, {"gap_ms": 79.0}, {"gap_ms": 201.0}, {"gap_ms": math.nan}]
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_song_it_does_not_know() -> None:
    with pytest.raises(ValueError, match="one of twinkle, lamb, joy"):
        Setup(song="birthday")  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    checked = {r.key: r for r in results("splittune")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [r.key for r in checked.values() if r.derived] == ["lamb", "leaps"]
    values = {key: r.measured for key, r in checked.items()}
    assert (values["rate"], values["apart"], values["line"], values["lamb"]) == (8, 1, 3.75, 6)
    assert f"{values['sharp']:.2f}" == "369.99"
    assert values["leaps"] == pytest.approx(1.5)


#: What the page tells of Dowling's study beside the check cases, verbatim: pages 323 to 327, 332 and 335.
TOLD = (
    "Eight familiar melodies were used",
    "Six Os participated in single sessions",
    "On every fourth presentation one of the melodies was transposed up by a semitone",
    "transposition of one of the melodies by a median of 10.0 (IQR: 6.0, 13.0) semitones",
    "All six Os reported hearing distinctly the melodies they were told to listen for",
    "they could attend to either one of them with the other as background, but not both simultaneously",
    "a median presentation rate in melodic fission passages of 6.3 (IQR: 4.7, 8.2) tones/sec",
    "A survey of 20 recordings of Baroque music",
    "as early as 1325 (The Robertsbridge Fragment",
)


def test_the_study_has_the_numbers_the_page_tells() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources) + " ".join(TOLD)
    for said in (
        "8 tones/sec",
        "-1.2 (IQR: -4.2, 0.8)",
        "median of 10.0",
        "6.3 (IQR",
        "20 recordings",
        "as early as 1325",
    ):
        assert said in quotes
