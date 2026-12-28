"""Which one is Bouba? (the page ``boubakiki``): the figures its texts state, guessing against counting every outcome, the survey's table
against the paper's own words, the game's deal, the noises, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bouba_kiki as engine
from staunlabor.domain.experiments.bouba_kiki import Setup, deal, figures, loudness, spread, survey

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/boubakiki"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()

#: What the page tells beside the check cases, verbatim: Ćwiek and others (2022), Wikipedia "Bouba–kiki effect", the abstract of
#: Bremner and others (Cognition 126, 2013), Fort and Schwartz (Sci. Rep. 12, 2022), the abstract of Loconsole and others (Science, 2026).
TOLD = {
    "people": "The remaining sample contained data from 917 participants of 25 languages from nine different language families",
    "when": "The distribution of the questionnaires took place between August and December 2018.",
    "english": "with 80% speaking English as a first (L1) or second language (L2)",
    "reliable": "17 out of 25 languages showed a bouba/kiki effect that was reliably above 50%",
    "script": "higher bouba/kiki matches (descriptive average: 75%) than languages that use other scripts (63%)",
    "wound": "the Romanian word bubă [bubə], a generic term for ‘wound' (including cuts and burns), used especially with small children",
    "ramachandran": "They stated that when asked to guess, 95% of people will select the curvy shape as “bouba” and the jagged one as “kiki”.",
    "köhler": "in his 1929 book Gestalt Psychology which showed two forms and asked readers which shape was called “takete” and which was "
    "called “maluma”",
    "himba": "is also observable in the Himba of Northern Namibia, […] who do not use a written language",
    "round": "Round items are mathematically bound to produce, when hitting or rolling on a surface, lower-frequency spectra and more "
    "continuous sounds than same-size spiky objects.",
    "band": "a formant filter centered at the target frequency between 300 and 1200 Hz and with a bandwidth equal to a tenth of the center "
    "frequency",
    "noise": "Non-speech stimuli were 500 ms long and modulated by an envelope containing a dip from 225 to 275 ms",
    "chicks": "both 3-day-old [Experiment 1 (Exp. 1)] and 1-day-old (Exp. 2) chicks spontaneously choose a spiky shape when hearing the "
    "“kiki” sound and a round shape when hearing the “bouba” sound",
}


def test_the_page_starts_with_the_thai_speakers_whom_guessing_may_explain() -> None:
    assert (PAGE.people, PAGE.matches, PAGE.chance) == (20, 13, 0.5)
    assert ("th", 20, 13, False) in engine.SURVEY
    shown = figures(PAGE)
    assert (shown.share_pct, shown.expected, shown.needed) == (65.0, 10.0, 15)
    assert f"{shown.guessing_pct:.2f}" == "13.16"


@pytest.mark.parametrize("chance", engine.CHANCES)
@pytest.mark.parametrize("people", [1, 2, 5, 8])
def test_guessing_is_what_counting_every_outcome_gives(people: int, chance: float) -> None:
    exact = [0.0] * (people + 1)
    for outcome in product((0, 1), repeat=people):
        exact[sum(outcome)] += chance ** sum(outcome) * (1 - chance) ** (people - sum(outcome))
    assert spread(people, chance) == pytest.approx(exact, rel=1e-12)
    for matches in range(people + 1):
        assert figures(Setup(people, matches, chance)).guessing_pct == pytest.approx(
            100 * sum(exact[matches:]), rel=1e-12
        )


@pytest.mark.parametrize("chance", engine.CHANCES)
def test_the_limit_is_the_first_number_at_five_per_cent_or_less(chance: float) -> None:
    for people in range(1, 101):
        needed = figures(Setup(people, 0, chance)).needed
        tail = [
            math.fsum(math.comb(people, i) * chance**i * (1 - chance) ** (people - i) for i in range(k, people + 1))
            for k in range(people + 1)
        ]
        assert needed == next((k for k, share in enumerate(tail) if share <= 0.05), people + 1)
    # So few that not even all are enough.
    few = [people for people in range(1, 101) if figures(Setup(people, 0, chance)).needed > people]
    assert few == ([1, 2, 3, 4] if chance == 0.5 else [1, 2])


def test_the_status_line_never_shows_the_limit_itself_for_a_result_that_does_not_reach_it() -> None:
    for chance in engine.CHANCES:
        for people in range(1, 101):
            for matches in range(people + 1):
                pct = figures(Setup(people, matches, chance)).guessing_pct
                assert pct <= 5 or f"{pct:.2f}" != "5.00"


def test_the_survey_is_the_papers() -> None:
    held = survey(0.5)
    assert (held.people, len(held.languages)) == (917, 25)
    assert str(held.people) in TOLD["people"]
    assert sum(row[2] for row in engine.SURVEY) == 652
    assert f"{held.share_pct:.1f} {held.roman_pct:.0f} {held.other_pct:.0f}" == "71.1 75 63"
    # The paper's 293 people whose first language is not written in Roman letters.
    assert sum(row[1] for row in engine.SURVEY if not row[3]) == 293
    by_code = {language.code: language for language in held.languages}
    assert by_code["sv"].share_pct == 100
    assert (by_code["ro"].matches, by_code["ro"].people) == (12, 33)
    assert by_code["et"].people == 45
    # Below one half lie three languages, as the paper says: Romanian, Mandarin and Turkish.
    assert {code for code, language in by_code.items() if language.share_pct < 50} == {"ro", "zh", "tr"}
    shares = [language.share_pct for language in held.languages]
    assert shares == sorted(shares, reverse=True)


def test_language_by_language_fifteen_are_beyond_guessing_and_not_one_would_be_by_accident() -> None:
    assert survey(0.5).beyond == 15
    assert survey(0.25).beyond == 23
    assert all(0.5 < survey(chance).by_accident < 1 for chance in engine.CHANCES)
    assert "17 out of 25" in TOLD["reliable"]


def test_seven_of_eight_rounds_are_beyond_guessing_and_six_are_not() -> None:
    assert len(engine.WORDS) == 8
    shown = {matches: figures(Setup(8, matches)) for matches in range(9)}
    assert {of.needed for of in shown.values()} == {7}
    assert f"{shown[8].guessing_pct:.1f} {shown[7].guessing_pct:.1f} {shown[6].guessing_pct:.1f}" == "0.4 3.5 14.5"
    # Turned about: one or none is as rare as seven or eight.
    assert sum(spread(8, 0.5)[:2]) == pytest.approx(shown[7].guessing_pct / 100)


def test_a_game_asks_every_pair_once_and_favours_no_habit() -> None:
    first = deal(engine.EXHIBIT_SEED)
    assert " ".join(r.word for r in first) == "bouba takete lumobu moluba tetike keti tikete momula"
    assert not first[0].round_left
    assert sum(r.sounds_round for r in first) == sum(r.round_left for r in first) == 4
    # Always the left shape, or always the round one: half on average, over many games.
    games = [r for seed in range(2000) for r in deal(seed)]
    left = sum(r.round_left == r.sounds_round for r in games) / len(games)
    always_round = sum(r.sounds_round for r in games) / len(games)
    assert left == pytest.approx(0.5, abs=0.02)
    assert always_round == pytest.approx(0.5, abs=0.02)


def test_the_words_are_made_of_the_sounds_the_research_names() -> None:
    assert engine.WORDS[:2] == (("bouba", "kiki"), ("maluma", "takete"))
    for soft, sharp in engine.WORDS:
        # The a, which both of the literature's pairs have, says nothing either way.
        assert set(soft) <= set("mblou") | {"a"}
        assert set(sharp) <= set("tkie") | {"a"}
    assert len({word for pair in engine.WORDS for word in pair}) == 16


def test_a_shape_has_fourteen_corners_in_turn_far_out_and_near() -> None:
    for seed in range(300):
        for r in deal(seed):
            radii = [math.hypot(x, y) for x, y in r.corners]
            assert len(radii) == 14
            assert all(0.78 <= radius <= 1 for radius in radii[::2])
            assert all(0.36 <= radius <= 0.54 for radius in radii[1::2])
            angles = [math.atan2(y, x) % (2 * math.pi) for x, y in r.corners]
            around = angles[1:-1]
            assert around == sorted(around)


def test_the_noises_are_the_studys() -> None:
    assert engine.NOISES == {"low": (300, 1.0), "high": (1200, 0.0)}
    assert (engine.NOISE_MS, engine.GAP_MS) == (500, (225, 275))
    assert all(figure in TOLD["noise"] for figure in ("500 ms", "225 to 275 ms"))
    assert "a tenth of the center" in TOLD["band"]
    # The band is the browser's alone: its middle over its width.
    sound = Path(__file__).parents[3] / "frontend/src/features/experiments/boubakiki-sound.ts"
    assert "const NARROW = 10;" in sound.read_text(encoding="utf8")
    assert [loudness("high", at) for at in (-1, 0, 224, 225, 274, 275, 499, 500)] == [0, 1, 1, 0, 0, 1, 1, 0]
    assert [loudness("low", at) for at in (-1, 0, 250, 499, 500)] == [0, 1, 1, 1, 0]
    with pytest.raises(ValueError, match="low or high"):
        loudness("loud", 0)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"people": 0}, "people must be 1 to 100"),
        ({"people": 101}, "people must be 1 to 100"),
        ({"people": 20.0}, "people must be a whole number"),
        ({"people": True}, "people must be a whole number"),
        ({"matches": -1}, "matches must be 0 to people"),
        ({"matches": 21}, "matches must be 0 to people"),
        ({"matches": 1.5}, "matches must be a whole number"),
        ({"chance": 0.3}, "chance must be 0.5 or 0.25"),
        ({"chance": math.nan}, "chance must be 0.5 or 0.25"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("seed", [-1, 2**32, 1.5, True])
def test_it_refuses_a_seed_the_generator_does_not_take(seed: float) -> None:
    with pytest.raises(ValueError, match="seed must be a whole number"):
        deal(seed)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("boubakiki")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["limit", "seven", "three"]
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == {
        "coin": "5.77",
        "apart": "25.00",
        "lowest": "36.36",
        "limit": "15.00",
        "seven": "3.52",
        "three": "1.56",
    }
    assert sum(math.comb(20, i) for i in range(14, 21)) == 60_460
    assert math.comb(20, 14) == 38_760
    assert sum(math.comb(20, i) for i in range(15, 21)) == 21_700
    assert f"{100 * 21_700 / 2**20:.2f}" == "2.07"
    assert f"{100 * 0.5 / 36:.1f}" == "1.4"


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    held = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    words = held["boubakiki"]
    percent = "{}%" if code == "zh" else "{}\u00a0%"

    def has(text: str, *shown: object) -> None:
        for figure in shown:
            assert str(figure) in text, f"{code}: {figure}"

    has(words["at"]["shapes"], 1929)
    has(words["at"]["page"], 917, 25)
    has(words["model"]["survey"], 2001, percent.format(95), 2018, 917, 25, percent.format(71))
    has(words["model"]["languages"], percent.format(5), 15, 25, 17, 13, 20)
    has(words["model"]["apart"], 23, 25, "1/4")
    has(words["model"]["limits"], percent.format(80), 12, 33)
    has(words["model"]["letters"], percent.format(75), percent.format(63))
    has(words["computed"]["data"], 25, 2022, 45, 46)
    has(words["sweet"]["answer"], 652, 917)
    has(words["sweet"]["why"], 2022)
    has(words["sweet"]["animals"], 2026)
    has(words["chart"]["guessing"], percent.format(5))
    assert (
        "2018" in TOLD["when"]
        and "80%" in TOLD["english"]
        and "95%" in TOLD["ramachandran"]
        and "1929" in TOLD["köhler"]
    )
