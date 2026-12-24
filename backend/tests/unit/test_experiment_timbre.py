"""One tone made of many: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the shapes the
mixes add up to; the wave that repeats at the fundamental's rate with it and
without it, and twice as often with the even partials alone; the shares of the
power; the overshoot of 9.1 % and its limit; the swings of 1.71, 2.93 and 1.50 at
one and the same strength; the refusals; and the six checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import harmonic_timbre as m

pytestmark = pytest.mark.unit

TURNS = [i / 97 for i in range(97)]


def _mix(kind: str = "sawtooth", **change: object) -> m.Mix:
    return m.Mix(**{"levels": m.recipe(kind), "highest": 10, **change})  # type: ignore[arg-type]


def test_the_page_starts_with_a_single_partial_a_pure_tone():
    f = m.figures(m.Mix())
    assert (f.count, f.repeats_hz, f.top_hz, f.first_share) == (1, 220, 220, 1)
    assert f.rms == pytest.approx(1 / math.sqrt(2)) and f.peak == pytest.approx(1)


def test_the_mixes_are_the_series_of_the_three_shapes():
    assert m.recipe("square")[:5] == (1, 0, 1 / 3, 0, 1 / 5)
    assert m.recipe("triangle")[:5] == (1, 0, 1 / 9, 0, 1 / 25)
    assert m.recipe("sawtooth")[:5] == (1, 1 / 2, 1 / 3, 1 / 4, 1 / 5)
    # Added up far beyond ten partials, each comes to its shape, but at the jumps.
    for kind, crest, power in (("square", False, 1), ("triangle", True, 2), ("sawtooth", False, 1)):
        assert m.SHAPE_PHASE[kind] == ("crest" if crest else "start")
        wave = math.cos if crest else math.sin
        for turn in (0.05, 0.2, 0.31, 0.45, 0.62, 0.9):
            total = sum(
                wave(2 * math.pi * n * turn) / n**power for n in range(1, 40_000) if n % 2 or kind == "sawtooth"
            )
            assert total == pytest.approx(m.ideal(kind, turn), abs=2e-4), (kind, turn)


def test_ten_partials_already_lie_close_to_their_shape_away_from_the_jumps():
    for kind, far in (("triangle", 0.06), ("square", 0.15), ("sawtooth", 0.3)):
        mix = _mix(kind, phase=m.SHAPE_PHASE[kind])
        assert all(abs(m.pressure(mix, t) - m.ideal(kind, t)) < far for t in (0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.8))


def test_every_mix_repeats_after_one_period_of_the_fundamental():
    for kind in m.RECIPES:
        for phase in m.PHASES:
            mix = _mix(kind, phase=phase)
            assert all(m.pressure(mix, t + 1) == pytest.approx(m.pressure(mix, t), abs=1e-9) for t in TURNS)


def test_without_its_fundamental_the_wave_still_repeats_as_often():
    for highest in range(3, 11):
        assert m.figures(_mix(lowest=2, highest=highest)).repeats_hz == 220
    f = m.figures(_mix("square", lowest=2))
    assert (f.repeats_hz, f.count, f.first_share) == (220, 4, 0), "the odd ones from the third on: 660, 1100, …"
    # 440, 660 and 880 Hz: 220 times a second, though no 220 Hz is among them.
    assert m.figures(_mix(lowest=2, highest=4)).top_hz == 880


def test_the_even_partials_alone_repeat_twice_as_often():
    even = tuple(0.0 if n % 2 else 1.0 for n in range(1, 11))
    f = m.figures(m.Mix(levels=even, highest=10))
    assert (f.repeats_hz, f.count) == (440, 5)
    mix = m.Mix(levels=even, highest=10)
    assert all(m.pressure(mix, t + 0.5) == pytest.approx(m.pressure(mix, t), abs=1e-9) for t in TURNS)


def test_silence_has_no_pitch():
    for quiet in (m.Mix(lowest=2), m.Mix(levels=(0.0,) * 10, highest=10)):
        f = m.figures(quiet)
        assert (f.count, f.repeats_hz, f.top_hz, f.first_share, f.rms, f.peak) == (0, 0, 0, 0, 0, 0)


def test_the_fundamental_has_most_of_the_power_in_all_three():
    shares = {kind: f"{100 * m.figures(_mix(kind)).first_share:.1f}" for kind in m.RECIPES}
    assert shares == {"triangle": "98.6", "square": "84.5", "sawtooth": "64.5"}


def test_the_phases_change_the_swing_and_not_the_strength():
    f = {phase: m.figures(_mix(phase=phase)) for phase in m.PHASES}
    assert {k: f"{v.peak:.2f}" for k, v in f.items()} == {"start": "1.71", "crest": "2.93", "alternate": "1.50"}
    assert {f"{v.rms:.2f}" for v in f.values()} == {"0.88"}
    for phase, shown in f.items():
        mix = _mix(phase=phase)
        mean = sum(m.pressure(mix, i / 64) ** 2 for i in range(64)) / 64
        assert math.sqrt(mean) == pytest.approx(shown.rms), "the mean square, taken from the wave itself"


def test_with_odd_partials_alone_taking_turns_changes_nothing():
    """The page's hint says so: the even ones are the ones moved."""
    a, b = _mix("square", phase="start"), _mix("square", phase="alternate")
    assert all(m.pressure(a, t) == m.pressure(b, t) for t in TURNS)


def test_the_square_wave_overshoots_by_9_percent_however_many_partials_there_are():
    def over(odd: int) -> float:
        crest = math.pi / (2 * odd)
        total = sum(math.sin((2 * k - 1) * crest) / (2 * k - 1) for k in range(1, odd + 1))
        return 100 * (total - math.pi / 4) / (math.pi / 2)

    ten = 100 * (m.figures(_mix("square")).peak - math.pi / 4) / (math.pi / 2)
    assert ten == pytest.approx(over(5)) and f"{ten:.1f}" == "9.1"
    assert f"{over(5000):.2f}" == "8.95"


def test_refuses_what_is_no_mix():
    with pytest.raises(ValueError, match="triangle's, a square's or a sawtooth's"):
        m.recipe("flute")
    for bad in ((1.0,) * 9, (1.5, *(0.0,) * 9), (math.nan, *(0.0,) * 9)):
        with pytest.raises(ValueError, match="ten partials"):
            m.Mix(levels=bad)
    with pytest.raises(ValueError, match="in turn"):
        m.Mix(phase="random")
    for change in ({"lowest": 0}, {"highest": 11}):
        with pytest.raises(ValueError, match="1 to 10"):
            m.Mix(**change)
    for hz in (99.0, 881.0, math.nan):
        with pytest.raises(ValueError, match="100 to 880"):
            m.Mix(pitch_hz=hz)


def test_the_six_checks_hold_and_state_their_words_figures():
    found = {r.key: r for r in results("timbre")}
    assert list(found) == ["orchestra", "missing", "overshoot", "triangle", "crests", "same_power"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.derived for r in found.values()] == [False] * 3 + [True] * 3
    assert [f"{r.expected:.2f}" for r in found.values()] == ["1760.00", "100.00", "8.95", "98.55", "2.93", "0.88"]
    assert [f"{r.measured:.2f}" for r in found.values()] == ["1760.00", "100.00", "9.12", "98.57", "2.93", "0.88"]
