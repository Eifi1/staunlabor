"""Up or down, never between: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the push of 9.3e-21 N, 5300
times the atom's weight; the middle atom's 574 m/s, 61 µs and 0.10 mm, the lines 0.19 mm apart
beside Gerlach and Stern's 0.20 mm, and 0.16 mm at the beam's root-mean-square 627 m/s; three
quarters, a half and none at 60°, 90° and 180°; seven silver atoms and 35 little arrows of a
hundred in the middle, where the arrows lie most densely and the atoms do not. The closed
shares and densities are held against sums and against the atoms drawn, one by one.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import spin_figures
from staunlabor.domain.experiments import stern_gerlach as g

pytestmark = pytest.mark.unit

PAGE = g.Setup()
ATOMS = 20_000
#: The most atoms that Frisch and Segrè (1933) saw flip between two magnets, and the most that
#: Majorana's calculation allowed (Schmidt-Böcking et al., arXiv:1609.09311, read 2026-12-23:
#: "Majorana predicted an increase of P up to 100%"; they "observed a maximum of 25%").
FLIPPED_1933 = 0.25
FLIPPED_BY_MAJORANA = 1.0


def test_the_page_starts_with_the_data_of_1922():
    assert (PAGE.magnets, PAGE.kind, PAGE.gradient_t_cm, PAGE.oven_c) == (1, "atoms", 10.0, 1000.0)
    assert (PAGE.first_deg, PAGE.second_deg, PAGE.third_deg) == (0.0, 90.0, 0.0)
    assert (g.MAGNET_M, g.STRIP_MM) == (0.035, 0.06)


def test_the_push_is_5300_times_the_atoms_weight():
    f = spin_figures(PAGE)
    assert f"{f.force_n:.1e}" == "9.3e-21"
    assert f.force_n == pytest.approx(9.2740100783e-24 * 1000, rel=1e-12)
    assert round(f.force_weights, -2) == 5300
    assert f.force_weights == pytest.approx(f.force_n / (1.7912e-25 * 9.80665), rel=1e-4)


def test_the_middle_atom_flies_61_microseconds_and_lands_a_tenth_of_a_millimetre_aside():
    f = spin_figures(PAGE)
    assert f"{f.speed_m_s:.0f}" == "574" and f"{f.flight_us:.0f}" == "61"
    assert f"{f.deflection_mm:.2f}" == "0.10" and f"{f.split_mm:.2f}" == "0.19"
    # Within a tenth of the 0.20 mm measured.
    assert f.split_mm == pytest.approx(0.20, rel=0.1)
    # With the beam's root-mean-square speed instead: 0.16 mm.
    rms = math.sqrt(4 * g.BOLTZMANN * 1273.15 / g.SILVER_KG)
    assert f"{rms:.0f}" == "627" and f"{2 * g.deflection_mm(10.0, rms):.2f}" == "0.16"


def test_the_deflection_is_the_path_stepped_through_the_magnet():
    v = spin_figures(PAGE).speed_m_s
    steps = 20_000
    dt = g.MAGNET_M / v / steps
    z = speed = 0.0
    for _ in range(steps):
        speed += g.force_n(10.0) / g.SILVER_KG * dt
        z += speed * dt
    assert z * 1000 == pytest.approx(g.deflection_mm(10.0, v), rel=1e-3)


def test_half_of_the_beam_outruns_the_middle_atom():
    assert (1 + g.MIDDLE_X) * math.exp(-g.MIDDLE_X) == pytest.approx(0.5, abs=1e-12)
    assert f"{g.MIDDLE_X:.3f}" == "1.678"
    speeds = [f.speed_m_s for f in g.burst(PAGE, ATOMS, g.EXHIBIT_SEED)]
    faster = sum(v > spin_figures(PAGE).speed_m_s for v in speeds) / ATOMS
    assert faster == pytest.approx(0.5, abs=0.015)
    # The vapour's own middle speed is lower: the beam has more of the fast ones.
    assert spin_figures(PAGE).speed_m_s > math.sqrt(2 * 1.1830 * g.BOLTZMANN * 1273.15 / g.SILVER_KG)


def test_the_mass_drops_out_of_the_way_aside():
    f = spin_figures(PAGE)
    assert f.deflection_mm == pytest.approx(g.far_mm(10.0, 1000.0) / g.MIDDLE_X, rel=1e-12)
    # A hotter oven or a weaker gradient turns the atoms aside less.
    assert spin_figures(replace(PAGE, oven_c=1300.0)).split_mm < f.split_mm
    assert spin_figures(replace(PAGE, gradient_t_cm=5.0)).split_mm == pytest.approx(f.split_mm / 2, rel=1e-12)


def test_seven_atoms_and_35_arrows_of_a_hundred_land_in_the_middle():
    f = spin_figures(PAGE)
    assert f"{100 * f.atoms_middle:.1f}" == "6.8" and f"{100 * f.arrows_middle:.1f}" == "34.6"
    # Summed over the speeds, and over the slants: x·e^(−x) beyond a·c.
    a = g.far_mm(10.0, 1000.0) / g.STRIP_MM
    assert f"{a:.3f}" == "2.693" and f"{g.far_mm(10.0, 1000.0):.4f}" == "0.1616"

    def counted(kind: str) -> float:
        flights = g.burst(replace(PAGE, kind=kind), 60_000, 7)
        return sum(abs(x.place_mm or 0.0) < g.STRIP_MM / 2 for x in flights) / 60_000

    assert counted("atoms") == pytest.approx(f.atoms_middle, abs=0.004)
    assert counted("arrows") == pytest.approx(f.arrows_middle, abs=0.008)


def test_the_atoms_in_the_middle_are_the_fastest():
    flights = g.burst(PAGE, ATOMS, g.EXHIBIT_SEED)
    middle = [f.speed_m_s for f in flights if abs(f.place_mm or 0.0) < g.STRIP_MM / 2]
    assert min(middle) > spin_figures(PAGE).speed_m_s


@pytest.mark.parametrize("kind", g.KINDS)
def test_the_density_holds_every_atom_and_agrees_with_the_burst(kind):
    def there(mm: float) -> float:
        return g.density(kind, mm, 10.0, 1000.0)

    step = 0.01
    total = sum(there((i + 0.5) * step) for i in range(-2000, 2000)) * step
    assert total == pytest.approx(1, abs=0.002)
    assert there(0.1) == pytest.approx(there(-0.1), rel=1e-12)
    flights = g.burst(replace(PAGE, kind=kind), 60_000, 11)
    for low in (0.0, 0.05, 0.1, 0.2):
        share = sum(low <= (f.place_mm or 0.0) < low + 0.05 for f in flights) / 60_000
        assert share == pytest.approx(sum(there(low + (i + 0.5) / 1000) for i in range(50)) / 1000, abs=0.006)


def test_arrows_lie_densest_in_the_middle_and_atoms_in_two_humps():
    places = [i / 100 for i in range(-40, 41)]
    arrows = [g.density("arrows", z, 10.0, 1000.0) for z in places]
    atoms = [g.density("atoms", z, 10.0, 1000.0) for z in places]
    assert places[arrows.index(max(arrows))] == 0
    peaks = [places[i] for i in range(1, 80) if atoms[i - 1] < atoms[i] > atoms[i + 1]]
    assert len(peaks) == 2 and peaks[0] == -peaks[1]
    assert g.density("atoms", 0, 10.0, 1000.0) < max(atoms) / 5


def test_without_a_gradient_all_land_in_the_strip():
    for kind in g.KINDS:
        s = replace(PAGE, gradient_t_cm=0.0, kind=kind)
        assert all(abs(f.place_mm or 0.0) <= g.STRIP_MM / 2 for f in g.burst(s, 500, 3))
        assert g.density(kind, 0.0, 0.0, 1000.0) == pytest.approx(1 / g.STRIP_MM)
        assert g.density(kind, 0.1, 0.0, 1000.0) == 0
    f = spin_figures(replace(PAGE, gradient_t_cm=0.0))
    assert (f.split_mm, f.atoms_middle, f.arrows_middle) == (0, 1, 1)


def test_turning_the_first_magnet_changes_nothing():
    for angle in (0.0, 37.0, 90.0, 180.0):
        turned = replace(PAGE, first_deg=angle)
        assert g.shares(turned) == (0.5,)
        assert g.burst(turned, 200, 5) == g.burst(PAGE, 200, 5)


def test_three_quarters_a_half_and_none_at_60_90_and_180_degrees():
    for angle, share in ((0, 1), (60, 0.75), (90, 0.5), (180, 0)):
        assert g.up_share(0, angle) == pytest.approx(share, abs=1e-12)
        # The half angle, and only the difference of the two.
        assert g.up_share(20, 20 + angle) == pytest.approx(math.cos(math.radians(angle / 2)) ** 2, abs=1e-12)


def test_up_sideways_and_up_again_gives_half_down():
    f = spin_figures(replace(PAGE, magnets=3))
    assert f.shares == pytest.approx((0.5, 0.5, 0.5))
    assert (f.arrive, f.plate_up, f.plate_down) == pytest.approx((0.25, 0.125, 0.125))
    alike = replace(PAGE, magnets=3, second_deg=0.0)
    assert spin_figures(alike).plate_down == 0
    reached = [x for x in g.burst(alike, 3000, g.EXHIBIT_SEED) if x.magnet == 3]
    assert len(reached) > 1400 and all(x.up for x in reached)
    # Against an arrow upside down nothing comes through.
    assert spin_figures(replace(PAGE, magnets=3, second_deg=180.0)).arrive == pytest.approx(0, abs=1e-12)


def test_a_quarter_of_the_atoms_flipped_in_1933_and_more_had_been_expected():
    assert FLIPPED_1933 == 1 / 4 < FLIPPED_BY_MAJORANA
    # The page's chain is a textbook's: behind an arrow turned right over it has every atom flipped.
    assert 1 - g.up_share(0, 180) == pytest.approx(FLIPPED_BY_MAJORANA, abs=1e-12)


def test_what_is_stopped_before_the_last_magnet_leaves_no_dot():
    flights = g.burst(replace(PAGE, magnets=3), 2000, 1)
    assert {x.magnet for x in flights} == {1, 2, 3}
    for x in flights:
        assert (x.place_mm is None) == (x.magnet < 3)
        assert x.magnet == 3 or not x.up


def test_the_seeds_first_500_atoms_are_the_ones_the_page_counts():
    def counts(kind: str) -> tuple[int, int]:
        flights = g.burst(replace(PAGE, kind=kind), 500, g.EXHIBIT_SEED)
        return sum(f.up for f in flights), sum(abs(f.place_mm or 0.0) < g.STRIP_MM / 2 for f in flights)

    assert counts("atoms") == (265, 46)
    assert counts("arrows") == (235, 180)


@pytest.mark.parametrize(
    "wrong",
    [
        {"magnets": 0},
        {"magnets": 4},
        {"magnets": True},
        {"first_deg": -1.0},
        {"third_deg": 181.0},
        {"second_deg": math.nan},
        {"kind": "discs"},
        {"kind": "arrows", "magnets": 2},
        {"gradient_t_cm": -1.0},
        {"gradient_t_cm": 21.0},
        {"oven_c": 900.0},
        {"oven_c": 1400.0},
    ],
)
def test_a_setup_that_cannot_be_is_refused(wrong):
    with pytest.raises(ValueError):
        g.Setup(**wrong)


def test_a_burst_and_a_density_that_cannot_be_are_refused():
    for atoms in (0, g.MOST_ATOMS + 1, True, 1.5):
        with pytest.raises(ValueError):
            g.burst(PAGE, atoms, 1)  # type: ignore[arg-type]
    for seed in (-1, 2**32, True, 0.5):
        with pytest.raises(ValueError):
            g.burst(PAGE, 1, seed)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        g.density("discs", 0.0, 10.0, 1000.0)


def test_the_check_cases_hold_and_say_what_their_words_say():
    cases = {case.key: case for case in results("spin")}
    assert list(cases) == ["split", "speed", "again", "sideways", "angle", "arrows"]
    assert f"{cases['split'].measured:.3f}" == "0.193"
    # The words' own numbers: 9.274e-21/1.7912e-25·(0.035/574)².
    assert f"{9.274e-21 / 1.7912e-25 * (0.035 / 574) ** 2 * 1000:.3f}" == "0.193"
    assert f"{cases['speed'].expected:.1f}" == "638.7" and f"{cases['speed'].measured:.1f}" == "638.4"
    assert f"{math.sqrt(4 * 1.380649e-23 * 1323 / 1.7912e-25):.1f}" == "638.7"
    assert cases["again"].measured == 1
    assert f"{100 * cases['sideways'].measured:.1f}" == "49.1"
    reached = sum(f.magnet == 3 for f in g.burst(replace(PAGE, magnets=3), ATOMS, g.EXHIBIT_SEED))
    assert round(reached, -3) == 5000
    assert cases["angle"].measured == pytest.approx(0.75)
    assert f"{100 * cases['arrows'].measured:.1f}" == "34.6"
    assert f"{(1 - math.exp(-2.693)) / 2.693:.3f}" == "0.346"
