"""Noise one does not hear, against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace
from functools import cache

import pytest

from staunlabor.domain.checks import fmradio as checks
from staunlabor.domain.experiments import frequency_modulation as engine

pytestmark = pytest.mark.unit

PAGE = engine.Broadcast()
#: Armstrong (1936), p. 728: how strong a second station may be against the first, in the height and in the beat, percent.
ARMSTRONG_PERCENT = (1, 50)


@cache
def run(kind: str, strength: float, spread: int = 5, piece: int = 0) -> engine.RadioFigures:
    b = engine.Broadcast(kind, strength, spread)
    return engine.figures(b, engine.height(b, piece), engine.beat(b, piece))


def test_the_page_starts_with_a_crackle_a_fifth_as_strong_and_radios_swing_of_75_khz():
    assert (PAGE.kind, PAGE.strength, PAGE.spread * engine.AUDIO_KHZ) == ("crackle", 0.2, 75)


def test_there_the_tune_stands_27_db_above_the_crackle_in_the_height_and_46_in_the_beat():
    f = run("crackle", 0.2)
    assert (f"{f.height_db:.0f}", f"{f.beat_db:.0f}") == ("27", "46")


def test_in_a_hiss_a_tenth_as_strong_it_is_15_0_against_34_3_db():
    f = run("hiss", 0.1)
    assert (f"{f.height_db:.1f}", f"{f.beat_db:.1f}") == ("15.0", "34.3")


def test_the_formula_gives_18_8_db_at_five_times_the_highest_tone_and_4_8_at_once():
    assert (f"{run('hiss', 0.1).gain_db:.1f}", f"{run('hiss', 0.1, 1).gain_db:.1f}") == ("18.8", "4.8")
    assert 10 ** (run("hiss", 0.1).gain_db / 10) == pytest.approx(75)


def test_the_beats_receiver_does_0_6_db_better_than_the_formula():
    height, beat = (next(c for c in checks.CASES if c.key == key) for key in ("height", "beat"))
    assert f"{beat.measured() - beat.expected():.1f}" == "0.6"
    assert height.measured() == pytest.approx(height.expected(), abs=0.05)


def test_a_weak_hiss_keeps_to_the_formula_within_1_4_db_at_every_swing():
    for spread in range(1, 6):
        f = run("hiss", 0.1, spread)
        assert 0 < f.beat_db - f.height_db - f.gain_db < 1.4


def test_the_beat_loses_its_lead_in_a_strong_hiss():
    leads = [run("hiss", r).beat_db - run("hiss", r).height_db for r in (0.1, 0.2, 0.3, 0.5)]
    assert leads == sorted(leads, reverse=True)
    assert f"{leads[0]:.0f}" == "19"
    assert f"{leads[2]:.0f}" == "3"


def test_the_lead_over_a_crackle_shrinks_from_19_db_at_20_percent_to_3_at_50():
    # Long before the crackle is as strong as the station.
    leads = [run("crackle", r).beat_db - run("crackle", r).height_db for r in (0.2, 0.5)]
    assert [f"{lead:.0f}" for lead in leads] == ["19", "3"]


def test_in_a_hiss_of_20_percent_a_smaller_swing_reads_more_clearly():
    # 45 kHz against 75: the wider receiver takes in more noise.
    assert (f"{run('hiss', 0.2, 3).beat_db:.0f}", f"{run('hiss', 0.2, 5).beat_db:.0f}") == ("22", "18")


def test_the_receivers_are_30_and_180_khz_wide_six_times():
    f = run("hiss", 0.1)
    assert (f.height_khz, f.beat_khz, f.beat_khz / f.height_khz) == (30, 180, 6)


def test_a_station_half_as_strong_turns_the_hand_by_30_degrees_at_most_and_a_full_tone_by_30_turns():
    f = run("station", 0.5)
    assert f.turn_deg == pytest.approx(30)
    assert f"{f.tune_turns:.0f}" == "30"
    # Of the way to either side, a third of a hundredth.
    assert f"{100 * f.turn_deg / (360 * f.tune_turns):.1f}" == "0.3"
    b = engine.Broadcast("station", 0.5)
    r = engine.beat(b, 0)
    widest = max(abs(math.degrees(math.atan2(y, x))) for x, y in zip(r.along, r.across, strict=True))
    assert 29.9 < widest <= 30 + 1e-9
    sizes = [math.hypot(x, y) for x, y in zip(r.along, r.across, strict=True)]
    assert (min(sizes), max(sizes)) == (pytest.approx(0.5, abs=1e-3), pytest.approx(1.5, abs=1e-3))


def test_a_second_station_half_as_strong_ruins_the_height_and_is_26_db_down_in_the_beat():
    f = run("station", 0.5)
    assert abs(f.height_db) < 1
    assert f"{f.beat_db:.0f}" == "26"
    # In the height it may have only two to three percent to disturb as little; Armstrong's bound there is one.
    assert run("station", 0.03).height_db < f.beat_db < run("station", 0.02).height_db
    assert ARMSTRONG_PERCENT == (1, 50)


def heard(strength: float, spread: int = 5) -> tuple[float, float]:
    """How alike the beat's reading is to the station's own tune and to the second one's, 1 for the same."""
    out = engine.beat(engine.Broadcast("station", strength, spread), 0).out
    rate = 2000 * engine.AUDIO_KHZ
    other = [engine.tune(engine.OTHER_HZ, (m + 0.5) / rate) for m in range(len(out))]

    def alike(tune: list[float]) -> float:
        return sum(a * o for a, o in zip(tune, out, strict=True)) / math.sqrt(
            sum(a * a for a in tune) * sum(o * o for o in out)
        )

    return alike(engine.sent(0)), alike(other)


def test_the_clearly_stronger_station_wins_the_beat():
    ours, other = heard(1.5)
    assert other > 0.9
    assert abs(ours) < 0.1


@pytest.mark.parametrize("spread", [1, 5])
def test_between_95_and_120_percent_neither_station_clearly_wins_the_beat(spread: int):
    # The page's band (`EVEN` in fmradio-page.tsx): inside it neither tune makes up three quarters of what is read ...
    for strength in (0.95, 1.0, 1.05, 1.1):
        assert max(heard(strength, spread)) < 0.75
    # ... and from its upper edge on the second one does, the first being lost.
    ours, other = heard(1.2, spread)
    assert other > 0.75
    assert abs(ours) < 0.1


def test_nothing_disturbs_where_there_is_no_disturbance():
    for kind in engine.KINDS:
        f = run(kind, 0.0)
        assert (f.height_db, f.beat_db, f.turn_deg) == (None, None, 0)


def test_there_is_no_most_turn_once_the_other_is_as_strong():
    assert run("station", 1.0).turn_deg is None


def test_the_tune_never_goes_beyond_its_full_and_begins_and_ends_each_note_in_silence():
    for piece in range(engine.PIECES):
        x = engine.sent(piece)
        assert len(x) == 18_000
        assert max(map(abs, x)) < 1
        assert abs(x[0]) < 1e-3
        assert abs(x[8999]) < 1e-3


def test_a_crackle_bursts_twenty_times_a_second_and_dies_in_milliseconds():
    b = engine.Broadcast("crackle", 1.0)
    noise = [math.hypot(x - 1, y) for x, y in zip(engine.beat(b, 0).along, engine.beat(b, 0).across, strict=True)]
    # A tenth of a burst's start is left after 3.5 ms, so most of the time is quiet.
    assert engine.BURST_S * math.log(10) == pytest.approx(0.00345, abs=1e-5)
    assert sum(size < 0.1 for size in noise) / len(noise) > 0.8
    assert 1 / engine.BURST_EVERY_S == 20


def test_every_piece_has_a_noise_of_its_own():
    b = engine.Broadcast("hiss", 0.1)
    assert engine.height(b, 0).across[:3] != engine.height(b, 1).across[:3]


@pytest.mark.parametrize(
    "change",
    [
        {"kind": "storm"},
        {"strength": -0.1},
        {"strength": 1.6},
        {"strength": math.nan},
        {"spread": 0},
        {"spread": 6},
        {"spread": 2.5},
    ],
)
def test_what_is_out_of_range_is_refused(change: dict):
    with pytest.raises(ValueError, match=r"disturbance|swing"):
        replace(PAGE, **change)


def test_a_piece_the_tune_does_not_have_is_refused():
    with pytest.raises(ValueError, match="four pieces"):
        engine.height(PAGE, 4)


def test_every_check_holds():
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        assert abs(measured - expected) <= case.tolerance * abs(expected), case.key
