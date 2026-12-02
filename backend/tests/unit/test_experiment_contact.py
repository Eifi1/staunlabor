"""Cold or warm?: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import contact as c

pytestmark = pytest.mark.unit


def _slab(
    left: c.Material, left_c: float, right: c.Material, right_c: float, span_s: float, cells: int = 200
) -> tuple[float, float]:
    """Two bodies laid together at time naught, stepped by finite volumes (an
    explicit Euler step, harmonic conductances between cells), each as deep as
    four of its penetration depths over ``span_s`` so the far ends do not feel
    it: a second way to the engine's closed forms that shares nothing with
    them but the materials. Gives the temperature where they touch at the end,
    and the heat the right body has taken in, J/m²."""
    widths = [4 * c.depth_m(m, span_s) / cells for m in (left, right)]
    sides = [(left, widths[0])] * cells + [(right, widths[1])] * cells
    temps = [left_c] * cells + [right_c] * cells
    # From one cell's middle to the next: the two half cells in series.
    conductances = [
        1 / (a[1] / (2 * a[0].conductivity) + b[1] / (2 * b[0].conductivity)) for a, b in itertools.pairwise(sides)
    ]
    capacities = [m.density * m.heat_capacity * w for m, w in sides]
    # Each cell's own stable step: its capacity over the conductances to its neighbours.
    around = [a + b for a, b in zip([0.0, *conductances], [*conductances, 0.0], strict=True)]
    dt = 0.4 * min(cap / g for cap, g in zip(capacities, around, strict=True))
    steps = math.ceil(span_s / dt)
    dt = span_s / steps
    for _ in range(steps):
        flows = [g * (a - b) for g, (a, b) in zip(conductances, itertools.pairwise(temps), strict=True)]
        flows = [0.0, *flows, 0.0]
        temps = [t + dt * (flows[i] - flows[i + 1]) / capacities[i] for i, t in enumerate(temps)]
    # The face between the two middle cells: the flux through it continuous.
    gl = 2 * left.conductivity / widths[0]
    gr = 2 * right.conductivity / widths[1]
    face = (gl * temps[cells - 1] + gr * temps[cells]) / (gl + gr)
    taken = sum(cap * (t - right_c) for cap, t in zip(capacities[cells:], temps[cells:], strict=True))
    return face, taken


def test_the_contact_temperature_is_the_heat_equation_s_where_two_bodies_touch():
    for block, span in ((c.GLASS, 1.0), (c.PLASTIC, 2.0), (c.WOOD, 0.5)):
        face, taken = _slab(c.SKIN, 33.0, block, 21.0, span)
        assert face == pytest.approx(c.contact_c(c.SKIN, 33.0, block, 21.0), abs=0.03)
        # What the block took in is what the skin gave up through the face held at that temperature.
        assert taken == pytest.approx(c.heat_j_m2(c.SKIN, 33.0, c.contact_c(c.SKIN, 33.0, block, 21.0), span), rel=0.01)


def test_the_heat_a_block_gives_up_through_a_surface_held_at_naught_grows_as_the_root_of_time():
    # Ice at its melting point as a body that takes heat without warming: a
    # second block at 0 °C of an effusivity 400 times the plastic's holds the
    # face within a twentieth of a degree of naught.
    sink = c.Material(conductivity=500.0, density=25_000.0, heat_capacity=5000.0)
    for block, span in ((c.PLASTIC, 60.0), (c.GLASS, 30.0)):
        face, taken = _slab(sink, 0.0, block, 21.0, span)
        assert face == pytest.approx(c.contact_c(sink, 0.0, block, 21.0), abs=0.1)
        assert -taken == pytest.approx(c.heat_j_m2(block, 21.0, 0.0, span), rel=0.01)
    one = c.heat_j_m2(c.ALUMINIUM, 21.0, 0.0, 15.0)
    assert c.heat_j_m2(c.ALUMINIUM, 21.0, 0.0, 60.0) == pytest.approx(2 * one)
    # The flux is the heat's rate: its derivative in time.
    h = 1e-4
    rate = (c.heat_j_m2(c.ALUMINIUM, 21.0, 0.0, 10.0 + h) - c.heat_j_m2(c.ALUMINIUM, 21.0, 0.0, 10.0 - h)) / (2 * h)
    assert rate == pytest.approx(c.flux_w_m2(c.ALUMINIUM, 21.0, 0.0, 10.0), rel=1e-8)


def test_the_effusivities_the_page_states():
    e = {name: c.effusivity(m) for name, m in c.MATERIALS}
    assert c.effusivity(c.SKIN) == pytest.approx(1000.0)
    # Aluminium's some 24 000 W·s½/(m²·K).
    assert round(e["aluminium"], -3) == 24000
    assert [round(e[n], -1) for n in ("aluminium", "steel", "glass", "plastic", "wood")] == [
        23690,
        7630,
        1420,
        590,
        440,
    ]
    assert round(e["foam"]) == 38
    # Aluminium's is 24 times skin's, foam's not a twentieth of it (a 27th).
    assert round(e["aluminium"] / 1000) == 24
    assert round(1000 / e["foam"]) == 27
    # Coldest to the hand first: the blocks in falling effusivity.
    assert list(e.values()) == sorted(e.values(), reverse=True)


def test_the_fingertip_on_every_block_as_the_page_states():
    f = c.figures(c.Table())
    fingers = [round(t.finger_c, 1) for t in f.touches]
    assert fingers == [21.5, 22.4, 26.0, 28.5, 29.3, 32.6]
    # On the aluminium the fingertip loses 1.3 J a square centimetre in the first
    # second, on the foam 0.05: 26 times less.
    first = [t.first_second_j_m2 / 1e4 for t in f.touches]
    assert round(first[0], 1) == 1.3 and round(first[-1], 2) == 0.05
    assert round(first[0] / first[-1]) == 26
    # A hand at 36 °C on the aluminium: 21.6 °C, hardly warmer.
    assert round(c.finger_c(c.ALUMINIUM, c.Table(hand_c=36.0)), 1) == 21.6
    # A block as warm as the hand is felt at the hand's temperature, whatever it is.
    assert c.finger_c(c.ALUMINIUM, c.Table(room_c=33.0)) == pytest.approx(33.0)


def test_the_ice_as_the_page_states():
    table = c.Table()
    f = c.figures(table)
    # After a minute: 14.2 mm off the aluminium's cube, half of it near enough;
    # 0.36 mm off the plastic's.
    assert round(f.aluminium_minute_m * 1000, 1) == 14.2
    assert round(c.melted_share(c.ALUMINIUM, table, 60.0) * 100) == 47
    assert round(f.plastic_minute_m * 1000, 2) == 0.36
    # The aluminium melts the 3 cm cube in 4.5 minutes (267 s), the steel in 43.
    assert round(f.melt_s[0]) == 267 and round(f.melt_s[0] / 60, 1) == 4.5
    assert round(f.melt_s[1] / 60) == 43
    # For any layer, the plastic takes about 1600 times as long: (e_Al/e_plastic)², e's ratio 40.
    assert round(f.plastic_over_aluminium, -2) == 1600
    assert round(c.effusivity(c.ALUMINIUM) / c.effusivity(c.PLASTIC)) == 40
    # In the time the aluminium melts the cube away, the plastic not a millimetre;
    # without the air the plastic would take almost five days.
    assert c.melted_m(c.PLASTIC, table, f.melt_s[0]) < 1e-3
    assert 4.5 < f.melt_s[3] / 86_400 < 5
    # The ice: 917 kg/m³, 333.55 kJ a kilogram; the room 21 °C, the hand 33 °C.
    assert (c.ICE_DENSITY, c.ICE_FUSION_J_KG) == (917.0, 333_550.0)
    assert (table.room_c, table.hand_c, table.cube_m) == (21.0, 33.0, 0.03)
    # In the page's ten minutes the plastic melts 1.1 mm, 4 % of the cube.
    assert c.ICE_SPAN_S == 600.0
    assert round(c.melted_m(c.PLASTIC, table, c.ICE_SPAN_S) * 1000, 1) == 1.1
    assert round(c.melted_share(c.PLASTIC, table, c.ICE_SPAN_S) * 100) == 4
    # After a minute the aluminium's heat comes from 15 cm deep, the plastic's from 6.5 mm.
    assert round(f.aluminium_depth_minute_m * 100) == 15
    assert round(f.plastic_depth_minute_m * 1000, 1) == 6.5


def test_the_melted_layer_and_the_time_to_melt_it_are_one_law():
    table = c.Table(room_c=25.0, cube_m=0.02)
    for _, m in c.MATERIALS[:3]:
        whole = c.melt_time_s(m, table)
        assert c.melted_m(m, table, whole) == pytest.approx(table.cube_m, rel=1e-12)
        assert c.melted_share(m, table, whole / 4) == pytest.approx(0.5, rel=1e-12)
        assert c.melt_time_s(m, table, table.cube_m / 2) == pytest.approx(whole / 4, rel=1e-12)
    # Past the time it takes, the whole cube and no more.
    assert c.melted_share(c.ALUMINIUM, table, 10 * c.melt_time_s(c.ALUMINIUM, table)) == 1.0
    assert c.melted_m(c.ALUMINIUM, table, 0.0) == 0.0
    # A warmer room melts faster: the time falls as the square of the warmth.
    cool, warm = c.Table(room_c=10.0), c.Table(room_c=20.0)
    assert c.melt_time_s(c.GLASS, cool) == pytest.approx(4 * c.melt_time_s(c.GLASS, warm))


def test_the_depth_is_twice_the_root_of_diffusivity_times_time():
    assert c.diffusivity(c.ALUMINIUM) == pytest.approx(225.94 / (2698 * 921))
    assert c.depth_m(c.ALUMINIUM, 1.0) * 1000 == pytest.approx(19.07, abs=0.01)
    assert c.depth_m(c.PLASTIC, 240.0) == pytest.approx(2 * c.depth_m(c.PLASTIC, 60.0))


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    with pytest.raises(ValueError):
        c.Material(conductivity=0.001, density=1000.0, heat_capacity=1000.0)
    with pytest.raises(ValueError):
        c.Material(conductivity=1.0, density=5.0, heat_capacity=1000.0)
    with pytest.raises(ValueError):
        c.Material(conductivity=1.0, density=1000.0, heat_capacity=50.0)
    with pytest.raises(ValueError, match="melt ice"):
        c.Table(room_c=0.0)
    with pytest.raises(ValueError):
        c.Table(hand_c=50.0)
    with pytest.raises(ValueError):
        c.Table(cube_m=0.1)
    with pytest.raises(ValueError):
        c.flux_w_m2(c.ALUMINIUM, 21.0, 0.0, 0.0)
    with pytest.raises(ValueError):
        c.heat_j_m2(c.ALUMINIUM, 21.0, 0.0, -1.0)
    with pytest.raises(ValueError):
        c.melt_time_s(c.ALUMINIUM, c.Table(), 0.05)
    with pytest.raises(ValueError, match="no block"):
        c.material("gold")
    assert c.material("wood") is c.WOOD


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("contact")
    assert [r.key for r in results] == ["contact", "aluminium", "plastic", "melted", "ratio", "depth"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: the fingertip at 21.49 °C, where an unweighted mean
    # gives 27 and a mean weighted by the conductivity 21.02.
    assert round(by_key["contact"].measured, 2) == 21.49
    assert (33.0 + 21.0) / 2 == 27.0
    k_skin, k_al = c.SKIN.conductivity, c.ALUMINIUM.conductivity
    assert round((k_skin * 33.0 + k_al * 21.0) / (k_skin + k_al), 2) == 21.02
    # Aluminium's 23 694, 0.02 % under Wikipedia's 23.7; the plastic's 593.97.
    assert round(by_key["aluminium"].measured) == 23694
    assert round(100 * by_key["aluminium"].deviation, 2) == 0.02
    assert round(by_key["plastic"].measured, 2) == 593.97
    assert round(by_key["melted"].measured * 1000, 2) == 14.22
    # 1591 times as long, the square of 39.9.
    assert round(by_key["ratio"].measured) == 1591
    assert round(math.sqrt(by_key["ratio"].measured), 1) == 39.9
    assert round(by_key["depth"].measured * 100, 2) == 14.77
    assert round(by_key["depth"].expected * 100, 1) == 14.8
