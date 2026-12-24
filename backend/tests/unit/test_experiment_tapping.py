"""The beat in the head (``beat_keeping.py``, the page ``tapping``): the closed forms against drawn taps, the
reading of a run against taps set by hand, and every figure the page states."""

from __future__ import annotations

import itertools
import math
import statistics

import pytest

from staunlabor.domain.experiments import beat_keeping as engine
from staunlabor.domain.experiments.beat_keeping import Tapper, figures, lost_ms, read, taps, wander_ms

START = Tapper()
#: Baer et al. 2013, Table 1 and the slopes: what the page quotes beside the constant in the engine.
MUSICIANS_MS = 689.74
SLOPES = {"untrained": 0.00236, "trained": 0.00124}
#: Delignières et al. 2009: ten people tapped this long before the click on average, ms, at so many clicks a second.
LEAD_MS, LEAD_PEOPLE, LEAD_HZ = 87, 10, 1.25
#: Wing and Kristofferson's shortest and longest beat, ms.
WING_BEATS_MS = (180, 400)
#: The usual range of the share taken back (van der Steen and Keller 2013).
USUAL_CATCH = (0.2, 0.8)
RUNS = [taps(START, seed) for seed in range(3000)]


def offset(times: tuple[float, ...], beat: int) -> float:
    return times[beat] - beat * START.beat_ms


# ── the model ────────────────────────────────────────────────────────────────


def test_an_interval_scatters_with_the_clock_and_twice_the_hand() -> None:
    t = Tapper(beat_ms=600, clock_pct=4, hand_ms=12)
    assert figures(t).interval_ms == pytest.approx(math.sqrt(24**2 + 2 * 12**2))
    assert figures(t).related == pytest.approx(-(12**2) / (24**2 + 2 * 12**2))


def test_with_neither_clock_nor_hand_nothing_scatters_and_nothing_is_related() -> None:
    f = figures(Tapper(clock_pct=0, hand_ms=0))
    assert f.related is None
    assert (f.interval_ms, f.together_ms, f.alone_ms) == (0, 0, 0)


@pytest.mark.parametrize("beats", [0, 1, 10, 30])
def test_drawn_taps_scatter_about_the_click_as_the_closed_form_says(beats: int) -> None:
    drawn = [offset(times, engine.WITH_CLICK - 1 + beats) for times in RUNS]
    assert statistics.pstdev(drawn) == pytest.approx(wander_ms(START, beats), rel=0.04)
    assert abs(statistics.fmean(drawn)) < 4 * wander_ms(START, beats) / math.sqrt(len(RUNS))


def test_drawn_neighbouring_intervals_are_related_as_the_model_says() -> None:
    t = Tapper(beat_ms=400, clock_pct=5, hand_ms=20)
    pairs = []
    for seed in range(1500):
        times = taps(t, seed)[engine.WITH_CLICK :]
        gaps = [b - a - 400 for a, b in itertools.pairwise(times)]
        pairs += list(itertools.pairwise(gaps))
    before, after = zip(*pairs, strict=True)
    assert statistics.correlation(before, after) == pytest.approx(-1 / 3, abs=0.015)


def test_a_wrong_tempo_adds_up_in_step_with_the_beats() -> None:
    t = Tapper(clock_pct=0, hand_ms=0, tempo_pct=-2)
    times = taps(t, 1)
    assert times[engine.WITH_CLICK - 1] == pytest.approx(15 * 700)
    assert times[-1] - 45 * 700 == pytest.approx(lost_ms(t, 30)) == pytest.approx(-420)
    assert figures(t).pace_ms == pytest.approx(686)


def test_the_same_seed_gives_the_same_taps() -> None:
    assert taps(START, 7) == taps(START, 7) != taps(START, 8)
    assert len(taps(START, 7)) == 46


# ── the reading ──────────────────────────────────────────────────────────────


def test_a_run_set_by_hand_is_read_as_it_was_set() -> None:
    # 20 ms before every click, then every beat 10 ms too long.
    with_click = [i * 700 - 20 for i in range(16)]
    alone = [with_click[-1] + 710 * n for n in range(1, 31)]
    r = read(700, [*with_click, *alone])
    assert (r.lead_ms, r.together_ms, r.pace_ms, r.interval_ms) == (-20, 0, 710, 0)
    assert (r.beats, r.drift_ms, r.double, r.missed) == (30, 300, 0, 0)
    assert len(r.places) == 46


def test_a_drift_past_half_a_beat_is_counted_on_and_not_wrapped() -> None:
    times = [i * 700.0 for i in range(16)] + [15 * 700 + 640 * n for n in range(1, 31)]
    r = read(700, times)
    assert (r.beats, r.missed, r.drift_ms) == (30, 0, -1800)


def test_a_delay_of_the_machine_moves_the_lead_only() -> None:
    times = taps(START, 3)
    plain, late = read(700, times), read(700, [time + 60 for time in times])
    assert late.lead_ms == pytest.approx(plain.lead_ms + 60)
    for name in ("together_ms", "pace_ms", "interval_ms", "drift_ms"):
        assert getattr(late, name) == pytest.approx(getattr(plain, name))


def test_double_and_missing_taps_are_told_and_left_out_of_the_intervals() -> None:
    times = [i * 700.0 for i in range(46)]
    r = read(700, sorted([*times[:20], *times[21:], 30 * 700 + 90.0]))
    assert (r.double, r.missed, r.beats) == (1, 1, 30)
    assert (r.pace_ms, r.interval_ms, r.drift_ms) == (700, 0, 0)


def test_who_listens_first_has_missed_nothing_and_an_early_touch_is_no_tap() -> None:
    r = read(700, [-600, *[i * 700.0 for i in range(5, 46)]])
    assert (r.missed, len(r.places)) == (0, 41)


def test_too_few_taps_say_nothing() -> None:
    empty = read(700, [])
    assert (empty.places, empty.beats, empty.lead_ms, empty.pace_ms, empty.drift_ms) == ((), 0, None, None, None)
    clicks_only = read(700, [i * 700.0 for i in range(16)])
    assert clicks_only.lead_ms == 0
    assert (clicks_only.pace_ms, clicks_only.drift_ms, clicks_only.beats) == (None, None, 0)
    alone_only = read(700, [i * 700.0 for i in range(16, 46)])
    assert alone_only.lead_ms is None
    assert alone_only.drift_ms is None
    assert alone_only.pace_ms == 700


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"beat_ms": 399}, "400 to 1500 ms"),
        ({"beat_ms": 1501}, "400 to 1500 ms"),
        ({"clock_pct": 10.1}, "naught to 10 per cent"),
        ({"clock_pct": math.nan}, "naught to 10 per cent"),
        ({"hand_ms": -1}, "naught to 20 ms"),
        ({"catch": 0.05}, "a tenth to the whole"),
        ({"tempo_pct": -8.1}, "within 8 per cent"),
    ],
)
def test_a_tapper_out_of_bounds_is_refused(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        Tapper(**change)


def test_bad_seeds_beats_and_taps_are_refused() -> None:
    for seed in (-1, 2**32, 0.5, True):
        with pytest.raises(ValueError, match="32 bits"):
            taps(START, seed)  # type: ignore[arg-type]
    for beats in (-1, 1001, 1.5, True):
        with pytest.raises(ValueError, match="whole beats"):
            wander_ms(START, beats)  # type: ignore[arg-type]
    for beat in (399, 1501, math.inf):
        with pytest.raises(ValueError, match="400 to 1500 ms"):
            read(beat, [])
    for times in ([2.0, 1.0], [math.nan]):
        with pytest.raises(ValueError, match="one after another"):
            read(700, times)


# ── what the page says ───────────────────────────────────────────────────────


def test_the_starts_figures() -> None:
    f = figures(START)
    assert round(f.clock_ms) == 34
    assert round(f.interval_ms) == 35
    assert round(f.together_ms) == 40
    assert round(f.alone_ms) == 191
    assert round(100 * f.alone_ms / START.beat_ms) == 27
    assert f.related is not None
    assert round(f.related, 2) == -0.02


def test_the_shares_are_the_roots_of_the_measured_slopes() -> None:
    assert round(100 * math.sqrt(SLOPES["untrained"]), 2) == START.clock_pct == 4.86
    assert round(100 * math.sqrt(SLOPES["trained"]), 2) == 3.52
    assert round(wander_ms(Tapper(clock_pct=3.52), 30)) == 138


def test_the_measured_tempo_takes_the_untrained_a_whole_beat_ahead() -> None:
    short = START.beat_ms - engine.UNTRAINED_MS
    assert round(short) == 25
    assert round(100 * short / START.beat_ms, 1) == 3.5
    assert round(-figures(START).untrained_ms) == round(30 * short) == 745 > START.beat_ms
    assert round(START.beat_ms - MUSICIANS_MS) == 10
    # From the third beat on the wrong tempo has led further than the scatter.
    assert 2 * short < wander_ms(START, 2)
    assert 3 * short > wander_ms(START, 3)


def test_the_scatter_grows_by_the_root_alone() -> None:
    # Four times as many beats, about twice as far off.
    assert wander_ms(START, 120) / wander_ms(START, 30) == pytest.approx(2, abs=0.05)


def test_the_flash_stays_under_three_a_second_at_every_beat() -> None:
    assert 1000 / 400 == 2.5 < 3
    assert Tapper(beat_ms=400).beat_ms == 400


def test_the_models_first_run_on_the_page() -> None:
    r = read(700, taps(START, 1))
    assert r.drift_ms is not None
    assert round(r.drift_ms) == 257
    assert (r.beats, r.missed, r.double) == (30, 0, 0)


def test_what_the_page_quotes_from_the_studies() -> None:
    # Baer et al., Table 1: the untrained's means at 700 ms scatter by more than their mean error.
    assert round(34.88) == 35 > START.beat_ms - engine.UNTRAINED_MS
    assert 22 + 17 == 39
    # Wing and Kristofferson: four sessions of five blocks of eleven sequences; the correlation's SD in Tables 1 to 4.
    assert 4 * 5 * 11 == 220
    assert {round(sd, 1) for sd in (0.317, 0.338, 0.316, 0.292, 0.275, 0.324)} == {0.3}
    # Delignières et al.: ten people's scatter, 44.45 ± 14.63 ms: their mean's own error.
    assert round(100 * 14.63 / math.sqrt(10) / 44.45, 1) == 10.4
    # The same study's lead before the click, at 800 ms from click to click.
    assert (LEAD_MS, LEAD_PEOPLE, 1000 / LEAD_HZ) == (87, 10, 800)
    # The page's shortest beat is the longest of Wing and Kristofferson's.
    assert WING_BEATS_MS == (180, 400) and Tapper(beat_ms=WING_BEATS_MS[1]).beat_ms == 400
    assert USUAL_CATCH == (0.2, 0.8) and USUAL_CATCH[0] < START.catch < USUAL_CATCH[1]
    # The slider's hint, and the wait for the next frame.
    assert round(60_000 / 700) == 86
    assert math.ceil(1000 / 60) == 17


def test_from_beat_to_beat_the_start_is_within_five_per_cent() -> None:
    assert round(100 * figures(START).interval_ms / START.beat_ms) == 5
