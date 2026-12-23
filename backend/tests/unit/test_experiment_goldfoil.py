"""The shot that came back: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: gold's 29.5 fm at 7.7 MeV
and the shot 30 fm beside the middle that is turned by 52°; one shot in 62,000 back from a
leaf of 0.4 µm, two in a thousand turned by 10° or more; the largest ball that sends any
back, 44 fm, and that no larger one does, searched over every aim; the atom's evenly spread
charge, at most 0.012° and a hill of 2.4 keV against the nucleus' 47 MeV; the atom 19,800
times as wide as the nucleus, a cherry stone in 200 m; Geiger and Marsden's counts of 1913,
4000 times as many at 15° as at 150°, no angle's further than a quarter (gold) from the law,
and their screen's share of 3.7e-7 for the model's 3.2e-7; the closed angles against the path
stepped, the shares against a sum over the aims and against the bursts.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import goldfoil_figures
from staunlabor.domain.experiments import rutherford_scattering as g

pytestmark = pytest.mark.unit

PAGE = g.Shot()
GOLD = 79


def test_an_alpha_of_7_7_mev_stops_29_5_fm_before_the_middle_of_gold():
    assert (PAGE.element, PAGE.energy_mev, PAGE.aim_fm, PAGE.leaf_um) == ("gold", 7.7, 30.0, 0.4)
    f = goldfoil_figures(PAGE)
    assert f"{f.head_on_fm:.1f}" == "29.5"
    # Coulomb's law and the energy, in joules and metres.
    joules = 7.7e6 * 1.602176634e-19
    stop = 2 * GOLD * 1.602176634e-19**2 / (4 * math.pi * 8.8541878128e-12) / joules
    assert f.head_on_fm == pytest.approx(stop * 1e15, rel=1e-12)
    # Slower, it turns round further out: 41.4 fm at 5.5 MeV.
    assert f"{g.head_on_fm(GOLD, 5.5):.1f}" == "41.4"
    assert f"{g.RADIUM_C_MEV:.1f}" == "7.7"
    assert f"{f.speed_m_s / 1e6:.0f}" == "19" and f.speed_m_s < 0.07 * g.LIGHT_M_S


def test_a_shot_30_fm_beside_the_middle_is_turned_by_52_degrees():
    f = goldfoil_figures(PAGE)
    assert f"{f.angle_deg:.0f}" == "52" and f"{f.nearest_fm:.0f}" == "48"
    assert math.tan(math.radians(f.angle_deg) / 2) == pytest.approx(f.head_on_fm / 60, rel=1e-12)
    # Half of d beside the middle: a right angle.
    assert g.deflection_deg(f.head_on_fm / 2, f.head_on_fm, f.radius_fm) == pytest.approx(90, abs=1e-12)
    assert f"{f.head_on_fm / 2:.1f}" == "14.8"
    # The target is a circle twice as wide, and the atom nearly ten thousand times as wide as that.
    assert f"{2 * (f.head_on_fm / 2):.1f}" == "29.5"
    assert 9700 < 2 * g.atom_fm("gold") / f.head_on_fm < 9800
    assert goldfoil_figures(replace(PAGE, aim_fm=0.0)).angle_deg == 180.0


def test_the_path_stepped_ends_where_the_closed_angles_say():
    for shot in (
        *(replace(PAGE, aim_fm=aim) for aim in (0.0, 3.0, -30.0, 150.0)),
        *(replace(PAGE, charge="ball", ball_fm=ball) for ball in (20.0, 44.0, 45.0, 60.0, 150.0)),
        replace(PAGE, charge="ball", aim_fm=1.0),
        replace(PAGE, charge="atom"),
        replace(PAGE, element="copper", energy_mev=9.0, aim_fm=2.0),
    ):
        f, t = g.figures(shot), g.track(shot)
        assert abs(t.deflection_deg) == pytest.approx(f.angle_deg, abs=5e-4), shot
        # The nearest of points at most half a femtometre apart.
        assert f.nearest_fm - 1e-3 <= t.nearest_fm <= f.nearest_fm + 0.1, shot


def test_the_swept_angle_is_the_integral_it_stands_for():
    """``∫ p dr/(r²·√(1 − V(r) − p²/r²))`` by the midpoint rule from far out down to 48 fm,
    through the edge of a ball of 60 fm."""
    d, radius, p = g.head_on_fm(GOLD, 7.7), 60.0, 25.0
    cells = 200_000
    summed = 0.0
    for k in range(cells):
        u = (k + 0.5) / cells / 48.0
        r = 1 / u
        level = d / r if r >= radius else d * (3 - (r / radius) ** 2) / (2 * radius)
        summed += p / math.sqrt(1 - level - p * p * u * u) / 48.0 / cells
    assert g.sweep(48.0, p, d, radius) == pytest.approx(summed, rel=1e-8)


def test_only_a_ball_smaller_than_44_fm_sends_a_shot_back():
    f = goldfoil_figures(PAGE)
    assert f"{f.largest_fm:.0f}" == "44"
    # 44 fm is the ball's radius, and only a shot at the very middle comes back from all smaller ones.
    assert goldfoil_figures(replace(PAGE, charge="ball", ball_fm=43.0, aim_fm=0.0)).angle_deg == 180.0
    assert goldfoil_figures(replace(PAGE, charge="ball", ball_fm=45.0, aim_fm=0.0)).angle_deg == 0.0
    # The hill at the middle of just that ball is as high as the alpha's energy.
    assert g.hill_mev(GOLD, f.largest_fm) == pytest.approx(7.7, rel=1e-12)
    assert g.potential_mev(0.0, GOLD, 44.0) == pytest.approx(g.hill_mev(GOLD, 44.0), rel=1e-12)
    d = f.head_on_fm
    for k in range(60):
        radius = 1.5 * d * (1.0001 + (k / 12) ** 3)
        angles = [g.deflection_deg(radius * i / 400, d, radius) for i in range(1, 401)]
        most = max(angles)
        assert most < 90, radius
        # One hump, and what the golden section finds is its top; never more than a point's push.
        top = angles.index(most)
        assert angles[: top + 1] == sorted(angles[: top + 1]) and angles[top:] == sorted(angles[top:], reverse=True)
        assert g.steepest(d, radius)[1] == pytest.approx(most, rel=2e-3)
        assert all(a <= math.degrees(2 * math.atan(200 * d / (radius * (i + 1)))) + 1e-9 for i, a in enumerate(angles))
    assert g.steepest(d, 44.0) == (0.0, 180.0)
    assert goldfoil_figures(replace(PAGE, charge="ball")).back_share == 0.0
    assert f"{goldfoil_figures(replace(PAGE, charge='ball')).most_deg:.0f}" == "42"


def test_the_charge_spread_over_the_atom_turns_no_shot_by_more_than_0_012_degrees():
    f = goldfoil_figures(replace(PAGE, charge="atom"))
    assert f"{f.most_deg:.3f}" == "0.012" and f.back_share == f.turned_share == 0.0
    assert f"{f.hill_mev * 1000:.1f}" == "2.4"
    assert f"{goldfoil_figures(PAGE).hill_mev:.0f}" == "47"
    # The hill is over three thousand times too low.
    assert 3200 < 7.7 / f.hill_mev < 3300
    assert f.angle_deg < 1e-5


def test_the_atom_is_19_800_times_as_wide_as_its_nucleus_a_cherry_stone_in_200_m():
    f = goldfoil_figures(PAGE)
    assert f"{f.radius_fm:.1f}" == "7.3" and g.atom_fm("gold") == 144_000.0
    assert f"{f.emptiness:.0f}" == "19798"
    # A stone of one centimetre.
    assert f"{0.01 * f.emptiness:.0f}" == "198"


def test_one_shot_in_62_000_comes_back_from_the_leaf_and_two_in_a_thousand_turn_by_10_degrees():
    f = goldfoil_figures(PAGE)
    assert f"{1 / f.back_share:.0f}" == "61842"
    assert f"{1000 * f.turned_share:.1f}" == "2.1"
    # Rutherford's own (3): a quarter of π·n·t·d², cot²45° = 1.
    linear = math.pi / 4 * g.atoms_per_fm2("gold", 0.4) * f.head_on_fm**2
    assert f.back_share == pytest.approx(linear, rel=1e-4)
    # Gold's atoms in a cubic centimetre: his 6.07e22 to three hundredths.
    assert g.atoms_per_fm2("gold", 1.0) / 1e9 * 1e39 == pytest.approx(6.07e22, rel=0.03)
    slower = goldfoil_figures(replace(PAGE, energy_mev=5.5))
    assert f"{1 / slower.back_share / 1000:.0f}" == "32"


def test_the_shares_are_the_sum_over_the_aims_in_a_ball_of_ones_own():
    for shot in (replace(PAGE, charge="ball", ball_fm=30.0), replace(PAGE, charge="ball", ball_fm=100.0, energy_mev=4)):
        d, radius = g.head_on_fm(GOLD, shot.energy_mev), g.radius_fm(shot)
        n = math.pi * g.atoms_per_fm2("gold", shot.leaf_um)
        cells, reach = 20_000, (400.0 if d < 40 else 700.0)
        summed = 0.0
        for k in range(cells):
            p = (k + 0.5) / cells * reach
            if g.deflection_deg(p, d, radius) >= 10:
                summed += 2 * n * p * math.exp(-n * p * p) * reach / cells
        assert g.share_beyond(10.0, shot) == pytest.approx(summed, rel=1e-3)


def test_a_hundred_thousand_shots_turn_about_as_many_as_the_shares_expect():
    turned = [g.burst(PAGE, g.BURST, g.EXHIBIT_SEED + k) for k in range(8)]
    assert len(turned[0]) == 215 and sum(abs(a) >= 90 for a in turned[0]) == 2
    f, shots = goldfoil_figures(PAGE), 8 * g.BURST
    count, back = sum(map(len, turned)), sum(abs(a) >= 90 for t in turned for a in t)
    assert abs(count - f.turned_share * shots) < 3 * math.sqrt(f.turned_share * shots)
    assert abs(back - f.back_share * shots) < 3 * math.sqrt(f.back_share * shots)
    up = sum(a > 0 for t in turned for a in t)
    assert abs(up - count / 2) < 3 * math.sqrt(count) / 2
    assert g.burst(replace(PAGE, charge="atom"), 5000, 1) == ()


def test_geiger_and_marsden_counted_4000_times_as_many_at_15_degrees_as_at_150():
    counts = {row[0]: row for row in g.MEASURED}
    assert f"{counts[15.0][2] / counts[150.0][2]:.0f}" == "3988"
    assert f"{g.law(15.0) / g.law(150.0):.0f}" == "2999"
    off = {k: [row[k] / (g.measured_scale(k) * g.law(row[0])) - 1 for row in g.MEASURED] for k in (1, 2)}
    assert [f"{max(map(abs, off[k])) * 100:.0f}" for k in (1, 2)] == ["43", "24"]
    # Both read more than the law at the smallest angles, less at the largest.
    assert all(o[-1] > 0 > o[0] for o in off.values())


def test_the_alphas_came_within_30_fm_where_the_law_still_held():
    d = g.head_on_fm(GOLD, g.RADIUM_C_MEV)
    assert f"{g.nearest_fm(g.aim_fm(150.0, d), d, 7.3):.0f}" == "30"


def test_their_screen_at_45_degrees_caught_3_7e_7_where_the_model_has_3_2():
    share = g.on_screen(replace(PAGE, energy_mev=g.RADIUM_C_MEV, leaf_um=0.21), 45.0, 1.0, 10.0)
    assert f"{share * 1e7:.1f}" == "3.2"
    # With the speed they took, 2.06e9 cm/s, their share gives 98 charges, half of 197.
    energy = g.ALPHA_MEV * (2.06e7 / g.LIGHT_M_S) ** 2 / 2
    theirs = g.on_screen(replace(PAGE, energy_mev=energy, leaf_um=0.21), 45.0, 1.0, 10.0)
    assert f"{GOLD * math.sqrt(3.7e-7 / theirs):.0f}" == "98"
    # The screen's law summed over the whole sphere behind 90° is the share that comes back.
    cells, distance = 2000, 10.0
    summed = 0.0
    for k in range(cells):
        angle = 90 + 90 * (k + 0.5) / cells
        ring = 2 * math.pi * math.sin(math.radians(angle)) * math.pi / 2 / cells * distance**2
        summed += g.on_screen(PAGE, angle, ring, distance)
    assert summed == pytest.approx(goldfoil_figures(PAGE).back_share, rel=1e-4)


def test_no_alpha_here_touches_a_nucleus():
    for name, e in g.ELEMENTS.items():
        # Both nuclei's radii, 1.25 fm times the cube root of 4 for the alpha's.
        assert g.head_on_fm(e.charge, g.MOST_MEV) > g.nucleus_fm(name) + 1.25 * 4 ** (1 / 3), name


def test_what_the_engine_refuses():
    for change, words in (
        ({"element": "lead"}, "gold, silver or copper"),
        ({"charge": "shell"}, "nucleus, a ball or the whole atom"),
        ({"energy_mev": 3.0}, "4 to 9 MeV"),
        ({"energy_mev": math.nan}, "4 to 9 MeV"),
        ({"aim_fm": -201.0}, "200 fm beside"),
        ({"ball_fm": 5.0}, "10 to 200 fm"),
        ({"leaf_um": 2.0}, "0.05 to 1 µm"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="an aim is naught or more"):
        g.deflection_deg(-1.0, 30.0, 7.0)
    for angle in (0.0, 181.0):
        with pytest.raises(ValueError, match="above 0"):
            g.aim_fm(angle, 30.0)
    with pytest.raises(ValueError, match="a screen has"):
        g.on_screen(PAGE, 45.0, 0.0, 10.0)
    with pytest.raises(ValueError, match="silver"):
        g.measured_scale(0)
    with pytest.raises(ValueError, match="a place is"):
        g.potential_mev(-1.0, GOLD, 7.0)
    for shots in (0, 1.5, g.MOST_SHOTS + 1, True):
        with pytest.raises(ValueError, match="a burst has"):
            g.burst(PAGE, shots, 1)
    for seed in (-1, 2**32, 0.5):
        with pytest.raises(ValueError, match="32 bits"):
            g.burst(PAGE, 1, seed)


def test_the_checks_words_state_their_figures():
    found = {r.key: r for r in results("goldfoil")}
    assert set(found) == {"table", "nearest", "soft", "counts", "screen", "ball"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['table'].measured:.2f}" == "126.87"
    assert f"{found['nearest'].measured:.2f}" == "27.43"
    assert f"{found['soft'].expected:.4f}" == "0.0187"
    assert (f"{found['counts'].expected:.0f}", f"{found['counts'].measured:.0f}") == ("3988", "2999")
    assert f"{found['counts'].deviation * 100:.0f}" == "25"
    assert f"{found['screen'].measured * 1e7:.2f}" == "3.16" and f"{found['screen'].deviation * 100:.0f}" == "15"
    assert f"{found['ball'].expected:.2f}" == "44.32" and found["ball"].derived
    assert f"{found['nearest'].setting['energy_mev']:.2f}" == "8.29"
    assert f"{found['soft'].setting['energy_mev']:.2f}" == "4.85"
    assert asdict(PAGE).keys() == dict(found["soft"].setting).keys()
