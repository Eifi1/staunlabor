"""How fast the molecules of a gas are (the page ``gasspeeds``): the figures its texts state; what no collision may change; how
soon twenty drawn starts have Maxwell's spread; the refusals and the check cases."""

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import molecular_speeds as engine
from staunlabor.domain.experiments.molecular_speeds import Gas, Setup, advance, figures, fresh, settle

AIR = figures(Setup())
#: Sound in air at 20 °C, m/s (Wikipedia, "Speed of sound").
SOUND_MS = 343
#: Miller and Kusch's range (1955), in most probable speeds.
MEASURED = (0.3, 2.5)
#: The share of Maxwell's spread in each bin.
CURVE = [
    sum(engine.density(engine.BIN * (i + (j + 0.5) / 50)) * engine.BIN / 50 for j in range(50))
    for i in range(engine.BINS)
]


def _speeds(gas: Gas) -> list[float]:
    return [math.sqrt(sum(part * part for part in ball[3:])) for ball in gas.balls]


def _misplaced(speeds: list[float]) -> float:
    """The share of the balls that would have to change bins to give Maxwell's spread."""
    shares = [0.0] * engine.BINS
    for speed in speeds:
        shares[min(engine.BINS - 1, int(speed / engine.BIN))] += 1 / len(speeds)
    return sum(abs(a - b) for a, b in zip(shares, CURVE, strict=True)) / 2


def _together(start: str, collisions: float) -> float:
    """Twenty drawn starts laid over one another, each after so many collisions a ball."""
    speeds: list[float] = []
    for seed in range(1, 21):
        gas = fresh(Setup(start=start, seed=seed))
        while engine.collisions_each(gas) < collisions:
            gas = advance(gas, 10)
        speeds += _speeds(gas)
    return _misplaced(speeds)


def test_nitrogen_at_twenty_degrees_as_the_page_states_it() -> None:
    assert round(AIR.mean_ms) == 471
    assert round(AIR.mean_ms * 3.6, -2) == 1700
    assert round(AIR.probable_ms) == 417
    assert round(AIR.rms_ms) == 511
    assert round(AIR.path_nm) == 68
    assert round(AIR.hits_ns) == 7


def test_few_are_much_faster_than_the_mean() -> None:
    assert round(1 / figures(Setup(limit=2.0)).faster) == 59
    assert round(1 / figures(Setup(limit=3.0)).faster, -3) == 24_000


@pytest.mark.parametrize("limit", [1.0, 1.7, 2.0, 3.0, 3.5])
def test_the_share_above_a_limit_is_the_error_functions(limit: float) -> None:
    x = 2 * limit / math.sqrt(math.pi)
    exact = math.erfc(x) + 2 * x / math.sqrt(math.pi) * math.exp(-x * x)
    assert engine.share_above(limit) == pytest.approx(exact, rel=1e-6)


def test_the_curve_holds_everyone_and_its_mean_is_the_formulas() -> None:
    cells = [(i + 0.5) / 1000 for i in range(8000)]
    assert sum(engine.density(v) for v in cells) / 1000 == pytest.approx(1, abs=1e-6)
    assert sum(v * engine.density(v) for v in cells) / 1000 == pytest.approx(AIR.mean_ms / AIR.rms_ms, abs=1e-6)
    top = max(cells, key=engine.density)
    assert top == pytest.approx(AIR.probable_ms / AIR.rms_ms, abs=1e-3)


def test_light_gases_are_faster_at_the_same_energy() -> None:
    hydrogen, helium = figures(Setup("hydrogen")), figures(Setup("helium"))
    assert (round(hydrogen.mean_ms), round(helium.mean_ms)) == (1755, 1245)
    assert round(engine.GASES["nitrogen"][0] / engine.GASES["hydrogen"][0]) == 14
    assert round(hydrogen.mean_ms / AIR.mean_ms, 1) == 3.7
    energies = [mass * figures(Setup(gas)).rms_ms ** 2 for gas, (mass, _) in engine.GASES.items()]
    assert energies == pytest.approx([energies[0]] * len(energies))


def test_warmth_makes_them_faster_by_its_root() -> None:
    warm = figures(Setup(temperature_c=200.0))
    assert round(warm.mean_ms) == 598
    assert (warm.mean_ms / AIR.mean_ms) ** 2 == pytest.approx(473.15 / 293.15)


def test_sound_is_slower_than_the_molecules_that_carry_it() -> None:
    assert SOUND_MS < AIR.probable_ms < AIR.mean_ms


def test_the_beam_measurement_covers_nearly_all_speeds() -> None:
    low, high = (limit * AIR.probable_ms / AIR.rms_ms for limit in MEASURED)
    cells = [low + (i + 0.5) * (high - low) / 4000 for i in range(4000)]
    assert sum(engine.density(v) for v in cells) * (high - low) / 4000 > 0.95


def test_the_two_starts_have_the_same_energy_spread_differently() -> None:
    equal, few = _speeds(fresh(Setup())), _speeds(fresh(Setup(start="few")))
    assert equal == pytest.approx([1.0] * 200)
    assert sorted(few) == pytest.approx([0.0] * 180 + [math.sqrt(10)] * 20)
    # Drawn, each speed is one bar, whatever the last digit of a root.
    assert max(fresh(Setup()).shares) == pytest.approx(1)
    assert sum(share > 0 for share in fresh(Setup(start="few")).shares) == 2


@pytest.mark.parametrize("start", engine.STARTS)
def test_collisions_keep_the_energy_and_the_balls_in_the_box(start: str) -> None:
    gas = settle(fresh(Setup(start=start, seed=7)))
    assert len(gas.balls) == 200
    assert sum(speed * speed for speed in _speeds(gas)) == pytest.approx(200, rel=1e-12)
    for x, y, z, *_ in gas.balls:
        assert abs(x) <= engine.HALF_WIDTH - engine.RADIUS
        assert engine.RADIUS <= y <= 1 - engine.RADIUS
        assert 0 <= z <= engine.DEPTH


def test_a_hit_keeps_the_pairs_momentum() -> None:
    p, q = [0.0, 0.5, 0.0, 1.0, 0.2, 0.0], [0.03, 0.51, 0.01, -0.5, 0.0, 0.3]
    before = [a + b for a, b in zip(p[3:], q[3:], strict=True)]
    assert engine._hit(p, q) == 1
    assert [a + b for a, b in zip(p[3:], q[3:], strict=True)] == pytest.approx(before)
    # They part now, so they do not hit again.
    assert engine._hit(p, q) == 0


def test_five_collisions_each_are_enough_from_equal_speeds_and_ten_from_the_few() -> None:
    assert _together("equal", 5) < 0.06
    assert _together("few", 5) > 0.1
    assert _together("few", 10) < 0.06


def _alone(start: str, collisions: float) -> float:
    """The mean of the same twenty boxes, each held against Maxwell's spread by itself."""
    found = []
    for seed in range(1, 21):
        gas = fresh(Setup(start=start, seed=seed))
        while engine.collisions_each(gas) < collisions:
            gas = advance(gas, 10)
        found.append(_misplaced(_speeds(gas)))
    return sum(found) / len(found)


def test_in_a_single_box_about_ninety_percent_are_in_their_place() -> None:
    assert _alone("equal", 5) == pytest.approx(0.10, abs=0.015)
    assert _alone("few", 10) == pytest.approx(0.10, abs=0.015)


def test_nitrogen_has_as_many_collisions_in_about_a_nanosecond() -> None:
    assert 5 / AIR.hits_ns == pytest.approx(0.7, abs=0.05)
    assert 10 / AIR.hits_ns == pytest.approx(1.4, abs=0.05)


@pytest.mark.parametrize("start", engine.STARTS)
def test_the_settled_box_has_maxwells_mean_whatever_the_start(start: str) -> None:
    for seed in (1, 2, 3):
        gas = settle(fresh(Setup(start=start, seed=seed)))
        assert engine.collisions_each(gas) >= engine.SETTLED
        assert gas.mean == pytest.approx(AIR.mean_ms / AIR.rms_ms, rel=0.02)
        assert sum(gas.shares) == pytest.approx(1)


def test_a_single_ball_goes_on_changing_its_speed() -> None:
    """The balls' spread stays; the one the page rings does not keep its speed."""
    gas = settle(fresh(Setup()))
    speeds = []
    for _ in range(20):
        gas = advance(gas, 25)
        speeds.append(_speeds(gas)[90])
    assert max(speeds) > 2 * min(speeds)


def test_steps_taken_together_or_apart_give_the_same_gas() -> None:
    start = fresh(Setup(seed=3))
    assert advance(advance(start, 7), 28) == advance(start, 35)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"gas": "radon"}, "one of"),
        ({"temperature_c": -51.0}, "-50 to 200"),
        ({"temperature_c": math.nan}, "-50 to 200"),
        ({"limit": 0.9}, "1 to 3.5"),
        ({"limit": 3.6}, "1 to 3.5"),
        ({"start": "none"}, "equal, few"),
        ({"seed": -1}, "whole number"),
        ({"seed": 1.5}, "whole number"),
        ({"seed": True}, "whole number"),
    ],
)
def test_refuses(change: dict[str, object], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Setup(**change)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    found = {r.key: r for r in results("gasspeeds")}
    assert list(found) == ["nitrogen", "hydrogen", "probable", "path", "box", "thrice"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert [key for key, r in found.items() if r.derived] == ["thrice"]
    assert round(found["thrice"].expected) == 42
    assert round(found["box"].measured, 1) == 93.2
