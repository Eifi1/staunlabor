"""The puppet that speaks (the page ``ventriloquist``): the figures its texts state, the mean against the two bell curves, the
words drawn, the refusals and the check cases."""

import math
import statistics
from statistics import NormalDist

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import ventriloquist as checks
from staunlabor.domain.experiments import cue_combination as engine
from staunlabor.domain.experiments.cue_combination import Stage, figures, tally, words

PAGE = Stage()
GRID = [
    Stage(eye, ear, apart)
    for eye in (1.0, 2.14, 9.2, 30.0, 40.0)
    for ear in (2.0, 9.2, 20.0)
    for apart in (4.0, 8.0, 15.0)
]


def many(stage: Stage) -> list[engine.Word]:
    """Six thousand words: a hundred speeches of sixty."""
    return [word for seed in range(100) for word in words(stage, seed, engine.MOST_WORDS)]


def test_with_a_clear_view_the_voice_goes_95_percent_of_the_way_to_the_puppet() -> None:
    shown = figures(PAGE)
    assert round(100 * shown.share) == 95
    assert f"{shown.heard_deg:.1f}" == "7.6"
    # "a little sharper than the eye alone": 2.08 against 2.14.
    assert f"{shown.spread_deg:.2f}" == "2.08"
    assert (PAGE.eye_deg, PAGE.ear_deg, PAGE.apart_deg) == (2.14, 9.2, 8.0)


def test_the_ear_scatters_some_four_times_as_widely_so_the_eye_counts_some_18_times_as_much() -> None:
    assert f"{PAGE.ear_deg / PAGE.eye_deg:.1f}" == "4.3"
    share = figures(PAGE).share
    assert f"{share / (1 - share):.1f}" == "18.5"


def test_equally_blurred_the_voice_comes_from_the_middle() -> None:
    shown = figures(Stage(eye_deg=9.2))
    assert shown.share == pytest.approx(0.5)
    assert shown.heard_deg == pytest.approx(4)
    assert f"{shown.spread_deg:.1f}" == "6.5"
    # Two senses alike leave 1/√2 = 71 % of the scatter of one.
    assert round(100 * shown.spread_deg / 9.2) == 71


def test_in_thick_fog_the_ear_wins() -> None:
    shown = figures(Stage(eye_deg=30))
    assert round(100 * shown.share) == 9
    assert f"{shown.heard_deg:.1f}" == "0.7"


def test_eight_degrees_are_42_centimetres_from_three_metres() -> None:
    assert round(300 * math.tan(math.radians(8))) == 42


def test_96_of_100_words_come_from_nearer_the_puppet_and_33_by_the_ear_alone() -> None:
    shown = figures(PAGE)
    assert round(100 * (1 - NormalDist(shown.heard_deg, shown.spread_deg).cdf(4))) == 96
    assert round(100 * (1 - NormalDist(0, 9.2).cdf(4))) == 33
    said = tuple(many(PAGE))
    counted = tally(PAGE, said)
    assert counted.heard / len(said) == pytest.approx(0.96, abs=0.01)
    assert counted.ear / len(said) == pytest.approx(0.33, abs=0.02)


def test_the_mean_scatters_less_than_either_sense_everywhere() -> None:
    for stage in GRID:
        shown = figures(stage)
        assert shown.spread_deg < min(stage.eye_deg, stage.ear_deg)
        assert 0 < shown.heard_deg < stage.apart_deg
        assert (shown.share > 0.5) == (stage.eye_deg < stage.ear_deg)


@pytest.mark.parametrize("stage", [PAGE, Stage(eye_deg=9.2), Stage(30, 9.2, 15)])
def test_the_words_scatter_as_the_formulas_say(stage: Stage) -> None:
    said, shown = many(stage), figures(stage)
    rows = {
        "ear_deg": (0, stage.ear_deg),
        "eye_deg": (stage.apart_deg, stage.eye_deg),
        "heard_deg": (shown.heard_deg, shown.spread_deg),
    }
    for name, (centre, spread) in rows.items():
        drawn = [getattr(word, name) for word in said]
        # Four standard errors of the mean, and of the spread.
        assert abs(statistics.fmean(drawn) - centre) < 4 * spread / math.sqrt(len(drawn))
        assert abs(statistics.stdev(drawn) / spread - 1) < 4 / math.sqrt(2 * len(drawn))


def test_a_longer_speech_begins_with_the_shorter_one_and_a_slider_keeps_the_luck() -> None:
    assert words(PAGE, 3, 60)[:7] == words(PAGE, 3, 7)
    assert words(PAGE, 3, 0) == ()
    wide = words(Stage(ear_deg=18.4), 3, 20)
    assert [w.ear_deg for w in wide] == pytest.approx([2 * w.ear_deg for w in words(PAGE, 3, 20)])
    assert [w.eye_deg for w in wide] == [w.eye_deg for w in words(PAGE, 3, 20)]


def test_some_two_thirds_of_the_answers_lie_within_the_scatter() -> None:
    assert NormalDist().cdf(1) - NormalDist().cdf(-1) == pytest.approx(2 / 3, abs=0.02)


def test_a_plain_mean_would_scatter_more_than_the_eye_alone_and_the_ears_share_is_5_percent() -> None:
    assert f"{math.hypot(2.14, 9.2) / 2:.1f}" == "4.7"
    assert f"{100 * (1 - figures(PAGE).share):.1f}" == "5.1"


def test_nothing_said_counts_nothing() -> None:
    assert tally(PAGE, ()) == engine.Tally(0, 0)


@pytest.mark.parametrize(
    "change",
    [{"eye_deg": 0.9}, {"eye_deg": 41}, {"ear_deg": 1.9}, {"ear_deg": 21}, {"apart_deg": 3}, {"apart_deg": math.nan}],
)
def test_it_refuses_what_lies_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Stage(**change)


@pytest.mark.parametrize("count", [-1, 61])
def test_it_refuses_a_speech_too_long(count: int) -> None:
    with pytest.raises(ValueError, match="0 to 60 words"):
        words(PAGE, 1, count)


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    checked = {r.key: r for r in results("ventriloquist")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [r.key for r in checked.values() if r.derived] == ["product", "least", "swapped"]
    values = {key: r.measured for key, r in checked.items()}
    assert f"{values['weight']:.3f}" == "0.949"
    assert f"{values['spread']:.3f}" == f"{values['least']:.3f}" == "2.084"
    assert f"{values['middle']:.1f}" == "4.0"
    assert f"{values['product']:.2f}" == "7.59"
    assert f"{values['swapped']:.2f}" == "0.41"


def test_the_sources_have_the_spreads_the_page_states() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    assert "σV = 2.14±0.22°" in quotes
    assert "σA = 9.2±1.1°" in quotes
    # The page's repeated experiment: 36 people, the scatter as the model says, the eye's weight above it.
    assert "(N = 36) replication study" in quotes
    assert "weighed the visual signals significantly stronger than predicted by MLE" in quotes
