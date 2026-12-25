"""The candles that flicker in time: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: one and two candles burn still, three pulse 9.8 times a
second, twelve 8.5, thirteen no more in this model; two bundles of six pulse 9.6 times alone, together below 2.3 cm from
any start and 10.1 times, in turn from 3.1 cm on and 11.9 times at 4 cm; in between either, 18.3 times in turn at 2.5 cm;
the leap at 3.0 cm and from 10.3 to 14.2; what is measured, against what the page quotes; the step halved; the refusals;
and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import candle_oscillator as e

pytestmark = pytest.mark.unit

#: Gergely and others 2022: three candles, Hz, mean and scatter; the ring that still flickered; where the rhythm leapt, cm.
THREE_HZ, THREE_SCATTER_HZ = 10.19, 0.29
RING_OF, RING_HZ = 14, 8.05
LEAP_CM = (3, 4)
#: Manoj and others 2018, bundles of four: their beat alone, Hz; in step up to, in turn from and to, cm.
FOUR_HZ, FOUR_SCATTER_HZ = 11.6, 0.3
IN_STEP_TO_CM, IN_TURN_FROM_CM, IN_TURN_TO_CM = 1, 2, 5


def _after(setup: e.Setup, seconds: float = 4.0) -> e.Reading:
    return e.reading(e.advance(e.begin(setup), setup, seconds), setup)


def _alone(candles: int) -> float | None:
    return e.alone_hz(e.Setup(bundles=1, candles=candles))


def test_one_and_two_candles_burn_still_and_three_pulse_9_8_times_a_second():
    assert _alone(1) is None and _alone(2) is None
    assert f"{_alone(3):.1f}" == "9.8"
    assert e.least_flickering() == 3
    one = e.Setup(bundles=1, candles=1)
    run = e.begin(one)
    heats = [e.reading(e.advance(run, one, s), one).heat for s in (0.0, 0.5, 2.0)]
    assert max(heats) - min(heats) < 1e-9
    assert e.reading(e.advance(run, one, 2.0), one).hz is None


def test_more_candles_pulse_more_slowly_from_four_on():
    rates = [_alone(n) or 0.0 for n in range(3, 13)]
    assert rates[1] == max(rates) and f"{rates[1]:.1f}" == "10.0"
    assert all(a > b for a, b in itertools.pairwise(rates[1:]))
    assert f"{rates[3]:.1f}" == "9.6" and f"{rates[-1]:.1f}" == "8.5"
    # The model's flame falls still at thirteen, which real ones do not.
    assert e._alone(e.A_V_CANDLE * 13)[1] is None


def test_the_step_is_fine_enough(monkeypatch):
    lone, near = _alone(6), _after(e.Setup(distance_cm=2.5, lag=0.1)).hz
    monkeypatch.setattr(e, "STEP", e.STEP / 2)
    e._alone.cache_clear()
    try:
        assert _alone(6) == pytest.approx(lone, rel=1e-4)
        assert _after(e.Setup(distance_cm=2.5, lag=0.1)).hz == pytest.approx(near, rel=1e-4)
    finally:
        monkeypatch.undo()
        e._alone.cache_clear()


def test_below_2_3_cm_they_pulse_together_from_any_start():
    for distance in (2.0, 2.2, 2.3):
        for lag in (0.02, 0.1, 0.25, 0.4, 0.5):
            assert (_after(e.Setup(distance_cm=distance, lag=lag)).lag or 0.0) < 0.01, (distance, lag)
    assert f"{_after(e.Setup(), 8.0).hz:.1f}" == "10.1"
    # Within a second they are nearly together: a tenth and more of a pulse's lag is gone.
    assert (_after(e.Setup(), 1.0).lag or 0.0) < 0.03


def test_from_3_1_cm_on_they_pulse_in_turn_from_any_start():
    for distance in (3.1, 3.5, 4.0, 5.0):
        for lag in (0.02, 0.1, 0.25, 0.4, 0.5):
            assert (_after(e.Setup(distance_cm=distance, lag=lag), 8.0).lag or 0.0) > 0.48, (distance, lag)
    assert f"{_after(e.Setup(distance_cm=4.0)).hz:.1f}" == "11.9"
    # At 8 cm the neighbour is weak: after eight seconds it is still not quite half a pulse.
    assert 0.38 < (_after(e.Setup(distance_cm=8.0), 8.0).lag or 0.0) < 0.45


def test_in_between_the_start_decides():
    assert (_after(e.Setup(distance_cm=2.5, lag=0.1)).lag or 0.0) < 0.01
    # The leap's check case: from the same start together at 2.9 cm, in turn at 3.1.
    assert (_after(e.Setup(distance_cm=2.9, lag=0.1), 8.0).lag or 0.0) < 0.01
    turned = _after(e.Setup(distance_cm=2.5, lag=0.25))
    assert (turned.lag or 0.0) > 0.49
    assert f"{turned.hz:.1f}" == "18.3"
    # Nearly twice as often as alone.
    assert 1.85 < turned.hz / (_alone(6) or 1.0) < 1.95


def test_the_frequency_leaps_where_the_rhythm_does():
    assert f"{e.leap_cm():.1f}" == "3.0"
    before, after = e.settled(3.0), e.settled(3.05)
    assert (before.lag or 0.0) < 0.1 and (after.lag or 0.0) > 0.49
    assert f"{before.hz:.1f}" == "10.3" and f"{after.hz:.1f}" == "14.2"
    rates = [e.settled(x).hz or 0.0 for x in (3.25, 4.0, 5.0, 6.0, 7.0)]
    assert all(a > b for a, b in itertools.pairwise(rates)) and rates[-1] > (_alone(6) or 0.0)


def test_what_the_page_quotes_of_the_measurements():
    assert abs((_alone(3) or 0.0) - THREE_HZ) < 2 * THREE_SCATTER_HZ
    # Four candles are quicker than the model has them, by more than the scatter.
    assert f"{_alone(4):.1f}" == "10.0" and (_alone(4) or 0.0) < FOUR_HZ - 3 * FOUR_SCATTER_HZ
    # A real ring of 14 flickers, where the model's flame is still.
    assert RING_HZ > 0 and e._alone(e.A_V_CANDLE * RING_OF)[1] is None
    # The model's leap is at the near edge of the one experiment's range; in the other the bundles took turns sooner.
    assert round(e.leap_cm()) == LEAP_CM[0] and IN_STEP_TO_CM < IN_TURN_FROM_CM < e.leap_cm() < LEAP_CM[1]
    # Beyond 5 cm real bundles kept no common beat; the model's still take turns.
    assert (_after(e.Setup(distance_cm=IN_TURN_TO_CM + 1.0), 8.0).lag or 0.0) > 0.4
    # Together real ones pulse more slowly than alone, these a little faster.
    assert (_after(e.Setup(), 8.0).hz or 0.0) > (_alone(6) or 0.0)


def test_with_no_air_between_them_the_lag_stays():
    apart = e.Setup(coupled=False)
    for seconds in (1.0, 5.0, 20.0):
        reading = _after(apart, seconds)
        assert reading.lag == pytest.approx(0.25, abs=0.005)
        assert reading.hz == pytest.approx(_alone(6), rel=1e-4)


def test_a_breath_is_forgiven_near_and_parts_them_further_off():
    near = e.Setup()
    run = e.breath(e.advance(e.begin(near), near, 6.0))
    assert (e.reading(e.advance(run, near, 3.0), near).lag or 0.0) < 0.01
    far = e.Setup(distance_cm=4.0)
    assert (e.reading(e.advance(run, far, 3.0), far).lag or 0.0) > 0.49
    # And back again: brought near, two in turn at 4 cm keep it until 2.4 cm, and lose it at 2.3.
    run = e.advance(run, far, 3.0)
    for distance, together in ((3.0, False), (2.5, False), (2.4, False), (2.3, True)):
        setup = e.Setup(distance_cm=distance)
        run = e.advance(e.breath(run), setup, 4.0)
        assert ((e.reading(run, setup).lag or 0.0) < 0.05) is together, distance


def test_the_model_s_flame_swings_wider_than_a_real_one():
    """Alone, six candles' flame runs from 1.1 to 6.4 times the room's temperature: at 293 K up to 1900 K, and nearly out."""
    six = e.Setup(bundles=1, candles=6)
    run, heats = e.begin(six), []
    for _ in range(400):
        run = e.advance(run, six, 0.0005)
        heats.append(e.reading(run, six).heat)
    assert f"{min(heats):.1f}" == "1.1" and f"{max(heats):.1f}" == "6.4"
    assert 1850 < 293 * max(heats) < 1900


def test_a_step_is_0_38_milliseconds():
    assert f"{1000 * e.STEP * e.UNIT_S:.2f}" == "0.38"


def test_runs_go_on_the_same_in_small_pieces():
    setup = e.Setup(distance_cm=3.3)
    whole = e.advance(e.begin(setup), setup, 1.0)
    pieces = e.begin(setup)
    for _ in range(64):
        pieces = e.advance(pieces, setup, 1 / 64)
    assert pieces == whole and whole.steps == math.floor(1 / (e.STEP * e.UNIT_S))


def test_the_refusals():
    for bad, words in (
        ({"bundles": 3}, "one bundle or two"),
        ({"candles": 0}, "1 to 12 candles"),
        ({"candles": 13}, "1 to 12 candles"),
        ({"distance_cm": 1.9}, "2 to 8 cm"),
        ({"distance_cm": math.nan}, "2 to 8 cm"),
        ({"lag": 0.6}, "0.02 to 0.5"),
    ):
        with pytest.raises(ValueError, match=words):
            e.begin(e.Setup(**bad))
    with pytest.raises(ValueError, match="60 seconds"):
        e.advance(e.begin(e.Setup()), e.Setup(), 61.0)


def test_the_checks_say_what_their_words_state():
    found = {r.key: r for r in results("candlesync")}
    assert list(found) == ["least", "three", "still", "together", "in_turn", "leap"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["least"].measured == 3
    assert f"{found['three'].measured:.2f}" == "9.80"
    assert f"{found['still'].expected:.2f}" == "6.66"
    assert f"{e.C * (found['still'].expected - 1):.2f}" == "28.86"
    assert f"{found['leap'].measured:.1f}" == "3.0"
    assert [key for key, r in found.items() if r.derived] == ["still"]
