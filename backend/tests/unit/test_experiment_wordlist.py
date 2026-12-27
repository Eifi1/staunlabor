"""The words of a list, place by place (``wordlist``): Atkinson and Shiffrin's printed predictions, the measured curves, and every figure
the page, its checks and its catalogue text state.
"""

import itertools
import json
import re
import unicodedata
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import serial_position as engine
from staunlabor.domain.experiments.serial_position import Setup

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/wordlist"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")

#: Atkinson and Shiffrin, Table 1: list length, seconds a word, the predictions for places 1 to 3 and for the rest. The two lists of six
#: words are left out: the page's lists begin at ten.
PRINTED = (
    (20, 1.0, 0.45, 0.37, 0.29, 0.22),
    (30, 1.0, 0.35, 0.28, 0.22, 0.17),
    (20, 2.0, 0.61, 0.51, 0.41, 0.32),
    (40, 1.0, 0.29, 0.23, 0.18, 0.14),
    (25, 1.0, 0.39, 0.32, 0.25, 0.19),
    (20, 2.5, 0.66, 0.56, 0.46, 0.35),
    (32, 1.0, 0.33, 0.27, 0.21, 0.16),
    (10, 1.0, 0.62, 0.52, 0.42, 0.32),
    (11, 1.0, 0.60, 0.50, 0.40, 0.31),
    (11, 2.0, 0.76, 0.66, 0.54, 0.42),
    (17, 1.0, 0.49, 0.40, 0.32, 0.24),
    (17, 2.0, 0.66, 0.56, 0.45, 0.35),
)
#: Rundus and Atkinson 1970, Table 1: in how many of the twenty rehearsal sets the first, tenth and last word appeared.
REHEARSED = (6.5, 3.0, 1.0)
ONE = {
    "de-CH": "bei einer.",
    "en": "during one.",
    "es": "en una.",
    "fr": "pendant une.",
    "it": "durante una.",
    "hu": "egy alatt.",
    "zh": "1张",
}
#: Atkinson and Shiffrin, report 110, p. 160: "M. Clark and G. Bower (personal communication) for example, have shown that subjects
#: proceeding at their own pace (about 6-12 seconds a word) can learn a list of ten words almost perfectly", by making up a story.
STORY_BY = dict.fromkeys(LANGUAGES, "Clark") | {"zh": "克拉克"}
#: Murdock 1962, Table 1: list length, seconds a word, the mean number of words recalled.
MURDOCK = ((10, 2.0, 6.39), (20, 1.0, 6.87), (15, 2.0, 8.25), (30, 1.0, 8.82), (20, 2.0, 8.53), (40, 1.0, 8.24))


def shares(words: int, pace_s: float, pause_s: float) -> list[float]:
    return [word.recall for word in engine.curve(Setup(words, pace_s, pause_s, 1))]


def percent(share: float) -> str:
    return f"{100 * share:.0f}"


def test_the_model_gives_the_authors_printed_predictions_to_about_one_in_the_second_decimal() -> None:
    for words, pace_s, *printed in PRINTED:
        ours = shares(words, pace_s, 30.0)
        for place, value in enumerate(printed):
            assert ours[place] == pytest.approx(value, abs=0.0135), (words, pace_s, place)


def test_it_misses_murdocks_six_means_by_at_most_ten_percent_and_hits_the_fifteen_words() -> None:
    off = {}
    for words, pace_s, mean in MURDOCK:
        off[words, pace_s] = engine.figures(Setup(words, pace_s, 0.0, 1)).recalled / mean - 1
    assert max(abs(share) for share in off.values()) == pytest.approx(0.099, abs=0.001)
    assert abs(off[15, 2.0]) < 0.011
    assert f"{engine.figures(Setup()).recalled:.1f}" == "8.2"


def test_the_page_starts_with_both_ends_ahead_and_the_pause_takes_only_the_end() -> None:
    now = engine.figures(Setup())
    assert [percent(v) for v in (now.start, now.middle, now.end)] == ["58", "42", "72"]
    later = engine.figures(Setup(pause_s=30.0))
    assert [percent(v) for v in (later.start, later.middle, later.end)] == ["53", "37", "37"]


@pytest.mark.parametrize("words", [10, 11, 15, 20, 33, 40])
@pytest.mark.parametrize("pace_s", [1.0, 1.5, 2.0, 2.5])
def test_the_status_lines_hold_at_every_setting(words: int, pace_s: float) -> None:
    at_once = engine.figures(Setup(words, pace_s, 0.0, 1))
    assert at_once.end > at_once.middle + 0.05
    ends = []
    for pause_s in range(31):
        f = engine.figures(Setup(words, pace_s, float(pause_s), 1))
        # "The start still has" its lead, whatever the pause.
        assert f.start > f.middle + 0.05
        ends.append(f.end - f.middle)
        assert all(0 < share <= 1 for share in shares(words, pace_s, float(pause_s)))
    # The end's lead only ever shrinks, and is gone by the slider's end.
    assert all(b <= a + 1e-12 for a, b in itertools.pairwise(ends))
    assert ends[-1] < 0.002


def test_a_word_stays_with_three_quarters_a_quarter_after_five_and_six_percent_after_ten() -> None:
    kept = [word.kept for word in engine.curve(Setup())]
    assert kept[14] == 1.0
    assert percent(kept[13]) == "75"
    assert percent(kept[9]) == "24"
    assert percent(kept[4]) == "6"
    assert f"{kept[9]:.3f}" == "0.237"


def test_the_first_word_is_repeated_for_14_s_and_from_the_fourth_on_it_is_8() -> None:
    going = [word.going_s for word in engine.curve(Setup(pause_s=30.0))]
    assert f"{going[0]:.0f}" == "14"
    assert all(f"{seconds:.0f}" == "8" for seconds in going[3:])


def test_twenty_measured_words_lose_their_end_and_keep_their_start() -> None:
    _, now, later = (curve for *_, curve in engine.MEASURED)
    assert [percent(now[-1]), percent(later[-1])] == ["83", "25"]
    assert [percent(now[0]), percent(later[0])] == ["51", "46"]
    middle = sum(later[4:16]) / 12
    assert abs(later[-1] - middle) < 0.05
    # The readings agree with the values Atkinson and Shiffrin print for this curve: .47, .27, .23, and .22 for the rest.
    assert later[:3] == pytest.approx((0.47, 0.27, 0.23), abs=0.011)
    assert sum(later[3:]) / 17 == pytest.approx(0.22, abs=0.005)


def test_the_readings_of_murdocks_fifteen_words_add_up_to_the_mean_he_prints() -> None:
    words, pace_s, pause_s, curve = engine.MEASURED[0]
    assert (words, pace_s, pause_s, len(curve)) == (15, 2.0, 0.0, 15)
    assert sum(curve) == pytest.approx(8.25, abs=0.1)


def test_the_model_gets_the_measured_shape_and_not_every_point() -> None:
    for words, pace_s, pause_s, curve in engine.MEASURED:
        off = [abs(a - b) for a, b in zip(shares(words, pace_s, pause_s), curve, strict=True)]
        assert sum(off) / words < 0.07
        assert 0.1 < max(off) < 0.19


def test_a_pause_that_ends_within_a_words_time_counts_the_word_begun() -> None:
    assert engine.steps(Setup(pause_s=0.0)) == 15
    assert engine.steps(Setup(pause_s=0.5)) == 16
    assert engine.steps(Setup(pause_s=2.0)) == 16
    assert engine.steps(Setup(pause_s=30.0)) == 30


def test_four_lists_show_all_sixty_words_and_the_fifth_begins_anew() -> None:
    lists = [engine.drawn(7, number) for number in range(8)]
    assert all(len(one) == engine.LIST for one in lists)
    assert sorted(itertools.chain(*lists[:4])) == list(range(engine.POOL))
    assert sorted(itertools.chain(*lists[4:])) == list(range(engine.POOL))
    assert lists[0] != lists[4]


def test_the_visitors_lists_are_told_place_by_place() -> None:
    one = [k < 4 or k > 10 for k in range(engine.LIST)]
    alone = engine.tally([one])
    assert (alone.recalled, alone.start, alone.middle, alone.end) == (8.0, 1.0, 0.0, 1.0)
    both = engine.tally([one, [True] * engine.LIST])
    assert both.places[7] == 0.5
    assert both.middle == 0.5


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"words": 9}, "10 to 40 words"),
        ({"words": 15.0}, "10 to 40 words"),
        ({"pace_s": 2.6}, "1 to 2.5 s"),
        ({"pause_s": -1.0}, "0 to 30 s"),
        ({"place": 16}, "one of the list"),
        ({"place": True}, "one of the list"),
    ],
)
def test_it_refuses_what_it_was_not_fitted_to(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**change)  # type: ignore[arg-type]


def test_it_refuses_lists_that_are_none() -> None:
    with pytest.raises(ValueError, match="counted from 0"):
        engine.drawn(1, -1)
    with pytest.raises(ValueError, match="at least one"):
        engine.tally([])
    with pytest.raises(ValueError, match="15 words"):
        engine.tally([[True]])


def _bare(word: str) -> str:
    """As the page compares words (``wordlist-run.tsx``): small letters, no accents."""
    return "".join(c for c in unicodedata.normalize("NFD", word.lower()) if c.isalpha())


@pytest.mark.parametrize("language", LANGUAGES)
def test_every_language_has_sixty_words_the_page_can_tell_apart(language: str) -> None:
    page = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]["wordlist"]
    words = page["words"].split("|")
    assert len(words) == engine.POOL
    assert len({_bare(word) for word in words}) == engine.POOL
    assert all(_bare(word) and " " not in word for word in words)


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_prose_states_the_figures_tested_above(language: str) -> None:
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    page = json.loads(text)["experiments"]["wordlist"]
    comma = language not in ("de-CH", "en", "zh")

    def numbers(sentence: str) -> set[str]:
        found = set(re.findall(r"\d+(?:[.,]\d+)?", sentence))
        return {n.replace(",", ".") for n in found} if comma else found

    assert {"30", "83", "25", "51", "46"} <= numbers(page["sweet"]["test"])
    assert {"75", "24", "6"} <= numbers(page["model"]["kept_numbers"])
    assert {"30", "14", "8"} <= numbers(page["model"]["trace_numbers"])
    assert {"0.04", "34", "16", "8.2", "8.25", "1962", "10"} <= numbers(page["model"]["numbers"])
    assert {"83"} <= numbers(page["sweet"]["honest"])
    first, tenth, last = REHEARSED
    assert {f"{first}", f"{tenth:.0f}"} <= numbers(page["sweet"]["aloud"])
    assert last == 1 and ONE[language] in page["sweet"]["aloud"]
    assert STORY_BY[language] in page["computed"]["left_out"]
    cases = json.loads(text)["experiments"]["checks"]["cases"]["wordlist"]
    assert {"0.45", "0.47"} <= numbers(cases["first"]["reads"])
    assert {"0.14", "0.12", "15"} <= numbers(cases["middle"]["reads"])
    assert "60" in numbers(page["computed"]["lists"])


def test_the_constants_the_prose_names() -> None:
    assert (engine.PLACES, engine.RATE_S, engine.SEARCHES) == (4, 0.04, 34)
    assert (engine.LIST, engine.SHOWN_S, engine.COUNTING_S, engine.ENDS, engine.POOL) == (15, 2.0, 30, 4, 60)


def test_the_checks_hold() -> None:
    found = {result.key: result for result in results("wordlist")}
    assert set(found) == {"first", "middle", "gone", "total", "kept", "going"}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert {key for key, result in found.items() if result.derived} == {"kept", "going"}
    assert f"{found['going'].expected:.0f}" == "14"
