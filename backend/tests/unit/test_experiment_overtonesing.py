"""Two notes from one mouth (the page ``overtonesing``): the figures its texts state, the tune the page plays, the singers'
measured figures beside the model's, the refusals and the check cases."""

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import overtone_singing as engine
from staunlabor.domain.experiments.overtone_singing import Song, envelope_db, figures, partials_db, resonances_hz

PAGE = Song()
#: The page's three buttons (``PICTURES`` in ``overtonesing-views.tsx``).
VOWEL, TWO, MISS = Song(150, 1200, 0), Song(150, 1200, 100), Song(150, 1275, 100)
#: The page's tune (``TUNE`` there), in partials of the drone, and the notes a melody is traditionally made of (Wikipedia, "Overtone
#: singing"; its "Tuvan throat singing" counts the 7th too).
TUNE = (8, 9, 10, 12, 10, 9, 10, 10, 12, 13, 12, 10, 9, 10, 8, 8)
TRADITIONAL = {6, 8, 9, 10, 12, 13, 16}
#: Bergevin et al. 2020: the partials beside the melody's and those one further, dB below it.
BESIDE_DB, NEXT_BUT_ONE_DB = (15, 35), (35, 65)
#: The University of New South Wales's page on harmonic singing: the drone's first partial below the selected eighth, dB.
MEASURED_DRONE_DB = 8


def test_the_page_starts_with_the_eighth_partial_three_octaves_up() -> None:
    shown = figures(PAGE)
    assert PAGE == TWO
    assert (shown.kind, shown.partial, shown.melody_hz, shown.key) == ("two", 8, 1200, 36)
    assert abs(shown.off_cents) < 1e-9
    assert f"{shown.lead_db:.1f}" == "17.4"
    assert f"{shown.over_drone_db:.1f}" == "16.2"
    # "55 times the power".
    assert round(10 ** (shown.lead_db / 10)) == 55


def test_the_three_buttons_show_a_vowel_two_notes_and_none() -> None:
    assert [figures(s).kind for s in (VOWEL, TWO, MISS)] == ["vowel", "two", "miss"]
    assert resonances_hz(VOWEL) == engine.SPOKEN_HZ
    assert figures(VOWEL).gap_hz == 894
    assert f"{figures(VOWEL).lead_db:.1f}" == "7.0"
    # Between the eighth and the ninth partial: "only 4 dB".
    assert MISS.target_hz == 8.5 * MISS.pitch_hz
    assert f"{figures(MISS).lead_db:.1f}" == "3.9"


@pytest.mark.parametrize("pitch", [100, 125, 150, 175, 200])
def test_the_tune_can_be_sung_on_every_drone_and_keeps_to_the_traditional_notes(pitch: float) -> None:
    assert set(TUNE) <= TRADITIONAL
    for n in TUNE:
        assert figures(Song(pitch, n * pitch)).partial == n


def test_from_the_page_s_drone_upwards_every_note_of_the_tune_stands_out() -> None:
    assert all(figures(Song(pitch, n * pitch)).kind == "two" for pitch in (150, 164, 180, 200) for n in TUNE)


def test_a_low_drone_s_partials_are_too_close_together() -> None:
    low = figures(Song(100, 800))
    assert (low.kind, low.partial) == ("miss", 8)
    assert f"{low.lead_db:.1f}" == "9.3"
    assert all(figures(Song(100, n * 100)).kind == "miss" for n in range(8, 17))
    # Not so for every partial: from the 21st on the mouth sorts one out again, so the page names 8 to 16.
    assert [figures(Song(100, n * 100)).kind for n in (20, 21)] == ["miss", "two"]


def test_two_resonances_together_do_what_neither_does_alone() -> None:
    alone = [10 * math.log10(1 + (300 / width) ** 2) for width in (70, 110)]
    assert [round(db) for db in alone] == [13, 9]
    assert round(sum(alone)) == 22
    # The page's short formula against the model: the mean of the two neighbours.
    levels = partials_db(Song(150, 1800))
    assert levels[11] - (levels[10] + levels[12]) / 2 == pytest.approx(sum(alone), abs=0.3)
    assert f"{levels[11] - levels[10]:.1f}" == "19.9"
    assert f"{levels[11] - levels[12]:.1f}" == "23.9"


def test_beside_the_singers_the_model_is_sharp_enough_and_two_partials_away_not_quite() -> None:
    levels = partials_db(Song(164, 1640))
    beside = [levels[9] - levels[n - 1] for n in (9, 11)]
    beyond = [levels[9] - levels[n - 1] for n in (8, 12)]
    assert all(BESIDE_DB[0] <= db <= BESIDE_DB[1] for db in beside)
    assert min(BESIDE_DB) == engine.CLEAR_DB
    assert round(min(beside)) == 21
    # "29 dB on the lower side, where the singers had at least 35".
    assert round(min(beyond)) == 29 < NEXT_BUT_ONE_DB[0]


def test_the_drone_is_quieter_against_the_melody_than_a_measured_singer_s() -> None:
    assert round(figures(PAGE).over_drone_db) == 16 == 2 * MEASURED_DRONE_DB


def test_the_notes_between_the_eighth_and_the_sixteenth_partial() -> None:
    cents = {n: round(1200 * math.log2(n / 8)) for n in range(8, 17)}
    assert cents == {8: 0, 9: 204, 10: 386, 11: 551, 12: 702, 13: 841, 14: 969, 15: 1088, 16: 1200}
    # The thirteenth: 41 above the minor sixth, 59 below the major; the eleventh about halfway between two keys.
    assert (cents[13] - 800, 900 - cents[13]) == (41, 59)
    assert round(figures(Song(150, 11 * 150)).off_cents) == -49


def test_the_resonances_go_straight_to_the_target_and_only_they_move() -> None:
    half = resonances_hz(Song(150, 1200, 50))
    assert half[1:3] == ((1544 + 1200) / 2, (2438 + 1200) / 2)
    assert (half[0], *half[3:]) == (529, 3094, 4236)
    assert resonances_hz(Song(150, 1777, 100))[1:3] == (1777, 1777)


def test_the_partials_are_the_envelope_s_own_and_stay_inside_the_drawing() -> None:
    assert len(partials_db(PAGE)) == 23
    assert partials_db(PAGE)[4] == envelope_db(PAGE, 750)
    # Untouched by any resonance a partial would start at one over its number.
    assert partials_db(PAGE)[0] == pytest.approx(0.8, abs=0.3)
    for pitch in range(100, 201, 20):
        for target in range(800, 2601, 50):
            for tight in (0, 40, 80, 95, 100):
                song = Song(pitch, target, tight)
                assert max(partials_db(song)) < 26
                shown = figures(song)
                assert (shown.kind == "vowel") == (shown.gap_hz >= pitch)
                if shown.kind == "two":
                    assert shown.lead_db >= 15
                    assert abs(shown.melody_hz - target) < pitch


@pytest.mark.parametrize(
    "change", [{"pitch_hz": 99}, {"pitch_hz": math.nan}, {"target_hz": 2601}, {"tight": -1}, {"tight": 101}]
)
def test_what_the_page_cannot_show_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Song(**change)


def test_the_check_cases_hold_and_give_the_figures_their_words_state() -> None:
    checked = {r.key: r for r in results("overtonesing")}
    assert list(checked) == ["example", "octaves", "sixth", "singers", "peak", "hand"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['sixth'].measured:.1f}" == "40.5"
    assert f"{checked['singers'].measured:.1f}" == "20.6"
    assert f"{checked['peak'].measured:.1f}" == "14.8"
    assert f"{checked['hand'].measured:.1f}" == "19.9"
