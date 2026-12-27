"""Looking keeps it still: every figure the page's words state, the shares against the formula, the runs against the
two-state equations stepped through, the hundred atoms against their average, the bounds."""

import cmath
import itertools
import math

import pytest

from staunlabor.domain.checks.quantumzeno import CASES
from staunlabor.domain.experiments import quantum_zeno as engine
from staunlabor.domain.experiments.quantum_zeno import Setup


def turned(looks: int, turn_deg: float = 180.0, kind: str = "instant") -> float:
    return engine.figures(Setup(looks, turn_deg, kind)).turned


@pytest.mark.parametrize("looks", [1, 2, 3, 4, 7, 8, 16, 32, 64])
@pytest.mark.parametrize("turn_deg", [0.0, 90.0, 180.0, 270.0, 360.0])
def test_the_share_added_up_look_by_look_is_the_papers_formula(looks: int, turn_deg: float) -> None:
    by_hand = (1 - math.cos(math.radians(turn_deg) / looks) ** looks) / 2
    assert turned(looks, turn_deg) == pytest.approx(by_hand, abs=1e-12)


def test_the_papers_simplified_column() -> None:
    column = {1: 1.0, 2: 0.5, 4: 0.375, 8: 0.2346, 16: 0.1334, 32: 0.0716, 64: 0.0371}
    for looks, share in column.items():
        assert turned(looks) == pytest.approx(share, abs=6e-5)


def test_between_looks_the_arrow_is_the_two_state_equations() -> None:
    """``i·da/dt = (Ω/2)·b``, ``i·db/dt = (Ω/2)·a``, stepped by the exact small rotation from level 1."""
    setup = Setup(looks=1)
    a, b = 1 + 0j, 0j
    steps = 20_000
    omega = math.pi / engine.FIELD_MS
    dt = engine.FIELD_MS / steps
    for k in range(1, steps + 1):
        half_a, half_b = a - 0.25j * omega * dt * b, b - 0.25j * omega * dt * a
        a, b = a - 0.5j * omega * dt * half_b, b - 0.5j * omega * dt * half_a
        if k in (5000, 9000, 15_000):
            assert abs(cmath.polar(b)[0]) ** 2 == pytest.approx(engine.moment(setup, k * dt).share, abs=1e-6)


def test_the_words_on_the_ideal_looks() -> None:
    four = engine.figures(Setup(4))
    assert four.tilt_deg == 45.0
    assert round(100 * four.chance) == 15
    assert round(100 * engine.chance(22.5), 1) == 3.8
    assert round(100 * four.turned, 1) == 37.5
    assert round(100 * turned(8)) == 23
    assert round(100 * turned(64), 1) == 3.7
    many = engine.figures(Setup(64))
    assert round(100 * many.never, 1) == 96.2
    assert round(100 * (1 - many.turned), 1) == 96.3


def test_half_the_time_a_quarter_of_the_chance_twice_the_looks_half_the_changes() -> None:
    assert engine.chance(5.0) / engine.chance(10.0) == pytest.approx(0.25, rel=0.01)
    for looks in (16, 32, 64):
        shown = engine.figures(Setup(looks))
        assert looks * shown.chance == pytest.approx(math.pi**2 / (4 * looks), rel=0.01)
    assert turned(64) / turned(32) == pytest.approx(0.5, abs=0.02)


def test_at_half_a_turn_every_further_look_leaves_fewer_dark() -> None:
    for kind in engine.KINDS:
        shares = [turned(n, kind=kind) for n in range(1, 65)]
        assert shares == sorted(shares, reverse=True)


def test_a_full_turn_is_what_looks_can_spoil() -> None:
    assert turned(1, 360.0) == pytest.approx(0.0, abs=1e-12)
    assert turned(4, 360.0) == pytest.approx(0.5)


def test_looks_as_long_as_in_1990() -> None:
    assert round(100 * turned(16, kind="pulse"), 1) == 9.9
    assert round(100 * turned(8, kind="pulse"), 1) == 20.8
    off = [abs(turned(looks, kind="pulse") - predicted) for looks, predicted, _ in engine.MEASURED]
    assert round(100 * max(off), 1) == 0.9
    assert round(100 * (1 - math.exp(-engine.PULSE_MS / engine.PUMP_MS)), 2) == 0.24
    assert engine.PUMP_MS == 1000.0
    assert engine.PULSE_MS == 2.4
    assert pytest.approx(0.6) == 64 * engine.PULSE_MS / engine.FIELD_MS


def test_what_was_measured() -> None:
    observed = {looks: value for looks, _, value in engine.MEASURED}
    assert observed[1] > 0.99
    assert round(100 * observed[16]) == 10
    assert abs(observed[64]) < engine.UNCERTAINTY == 0.02
    assert observed[8] == 0.194
    # The page's long looks stay within the measurement's error but for two, and those within one and a half of it.
    for looks, _, value in engine.MEASURED:
        assert abs(turned(looks, kind="pulse") - value) < 1.5 * engine.UNCERTAINTY


def test_the_run_passes_through_its_looks() -> None:
    for setup in (Setup(4), Setup(5, 250.0), Setup(4, kind="pulse"), Setup(64, kind="pulse")):
        shares = engine.after_looks(setup)
        shown = engine.figures(setup)
        assert engine.moment(setup, 0.0) == engine.Moment(0, 0.0, 0.0)
        for ms in (shown.end_ms, shown.end_ms + 50):
            last = engine.moment(setup, ms)
            assert (last.looks, last.tilt_deg) == (setup.looks, 0.0)
            assert last.share == pytest.approx(shares[-1], abs=1e-12)
        # No jump in the share, whatever the look does to the arrows.
        grid = [engine.moment(setup, shown.end_ms * k / 5000).share for k in range(5001)]
        assert max(abs(b - a) for a, b in itertools.pairwise(grid)) < 2e-3


def test_the_arrow_stands_still_while_a_look_lasts() -> None:
    setup = Setup(4, kind="pulse")
    begin = 64 - engine.EARLY_MS
    assert engine.moment(setup, begin - 0.01).tilt_deg > 40
    assert engine.moment(setup, begin + 1.0).tilt_deg == 0.0
    assert engine.moment(setup, begin + engine.PULSE_MS + 1.0).tilt_deg == pytest.approx(180 / 256, rel=1e-6)


@pytest.mark.parametrize(
    "setup", [Setup(4), Setup(64), Setup(2, 90.0), Setup(4, 360.0), Setup(16, kind="pulse"), Setup(64, kind="pulse")]
)
def test_the_atoms_drawn_agree_with_the_average(setup: Setup) -> None:
    runs = [engine.found(setup, seed) for seed in range(60)]
    atoms = [atom for run in runs for atom in run]
    assert len(runs[0]) == engine.ATOMS == 100
    assert all(len(atom) == setup.looks + 1 and not atom[0] for atom in atoms)
    for look, share in enumerate(engine.after_looks(setup)):
        error = 4.5 * math.sqrt(share * (1 - share) / len(atoms)) + 1e-9
        assert abs(sum(atom[look] for atom in atoms) / len(atoms) - share) <= error
    if setup.kind == "instant":
        never = engine.figures(setup).never
        counted = sum(not any(atom) for atom in atoms) / len(atoms)
        assert abs(counted - never) <= 4.5 * math.sqrt(never * (1 - never) / len(atoms)) + 1e-9


def test_a_seed_draws_the_same_atoms_and_another_others() -> None:
    assert engine.found(Setup(), 1) == engine.found(Setup(), 1)
    assert engine.found(Setup(), 1) != engine.found(Setup(), 2)


def test_bad_input_is_refused() -> None:
    for looks in (0, 65, 2.5):
        with pytest.raises(ValueError, match="whole number"):
            Setup(looks)  # type: ignore[arg-type]
    for turn in (-1.0, 361.0, math.nan):
        with pytest.raises(ValueError, match="degrees"):
            Setup(4, turn)
    with pytest.raises(ValueError, match="one of"):
        Setup(4, 180.0, "long")
    with pytest.raises(ValueError, match="naught or more"):
        engine.moment(Setup(), -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        engine.found(Setup(), -1)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_check_cases_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
