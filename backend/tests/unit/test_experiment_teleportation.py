"""Sent, not copied: every figure the page's texts state."""

import cmath
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import quantum_teleportation as e

PAGE = e.Sending()
SILENT = replace(PAGE, phone="silent")
SEED = e.EXHIBIT_SEED
DIRECTIONS = [(tilt, turn) for tilt in (0.0, 37.0, 90.0, 143.0, 180.0) for turn in (0.0, 71.0, 200.0, 360.0)]
R = math.sqrt(0.5)


def state(tilt: float, turn: float) -> tuple[complex, complex]:
    half = math.radians(tilt) / 2
    return complex(math.cos(half)), cmath.exp(1j * math.radians(turn)) * math.sin(half)


def on_sphere(a: complex, b: complex) -> tuple[float, float, float]:
    x = 2 * a.conjugate() * b
    return (x.real, x.imag, abs(a) ** 2 - abs(b) ** 2)


def test_each_result_comes_once_in_four_times_whatever_is_sent():
    for (tilt, turn), purity in itertools.product(DIRECTIONS, (0.0, 0.4, 1.0)):
        four = e.figures(e.Sending(tilt, turn, purity)).outcomes
        assert [o.chance for o in four] == pytest.approx([0.25] * 4, abs=1e-12)


def test_the_four_states_are_wikipedias():
    for tilt, turn in DIRECTIONS:
        a, b = state(tilt, turn)
        written = [(a, b), (a, -b), (b, a), (-b, a)]
        for outcome, (p, q) in zip(e.figures(e.Sending(tilt, turn)).outcomes, written, strict=True):
            assert outcome.before == pytest.approx(on_sphere(p, q), abs=1e-12)


def test_the_half_turns_are_the_gates():
    # σ₃, σ₁ and σ₃σ₁, as matrices, on each of the four states.
    gates = [((1, 0), (0, 1)), ((1, 0), (0, -1)), ((0, 1), (1, 0)), ((0, 1), (-1, 0))]
    for signs, ((g, h), (j, k)) in zip(e.TURNS, gates, strict=True):
        a, b = state(37, 71)
        x, y, z = on_sphere(a, b)
        turned = (signs[0] * x, signs[1] * y, signs[2] * z)
        assert on_sphere(g * a + h * b, j * a + k * b) == pytest.approx(turned, abs=1e-12)
        # None, or half a turn: two of the three signs change.
        assert signs.count(-1.0) in (0, 2)
    assert e.BITS == ("00", "01", "10", "11")


def test_after_the_call_the_arrow_is_the_one_sent():
    for tilt, turn in DIRECTIONS:
        f = e.figures(e.Sending(tilt, turn))
        for outcome in f.outcomes:
            assert outcome.after == pytest.approx(e.arrow(tilt, turn), abs=1e-12)
        assert f.called == pytest.approx(1, abs=1e-12) and f.fidelity == f.called


def test_without_the_call_nothing_shows_there():
    for (tilt, turn), purity in itertools.product(DIRECTIONS, (0.0, 0.4, 1.0)):
        f = e.figures(e.Sending(tilt, turn, purity, phone="silent"))
        assert f.unheard == pytest.approx((0, 0, 0), abs=1e-12)
        assert f.silent == pytest.approx(0.5, abs=1e-12) and f.fidelity == f.silent


def test_nothing_of_the_state_is_left_here():
    # Atom 1 inside any Bell state has an arrow of length nought: its own state is B·Bᵀ, half and half.
    for bell in e._BELL:
        (a, b), (c, d) = bell
        assert (a * a + b * b, c * c + d * d) == pytest.approx((0.5, 0.5), abs=1e-12)
        assert a * c + b * d == pytest.approx(0, abs=1e-12)


def test_a_copy_would_need_a_number_that_is_its_own_square():
    # Two states at right angles or alike pass, 60 degrees apart on the sphere do not.
    overlaps = [abs(math.cos(math.radians(apart) / 2)) for apart in (0, 60, 180)]
    assert [round(o * o - o, 9) for o in (overlaps[0], overlaps[2])] == [0, 0]
    assert round(overlaps[1], 2) == 0.87 and round(overlaps[1] ** 2, 2) == 0.75


def test_a_noisy_pair_carries_the_state_with_half_of_one_plus_its_share():
    for (tilt, turn), purity in itertools.product(DIRECTIONS, (0.0, 1 / 3, 0.5, 0.56, 0.8)):
        f = e.figures(e.Sending(tilt, turn, purity))
        assert f.called == pytest.approx((1 + purity) / 2, abs=1e-12)
        assert math.hypot(*f.outcomes[2].after) == pytest.approx(purity, abs=1e-12)
    # The slider's steps on either side of the mark at a third.
    assert e.figures(replace(PAGE, purity=0.33)).called < e.CLASSICAL < e.figures(replace(PAGE, purity=0.34)).called


def test_measuring_and_phoning_is_right_two_times_in_three_on_average():
    assert [e.measured_fidelity(t) for t in (0, 90, 180)] == pytest.approx([1, 0.5, 1], abs=1e-12)
    # Over the sphere every height comes equally often.
    heights = [(k + 0.5) / 5000 - 1 for k in range(10_000)]
    mean = sum(e.measured_fidelity(math.degrees(math.acos(h))) for h in heights) / len(heights)
    assert mean == pytest.approx(2 / 3, abs=1e-8) and mean == pytest.approx(e.CLASSICAL, abs=1e-8)
    assert round(100 * e.CLASSICAL, 1) == 66.7
    # Each answer comes with its own chance and is then right with it: cos⁴ + sin⁴ of half the tilt.
    for tilt in (10, 60, 130):
        up = math.cos(math.radians(tilt) / 2) ** 2
        assert e.measured_fidelity(tilt) == pytest.approx(up * up + (1 - up) ** 2, abs=1e-12)
    # The page's start: 60 degrees, 62.5 %.
    assert PAGE.tilt_deg == 60 and e.measured_fidelity(60) == pytest.approx(0.625, abs=1e-12)


def test_the_laboratories_beat_measuring_and_phoning():
    assert e.LABS == {"calcium": 0.75, "beryllium": 0.78, "satellite": 0.80}
    assert all(share > e.CLASSICAL for share in e.LABS.values())


def test_the_call_takes_as_long_as_light_at_least():
    assert PAGE.distance_km == 143 and round(e.figures(PAGE).call_ms, 2) == 0.48
    assert round(e.figures(replace(PAGE, distance_km=1400.0)).call_ms, 2) == 4.67
    assert e.figures(replace(PAGE, distance_km=10.0)).call_ms > 0.03


def test_the_first_atoms_of_the_page():
    with_call, without = e.tally(PAGE, SEED, 100), e.tally(SILENT, SEED, 100)
    assert with_call.results == without.results == (26, 28, 24, 22)
    assert (with_call.same, without.same) == (100, 48)
    assert e.tally(PAGE, SEED, e.MOST_ATOMS).same == e.MOST_ATOMS


def test_many_atoms_come_out_as_the_chances_say():
    for sending in (SILENT, replace(PAGE, purity=0.56), replace(PAGE, purity=0.0), replace(SILENT, tilt_deg=0.0)):
        t = e.tally(sending, 7, e.MOST_ATOMS)
        assert sum(t.results) == e.MOST_ATOMS
        assert t.same / e.MOST_ATOMS == pytest.approx(e.figures(sending).fidelity, abs=0.02)
        assert [r / e.MOST_ATOMS for r in t.results] == pytest.approx([0.25] * 4, abs=0.02)
        first = [e.attempt(sending, 7, i) for i in range(200)]
        assert sum(a.same for a in first) == e.tally(sending, 7, 200).same
        assert tuple(sum(a.result == k for a in first) for k in range(4)) == e.tally(sending, 7, 200).results


def test_it_refuses_what_is_no_sending():
    for change in (
        {"tilt_deg": -1.0},
        {"tilt_deg": math.nan},
        {"turn_deg": 361.0},
        {"purity": 1.1},
        {"distance_km": 9.0},
        {"distance_km": 1401.0},
        {"phone": "letter"},
    ):
        with pytest.raises(ValueError):
            e.figures(replace(PAGE, **change))
    for seed, index in ((-1, 0), (SEED, e.MOST_ATOMS), (SEED, True)):
        with pytest.raises(ValueError):
            e.attempt(PAGE, seed, index)
    with pytest.raises(ValueError):
        e.tally(PAGE, SEED, e.MOST_ATOMS + 1)


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("teleportation")}
    assert list(got) == ["quarter", "arrives", "silent", "half", "limit", "light"]
    assert [key for key, r in got.items() if r.derived] == ["silent", "limit", "light"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert round(got["light"].expected, 2) == 4.67
