"""One tune becomes two (the page ``twostreams``): the figures its texts state, van Noorden's chart region by region, what a listener
may report, the refusals and the check cases."""

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import twostreams as checks
from staunlabor.domain.experiments import auditory_streaming as engine
from staunlabor.domain.experiments.auditory_streaming import Tune, figures, fits, holds_st, region, splits_ms

PAGE = Tune()


def test_a_fifth_at_the_start_is_a_gallop_four_tones_a_second() -> None:
    shown = figures(PAGE)
    assert (PAGE.gap_ms, PAGE.interval_st, PAGE.listen) == (250.0, 7.0, "whole")
    assert (shown.region, shown.heard) == ("either", "gallop")
    assert shown.per_s == 4
    assert shown.low_per_s == 1
    assert round(shown.high_hz) == 1498


def test_a_fifth_breaks_at_147_milliseconds_almost_seven_tones_a_second() -> None:
    breaks = figures(PAGE).splits_ms
    assert breaks is not None
    assert round(breaks) == 147
    assert f"{1000 / breaks:.1f}" == "6.8"
    assert figures(replace(PAGE, gap_ms=148)).heard == "gallop"
    assert figures(replace(PAGE, gap_ms=146)).heard == "voices"


def test_an_octave_breaks_at_180_and_four_semitones_only_at_127() -> None:
    assert splits_ms(12) == pytest.approx(180)
    assert f"{1000 / 180:.1f}" == "5.6"
    assert round(splits_ms(4) or 0) == 127


def test_up_to_three_semitones_the_whole_can_always_be_held() -> None:
    assert splits_ms(3) is None
    for gap in range(60, 401, 5):
        assert figures(Tune(gap, 3, "whole")).heard == "gallop"


def test_the_boundary_lies_flat_to_120_and_climbs_to_15_semitones_at_200() -> None:
    assert [holds_st(gap) for gap in (60, 100, 110)] == [3, 3, 3]
    assert holds_st(120) == pytest.approx(3)
    assert holds_st(150) == pytest.approx(7.5)
    assert holds_st(200) == pytest.approx(15)
    assert holds_st(201) is None


def test_slower_than_200_the_choice_is_the_listeners_at_every_interval_from_one_semitone_on() -> None:
    for gap in (201, 300, 400):
        assert {region(gap, interval) for interval in (1, 7, 15)} == {"either"}
        assert region(gap, 0.9) == "gallop"


def test_the_tones_lie_between_1000_and_about_2400_hertz() -> None:
    assert figures(Tune(250, 0)).high_hz == engine.LOW_HZ == 1000
    assert round(figures(Tune(250, 15)).high_hz, -2) == 2400


#: What the page tells of the boundary beyond 200 ms, verbatim: the thesis, section 2.3.
BEYOND = (
    "the temporal coherence boundary was measured in the range 48 ms ≤ T ≤ 200 ms",
    "When T was chosen longer than 200 ms it was found in preliminary experiments that the frequency fA had to be set so high",
)


def test_the_upper_boundary_was_measured_to_200_milliseconds_and_no_farther() -> None:
    assert all(f"{engine.DRAWN_MS:g} ms" in quote for quote in BEYOND)


def test_the_listener_decides_only_in_the_middle() -> None:
    for gap in range(60, 401, 10):
        for half in range(31):
            whole, voice = (figures(Tune(gap, half / 2, listen)) for listen in ("whole", "voice"))
            assert whole.region == voice.region
            if whole.region == "either":
                assert (whole.heard, voice.heard) == ("gallop", "voices")
            else:
                assert whole.heard == voice.heard == whole.region


def test_quicker_or_wider_never_joins_two_voices_again() -> None:
    order = {"gallop": 0, "either": 1, "voices": 2}
    for interval in range(16):
        ranks = [order[region(gap, interval)] for gap in range(400, 59, -5)]
        assert ranks == sorted(ranks)
    for gap in range(60, 401, 20):
        ranks = [order[region(gap, half / 2)] for half in range(31)]
        assert ranks == sorted(ranks)


def test_a_boundary_itself_leaves_the_choice() -> None:
    assert region(100, 3) == region(100, 1) == region(200, 15) == "either"


def test_the_page_s_three_buttons_show_the_three_cases() -> None:
    assert figures(Tune(300, 7, "whole")).heard == "gallop"
    assert region(180, 7) == "either"
    assert region(110, 7) == "voices"


def test_at_110_milliseconds_the_low_voice_has_two_to_three_tones_a_second() -> None:
    shown = figures(Tune(110, 7))
    assert f"{shown.per_s:.1f}" == "9.1"
    assert f"{shown.low_per_s:.1f}" == "2.3"
    assert holds_st(110) == 3


def test_what_a_listener_reports_fits_where_the_chart_allows_it() -> None:
    assert fits(Tune(250, 7), "gallop") and fits(Tune(250, 7), "voices")
    assert fits(Tune(110, 7), "voices") and not fits(Tune(110, 7), "gallop")
    assert fits(Tune(110, 0.5), "gallop") and not fits(Tune(110, 0.5), "voices")


@pytest.mark.parametrize(
    "change", [{"gap_ms": 59}, {"gap_ms": 401}, {"gap_ms": math.nan}, {"interval_st": -0.1}, {"interval_st": 15.1}]
)
def test_it_refuses_what_lies_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        replace(PAGE, **change)


def test_it_refuses_another_way_of_listening() -> None:
    with pytest.raises(ValueError, match="the whole or one voice"):
        Tune(listen="none")  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    checked = {r.key: r for r in results("twostreams")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [r.key for r in checked.values() if r.derived] == ["octave", "low_voice"]
    values = {key: r.measured for key, r in checked.items()}
    assert values["line"] == pytest.approx(12)
    assert values["trill"] == pytest.approx(2)
    assert f"{values['prelude']:.2f}" == "9.09"
    assert f"{values['fifth']:.1f}" == "1498.3"
    assert values["octave"] == pytest.approx(180)
    assert values["low_voice"] == pytest.approx(2)


def test_the_sources_have_the_numbers_the_page_states() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for said in (
        "Ic = 0.15 (T-100)",
        "about 1 semitone",
        "between 2 and 3 semitones",
        "[Tempo] 9.1 … [T ms] 110",
        "[Tempo] 3.1 … [T ms] 322 [no] 20",
        "twice as fast as",
    ):
        assert said in quotes
    # The page's tones are van Noorden's: 1 kHz the low one, 40 ms each.
    assert (engine.LOW_HZ, engine.TONE_MS) == (1000, 40)
