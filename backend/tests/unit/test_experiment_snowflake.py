"""The snowflake grown cell by cell (the page ``snowflake``, the engine ``snow_crystal``): Reiter's rule
by hand, the forms the page tells of with their figures, the arms alike in even air and not in uneven."""

from __future__ import annotations

import math
from functools import cache

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import snow_crystal as engine
from staunlabor.domain.experiments.snow_crystal import GIVEN, ONE, Air, Crystal, Look, uptake

LITTLE, SOME, MUCH = GIVEN


@cache
def grown(vapour: float, added: float, uneven_pct: int = 0, seed: int = engine.EXHIBIT_SEED) -> Look:
    flake = Crystal(Air(vapour, added, uneven_pct), seed)
    flake.grow(100_000)
    assert flake.done and not flake.step()
    return flake.look()


def test_the_page_opens_on_reiters_air_and_little_from_outside() -> None:
    assert Air() == Air(0.4, 0.0005, 0)
    assert GIVEN == (0.0005, 0.01, 0.05)


def test_the_first_steps_are_reiters_rule_by_hand() -> None:
    flake = Crystal(Air(), 0)
    assert flake.look() == Look(0, 1, (0,) * 6, (0.0,) * 6, 100.0)
    flake.step()
    # The cell beside the ice has three free neighbours; the corner of the next ring lost one twelfth to it.
    assert flake.water(1, 0) == pytest.approx(0.5005, abs=1e-11)
    assert flake.water(2, 0) == pytest.approx(0.4 * 11 / 12, abs=1e-11)
    assert flake.water(1, 1) == pytest.approx(0.4 * 10 / 12, abs=1e-11)
    assert flake.water(30, 0) == pytest.approx(0.4, abs=1e-11)


def test_the_first_ring_freezes_all_at_once_and_is_a_hexagon_of_seven() -> None:
    flake = Crystal(Air(), 0)
    counts = []
    while flake.ice < 8:
        flake.step()
        counts.append(flake.ice)
    assert counts[-2:] == [7, 13]
    # The next to freeze are the six corners, not the sides.
    look = flake.look()
    assert (look.arms, look.hollows) == ((2,) * 6, (0.0,) * 6)


def test_little_from_outside_makes_ferns_and_much_a_broad_star() -> None:
    fern, star, broad = (grown(0.4, added) for added in GIVEN)
    assert (fern.steps, fern.ice) == (1011, 1831)
    assert (star.steps, star.ice) == (700, 3721)
    assert (broad.steps, broad.ice) == (333, 5515)
    for look, hollow in ((fern, 1.7), (star, 17.3), (broad, 32.9)):
        assert look.arms == (48,) * 6
        assert look.hollows == pytest.approx((hollow,) * 6, abs=0.05)


def test_dry_air_grows_a_perfect_hexagon_a_ring_every_twenty_steps() -> None:
    plate = grown(0.0, MUCH)
    assert (plate.steps, plate.ice) == (960, 1 + 3 * 48 * 49) == (960, 7057)
    # A hexagon's side stands √3/2 as far out as its corner.
    assert plate.hollows == pytest.approx((48 * math.sqrt(3) / 2,) * 6)
    assert round(100 * math.sqrt(3) / 2) == 87
    flake = Crystal(Air(0.0, MUCH), 0)
    flake.grow(160)
    assert flake.look().arms == (engine.PLATE,) * 6
    # Without water anywhere nothing grows.
    flake = Crystal(Air(0.0, 0.0), 0)
    flake.grow(1000)
    assert flake.ice == 1


def test_the_richer_the_air_the_fewer_the_steps() -> None:
    assert [grown(v, LITTLE).steps for v in (0.6, 0.8)] == [285, 95]


def test_a_change_of_the_weather_is_written_into_all_six_arms() -> None:
    flake = Crystal(Air(0.4, MUCH), 0)
    while flake.furthest < 12:
        flake.step()
    flake.add(LITTLE)
    flake.grow(5000)
    look = flake.look()
    assert (look.ice, look.arms, look.alike_pct) == (2077, (48,) * 6, 100.0)
    # A core that stays, and arms on it.
    assert look.hollows == pytest.approx((6.9,) * 6, abs=0.05)


@pytest.mark.parametrize(("vapour", "added"), [(0.4, LITTLE), (0.4, SOME), (0.4, MUCH), (0.6, LITTLE), (0.8, LITTLE)])
def test_in_even_air_every_cell_of_ice_stands_again_on_all_six_sides(vapour: float, added: float) -> None:
    assert grown(vapour, added).alike_pct == 100.0


def test_one_per_cent_of_unevenness_is_enough_to_tell_the_arms_apart() -> None:
    one, twenty = grown(0.4, LITTLE, 1), grown(0.4, LITTLE, 20)
    assert round(one.alike_pct) == 72
    assert (min(one.arms), max(one.arms)) == (47, 48)
    assert round(twenty.alike_pct) == 70
    assert (min(twenty.arms), max(twenty.arms)) == (45, 48)
    # Another draw, another flake.
    assert grown(0.4, LITTLE, 20, 1937) != twenty
    # With much from outside the same unevenness shows less.
    assert round(grown(0.4, MUCH, 20).alike_pct) == 96


def test_a_corner_is_given_more_than_a_side_and_the_more_the_larger_the_plate() -> None:
    def corner(side: int) -> float:
        given = uptake(side)
        assert given == pytest.approx(given[::-1], rel=1e-9)
        assert list(given[: len(given) // 2]) == sorted(given[: len(given) // 2], reverse=True)
        return given[0] / given[len(given) // 2]

    assert len(uptake()) == engine.PLATE + 2
    assert [round(corner(side), 1) for side in (4, 8, 16)] == [2.0, 2.3, 2.7]


def test_what_the_page_tells_of_real_snow() -> None:
    assert (engine.IDEAL_PCT, engine.LARGEST_MM, engine.FERN_C) == (0.1, 10, -15)
    assert engine.EXHIBIT_SEED == 1936
    assert (engine.RADIUS, engine.REACH, ONE) == (60, 48, 2**40)


def test_the_spreading_is_diffusion_with_an_eighth_of_a_cell_squared_a_step() -> None:
    """Water let go in one cell is a mean square way of 4·D·t from it after t steps, D = 1/8."""
    flake = Crystal(Air(), 0)
    flake.vapour = [0] * len(flake.vapour)
    flake.vapour[flake.at(25, 0)] = 1000 * ONE
    for _ in range(20):
        flake._spread()
    spot = [(flake.place(i), v) for i, v in enumerate(flake.vapour) if v]
    way = sum(v * ((q - 25) ** 2 + (q - 25) * r + r * r) for (q, r), v in spot) / sum(v for _, v in spot)
    assert way == pytest.approx(4 * (1 / 8) * 20, rel=1e-9)


def test_refuses_what_is_not_an_air_a_seed_or_a_step() -> None:
    for vapour in (-0.1, 0.9, math.nan):
        with pytest.raises(ValueError, match=r"holds 0 to 0\.8"):
            Air(vapour)
    for added in (-0.1, 0.2, math.inf):
        with pytest.raises(ValueError, match=r"adds 0 to 0\.1"):
            Air(added=added)
    for uneven in (-1, 51, 1.5):
        with pytest.raises(ValueError, match="whole per cent"):
            Air(uneven_pct=uneven)  # type: ignore[arg-type]
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="a seed"):
            Crystal(Air(), seed)
    for radius in (2, 61, 5.5):
        with pytest.raises(ValueError, match="3 to 60 cells"):
            Crystal(Air(), 1, radius)  # type: ignore[arg-type]
    for steps in (-1, 2.5, 2_000_000):
        with pytest.raises(ValueError, match="steps at a time"):
            Crystal(Air(), 1).grow(steps)  # type: ignore[arg-type]
    for side in (0, 21, 1.5):
        with pytest.raises(ValueError, match="the plate reaches"):
            uptake(side)  # type: ignore[arg-type]


def test_the_checks_hold_with_the_values_their_words_name() -> None:
    found = {r.key: r for r in results("snowflake")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    told = {key: r.measured for key, r in found.items()}
    assert told["first"] == pytest.approx(0.5005, abs=1e-9)
    assert (told["plate"], told["alike"]) == (331.0, 100.0)
    assert (round(told["water"], 1), round(told["corner"], 2)) == (55.0, 2.27)
