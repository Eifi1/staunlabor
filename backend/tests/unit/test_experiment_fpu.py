"""The vibration that comes back (the page ``fpu``): the figures its texts state, the energy kept, what the chain refuses, and that
the return is the springs' and not the stepping's."""

from __future__ import annotations

import itertools
from functools import lru_cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fermi_pasta_ulam as engine
from staunlabor.domain.experiments.fermi_pasta_ulam import Chain, FpuFigures, Run, figures

PAGE = Chain()
STRONG = Chain(strength=2.0)
MANIAC = Chain(method="maniac")
#: What the report's text says of its first run: mode 1 "comes back to within one per cent"; Dauxois and others: "all but 3%".
ALL_BUT = 0.03


@lru_cache
def run(chain: Chain) -> Run:
    return engine.run(chain, engine.MOST_SWINGS)


def until(chain: Chain, swings: int) -> FpuFigures:
    """The page's figures as they stand after ``swings``."""
    whole = run(chain)
    return figures(chain, Run(whole.places, whole.speeds, whole.shares[: swings + 1]))


def later(chain: Chain) -> tuple[tuple[float, ...], ...]:
    """The second half of the run, swings 201 to 400."""
    return run(chain).shares[201:]


def test_starts_as_the_report_did_with_all_the_energy_in_one_arc():
    assert Chain(springs=32, strength=0.25, method="fine") == PAGE
    now = figures(PAGE, engine.run(PAGE, 0))
    assert now.first == pytest.approx(1, abs=1e-12)
    assert (now.strongest, now.holders, now.return_swing) == (1, 1, None)
    assert round(now.energy, 4) == 0.077
    assert round(100 * now.even, 1) == 3.2
    # What the unevenness adds to the pull of the spring stretched most, the first.
    first_spring = engine.run(PAGE, 0).places[1]
    assert round(100 * PAGE.strength * first_spring, 1) == 2.5


def test_hands_the_energy_to_the_second_and_takes_it_back_after_146_swings():
    out = until(PAGE, 73)
    assert (out.strongest, round(100 * out.strongest_share)) == (2, 87)
    assert round(100 * out.first) == 10
    back = until(PAGE, 160)
    assert (back.second_swing, round(100 * back.second_most)) == (73, 87)
    assert (back.return_swing, round(100 * (back.return_share or 0))) == (146, 98)
    assert round(100 * back.lowest) == 9


def test_comes_back_a_second_time_a_little_less():
    shares = [now[0] for now in run(PAGE).shares]
    second = max(range(200, 401), key=shares.__getitem__)
    assert (second, round(100 * shares[second])) == (294, 94)


def test_never_leaves_the_first_five_vibrations():
    assert max(1 - sum(now[:5]) for now in run(PAGE).shares) < 0.08
    assert max(engine.holders(now) for now in run(PAGE).shares) == 5


def test_spreads_once_the_springs_are_eight_times_as_uneven():
    first = until(STRONG, 100)
    assert (first.return_swing, round(100 * (first.return_share or 0))) == (52, 83)
    assert max(now[0] for now in run(STRONG).shares[100:]) < 0.5
    half = later(STRONG)
    assert round(100 * sum(now[0] for now in half) / len(half)) == 9
    assert round(sum(engine.holders(now) for now in half) / len(half)) == 16
    calm = later(PAGE)
    assert round(sum(engine.holders(now) for now in calm) / len(calm)) == 4


def test_returns_sooner_the_more_uneven_the_springs():
    assert [until(Chain(strength=a), 160).return_swing for a in (0.5, 1.0)] == [104, 73]


def test_owes_eleven_of_the_157_swings_to_the_step_of_1955():
    old = until(MANIAC, 170)
    assert old.return_swing == 157
    assert 1 - (old.return_share or 0) < ALL_BUT
    # The report's step, δt² = 1/8, rounded so that 181 make a swing.
    assert engine.swing(32) / 181 == pytest.approx(0.125**0.5, rel=1e-3)
    assert old.return_swing - 146 == 11


def test_takes_the_fine_steps_finely_enough(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setitem(engine.FINE_STEPS, 32, 512)
    twice = figures(PAGE, engine.run(PAGE, 160))
    assert twice.return_swing == 146
    assert twice.return_share == pytest.approx(until(PAGE, 160).return_share, abs=5e-4)


@pytest.mark.parametrize(("chain", "off"), [(PAGE, 1e-5), (STRONG, 2e-3), (MANIAC, 2e-3), (Chain(16, 1.25), 3e-3)])
def test_keeps_the_energy(chain: Chain, off: float):
    start = figures(chain, engine.run(chain, 0)).energy
    assert figures(chain, run(chain)).energy == pytest.approx(start, rel=off)


@pytest.mark.parametrize(
    "chain",
    [Chain(springs, most, method) for springs, most in engine.STRONGEST.items() for method in ("fine", "maniac")],
)
def test_squeezes_no_spring_past_the_point_where_it_would_push_the_wrong_way(chain: Chain):
    now = engine.run(chain, 0)
    places, speeds = list(now.places), list(now.speeds)
    step, many = engine._stepper(chain)
    least = 0.0
    for _ in range(150):
        for _ in range(many):
            step(places, speeds)
            least = min(least, min(b - a for a, b in itertools.pairwise(places)))
    assert least > -1 / chain.strength / 2


def test_leaves_all_the_energy_where_it_was_with_even_springs():
    now = until(Chain(strength=0.0), 400)
    assert now.first == pytest.approx(1, abs=1e-9)
    assert (now.return_swing, now.toda_swings) == (None, None)


def test_refuses_what_is_no_such_chain():
    with pytest.raises(ValueError, match="16 or 32"):
        Chain(springs=64)
    for strength in (-0.1, 2.1, float("nan")):
        with pytest.raises(ValueError, match="unevenness is 0 to 2"):
            Chain(strength=strength)
    with pytest.raises(ValueError, match=r"0 to 1\.25"):
        Chain(springs=16, strength=1.5)
    with pytest.raises(ValueError, match="finely or as in 1955"):
        Chain(method="euler")
    for swings in (-1, 401, 1.5, True):
        with pytest.raises(ValueError, match="0 to 400 whole swings"):
            engine.run(PAGE, swings)


def test_agrees_with_its_sources():
    case = {one.key: one for one in results("fpu")}
    assert list(case) == ["even", "start", "second", "maniac", "toda", "short"]
    for one in case.values():
        assert one.deviation <= one.tolerance, one.key
    assert round(case["toda"].expected, 1) == 137.9
    assert round(100 * case["toda"].deviation, 1) == 5.9
    assert (round(case["short"].expected, 1), case["short"].measured) == (51.8, 51)
    assert round(100 * case["second"].measured) == 88
    assert round(case["start"].measured, 5) == 0.15372
    assert round(engine.swing(16), 2) == 32.05
