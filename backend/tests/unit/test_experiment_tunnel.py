"""The engine of "Through the wall" against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the share for one
energy and for the packet, the factor a tenth of a nanometre makes, the layers of the
trick, the ball's noughts, the wave stepped through time within 5 % of the average
for walls up to half a nanometre, and that its chances always sum to one; where the
electrons are found; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import quantum_tunnel as e
from staunlabor.domain.experiments import tunnel_figures

pytestmark = pytest.mark.unit

PAGE = e.Wall()
MICROSCOPE = e.Wall(5.0, 10.0, 0.5)
ENOUGH = e.Wall(6.5, 5.0, 0.5)


def two(value: float) -> str:
    """Two significant digits, as the page says them."""
    return f"{value:.1e}"


@pytest.fixture(scope="module")
def found() -> list[float]:
    """The chances at the end of the page's run."""
    return e.chances(e.run(PAGE))


def test_one_electron_in_66_gets_through_the_pages_wall_at_exactly_its_energy():
    f = tunnel_figures(PAGE)
    assert f.kappa_per_nm is not None and round(f.kappa_per_nm, 2) == 5.12
    assert round(100 * f.share, 1) == 1.5 and round(1 / f.share) == 66
    assert f.tenth is not None and round(f.tenth, 1) == 2.8


def test_a_packet_gets_through_a_little_more_often_17_of_1000():
    f = tunnel_figures(PAGE)
    assert round(1000 * f.packet_share) == 17 and round(100 * f.packet_share, 1) == 1.7
    # "about one in a thousand of those had more energy than the wall is high"
    assert round(1 / f.above, -2) == 900
    # "its energy spreads by 0.26 eV": dE = (ħ²k/m)·σ_k
    assert round(e.HBAR2_M * e.wave_number(4.0) / (2 * e.SIGMA_NM), 2) == 0.26


def test_the_tiles_of_the_start():
    f = tunnel_figures(PAGE)
    assert round(1000 * f.speed_nm_fs) == 1186 and round(f.wavelength_nm, 2) == 0.61
    assert round(f.run_fs, 1) == 15.2


def test_the_short_formula_is_enough_where_little_gets_through():
    for energy, height, width in ((4.0, 5.0, 0.5), (5.0, 10.0, 0.5), (7.0, 10.0, 1.0)):
        ratio = energy / height
        short = 16 * ratio * (1 - ratio) * math.exp(-2 * e.wave_number(height - energy) * width)
        assert short == pytest.approx(e.through(energy, height, width), rel=0.02)


def test_in_the_microscope_a_tenth_of_a_nanometre_makes_a_factor_of_ten():
    factors = [
        tunnel_figures(e.Wall(v - missing, v, 0.5)).tenth for v, missing in ((10.0, 5.0), (8.0, 4.0), (10.0, 6.0))
    ]
    assert [round(f, 1) for f in factors if f is not None] == [9.9, 7.8, 12.3]


def test_with_energy_enough_nearly_all_of_one_energy_gets_through():
    f = tunnel_figures(ENOUGH)
    assert 1 - f.share == pytest.approx(1e-5, rel=0.3)
    assert f.kappa_per_nm is None and f.tenth is None and f.above > 0.9
    # Half a wavelength in half a nanometre asks for 1.504 eV above the wall.
    assert round((math.pi / 0.5) ** 2 * e.HBAR2_M / 2, 3) == 1.504
    # "a part still turns back": at other thicknesses, and of the packet.
    assert e.through(6.5, 5.0, 0.25) < 0.75
    assert f.packet_share < 0.95


def test_exactly_as_high_as_the_wall_both_formulas_meet():
    level = e.through(5.0, 5.0, 0.5)
    assert round(100 * level, 1) == 10.9
    assert e.through(5.0 - 1e-6, 5.0, 0.5) == pytest.approx(level, rel=1e-5)
    assert e.through(5.0 + 1e-6, 5.0, 0.5) == pytest.approx(level, rel=1e-5)


def test_every_layer_lets_the_same_share_through():
    assert [round(100 * e.layer_share(1.0) ** i, 1) for i in range(6)] == [100, 35.9, 12.9, 4.6, 1.7, 0.6]
    assert [two(100 * e.layer_share(5.0) ** i) for i in range(1, 6)] == [
        "1.0e+01",
        "1.0e+00",
        "1.0e-01",
        "1.0e-02",
        "1.1e-03",
    ]


def test_the_wave_stepped_agrees_with_the_average_for_walls_up_to_half_a_nanometre():
    for wall in (PAGE, MICROSCOPE, ENOUGH, e.Wall(5.0, 5.0, 0.5), e.Wall(9.0, 9.5, 0.5), e.Wall(1.0, 3.0, 0.3)):
        stepped = e.behind(wall, e.chances(e.run(wall)))
        assert stepped == pytest.approx(e.packet_share(wall)[0], rel=0.05), wall


def test_a_part_is_still_in_a_thick_wall_that_is_little_higher_than_the_energy():
    wall = e.Wall(9.0, 10.0, 1.0)
    chances = e.chances(e.run(wall))
    inside = sum(chances[e.FIRST : e.FIRST + round(1.0 / e.CELL_NM)])
    assert e.behind(wall, chances) < 0.7 * e.packet_share(wall)[0]
    assert inside > 1e-4


def test_the_chances_always_sum_to_one(found: list[float]):
    assert sum(e.chances(e.begin(PAGE))) == pytest.approx(1, abs=1e-12)
    assert sum(found) == pytest.approx(1, abs=1e-10)
    assert round(100 * e.behind(PAGE, found), 2) == 1.71


def test_each_electron_is_found_in_one_cell_and_as_often_behind_as_the_wave_says(found: list[float]):
    far = e.FIRST + 20
    cells = e.look(found, e.EXHIBIT_SEED, 0, 10_000)
    assert len(cells) == 10_000 and all(0 <= c < e.CELLS for c in cells)
    assert sum(c >= far for c in cells[:100]) == 1
    assert sum(c >= far for c in cells) == pytest.approx(171, abs=3 * math.sqrt(171))
    # The next electrons go on where the last ones ended.
    assert e.look(found, e.EXHIBIT_SEED, 0, 40) + e.look(found, e.EXHIBIT_SEED, 40, 60) == cells[:100]


def test_a_ball_with_too_little_energy_always_rolls_back_and_one_with_enough_never():
    turned = [e.ball_nm(PAGE, t / 10) for t in range(153)]
    assert max(turned) <= 0 and turned[0] == e.START_NM and turned[-1] < -8
    crossed = [e.ball_nm(ENOUGH, t / 10) for t in range(120)]
    assert crossed == sorted(crossed) and crossed[-1] > 0.5
    # As high as its energy: up, and there it stays.
    assert e.ball_nm(e.Wall(5.0, 5.0, 0.5), 15.0) == 0


def test_the_tennis_balls_share_has_two_times_ten_to_the_thirty_noughts():
    short = e.BALL_KG * e.G0 * e.BALL_SHORT_M
    assert two(e.noughts(e.BALL_KG, short, e.BALL_WALL_M)) == "2.1e+30"
    # Every ball the rules allow, 56.0 to 59.4 g.
    for kg in (0.0560, 0.0594):
        assert round(e.noughts(kg, kg * e.G0 * e.BALL_SHORT_M, e.BALL_WALL_M) / 1e30) == 2


def test_it_refuses_what_is_no_wall():
    with pytest.raises(ValueError):
        e.through(0.0, 5.0, 0.5)
    with pytest.raises(ValueError):
        e.look([1.0], -1, 0, 1)
    with pytest.raises(ValueError):
        e.noughts(0.0, 1.0, 1.0)
    for bad in ((0.5, 5.0, 0.5), (4.0, 11.0, 0.5), (4.0, 5.0, 1.5), (4.0, 5.0, 0.51)):
        with pytest.raises(ValueError):
            e.Wall(*bad)


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("tunnel")}
    assert list(got) == ["wires", "page", "level", "nothing_back", "angstrom", "packet"]
    assert [key for key, r in got.items() if r.derived] == ["packet"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert two(got["wires"].expected) == "6.6e-08" and two(got["wires"].measured) == "6.6e-08"
    assert round(1e8 * got["wires"].expected, 2) == 6.57
    # What the book prints for e^(−17.75), and what it is.
    assert round(1e8 * math.exp(-17.75), 2) == 1.96
    assert round(100 * got["page"].expected, 3) == 1.519 and round(100 * got["page"].measured, 3) == 1.520
    assert round(1 / got["level"].expected - 1, 3) == 8.204
    assert round(100 * got["packet"].expected, 2) == 1.73 and round(100 * got["packet"].measured, 2) == 1.71
