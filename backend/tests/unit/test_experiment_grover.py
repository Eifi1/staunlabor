"""Grover's search: the engine against the full register of amplitudes, and every figure in the page's prose."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import grover_figures
from staunlabor.domain.experiments import grover_search as g

MILLION = g.Setup(qubits=20)
SIXTY_FOUR = g.Setup(qubits=6)

#: Figgatt and others 2017, one round on three real qubits: how often the full box came out, by the two ways the
#: question was built, and what their paper gives for the calculation and for one question by hand.
MEASURED = (0.389, 0.437)
CALCULATED, BY_HAND = 0.781, 0.25


def _chances(s: g.Setup, rounds: int) -> list[float]:
    return [g.chance(s, state) for state in g.walk(s, 2 * rounds)[::2]]


def test_the_two_amplitudes_are_those_of_the_whole_register_flipped_and_mirrored_box_by_box():
    for qubits, hits, box in ((2, 1, 3), (3, 2, 8), (4, 1, 11), (5, 3, 30), (6, 3, 1)):
        s = g.Setup(qubits, hits, box)
        full = set(g.full_boxes(s))
        assert len(full) == hits and box in full
        register = [1 / math.sqrt(2**qubits)] * 2**qubits
        for half, state in enumerate(g.walk(s, 20)):
            for number, amplitude in enumerate(register, start=1):
                assert amplitude == pytest.approx(state.full if number in full else state.empty, abs=1e-12)
            assert sum(a**2 for a in register) == pytest.approx(1, abs=1e-12)
            if half % 2 == 0:
                register = [-a if n in full else a for n, a in enumerate(register, start=1)]
            else:
                middle = sum(register) / len(register)
                register = [2 * middle - a for a in register]


def test_the_chance_is_the_sine_squared_of_the_page_s_formula():
    for qubits, hits in itertools.product((2, 3, 4, 6, 11, 20), (1, 2, 3)):
        s = g.Setup(qubits, hits, 1)
        theta = math.asin(math.sqrt(hits / 2**qubits))
        for r, p in enumerate(_chances(s, g.last_round(s))):
            assert p == pytest.approx(math.sin((2 * r + 1) * theta) ** 2, abs=1e-9)


def test_the_best_round_is_the_first_crest_and_the_page_walks_past_the_second():
    for qubits, hits in itertools.product(range(2, 21), (1, 2, 3)):
        s = g.Setup(qubits, hits, 1)
        chances = _chances(s, g.last_round(s))
        climbs = next(r for r in range(len(chances)) if chances[r + 1] <= chances[r] + 1e-12)
        assert climbs == g.best_round(s) == grover_figures(s, 0).best
        if qubits >= 5:
            assert g.best_round(s) == pytest.approx(math.pi / 4 * math.sqrt(2**qubits / hits), abs=1)
    # Half of the boxes full, or more: no round is better than a blind draw.
    for hits in (2, 3):
        s = g.Setup(2, hits, 1)
        assert g.best_round(s) == 0 and max(_chances(s, 6)) <= hits / 4 + 1e-12


def test_four_boxes_take_one_question_and_the_steps_are_those_of_the_text():
    s = g.Setup(qubits=2, box=3)
    start, flipped, mirrored = g.walk(s, 2)
    assert (start.full, start.empty) == (0.5, 0.5) and (flipped.full, flipped.empty) == (-0.5, 0.5)
    assert g.mean(s, flipped) == 0.25 and (mirrored.full, mirrored.empty) == (1.0, 0.0)


def test_a_flip_changes_no_chance_and_the_start_is_a_blind_draw():
    for s in (g.Setup(), SIXTY_FOUR, MILLION, g.Setup(5, 3, 2)):
        states = g.walk(s, 40)
        assert g.chance(s, states[0]) == pytest.approx(s.hits / 2**s.qubits)
        assert grover_figures(s, 0).classical == pytest.approx(s.hits / 2**s.qubits)
        assert all(g.chance(s, a) == g.chance(s, b) for a, b in zip(states[::2], states[1::2], strict=False))


def test_a_million_boxes_take_804_rounds_instead_of_half_a_million_boxes():
    f = grover_figures(MILLION, 2 * 804)
    assert 1_000_000 < f.boxes < 1_050_000 and f.best == f.asked == 804 and round(f.best, -2) == 800
    assert round(math.pi / 4 * 1024, 1) == 804.2
    assert f.chance > 0.999999
    assert f.classical_mean == pytest.approx(500_000, rel=0.05)
    # Counted as two looks a round.
    assert 2 * f.best == 1608
    # Four full boxes, the same 804 rounds: less than one in a million.
    assert math.sin(1609 * math.asin(math.sqrt(4 / 2**20))) ** 2 < 1e-6
    # A hundred times as many boxes, ten times as many rounds.
    assert math.sqrt(100) == 10
    # An ordered list of a million: halved twenty times.
    assert 2**19 < 1_000_000 <= 2**20


def test_stopping_early_and_starting_again_takes_706_rounds_on_average():
    p = grover_figures(MILLION, 2 * 596).chance
    assert f"{p:.4f}" == "0.8442" and round(596 / p) == 706


def test_too_many_rounds_spoil_it():
    f = grover_figures(MILLION, 2 * 1448)
    assert math.isqrt(2 * 2**20) == 1448 and f.chance < 0.095 and f"{f.chance:.4f}" == "0.0945"


def test_64_boxes_by_hand_and_by_rounds_as_the_trick_tells_it():
    chances = _chances(SIXTY_FOUR, 12)
    assert g.best_round(SIXTY_FOUR) == 6
    assert f"{100 * chances[6]:.1f}" == "99.7" and f"{100 * chances[12]:.2f}" == "0.01"
    states = g.walk(SIXTY_FOUR, 12)
    assert states[0].full == 1 / 8 and 0.22 < states[2].full - states[0].full < 1 / 4 and states[12].full > 0.99
    assert 14 < math.degrees(2 * math.asin(1 / 8)) < 14.5
    assert all(g.classical(SIXTY_FOUR, q) == pytest.approx((q + 1) / 64) for q in range(64))
    assert g.classical(SIXTY_FOUR, 200) == 1


def test_by_hand_the_chance_and_the_mean_are_those_of_every_order_the_boxes_can_be_opened_in():
    for hits in (1, 2, 3):
        s = g.Setup(3, hits, 1)
        firsts = [min(places) for places in itertools.combinations(range(1, 9), hits)]
        assert grover_figures(s, 0).classical_mean == pytest.approx(sum(firsts) / len(firsts))
        for q in range(9):
            assert g.classical(s, q) == pytest.approx(sum(first <= q + 1 for first in firsts) / len(firsts))


def test_the_real_machine_with_eight_boxes_did_better_than_by_hand_and_worse_than_the_calculation():
    f = grover_figures(g.Setup(qubits=3, box=3), 2)
    assert f"{f.chance:.3f}" == "0.781" and f.chance == pytest.approx(CALCULATED, abs=5e-4)
    assert f.classical == BY_HAND
    assert all(BY_HAND < share < CALCULATED for share in MEASURED)
    assert [f"{100 * share:.0f}" for share in MEASURED] == ["39", "44"]
    assert grover_figures(g.Setup(3, 2, 3), 2).chance == pytest.approx(1)


def test_a_later_crest_can_be_higher_than_the_first():
    # Why the page says "the first peak" and not "the best there is".
    chances = _chances(g.Setup(qubits=3, box=3), 6)
    assert g.best_round(g.Setup(qubits=3, box=3)) == 2 and chances[6] > chances[2]


def test_measurements_fall_by_the_squares_of_the_amplitudes():
    s = g.Setup(4, 2, 11)
    state = g.walk(s, 2)[-1]
    count = [0] * 17
    draws = 40_000
    for seed in range(draws):
        count[g.measure(s, state, seed)] += 1
    assert count[0] == 0 and sum(count) == draws
    for number in range(1, 17):
        p = (state.full if number in g.full_boxes(s) else state.empty) ** 2
        assert count[number] / draws == pytest.approx(p, abs=0.012)


def test_the_page_s_first_measurement_misses_at_the_start_and_hits_at_the_best_round():
    s = g.Setup()
    states = g.walk(s, 6)
    assert g.measure(s, states[0], g.EXHIBIT_SEED) != s.box
    assert g.measure(s, states[6], g.EXHIBIT_SEED) == s.box


def test_the_engine_refuses_what_is_no_search():
    for qubits in (1, 21, 4.0, True):
        with pytest.raises(ValueError, match="2 to 20 qubits"):
            g.Setup(qubits=qubits)  # type: ignore[arg-type]
    for hits in (0, 4):
        with pytest.raises(ValueError, match="one to 3 boxes"):
            g.Setup(hits=hits)
    for box in (0, 17):
        with pytest.raises(ValueError, match="one of the boxes"):
            g.Setup(box=box)
    for halves in (-1, 10_001, 0.5):
        with pytest.raises(ValueError, match="0 to 10000 half rounds"):
            g.walk(g.Setup(), halves)  # type: ignore[arg-type]
    for seed in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            g.measure(g.Setup(), g.State(0.25, 0.25), seed)  # type: ignore[arg-type]
    assert max(2 * g.last_round(g.Setup(20, hits, 1)) for hits in (1, 2, 3)) == 6436 < g.MOST_HALVES


def test_every_check_holds_and_none_is_derived():
    found = {r.key: r for r in results("grover")}
    assert list(found) == ["four", "eight", "blind", "million", "early", "late"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in found.values())
