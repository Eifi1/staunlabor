"""The engine of "Where is the electron?" (``hydrogen_orbitals.py``) against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the distances and shares
of the lowest state, the trick's two boxes and two shells, Bohr's circles against the likeliest
distances, the energies, the empty shells, the share of the looks beyond the picture's edge; that
the states are normalised and stand square to one another; the drawn looks against the
chances; the sources' own figures the prose quotes; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hydrogen_orbitals as h
from staunlabor.domain.experiments import orbitals_figures

pytestmark = pytest.mark.unit

STATES = [h.State(n, l, m) for n in range(1, h.MOST_N + 1) for l in range(n) for m in range(l + 1)]  # noqa: E741
GROUND = h.State()

#: Sources' own figures: the classical electron radius (CODATA 2022) and the speed of light, for the
#: time a circling electron would take to fall in, a₀³/(4r₀²c) (Wikipedia, "Hydrogen atom").
ELECTRON_RADIUS_M, LIGHT_M_S = 2.8179403205e-15, 299_792_458.0
#: Stodolna and others 2013: their four states (n₁, n₂, m) and n = n₁ + n₂ + |m| + 1.
PHOTOGRAPHED = ((0, 29, 0), (1, 28, 0), (2, 27, 0), (3, 26, 0))
#: How much heavier the proton is than the electron (CODATA 2022).
PROTON_ELECTRONS = 1836.152673426


def added_up(state: h.State, value, reach: float = 100.0, pieces: int = 20_000) -> float:
    """``value(r)`` times the chance of ``r``, added up by the middles of thin shells."""
    wide = reach / pieces
    return sum(value((i + 0.5) * wide) * h.distance_chance(state, (i + 0.5) * wide) for i in range(pieces)) * wide


def test_every_state_s_chances_add_up_to_one_and_twenty_states_are_offered():
    assert len(STATES) == 20
    for state in STATES:
        assert added_up(state, lambda r: 1.0) == pytest.approx(1, abs=1e-6)
        c = [(2 * j + 1) / 400 - 1 for j in range(400)]
        r = 1.3 * state.n
        around = 2 * math.pi * sum(h.density(state, r, k) for k in c) / 200
        assert around * r * r == pytest.approx(h.distance_chance(state, r), rel=1e-3)


def test_the_lowest_state_s_likeliest_distance_is_bohr_s_radius_and_its_mean_half_as_much_again():
    f = orbitals_figures(GROUND)
    assert round(f.likeliest_pm, 1) == 52.9 and f.likeliest_pm == pytest.approx(h.BOHR_PM, rel=1e-6)
    assert round(f.mean_pm, 1) == 79.4
    assert round(f.ninety_pm) == 141 and round(f.ninety_pm / h.BOHR_PM, 2) == 2.66
    assert round(100 * f.inside) == 32
    assert f.empty_pm == ()


def test_the_trick_the_cloud_is_densest_at_the_nucleus_and_the_electron_most_often_a_radius_away():
    assert round(h.density(GROUND, 0.0, 0.0) / h.density(GROUND, 1.0, 0.0), 1) == 7.4
    assert round(h.distance_chance(GROUND, 1.0) / h.distance_chance(GROUND, 0.1)) == 17
    assert h.distance_chance(GROUND, 0.0) == 0


def test_the_mean_distance_s_formula_is_the_integral():
    for state in STATES:
        assert orbitals_figures(state).mean_pm / h.BOHR_PM == pytest.approx(added_up(state, lambda r: r), rel=1e-6)


def test_bohr_s_circles_are_the_likeliest_distances_where_l_is_as_great_as_it_can_be():
    for n in range(1, h.MOST_N + 1):
        f = orbitals_figures(h.State(n, n - 1, 0))
        assert f.likeliest_pm == pytest.approx(f.bohr_pm, rel=1e-6)
    assert round(orbitals_figures(h.State(2, 1, 0)).bohr_pm) == 212
    assert round(orbitals_figures(h.State(3, 2, 0)).bohr_pm) == 476
    # Not where it is smaller: 2s has its peak at 3 + √5 radii.
    assert orbitals_figures(h.State(2, 0, 0)).likeliest_pm / h.BOHR_PM == pytest.approx(3 + math.sqrt(5), rel=1e-6)


def test_the_energy_goes_with_the_step_alone():
    assert [round(-orbitals_figures(h.State(n)).energy_ev, 2) for n in range(1, 5)] == [13.61, 3.4, 1.51, 0.85]
    for state in STATES:
        assert orbitals_figures(state).energy_ev == orbitals_figures(h.State(state.n)).energy_ev


def test_n_less_l_less_1_shells_are_empty():
    for state in STATES:
        empty = orbitals_figures(state).empty_pm
        assert len(empty) == state.n - state.l - 1
        assert all(h.distance_chance(state, r / h.BOHR_PM) < 1e-20 for r in empty)
    assert [round(r) for r in orbitals_figures(h.State(2, 0, 0)).empty_pm] == [106]
    assert [round(r) for r in orbitals_figures(h.State(3, 0, 0)).empty_pm] == [101, 376]


def test_the_shapes_are_a_ball_a_dumb_bell_and_a_ring():
    ball, dumbbell, ring = h.State(2, 0, 0), h.State(2, 1, 0), h.State(2, 1, 1)
    assert h.density(ball, 4.0, 0.0) == h.density(ball, 4.0, 1.0)
    assert h.density(dumbbell, 4.0, 0.0) == 0 and h.density(dumbbell, 4.0, 1.0) > 0
    assert h.density(ring, 4.0, 1.0) == 0 and h.density(ring, 4.0, 0.0) > 0
    # l − m cones without the electron part the lobes and rings.
    for state in (s for s in STATES if s.l > 0):
        cosines = [j / 1000 - 1 for j in range(2001)]
        curve = [h.density(state, 1.1 * state.n**2, c) for c in cosines]
        hills = sum(
            curve[j] > max(curve[j - 1] if j else 0, curve[j + 1] if j < 2000 else 0) * (1 + 1e-12) for j in range(2001)
        )
        assert hills == state.l - state.m + 1


def test_the_looks_follow_the_chances_and_no_look_knows_of_another():
    for state in (GROUND, h.State(3, 0, 0), h.State(3, 2, 1), h.State(4, 3, 3)):
        found = [math.hypot(*place) / h.BOHR_PM for place in h.look(state, h.EXHIBIT_SEED, 0, h.MOST_LOOKS)]
        chances = h.bars(state, 10)
        wide = h.HALF_BOHR[state.n - 1] / 10
        for i, p in enumerate(chances):
            seen = sum(i * wide <= r < (i + 1) * wide for r in found) / h.MOST_LOOKS
            assert seen == pytest.approx(p, abs=4 * math.sqrt(p * (1 - p) / h.MOST_LOOKS) + 1e-4)
    looks = h.look(GROUND, 7, 0, 60)
    assert h.look(GROUND, 7, 0, 25) + h.look(GROUND, 7, 25, 35) == looks


def test_at_most_1_look_in_80_lies_beyond_the_picture_s_edge():
    beyond = [1 - h.within(state, h.HALF_BOHR[state.n - 1]) for state in STATES]
    assert max(beyond) < 1 / 80
    assert max(1 - h.within(state, 2.0 * state.n * (state.n + 6)) for state in STATES) < 1e-6


def test_the_sources_figures_the_prose_quotes():
    fall_s = (h.BOHR_PM * 1e-12) ** 3 / (4 * ELECTRON_RADIUS_M**2 * LIGHT_M_S)
    assert round(fall_s * 1e12) == 16
    assert [n1 + n2 + abs(m) + 1 for n1, n2, m in PHOTOGRAPHED] == [30] * 4
    assert [n1 for n1, _, _ in PHOTOGRAPHED] == [0, 1, 2, 3]
    assert round(100 / PROTON_ELECTRONS, 2) == 0.05


def test_it_refuses_what_is_no_state():
    for bad in ((0, 0, 0), (5, 0, 0), (2, 2, 0), (2, 1, 2), (2, 1, -1), (1.5, 0, 0), (math.nan, 0, 0)):
        with pytest.raises(ValueError):
            h.State(*bad)  # type: ignore[arg-type]
    for wrong in (
        lambda: h.look(GROUND, -1, 0, 1),
        lambda: h.look(GROUND, 1, 0, h.MOST_LOOKS + 1),
        lambda: h.density(GROUND, -1.0, 0.0),
        lambda: h.density(GROUND, 1.0, 1.1),
        lambda: h.within(GROUND, math.nan),
    ):
        with pytest.raises(ValueError):
            wrong()


def test_the_checks_hold_and_say_what_the_page_says_of_them():
    got = {r.key: r for r in results("orbitals")}
    assert list(got) == ["peak", "mean", "inside", "shell", "dumbbell", "energy"]
    assert [key for key, r in got.items() if r.derived] == ["inside", "dumbbell"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert (round(got["mean"].expected, 1), round(got["mean"].measured, 1)) == (79.4, 79.2)
    assert round(got["inside"].expected, 3) == 0.323
    assert round(got["shell"].expected, 1) == 105.8
    assert round(got["dumbbell"].expected, 3) == 0.646
    assert round(got["energy"].expected, 2) == 1.51
